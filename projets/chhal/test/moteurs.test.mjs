import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CATEGORIES, cycle, gainDe, kridi, mois, parSemaine } from '../../../sites/chhal/js/budget.js';
import { PAR_ID, PRODUITS, RAYONS } from '../../../sites/chhal/js/catalogue.js';
import { nettoyer, VIDE } from '../../../sites/chhal/js/depot.js';
import { lireDepense, lireFin, lirePrix } from '../../../sites/chhal/js/lire.js';
import { aAcheter, autres, calculer, portions } from '../../../sites/chhal/js/planifier.js';
import { RECETTES } from '../../../sites/chhal/js/recettes.js';
import { WILAYAS } from '../../../sites/chhal/js/wilayas.js';
import { LE, prix } from './aide.mjs';

const p = prix(), ref = (id) => p.pour(id);
test('catalogue : identifiants uniques, les deux langues, des recettes qui n’utilisent que des produits connus', () => {
  assert.equal(new Set(PRODUITS.map((x) => x.id)).size, PRODUITS.length); for (const x of PRODUITS) { assert.ok(RAYONS[x.rayon], x.id); assert.match(x.ar, /[\u0600-\u06ff]/, x.id); assert.ok(x.pas > 0 && x.vente > 0); }
  assert.equal(new Set(RECETTES.map((x) => x.id)).size, RECETTES.length); for (const r of RECETTES) { for (const id of Object.keys(r.ing)) assert.ok(PAR_ID[id], `${r.id} : ${id}`); assert.match(r.ar + r.faire[1], /[\u0600-\u06ff]/); }
  assert.equal(WILAYAS.length, 69); assert.equal(new Set(WILAYAS.map((x) => x.w)).size, 69);
});
test('2 000 DA : la liste coûte ce qu’elle dit, couvre les plats et ne dépasse jamais la somme', () => {
  for (const d of [{ budget: 2000, jours: 5, adultes: 1 }, { budget: 2000, jours: 3, adultes: 2 }, { budget: 2000, jours: 7, adultes: 1 }, { budget: 7000, jours: 7, adultes: 2, enfants: 3 }, { budget: 25000, jours: 30, adultes: 2, enfants: 2 }]) {
    const r = calculer(p, d); assert.ok(['tient', 'large'].includes(r.verdict), JSON.stringify(d)); assert.ok(r.cout <= d.budget); assert.equal(r.jours.length, d.jours); assert.ok(r.kcal >= 1750, `${r.kcal} kcal`); assert.ok(Math.abs(r.liste.reduce((s, x) => s + x.total, 0) - r.cout) < 2); assert.equal(r.reste, Math.round(d.budget - r.cout));
    const besoin = {}; for (const j of r.jours) for (const id of Object.values(j)) for (const [i, q] of Object.entries(RECETTES.find((x) => x.id === id).ing)) besoin[i] = (besoin[i] || 0) + q * portions({ adultes: d.adultes, enfants: d.enfants || 0 }); for (const [i, q] of Object.entries(besoin)) { const l = r.liste.find((x) => x.id === i); assert.ok(l && l.q >= q * 0.97 - 0.021 * PAR_ID[i].pas, `${i} : ${l?.q} pour ${q}`); }
  }
});
test('jamais deux fois le même plat dans la journée quand la somme le permet', () => { for (let g = 1; g <= 12; g++) { const r = calculer(p, { budget: 2600, jours: 5, adultes: 1, graine: g }); for (const j of r.jours) assert.notEqual(j.midi, j.soir); } });
test('la somme ne suffit pas : on le dit, avec les jours couverts, la somme qu’il faut et un menu payable', () => {
  const r = calculer(p, { budget: 2000, jours: 5, adultes: 2, enfants: 2 }); assert.equal(r.verdict, 'non'); assert.ok(r.tientJours >= 2 && r.tientJours < 5); assert.equal(r.jours.length, r.tientJours); assert.ok(r.cout <= 2000); assert.ok(r.ilFaut > 2000 && r.ilFaut < 4000); assert.notEqual(calculer(p, { budget: r.ilFaut * 1.12, jours: 5, adultes: 2, enfants: 2 }).verdict, 'non');
  const zero = calculer(p, { budget: 100, jours: 3, adultes: 2 }); assert.equal(zero.verdict, 'non'); assert.equal(zero.tientJours, 0); assert.deepEqual(zero.liste, []);
});
test('ce qu’on a déjà à la maison ne se paie pas, ce qu’on refuse n’est jamais au menu', () => {
  const r = calculer(p, { budget: 2000, jours: 5, adultes: 2, enfants: 2, chezMoi: ['huile', 'semoule', 'sucre', 'cafe', 'tomate-concentree'] }); assert.notEqual(r.verdict, 'non'); for (const x of r.liste) if (x.chezMoi) assert.equal(x.total, 0);
  const s = calculer(p, { budget: 6000, jours: 7, adultes: 2, sans: ['viande', 'poisson', 'four'] }); for (const j of s.jours) for (const id of Object.values(j)) { const x = RECETTES.find((y) => y.id === id); assert.ok(!x.viande && !x.poisson && !x.four, id); }
});
test('même demande, même menu ; un autre tirage le change ; on peut changer un seul repas', () => {
  const d = { budget: 2000, jours: 3, adultes: 2 }, a = calculer(p, d); assert.deepEqual(a.jours, calculer(p, d).jours); assert.notDeepEqual(a.jours, calculer(p, { ...d, graine: 2 }).jours); const l = autres(p, d, a, 1, 'soir'); assert.ok(l.length > 5); assert.ok(!l.some((x) => x.id === a.jours[1].soir)); assert.ok(l[0].depasse === false);
});
test('on achète des quantités qui se vendent', () => { assert.equal(aAcheter('farine', 0.02), 1); assert.equal(aAcheter('pomme-de-terre', 1.2), 1.5); assert.equal(aAcheter('oeuf', 7.2), 8); });
test('prix : l’étiquette, le plafond, l’avis, et ce que j’ai payé qui passe avant', () => {
  assert.equal(p.de('pain').prix, 10); assert.equal(p.de('tomate', 43).w, 43); assert.equal(p.de('tomate', 31).w, null); assert.equal(p.juger('huile', 140).avis, 'plafond'); const t = p.de('tomate').prix; assert.equal(p.juger('tomate', t * 0.8).avis, 'rkhis'); assert.equal(p.juger('tomate', t).avis, 'normal'); assert.equal(p.juger('tomate', t * 1.6).avis, 'ghali');
  assert.equal(prix({ miens: [{ p: 'tomate', prix: 55, t: LE - 864e5 }] }).pour('tomate'), 55); assert.notEqual(prix({ miens: [{ p: 'tomate', prix: 55, t: LE - 40 * 864e5 }] }).pour('tomate'), 55); assert.ok(p.mouvements().some((m) => m.id === 'orange' && m.pct < -20)); assert.equal(p.proteines()[0].id, 'lentilles');
});
test('lire une publication : prix, quantités, ancien prix et date de fin', () => {
  const l = lirePrix('🔴 PROMO superette 🔴\nHuile Elio 5L : 620 DA au lieu de 650\nSucre 1kg 90 da\nPâtes 500g 65DA\nJusqu’au 31 décembre', ref); assert.deepEqual(l.map((x) => [x.id, x.q, x.prix, x.ancien]), [['huile', 5, 620, 650], ['sucre', 1, 90, null], ['pates', 0.5, 65, null]]); assert.equal(lireFin('Jusqu’au 31 décembre', LE), '2026-12-31'); assert.equal(lireFin('الى غاية 5 جانفي', LE), '2027-01-05'); assert.equal(lireFin('bonjour', LE), null);
});
test('lire l’arabe, les centimes et le plateau d’œufs', () => {
  const l = lirePrix('البطاطا 80 دج للكيلو\nالبيض 530 دج البلاطو\nالدجاج 38 الف\nزيت 5 لتر 62000', ref); assert.deepEqual(l.map((x) => [x.id, x.q, x.prix]), [['pomme-de-terre', 1, 80], ['oeuf', 30, 530], ['poulet', 1, 380], ['huile', 5, 620]]); assert.ok(l[2].centimes && l[3].centimes && !l[3].sur); assert.deepEqual(lirePrix('Bonjour, livraison 48 wilayas 0550 12 34 56', ref), []);
});
test('noter une dépense d’un trait', () => {
  for (const [t, cat, montant, id, q] of [['2 kg batata 180', 'courses', 180, 'pomme-de-terre', 2], ['taxi 300', 'transport', 300], ['سونلغاز 3500', 'factures', 3500], ['pharmacie 1 250', 'sante', 1250], ['3 pain 30', 'courses', 30, 'pain', 3], ['pizza 700', 'sorties', 700], ['truc 200', 'autre', 200]]) { const d = lireDepense(t, ref); assert.equal(d.cat, cat, t); assert.equal(d.montant, montant, t); if (id) { assert.equal(d.p, id); assert.equal(d.q, q); } assert.ok(CATEGORIES[d.cat]); } assert.equal(lireDepense('bonjour', ref), null);
});
test('le mois va de paie en paie, même en février', () => {
  const c = cycle(25, new Date(2026, 11, 25, 9).getTime()); assert.equal(new Date(c.debut).getDate(), 25); assert.equal(new Date(c.fin).getMonth(), 0); assert.equal(c.restants, 31); const f = cycle(31, new Date(2027, 1, 10).getTime()); assert.equal(new Date(f.fin).getDate(), 28); assert.equal(new Date(f.debut).getDate(), 31);
  const t = new Date(2026, 11, 27, 18).getTime(), e = { ...VIDE(), revenu: 40000, jourPaie: 25, charges: [{ montant: 9000 }], depenses: [{ t: new Date(2026, 11, 26).getTime(), montant: 1000, cat: 'courses' }, { t: new Date(2026, 11, 27, 12).getTime(), montant: 500, cat: 'transport' }, { t: new Date(2026, 10, 2).getTime(), montant: 9999, cat: 'autre' }] }, m = mois(e, t);
  assert.equal(m.depense, 1500); assert.equal(m.reste, 29500); assert.equal(m.restants, 29); assert.ok(Math.abs(m.parJour - 30000 / 29) < 0.01); assert.ok(Math.abs(m.resteDuJour - (30000 / 29 - 500)) < 0.01);
});
test('projets, kridi et économies : rien n’est compté qui ne soit vrai', () => {
  const x = parSemaine({ cible: 15000, mis: 3000, date: LE + 42 * 864e5 }, LE); assert.equal(x.semaine, 2000); assert.equal(x.pct, 20); assert.deepEqual(kridi([{ sens: 'jedois', montant: 500 }, { sens: 'jedois', montant: 200, regle: 1 }, { sens: 'onmedoit', montant: 300 }]), { jedois: 500, onmedoit: 300 });
  assert.equal(gainDe({ p: 'tomate', q: 2, montant: 120 }, 80), 40); assert.equal(gainDe({ p: 'tomate', q: 2, montant: 200 }, 80), 0); assert.equal(gainDe({ montant: 200 }, 80), 0); assert.equal(gainDe({ p: 'tomate', q: 2, montant: 10 }, 80), 0);
});
test('une sauvegarde abîmée n’empêche pas d’ouvrir', () => { for (const x of [null, 3, 'x', [], { depenses: 'x', foyer: null, caddie: 4 }, { depenses: [null, { montant: 'a' }, { montant: 5, t: 1 }] }]) { const e = nettoyer(x); assert.ok(Array.isArray(e.depenses)); assert.ok(e.foyer.adultes >= 1); assert.ok(Array.isArray(e.caddie.l)); } assert.equal(nettoyer({ depenses: [null, { montant: 'a' }, { montant: 5, t: 1 }] }).depenses.length, 1); });

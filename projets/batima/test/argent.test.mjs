import test from 'node:test';
import assert from 'node:assert/strict';
import { recu } from '../../../sites/batima/js/regles.js';
import { bornes, calcule, moisDe, plusMois } from '../paie.mjs';
import { ouvrir, JOUR } from './aide.mjs';

const pres = (a, b, m) => assert.ok(Math.abs(a - b) < 0.01, `${m || ''} ${a} ≠ ${b}`);

test('les mois tombent juste', () => {
  assert.equal(new Date(plusMois(Date.UTC(2027, 0, 31), 1)).toISOString().slice(0, 10), '2027-02-28'); assert.equal(new Date(plusMois(Date.UTC(2027, 11, 15), 12)).toISOString().slice(0, 10), '2028-12-15');
  assert.equal(moisDe(Date.UTC(2027, 0, 31, 23, 30)), '2027-02', 'minuit passé à Alger'); assert.equal(moisDe(bornes('2027-03')[0]), '2027-03'); assert.equal(moisDe(bornes('2027-03')[1] - 1), '2027-03');
});

test('payer en dinars : rien ne s’ouvre sans la vraie signature et le bon montant', async () => {
  const m = await ouvrir(), p = await m.entre('samia@exemple.dz'), moi = async () => (await p.a('/moi')).d, r = await p.a('/payer', { abo: 'semestre', monnaie: 'da', moyen: 'cib' }); assert.match(r.d.url, /chargily/);
  const envoi = JSON.parse(m.banque[0].body); assert.equal(m.banque[0].url, 'https://pay.chargily.net/test/api/v2/checkouts'); assert.equal(envoi.amount, 5400); assert.equal(envoi.currency, 'dzd'); assert.equal(envoi.payment_method, 'cib'); assert.equal((await moi()).attente, true);
  assert.equal(await m.chargily('chk_1', 5400, 'checkout.paid', 'mauvaise'), 403); assert.equal((await moi()).abonne, false);
  await m.chargily('chk_1', 100); assert.equal((await moi()).abonne, false, 'montant faux'); assert.ok(m.lettres.some((l) => l.a === 'equipe@exemple.dz'));
  assert.equal(await m.chargily('chk_1', 5400), 200); const e = await moi(); assert.equal(e.attente, false); assert.equal(e.abonne, true); assert.equal(e.abo.id, 'semestre'); assert.equal(e.abo.fin, plusMois(m.t, 6));
  m.avance(JOUR); await m.chargily('chk_1', 5400); assert.equal((await moi()).abo.fin, e.abo.fin, 'un message répété ne rallonge rien'); assert.ok(m.lettres.some((l) => l.a === 'samia@exemple.dz' && /abonnement est ouvert/.test(l.sujet)));
  await m.achete(p, 'mois'); assert.equal((await moi()).abo.fin, plusMois(e.abo.fin, 1), 'prolonger ajoute après'); await m.fermer();
});

test('la banque en panne : rien n’est ouvert, rien n’est débité', async () => {
  const m = await ouvrir(), p = await m.entre('a@b.dz'); m.panne = true; assert.equal((await p.a('/payer', { abo: 'an', monnaie: 'da' })).s, 502); assert.equal((await p.a('/moi')).d.attente, false);
  assert.equal((await m.appel('/payer', { abo: 'an' })).s, 401); assert.equal((await p.a('/payer', { abo: 'gratuit' })).s, 400); await m.fermer();
});

test('payer en euros, puis être remboursé', async () => {
  const m = await ouvrir(), p = await m.entre('nadia@exemple.fr'); await p.a('/payer', { abo: 'an', monnaie: 'eur' }); const f = new URLSearchParams(m.banque[0].body); assert.equal(f.get('line_items[0][price_data][unit_amount]'), '8400'); assert.equal(f.get('mode'), 'payment');
  assert.equal(await m.stripe('cs_1', 8400, 'checkout.session.completed', 4000), 403, 'message trop vieux'); assert.equal(await m.stripe('cs_1', 8400), 200); assert.equal((await p.a('/moi')).d.abonne, true);
  m.avance(6 * JOUR); const r = await p.a('/rembourser', {}); assert.equal(r.s, 200); assert.match(r.d.message, /84 €/); assert.ok(m.banque.some((b) => b.url.endsWith('/refunds'))); assert.equal((await p.a('/moi')).d.abonne, false); assert.equal((await p.a('/rembourser', {})).s, 400, 'pas deux fois'); await m.fermer();
});

test('en dinars, le remboursement se fait à la main ; après sept jours, c’est fini', async () => {
  const m = await ouvrir(), p = await m.entre('a@b.dz'), q = await m.entre('c@d.dz'), e = await m.entre('equipe@exemple.dz'); await m.achete(p); await m.achete(q); await p.a('/rembourser', {});
  const l = (await e.a('/equipe/argent')).d; assert.equal(l.rembourser.length, 1); assert.equal(l.abonnes, 1); assert.equal((await e.a('/equipe/rembourse', { id: l.rembourser[0].id })).d.rembourser.length, 0);
  m.avance(7 * JOUR + 1); assert.equal((await q.a('/rembourser', {})).s, 400); await m.fermer();
});

test('la moitié du net va aux formateurs regardés, abonné par abonné, à la minute', async () => {
  const m = await ouvrir(); m.fixe(Date.UTC(2027, 1, 2, 19)); const y = await m.formateur('yasmine@exemple.dz', 'Yasmine'), k = await m.formateur('karim@exemple.dz', 'Karim'), cy = await m.enLigne(y, 'Coudre un ourlet'), ck = await m.enLigne(k, 'Poser du carrelage');
  const a = await m.entre('a@b.dz'), b = await m.entre('c@d.dz'), c = await m.entre('e@f.dz'); await m.achete(a, 'mois', 'da', y.code); await m.achete(b, 'an'); await m.achete(c, 'mois');
  await m.regarde(a, cy, 'lecon1', 300); await m.regarde(b, cy, 'lecon2', 600); await m.regarde(b, ck, 'lecon2', 300); // c ne regarde rien
  const r = calcule(m.base, '2027-02'), fa = recu(1200).formateurs, fb = recu(700).formateurs, amene = recu(1200).net * 0.2, Y = r.formateurs[y.id], K = r.formateurs[k.id];
  assert.equal(Y.secondes, 900); pres(Y.parrainDa, amene); assert.equal(Y.amenes, 1); pres(Y.da, fa + fb * 2 / 3 + amene, 'Yasmine'); pres(K.da, fb / 3, 'Karim'); const t = r.total.da; pres(t.reserve, fa, 'c n’a rien regardé'); pres(t.produit, 3100); pres(t.tva + t.frais + t.formateurs + t.maison + amene, 3100, 'pas un dinar perdu');
  // le mois d'après : l'abonnement d'un an donne encore sa part, les abonnements d'un mois sont finis
  m.fixe(Date.UTC(2027, 2, 4)); await m.regarde(b, ck, 'lecon1', 60); const s = calcule(m.base, '2027-03'); pres(s.formateurs[k.id].da, fb); assert.equal(s.formateurs[y.id], undefined); pres(s.total.da.produit, 700);
  const ch = (await k.a('/studio/chiffres')).d; pres(ch.gain, fb); assert.equal(ch.eleves, 1); await m.fermer();
});

test('tricher ne rapporte rien', async () => {
  const m = await ouvrir(), y = await m.formateur('yasmine@exemple.dz', 'Yasmine'), c = await m.enLigne(y, 'Coudre un ourlet', 2, 100), p = await m.entre('a@b.dz'), payees = (x) => m.base.un('SELECT COALESCE(SUM(payees), 0) AS s FROM minutes WHERE compte = (SELECT id FROM comptes WHERE courriel = ?)', x).s;
  await m.regarde(p, c, 'lecon1', 60); assert.equal(payees('a@b.dz'), 0, 'sans abonnement, une vue n’est pas payée');
  await m.achete(p); await m.regarde(p, c, 'lecon2', 600); assert.equal(payees('a@b.dz'), 200, 'deux fois la durée de la leçon par mois, pas plus');
  for (let i = 0; i < 20; i++) await p.a('/avancer', { cours: c.id, lecon: 'lecon1', plus: 90, position: 1 }); assert.ok(payees('a@b.dz') <= 320, 'pas plus vite que l’horloge');
  await m.achete(y, 'mois', 'da', y.code); await m.regarde(y, c, 'lecon2', 60); assert.equal(payees('yasmine@exemple.dz'), 0, 'regarder ses propres cours ne paie pas'); assert.equal(calcule(m.base, '2027-01').formateurs[y.id].amenes, 0, 'on ne s’amène pas soi-même'); await m.fermer();
});

test('le mois s’arrête tout seul le 9, se fige, et passe sous le seuil au mois suivant', async () => {
  const m = await ouvrir(), y = await m.formateur('yasmine@exemple.dz', 'Yasmine'), c = await m.enLigne(y), gens = await Promise.all([1, 2, 3, 4].map((i) => m.entre(`p${i}@b.dz`))); await m.achete(gens[0], 'an'); await m.regarde(gens[0], c, 'lecon2', 60);
  const un = Math.round(recu(700).formateurs), argent = async () => (await m.equipe.a('/equipe/argent')).d; m.fixe(Date.UTC(2027, 1, 7)); m.s.menage(); assert.equal(m.base.un('SELECT COUNT(*) AS n FROM clotures').n, 0, 'trop tôt');
  m.fixe(Date.UTC(2027, 1, 9)); m.s.menage(); m.s.menage(); assert.equal(m.base.un('SELECT COUNT(*) AS n FROM clotures').n, 1); let a = await argent(); assert.equal(a.aVerser.length, 0); assert.equal(a.reporte, 1, `${un} DA : sous le seuil, on reporte`);
  for (const g of gens) { if (g !== gens[0]) await m.achete(g, 'mois', 'da', y.code); await m.regarde(g, c, 'lecon2', 60); } m.fixe(Date.UTC(2027, 3, 20)); m.s.menage(); assert.equal(m.base.un('SELECT COUNT(*) AS n FROM clotures').n, 3, 'les mois oubliés s’arrêtent dans l’ordre');
  a = await argent(); const fevrier = Math.round(recu(700).formateurs + 3 * recu(1200).formateurs + 3 * recu(1200).net * 0.2); assert.equal(a.aVerser[0].da, un + fevrier); assert.equal(a.aVerser[0].rib, '007 0001'); assert.match(a.aVerser[0].mois, /janvier 2027 à/);
  const v = (await m.equipe.a('/equipe/verser', { id: a.aVerser[0].id })).d; assert.equal(v.aVerser.length, 0); assert.ok(m.lettres.some((l) => l.a === 'yasmine@exemple.dz' && /versement est parti/.test(l.sujet))); assert.match((await y.a('/studio/chiffres')).d.versements.at(-1).etat, /^Versé/); await m.fermer();
});

test('un mot une semaine avant la fin, une seule fois', async () => {
  const m = await ouvrir(), p = await m.entre('samia@exemple.dz', 'Samia'); await m.achete(p); const n = () => m.lettres.filter((l) => /finit bientôt/.test(l.sujet)).length;
  m.s.menage(); assert.equal(n(), 0); m.avance(25 * JOUR); m.s.menage(); m.s.menage(); assert.equal(n(), 1); await m.achete(p); m.avance(4 * JOUR); m.s.menage(); assert.equal(n(), 1, 'prolongé : pas de rappel'); await m.fermer();
});

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { carburant, credit, FAITMAISON, formats, petit, POMPE, vente } from '../../../sites/chhal/js/calculs.js';
import { PAR_ID } from '../../../sites/chhal/js/catalogue.js';
import { duLien, enLien, promoPropre, adresseSure } from '../../../sites/chhal/js/partage.js';

test('achat par facilité : le surcoût et le vrai taux', () => {
  const r = credit({ comptant: 80000, mois: 12, mensualite: 9000 }); assert.equal(r.total, 108000); assert.equal(r.surcout, 28000); assert.equal(Math.round(r.pct), 35); assert.equal(r.moisComptant, 9);
  // le taux redonne bien le prix comptant quand on actualise les mensualités
  const i = (1 + r.taux / 100) ** (1 / 12) - 1, v = Array.from({ length: 12 }, (_, k) => 9000 / (1 + i) ** (k + 1)).reduce((a, b) => a + b); assert.ok(Math.abs(v - 80000) < 5, String(v));
  assert.equal(credit({ comptant: 90000, mois: 10, mensualite: 9000 }).surcout, 0); assert.equal(credit({ comptant: 90000, mois: 10, mensualite: 9000 }).taux, null); assert.equal(credit({ comptant: 0, mois: 3, mensualite: 5 }), null);
});
test('carburant : essence contre sirghaz', () => {
  const r = carburant({ type: 'essence', conso: 7, km: 40, jours: 26, kit: 80000, places: 2 }), e = 0.07 * 40 * 26 * POMPE.essence; assert.ok(Math.abs(r.mois - e) < 1e-6); assert.ok(Math.abs(r.gain - (e - 0.084 * 40 * 26 * POMPE.gpl)) < 1e-6); assert.ok(Math.abs(r.rembourse * r.gain - 80000) < 1e-6); assert.equal(carburant({ type: 'gpl', conso: 7, km: 40, kit: 1 }).rembourse, null); assert.equal(carburant({ conso: 0, km: 10 }), null);
});
test('petits riens et formats', () => {
  assert.equal(petit({ prix: 50, fois: 7 }).an, 18200); const f = formats([{ prix: 120, q: 250, unite: 'g' }, { prix: 400, q: 1, unite: 'kg' }]); assert.equal(f.meilleur, 1); assert.equal(f.ecart, 17); assert.equal(formats([{ prix: 120, q: 250, unite: 'g' }]), null);
});
test('vendre : le coût, le gain et le prix conseillé', () => {
  const r = vente({ matiere: 60, autres: 20, n: 20, prix: 30, heures: 2, fournees: 3, objectif: 200 }); assert.equal(r.cout, 4); assert.equal(r.gain, 520); assert.equal(r.heure, 260); assert.equal(r.mois, 6760); assert.equal(r.conseille, 25); assert.equal(vente({ matiere: 1, n: 0 }), null);
  for (const m of FAITMAISON) for (const id of Object.keys(m.ing)) assert.ok(PAR_ID[id], `${m.id} : ${id}`);
});
test('une promo tient dans un lien et revient identique, même en arabe', () => {
  const p = promoPropre({ magasin: 'سوبيرات النور', ou: 'Cité 500', w: 43, fin: '2027-01-31', lien: 'https://www.facebook.com/x', lignes: [{ id: 'huile', q: 5, prix: 620, ancien: 650 }, { id: 'poulet', q: 1, prix: 410 }] }); assert.deepEqual(duLien(enLien(p)), p); assert.match(enLien(p), /^[\w-]+$/);
});
test('un lien fabriqué ne fait rien entrer de dangereux', () => {
  for (const x of ['', 'abc', 'W10', enLien({ magasin: 'x', ou: '', w: 1, fin: null, lien: '', lignes: [] })]) assert.equal(duLien(x), null);
  const p = promoPropre({ magasin: 'x'.repeat(500), w: 999, fin: 'demain', lien: 'javascript:alert(1)', lignes: [{ id: '__proto__', q: 1, prix: 5 }, { id: 'sucre', q: '1', prix: '90', ancien: 50 }, { id: 'sucre', q: -1, prix: 90 }] });
  assert.equal(p.magasin.length, 60); assert.equal(p.w, null); assert.equal(p.fin, null); assert.equal(p.lien, ''); assert.deepEqual(p.lignes, [{ id: 'sucre', q: 1, prix: 90, ancien: null }]);
  for (const u of ['http://x.dz/a', 'https://x"onclick=1', 'data:text/html,x', 'https://a b']) assert.equal(adresseSure(u), '', u);
});

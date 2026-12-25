import assert from 'node:assert/strict';
import { test } from 'node:test';
import { collecter, defaut, enTexte, filtrer, integrer, nettoyerMois, vide } from '../releve/collecter.mjs';
import { produitDe } from '../releve/lexique.mjs';
import { lireJijel, lireMila, lireMois, lireTiziOuzou } from '../releve/sources.mjs';

const tr = (...c) => `<tr>${c.map((x) => `<td><span>${x}</span></td>`).join('')}</tr>`;
test('Tizi-Ouzou : la date, le gros, le détail et la fourchette', () => {
  const r = lireTiziOuzou(`<h2>Prix journaliers des produits de large consommation du 23/12/2026</h2><table>${tr('Produits', 'Unité', 'Gros', 'Détail', 'Min', 'Max')}${tr('Pomme de terre', 'Kg', '65,00', '85,00', '80,00', '90,00')}${tr('Tomate', 'Kg', '50', '80', '70', '100')}</table>`);
  assert.equal(r.date, '2026-12-23'); assert.deepEqual(r.prix['pomme-de-terre'], [65, 85, 80, 90]); assert.equal(r.prix.tomate[1], 80);
});
test('Jijel : la quantité écrite dans le nom est ramenée au litre ou au kilo', () => {
  const r = lireJijel(`<p>Journée du 24-12-2026</p><table>${tr('Huile de table 5L', '620,00', '650,00')}${tr('Oignon sec 1 Kg', '100', '130')}</table>`);
  assert.equal(r.date, '2026-12-24'); assert.equal(r.prix.huile[1], 130); assert.equal(r.prix.oignon[1], 130);
});
test('Mila : les colonnes du PDF', () => {
  const r = lireMila('  Relevé des prix 2026-12- 24\n  Pomme de terre        1 Kg     60.00    80.00    70.00    90.00\n  Orange     1 Kg   100.00  140.00  120.00  160.00\n');
  assert.equal(r.date, '2026-12-24'); assert.deepEqual(r.prix['pomme-de-terre'], [60, 80, 70, 90]); assert.equal(r.prix.orange[1], 140);
});
test('le relevé du mois', () => { assert.equal(lireMois('  Tomate      Kg     60,00    80,00   100,00\n').prix.tomate[1], 90); });
test('un relevé sans date, du futur, trop vieux ou presque vide est refusé', () => {
  const plein = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`p${i}`, [1, 2, 2, 2]])); assert.match(defaut({ date: null, prix: plein }, '2026-12-25'), /date/); assert.match(defaut({ date: '2027-01-05', prix: plein }, '2026-12-25'), /futur/);
  assert.match(defaut({ date: '2023-10-12', prix: plein }, '2026-12-25'), /vieux/); assert.match(defaut({ date: '2026-12-24', prix: { a: [1, 1, 1, 1] } }, '2026-12-25'), /1 produits/); assert.equal(defaut({ date: '2026-12-24', prix: plein }, '2026-12-25'), null);
});
test('un prix aberrant est mis de côté, une vraie hausse passe', () => {
  const { bons, douteux } = filtrer({ tomate: [0, 800, 800, 800], oignon: [0, 180, 180, 180] }, { tomate: [0, 80, 80, 80], oignon: [0, 120, 120, 120] }, []); assert.deepEqual(douteux, ['tomate']); assert.equal(bons.oignon[1], 180);
  const m = Object.fromEntries([1, 2, 3, 4, 5, 6].map((i) => [`2026-0${i}`, { banane: i === 4 ? 75 : 400 }])); nettoyerMois(m); assert.equal(m['2026-04'].banane, undefined); assert.equal(m['2026-05'].banane, 400);
});
test('une source en panne garde ses derniers bons prix, avec leur date', async () => {
  const prix = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`p${i}`, [1, 2, 2, 2]])), d = vide(); integrer(d, { w: 15, nom: 'T', editeur: 'E', page: 'u' }, [{ date: '2026-12-20', prix }], '2026-12-21');
  const r = await collecter({ ancien: d, aujourdhui: '2026-12-25', mois: false, sources: [{ w: 15, nom: 'T', lire: async () => { throw new Error('503'); } }] }); assert.equal(r.change, false); assert.equal(r.d.releves[0].date, '2026-12-20'); assert.match(r.bilan[0], /injoignable/);
  assert.deepEqual(JSON.parse(enTexte(r.d)), r.d);
});
test('les noms officiels tombent sur le bon produit', () => { for (const [n, id] of [['Pomme de terre', 'pomme-de-terre'], ['Pomme locale', 'pomme'], ['Haricot vert', 'haricot-vert'], ['Haricots secs', 'haricots'], ['Tomate fraiche', 'tomate']]) assert.equal(produitDe(n), id, n); });

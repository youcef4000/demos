import assert from 'node:assert/strict';
import { test } from 'node:test';
import { PACKS } from '../../../sites/filmini/js/marque.js';
import { DUREES, FORMATS, IMAGES, NIVEAUX, PACK, VIDEOS, compose, demandeUnePersonne, prix, recette } from '../../../sites/filmini/js/recettes.js';
import { MODELES } from '../modeles.mjs';

const TAUX = 250; // dinars pour un dollar au marché parallèle, celui que paie vraiment le propriétaire ; à mettre à jour
test('chaque niveau laisse au moins un tiers du prix, même dans le pack le moins cher', () => {
  const credit = Math.min(...PACKS.map((p) => p.da / p.credits));
  for (const type of ['image', 'video']) for (const [k, n] of Object.entries(NIVEAUX[type])) for (const duree of type === 'image' ? [0] : DUREES.filter((d) => d <= n.max)) {
    const vendu = prix(type, k, { duree }) * credit, coute = (MODELES[type][k].cout({ duree }) + 0.003) * TAUX; assert.ok(coute <= vendu * 0.67, `${type} ${k} ${duree}s : vendu ${vendu.toFixed(0)} DA, coûte ${coute.toFixed(0)} DA`);
  }
});
test('chaque niveau a son modèle, et le modèle reçoit ce qu’il connaît', () => {
  for (const t of ['image', 'video']) { assert.deepEqual(Object.keys(NIVEAUX[t]), Object.keys(MODELES[t])); for (const f of Object.keys(FORMATS[t])) for (const m of Object.values(MODELES[t])) { const e = m.entree({ prompt: 'x', photos: ['p'], format: f, duree: 5, son: 'muet' }); assert.ok(['9:16', '1:1', '16:9', '3:4', '4:5'].includes(e.aspect_ratio)); if (t === 'video') assert.notEqual(e.aspect_ratio, '4:5'); } }
});
test('chaque recette donne un prompt complet, sans trou, avec les deux règles de la maison', () => {
  for (const [t, l] of [['video', VIDEOS], ['image', IMAGES]]) for (const r of l) for (const mains of [true, false]) { const p = compose(t, { recette: r.id, mains, duree: 10, photos: 2 }); assert.doesNotMatch(p, /[{}|]|undefined|NaN/, r.id); assert.match(p, /no person is visible/); assert.match(p, /exact item shown/); assert.match(p, /not a 3D render/); if (t === 'video' && !mains && r.sansMains !== false) assert.doesNotMatch(p.replace(/No hands either.*/s, ''), /\bhands?\b(?!held)/i, r.id); }
  for (const id of PACK) assert.ok(recette('image', id));
});
test('la garde arrête les personnes, pas les clients', () => {
  for (const x of ['une femme qui tient le produit', 'a young woman holding it', 'avec un avatar', 'une influenceuse', 'des hommes qui parlent', 'une belle fille qui sourit', 'بنت تحمل المنتج', 'selfie dans un miroir']) assert.equal(demandeUnePersonne(x), true, x);
  for (const x of ['crème pour femme', 'jouet pour enfants de 3 ans', 'soin du visage', 'face avant bien lisible', 'sac pour homme en cuir', 'parfum femme sur du marbre', 'un modèle noir et un modèle beige']) assert.equal(demandeUnePersonne(x), false, x);
});

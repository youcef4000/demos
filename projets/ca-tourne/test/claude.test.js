import test from 'node:test';
import assert from 'node:assert/strict';
import { consigne, accorde } from '../../../sites/ca-tourne/js/claude.js';
import { ecrisScenario, lisIdee } from '../../../sites/ca-tourne/js/scenario.js';

const idee = 'Une story de 15 secondes pour mon huile d’olive « Tala ». Avantages : première pression à froid, livraison 58 wilayas. 1 200 DA.', i = lisIdee(idee), donnees = { nom: i.nom, prix: i.prix, arguments: i.arguments };
const refais = style => ecrisScenario({ idee: i, style, format: '9:16', duree: 15 }), base = refais('nature'), textes = sc => sc.plans.flatMap(p => Object.values(p.texte));
const juste = sc => { assert.equal(sc.plans.reduce((s, p) => s + p.temps, 0), sc.mesures * 4); assert.equal(sc.plans.at(-1).type, 'final'); for (const p of sc.plans) if (p.texte.titre && p.type !== 'final') { assert.ok(p.temps * 60 / sc.bpm >= 1.1, `${p.type} ${p.temps}`); assert.ok(!['macro', 'montee', 'eclats'].includes(p.type)); } };

test('la consigne donne les règles, les durées et les textes de la personne', () => {
  const c = consigne({ idee, donnees, base, images: ['la photo du produit'] });
  for (const m of ['Tala', 'première pression à froid', `exactement ${base.mesures * 4} temps`, 'N\'invente jamais un prix', 'la photo du produit']) assert.ok(c.includes(m), m);
});

test('une réponse correcte devient un film juste, dans l’ambiance choisie', () => {
  const sc = accorde({ style: 'dunes', note: 'Verre sombre, soleil bas.', plans: [{ type: 'silhouette', temps: 4, texte: { titre: 'Le soleil d’abord.' } }, { type: 'mot', temps: 4, texte: { mot: 'Tala' } }, { type: 'orbite', temps: 4, texte: { titre: 'Première pression à froid' } }, { type: 'prix', temps: 4, texte: { prix: '1 200 DA' } }, { type: 'final', temps: 6, texte: { cta: 'Commandez' } }] }, { refais, idee, donnees });
  juste(sc); assert.equal(sc.style, 'dunes'); assert.equal(sc.palette.fond, refais('dunes').palette.fond); assert.ok(sc.plans[0].touche); assert.ok(textes(sc).some(t => t.includes('Livraison 58 wilayas')), 'argument oublié par Claude, remis par le moteur'); assert.equal(sc.note, 'Verre sombre, soleil bas.');
});

test('prix, chiffres et contacts inventés sont retirés', () => {
  const sc = accorde({ style: 'pop', plans: [{ type: 'vertige', temps: 4, texte: { titre: 'Déjà 10 000 clients' } }, { type: 'prix', temps: 4, texte: { prix: '99 €', avant: '199 €' } }, { type: 'final', temps: 8, texte: { titre: 'Tala', sous: '-50 % aujourd’hui', contact: '0555 00 00 00' } }] }, { refais, idee, donnees });
  juste(sc); const t = textes(sc).join(' '); assert.doesNotMatch(t, /10 000|99|50 %|0555/); assert.ok(t.includes(i.prix));
});

test('les réponses étranges ne cassent rien', () => {
  for (const r of [null, 'texte', {}, { plans: [] }, { plans: [{ type: 'x' }] }]) assert.throws(() => accorde(r, { refais, idee, donnees }));
  const sc = accorde({ style: 'zzz', plans: [{ type: 'prix' }, { type: 'final', texte: { titre: 7 } }, { type: 'macro', temps: 1, texte: { titre: 'Une phrase ici' } }, { type: 'orbite', temps: 1e6, texte: { titre: '<b>x</b>' } }] }, { refais, fixe: { style: 'luxe' }, idee, donnees }); juste(sc); assert.equal(sc.style, 'luxe');
});

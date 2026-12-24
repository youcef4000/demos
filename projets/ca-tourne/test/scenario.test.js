import test from 'node:test';
import assert from 'node:assert/strict';
import { lisIdee, ecrisScenario, verifie, FORMATS, DUREES } from '../../../sites/ca-tourne/js/scenario.js';
import { CLES } from '../../../sites/ca-tourne/js/styles.js';

const IDEE = 'Une story de 20 secondes pour mon huile d’olive « Tala », ambiance soleil du matin, 1 200 DA. Avantages : première pression à froid, livraison 58 wilayas, bouteille en verre.';
const textes = sc => sc.plans.flatMap(p => Object.values(p.texte || {})).filter(Boolean);

test('la phrase est lue : nom, prix, durée, format, arguments', () => {
  const i = lisIdee(IDEE);
  assert.equal(i.nom, 'Tala'); assert.match(i.prix, /^1.?200.?DA$/); assert.equal(i.duree, 20); assert.equal(i.format, '9:16');
  assert.deepEqual(i.arguments, ['Première pression à froid', 'Livraison 58 wilayas', 'Bouteille en verre']);
});

test('chaque film dure exactement ce qui est demandé, dans toutes les ambiances', () => {
  for (const style of CLES) for (const duree of DUREES) for (let graine = 1; graine < 9; graine++) {
    const sc = ecrisScenario({ idee: lisIdee(IDEE), style, duree, graine }), temps = sc.plans.reduce((s, p) => s + p.temps, 0);
    assert.equal(temps, sc.mesures * 4); assert.ok(Math.abs(temps * 60 / sc.bpm - duree) < 1e-6, `${style} ${duree}`);
    assert.equal(sc.plans.at(-1).type, 'final');
  }
});

test('aucun argument, nom ou prix donné n’est perdu', () => {
  const i = lisIdee(IDEE);
  for (const style of CLES) for (const duree of DUREES) for (let graine = 1; graine < 9; graine++) {
    const T = textes(ecrisScenario({ idee: i, style, duree, graine }));
    for (const t of [...i.arguments, i.nom, i.prix]) assert.ok(T.includes(t), `« ${t} » absent : ${style} ${duree} s, prise ${graine}`);
  }
});

test('un texte a le temps d’être lu et ne cache pas un gros plan', () => {
  const i = lisIdee(IDEE);
  for (const style of CLES) for (const duree of DUREES) for (let graine = 1; graine < 9; graine++) {
    const sc = ecrisScenario({ idee: i, style, duree, graine });
    for (const p of sc.plans) if (p.texte?.titre) { assert.ok(p.temps * 60 / sc.bpm >= 1.2, `${style} ${duree} ${p.type}`); assert.ok(!['macro', 'montee', 'eclats'].includes(p.type), p.type); }
  }
});

test('rien n’est inventé : ni prix, ni chiffre, ni avis', () => {
  for (const style of CLES) for (let graine = 1; graine < 9; graine++) {
    const T = textes(ecrisScenario({ idee: lisIdee('Un film pour ma bougie'), style, duree: 20, graine })).join(' ');
    assert.doesNotMatch(T, /\d|€|\$|DA\b|%|★|avis|clients|meilleur|garanti|n°/i, `${style} : ${T}`);
  }
});

test('l’arabe est reconnu', () => {
  const i = lisIdee('فيديو لعطر « ياسمين » فاخر السعر 3500 DA'); assert.equal(i.nom, 'ياسمين'); assert.equal(i.langue, 'ar');
});

test('une vidéo modèle impose son découpage', () => {
  const plans = [1.9, .9, .9, 1.9, 1.9, 1, 1, 1.6, 3.9].reduce((a, d) => { const t0 = a.at(-1)?.t1 ?? 0; a.push({ t0, t1: t0 + d, mvt: 'avance' }); return a; }, []);
  const sc = ecrisScenario({ idee: {}, modele: { duree: 15, bpm: 128, plans, energie: .8, format: '9:16', couleurs: [] } });
  assert.equal(sc.duree, 15); assert.ok(Math.abs(sc.plans.length - plans.length) <= 2, `${sc.plans.length} plans pour ${plans.length}`); assert.ok(Math.abs(sc.bpm - 128) < 6);
});

test('un scénario venu d’ailleurs est nettoyé', () => {
  const base = ecrisScenario({ idee: {}, duree: 15 }), v = verifie({ style: '<x>', format: '3:1', duree: 999, bpm: 'NaN', palette: { fond: 'url(x)' }, plans: [{ type: 'orbite', temps: 1e9, raccord: 'x', texte: { titre: 'a'.repeat(500), onload: 'x' } }, { type: 'inconnu' }, { type: 'final', temps: 4 }] }, base);
  assert.equal(v.style, base.style); assert.ok(FORMATS[v.format]); assert.equal(v.duree, 15); assert.equal(v.palette.fond, base.palette.fond);
  assert.equal(v.plans.length, 2); assert.equal(v.plans.reduce((s, p) => s + p.temps, 0), v.mesures * 4); assert.ok(v.plans[0].texte.titre.length <= 80); assert.equal(v.plans[0].texte.onload, undefined);
});

test('un nom ou un slogan ne choisit pas l’ambiance', () => {
  assert.equal(lisIdee('Parfum « Ambre N° 19 », 15 secondes. Slogan : La nuit vous va bien.').style, 'luxe'); assert.equal(lisIdee('Mon savon, ambiance « néon »').style, 'neon'); assert.equal(lisIdee(IDEE).style, 'nature');
});

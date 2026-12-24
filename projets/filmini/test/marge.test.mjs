import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DUREES, FORMATS, IMAGES, NIVEAUX, PACK, VIDEOS, compose, demandeUnePersonne, prix, recette } from '../../../sites/filmini/js/recettes.js';
import { MODELES } from '../modeles.mjs';
import { MARGE, manques, marge, tarif, utile, voieDe } from '../veille.mjs';

test('chaque niveau laisse au moins un tiers du prix, même dans le pack le moins cher et chez le secours', () => {
  for (const type of ['image', 'video']) for (const [k, n] of Object.entries(NIVEAUX[type])) for (const v of MODELES[type][k]) for (const duree of type === 'image' ? [0] : DUREES.filter((d) => d <= Math.min(n.max, v.max || 99))) {
    const m = marge(type, k, v.cout({ duree, photos: Array(v.photos).fill('p') }), duree); assert.ok(m >= MARGE, `${type} ${k} ${duree}s chez ${v.chez} : il reste ${(m * 100).toFixed(0)} %`);
  }
});
test('chaque niveau passe d’abord par OpenRouter, avec un secours, et le modèle reçoit ce qu’il connaît', () => {
  for (const t of ['image', 'video']) { assert.deepEqual(Object.keys(NIVEAUX[t]), Object.keys(MODELES[t])); for (const f of Object.keys(FORMATS[t])) for (const l of Object.values(MODELES[t])) { assert.deepEqual(l.map((v) => v.chez), ['openrouter', 'fal']); for (const m of l) { const e = m.entree({ prompt: 'x', photos: ['p'], format: f, duree: 5, son: 'muet' }); assert.ok(['9:16', '1:1', '16:9', '3:4', '4:5'].includes(e.aspect_ratio)); if (t === 'video') assert.notEqual(e.aspect_ratio, '4:5'); if (m.chez === 'openrouter') assert.deepEqual(e.input_references, [{ type: 'image_url', image_url: { url: 'p' } }]); } } }
});
test('le tarif d’un modèle se lit dans la liste, quelle que soit sa façon de l’écrire', () => {
  const p = (pricing_skus, d = '720p') => tarif({ pricing_skus }, d)?.seconde;
  assert.ok(Math.abs(p({ video_tokens: '0.0000047', video_tokens_1080p: '0.0000042' }) - 0.1015) < 1e-3); assert.equal(p({ duration_seconds: '0.08', duration_seconds_480p: '0.05' }, '480p'), 0.05); assert.equal(p({ video_output_seconds_720p: '0.08' }), 0.08); assert.equal(p({ cents_per_video_output_second_720p: '3' }), 0.03);
  assert.equal(p({ duration_seconds_720p: '0.02', reference_duration_seconds_720p: '0.05' }), 0.05); assert.equal(p({ mystere: '1' }), undefined); assert.equal(tarif({ pricing_skus: { cents_per_image_input: '1', cents_per_video_output_second_720p: '3' } }, '720p').parPhoto, 0.01);
});
const F = { id: 'x/y', name: 'Y', required_input_modalities: ['text'], input_modalities: [{ type: 'text' }, { type: 'image' }], supported_durations: [5, 8, 10, 15, 20, 30], supported_aspect_ratios: ['9:16', '1:1', '16:9'], supported_resolutions: ['480p', '720p'], output_modalities: [{ supported_parameters: {} }], pricing_skus: { duration_seconds: '0.05' } };
test('la veille écarte les avatars et dit ce qui manque à un modèle', () => {
  assert.equal(utile('video', F), true); assert.equal(utile('video', { ...F, id: 'heygen/avatar-9' }), false); assert.equal(utile('video', { ...F, name: 'Super Avatar' }), false); assert.equal(utile('video', { ...F, required_input_modalities: ['video'] }), false); assert.equal(utile('image', { id: 'a/b', name: 'B', supported_parameters: {} }), false);
  assert.deepEqual(manques('video', 'pro', F), []); assert.deepEqual(manques('video', 'pro', { ...F, supported_aspect_ratios: ['9:16', '16:9'], supported_durations: [5, 8, 10] }), ['pas de format 1:1', 'pas de vidéo de 15, 20, 30 s']);
  assert.equal(voieDe('video', 'rapide', F).entree({ prompt: 'x', photos: [], format: '9:16', duree: 5 }).resolution, '480p'); assert.equal('generate_audio' in voieDe('video', 'pro', F).entree({ prompt: 'x', photos: [], format: '9:16', duree: 5 }), false);
});
test('chaque recette donne un prompt complet, sans trou, avec les deux règles de la maison', () => {
  for (const [t, l] of [['video', VIDEOS], ['image', IMAGES]]) for (const r of l) for (const mains of [true, false]) { const p = compose(t, { recette: r.id, mains, duree: 10, photos: 2 }); assert.doesNotMatch(p, /[{}|]|undefined|NaN/, r.id); assert.match(p, /no person is visible/); assert.match(p, /exact item shown/); assert.match(p, /not a 3D render/); if (t === 'video' && !mains && r.sansMains !== false) assert.doesNotMatch(p.replace(/No hands either.*/s, ''), /\bhands?\b(?!held)/i, r.id); }
  for (const id of PACK) assert.ok(recette('image', id));
});
test('la garde arrête les personnes, pas les clients', () => {
  for (const x of ['une femme qui tient le produit', 'a young woman holding it', 'avec un avatar', 'une influenceuse', 'des hommes qui parlent', 'une belle fille qui sourit', 'بنت تحمل المنتج', 'selfie dans un miroir']) assert.equal(demandeUnePersonne(x), true, x);
  for (const x of ['crème pour femme', 'jouet pour enfants de 3 ans', 'soin du visage', 'face avant bien lisible', 'sac pour homme en cuir', 'parfum femme sur du marbre', 'un modèle noir et un modèle beige']) assert.equal(demandeUnePersonne(x), false, x);
});

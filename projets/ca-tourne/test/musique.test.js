import test from 'node:test';
import assert from 'node:assert/strict';
import { compose } from '../../../sites/ca-tourne/js/musique.js';
import { tempo } from '../../../sites/ca-tourne/js/scenario.js';
import { CLES, STYLES } from '../../../sites/ca-tourne/js/styles.js';

for (const k of CLES) test(`musique ${STYLES[k].nom} : bonne durée, propre, sans saturation`, () => {
  const S = STYLES[k], m = compose({ genre: S.musique, ...tempo(S.bpm, 15), duree: 15, energie: S.energie, graine: 1 });
  assert.equal(m.g.length, 15 * 48000); let pic = 0, e = 0; for (const v of [m.g, m.d]) for (const x of v) { assert.ok(Number.isFinite(x)); pic = Math.max(pic, Math.abs(x)); e += x * x; }
  const rms = Math.sqrt(e / (2 * m.g.length)); assert.ok(pic <= 1 && pic > .5, `pic ${pic}`); assert.ok(rms > .06 && rms < .35, `niveau ${rms}`);
  assert.ok(Math.abs(m.g.at(-1)) < .02, 'la fin ne claque pas');
});

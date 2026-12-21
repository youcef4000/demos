import test from 'node:test';
import assert from 'node:assert/strict';
import { lien, chercher, portee, normaliserTel, dispoActuelle, visiblePour, SEUIL_PUBLIC } from '../../../sites/referini/app/js/moteur.js';

const carnets = (o) => new Map(Object.entries(o).map(([k, v]) => [k, new Set(v)]));

test('numéros algériens : toutes les écritures donnent la même forme', () => {
  for (const s of ['0550 12 34 56', '0550.12.34.56', '+213 550 12 34 56', '00213550123456', '213550123456', '+213 (0) 550 12 34 56', '٠٥٥٠١٢٣٤٥٦', '550123456']) assert.equal(normaliserTel(s), '+213550123456', s);
  for (const s of ['', '12', 'abc', '0150123456', '055012345']) assert.equal(normaliserTel(s), null, s);
});

test('le contact en commun compte dans un sens comme dans l’autre', () => {
  assert.equal(lien({ moi: 'm', cible: 'p', carnets: carnets({ m: ['k'], p: ['k'] }) }).degre, 2);
  assert.equal(lien({ moi: 'm', cible: 'p', carnets: carnets({ m: ['k'], k: ['p'] }) }).degre, 2);
  assert.equal(lien({ moi: 'm', cible: 'p', carnets: carnets({ m: ['k'], p: ['k'], k: ['p'] }) }).communs[0].reciproque, true);
  assert.equal(lien({ moi: 'm', cible: 'p', carnets: carnets({ m: ['k'], p: ['z'] }) }).degre, 0);
});

test('contact direct, cercle suivant, personne écartée', () => {
  assert.equal(lien({ moi: 'm', cible: 'p', carnets: carnets({ m: ['p'] }) }).degre, 1);
  const loin = lien({ moi: 'm', cible: 'p', carnets: carnets({ m: ['k'], k: ['z'], z: ['p'] }) });
  assert.deepEqual([loin.degre, loin.pont], [3, 'k']);
  const c = carnets({ m: ['k'], p: ['k'] });
  assert.equal(lien({ moi: 'm', cible: 'p', carnets: c, opposes: new Set(['k']) }).degre, 0);
  assert.equal(lien({ moi: 'm', cible: 'p', carnets: c, muets: new Set(['k']) }).degre, 0, 'il refuse de servir d’intermédiaire');
  assert.equal(lien({ moi: 'm', cible: 'k', carnets: c, muets: new Set(['k']) }).degre, 1, 'mais on peut toujours le trouver, lui');
});

test('un numéro que tout le monde a ne crée pas de lien', () => {
  assert.equal(lien({ moi: 'm', cible: 'p', carnets: carnets({ m: ['taxi'], p: ['taxi'] }), frequence: () => SEUIL_PUBLIC + 1 }).degre, 0);
});

test('une recommandation passe devant, une disponibilité périmée passe derrière', () => {
  const p = (cle, o) => ({ id: cle, cle, cherche: true, metiers: ['plombier'], wilaya: 16, visibilite: 2, dispo: 'oui', dispoLe: 1e12, ...o });
  const c = carnets({ m: ['k', 'j'], a: ['k'], b: ['j'], d: ['j'] });
  const l = chercher({ moi: 'm', personnes: [p('a'), p('b'), p('d', { dispoLe: 0 })], carnets: c, avis: new Map([['b', new Map([['j', { points: ['propre'] }]])]]), opposes: new Set(), frequence: () => 1, metier: 'plombier', wilaya: 16, maintenant: 1e12 });
  assert.deepEqual(l.map((x) => x.id), ['b', 'a', 'd']);
  assert.equal(dispoActuelle({ dispo: 'oui', dispoLe: 0 }, 8 * 864e5), 'inconnue');
});

test('chacun choisit jusqu’où il est visible', () => {
  assert.equal(visiblePour({ visibilite: 1 }, { degre: 2 }), false);
  assert.equal(visiblePour({ visibilite: 2 }, { degre: 2 }), true);
  assert.equal(visiblePour({ visibilite: 2 }, { degre: 3 }), false);
  assert.equal(visiblePour({ visibilite: 3 }, { degre: 0 }), false);
  const c = { moi: 'm', carnets: carnets({ m: ['k'], a: ['k'] }), personnes: [{ cle: 'a', cherche: true, metiers: ['macon'], visibilite: 1 }] };
  assert.equal(portee(c).total, 0);
});

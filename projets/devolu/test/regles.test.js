import test from 'node:test';
import assert from 'node:assert/strict';
import { TARIF, commission, vigilance, CATEGORIES, documents, indiceProvenance, manquePourSoumettre, avis, notesDepart, CRITERES, PORTES, euros, manqueCoordonnees, etatCode, voile } from '../../../sites/devolu/js/regles.js';

import { readFileSync, readdirSync } from 'node:fs';

const portesOk = Object.fromEntries(PORTES.map((p) => [p.id, true]));

test('commission : 12 %, avec un minimum et un plafond', () => {
  assert.deepEqual(commission(3000), { commission: 360, net: 2640 });
  assert.equal(commission(500).commission, TARIF.minimum);
  assert.equal(commission(80000).commission, TARIF.plafond);
  assert.deepEqual(commission(0), { commission: 0, net: 0 });
  assert.deepEqual(commission('abc'), { commission: 0, net: 0 });
  for (const p of [40, 90, 500, 750, 20000, 20001]) {
    const r = commission(p);
    assert.ok(r.net >= 0 && r.net + r.commission === p, `prix ${p}`);
  }
});

test('vigilance : seulement au-dessus de 10 000 €, pour montres, bijoux et orfèvrerie', () => {
  assert.equal(vigilance({ categorie: 'montres', prix: 10000 }), false);
  assert.equal(vigilance({ categorie: 'montres', prix: 10001 }), true);
  assert.equal(vigilance({ categorie: 'sacs', prix: 25000 }), false);
});

test('chaque catégorie a ses papiers, au moins une preuve clé et six vues', () => {
  for (const [id, t] of Object.entries(CATEGORIES)) {
    const d = documents(id);
    assert.ok(d.every((x) => x.nom && x.poids > 0), id);
    assert.ok(d.some((x) => x.cle), id);
    assert.equal(t.vues.length, 6, id);
  }
});

test('indice de provenance : 0 sans rien, 100 avec tout, jamais plus', () => {
  for (const id of Object.keys(CATEGORIES)) {
    assert.equal(indiceProvenance(id, []).indice, 0);
    const tout = documents(id).map((d) => d.id);
    assert.equal(indiceProvenance(id, [...tout, ...tout, 'inconnu']).indice, 100);
  }
  assert.equal(indiceProvenance('sacs', ['boite', 'housse']).cle, false);
  assert.equal(indiceProvenance('sacs', ['ticket']).cle, true);
});

test('une pièce sans preuve, sans photos ou trop peu chère ne passe pas', () => {
  const p = { categorie: 'sacs', maison: 'Maison', titre: 'Sac', etat: 'parfait', docs: ['ticket'], photos: [1, 2, 3], prix: 900 };
  assert.deepEqual(manquePourSoumettre(p), []);
  assert.equal(manquePourSoumettre({ ...p, docs: ['boite'] }).length, 1);
  assert.equal(manquePourSoumettre({ ...p, photos: [1] }).length, 1);
  assert.equal(manquePourSoumettre({ ...p, prix: 499 }).length, 1);
  assert.ok(manquePourSoumettre({}).length >= 6);
  // Dans l'application, cocher « ticket » ne suffit pas : il faut sa photo
  assert.deepEqual(manquePourSoumettre({ ...p, fichiers: {} }), ['La photo de cette preuve']);
  assert.deepEqual(manquePourSoumettre({ ...p, fichiers: { ticket: 'data:' } }), []);
});

test('le barème fait 100 et ne demande jamais le revenu', () => {
  assert.equal(CRITERES.reduce((s, c) => s + c.max, 0), 100);
  assert.ok(![...CRITERES, ...PORTES].some((c) => /revenu|salaire|patrimoine|relevé/i.test(c.nom + (c.dit || ''))));
});

test('sélection : admis, à compléter, à appeler, liste d’attente', () => {
  const fort = { parrains: [{ confirme: true }, { confirme: true }], piece: { categorie: 'sacs', docs: documents('sacs').map((d) => d.id) }, notes: { entretien: 20, intention: 10 } };
  assert.equal(avis({ ...fort, portes: portesOk }).conseil, 'admettre');
  assert.equal(avis({ ...fort, portes: { ...portesOk, identite: false } }).conseil, 'completer');
  assert.equal(avis({ parrains: [{ confirme: true }], piece: { categorie: 'sacs', docs: ['ticket', 'carte', 'serie', 'boite', 'cadenas', 'entretien'] }, portes: portesOk }).conseil, 'entretien');
  assert.equal(avis({}).conseil, 'attente');
});

test('un parrain non confirmé ne compte pas, et une note ne dépasse pas son maximum', () => {
  assert.equal(notesDepart({ parrains: [{ confirme: false }] }).parrainage, 0);
  assert.equal(avis({ notes: { parrainage: 99, piece: 99, entretien: 99, intention: 99 } }).total, 100);
  assert.equal(avis({ notes: { parrainage: -5 } }).total, 0);
});

test('euros : espaces et symbole', () => assert.equal(euros(12400), '12\u00a0400\u00a0€'));

test('entrée : un compte se prépare avec prénom, nom, téléphone et adresse complets', () => {
  const p = { prenom: 'Lina', nom: 'Exemple', tel: '+33 6 00 00 00 00', courriel: 'lina@exemple.fr' };
  assert.equal(manqueCoordonnees(p), null);
  for (const [k, v] of [['prenom', ' '], ['nom', ''], ['tel', '06 00'], ['courriel', 'lina@exemple']]) assert.equal(manqueCoordonnees({ ...p, [k]: v })[0], k);
  assert.equal(manqueCoordonnees()[0], 'prenom');
});

test('entrée : un code sert une fois, peut être annulé et expire', () => {
  const j = 864e5, t = Date.UTC(2027, 0, 31), a = { date: new Date(t - 2 * j).toISOString() };
  assert.equal(etatCode(a, t), 'ouvert');
  assert.equal(etatCode({ ...a, servi: true }, t), 'servi');
  assert.equal(etatCode({ ...a, annule: true }, t), 'annule');
  assert.equal(etatCode({ date: new Date(t - (TARIF.validite + 1) * j).toISOString() }, t), 'expire');
});

test('entrée : la page du code ne révèle pas les coordonnées', () => {
  assert.equal(voile('lina@exemple.fr'), 'l•••@exemple.fr');
  assert.equal(voile('+33 6 12 34 56 24'), 'se termine par 24');
});

test('entrée : aucune page ne propose une inscription libre', () => {
  const site = new URL('../../../sites/devolu/', import.meta.url);
  for (const f of readdirSync(site, { recursive: true }).filter((x) => /\.(html|js)$/.test(x) && !x.startsWith('vendor'))) {
    const t = readFileSync(new URL(f, site), 'utf8');
    assert.ok(!/Demander un accès|S’inscrire|Créer mon compte/.test(t), f);
    if (!f.startsWith('candidature')) assert.ok(!t.includes('candidature/index.html'), f);
  }
});

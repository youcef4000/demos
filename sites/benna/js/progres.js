// Ce qui donne envie de revenir : défi de la semaine, étiquettes de fruits, passeport, tirelire.
// Tout se déduit du carnet ; rien n'est comparé à d'autres utilisateurs.

import { etat, semaine, stats, sauver, jourLocal } from './etat.js';
import { RECETTES, PAR_ID, GESTES } from './data/index.js';
import { coutRecette } from './core.js';
import { CRITERES } from './criteres.js';

const recetteDe = (j) => PAR_ID[j.id];
const cuisinees = () => [...new Set(etat.journal.map((j) => j.id))].map((id) => PAR_ID[id]).filter(Boolean);

/* ---------- Défi de la semaine ---------- */

// id, dessin, lien vers des idées, condition sur la recette cuisinée et sa note dans le carnet.
const DEFIS = [
  ['soupe', 'marmites', '#/explorer/soupe', CRITERES.soupe],
  ['pays', 'olive', '#/passeport', (r, j) => !etat.journal.some((x) => x !== j && x.date < j.date && recetteDe(x)?.c === r.c)],
  ['pain', 'pain', '#/explorer/pain', CRITERES.pain],
  ['vegetarien', 'aubergine', '#/explorer/vegetarien', CRITERES.vegetarien],
  ['budget', 'oeuf', '#/explorer/budget', CRITERES.budget],
  ['photo', 'fraise', '#/explorer', (r, j) => !!j.photo],
  ['mer', 'poisson', '#/explorer/mer', CRITERES.mer],
  ['rapide', 'piment', '#/explorer/rapide', CRITERES.rapide],
  ['secs', 'ble', '#/explorer/secs', CRITERES.secs],
  ['gateau', 'miel', '#/explorer/gateau', CRITERES.gateau],
  ['terroir', 'datte', '#/explorer/terroir', CRITERES.terroir],
  ['note', 'carnet', '#/explorer', (r, j) => !!j.note],
  ['saison', 'potiron', '#/explorer/saison', CRITERES.saison],
  ['duo', 'cloche', '#/orchestre', (r, j) => etat.journal.some((x) => x !== j && x.id !== j.id && jourLocal(x.date) === jourLocal(j.date))],
  ['technique', 'toque', '#/explorer/technique', CRITERES.technique],
  ['sansfour', 'basilic', '#/explorer/sansfour', CRITERES.sansfour],
];

export function defiDeLaSemaine(date = new Date()) {
  const cle = semaine(date);
  const [an, n] = cle.split('-S').map(Number);
  const [id, dessin, lien, ok] = DEFIS[(an * 53 + n) % DEFIS.length];
  const reussi = !!etat.defis[cle] || etat.journal.some((j) => semaine(j.date) === cle && recetteDe(j) && ok(recetteDe(j), j));
  return { cle, id, dessin, lien, reussi };
}

/* ---------- Tirelire ---------- */

// Ce qu'on aurait payé en plus en mangeant dehors : une estimation, avec un prix de repas réglable.
export function tirelire() {
  const dehors = Number(etat.repasDehors[etat.devise]) || 0;
  let total = 0;
  let repas = 0;
  for (const j of etat.journal) {
    const r = recetteDe(j);
    if (!r || !['plat', 'soupe', 'street'].includes(r.cat)) continue;
    const alaPiece = r.per === 'pcs';
    const personnes = alaPiece ? etat.foyer.n || 4 : j.parts || r.serves;
    total += Math.max(0, dehors * personnes - coutRecette(r, alaPiece ? r.serves : personnes, etat.devise, etat.prix));
    repas += personnes;
  }
  return { total, repas, dehors };
}

/* ---------- Passeport ---------- */

export const PAYS_CATALOGUE = [...new Set(RECETTES.map((r) => r.c))];
export const REGIONS_CATALOGUE = [...new Set(RECETTES.map((r) => r.reg).filter(Boolean))];

export function passeport() {
  const faites = cuisinees();
  return { pays: new Set(faites.map((r) => r.c)), regions: new Set(faites.map((r) => r.reg).filter(Boolean)) };
}

/* ---------- Étiquettes de fruits ---------- */

const nombre = (critere) => cuisinees().filter(critere).length;

// id, dessin, objectif, mesure
const BADGES = [
  ['premiere', 'tomate', 1, () => cuisinees().length],
  ['cinq', 'citron', 5, () => cuisinees().length],
  ['dix', 'orange', 10, () => cuisinees().length],
  ['vingtcinq', 'grenade', 25, () => cuisinees().length],
  ['serie', 'aubergine', 4, () => stats().serie],
  ['pain', 'ble', 1, () => nombre(CRITERES.pain)],
  ['gateaux', 'miel', 3, () => nombre(CRITERES.gateau)],
  ['mer', 'poisson', 1, () => nombre(CRITERES.mer)],
  ['pays', 'olive', 5, () => passeport().pays.size],
  ['regions', 'datte', 4, () => passeport().regions.size],
  ['photo', 'fraise', 1, () => etat.journal.filter((j) => j.photo).length],
  ['secret', 'carnet', 1, () => Object.keys(etat.secrets).length + etat.perso.filter((p) => p.de).length],
  ['orchestre', 'marmites', 1, () => (etat.orchestre.reussi ? 1 : 0)],
  ['gestes', 'toque', GESTES.length, () => etat.gestesVus.length],
  ['defis', 'figue', 4, () => Object.keys(etat.defis).length],
  ['technique', 'piment', 1, () => nombre(CRITERES.technique)],
];

export const etiquettes = () => BADGES.map(([id, dessin, but, mesure]) => ({ id, dessin, but, fait: Math.min(but, mesure()), gagnee: mesure() >= but }));

// À appeler après chaque recette cuisinée : retient le défi réussi et renvoie les étiquettes nouvellement gagnées.
export function celebrer() {
  const defi = defiDeLaSemaine();
  const defiGagne = defi.reussi && !etat.defis[defi.cle];
  if (defiGagne) etat.defis[defi.cle] = true;
  const nouvelles = etiquettes().filter((b) => b.gagnee && !etat.badges.includes(b.id));
  etat.badges.push(...nouvelles.map((b) => b.id));
  if (defiGagne || nouvelles.length) sauver();
  return { defi: defiGagne ? defi : null, nouvelles };
}

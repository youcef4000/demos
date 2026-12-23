// Critères de tri du catalogue : filtres, collections et défis de la semaine utilisent les mêmes.

import { etat, dejaCuisine } from './etat.js';
import { coutParPart, niveauBudget, tempsTotal, allergenes } from './core.js';
import { platDeSaison } from './saison.js';

const LEGUMES_SECS = ['lentille', 'pois-chiche-sec', 'pois-chiches-cuits', 'haricot-blanc'];
const contient = (r, ids) => r.ing.some(([id]) => ids.includes(id));

export const budget = (r) => niveauBudget(coutParPart(r, etat.devise, etat.prix), etat.devise);

// Allergènes de la recette que le foyer a demandé d'éviter.
export const aEviter = (r) => (r.perso || !etat.foyer.evite.length ? [] : allergenes(r).filter((a) => etat.foyer.evite.includes(a)));

export const CRITERES = {
  ramadan: (r) => r.tags.includes('ramadan'),
  rapide: (r) => tempsTotal(r) <= 30 && r.cat !== 'base',
  budget: (r) => budget(r) === 1 && r.cat !== 'base',
  fetes: (r) => r.tags.includes('aid') || r.tags.includes('fete'),
  monde: (r) => r.c !== 'dz',
  dz: (r) => r.c === 'dz',
  sansfour: (r) => r.tags.includes('sans-four'),
  vegetarien: (r) => r.tags.includes('vegetarien'),
  sansgluten: (r) => r.tags.includes('sans-gluten'),
  facile: (r) => r.diff === 1,
  technique: (r) => r.diff === 3,
  saison: (r) => platDeSaison(r),
  terroir: (r) => !!r.reg,
  mer: (r) => allergenes(r).some((a) => a === 'poisson' || a === 'crustaces'),
  secs: (r) => contient(r, LEGUMES_SECS),
  jamais: (r) => !dejaCuisine(r.id),
  matable: (r) => !aEviter(r).length,
  soupe: (r) => r.cat === 'soupe',
  pain: (r) => r.cat === 'pain',
  gateau: (r) => r.kind === 'sucre' && ['gateau', 'dessert'].includes(r.cat),
};

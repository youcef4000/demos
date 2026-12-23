// Les deux univers de Benna : salé et sucré. Chacun a son accueil, ses catégories, son plat du jour, son thème.

import { etat, sauver } from './etat.js';
import { PAYS, RECETTES } from './data/index.js';
import { hasard } from './core.js';
import { t } from './i18n.js';
import { TEXTES } from './textes.js';

export const MONDES = ['sale', 'sucre'];
export const autre = (m) => (m === 'sucre' ? 'sale' : 'sucre');
export const monde = () => (etat.monde === 'sucre' ? 'sucre' : 'sale');
export const estMonde = (m) => MONDES.includes(m);

export function choisirMonde(m) {
  if (!estMonde(m) || etat.monde === m) return;
  etat.monde = m;
  sauver();
}

export const duMonde = (m = monde()) => (r) => r.kind === m;
export const recettesDe = (m = monde()) => RECETTES.filter(duMonde(m));

// Catégorie et recette qui l'illustre, dans l'ordre de l'accueil.
export const CATEGORIES = {
  sale: [['plat', 'poulet-roti'], ['soupe', 'ramen'], ['entree', 'salade-grecque'], ['pain', 'focaccia'], ['street', 'shawarma'], ['accompagnement', 'gratin-dauphinois']],
  sucre: [['viennoiserie', 'croissant'], ['patisserie', 'eclairs-chocolat'], ['oriental', 'baklawa'], ['gateau', 'red-velvet'], ['tarte', 'tarte-citron'], ['biscuit', 'macarons'], ['dessert', 'creme-brulee'], ['petit-dej', 'pancakes'], ['boisson', 'the-menthe'], ['base', 'creme-patissiere']],
};

// Le menu d'un univers. Une catégorie créée dans l'administration s'ajoute à la fin, illustrée par sa première recette.
export function menuDe(m = monde()) {
  const connues = CATEGORIES[m].map(([c]) => c);
  const ajoutees = [];
  for (const r of recettesDe(m)) if (!connues.includes(r.cat) && !ajoutees.some(([c]) => c === r.cat)) ajoutees.push([r.cat, r.id]);
  return [...CATEGORIES[m], ...ajoutees].filter(([c]) => recettesDe(m).some((r) => r.cat === c));
}
// Au pluriel dans les menus, sinon le nom donné dans l'administration.
export const nomCategorie = (c) => (Object.hasOwn(TEXTES, `cats.${c}`) ? t(`cats.${c}`) : t(`cat.${c}`));

// Les régions du monde, pour ranger les recettes d'Orient, d'Occident et d'ailleurs.
const ORIENT = ['dz', 'ma', 'tn', 'eg', 'lb', 'sy', 'ps', 'sa', 'ae', 'tr'];
const ASIE = ['in', 'cn', 'jp', 'kr', 'th', 'vn', 'id'];
const AFRIQUE = ['sn', 'ng'];
export const horizon = (r) => (ORIENT.includes(r.c) ? 'orient' : ASIE.includes(r.c) ? 'asie' : AFRIQUE.includes(r.c) ? 'afrique' : PAYS[r.c] ? 'occident' : '');

// Les photos de la porte d'entrée : une par univers sur téléphone, trois sur grand écran. Elles changent chaque jour.
const VITRINE = {
  sale: ['couscous-sept-legumes', 'pizza-margherita', 'ramen', 'tajine-zitoune', 'paella', 'butter-chicken', 'chorba-frik', 'bibimbap'],
  sucre: ['fraisier', 'baklawa', 'croissant', 'donuts', 'eclairs-chocolat', 'makrout', 'macarons', 'pavlova'],
};
export function photosDuJour(m, jour = new Date().toDateString()) {
  const liste = VITRINE[m];
  const debut = Math.floor(hasard(`${jour}${m}`) * liste.length);
  return [0, 1, 2].map((i) => liste[(debut + i) % liste.length]);
}

// Catalogue complet.
// Une recette : { id, c (pays), cat, kind ('sale' | 'sucre'), prep, cook, rest (minutes), diff (1 à 3),
//   serves, per ('pcs' si on compte en pièces), tags, eq (matériel), t (titre), d (description),
//   reg (région d'Algérie, voir REGIONS_DZ), alt (autres noms, pour la recherche),
//   ing : lignes [idIngrédient, quantité | null, unité] ou ['#', groupe],
//   steps : { fr, ar, en, m (minuteur en minutes), g (geste), tip, i (ingrédients de l'étape, sinon devinés),
//             img (photo de l'étape) et vu (bon repère), posés par etapes-photos.js } }.

import contenu from './contenu.js';
import dzSale from './recettes-dz-sale.js';
import dzSucre from './recettes-dz-sucre.js';
import dzSuite from './recettes-dz-suite.js';
import mondeSale from './recettes-monde-sale.js';
import mondeSucre from './recettes-monde-sucre.js';
import mondeSuite from './recettes-monde-suite.js';
import saleMonde1 from './recettes-sale-monde-1.js';
import saleMonde2 from './recettes-sale-monde-2.js';
import sucreMonde1 from './recettes-sucre-monde-1.js';
import sucreMonde2 from './recettes-sucre-monde-2.js';
import { couscousSeptLegumes } from './recette-vedette.js';
import { avecPhotos } from './etapes-photos.js';

export const RECETTES_ADMIN = contenu.recettes || avecPhotos([couscousSeptLegumes, ...dzSale, ...dzSucre, ...dzSuite, ...mondeSale, ...mondeSucre, ...mondeSuite, ...sucreMonde1, ...sucreMonde2, ...saleMonde1, ...saleMonde2]);
export const RECETTES = RECETTES_ADMIN.filter((r) => !r.archive);
export const PAR_ID = Object.fromEntries(RECETTES_ADMIN.map((r) => [r.id, r]));

export { INGREDIENTS, PLACARD, RAYONS, REMPLACEMENTS } from './ingredients.js';
export { PAYS, GESTES, SOS, PARCOURS, ASTUCES } from './extras.js';
export { NUTRITION, ALLERGENES, FRITURE } from './nutrition.js';
export { REGIONS_DZ } from './extras.js';
export { POIDS_ETAPES_MO } from './etapes-photos.js';
export { SAVOIR } from './savoir.js';

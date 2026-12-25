// Chaque direction du commerce écrit les produits à sa façon : ici, on les ramène au même nom et à la même unité.
import { PAR_ID, sansAccents } from '../../../sites/chhal/js/catalogue.js';

// Dans l'ordre : le premier qui correspond gagne, donc les noms précis d'abord.
const LIBELLES = [
  [/^semoule superieure/, 'semoule'], [/^semoule ordinaire/, 'semoule-ordinaire'], [/^semoule$/, 'semoule'],
  [/^farine infantile/, null], [/^farine (ordinaire|subvention)/, 'farine'], [/^farine superieur/, 'farine-sup'], [/^farine$/, null],
  [/^sucre/, 'sucre'], [/^lait en poudre infantile/, 'lait-bebe'], [/^lait en poudre adulte/, 'lait-poudre'], [/^cafe/, 'cafe'], [/^the( |$)/, 'the'], [/^levures? seches?/, 'levure'], [/^huiles? (alimentaires?|de table)/, 'huile'],
  [/^haricots? rouges?/, 'haricots-rouges'], [/^haricots? secs?/, 'haricots'], [/^haricots? verts?/, 'haricot-vert'], [/^lentilles/, 'lentilles'], [/^pois ?-? ?chiches/, 'pois-chiches'], [/^riz ?\(?blanc/, 'riz-blanc'], [/^riz/, 'riz'],
  [/^eau minerale/, 'eau'], [/^yaourt aromatise/, 'yaourt'], [/^yaourt fruite/, 'yaourt-fruits'], [/^fromage portion/, 'fromage-portions'], [/^fromage fondu/, 'fromage-fondu'], [/^camembert/, 'camembert'], [/^jus/, 'jus'], [/^boisson gazeuse/, 'soda'],
  [/^pates alimentaires/, 'pates'], [/^concentre de tomate/, 'tomate-concentree'], [/^pruneaux/, 'pruneau'], [/^raisin sec/, 'raisin-sec'], [/^abricot sec/, 'abricot-sec'], [/^amandes/, 'amande'], [/^arachides/, 'arachide'], [/^couscous/, 'couscous'], [/^thon entier/, 'thon'], [/^thon/, null],
  [/^pomme de terre/, 'pomme-de-terre'], [/^tomate/, 'tomate'], [/^oignon vert/, 'oignon-vert'], [/^oignon/, 'oignon'], [/^(salade|laitue)/, 'salade'], [/^courgette/, 'courgette'], [/^carotte/, 'carotte'], [/^poivron/, 'poivron'], [/^piment/, 'piment'], [/^betterave/, 'betterave'], [/^ail sec/, 'ail'], [/^ail/, null],
  [/^fenouil/, 'fenouil'], [/^aubergine/, 'aubergine'], [/^artichaut/, 'artichaut'], [/^concombre/, 'concombre'], [/^choux? fleur/, 'chou-fleur'], [/^choux?/, 'chou'], [/^navet/, 'navet'], [/^carde/, 'carde'], [/^feve/, 'feve'], [/^petit pois/, 'petit-pois'],
  [/^dattes/, 'datte'], [/^pommes? locales?/, 'pomme'], [/^bananes?/, 'banane'], [/^pasteques?/, 'pasteque'], [/^melons?/, 'melon'], [/^peches?/, 'peche'], [/^prunes?$/, 'prune'], [/^oranges?/, 'orange'], [/^mandarines?/, 'mandarine'], [/^nefles?/, 'nefle'], [/^abricots?$/, 'abricot'], [/^fraises?/, 'fraise'], [/^nectarines?/, 'nectarine'], [/^cerises?/, 'cerise'], [/^raisins?$/, 'raisin'], [/^poires?/, 'poire'],
  [/^viandes? ovines? locale/, 'mouton'], [/^viandes? bovines? locale/, 'boeuf'], [/^viandes? ovines?.*sous ?-?vide/, null], [/^viandes? ovines?.*(import|carcasse)/, 'mouton-importe'], [/^viandes?( bovines?)?.*sous ?-?vide/, 'boeuf-sous-vide'], [/^viandes?( bovines?| fraiche).*(import|carcasse)/, 'boeuf-importe'],
  [/^viande blanche congelee d.importation/, 'poulet-congele'], [/^viande blanche congelee/, null], [/^viande blanche/, 'poulet'], [/^oeufs?/, 'oeuf'], [/^poisson sardine/, 'sardine'], [/^poisson/, 'poisson'],
];
export function produitDe(libelle) { const l = sansAccents(libelle).replace(/[’']/g, "'").replace(/\s+/g, ' ').trim(); for (const [r, id] of LIBELLES) if (r.test(l)) return id; return null; }

// « 25 kg » d'un produit vendu au kilo : 25. « 500 grs » : 0,5. Pour une pièce : 1.
export function facteur(id, unite) {
  const base = PAR_ID[id].base; if (base === 'u') return 1;
  const m = /(\d+(?:[.,]\d+)?)?\s*(kg|kilo|grs?|g|litres?|l|cl)\b/i.exec(unite || ''); if (!m) return null;
  const n = m[1] ? Number(m[1].replace(',', '.')) : 1, u = m[2].toLowerCase(); if (!n) return null;
  if (/^(kg|kilo)$/.test(u)) return base === 'kg' ? n : null; if (/^gr?s?$/.test(u)) return base === 'kg' ? n / 1000 : null; return base === 'L' ? (u === 'cl' ? n / 100 : n) : null;
}
export const nombre = (s) => { const t = String(s ?? '').replace(/[\s\u00a0\u202f]/g, '').replace(',', '.'); return /^\d+(\.\d+)?$/.test(t) ? Number(t) : null; };
const rond = (x) => Math.round(x * 100) / 100;

// Une ligne de relevé devient [gros, détail, min, max] par unité de base ; null si on ne peut pas s'y fier.
export function ligne(id, unite, { gros, detail, min, max }) {
  const f = facteur(id, unite); if (!f || !detail) return null; if (min && max && min > max) [min, max] = [max, min];
  min = min || detail; max = max || detail; if (detail < min) min = detail; if (detail > max) max = detail; if (max > detail * 4) max = detail; // une case mal recopiée
  return [gros ? rond(gros / f) : null, rond(detail / f), rond(min / f), rond(max / f)];
}

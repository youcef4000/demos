// Quantités de chaque étape : « 2 oignons, 4 gousses d'ail » là où l'on en a besoin, sans remonter à la liste.
// Les ingrédients sont reconnus dans le texte français de l'étape, puis pris une seule fois : la première étape
// qui les cite montre la quantité. « la moitié », « le tiers », « le reste » sont comptés.
// Une étape peut fixer elle-même ses ingrédients : `i: [['ail', 0.5], 'oignon']` (part utilisée) ou `i: []` pour aucun.

import { INGREDIENTS } from './data/ingredients.js';
import { simplifier } from './core.js';

// Mots qui désignent un ingrédient dans le texte (sans accent). À défaut : le premier mot de son nom.
const MOTS = {
  'pomme-de-terre': 'pommes? de terre', chou: 'chou\\b', laitue: 'laitue|salade', coriandre: 'coriandre(?! moulue)', persil: 'persil', menthe: 'menthe(?! sechee)',
  'celeri-branche': 'celeri', 'haricot-vert': 'haricots? verts?', 'petit-pois': 'petits? pois', 'piment-vert': 'piments?(?! doux)|harr', datte: 'dattes?(?! (?:et|en) pate)(?<!pate de dattes)',
  agneau: 'agneau|viande(?! hachee)', 'viande-hachee': 'viande|hachee|boeuf', 'poulet-blanc': 'poulet', poulet: 'poulet', crevette: 'crevettes?',
  oeuf: 'oeufs?|jaunes?|blancs?(?! de poulet)', 'creme-liquide': 'creme(?! patissiere| au | sera)', 'fromage-portion': 'fromage', 'fromage-frais': 'fromage', 'fromage-tranche': 'cheddar|fromage', 'fromage-rape': 'fromage|gruyere',
  'lait-concentre': 'lait concentre', lait: 'lait(?! concentre)', farine: 'farine(?! de|z|r)', 'semoule-fine': 'semoule', 'semoule-moyenne': 'semoule', 'semoule-grosse': 'semoule', couscous: 'couscous(?!s)|semoule|grains?',
  'farine-pois-chiche': 'farine', 'farine-riz': 'farine de riz', maizena: 'maizena', 'riz-basmati': 'riz\\b', 'riz-rond': 'riz\\b', lentille: 'lentilles?', 'pois-chiche-sec': 'pois chiches?', 'pois-chiches-cuits': 'pois chiches?',
  'haricot-blanc': 'haricots?', berkoukes: 'berkoukes|plombs', rougag: 'galettes?|rougag', lasagne: 'lasagnes?|feuilles?', 'nouille-riz': 'nouilles?', nouille: 'nouilles?', 'the-vert': '\\bthe\\b', vermicelle: 'vermicelles?', rechta: 'rechta',
  sucre: 'sucre(?! glace| roux| vanille)', 'sucre-glace': 'sucre glace', 'sucre-roux': 'sucre roux|sucres?', 'huile-olive': 'huile', huile: 'huile(?! d.olive)', 'concentre-tomate': 'concentre(?! sucre)', 'tomate-concassee': 'tomates?(?! concentre)', tomate: 'tomates?(?<!sauce tomate)(?<!concentre de tomate)',
  'olive-verte': 'olives?(?<!d.olive)', 'sauce-soja': 'soja', tahini: 'tahini|sesame', confiture: 'confiture', eau: '\\beau(?! de fleur)', 'feuille-brick': 'feuilles?|dioul', baguette: 'baguette|pain|tranches?', tortilla: 'tortillas?', 'pain-pita': 'pitas?|pains?', 'pain-burger': 'pains?|buns?',
  nori: 'nori|algue', 'biscuit-cuillere': 'biscuits?', 'biscuit-sec': 'biscuits?', 'levure-chimique': 'levures?', 'levure-boulangere': 'levures?', vanille: 'vanille', bicarbonate: 'bicarbonate', 'chocolat-noir': 'chocolat', 'amande-poudre': 'amandes?', 'amande-entiere': '(?<!poudre d.)amandes?', 'amande-effilee': '(?<!poudre d.)amandes?',
  pistache: 'pistaches?', 'raisin-sec': 'raisins?', 'cerise-confite': 'cerises?', 'pate-dattes': 'dattes?', 'eau-fleur-oranger': 'fleur d.oranger', sesame: 'sesame', noix: '\\bnoix(?! de)(?<!d.une noix)|cerneaux', cacahuete: 'cacahuetes?', 'vermicelle-chocolat': 'vermicelles?',
  'poivre-noir': 'poivre|poivrez', 'coriandre-moulue': 'coriandre moulue|coriandre', 'clou-girofle': 'girofle', muscade: 'muscade', 'menthe-seche': 'menthe', nigelle: 'nigelle|sanoudj', laurier: 'laurier', 'ras-el-hanout': 'ras el hanout', citron: 'citrons?', orange: 'oranges?(?<!fleur d.orange)', cafe: 'cafe',
  vinaigre: 'vinaigre', oignon: 'oignons?', ail: '\\bail\\b', fraise: 'fraises?', gingembre: 'gingembre', 'abricot-sec': 'abricots?', pruneau: 'pruneaux?',
  pomme: 'pommes?(?! de terre)', cerise: 'cerises?(?! confites)', 'oignon-rouge': 'oignons?(?: rouges?)?', 'tomate-cerise': 'tomates?(?: cerises?)?', 'citron-vert': 'citrons?(?: verts?)?', epinard: 'epinards?', ciboule: 'ciboules?|oignons? verts?', 'patate-douce': 'patates? douces?',
  'gingembre-frais': 'gingembre', 'thym-frais': 'thym', 'cuisse-poulet': 'poulet', 'boeuf-braiser': 'boeuf(?! tendre)|viande', 'boeuf-tendre': 'boeuf|viande', 'veau-escalope': 'escalopes?|veau', fume: 'dinde|fumee?', 'poisson-blanc': 'poisson(?<!sauce poisson)', anchois: 'anchois',
  'creme-fraiche': 'creme fraiche|creme', lben: 'lait fermente|lben', 'lait-poudre': 'lait en poudre', macaroni: 'macaronis?|pates', spaghetti: 'spaghettis?|pates', 'riz-gluant': 'riz\\b', 'farine-riz-gluant': 'farine de riz', 'haricot-rouge': 'haricots?', mais: '\\bmais\\b', 'lait-coco': 'lait de coco', bouillon: 'bouillon',
  'sauce-poisson': 'sauce poisson', 'huile-sesame': 'huile de sesame', 'olive-noire': 'olives?(?<!d.olive)', cornichon: 'cornichons?', 'jus-raisin': 'jus de raisin', 'eau-gazeuse': 'eau gazeuse', 'pain-mie': 'pain|tranches?', 'pain-tranche': 'pain|tranches?|croutons', chapelure: 'chapelure',
  'pate-feuilletee': 'pate feuilletee|feuilletage|pate', filo: 'filo|feuilles?', kadaif: 'kadaif|cheveux d.ange', noisette: 'noisettes?', 'noix-coco': 'noix de coco|coco', 'chocolat-lait': 'chocolat au lait|chocolat', 'pate-pistache': 'pate de pistaches?|pistaches?', 'eau-rose': 'eau de rose|\\brose\\b', 'ail-poudre': 'ail en poudre', 'garam-masala': 'garam', 'piment-poudre': 'piment', anis: '\\banis\\b',
};
const motsDe = (id, tous) => {
  if (id === 'huile-olive' && tous.has('huile')) return 'huile d.olive';
  return MOTS[id] || `${simplifier(INGREDIENTS[id]?.n.fr || id).split('|')[0].replace(/ .*/, '').replace(/s$/, '')}s?x?`;
};
const EPICES = new Set(['paprika', 'cannelle', 'cumin', 'curcuma', 'gingembre', 'ras-el-hanout', 'coriandre-moulue', 'cardamome', 'clou-girofle', 'muscade', 'origan', 'menthe-seche', 'thym', 'laurier', 'poivre-noir', 'safran', 'anis', 'ail-poudre', 'garam-masala', 'piment-poudre']);
const HERBES = new Set(['persil', 'coriandre', 'menthe', 'basilic']);
const PARTS = [[/deux tiers/, 2 / 3], [/moitie/, 0.5], [/\btiers\b/, 1 / 3], [/\bquart\b/, 0.25]];
const SOUS_PREPARATIONS = /^(farce|pate|sauce|sirop|coulis|bechamel|caramel|guacamole|creme|marinade|garniture|boulettes)\b/;
const UN_PEU = /un peu|une partie|quelques|une? (?:dernier )?filet|poignee|deux cuill|une cuill|une louche/;

const reperes = new Map();

// Pour chaque étape : [{ rang (ligne dans r.ing), part (0 à 1), enTout }].
export function reperer(r) {
  if (reperes.has(r.id)) return reperes.get(r.id);
  let groupe = '';
  const lignes = r.ing.map(([id, q, u], rang) => {
    if (id === '#') { groupe = q; return null; }
    return { id, q, u, rang, groupe, pris: 0, entame: false };
  }).filter((l) => l && l.q != null);
  const tous = new Set(lignes.map((l) => l.id));
  const textes = r.steps.map((s) => simplifier(s.fr).replace(/[’']/g, "'"));
  const etapes = r.steps.map((s, i) => {
    if (s.i) {
      return s.i.map((x) => {
        const [id, part = 1, n = 0] = Array.isArray(x) ? x : [x];
        const l = lignes.filter((y) => y.id === id)[n];
        if (l) l.pris += part;
        return l && { rang: l.rang, part };
      }).filter(Boolean);
    }
    const texte = textes[i];
    const preparation = texte.match(SOUS_PREPARATIONS)?.[1].replace('boulettes', 'farce');
    const ensemble = texte.match(/tous les ingredients de (?:la |le |l')?(\w+)/)?.[1];
    const groupeEntier = ensemble && (lignes.some((l) => l.groupe === ensemble) ? ensemble : '');
    const trouves = [];
    const vus = new Set(); // un même mot ne sert qu'à une ligne du même nom par étape
    for (const l of [...lignes].sort((a, b) => (b.groupe === preparation) - (a.groupe === preparation) || a.rang - b.rang)) {
      if (l.pris >= 0.999 || vus.has(l.id)) continue;
      if (ensemble && l.groupe === groupeEntier) {
        l.pris = 1;
        vus.add(l.id);
        trouves.push({ rang: l.rang, part: 1 });
        continue;
      }
      const motif = motsDe(l.id, tous);
      const m = texte.match(new RegExp(`(?:^|[^a-z])(${motif})`))
        || (EPICES.has(l.id) && texte.match(/[^a-z](epices)\b/))
        || (HERBES.has(l.id) && texte.match(/[^a-z](herbes)\b/));
      if (!m) continue;
      const avant = texte.slice(Math.max(0, m.index - 26), m.index + 1).split(/[,.;:]| et (?!demi)/).pop();
      const mot = HERBES.has(l.id) ? `(?:${motif}|herbes)` : `(?:${motif})`;
      const plusTard = textes.slice(i + 1).some((x) => new RegExp(`reste (?:de |du |des |de la |de l'|de son |d')?${mot}`).test(x));
      const seulement = l.u === 'pc' && l.q >= 2 && /\bune? (?:demi-)?$/.test(avant.replace(/d'(?=une? )/, ' ')) && textes.slice(i + 1).some((x) => new RegExp(`(?:^|[^a-z])(${motif})`).test(x));
      const reste = 1 - l.pris;
      let part = reste;
      let enTout = false;
      if (/\breste\b|restant/.test(avant)) enTout = l.entame;
      else if (UN_PEU.test(avant)) { l.entame = true; continue; }
      else {
        const fraction = PARTS.find(([x]) => x.test(avant))?.[1] || (/demi-$/.test(avant) && l.u === 'pc' ? 0.5 : 1);
        if (seulement) part = Math.min(reste, fraction / l.q);
        else if (fraction < 1) part = Math.min(reste, fraction);
        else if (l.pris && plusTard) continue; // on reparle de ce qui est déjà dans la marmite
        else enTout = plusTard;
      }
      l.pris += part;
      vus.add(l.id);
      trouves.push({ rang: l.rang, part, enTout });
    }
    return trouves.sort((a, b) => a.rang - b.rang);
  });
  reperes.set(r.id, etapes);
  return etapes;
}

// Ingrédients d'une étape à l'échelle : [{ id, q, u, enTout }]. `enTout` : la quantité sert sur plusieurs étapes.
export function ingredientsEtape(r, i, parts) {
  if (r.perso || !r.ing?.length) return [];
  const f = parts / r.serves;
  return (reperer(r)[i] || []).map(({ rang, part, enTout }) => {
    const [id, q, u] = r.ing[rang];
    return { id, q: Math.round(q * f * part * 100) / 100, u, enTout: !!enTout };
  });
}

// L'administration peut modifier une recette : on oublie alors ce qui avait été repéré.
export const oublierReperes = () => reperes.clear();

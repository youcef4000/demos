// Calculs de Benna, sans rien qui touche à la page : portions, mesures, coûts, liste de courses, suggestions.
// Testé par tools/benna/test.mjs (node tools/benna/test.mjs).

import { INGREDIENTS, PLACARD, RAYONS } from './data/ingredients.js';
import { NUTRITION, ALLERGENES, FRITURE, COMESTIBLE } from './data/nutrition.js';

export const VERRE = 200; // le verre d'eau ordinaire, en ml
export const CUP = 240;
export const TASSE_CA = 250;
const CS = 15;
const CC = 5;
const PINCEE = 0.4; // grammes
export const UNITES_COMPTEES = ['pc', 'gousse', 'feuille', 'sachet', 'boite', 'botte', 'branche', 'tranche'];
const estCompte = (u) => UNITES_COMPTEES.includes(u);

/* ---------- Conversions ---------- */

export function enGrammes(ing, q, u) {
  const d = ing.d || 1;
  if (u === 'g') return q;
  if (u === 'ml') return q * d;
  if (u === 'cs') return q * CS * d;
  if (u === 'cc') return q * CC * d;
  if (u === 'pincee') return q * PINCEE;
  return q * (ing.w || 0);
}

export function enMl(ing, q, u) {
  const d = ing.d || 1;
  if (u === 'ml') return q;
  if (u === 'cs') return q * CS;
  if (u === 'cc') return q * CC;
  if (u === 'g') return q / d;
  if (u === 'pincee') return q * 0.5;
  return (q * (ing.w || 0)) / d;
}

/* ---------- Portions ---------- */

// Arrondit une quantité mise à l'échelle pour qu'elle reste mesurable en cuisine.
export function arrondir(q, u, id) {
  if (u === 'g' || u === 'ml') {
    if (q < 20) return Math.max(1, Math.round(q));
    if (q < 100) return Math.round(q / 5) * 5;
    if (q < 1000) return Math.round(q / 10) * 10;
    return Math.round(q / 50) * 50;
  }
  if (u === 'pincee') return Math.max(1, Math.round(q));
  if (u === 'pc' && id === 'oeuf') return Math.round(q * 100) / 100;
  return Math.max(0.25, Math.round(q * 4) / 4 >= 1 ? Math.round(q * 2) / 2 : Math.round(q * 4) / 4);
}

// Le volume varie comme la surface du fond à hauteur de pâte constante.
export function facteurMoule(diametreRef, forme, dimension, largeur) {
  const mesure = Number(dimension);
  const autre = Number(largeur);
  if (!(mesure >= 8 && mesure <= 60) || (forme === 'rectangle' && !(autre >= 8 && autre <= 60))) return 0;
  const surface = forme === 'rectangle' ? mesure * autre : Math.PI * (mesure / 2) ** 2;
  return surface / (Math.PI * (diametreRef / 2) ** 2);
}

// Lignes d'ingrédients d'une recette pour un nombre de parts donné.
// Renvoie [{ groupe } | { id, q, u }].
export function lignes(recette, parts) {
  const f = parts / recette.serves;
  return recette.ing.map(([id, q, u]) => {
    if (id === '#') return { groupe: q };
    if (q == null) return { id, q: null, u: null };
    return { id, q: f === 1 ? q : Math.round(q * f * 100) / 100, u };
  });
}

/* ---------- Affichage des quantités ---------- */

const GLYPHES = [[0, ''], [0.25, '¼'], [1 / 3, '⅓'], [0.5, '½'], [2 / 3, '⅔'], [0.75, '¾'], [1, '']];

// 1.5 → « 1 ½ », 0.33 → « ⅓ ». `pas` limite aux quarts (true) ou autorise les tiers (false).
export function fraction(n, quartsSeulement = false) {
  let entier = Math.floor(n + 1e-9);
  const reste = n - entier;
  let meilleur = GLYPHES[0];
  for (const g of GLYPHES) {
    if (quartsSeulement && (g[0] === 1 / 3 || g[0] === 2 / 3)) continue;
    if (Math.abs(g[0] - reste) < Math.abs(meilleur[0] - reste)) meilleur = g;
  }
  if (meilleur[0] === 1) entier += 1;
  const glyphe = meilleur[0] === 1 ? '' : meilleur[1];
  if (!entier && !glyphe) return '¼';
  return [entier || '', glyphe].filter(Boolean).join(' ');
}

const nombre = (n, lang, dec = 2) => new Intl.NumberFormat(lang === 'en' ? 'en' : 'fr', { maximumFractionDigits: dec }).format(n);
const dose = (q, lang) => {
  const reste = q - Math.floor(q);
  const mesureSimple = GLYPHES.some(([v]) => Math.abs(v - reste) <= .005);
  return q > 0.005 && mesureSimple ? fraction(q) : nombre(q, lang);
};

// Écrit un volume en verres (ou cups), cuillères à soupe ou cuillères à café.
function volumeMaison(ml, mode, u) {
  const grand = mode === 'cups-ca' ? TASSE_CA : mode === 'cups' ? CUP : VERRE;
  if (ml >= grand * 0.22) return { n: fraction(ml / grand), nb: ml / grand, u: mode === 'maison' ? 'verre' : 'cup' };
  if (ml >= 11) return { n: fraction(Math.round((ml / CS) * 2) / 2, true), nb: ml / CS, u: 'cs' };
  return { n: fraction(Math.max(0.25, Math.round((ml / CC) * 4) / 4), true), nb: ml / CC, u: 'cc' };
}

// Texte d'une quantité selon le mode de mesure : 'metric', 'maison' (verres et cuillères) ou 'cups'.
// `u(unite, n)` renvoie le libellé de l'unité dans la langue courante.
// Renvoie { principal, secondaire } : le secondaire rappelle les grammes quand on affiche des verres.
export function ecrire(id, q, unite, mode, lang, u) {
  if (q == null) return { principal: '', secondaire: '' };
  const ing = INGREDIENTS[id];
  const metrique = () => {
    if ((unite === 'g' || unite === 'ml') && q >= 1000) return `${nombre(q / 1000, lang, 4)} ${u(unite === 'g' ? 'kg' : 'l', q / 1000)}`;
    if (unite === 'g' || unite === 'ml') return `${nombre(q, lang)} ${u(unite, q)}`;
    if (unite === 'pc') return dose(q, lang);
    return `${dose(q, lang)} ${u(unite, q)}`;
  };
  if (mode === 'metric' || !ing) return { principal: metrique(), secondaire: '' };
  if (unite === 'g' && ing.d > 0) {
    const v = volumeMaison(q / ing.d, mode);
    return { principal: `${v.n} ${u(v.u, v.nb)}`, secondaire: metrique() };
  }
  if (unite === 'ml') {
    const v = volumeMaison(q, mode);
    return { principal: `${v.n} ${u(v.u, v.nb)}`, secondaire: metrique() };
  }
  return { principal: metrique(), secondaire: '' };
}

/* ---------- Coûts ---------- */

export function prixDe(id, devise, perso) {
  const p = perso?.[devise]?.[id];
  if (p != null) return p;
  const indicatif = INGREDIENTS[id]?.p;
  if (devise === 'CAD') return Math.round((indicatif?.EUR || 0) * 155) / 100;
  return indicatif?.[devise] || 0;
}

export function cout(id, q, u, devise, perso) {
  const ing = INGREDIENTS[id];
  if (!ing || q == null) return 0;
  const prix = prixDe(id, devise, perso);
  if (ing.per === 'pc') return prix * (estCompte(u) ? q : enGrammes(ing, q, u) / (ing.w || 1));
  if (ing.per === 'l') return (prix * enMl(ing, q, u)) / 1000;
  return (prix * enGrammes(ing, q, u)) / 1000;
}

export function coutRecette(recette, parts, devise, perso) {
  return lignes(recette, parts).reduce((s, l) => (l.id ? s + cout(l.id, l.q, l.u, devise, perso) : s), 0);
}

export const coutParPart = (recette, devise, perso) => coutRecette(recette, recette.serves, devise, perso) / recette.serves;

// Arrondi lisible d'un montant : dizaine de dinars, dixième d'euro.
export function arrondiPrix(n, devise) {
  if (devise === 'DZD') return n < 100 ? Math.round(n / 5) * 5 : Math.round(n / 10) * 10;
  return Math.round(n * 10) / 10;
}

export function ecrirePrix(n, devise, lang) {
  const v = arrondiPrix(n, devise);
  if (devise === 'DZD') return `${new Intl.NumberFormat('fr').format(v)} ${lang === 'ar' ? 'دج' : 'DA'}`;
  if (devise === 'CAD') return new Intl.NumberFormat(lang === 'en' ? 'en-CA' : 'fr-CA', { style: 'currency', currency: 'CAD' }).format(n);
  return `${new Intl.NumberFormat(lang === 'en' ? 'en' : 'fr', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(v)} €`;
}

// Trois niveaux de budget par part, pour les filtres.
export function niveauBudget(coutPart, devise) {
  const [petit, moyen] = devise === 'DZD' ? [150, 350] : devise === 'CAD' ? [2.5, 5.5] : [1.5, 3.5];
  return coutPart <= petit ? 1 : coutPart <= moyen ? 2 : 3;
}

/* ---------- Temps ---------- */

export const tempsActif = (r) => r.prep + r.cook;
export const tempsTotal = (r) => r.prep + r.cook + (r.rest || 0);

/* ---------- Liste de courses ---------- */

// Regroupe les ingrédients de plusieurs recettes. `choix` : [{ recette, parts }].
// Renvoie { rayons: [{ rayon, items }], placard: [items], total } ;
// un item : { id, q, u, cout, de: [idRecette] }.
export function listeCourses(choix, devise, perso) {
  const cumul = new Map();
  for (const { recette, parts } of choix) {
    for (const l of lignes(recette, parts)) {
      if (!l.id || l.id === 'eau') continue;
      const ing = INGREDIENTS[l.id];
      if (!ing) continue;
      const c = cumul.get(l.id) || { id: l.id, compte: 0, masse: 0, volume: 0, sansQuantite: false, cout: 0, de: new Set() };
      c.de.add(recette.id);
      if (l.q == null) c.sansQuantite = true;
      else {
        c.cout += cout(l.id, l.q, l.u, devise, perso);
        if (estCompte(l.u)) c.compte += l.q;
        else if (ing.per === 'l') c.volume += enMl(ing, l.q, l.u);
        else c.masse += enGrammes(ing, l.q, l.u);
      }
      cumul.set(l.id, c);
    }
  }
  const items = [...cumul.values()].map((c) => {
    const ing = INGREDIENTS[c.id];
    let q = null;
    let u = null;
    if (c.compte) {
      // Tout ramener à des unités comptées si une partie est donnée au poids.
      const enPlus = c.masse && ing.w ? c.masse / ing.w : 0;
      q = Math.ceil((c.compte + enPlus) * 2) / 2;
      u = uniteNaturelle(c.id);
    } else if (c.volume) {
      q = arrondir(c.volume, 'ml');
      u = 'ml';
    } else if (c.masse) {
      q = arrondir(c.masse, 'g');
      u = 'g';
    }
    return { id: c.id, rayon: ing.rayon, q, u, cout: c.cout, de: [...c.de] };
  });
  const dansPlacard = (it) => PLACARD.includes(it.id) && (it.q == null || (it.u === 'ml' && it.q < 100) || (it.u === 'g' && it.q < 30));
  const placard = items.filter(dansPlacard);
  const reste = items.filter((it) => !dansPlacard(it));
  return {
    rayons: RAYONS.map((rayon) => ({ rayon, items: reste.filter((it) => it.rayon === rayon) })).filter((g) => g.items.length),
    placard,
    total: reste.reduce((s, it) => s + it.cout, 0),
  };
}

// Unité comptée habituelle d'un ingrédient (gousse pour l'ail, botte pour le persil…).
const NATURELLES = { ail: 'gousse', persil: 'botte', coriandre: 'botte', basilic: 'botte', 'celeri-branche': 'branche', 'feuille-brick': 'feuille', nori: 'feuille', laurier: 'feuille', thon: 'boite', 'tomate-concassee': 'boite', 'levure-chimique': 'sachet', vanille: 'sachet', 'fromage-tranche': 'tranche' };
export const uniteNaturelle = (id) => NATURELLES[id] || 'pc';

/* ---------- Frigo et suggestions ---------- */

// Ingrédients qui comptent pour savoir si l'on peut faire une recette (hors placard).
export function besoins(recette) {
  return [...new Set(recette.ing.filter(([id]) => id !== '#' && !PLACARD.includes(id)).map(([id]) => id))];
}

// Pour chaque recette : part des ingrédients disponibles, liste de ceux qui manquent, et de ceux à finir vite (`presse`).
export function selonFrigo(recettes, frigo, presse = []) {
  const ai = new Set([...frigo, ...presse]);
  return recettes
    .map((r) => {
      const b = besoins(r);
      const manque = b.filter((id) => !ai.has(id));
      const sauve = b.filter((id) => presse.includes(id));
      return { recette: r, score: b.length ? (b.length - manque.length) / b.length : 0, manque, sauve };
    })
    .sort((a, b) => b.score + b.sauve.length * 0.35 - (a.score + a.sauve.length * 0.35) || a.manque.length - b.manque.length);
}

// « Ce soir on mange quoi ? » : filtre selon le temps, le budget et l'envie, puis tire au sort
// en favorisant ce que le frigo permet. `alea` est injectable pour les tests.
export function ceSoir(recettes, { minutes, budget, envie, univers, frigo = [], presse = [], devise, perso }, alea = Math.random) {
  const ok = recettes.filter((r) => {
    if (['base', 'boisson', 'pain', 'accompagnement'].includes(r.cat)) return false;
    if (minutes && tempsTotal(r) > minutes) return false;
    // Un vrai repas, sauf côté sucré ou si on demande du sucré.
    if (r.kind !== (envie === 'sucre' || univers === 'sucre' ? 'sucre' : 'sale')) return false;
    if (envie === 'leger' && !(r.tags.includes('vegetarien') || r.cat === 'soupe')) return false;
    if (budget && niveauBudget(coutParPart(r, devise, perso), devise) > budget) return false;
    return true;
  });
  const classe = selonFrigo(ok, frigo, presse).map((x) => ({ ...x, tirage: alea() + (frigo.length || presse.length ? x.score + x.sauve.length * 0.5 : 0) }));
  return classe.sort((a, b) => b.tirage - a.tirage).slice(0, 3);
}

/* ---------- Atelier Pro : prix de revient ---------- */

// `matieres` : coût des ingrédients du lot ; `pieces` : nombre de pièces du lot ;
// emballage par pièce, énergie et autres frais par lot, heures de travail et taux horaire, marge en %.
export function prixDeRevient({ matieres, pieces, emballage = 0, frais = 0, heures = 0, taux = 0, marge = 0 }) {
  const n = Math.max(1, pieces);
  const travail = heures * taux;
  const lot = matieres + frais + travail + emballage * n;
  const revient = lot / n;
  const vente = revient * (1 + marge / 100);
  return { lot, revient, vente, benefice: (vente - revient) * n, travail, parPiece: { matieres: matieres / n, emballage, frais: frais / n, travail: travail / n } };
}

/* ---------- Nutrition et allergènes ---------- */

// Ordre de grandeur par personne ou par pièce : { kcal, prot, gluc, lip }.
export function nutrition(recette) {
  const total = [0, 0, 0, 0];
  for (const l of lignes(recette, recette.serves)) {
    const valeurs = l.id && l.q != null && NUTRITION[l.id];
    if (!valeurs) continue;
    const ing = INGREDIENTS[l.id];
    let g = enGrammes(ing, l.q, l.u) * (COMESTIBLE[l.id] ?? 1);
    if ((l.id === 'huile' || l.id === 'huile-olive') && enMl(ing, l.q, l.u) >= FRITURE.seuil) g *= FRITURE.absorbe;
    valeurs.forEach((v, i) => { total[i] += (v * g) / 100; });
  }
  const [kcal, prot, gluc, lip] = total.map((v) => v / recette.serves);
  return { kcal: Math.round(kcal / 10) * 10, prot: Math.round(prot), gluc: Math.round(gluc), lip: Math.round(lip) };
}

// Un ingrédient ajouté par l'administration n'a pas de fiche : dans ce cas, on ne promet rien.
export const compositionConnue = (recette) => recette.ing.every(([id]) => id === '#' || NUTRITION[id]);

export function allergenes(recette) {
  const ids = new Set(recette.ing.map(([id]) => id));
  return Object.keys(ALLERGENES).filter((a) => ALLERGENES[a].some((id) => ids.has(id)));
}

/* ---------- Chef d'orchestre : plusieurs plats prêts à la même heure ---------- */

const EN_CONTINU = /sans cesser de remuer|sans arr[êe]t|p[ée]trissez/i;

// Découpe une recette en tâches. Une tâche occupe les mains (`actif`) ou cuit et repose toute seule.
export function taches(recette) {
  const sansDuree = recette.steps.filter((s) => !s.m).length;
  const parGeste = Math.min(20, Math.max(3, Math.round((recette.prep || 15) / Math.max(1, sansDuree - 0.5))));
  const service = (i) => i === recette.steps.length - 1 && i > 0;
  return recette.steps.map((s, i) => {
    const actif = !s.m || s.m < 10 || s.g === 'petrir' || (s.m <= 20 && EN_CONTINU.test(s.fr));
    return { recette: recette.id, etape: i, min: s.m || (service(i) ? Math.min(4, parGeste) : parGeste), actif, four: !!s.m && /enfourn|au four/i.test(s.fr) };
  });
}

// Place toutes les tâches à rebours depuis l'heure du repas : deux gestes ne se chevauchent jamais.
// `fin` en millisecondes. Renvoie { taches: [{ recette, etape, min, actif, debut, fin }], debut, fours }.
export function orchestrer(recettes, fin) {
  const files = recettes.map((r) => ({ reste: taches(r), limite: fin }));
  const placees = [];
  let mains = fin; // à partir de cet instant, les mains sont prises
  while (files.some((f) => f.reste.length)) {
    const f = files.filter((x) => x.reste.length).sort((a, b) => b.limite - a.limite)[0];
    const x = f.reste.pop();
    const finTache = x.actif ? Math.min(f.limite, mains) : f.limite;
    const debut = finTache - x.min * 60000;
    if (x.actif) mains = debut;
    f.limite = debut;
    placees.push({ ...x, debut, fin: finTache });
  }
  placees.sort((a, b) => a.debut - b.debut || a.fin - b.fin);
  const auFour = placees.filter((x) => x.four);
  const fours = auFour.some((a) => auFour.some((b) => a.recette !== b.recette && a.debut < b.fin && b.debut < a.fin));
  return { taches: placees, debut: placees[0]?.debut ?? fin, fours };
}

/* ---------- Coucher du soleil ---------- */

const RAD = Math.PI / 180;

// Heure du coucher du soleil (maghrib astronomique), à une ou deux minutes près. Renvoie une Date.
export function coucherSoleil(jour, lat, lon) {
  const midi = Date.UTC(jour.getFullYear(), jour.getMonth(), jour.getDate(), 12);
  const n = Math.round(midi / 86400000 - 10957.5); // jours depuis le 1er janvier 2000 à midi
  const jSolaire = n - lon / 360;
  const M = (357.5291 + 0.98560028 * jSolaire) % 360;
  const C = 1.9148 * Math.sin(M * RAD) + 0.02 * Math.sin(2 * M * RAD) + 0.0003 * Math.sin(3 * M * RAD);
  const lambda = (M + C + 180 + 102.9372) % 360;
  const transit = jSolaire + 0.0053 * Math.sin(M * RAD) - 0.0069 * Math.sin(2 * lambda * RAD);
  const decl = Math.asin(Math.sin(lambda * RAD) * Math.sin(23.4397 * RAD));
  const angle = Math.acos((Math.sin(-0.833 * RAD) - Math.sin(lat * RAD) * Math.sin(decl)) / (Math.cos(lat * RAD) * Math.cos(decl))) / RAD;
  return new Date(Date.UTC(2000, 0, 1, 12) + (transit + angle / 360) * 86400000);
}

/* ---------- Hasard qui ne change pas de la journée ---------- */

// Nombre entre 0 et 1 tiré d'un texte : le même texte donne toujours le même nombre.
export function hasard(texte) {
  let h = 2166136261;
  for (let i = 0; i < texte.length; i += 1) h = Math.imul(h ^ texte.charCodeAt(i), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

export const melanger = (liste, graine) => liste.map((x, i) => [hasard(`${graine}:${x.id || x}:${i}`), x]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);

/* ---------- Recherche ---------- */

// Enlève accents et signes arabes pour comparer des textes saisis à la main.
export const simplifier = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ًͯ-ْـ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/œ/g, 'oe')
    .trim();

export function chercher(recettes, texte, lang) {
  const mots = simplifier(texte).split(/\s+/).filter(Boolean);
  if (!mots.length) return recettes;
  return recettes.filter((r) => {
    const foin = simplifier(
      [r.t.fr, r.t.ar, r.t.en, r.alt, r.d[lang], ...r.ing.filter(([id]) => id !== '#').map(([id]) => Object.values(INGREDIENTS[id]?.n || {}).join(' '))].join(' '),
    );
    return mots.every((m) => foin.includes(m));
  });
}

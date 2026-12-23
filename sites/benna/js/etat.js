// Ce que l'application retient sur l'appareil (localStorage) : réglages, favoris, carnet, listes, licence.
// Rien n'est envoyé ailleurs.

import { CONFIG } from './config.js';

const CLE = 'benna.v1';

function langueParDefaut() {
  const l = (navigator.language || 'fr').toLowerCase();
  return l.startsWith('ar') ? 'ar' : l.startsWith('en') ? 'en' : 'fr';
}

export const REGIONS = {
  dz: { mesure: 'maison', devise: 'DZD' },
  fr: { mesure: 'metric', devise: 'EUR' },
  ca: { mesure: 'cups', devise: 'CAD' },
};

// Benna s'adresse d'abord à l'Algérie : cuisine et prix algériens pour tous, quel que soit le réglage du téléphone.
// L'Europe et le Canada se choisissent d'un bouton (monnaie dans l'en-tête, région dans les réglages).
const REGION = 'dz';

export function appliquerRegion(region, avecMonnaie = true) {
  if (!Object.hasOwn(REGIONS, region)) return;
  const { mesure, devise } = REGIONS[region];
  Object.assign(etat, { region, mesure }, avecMonnaie ? { devise } : {});
}

const VERSION = 5;

const DEFAUT = () => ({
  v: VERSION,
  lang: langueParDefaut(),
  theme: 'clair', // clair, sombre, auto
  monde: '', // dernier univers ouvert : sale ou sucre
  palette: 'tomate', // une des palettes salées de theme.js, ou « saison »
  paletteSucre: 'fraise', // une des palettes sucrées de theme.js, ou « saison »
  region: REGION,
  ...REGIONS[REGION],
  favoris: [],
  foyer: { n: null, evite: [], fait: false }, // nombre de personnes à table, allergènes à éviter
  ville: '', // pour l'heure du coucher du soleil
  cloche: { jour: '', ouverte: false, n: 0 }, // plat du jour : dévoilé ou non, nombre de changements
  ecrin: { jour: '', ouverte: false, n: 0 }, // douceur du jour, dans sa boîte de pâtisserie
  journal: [], // { id, date, etoiles, note, photo, parts }
  gestesVus: [],
  courses: [], // { id, parts }
  coches: {}, // ingrédients cochés dans la liste
  coursesLibres: [], // { texte, fait }
  frigo: [],
  presse: [], // ingrédients du frigo à finir vite
  plans: {}, // semaine, ramadan : [{ creneau: idRecette }]
  prix: { DZD: {}, EUR: {}, CAD: {} },
  portions: {},
  progression: {},
  minuteurs: [],
  perso: [], // { id, titre, de, lien, serves, ingredients, etapes, photo }
  secrets: {}, // idRecette : { texte, de, voix } ; l'enregistrement est dans memoire.js
  orchestre: { ids: [], heure: '', fin: null, faits: {} },
  defis: {}, // semaine : true quand le défi est réussi
  badges: [], // étiquettes déjà gagnées
  repasDehors: { DZD: 900, EUR: 14, CAD: 22 }, // prix d'un repas pris dehors, pour la tirelire
  pro: { fiches: [], commandes: [] },
  essai: null, // date de début de l'essai
  licence: null, // jeton signé
  voix: false,
});

// Réunit ce qui était enregistré et les valeurs par défaut, sans se fier à la forme de ce qui est lu.
function fusionner(lu) {
  const base = DEFAUT();
  const charge = { ...base };
  for (const cle of Object.keys(base)) {
    const v = lu?.[cle];
    if (v === undefined) continue;
    const attendu = base[cle];
    if (Array.isArray(attendu)) {
      if (Array.isArray(v)) charge[cle] = v;
    } else if (attendu && typeof attendu === 'object') {
      if (v && typeof v === 'object' && !Array.isArray(v)) charge[cle] = { ...attendu, ...v };
    } else if (attendu === null || typeof v === typeof attendu) charge[cle] = v;
  }
  if (typeof lu?.planParts === 'number') charge.planParts = lu.planParts;
  charge.pro.fiches ||= [];
  charge.pro.commandes ||= [];
  for (const ligne of [...charge.pro.fiches, ...charge.pro.commandes]) ligne.devise ||= charge.devise;
  // Avant la version 3, l'apparence « automatique » était imposée : on revient au thème clair.
  if (!(lu?.v >= 3)) charge.theme = 'clair';
  // Avant la version 4, il n'y avait qu'une palette : celles de pâtisserie passent côté sucré.
  if (!(lu?.v >= 4) && ['fraise', 'figue'].includes(charge.palette)) Object.assign(charge, { paletteSucre: charge.palette, palette: 'tomate' });
  // Avant la version 5, un téléphone réglé en France voyait des euros sans les avoir demandés : retour au dinar.
  if (!(lu?.v >= 5)) Object.assign(charge, { devise: 'DZD', region: charge.region === 'fr' ? REGION : charge.region });
  charge.v = VERSION;
  return charge;
}

function charger() {
  try {
    return fusionner(JSON.parse(localStorage.getItem(CLE) || '{}'));
  } catch {
    return DEFAUT();
  }
}

export const etat = charger();

export function sauver() {
  try {
    localStorage.setItem(CLE, JSON.stringify(etat));
    return true;
  } catch {
    return false; // stockage plein ou navigation privée
  }
}

export function toutEffacer() {
  localStorage.removeItem(CLE);
  etat.minuteurs.length = 0;
  Object.assign(etat, { ...DEFAUT(), minuteurs: etat.minuteurs });
}

// Remet en place une sauvegarde. L'abonnement et l'essai en cours restent ceux de cet appareil.
export function restaurer(lu) {
  const { licence, essai } = etat;
  const neuf = fusionner(lu);
  etat.minuteurs.length = 0;
  Object.assign(etat, neuf, { minuteurs: etat.minuteurs, licence, essai });
  return sauver();
}

export const basculer = (liste, v) => {
  const i = liste.indexOf(v);
  if (i >= 0) liste.splice(i, 1);
  else liste.push(v);
  sauver();
};

/* ---------- Progression ---------- */

const deux = (n) => String(n).padStart(2, '0');

// Jour du calendrier de l'utilisateur (et non le jour UTC : à Montréal, le soir, il est déjà demain en UTC).
export function jourLocal(d = new Date()) {
  const x = new Date(d);
  return `${x.getFullYear()}-${deux(x.getMonth() + 1)}-${deux(x.getDate())}`;
}
export const aujourdhui = () => jourLocal();

// Semaine ISO : « 2026-S52 », du lundi au dimanche.
export function semaine(d = new Date()) {
  const x = new Date(d);
  x.setHours(12, 0, 0, 0);
  x.setDate(x.getDate() + 4 - (x.getDay() || 7));
  const jours = Math.round((x - new Date(x.getFullYear(), 0, 1, 12)) / 86400000);
  return `${x.getFullYear()}-S${deux(Math.floor(jours / 7) + 1)}`;
}

export function stats() {
  const semaines = new Set(etat.journal.map((j) => semaine(j.date)));
  // La série tient si l'on a cuisiné cette semaine ou la semaine dernière, puis chaque semaine d'avant.
  let serie = 0;
  const d = new Date();
  if (!semaines.has(semaine(d))) d.setDate(d.getDate() - 7);
  while (semaines.has(semaine(d))) {
    serie += 1;
    d.setDate(d.getDate() - 7);
  }
  const cuisinees = new Set(etat.journal.map((j) => j.id)).size;
  const xp = etat.journal.length * 20 + etat.gestesVus.length * 5 + Object.keys(etat.defis).length * 30;
  return { cuisinees, fois: etat.journal.length, serie, xp, niveau: Math.min(6, Math.floor(xp / 100) + 1), versSuivant: xp % 100 };
}

export const dejaCuisine = (id) => etat.journal.some((j) => j.id === id);

/* ---------- Licence : lien d'activation signé ---------- */

const depuis64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

// Un jeton : « B1.<contenu>.<signature> ». Le contenu est { p: 'plus' | 'pro', x: 'AAAA-MM-JJ', n: nom }.
// Renvoie le contenu si la signature est bonne, sinon null.
export async function lireJeton(jeton) {
  try {
    const [v, contenu, signature] = String(jeton || '').trim().split('.');
    if (v !== 'B1' || !contenu || !signature || !CONFIG.cleLicence) return null;
    const cle = await crypto.subtle.importKey('jwk', CONFIG.cleLicence, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    const bon = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, cle, depuis64(signature), new TextEncoder().encode(contenu));
    if (!bon) return null;
    const c = JSON.parse(new TextDecoder().decode(depuis64(contenu)));
    return ['plus', 'pro'].includes(c.p) && /^\d{4}-\d{2}-\d{2}$/.test(c.x) ? c : null;
  } catch {
    return null;
  }
}

// Droits en cours : { plan: 'gratuit' | 'plus' | 'pro', source, fin, nom, essaiReste }.
export const droits = { plan: 'gratuit', source: null, fin: null, nom: null, essaiReste: 0 };

export async function calculerDroits() {
  Object.assign(droits, { plan: 'gratuit', source: null, fin: null, nom: null, essaiReste: 0 });
  if (etat.essai) {
    const ecoule = Math.floor((Date.now() - new Date(etat.essai).getTime()) / 86400000);
    droits.essaiReste = Math.max(0, CONFIG.essaiJours - ecoule);
    if (droits.essaiReste > 0) Object.assign(droits, { plan: 'pro', source: 'essai' });
  }
  const c = etat.licence ? await lireJeton(etat.licence) : null;
  if (c && c.x >= aujourdhui()) Object.assign(droits, { plan: c.p, source: 'licence', fin: c.x, nom: c.n || null });
  return droits;
}

export const acces = (niveau) => niveau === 'plus' || (niveau === 'pro' && (CONFIG.proDemo || droits.plan === 'pro'));

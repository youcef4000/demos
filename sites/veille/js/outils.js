// Petites fonctions partagées : sélection, échappement, dates locales, cycles, montants.

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const ENTITES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ENTITES[c]);

export const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
export const bornes = (v, a, b) => Math.min(b, Math.max(a, v));
export const mouvementReduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export function vibrer(ms = 8) {
  try { if (!mouvementReduit()) navigator.vibrate?.(ms); } catch { /* pas de vibreur */ }
}

/* ---------- Dates (toujours en heure locale, format AAAA-MM-JJ) ---------- */

export function iso(d) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
export function versDate(s) {
  const [y, m, j] = String(s).split('-').map(Number);
  return new Date(y, m - 1, j);
}
export function aujourdhui() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
}
export function plusJours(d, n) {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}
export function plusMois(d, n, jour = d.getDate()) {
  const r = new Date(d.getFullYear(), d.getMonth() + n, 1);
  const fin = new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate();
  r.setDate(Math.min(jour, fin));
  return r;
}
/** Nombre de jours de a à b (b − a). */
export const ecart = (a, b) => Math.round((b - a) / 864e5);
export const finDuMois = (d) => new Date(d.getFullYear(), d.getMonth() + 1, 0);

/* ---------- Cycles : { n, u } avec u = j (jours), s (semaines), m (mois), a (ans) ---------- */

export function avancer(d, cycle, k, jour) {
  if (cycle.u === 'j') return plusJours(d, cycle.n * k);
  if (cycle.u === 's') return plusJours(d, 7 * cycle.n * k);
  return plusMois(d, (cycle.u === 'a' ? 12 : 1) * cycle.n * k, jour);
}

/** Première échéance ≥ depuis, à partir d'une date connue de prélèvement (l'ancre). */
export function echeance(ancre, cycle, depuis = aujourdhui()) {
  const a = versDate(ancre);
  const jour = a.getDate();
  if (a >= depuis) return { date: a, avant: avancer(a, cycle, -1, jour), k: 0 };
  let k;
  if (cycle.u === 'j' || cycle.u === 's') {
    const pas = cycle.n * (cycle.u === 's' ? 7 : 1);
    k = Math.max(0, Math.floor(ecart(a, depuis) / pas) - 1);
  } else {
    const pas = (cycle.u === 'a' ? 12 : 1) * cycle.n;
    const mois = (depuis.getFullYear() - a.getFullYear()) * 12 + depuis.getMonth() - a.getMonth();
    k = Math.max(0, Math.floor(mois / pas) - 1);
  }
  let d = avancer(a, cycle, k, jour);
  while (d < depuis) d = avancer(a, cycle, ++k, jour);
  return { date: d, avant: avancer(a, cycle, k - 1, jour), k };
}

/**
 * Toutes les échéances entre deux dates (incluses).
 * Si l'ancre est après le début, on ne remonte dans le passé que jusqu'au plancher (par défaut : pas du tout).
 */
export function echeancesEntre(ancre, cycle, debut, fin, plancher = null) {
  const a = versDate(ancre);
  const jour = a.getDate();
  let k;
  if (a < debut) k = echeance(ancre, cycle, debut).k;
  else {
    k = 0;
    const p = plancher || a;
    while (k > -400) {
      const d = avancer(a, cycle, k - 1, jour);
      if (d < debut || d < p) break;
      k--;
    }
  }
  const out = [];
  for (let d = avancer(a, cycle, k, jour); d <= fin && out.length < 400; d = avancer(a, cycle, ++k, jour)) out.push(d);
  return out;
}

export const parAn = (cycle) => ({ j: 365, s: 52.1775, m: 12, a: 1 })[cycle.u] / cycle.n;
export const dureeCycle = (cycle) => ({ j: 1, s: 7, m: 30.44, a: 365.25 })[cycle.u] * cycle.n;

export function libelleCycle(c, court = false) {
  if (!c) return '';
  const { n, u } = c;
  if (n === 1) return court ? { j: '/jour', s: '/sem.', m: '/mois', a: '/an' }[u] : { j: 'chaque jour', s: 'chaque semaine', m: 'chaque mois', a: 'chaque année' }[u];
  if (u === 'm' && n === 3) return court ? '/trim.' : 'chaque trimestre';
  if (u === 'm' && n === 6) return court ? '/6 mois' : 'tous les 6 mois';
  const mot = { j: 'jours', s: 'semaines', m: 'mois', a: 'ans' }[u];
  return court ? `/${n} ${{ j: 'j', s: 'sem.', m: 'mois', a: 'ans' }[u]}` : `toutes les ${n} ${mot}`.replace('toutes les 2 ans', 'tous les 2 ans').replace(/toutes les (\d+) (mois|ans)/, 'tous les $1 $2');
}

/* ---------- Textes de dates ---------- */

const F_COURT = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'short' });
const F_LONG = new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
const F_MOIS = new Intl.DateTimeFormat('fr-FR', { month: 'long', year: 'numeric' });
const F_JOUR = new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long' });
export const dateCourte = (d) => F_COURT.format(d);
const premier = (d, s) => (d.getDate() === 1 ? s.replace(/(^|\s)1(\s)/, '$11er$2') : s);
export const dateLongue = (d) => premier(d, F_LONG.format(d));
export const dateJour = (d) => premier(d, F_JOUR.format(d));
export const moisAnnee = (d) => F_MOIS.format(d).replace(/^./, (c) => c.toUpperCase());

export function quand(n) {
  if (n === 0) return "aujourd'hui";
  if (n === 1) return 'demain';
  if (n === 2) return 'après-demain';
  if (n < 0) return n === -1 ? 'hier' : `il y a ${-n} jours`;
  if (n < 14) return `dans ${n} jours`;
  if (n < 60) return `dans ${Math.round(n / 7)} semaines`;
  return `dans ${Math.round(n / 30.44)} mois`;
}
/** « J-3 », « Demain », « Aujourd'hui » pour les pastilles. */
export function pastilleJours(n) {
  if (n === 0) return "Aujourd'hui";
  if (n === 1) return 'Demain';
  return `J-${n}`;
}

/* ---------- Montants ---------- */

export const DEVISES = {
  EUR: { nom: 'Euro', sym: '€' },
  USD: { nom: 'Dollar américain', sym: '$' },
  GBP: { nom: 'Livre sterling', sym: '£' },
  CHF: { nom: 'Franc suisse', sym: 'CHF' },
  CAD: { nom: 'Dollar canadien', sym: '$ CA' },
  DZD: { nom: 'Dinar algérien', sym: 'DA' },
  MAD: { nom: 'Dirham marocain', sym: 'DH' },
  TND: { nom: 'Dinar tunisien', sym: 'DT' },
  AED: { nom: 'Dirham des Émirats', sym: 'AED' },
  XOF: { nom: 'Franc CFA', sym: 'F CFA' },
};
const formats = {};
export function argent(v, devise = 'EUR', rond = false) {
  if (v == null || Number.isNaN(v)) return '—';
  const sansCentimes = rond || devise === 'DZD' || devise === 'XOF';
  const cle = devise + sansCentimes;
  formats[cle] ||= new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: devise,
    minimumFractionDigits: sansCentimes ? 0 : 2,
    maximumFractionDigits: sansCentimes ? 0 : 2,
  });
  let s = formats[cle].format(v).replace(/\u202f/g, '\u00a0');
  if (devise === 'DZD') s = s.replace('DZD', 'DA');
  if (devise === 'MAD') s = s.replace('MAD', 'DH');
  if (devise === 'TND') s = s.replace('TND', 'DT');
  if (devise === 'XOF') s = s.replace('F\u00a0CFA', 'F CFA');
  return s;
}
/** Montant découpé pour l'affichage en grand : { entier, decimales, sym }. */
export function argentParts(v, devise = 'EUR') {
  const p = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: devise, minimumFractionDigits: 2, maximumFractionDigits: 2 }).formatToParts(v);
  let entier = '', decimales = '', sym = DEVISES[devise]?.sym || devise;
  for (const x of p) {
    if (x.type === 'integer' || x.type === 'group') entier += x.value;
    if (x.type === 'fraction') decimales = x.value;
  }
  return { entier: entier.replace(/\u202f/g, '\u00a0'), decimales, sym };
}
export function lireMontant(s) {
  if (s == null) return null;
  const t = String(s).replace(/\s|\u00a0|\u202f/g, '').replace(/[^\d,.-]/g, '');
  if (!t) return null;
  // 1.234,56 ou 1,234.56 ou 13,49 ou 13.49
  let n;
  if (/,\d{1,2}$/.test(t)) n = Number(t.replace(/\./g, '').replace(',', '.'));
  else n = Number(t.replace(/,/g, ''));
  return Number.isFinite(n) ? Math.abs(n) : null;
}

/* ---------- Divers ---------- */

export function initiales(nom) {
  const mots = String(nom).replace(/[^\p{L}\p{N}+ ]/gu, ' ').trim().split(/\s+/).filter(Boolean);
  if (!mots.length) return '?';
  if (mots.length === 1) return mots[0].slice(0, 1).toUpperCase() + (mots[0].endsWith('+') ? '+' : '');
  return (mots[0][0] + mots[1][0]).toUpperCase();
}
const TEINTES = ['#6C6CF0', '#E0789A', '#F09A5A', '#3FB58E', '#4E9BE8', '#9B6BE8', '#D9A23B', '#E86B6B', '#4CB3C4', '#7C8794'];
export function teinte(nom) {
  let h = 0;
  for (const c of String(nom)) h = (h * 31 + c.codePointAt(0)) >>> 0;
  return TEINTES[h % TEINTES.length];
}
export function salutation(d = new Date()) {
  const h = d.getHours();
  if (h < 5) return 'Bonne nuit';
  if (h < 12) return 'Bonjour';
  if (h < 18) return 'Bon après-midi';
  return 'Bonsoir';
}
export function pluriel(n, un, plusieurs = un + 's') {
  return `${n} ${n > 1 ? plusieurs : un}`;
}
export function normaliser(s) {
  return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
}
export function telecharger(nom, contenu, type) {
  const url = URL.createObjectURL(new Blob([contenu], { type }));
  const a = Object.assign(document.createElement('a'), { href: url, download: nom });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

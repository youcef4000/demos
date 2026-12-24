// Trois langues, une phrase à la fois : [français, arabe, anglais]. {x} est remplacé ; {n|passage|passages} s'accorde avec n.
import { PAYS } from './pays.js';
export const LANGUES = { fr: 'Français', ar: 'العربية', en: 'English' };
const ORDRE = ['fr', 'ar', 'en'];
let courante = 'fr';
export const langue = () => courante;
export function parler(l, el = document.documentElement) { courante = ORDRE.includes(l) ? l : 'fr'; el.lang = courante; el.dir = courante === 'ar' ? 'rtl' : 'ltr'; return courante; }
export const mot = (x, l = courante) => (Array.isArray(x) ? x[ORDRE.indexOf(l)] ?? x[0] : x ?? '');
export function remplir(s, v = {}, l = courante) {
  return s.replace(/\{(\w+)\|([^|}]*)\|([^}]*)\}/g, (_, k, un, des) => { const n = Math.abs(Number(v[k])); return (l === 'fr' ? n < 2 : n === 1) ? un : des; }).replace(/\{(\w+)\}/g, (_, k) => (v[k] ?? ''));
}
// un cadeau cité au milieu d'une phrase : « Un café offert » devient « un café offert »
export const dansPhrase = (s) => (/^[A-ZÀ-Ý][a-zà-ÿ’' ]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s);
export const dico = (d) => (cle, v = {}, l = courante) => { const x = d[cle]; if (!x) { console.warn('phrase manquante :', cle); return cle; } return remplir(mot(x, l), v, l); };
const LIEU = { fr: 'fr-FR', ar: 'ar-DZ', en: 'en-US' };
export const nombre = (n, l = courante) => new Intl.NumberFormat(LIEU[l], { maximumFractionDigits: 1, numberingSystem: 'latn' }).format(n);
export function somme(centimes, monnaie, l = courante) { const v = centimes / 100; if (monnaie === 'DZD') return `${nombre(Math.round(v), l)} ${l === 'ar' ? 'دج' : 'DA'}`; return new Intl.NumberFormat(LIEU[l], { style: 'currency', currency: monnaie, numberingSystem: 'latn', maximumFractionDigits: Number.isInteger(v) ? 0 : 2, minimumFractionDigits: Number.isInteger(v) ? 0 : 2 }).format(v); }
export const monnaieDe = (pays) => PAYS[pays]?.monnaie || 'DZD';
export const jourMois = (t, l = courante) => new Intl.DateTimeFormat(LIEU[l], { day: 'numeric', month: 'long', numberingSystem: 'latn' }).format(t).replace(l === 'fr' ? /^1 / : /^$/, '1er ');
export const heure = (t, l = courante) => new Intl.DateTimeFormat(LIEU[l], { hour: '2-digit', minute: '2-digit', numberingSystem: 'latn', ...(l === 'en' ? {} : { hourCycle: 'h23' }) }).format(t);
export const nomJour = (i, l = courante, long = 'long') => new Intl.DateTimeFormat(LIEU[l], { weekday: long, timeZone: 'UTC' }).format(Date.UTC(2027, 7, 1 + i)); // le 1er août 2027 est un dimanche
export function ilYA(t, l = courante, m = Date.now()) { const j = Math.round((t - m) / 864e5), r = new Intl.RelativeTimeFormat(LIEU[l], { numeric: 'auto', numberingSystem: 'latn' }); return Math.abs(j) < 1 ? r.format(0, 'day') : Math.abs(j) < 45 ? r.format(j, 'day') : r.format(Math.round(j / 30), 'month'); }
// la langue de départ : ?l=, puis le choix gardé, puis celle du téléphone
export function deviner(defaut = 'fr') { const p = new URLSearchParams(location.search).get('l'); if (ORDRE.includes(p)) return p; try { const g = localStorage.getItem('zidli-langue'); if (ORDRE.includes(g)) return g; } catch { /* navigation privée */ } const n = (navigator.language || '').slice(0, 2); return ORDRE.includes(n) ? n : defaut; }
export const retenir = (l) => { try { localStorage.setItem('zidli-langue', l); } catch { /* navigation privée */ } };
// la virgule de la langue
export const vir = () => (langue() === 'ar' ? '، ' : ', ');

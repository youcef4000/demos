// Catalogue des formations pour les pages publiques (landing, /ia/) : seulement ce qu'elles affichent — formations,
// parties, modules (code, titre, accroche, niveau), titres et nombre des leçons, et l'extrait public de M01 · L01
// (titre, voix off, type et durée des scènes). Aucun contenu de leçon : le programme complet est réservé aux comptes
// connectés (data/cours.js, /api/cours). Servi par le serveur (/api/catalogue, server/plateforme.js), à jour des
// modifications de l'équipe. Sans réponse : la dernière version reçue sur cet appareil, sinon un catalogue vide
// (la page garde alors les chiffres écrits dans son HTML).

import { lang } from '../assets/js/i18n.js';

const KEY = `hooked-academy:catalogue:${lang}`;
let cat = null;
try {
  const ctl = new AbortController();
  const tm = setTimeout(() => ctl.abort(), 3500);
  const r = await fetch(new URL(`../api/catalogue?lang=${lang}`, import.meta.url), { signal: ctl.signal });
  clearTimeout(tm);
  if (r.ok && (r.headers.get('content-type') || '').includes('json')) {
    cat = await r.json();
    try {
      localStorage.setItem(KEY, JSON.stringify(cat));
    } catch {}
  }
} catch {}
if (!cat)
  try {
    cat = JSON.parse(localStorage.getItem(KEY));
  } catch {}
if (!cat || !Array.isArray(cat.modules)) cat = { tracks: [], parts: [], modules: [], lessons: {} };

/** Catalogue reçu (false : vide, la page garde son contenu de base). */
export const OK = cat.modules.length > 0;
export const TRACKS = cat.tracks || [];
export const PARTS = cat.parts || [];
export const MODULES = cat.modules;

export const modCode = (m) => `${m.track === 'ia' ? 'IA' : m.track === 'dev' ? 'D' : 'M'}${String(m.n).padStart(2, '0')}`;
export const trackOf = (idOrModule) => TRACKS.find((t) => t.id === (typeof idOrModule === 'string' ? idOrModule : idOrModule?.track)) || TRACKS[0];
export const modulesOf = (track) => MODULES.filter((m) => m.track === track);
/** Modules du programme sans la bienvenue (module 00). */
export const coreModulesOf = (track) => modulesOf(track).filter((m) => !m.intro);

let _all;
/** Toutes les leçons (numéro, titre, module). */
export function allLessons() {
  if (_all) return _all;
  _all = [];
  MODULES.forEach((m) => m.lessons.forEach((l) => _all.push({ ...l, ...(cat.lessons?.[l.id] || {}), module: m })));
  return _all;
}
/** Une leçon et son module ; l'extrait public (M01 · L01) a aussi ses scènes et sa voix off. */
export function findLesson(id) {
  const L = allLessons().find((l) => l.id === id);
  return L ? { lesson: L, module: L.module, track: trackOf(L.module) } : null;
}

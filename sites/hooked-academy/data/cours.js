// Programme des formations pour l'espace étudiant (/app/), l'espace équipe (/admin/) et le lecteur des leçons
// (motion/player.html). Il est servi par le serveur (/api/cours, server/plateforme.js) aux comptes connectés
// seulement : élève, démo en cours, équipe. Une leçon que le compte n'a pas arrive sans son contenu (numéro, titre,
// repères, durée), marquée locked. Le contenu complet vit dans data/programme.js, jamais servi au navigateur.
//  - Sans session : programme vide (COURS.role null) ; la page de connexion s'affiche, puis la page se recharge.
//  - Hors ligne : la dernière copie reçue sur cet appareil (cache du navigateur, effacé à la déconnexion).
//  - Démo ouverte sur cet appareil avant les sessions démo du serveur : la session est rouverte une fois.

import { lang } from '../assets/js/i18n.js';
import { api } from '../assets/js/api.js';

const SRC = new URL(`../api/cours?lang=${lang}`, import.meta.url).href;
const CACHE = 'ha-cours';
const ME = 'hooked-academy:me:v2'; // compte de cet appareil (assets/js/store.js)

/** Copie gardée sur cet appareil pour rouvrir les leçons hors ligne. */
async function keep(res) {
  try {
    await (await caches.open(CACHE)).put(SRC, res);
  } catch {}
}
async function kept() {
  try {
    const hit = await (await caches.open(CACHE)).match(SRC);
    return hit ? await hit.json() : null;
  } catch {
    return null;
  }
}
/** Déconnexion : la copie de cet appareil est effacée. */
export async function oublierCours() {
  try {
    await caches.delete(CACHE);
  } catch {}
}

/** Démo de cet appareil (essai de 24 h, compte démo) sans session au serveur : rouverte avant de redemander. */
async function reopenDemo() {
  let me = null;
  try {
    me = JSON.parse(localStorage.getItem(ME));
  } catch {}
  const st = me?.demo && me.student;
  // Lien de démo envoyé par l'équipe (app/?essai=<clé>) : la session s'ouvre ici, la page le lit ensuite
  const key = new URLSearchParams(location.search).get('essai');
  try {
    if (key && /^[a-z2-7]{20}$/.test(key)) await api('POST', 'demo/open', { key });
    else if (!st) return false;
    else if (st.trial?.id) await api('POST', 'demo/open', { id: st.trial.id });
    else if (st.id === 'st-demo') await api('POST', 'demo/login', { email: st.email, code: 'DEMO-2026' });
    else return false;
    return true;
  } catch {
    return false;
  }
}

async function load() {
  const get = () => fetch(SRC, { cache: 'no-cache', credentials: 'same-origin' });
  try {
    let r = await get();
    if (r.status === 401 && (await reopenDemo())) {
      r.body?.cancel().catch(() => {});
      r = await get();
    }
    if (r.ok) {
      keep(r.clone());
      return { ...(await r.json()), status: 'ok' };
    }
    // Pas de programme : la réponse (non lue) est fermée, la requête ne reste pas ouverte
    r.body?.cancel().catch(() => {});
    if (r.status === 401 || r.status === 403) {
      oublierCours();
      return { status: 'auth' };
    }
  } catch {}
  // Hors ligne ou serveur indisponible : la dernière copie de cet appareil
  const k = await kept();
  return k ? { ...k, status: 'offline' } : { status: 'offline' };
}

const D = await load();

/**
 * Qui a reçu ce programme : role 'student' | 'demo' | 'admin', ou null ; status 'ok', 'auth' (pas de session valable)
 * ou 'offline' (serveur injoignable : la copie de cet appareil s'il y en a une).
 */
export const COURS = { role: D.role || null, status: D.status, rev: D.rev ?? 0, lang: D.lang || lang };
export const TRACKS = D.tracks || [];
export const PARTS = D.parts || [];
export const MODULES = D.modules || [];
/** Leçons retirées du programme (espace équipe). */
export const RETIREES = D.retirees || [];
/** Textes publiés par l'équipe (leçons, modules, par langue) : espace équipe seulement. */
export const EDITS = D.edits || { lessons: {}, modules: {} };
/** Leçons et modules modifiés depuis l'espace équipe (langues), pour l'éditeur. */
export const edited = (kind, id) => (EDITS[kind]?.[id] && typeof EDITS[kind][id] === 'object' ? Object.keys(EDITS[kind][id]) : []);

export const modCode = (m) => `${m.track === 'ia' ? 'IA' : m.track === 'dev' ? 'D' : 'M'}${String(m.n).padStart(2, '0')}`;
export const trackOf = (idOrModule) => TRACKS.find((t) => t.id === (typeof idOrModule === 'string' ? idOrModule : idOrModule?.track)) || TRACKS[0];
export const modulesOf = (track) => MODULES.filter((m) => m.track === track);
/** Modules du programme sans la bienvenue (module 00). */
export const coreModulesOf = (track) => modulesOf(track).filter((m) => !m.intro);

let _all;
export function allLessons() {
  if (_all) return _all;
  _all = [];
  MODULES.forEach((m) => m.lessons.forEach((l) => _all.push({ ...l, module: m })));
  return _all;
}

/** Une leçon, son module, et ses voisines DANS LA MÊME FORMATION. */
export function findLesson(id) {
  const list = allLessons();
  const i = list.findIndex((l) => l.id === id);
  if (i < 0) return null;
  const L = list[i];
  const same = (x) => (x && x.module.track === L.module.track ? x : null);
  return { lesson: L, module: L.module, track: trackOf(L.module), prev: same(list[i - 1]), next: same(list[i + 1]), index: i };
}

export const lessonsOf = (track) => allLessons().filter((l) => l.module.track === track);
export const totalLessons = (track) => (track ? lessonsOf(track).length : allLessons().length);

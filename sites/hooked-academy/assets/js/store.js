// Hooked Academy — données de l'espace étudiant.
// Les inscriptions, les comptes et la progression sont gardés par le serveur (server/plateforme.js, via api.js).
// Ce navigateur garde une copie de l'étudiant connecté (affichage immédiat, hors ligne) et renvoie sa
// progression au serveur. Le compte démo vit seulement ici, sans serveur.

import { PUB } from '../../data/serveur.js';
import { trackOpen } from '../../data/sites-apps.js';
import { api, apiUrl, proofLogin, ApiError, derive, randomSalt } from './api.js';

const ME = 'hooked-academy:me:v2';
const OLD = ['hooked-academy:data:v1', 'hooked-academy:session:v1', 'hooked-academy:admin:v1'];
export const DEMO_STUDENT = { email: 'demo@hooked.academy', code: 'DEMO-2026' };

/** Le compte démo voit la bienvenue (FREE_OPEN) et les 3 mêmes leçons que l'aperçu offert (PREVIEW) dans chaque formation. Même liste : server/plateforme.js. */
export const DEMO_OPEN = ['m1-l1', 'm2-l1', 'm2-l3', 'ia1-l3', 'ia1-l4', 'ia3-l1'];
/** Les 3 premières vidéos de chaque formation (bienvenue, présentation de la plateforme) : ouvertes à tous, en démo comme avant l'inscription. */
export const FREE_OPEN = ['m0-l1', 'm0-l3', 'm0-l4', 'ia0-l1', 'ia0-l5', 'ia0-l6', 'dv0-l5', 'dv0-l6', 'dv0-l7'];
/**
 * Aperçu offert : 3 leçons de chaque formation (les mêmes que la démo, DEMO_OPEN), ouvertes aux étudiants inscrits
 * qui n'ont pas (ou plus) la formation. Vidéo et voix off seulement. Même liste : server/plateforme.js.
 * Créative : M01 L01, M02 L01, M02 L05 · IA : IA01 L03, IA01 L04, IA03 L01 · Sites & Apps : inchangé (formation fermée).
 */
export const PREVIEW = {
  creative: ['m1-l1', 'm2-l1', 'm2-l3'],
  ia: ['ia1-l3', 'ia1-l4', 'ia3-l1'],
  dev: ['dv1-l1', 'dv3-l2', 'dv4-l6', 'dv6-l2', 'dv13-l1'],
};
const PREVIEW_IDS = Object.values(PREVIEW).flat();

/**
 * Accès par formation. Chaque pack ouvre une ou plusieurs formations pour un an :
 * « creative » (Formation Créative), « ia » (Formation IA), « dev » (Formation Sites & Apps),
 * « both » (Créative + IA, le pack historique), « all » (les trois formations).
 * L'équipe peut ensuite ajouter ou retirer une formation et prolonger l'accès (espace équipe → Étudiants).
 */
export const TRACK_IDS = ['creative', 'ia', 'dev'];
export const ACCESS_DAYS = 365;
const lessonTrack = (id) => (String(id).startsWith('ia') ? 'ia' : String(id).startsWith('dv') ? 'dev' : 'creative');

export const STATUS = {
  nouvelle: { label: 'Nouvelle', c: '#e0be55' },
  contactee: { label: 'Contactée', c: '#8fb8e8' },
  // Compte démo de 24 h (ouvert par l'équipe depuis la fiche) : en cours ou terminé, suivi jusqu'à la vente
  demo: { label: 'Démo', c: '#c8b6ff' },
  paiement: { label: 'Paiement en attente', c: '#ec7a45' },
  validee: { label: 'Validée', c: '#55b894' },
  refusee: { label: 'Refusée', c: '#8b8494' },
  // Questionnaire : simple curiosité, pas encore prêt(e) ou pas de budget (assets/js/quiz.js)
  non_qualifiee: { label: 'Non qualifiée', c: '#6f7a86' },
};
export const PROFILS = {
  debutant: 'Je débute',
  ecommercant: 'E-commerçant·e',
  freelance: 'Freelance / community manager',
  createur: 'Créateur·rice de contenu',
  agence: 'Agence / équipe marketing',
};

/** Réglages publiés par l'équipe (WhatsApp, session en cours). */
export const settings = () => ({ whatsapp: '213558678038', cohort: 'Prochaine session', ...(PUB?.settings || {}) });

const pad = (n) => String(n).padStart(2, '0');
export const iso = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

const read = () => {
  try {
    const v = JSON.parse(localStorage.getItem(ME));
    return v && v.student && typeof v.student === 'object' ? v : null;
  } catch {
    return null;
  }
};
const write = (v) => {
  if (!v || v.demo) faqMem = null;
  try {
    if (v) localStorage.setItem(ME, JSON.stringify(v));
    else {
      localStorage.removeItem(ME);
      localStorage.removeItem(FAQ_KEY);
    }
  } catch {}
};
// Questions des membres (environ 200) : à part, pour ne pas les relire et les réécrire à chaque pas de progression
const FAQ_KEY = 'hooked-academy:faq:v1';
const readFaq = () => {
  try {
    const v = JSON.parse(localStorage.getItem(FAQ_KEY));
    return v && Array.isArray(v.faq) ? v : null;
  } catch {
    return null;
  }
};
let faqMem = null; // stockage plein ou refusé : gardées le temps de la visite
function keepFaq(faq, v) {
  faqMem = Array.isArray(faq) ? { faq, v: v || '' } : null;
  try {
    if (faqMem) localStorage.setItem(FAQ_KEY, JSON.stringify(faqMem));
    else localStorage.removeItem(FAQ_KEY);
  } catch {
    try {
      localStorage.removeItem(FAQ_KEY);
    } catch {}
  }
}
// Anciennes données de démonstration (avant le serveur) : la progression du formateur est reprise une fois
function legacyProgress() {
  try {
    const d = JSON.parse(localStorage.getItem(OLD[0]));
    return d?.students?.find((s) => s.id === 'st-youcef')?.progress || null;
  } catch {
    return null;
  }
}
function dropLegacy() {
  try {
    OLD.forEach((k) => localStorage.removeItem(k));
  } catch {}
}

/* ------------------------------------------------------------------ */
/* Progression : copie locale, renvoyée au serveur                     */
/* ------------------------------------------------------------------ */

const emptyProgress = () => ({ lessons: {}, last: null, days: [], xp: 0, badges: [] });
/** Deux appareils, une progression : on garde le meilleur de chacun (même règle que le serveur). */
export function mergeProgress(a = emptyProgress(), b = emptyProgress()) {
  const o = {
    lessons: { ...(a.lessons || {}) },
    last: b.last || a.last || null,
    days: [...new Set([...(a.days || []), ...(b.days || [])])].sort().slice(-1000),
    xp: Math.max(a.xp || 0, b.xp || 0),
    badges: [...new Set([...(a.badges || []), ...(b.badges || [])])],
  };
  for (const [k, v] of Object.entries(b.lessons || {})) {
    const x = o.lessons[k] || {};
    const m = { ...x, ...v };
    if (x.done || v.done) m.done = true;
    if (x.todoDone || v.todoDone) m.todoDone = true;
    if (x.watched || v.watched) m.watched = Math.max(x.watched || 0, v.watched || 0);
    if (x.quiz != null || v.quiz != null) m.quiz = Math.max(x.quiz ?? 0, v.quiz ?? 0);
    if (x.at && v.at) m.at = x.at < v.at ? x.at : v.at;
    o.lessons[k] = m;
  }
  return o;
}

let timer = null;
/** Envoie la progression au serveur (regroupé : une requête au plus toutes les 2 secondes). */
function sync(now = false) {
  const cur = read();
  if (!cur || cur.demo) return;
  clearTimeout(timer);
  const send = async () => {
    const c = read();
    if (!c || c.demo || !c.dirty) return;
    try {
      const r = await api('PUT', 'me/progress', { progress: c.student.progress });
      const after = read();
      if (after?.student.id !== c.student.id) return;
      after.student.progress = mergeProgress(r.progress, after.student.progress);
      // D'autres changements sont arrivés pendant l'envoi : ils partiront au prochain tour
      after.dirty = JSON.stringify(after.student.progress) !== JSON.stringify(r.progress);
      write(after);
      if (after.dirty) sync();
    } catch (e) {
      if (e instanceof ApiError && (e.status === 401 || e.status === 403)) return;
      timer = setTimeout(send, 30000);
    }
  };
  if (now) send();
  else timer = setTimeout(send, 2000);
}
// La page se ferme : dernier envoi, même si l'onglet disparaît
addEventListener('pagehide', () => {
  const c = read();
  if (!c || c.demo || !c.dirty) return;
  try {
    fetch(apiUrl('me/progress'), {
      method: 'PUT',
      keepalive: true,
      credentials: 'same-origin',
      headers: { 'content-type': 'application/json', 'x-ha': '1' },
      body: JSON.stringify({ progress: c.student.progress }),
    });
  } catch {}
});

function change(fn) {
  const c = read();
  if (!c) return null;
  const out = fn(c.student);
  c.dirty = !c.demo;
  write(c);
  sync();
  return out;
}

/* ------------------------------------------------------------------ */
/* Connexion                                                           */
/* ------------------------------------------------------------------ */

function demoAccount() {
  return {
    id: 'st-demo',
    demo: true,
    name: 'Compte démo',
    firstName: 'Créateur',
    email: DEMO_STUDENT.email,
    phone: '',
    cohort: 'Session découverte',
    active: true,
    access: [],
    progress: { lessons: { 'm0-l1': { done: false, watched: 12 } }, last: 'm0-l1', days: [iso()], xp: 0, badges: [] },
  };
}
const normCode = (s) => {
  const c = String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return /^HA[A-Z0-9]{8}$/.test(c) ? `HA-${c.slice(2, 6)}-${c.slice(6)}` : '';
};
const errOf = (e) => {
  if (!(e instanceof ApiError)) return { error: 'bad' };
  if (e.status === 403 && e.code === 'suspended') return { error: 'suspended' };
  if (e.status === 429) return { error: 'rate' };
  if (e.status === 0 || e.code === 'no_server' || e.status >= 500) return { error: 'offline' };
  return { error: 'bad' };
};
function opened(data) {
  const prev = read();
  const st = data.student;
  let progress = st.progress || emptyProgress();
  // Même étudiant déjà connu sur cet appareil : sa progression locale non envoyée est gardée
  if (prev && !prev.demo && prev.student.id === st.id) progress = mergeProgress(progress, prev.student.progress);
  if (st.id === 'st-trainer' && legacyProgress()) progress = mergeProgress(progress, legacyProgress());
  dropLegacy();
  const dirty = JSON.stringify(progress) !== JSON.stringify(st.progress || emptyProgress());
  // Même version de la FAQ que sur cet appareil : le serveur ne la renvoie pas
  if (!(data.faqV && data.faq === undefined)) keepFaq(data.faq, data.faqV);
  write({ student: { ...st, progress }, member: { res: data.res || {}, telegram: data.telegram || '' }, dirty, at: Date.now() });
  if (dirty) sync(true);
  return read().student;
}

/**
 * Connexion étudiant : e-mail (ou téléphone) + code d'accès (HA-XXXX-XXXX), ou le compte de l'équipe (mot de passe).
 * Renvoie { student } ou { error: 'bad' | 'suspended' | 'rate' | 'offline' }.
 */
/**
 * Choisir (avec le code d'accès) ou changer (avec le mot de passe actuel) son mot de passe.
 * Renvoie { ok } ou { error: 'bad' | 'rate' | 'offline' | 'suspended' }.
 */
export async function setPassword(current, next) {
  const c = read();
  if (!c || c.demo || c.student.protected) return { error: 'bad' };
  const st = c.student;
  try {
    const salt = randomSalt();
    const body = { salt, newProof: await derive(String(next).trim(), salt) };
    if (st.hasPassword) {
      const s = await api('POST', 'salt', { ident: st.email || st.phone });
      body.proof = await derive(String(current).trim(), s.salt, s.iter);
    } else body.code = String(current).trim();
    await api('PUT', 'me/password', body);
    write({ ...read(), student: { ...read().student, hasPassword: true } });
    return { ok: true };
  } catch (e) {
    return errOf(e);
  }
}

export async function loginStudent(ident, secret) {
  const id = String(ident || '').trim();
  const raw = String(secret || '').trim();
  if (!id || !raw) return { error: 'bad' };
  if (id.toLowerCase() === DEMO_STUDENT.email && raw.toUpperCase() === DEMO_STUDENT.code) {
    const prev = read();
    write({ student: prev?.demo ? prev.student : demoAccount(), demo: true, member: { faq: null, res: {} }, at: Date.now() });
    return { student: read().student };
  }
  try {
    const code = normCode(raw);
    const data = code ? await api('POST', 'login', { ident: id, code }) : await proofLogin('login', id, raw);
    return { student: opened(data) };
  } catch (e) {
    return errOf(e);
  }
}

/**
 * Au chargement de l'espace étudiant : profil, accès et contenus réservés à jour depuis le serveur.
 * Renvoie 'ok', 'offline' (on garde la copie locale) ou 'out' (session fermée, suspendue ou expirée).
 */
export async function refresh() {
  const c = read();
  if (!c || c.demo) return 'ok';
  try {
    const v = (faqMem ||= readFaq())?.v;
    opened(await api('GET', v ? `me?faq=${encodeURIComponent(v)}` : 'me', undefined, { timeout: 8000 }));
    return 'ok';
  } catch (e) {
    if (e instanceof ApiError && (e.status === 401 || e.status === 403)) {
      write(null);
      return 'out';
    }
    return 'offline';
  }
}

/**
 * Compte démo de 24 h (POST /api/demo, server/plateforme.js) : le même contenu que le compte démo (la bienvenue
 * et 3 leçons de chaque formation), avec le prénom, la formule choisie et la fin de l'essai.
 */
export function startTrial({ id, until, name, formation }) {
  const first = String(name || '').trim().split(/\s+/)[0] || 'Créateur';
  write({ student: { ...demoAccount(), name: String(name || '').trim() || 'Compte démo', firstName: first, trial: { id, until, formation } }, demo: true, member: { faq: null, res: {} }, at: Date.now() });
  return read().student;
}
/** Temps restant de l'essai de 24 h (ms, négatif une fois terminé) ; null hors essai. */
export const trialLeft = (st) => (st?.trial?.until ? Date.parse(st.trial.until) - Date.now() : null);

export function logout() {
  const c = read();
  write(null);
  if (c) api('POST', 'logout').catch(() => {});
}

export function currentStudent() {
  return read()?.student || null;
}
/** Contenus réservés aux membres : FAQ de l'assistant pro, ressources de leurs formations. */
export const member = () => {
  const c = read();
  return { faq: c && !c.demo ? ((faqMem ||= readFaq())?.faq ?? c.member?.faq ?? null) : null, res: c?.member?.res || {}, telegram: (c && !c.demo && c.member?.telegram) || '' };
};

/** Inscription envoyée depuis la landing. Renvoie { ok, id } ; lève ApiError si le serveur ne répond pas. */
export async function addApplication(form) {
  const pick = (k, max) => String(form[k] || '').trim().slice(0, max);
  return api('POST', 'apply', {
    name: pick('name', 80),
    phone: pick('phone', 30),
    email: pick('email', 120),
    wilaya: pick('wilaya', 2),
    city: pick('city', 60),
    profil: pick('profil', 20),
    formation: pick('formation', 10),
    lang: pick('lang', 2),
    niveau: pick('niveau', 200),
    objectif: pick('objectif', 500),
    source: pick('source', 40) || 'Landing',
    // Variante du test A/B 50/50 (assets/js/suivi.js, abVariant) : vide hors du test
    ab: pick('ab', 1),
    website: pick('website', 200),
    // Campagne publicitaire (assets/js/suivi.js) : vides si le visiteur n'est pas arrivé par un lien UTM
    utm_source: pick('utm_source', 150),
    utm_campaign: pick('utm_campaign', 150),
    utm_content: pick('utm_content', 150),
    // Questionnaire avant le formulaire (assets/js/quiz.js) : le serveur calcule aussi la qualification
    q_activite: pick('q_activite', 20),
    q_objectif: pick('q_objectif', 20),
    q_delai: pick('q_delai', 20),
    q_budget: pick('q_budget', 20),
    // API Conversions de Meta (assets/js/suivi.js, metaIds) : cookies du pixel et page d'envoi, vides sans pixel
    fbp: pick('fbp', 600),
    fbc: pick('fbc', 600),
    source_url: pick('source_url', 1000),
  });
}

/* ------------------------------------------------------------------ */
/* Accès                                                               */
/* ------------------------------------------------------------------ */

/** Fin d'accès de chaque formation achetée : { creative: date, … } (anciens comptes : une date commune). */
export const untilOf = (st) =>
  !st
    ? {}
    : st.until && typeof st.until === 'object'
      ? Object.fromEntries(TRACK_IDS.filter((x) => st.until[x] !== undefined).map((x) => [x, st.until[x]]))
      : Object.fromEntries((Array.isArray(st.access) ? st.access : []).filter((x) => TRACK_IDS.includes(x)).map((x) => [x, st.expiresAt || null]));
const openNow = (end) => end == null || Date.now() <= Date.parse(end);
/** Formations achetées par un étudiant, en cours ou terminées (le compte formateur a les trois). */
export const accessOf = (st) => (!st ? [] : st.protected ? [...TRACK_IDS] : Object.keys(untilOf(st)));
/** Date de fin de l'accès d'un an à une formation (null : pas achetée, ou sans fin). */
export const trackUntil = (st, track) => (st && !st.protected ? untilOf(st)[track] || null : null);
/** Formation achetée dont l'année d'accès est terminée. */
export const trackExpired = (st, track) => !!st && !st.protected && track in untilOf(st) && !openNow(untilOf(st)[track]);
/** Toutes les formations achetées sont terminées. */
export const isExpired = (st) => !!st && !st.protected && accessOf(st).length > 0 && accessOf(st).every((x) => trackExpired(st, x));
/** L'étudiant a-t-il cette formation, avec un accès en cours ? */
export const hasTrack = (st, track) => !!st && !isDemo(st) && st.active !== false && (!!st.protected || (track in untilOf(st) && openNow(untilOf(st)[track])));
/** Leçon de l'aperçu offert (5 par formation). */
export const isPreview = (lessonId) => PREVIEW_IDS.includes(lessonId);
/** Leçon ouverte seulement grâce à l'aperçu offert : formation jamais achetée (une formation terminée se renouvelle). */
export const viaPreview = (st, lessonId) => !!st && !isDemo(st) && st.active !== false && !st.protected && isPreview(lessonId) && !FREE_OPEN.includes(lessonId) && !(lessonTrack(lessonId) in untilOf(st));
/** Le compte démo : accès limité à DEMO_OPEN. */
export const isDemo = (st) => !!st && (st.demo || st.id === 'st-demo');
/** Une leçon est-elle ouverte pour cet étudiant ? (bienvenue : tout le monde ; démo : DEMO_OPEN ; sinon : son pack, et l'aperçu offert des autres formations) */
// Formation pas encore ouverte (data/sites-apps.js) : fermée à tous, sauf l'équipe et le formateur
export const canAccess = (st, lessonId) =>
  !!st && (trackOpen(lessonTrack(lessonId)) || !!st.protected) && (FREE_OPEN.includes(lessonId) || (isDemo(st) ? DEMO_OPEN.includes(lessonId) : hasTrack(st, lessonTrack(lessonId)) || viaPreview(st, lessonId)));

export const TODO_XP = 40;

/** Met à jour la progression d'une leçon et l'XP. */
export function recordLesson(studentId, lessonId, patch) {
  return change((st) => {
    if (st.id !== studentId) return null;
    const P = (st.progress ||= emptyProgress());
    const prev = P.lessons[lessonId] || {};
    const next = { ...prev, ...patch };
    let gained = 0;
    if (patch.done && !prev.done) {
      next.at = new Date().toISOString();
      gained += 100;
    }
    if (typeof patch.quiz === 'number' && (prev.quiz ?? -1) < patch.quiz) gained += Math.round(patch.quiz * 50) - Math.round(Math.max(0, prev.quiz || 0) * 50);
    // Partie pratique : toutes les actions de la to-do cochées (une seule fois par leçon)
    if (patch.todoDone && !prev.todoDone) gained += TODO_XP;
    P.lessons[lessonId] = next;
    P.last = lessonId;
    P.xp = (P.xp || 0) + Math.max(0, gained);
    const today = iso();
    if (!P.days.includes(today)) P.days.push(today);
    return { student: st, gained };
  });
}

export function awardBadge(studentId, badge) {
  return !!change((st) => {
    if (st.id !== studentId || st.progress.badges.includes(badge)) return false;
    st.progress.badges.push(badge);
    return true;
  });
}
export function gainXP(n) {
  change((st) => (st.progress.xp = (st.progress.xp || 0) + n));
}
/** Compte démo : repartir de zéro. */
export function resetProgress() {
  change((st) => (st.progress = emptyProgress()));
}

/** Série de jours consécutifs d'apprentissage. */
export function streak(days = []) {
  const set = new Set(days);
  let n = 0;
  const d = new Date();
  if (!set.has(iso(d))) d.setDate(d.getDate() - 1);
  while (set.has(iso(d))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export const LEVELS = [
  { xp: 0, name: 'Scrolleur', ar: 'متصفح' },
  { xp: 400, name: 'Accrocheur', ar: 'صاحب الهوك' },
  { xp: 1200, name: 'Créateur', ar: 'مبدع' },
  { xp: 2600, name: 'Directeur créatif', ar: 'مدير كرياتيف' },
  { xp: 4600, name: 'Hooked Pro', ar: 'محترف' },
];
export function level(xp = 0) {
  let i = 0;
  LEVELS.forEach((l, k) => {
    if (xp >= l.xp) i = k;
  });
  const cur = LEVELS[i];
  const nxt = LEVELS[i + 1];
  return { ...cur, i, next: nxt, pct: nxt ? (xp - cur.xp) / (nxt.xp - cur.xp) : 1 };
}

export const BADGES = {
  'premier-pas': { name: 'Premier pas', desc: 'Première leçon terminée', icon: 'play' },
  fondations: { name: 'Fondations', desc: 'Module 1 terminé', icon: 'spark' },
  structure: { name: 'Architecte', desc: 'Module 2 terminé : Hook, Body, CTA', icon: 'layers' },
  'sans-faute': { name: 'Sans faute', desc: 'Un quiz à 100 %', icon: 'check' },
  prompteur: { name: 'Prompteur', desc: 'Module Prompting terminé', icon: 'chat' },
  serie: { name: 'En feu', desc: '5 jours d’affilée', icon: 'fire' },
  ia: { name: 'Créateur IA', desc: 'Images et vidéos IA terminées', icon: 'sparkles' },
  closer: { name: 'Closer', desc: 'Module Acquisition terminé', icon: 'handshake' },
  diplome: { name: 'Diplômé', desc: 'Toute la formation terminée', icon: 'trophy' },
  // Décembre 2026 (assets/js/elan.js) : séries, paliers de leçons, exercices, quiz parfaits, révisions
  serie3: { name: 'Élan', desc: '3 jours d’affilée', icon: 'fire' },
  serie7: { name: 'Une semaine', desc: '7 jours d’affilée', icon: 'fire' },
  serie14: { name: 'Régulier', desc: '14 jours d’affilée', icon: 'fire' },
  serie30: { name: 'Inarrêtable', desc: '30 jours d’affilée', icon: 'fire' },
  l10: { name: 'Dix leçons', desc: '10 leçons terminées', icon: 'play' },
  l25: { name: 'Vingt-cinq', desc: '25 leçons terminées', icon: 'play' },
  l50: { name: 'Cinquante', desc: '50 leçons terminées', icon: 'star' },
  exos5: { name: 'Pratiquant', desc: '5 exercices terminés', icon: 'pen' },
  exos20: { name: 'Bosseur', desc: '20 exercices terminés', icon: 'pen' },
  parfait5: { name: 'Précis', desc: '5 quiz à 100 %', icon: 'target' },
  memoire: { name: 'Mémoire', desc: '7 révisions du jour', icon: 'brain' },
};

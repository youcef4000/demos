// Hooked Academy — cœur du serveur de la plateforme, indépendant de l'hébergeur :
// sur le VPS, server/index.mjs (Node) le fait tourner avec une base SQLite dans un fichier.
// Il reçoit des requêtes standard (Request) et renvoie des réponses standard (Response).
//
// Ce qu'il garde : inscriptions, étudiants (codes d'accès en empreinte), progression, sessions, compte de l'équipe,
// contenus modifiés depuis l'espace équipe (leçons, modules), voix off et ressources déposées, FAQ, réglages.
//
// Sécurité :
//  - équipe : mot de passe dérivé dans le navigateur (PBKDF2-SHA256, 310 000 tours, sel par compte), puis HMAC
//    côté serveur avec une clé tirée au hasard et jamais publiée ; création du compte par un code d'installation
//    à usage unique (100 bits ; seule son empreinte SHA-256 est publiée) ; appareils de l'équipe reconnus ;
//  - sessions : jeton aléatoire de 256 bits en cookie HttpOnly, Secure, SameSite=Strict ; seule son empreinte est stockée ;
//  - écritures : en-tête « x-ha: 1 » obligatoire et origine vérifiée (pas de requête forgée depuis un autre site) ;
//  - tentatives comptées avant toute vérification (pas de course), par adresse IP (IPv6 : par /64) et par identifiant ;
//    limites par adresse assez larges : sur mobile, beaucoup de visiteurs partagent la même adresse ;
//  - corps de requête lus en flux et coupés au-delà de la taille permise ; fichiers servis en flux ;
//  - fichiers : types autorisés seulement, signature vérifiée, jamais servis comme page web (nosniff, sandbox),
//    fichiers des membres réservés aux étudiants de la formation concernée.

// Empreinte du code d'installation de l'espace équipe (remplaçable par la variable SETUP_HASH du serveur).
// Changer cette valeur (nouveau code) désactive le compte existant et permet d'en recréer un : c'est la
// procédure « mot de passe perdu ».
export const SETUP = '0e043b3c5ba67e65105de26109ed6434830abe9e3160ff22ea8d8b832aaa09cd';
const ITER = 310000;
const CHUNK = 1000000;
const MAX_FILE = 25 * 1024 * 1024;
const ADMIN_TTL = 12 * 3600e3;
const STUDENT_TTL = 30 * 864e5;
const YEAR = 365 * 864e5;
const LANGS = ['fr', 'en', 'ar'];
// Formations : Créative (m…), IA (ia…), Sites & Apps (dv…)
const TRACKS = ['creative', 'ia', 'dev'];
// Les 3 premières vidéos de chaque formation (bienvenue et présentation de la plateforme) : ouvertes à tous,
// au compte démo comme avant l'inscription. Le compte démo ne voit rien d'autre.
const FREE_OPEN = ['m0-l1', 'm0-l3', 'm0-l4', 'ia0-l1', 'ia0-l5', 'ia0-l6', 'dv0-l5', 'dv0-l6', 'dv0-l7'];
// Leçons ouvertes en plus au compte démo : les 3 leçons de l'aperçu offert de chaque formation. Même liste dans assets/js/store.js.
const DEMO_OPEN = ['m1-l1', 'm2-l1', 'm2-l3', 'ia1-l3', 'ia1-l4', 'ia3-l1'];
// Aperçu offert : 3 leçons de chaque formation (les mêmes que la démo ; Sites & Apps : 5, formation fermée), ouvertes aux étudiants inscrits qui n'ont pas (ou plus) cette formation,
// pour leur donner envie de l'ajouter. La vidéo et la voix off seulement : PDF et ressources restent dans la formation.
// Même liste dans assets/js/store.js (PREVIEW).
const PREVIEW = ['m1-l1', 'm2-l1', 'm2-l3', 'ia1-l3', 'ia1-l4', 'ia3-l1', 'dv1-l1', 'dv3-l2', 'dv4-l6', 'dv6-l2', 'dv13-l1'];
// « demo » : compte démo de 24 h en cours ou terminé, suivi jusqu'à la vente ; « non_qualifiee » : inscription envoyée
// avec des réponses du questionnaire qui ne qualifient pas (curiosité, pas encore, pas de budget)
const STATUS = ['nouvelle', 'contactee', 'demo', 'paiement', 'validee', 'refusee', 'non_qualifiee'];
// Compte démo : 24 h, ouvert par l'équipe depuis la fiche d'une inscription (POST /api/admin/apps/:id/demo).
// Les anciennes démos (ouvertes en libre-service jusqu'au 8 déc. 2026) gardent leur origine (gate, hero…).
const DEMO_MS = 24 * 3600e3;
// Compte démo générique de l'espace étudiant (identifiants affichés dans les réglages de l'espace équipe, même valeur
// dans assets/js/store.js, DEMO_STUDENT) : la bienvenue et les leçons de démo, 24 h par connexion.
const DEMO_LOGIN = { email: 'demo@hooked.academy', code: 'DEMO-2026' };
// Programme des comptes connectés (/api/cours) : une leçon fermée garde son numéro, son titre, ses repères, la durée de
// ses scènes et sa phrase d'accroche (listes, cadenas, durées), jamais son contenu (textes des scènes, essentiel, quiz,
// exercices, ateliers, prompts, ressources). Ses fichiers (voix off, vidéo) restent refusés par le serveur.
const LOCKED_KEEP = ['id', 'n', 'title', 'ar', 'audio', 'video', 'poster', 'clone', 'voice', 'screen', 'long', 'soon', 'prat', 'widget'];
// Questionnaire avant le formulaire (assets/js/quiz.js) : une valeur par question
// Questionnaire (assets/js/quiz.js) : 3 questions depuis décembre 2026 (profil, délai, budget). Les anciennes valeurs
// du profil restent acceptées, et la question « objectif » de l'ancien questionnaire est gardée si elle arrive.
const QUIZ = {
  q_activite: ['ecommercant', 'freelance', 'createur', 'agence', 'debutant'],
  q_delai: ['semaine', 'mois', 'plus_tard'],
  q_budget: ['oui', 'oui_appel', 'non'],
};
const QUIZ_OBJECTIF = ['ventes', 'services', 'contenu', 'curiosite'];
// Non qualifiée : pas encore prêt(e), pas de budget, ou simple curiosité (ancien questionnaire) ; même règle dans
// assets/js/quiz.js
const qualifies = (q) => !(q.q_objectif === 'curiosite' || q.q_delai === 'plus_tard' || q.q_budget === 'non');
// Colonnes ajoutées à la table des inscriptions (NULL pour les inscriptions d'avant le questionnaire)
const APP_COLUMNS = [['q_activite', 'TEXT'], ['q_objectif', 'TEXT'], ['q_delai', 'TEXT'], ['q_budget', 'TEXT'], ['qualifiee', 'BOOLEAN'], ['utm_source', 'TEXT'], ['utm_campaign', 'TEXT'], ['utm_content', 'TEXT'], ['event_id', 'TEXT'], ['fbp', 'TEXT'], ['fbc', 'TEXT'], ['ip', 'TEXT'], ['user_agent', 'TEXT'], ['event_source_url', 'TEXT'], ['meta_log', 'TEXT']];
// API Conversions de Meta : identifiants du navigateur (cookies _fbp / _fbc du pixel), adresse IP et navigateur gardés
// dans les colonnes de la table apps (pas dans la fiche lue par l'espace équipe), envoyés à Meta comme le fait le pixel.
// meta_log : journal des envois (type, date, réponse de Meta), dans sa colonne pour qu'aucune écriture de la fiche ne l'efface.
const FB_RE = /^fb\.\d\.\d{10,13}\.[A-Za-z0-9_.-]{1,500}$/;
const fbId = (v) => (typeof v === 'string' && FB_RE.test(v.trim()) ? v.trim() : '');
const ipOk = (v) => {
  const x = String(v || '').trim().replace(/^::ffff:(?=\d+\.\d+\.\d+\.\d+$)/i, '');
  return /^\d{1,3}(\.\d{1,3}){3}$/.test(x) || (/^[0-9a-f:]{2,39}$/i.test(x) && x.includes(':')) ? x : '';
};
const META_LOG = 20;
const withMeta = (r) => {
  const a = JSON.parse(r.v);
  delete a.meta;
  try {
    const m = r.meta_log ? JSON.parse(r.meta_log) : null;
    if (Array.isArray(m) && m.length) a.meta = m;
  } catch {}
  return a;
};
// WhatsApp algérien : 05, 06 ou 07 + 8 chiffres (aussi +213 / 00213 / 213 suivi de 5, 6 ou 7)
const dzMobile = (s) => {
  let d = S(s, 40).replace(/\D/g, '');
  if (d.startsWith('00213')) d = d.slice(5);
  else if (d.startsWith('213')) d = d.slice(3);
  if (/^[567]\d{8}$/.test(d)) d = `0${d}`;
  return /^0[567]\d{8}$/.test(d) ? d : '';
};
const PROFILS = ['debutant', 'ecommercant', 'freelance', 'createur', 'agence'];
// Packs : une formation, « both » = Créative + IA (le pack historique), « all » = les trois formations
const PACKS = ['creative', 'ia', 'dev', 'both', 'all'];
const packTracks = (f) => (f === 'all' ? [...TRACKS] : ['creative', 'ia', 'dev'].includes(f) ? [f] : ['creative', 'ia']);
// Pages du test A/B des landings (compteur de visites) : la landing (a) et la landing Formation IA (ia)
const AB_PAGES = ['a', 'ia'];
// Répartition 50/50 (/ia/?ab=1, ia/early.js) : A = reste sur /ia/, B = renvoyé vers la landing /
const AB_VARIANTS = { A: 'ia', B: 'a' };
// Motifs de refus et tranches d'âge : sites/hooked-academy/data/suivi-inscriptions.js (passé par server/index.mjs).
// Sans ce fichier, seule la forme de la valeur est vérifiée.
const KEY_RE = /^[a-z_]{2,24}$/;
const AGE_RE = /^\d{2}(-\d{2}|\+)$/;
// Mêmes catégories que assets/js/faq.js
const CATS = ['inscription', 'formation', 'plateforme', 'creation', 'montage', 'ia', 'vente', 'business'];
const AUD = ['public', 'pro', 'both'];
const KINDS = ['pdf', 'prompt', 'link', 'image', 'file', 'audio', 'video'];
const DEFAULTS = { whatsapp: '213558678038', cohort: 'Prochaine session' };
const TRAINER = { id: 'st-trainer', name: 'Youcef N.', firstName: 'Youcef', cohort: 'Équipe Hooked', role: 'formateur', protected: true, active: true, access: TRACKS };

// Types de fichiers acceptés (par extension) et signature attendue en tête de fichier
const TYPES = {
  pdf: ['application/pdf', (b) => str4(b, 0) === '%PDF'],
  png: ['image/png', (b) => b[0] === 0x89 && str4(b, 1).startsWith('PNG')],
  jpg: ['image/jpeg', (b) => b[0] === 0xff && b[1] === 0xd8],
  jpeg: ['image/jpeg', (b) => b[0] === 0xff && b[1] === 0xd8],
  webp: ['image/webp', (b) => str4(b, 0) === 'RIFF' && str4(b, 8) === 'WEBP'],
  gif: ['image/gif', (b) => str4(b, 0) === 'GIF8'],
  m4a: ['audio/mp4', (b) => str4(b, 4) === 'ftyp'],
  mp4: ['video/mp4', (b) => str4(b, 4) === 'ftyp'],
  mov: ['video/quicktime', (b) => str4(b, 4) === 'ftyp' || str4(b, 4) === 'moov' || str4(b, 4) === 'wide'],
  mp3: ['audio/mpeg', (b) => str4(b, 0).startsWith('ID3') || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)],
  aac: ['audio/aac', (b) => b[0] === 0xff && (b[1] & 0xf0) === 0xf0],
  wav: ['audio/wav', (b) => str4(b, 0) === 'RIFF' && str4(b, 8) === 'WAVE'],
  ogg: ['audio/ogg', (b) => str4(b, 0) === 'OggS'],
  opus: ['audio/ogg', (b) => str4(b, 0) === 'OggS'],
  webm: ['audio/webm', (b) => b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3],
  txt: ['text/plain; charset=utf-8'],
  md: ['text/plain; charset=utf-8'],
  srt: ['text/plain; charset=utf-8'],
  csv: ['text/csv; charset=utf-8'],
  json: ['application/json'],
  zip: ['application/zip', (b) => b[0] === 0x50 && b[1] === 0x4b],
  docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document', (b) => b[0] === 0x50 && b[1] === 0x4b],
  xlsx: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', (b) => b[0] === 0x50 && b[1] === 0x4b],
  pptx: ['application/vnd.openxmlformats-officedocument.presentationml.presentation', (b) => b[0] === 0x50 && b[1] === 0x4b],
};
// Affichés dans le navigateur (le reste est toujours téléchargé)
const INLINE = /^(application\/pdf|image\/(png|jpeg|webp|gif)|audio\/|video\/)/;

/* ------------------------------------------------------------------ */
/* Outils                                                              */
/* ------------------------------------------------------------------ */

class Http extends Error {
  constructor(status, code, extra = {}) {
    super(code);
    this.status = status;
    this.code = code;
    this.extra = extra;
  }
}
const fail = (status, code, extra) => {
  throw new Http(status, code, extra);
};

const enc = new TextEncoder();
const dec = new TextDecoder();
const str4 = (b, at) => String.fromCharCode(...b.subarray(at, at + 4));
const hex = (buf) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, '0')).join('');
const unhex = (h) => new Uint8Array(h.match(/../g).map((x) => parseInt(x, 16)));
const sha = async (s) => hex(await crypto.subtle.digest('SHA-256', typeof s === 'string' ? enc.encode(s) : s));
const rand = (n) => crypto.getRandomValues(new Uint8Array(n));
const B32 = 'abcdefghijklmnopqrstuvwxyz234567';
const rid = (prefix, n = 20) => prefix + Array.from(rand(n), (b) => B32[b & 31]).join('');
const b64u = (u8) => btoa(String.fromCharCode(...u8)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
/** Empreinte courte et synchrone (clés des limites : prête avant la première attente). */
function fnv(str) {
  let h = 0x811c9dc5;
  for (const c of String(str)) h = Math.imul(h ^ c.codePointAt(0), 0x01000193) >>> 0;
  return h.toString(36);
}
/** Clé de limitation d'une adresse : l'adresse IPv4, ou le réseau /64 d'une adresse IPv6. */
function netOf(ip) {
  ip = String(ip || '').trim().toLowerCase();
  if (!ip) return 'local';
  if (ip.startsWith('::ffff:') && ip.includes('.')) return ip.slice(7);
  if (!ip.includes(':')) return ip;
  const [h, t = ''] = ip.split('::');
  const a = h ? h.split(':') : [];
  const b = t ? t.split(':') : [];
  const full = [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill('0'), ...b];
  return `${full.slice(0, 4).map((x) => x.replace(/^0+(?=.)/, '')).join(':')}::/64`;
}
/** Comparaison à temps constant de deux chaînes hexadécimales. */
function same(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
const CODE_A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
function accessCode() {
  const part = () => Array.from(rand(4), (b) => CODE_A[b & 31]).join('');
  return `HA-${part()}-${part()}`;
}
/** Code d'accès tapé par l'étudiant : majuscules, tirets remis à leur place. */
function normCode(s) {
  const c = String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  return /^HA[A-Z0-9]{8}$/.test(c) ? `HA-${c.slice(2, 6)}-${c.slice(6)}` : '';
}

/** Lien d'un groupe Telegram : https://t.me/+… (invitation) ou https://t.me/nom. */
const TELEGRAM = /^https:\/\/(?:t|telegram)\.me\/[\w+/-]{4,120}$/i;
const S = (v, max = 200) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').trim().slice(0, max) : '');
const isLesson = (s) => typeof s === 'string' && /^(m|ia|dv)\d{1,2}-l\d{1,2}$/.test(s);
const isModule = (s) => typeof s === 'string' && /^(m|ia|dv)\d{1,2}$/.test(s);
const isFileId = (s) => typeof s === 'string' && /^f[a-z2-7]{20}$/.test(s);
const trackOfLesson = (id) => (String(id).startsWith('ia') ? 'ia' : String(id).startsWith('dv') ? 'dev' : 'creative');
const normEmail = (s) => {
  const e = S(s, 120).toLowerCase();
  return /^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]+$/.test(e) ? e : '';
};
const normPhone = (s) => {
  let d = S(s, 40).replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('0')) d = `213${d.slice(1)}`;
  return d.length >= 8 && d.length <= 15 ? d : '';
};
/**
 * Numéro WhatsApp d'une inscription : un mobile algérien réel (05, 06 ou 07 puis 8 chiffres ; +213, 00213 ou 213
 * acceptés), rendu en 10 chiffres ; '' si faux. Refusé : six chiffres identiques à la suite, deux chiffres différents
 * au plus, ou six chiffres qui se suivent (123456…), après 05, 06 ou 07. Même règle que
 * sites/hooked-academy/data/telephone.js (le formulaire refuse avant l'envoi).
 */
const mobileDZ = (s) => {
  let d = String(s ?? '').replace(/\D/g, '');
  if (d.startsWith('00')) d = d.slice(2);
  if (d.startsWith('213')) d = d.slice(3);
  if (d.length === 9) d = `0${d}`;
  if (!/^0[567]\d{8}$/.test(d)) return '';
  const n = d.slice(2);
  if (/(\d)\1{5}/.test(n) || new Set(n).size <= 2) return '';
  for (let i = 0; i + 6 <= n.length; i++) {
    const r = n.slice(i, i + 6);
    if ('0123456789'.includes(r) || '9876543210'.includes(r)) return '';
  }
  return d;
};
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const iso = (t = Date.now()) => new Date(t).toISOString();
const ymd = (s) => (typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) ? s : '');
/**
 * Accès d'un an PAR formation : { creative: fin, ia: fin, dev: fin } (date ISO). Acheter une formation ne prolonge
 * pas les autres, et une formation terminée ne revient pas avec un nouvel achat. Anciens comptes : une date commune.
 */
const untilOf = (st) =>
  st?.until && typeof st.until === 'object'
    ? Object.fromEntries(TRACKS.filter((x) => st.until[x] !== undefined).map((x) => [x, st.until[x]]))
    : Object.fromEntries((st?.access || []).filter((x) => TRACKS.includes(x)).map((x) => [x, st.expiresAt || null]));
const openNow = (end) => end == null || Date.now() <= Date.parse(end);
/** Enregistre les dates par formation ; access (formations achetées) et expiresAt (la date la plus lointaine) suivent. */
function setUntil(st, until) {
  st.until = Object.fromEntries(TRACKS.filter((x) => until[x] !== undefined).map((x) => [x, until[x]]));
  st.access = Object.keys(st.until);
  const ends = Object.values(st.until);
  st.expiresAt = !ends.length || ends.includes(null) ? null : ends.reduce((a, b) => (Date.parse(a) >= Date.parse(b) ? a : b));
}
const yearFrom = (end) => iso(Math.max(Date.now(), Date.parse(end || 0) || 0) + YEAR);
const endOfDay = (day) => new Date(`${day}T23:59:59Z`).toISOString();

const SEC = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'same-origin', 'x-frame-options': 'DENY' };
function json(data, status = 200, headers = {}) {
  const h = new Headers({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'content-security-policy': "default-src 'none'; frame-ancestors 'none'", ...SEC });
  for (const [k, v] of Object.entries(headers)) for (const x of [].concat(v)) h.append(k, x);
  return new Response(JSON.stringify(data), { status, headers: h });
}
/** Réponse JSON revalidée par son ETag (304 si rien n'a changé) ; cc : politique de cache du navigateur. */
function jsonTagged(req, data, etag, cc) {
  const h = { 'content-type': 'application/json; charset=utf-8', 'cache-control': cc, etag, 'content-security-policy': "default-src 'none'; frame-ancestors 'none'", ...SEC };
  if (req.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers: h });
  return new Response(JSON.stringify(data), { status: 200, headers: h });
}
const cookieOf = (req) =>
  Object.fromEntries(
    (req.headers.get('cookie') || '')
      .split(/;\s*/)
      .filter((c) => c.includes('='))
      .map((c) => [c.slice(0, c.indexOf('=')), c.slice(c.indexOf('=') + 1)]),
  );
const COOKIE = { admin: 'ha_admin', student: 'ha_student', device: 'ha_dev', demo: 'ha_demo', eleve: 'ha_eleve' };
const DEVICE_TTL = 400 * 864e5;

/** Corps de la requête, lu en flux : coupé dès qu'il dépasse `max` (même sans Content-Length). */
async function readBody(req, max) {
  const len = Number(req.headers.get('content-length') || 0);
  if (len > max) fail(413, 'too_large');
  if (!req.body) return new Uint8Array(0);
  const reader = req.body.getReader();
  const parts = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    n += value.byteLength;
    if (n > max) {
      reader.cancel().catch(() => {});
      fail(413, 'too_large');
    }
    parts.push(value);
  }
  const out = new Uint8Array(n);
  let o = 0;
  for (const part of parts) {
    out.set(part, o);
    o += part.byteLength;
  }
  return out;
}
async function readJSON(req, max = 128 * 1024) {
  if (!(req.headers.get('content-type') || '').startsWith('application/json')) fail(415, 'json_only');
  let v;
  try {
    v = JSON.parse(dec.decode(await readBody(req, max)));
  } catch (e) {
    if (e instanceof Http) throw e;
    fail(400, 'bad_json');
  }
  if (!v || typeof v !== 'object' || Array.isArray(v)) fail(400, 'bad_json');
  return v;
}

/** Copie sûre d'une valeur JSON (scènes) : textes, nombres, booléens, listes et objets simples, profondeur limitée. */
function deep(v, depth = 0) {
  if (typeof v === 'string') return v.slice(0, 4000);
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
  if (typeof v === 'boolean' || v === null) return v;
  if (depth > 5) return undefined;
  if (Array.isArray(v)) return v.slice(0, 60).map((x) => deep(x, depth + 1) ?? null);
  if (typeof v === 'object') {
    const o = {};
    let n = 0;
    for (const [k, x] of Object.entries(v)) {
      if (n++ >= 40 || !/^[A-Za-z_][\w-]{0,30}$/.test(k) || k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      const c = deep(x, depth + 1);
      if (c !== undefined) o[k] = c;
    }
    return o;
  }
  return undefined;
}

/** Modification d'une leçon (une langue) : seuls les champs de texte prévus. */
function lessonPatch(v) {
  const o = {};
  for (const k of ['title', 'ar']) if (typeof v[k] === 'string') o[k] = S(v[k], 300);
  if (Array.isArray(v.scenes))
    o.scenes = v.scenes.slice(0, 40).map((sc) => {
      if (!sc || typeof sc !== 'object' || Array.isArray(sc)) return {};
      const c = deep(sc, 1);
      // Le type et le minutage d'une scène ne se modifient pas (animation et voix off calées dessus)
      for (const k of ['type', 'd', 'at', 'id']) delete c[k];
      return c;
    });
  for (const k of ['key', 'todo']) if (Array.isArray(v[k])) o[k] = v[k].map((x) => S(x, 600)).filter(Boolean).slice(0, 30);
  if (Array.isArray(v.quiz))
    o.quiz = v.quiz
      .slice(0, 30)
      .map((q) => {
        const a = Array.isArray(q?.a) ? q.a.map((x) => S(x, 300)).filter(Boolean).slice(0, 6) : [];
        const ok = Number.isInteger(q?.ok) && q.ok >= 0 && q.ok < a.length ? q.ok : 0;
        return { q: S(q?.q, 400), a, ok, why: S(q?.why, 800) };
      })
      .filter((q) => q.q && q.a.length >= 2);
  if (Array.isArray(v.res))
    o.res = v.res
      .slice(0, 30)
      .map((r) => ({ title: S(r?.title, 200), text: S(r?.text, 8000) }))
      .filter((r) => r.title && r.text);
  return o;
}
function modulePatch(v) {
  const o = {};
  for (const [k, max] of [
    ['title', 160],
    ['pitch', 600],
    ['ar', 160],
  ])
    if (typeof v[k] === 'string') o[k] = S(v[k], max);
  return o;
}
function faqItem(x, i) {
  if (!x || typeof x !== 'object') return null;
  const t = (o, max) => Object.fromEntries(LANGS.map((l) => [l, S(o?.[l], max)]));
  const it = {
    id: S(x.id, 40).replace(/[^\w-]/g, '') || `q${i}`,
    cat: CATS.includes(x.cat) ? x.cat : 'formation',
    aud: AUD.includes(x.aud) ? x.aud : 'public',
    landing: !!x.landing,
    // Leçon liée (facultatif) : bouton « Voir la leçon » sous la réponse
    ...(isLesson(x.les) ? { les: x.les } : {}),
    kw: S(x.kw, 600),
    q: t(x.q, 200),
    a: t(x.a, 3000),
  };
  return it.q.fr && it.a.fr ? it : null;
}
function cleanProgress(p) {
  const o = { lessons: {}, last: null, days: [], xp: 0, badges: [] };
  if (!p || typeof p !== 'object') return o;
  if (p.lessons && typeof p.lessons === 'object')
    for (const [k, v] of Object.entries(p.lessons).slice(0, 400)) {
      if (!isLesson(k) || !v || typeof v !== 'object') continue;
      const L = {};
      if (v.done) L.done = true;
      if (Number.isFinite(v.watched)) L.watched = clamp(Math.round(v.watched), 0, 36000);
      if (Number.isFinite(v.quiz)) L.quiz = clamp(v.quiz, 0, 1);
      if (Array.isArray(v.todo)) L.todo = [...new Set(v.todo.filter((n) => Number.isInteger(n) && n >= 0 && n < 40))];
      if (v.todoDone) L.todoDone = true;
      if (typeof v.at === 'string' && !Number.isNaN(Date.parse(v.at))) L.at = iso(Date.parse(v.at));
      o.lessons[k] = L;
    }
  if (isLesson(p.last)) o.last = p.last;
  if (Array.isArray(p.days)) o.days = [...new Set(p.days.filter(ymd))].sort().slice(-1000);
  if (Number.isFinite(p.xp)) o.xp = clamp(Math.round(p.xp), 0, 1e6);
  if (Array.isArray(p.badges)) o.badges = [...new Set(p.badges.map((b) => S(b, 30)).filter(Boolean))].slice(0, 60);
  return o;
}
/** Deux appareils, une progression : on garde le meilleur de chacun. */
function mergeProgress(a, b) {
  const o = {
    lessons: { ...a.lessons },
    last: b.last || a.last,
    days: [...new Set([...a.days, ...b.days])].sort().slice(-1000),
    xp: Math.max(a.xp, b.xp),
    badges: [...new Set([...a.badges, ...b.badges])].slice(0, 60),
  };
  for (const [k, v] of Object.entries(b.lessons)) {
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
const emptyProgress = () => ({ lessons: {}, last: null, days: [], xp: 0, badges: [] });

/* ------------------------------------------------------------------ */
/* L'objet                                                             */
/* ------------------------------------------------------------------ */

export class Plateforme {
  /**
   * store : { sql: { exec(requête, ...valeurs) → { toArray() } }, transactionSync(fn) }
   * options : base (« /hooked-academy » ou « » à la racine d'un domaine), origins (autres pages autorisées),
   *           setupHash (empreinte du code d'installation), ip(req) (adresse du visiteur, donnée par l'hébergeur)
   */
  constructor(store, { base = '', origins = [], setupHash = SETUP, ip = () => '', suivi = null, meta = null, formules = null, cours = null } = {}) {
    this.store = store;
    // Programme des formations (sites/hooked-academy/data/programme.js, jamais servi au navigateur) : { construire,
    // overlays: { en, ar }, trackOpen, sceneDuration }. Sans lui, /api/cours et /api/catalogue répondent 503.
    this.cours = cours && typeof cours.construire === 'function' ? cours : null;
    this.built = {}; // programme assemblé par langue, refait quand l'équipe publie (rev)
    this.boot = Date.now().toString(36); // nouvelle version du site : les ETag changent
    // API Conversions de Meta : { pixel, token, version, test } (server/index.mjs) ; sans jeton ni pixel, rien n'est envoyé
    this.meta = meta?.token && /^\d{6,20}$/.test(String(meta.pixel || '')) ? { pixel: String(meta.pixel), token: String(meta.token), version: meta.version || 'v24.0', test: meta.test || '' } : null;
    // Prix de base et noms des formules (sites/hooked-academy/data/formules.js), les mêmes que ceux du pixel du navigateur
    this.prix = formules?.PRIX && typeof formules.PRIX === 'object' ? formules.PRIX : {};
    this.noms = formules?.NOMS_META && typeof formules.NOMS_META === 'object' ? formules.NOMS_META : {};
    // Motifs proposés pour un nouveau refus (les anciens restent lisibles dans les fiches) ; « note » : texte obligatoire
    const mr = Array.isArray(suivi?.MOTIFS_REFUS) ? suivi.MOTIFS_REFUS.filter((m) => m && KEY_RE.test(m.k)) : null;
    this.motifOk = mr ? (k) => mr.some((m) => m.k === k && !m.ancien) : (k) => KEY_RE.test(String(k || ''));
    this.motifNote = (k) => !!mr?.some((m) => m.k === k && m.note);
    const ages = Array.isArray(suivi?.AGES) ? suivi.AGES.map(String) : null;
    this.ageOk = ages ? (x) => ages.includes(x) : (x) => AGE_RE.test(String(x || ''));
    this.sql = store.sql;
    this.P = base.replace(/\/$/, '');
    this.origins = origins;
    this.setupHash = setupHash;
    this.ipOf = ip;
    this.sql.exec(`
      CREATE TABLE IF NOT EXISTS kv (k TEXT PRIMARY KEY, v TEXT NOT NULL, at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS sessions (h TEXT PRIMARY KEY, role TEXT NOT NULL, sub TEXT NOT NULL, exp INTEGER NOT NULL, at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS apps (id TEXT PRIMARY KEY, at INTEGER NOT NULL, v TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS students (id TEXT PRIMARY KEY, email TEXT, phone TEXT, code TEXT, at INTEGER NOT NULL, v TEXT NOT NULL);
      CREATE INDEX IF NOT EXISTS students_email ON students (email);
      CREATE INDEX IF NOT EXISTS students_phone ON students (phone);
      CREATE TABLE IF NOT EXISTS docs (kind TEXT NOT NULL, id TEXT NOT NULL, lang TEXT NOT NULL, v TEXT NOT NULL, at INTEGER NOT NULL, PRIMARY KEY (kind, id, lang));
      CREATE TABLE IF NOT EXISTS files (id TEXT PRIMARY KEY, name TEXT NOT NULL, type TEXT NOT NULL, size INTEGER NOT NULL, scope TEXT NOT NULL, n INTEGER NOT NULL, at INTEGER NOT NULL, lesson TEXT);
      CREATE TABLE IF NOT EXISTS chunks (id TEXT NOT NULL, i INTEGER NOT NULL, b BLOB NOT NULL, PRIMARY KEY (id, i));
      CREATE TABLE IF NOT EXISTS hits (k TEXT PRIMARY KEY, n INTEGER NOT NULL, until INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS audit (at INTEGER NOT NULL, who TEXT NOT NULL, act TEXT NOT NULL, info TEXT);
      CREATE TABLE IF NOT EXISTS visitors (vid TEXT NOT NULL, k TEXT NOT NULL, first INTEGER NOT NULL, last INTEGER NOT NULL, PRIMARY KEY (vid, k));
      CREATE INDEX IF NOT EXISTS visitors_last ON visitors (last);
    `);
    // Colonnes du questionnaire et des UTM, ajoutées aux bases créées avant elles (les lignes existantes restent à NULL)
    const cols = new Set(this.sql.exec("SELECT name FROM pragma_table_info('apps')").toArray().map((r) => r.name));
    for (const [c, type] of APP_COLUMNS)
      if (!cols.has(c))
        try {
          this.sql.exec(`ALTER TABLE apps ADD COLUMN ${c} ${type}`);
        } catch {}
    // Une fois : les voix off déjà déposées pour des leçons payantes ne sont plus publiques
    if (!this.kv('mig:voix-membres')) {
      for (const r of this.docs('voix')) {
        const file = JSON.parse(r.v)?.file;
        if (file && !FREE_OPEN.includes(r.id) && !DEMO_OPEN.includes(r.id)) this.sql.exec("UPDATE files SET scope = 'members', lesson = ? WHERE id = ?", r.id, file);
      }
      this.setKv('mig:voix-membres', 1);
    }
  }
  cookie(role, value, maxAge) {
    const path = role === 'device' ? `${this.P}/api/admin/` : role === 'eleve' ? `${this.P}/api/login` : `${this.P}/`;
    return `${COOKIE[role]}=${value}; Path=${path}; HttpOnly; Secure; SameSite=Strict; Max-Age=${Math.floor(maxAge / 1000)}`;
  }
  get setupOk() {
    const ad = this.kv('admin');
    return !!ad && ad.setup === this.setupHash;
  }

  /* --------------------------- stockage ---------------------------- */

  kv(k, fallback = null) {
    const r = this.sql.exec('SELECT v FROM kv WHERE k = ?', k).toArray()[0];
    if (!r) return fallback;
    try {
      return JSON.parse(r.v);
    } catch {
      return fallback;
    }
  }
  setKv(k, v) {
    this.sql.exec('INSERT INTO kv (k, v, at) VALUES (?, ?, ?) ON CONFLICT (k) DO UPDATE SET v = excluded.v, at = excluded.at', k, JSON.stringify(v), Date.now());
  }
  /** Contenu public modifié : nouvelle révision (les navigateurs rechargent /api/public). */
  bump() {
    this.setKv('rev', (this.kv('rev', 0) || 0) + 1);
  }
  docs(kind) {
    return this.sql.exec('SELECT id, lang, v FROM docs WHERE kind = ?', kind).toArray();
  }
  setDoc(kind, id, lang, v) {
    if (v == null) this.sql.exec('DELETE FROM docs WHERE kind = ? AND id = ? AND lang = ?', kind, id, lang);
    else this.sql.exec('INSERT INTO docs (kind, id, lang, v, at) VALUES (?, ?, ?, ?, ?) ON CONFLICT (kind, id, lang) DO UPDATE SET v = excluded.v, at = excluded.at', kind, id, lang, JSON.stringify(v), Date.now());
  }
  log(act, info = '', who = 'équipe') {
    this.sql.exec('INSERT INTO audit (at, who, act, info) VALUES (?, ?, ?, ?)', Date.now(), who, act, String(info).slice(0, 300));
  }

  /** Colonne du mot de passe des étudiants (sel:vérificateur), ajoutée aux bases créées avant elle. */
  pwColumn() {
    if (this._pwCol) return;
    try {
      this.sql.exec('ALTER TABLE students ADD COLUMN pw TEXT');
    } catch {}
    this._pwCol = true;
  }
  async key() {
    if (!this._key) {
      let s = this.kv('secret');
      if (!s) {
        s = hex(rand(32));
        this.setKv('secret', s);
      }
      this._key = await crypto.subtle.importKey('raw', unhex(s), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
    }
    return this._key;
  }
  async mac(msg) {
    return hex(await crypto.subtle.sign('HMAC', await this.key(), enc.encode(msg)));
  }

  /* --------------------------- limites ----------------------------- */

  /**
   * Compte un essai AVANT toute vérification (synchrone : deux requêtes simultanées ne passent pas toutes les deux) ;
   * faux si la limite est dépassée sur la fenêtre. Un essai réussi est rendu avec give().
   */
  take(k, max, win) {
    const now = Date.now();
    const r = this.sql.exec('SELECT n, until FROM hits WHERE k = ?', k).toArray()[0];
    const live = r && r.until > now;
    const n = live ? r.n + 1 : 1;
    this.sql.exec('INSERT INTO hits (k, n, until) VALUES (?, ?, ?) ON CONFLICT (k) DO UPDATE SET n = excluded.n, until = excluded.until', k, n, live ? r.until : now + win);
    if (Math.random() < 0.02) this.sql.exec('DELETE FROM hits WHERE until < ?', now);
    return n <= max;
  }
  give(k) {
    this.sql.exec('UPDATE hits SET n = MAX(0, n - 1) WHERE k = ?', k);
  }
  /** Essais en cours sur une clé (sans compter). */
  peek(k) {
    const r = this.sql.exec('SELECT n, until FROM hits WHERE k = ?', k).toArray()[0];
    return r && r.until > Date.now() ? r.n : 0;
  }
  ipKey(req) {
    return fnv(`ip:${netOf(this.ipOf(req))}`);
  }

  /* --------------------------- sessions ---------------------------- */

  async session(req, role) {
    const tok = cookieOf(req)[COOKIE[role]];
    if (!tok || !/^[A-Za-z0-9_-]{43}$/.test(tok)) return null;
    const h = await sha(tok);
    const r = this.sql.exec('SELECT role, sub, exp FROM sessions WHERE h = ?', h).toArray()[0];
    if (!r || r.role !== role || r.exp < Date.now()) return null;
    return { h, sub: r.sub, exp: r.exp };
  }
  async openSession(role, sub, ttl = role === 'admin' ? ADMIN_TTL : STUDENT_TTL) {
    const tok = b64u(rand(32));
    const now = Date.now();
    this.sql.exec('DELETE FROM sessions WHERE exp < ?', now);
    this.sql.exec('INSERT INTO sessions (h, role, sub, exp, at) VALUES (?, ?, ?, ?, ?)', await sha(tok), role, sub, now + ttl, now);
    return this.cookie(role, tok, ttl);
  }
  async needAdmin(req) {
    const s = await this.session(req, 'admin');
    if (!s || !this.setupOk) fail(401, 'auth');
    return s;
  }
  /** Appareil de l'équipe déjà connecté une fois : il ne subit pas le blocage global des connexions. */
  async knownDevice(req) {
    const tok = cookieOf(req)[COOKIE.device];
    if (!tok || !/^[A-Za-z0-9_-]{43}$/.test(tok)) return false;
    const h = await sha(`dev:${tok}`);
    return this.kv('devices', []).some((d) => same(d.h, h) && d.exp > Date.now());
  }
  async addDevice() {
    const tok = b64u(rand(32));
    const now = Date.now();
    const list = this.kv('devices', []).filter((d) => d.exp > now).slice(-19);
    list.push({ h: await sha(`dev:${tok}`), exp: now + DEVICE_TTL });
    this.setKv('devices', list);
    return this.cookie('device', tok, DEVICE_TTL);
  }
  /** Ferme toutes les portes du compte de l'équipe (nouveau mot de passe, nouvelle installation). */
  closeTeam(keepH = '') {
    this.sql.exec("DELETE FROM sessions WHERE (role = 'admin' AND h != ?) OR (role = 'student' AND sub = ?)", keepH, TRAINER.id);
    this.setKv('devices', []);
  }

  /* --------------------------- étudiants --------------------------- */

  student(id) {
    if (id === TRAINER.id) return { ...TRAINER, email: '', phone: '', progress: this.kv('trainer:progress', emptyProgress()) };
    const r = this.sql.exec('SELECT v FROM students WHERE id = ?', id).toArray()[0];
    return r ? JSON.parse(r.v) : null;
  }
  saveStudent(st, codeHash) {
    if (st.id === TRAINER.id) return this.setKv('trainer:progress', st.progress);
    const v = JSON.stringify(st);
    if (codeHash !== undefined)
      this.sql.exec(
        'INSERT INTO students (id, email, phone, code, at, v) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT (id) DO UPDATE SET email = excluded.email, phone = excluded.phone, code = excluded.code, v = excluded.v',
        st.id,
        st.email || null,
        st.phone || null,
        codeHash,
        Date.parse(st.createdAt) || Date.now(),
        v,
      );
    else this.sql.exec('UPDATE students SET email = ?, phone = ?, v = ? WHERE id = ?', st.email || null, st.phone || null, v, st.id);
  }
  /** L'étudiant a-t-il choisi un mot de passe ? (il remplace alors son code d'accès) */
  hasPw(id) {
    if (id === TRAINER.id) return true;
    this.pwColumn();
    return !!this.sql.exec('SELECT pw FROM students WHERE id = ?', id).toArray()[0]?.pw;
  }
  /** Étudiants qui ont cet identifiant (e-mail ou téléphone, sous toutes ses écritures). */
  studentsByIdent(ident) {
    const email = normEmail(ident);
    const phone = email ? '' : normPhone(ident);
    if (!email && !phone) return [];
    this.pwColumn();
    return this.sql.exec('SELECT id, code, pw FROM students WHERE ' + (email ? 'email = ?' : 'phone = ?'), email || phone).toArray();
  }
  /** Accès en cours d'un étudiant (formations ouvertes, non expiré, actif). */
  tracksOf(st) {
    if (!st || !st.active) return [];
    if (st.protected) return TRACKS;
    const u = untilOf(st);
    return TRACKS.filter((x) => x in u && openNow(u[x]));
  }
  /** FAQ en service, relue seulement quand le contenu a changé (rev). */
  faqNow() {
    const rev = this.kv('rev', 0) || 0;
    if (this._faq?.rev !== rev) this._faq = { rev, v: this.kv('faq') };
    return this._faq;
  }
  /**
   * Ce que reçoit l'étudiant connecté : son profil, la FAQ pro, les ressources de ses formations.
   * faqV : version de la FAQ. Si l'appareil l'a déjà (?faq=<version>), la liste n'est pas renvoyée (200 questions).
   */
  member(st, faqV = '') {
    const tracks = this.tracksOf(st);
    const open = (id) => FREE_OPEN.includes(id) || tracks.includes(trackOfLesson(id));
    const res = {};
    for (const r of this.docs('res')) if (open(r.id)) res[r.id] = JSON.parse(r.v);
    const { rev, v: faq } = this.faqNow();
    const out = { student: { ...st, hasPassword: this.hasPw(st.id) }, res };
    // Groupe Telegram des étudiants : seulement avec une formation en cours
    if (tracks.length) out.telegram = this.kv('settings', {}).telegram || '';
    // Accès terminé ou sans formation : plus de questions pro
    if (!tracks.length || !Array.isArray(faq)) return { ...out, faq: null };
    const v = `f${rev}`;
    return v === faqV ? { ...out, faqV: v } : { ...out, faqV: v, faq: faq.filter((x) => x.aud !== 'public') };
  }
  /** Session étudiante en cours et ses formations ouvertes (null : pas de session valable). */
  async studentAccess(req) {
    const s = await this.session(req, 'student');
    const st = s && this.student(s.sub);
    return st && st.active ? this.tracksOf(st) : null;
  }
  /**
   * Une leçon peut-elle être écoutée ? Bienvenue et leçons de démo : tout le monde ; sinon l'équipe,
   * un étudiant qui a la formation, ou n'importe quel étudiant inscrit pour les leçons de l'aperçu offert.
   * Sert à protéger les voix off des leçons payantes (fichiers du site et voix déposées par l'équipe).
   */
  async lessonAllowed(req, lessonId) {
    if (FREE_OPEN.includes(lessonId) || DEMO_OPEN.includes(lessonId)) return true;
    if (await this.session(req, 'admin')) return true;
    const tracks = await this.studentAccess(req);
    return !!tracks && (tracks.includes(trackOfLesson(lessonId)) || PREVIEW.includes(lessonId));
  }

  /* --------------------------- fichiers ---------------------------- */

  fileRow(id) {
    return isFileId(id) ? this.sql.exec('SELECT id, name, type, size, scope, n, at, lesson FROM files WHERE id = ?', id).toArray()[0] || null : null;
  }
  fileUrl(f) {
    const ext = (f.name.match(/\.([a-z0-9]{1,5})$/i)?.[1] || 'bin').toLowerCase();
    return `media/${f.id}.${ext}`;
  }

  /* --------------------------- contenu public ---------------------- */

  /** Ce que l'équipe a publié pour le programme : textes modifiés (leçons, modules, par langue) et voix off déposées. */
  teamContent() {
    const edits = { lessons: {}, modules: {} };
    for (const r of this.docs('lesson')) (edits.lessons[r.id] ||= {})[r.lang] = JSON.parse(r.v);
    for (const r of this.docs('module')) (edits.modules[r.id] ||= {})[r.lang] = JSON.parse(r.v);
    const voix = {};
    for (const r of this.docs('voix')) {
      const v = JSON.parse(r.v);
      const f = this.fileRow(v.file);
      if (f) voix[r.id] = { audio: this.fileUrl(f), d: v.d, at: v.at };
    }
    return { edits, voix };
  }
  /**
   * Contenu public (pages publiques et espace étudiant avant connexion) : réglages et FAQ publique. Les textes des
   * leçons modifiés par l'équipe et les voix off n'y sont plus : ils arrivent avec le programme (/api/cours).
   */
  publicData() {
    const faq = this.faqNow().v;
    const s = { ...DEFAULTS, ...this.kv('settings', {}) };
    return {
      rev: this.kv('rev', 0),
      settings: { whatsapp: s.whatsapp, cohort: s.cohort, ...(s.offres ? { offres: s.offres } : {}) },
      faq: Array.isArray(faq) ? faq.filter((x) => x.aud !== 'pro') : null,
    };
  }

  /* --------------------------- programme --------------------------- */

  /** Le programme assemblé dans une langue, avec ce que l'équipe a publié ; gardé tant que rien ne change. */
  coursBuilt(lang) {
    if (!this.cours) fail(503, 'cours');
    const rev = this.kv('rev', 0);
    const hit = this.built[lang];
    if (hit && hit.rev === rev) return hit;
    const team = this.teamContent();
    const overlay = lang === 'fr' ? null : this.cours.overlays?.[lang] || null;
    const b = this.cours.construire({ lang, overlay, edits: team.edits, voix: team.voix });
    return (this.built[lang] = { rev, b, edits: team.edits, cat: null });
  }
  /** Session démo valable : une démo de 24 h en cours (lien de l'équipe), ou le compte démo générique. */
  async demoSession(req) {
    const s = await this.session(req, 'demo');
    if (!s) return null;
    if (s.sub === 'st-demo') return s;
    const a = this.app(s.sub);
    return a?.demo && Date.parse(a.demo.until) > Date.now() ? s : null;
  }
  /**
   * Qui demande le programme, et quelles leçons lui sont ouvertes (mêmes règles que canAccess, assets/js/store.js) :
   * l'équipe et le formateur : tout ; un élève : la bienvenue, ses formations en cours et l'aperçu offert des formations
   * jamais achetées ; une démo active : la bienvenue et les leçons de démo. Formation pas encore ouverte (Sites & Apps) :
   * fermée, sauf pour l'équipe et le formateur. Personne de connecté : null.
   */
  async coursAccess(req) {
    const isOpen = (tr) => (this.cours?.trackOpen ? !!this.cours.trackOpen(tr) : true);
    if (await this.session(req, 'admin')) return { role: 'admin', open: () => true, doc: () => true };
    const s = await this.session(req, 'student');
    const st = s && this.student(s.sub);
    if (st && st.active) {
      if (st.protected) return { role: 'student', open: () => true, doc: () => true };
      const tracks = this.tracksOf(st);
      const bought = untilOf(st);
      return {
        role: 'student',
        // Documents de la page Ressources : « tous » pour qui a une formation en cours, sinon ceux de sa formation
        doc: (tr) => (tr === 'tous' ? tracks.some(isOpen) : isOpen(tr) && tracks.includes(tr)),
        open: (id) => {
          const tr = trackOfLesson(id);
          if (!isOpen(tr)) return false;
          return FREE_OPEN.includes(id) || tracks.includes(tr) || (PREVIEW.includes(id) && !(tr in bought));
        },
      };
    }
    if (await this.demoSession(req)) return { role: 'demo', open: (id) => isOpen(trackOfLesson(id)) && (FREE_OPEN.includes(id) || DEMO_OPEN.includes(id)) };
    return null;
  }
  /** GET /api/cours?lang= : le programme de la personne connectée, leçons fermées sans leur contenu. */
  async coursRoute(req, url) {
    const acc = await this.coursAccess(req);
    if (!acc) fail(401, 'auth');
    const lang = LANGS.includes(url.searchParams.get('lang')) ? url.searchParams.get('lang') : 'fr';
    const { rev, b, edits } = this.coursBuilt(lang);
    const dur = this.cours.sceneDuration || ((sc) => sc.d ?? 5);
    const lock = (l) => {
      const o = {};
      for (const k of LOCKED_KEEP) if (k in l) o[k] = l[k];
      o.scenes = (l.scenes || []).map((sc) => ({ type: sc.type, d: dur(sc) }));
      const intro = l.scenes?.[0]?.sub || l.key?.[0];
      if (intro && o.scenes[0]) o.scenes[0].sub = intro;
      o.locked = true;
      return o;
    };
    const opened = [];
    const modules = b.MODULES.map((m) => ({
      ...m,
      lessons: m.lessons.map((l) => {
        if (!acc.open(l.id)) return lock(l);
        opened.push(l.id);
        return l;
      }),
    }));
    const admin = acc.role === 'admin';
    const data = { lang, role: acc.role, rev, tracks: b.TRACKS, parts: b.PARTS, modules, ...(admin ? { retirees: b.RETIREES, edits } : {}) };
    const etag = `W/"c${this.boot}-${lang}-${rev}-${acc.role}-${fnv(opened.join(','))}"`;
    return jsonTagged(req, data, etag, 'private, no-cache');
  }
  /**
   * GET /api/catalogue?lang= : ce que les pages publiques affichent du programme (landing, /ia/) : formations, parties,
   * modules (code, titre, accroche, niveau), titres et nombre des leçons, et l'extrait public de M01 · L01 (titre,
   * voix off, type et durée des scènes). Aucun contenu de leçon.
   */
  catalogueRoute(req, url) {
    const lang = LANGS.includes(url.searchParams.get('lang')) ? url.searchParams.get('lang') : 'fr';
    const built = this.coursBuilt(lang);
    if (!built.cat) {
      const { b } = built;
      const pick = (o, keys) => Object.fromEntries(keys.filter((k) => o[k] !== undefined).map((k) => [k, o[k]]));
      const l1 = b.MODULES.flatMap((m) => m.lessons).find((l) => l.id === 'm1-l1');
      built.cat = {
        lang,
        rev: built.rev,
        tracks: b.TRACKS.map((t) => pick(t, ['id', 'code', 'title', 'color', 'icon', 'pitch'])),
        parts: b.PARTS.map((p) => pick(p, ['id', 'n', 'track', 'title'])),
        modules: b.MODULES.map((m) => ({ ...pick(m, ['id', 'n', 'part', 'track', 'intro', 'level', 'title', 'pitch', 'color']), lessons: m.lessons.map((l) => pick(l, ['id', 'n', 'title'])) })),
        lessons: l1 ? { 'm1-l1': { ...pick(l1, ['id', 'n', 'title', 'audio']), scenes: l1.scenes.map((sc) => pick(sc, ['type', 'd'])) } } : {},
      };
    }
    return jsonTagged(req, built.cat, `W/"k${this.boot}-${lang}-${built.rev}"`, 'public, max-age=120');
  }

  /* --------------------------- routeur ----------------------------- */

  async fetch(req) {
    const url = new URL(req.url);
    const origin = req.headers.get('origin');
    const cors = origin && origin !== url.origin && this.origins.includes(origin);
    if (req.method === 'OPTIONS') {
      if (!cors) return new Response(null, { status: 403 });
      return new Response(null, {
        status: 204,
        headers: {
          'access-control-allow-origin': origin,
          'access-control-allow-credentials': 'true',
          'access-control-allow-methods': 'GET, POST, PUT, PATCH, DELETE',
          'access-control-allow-headers': 'content-type, x-ha',
          'access-control-max-age': '600',
          vary: 'Origin',
        },
      });
    }
    let res;
    try {
      res = await this.route(req, url);
    } catch (e) {
      if (e instanceof Http) res = json({ error: e.code, ...e.extra }, e.status, e.status === 429 ? { 'retry-after': '900' } : {});
      else {
        console.error(e);
        res = json({ error: 'server' }, 500);
      }
    }
    if (!cors) return res;
    const h = new Headers(res.headers);
    h.set('access-control-allow-origin', origin);
    h.set('access-control-allow-credentials', 'true');
    h.set('access-control-expose-headers', 'content-range, content-length, etag');
    h.append('vary', 'Origin');
    return new Response(res.body, { status: res.status, headers: h });
  }

  async route(req, url) {
    if (!url.pathname.startsWith(`${this.P}/`)) fail(404, 'not_found');
    const path = url.pathname.slice(this.P.length);
    const M = req.method;
    if (path.startsWith('/media/')) {
      if (M !== 'GET' && M !== 'HEAD') fail(405, 'method');
      return this.media(req, path);
    }
    // Écritures : uniquement depuis les pages du site (en-tête maison + origine)
    if (M !== 'GET' && M !== 'HEAD') {
      if (req.headers.get('x-ha') !== '1') fail(403, 'csrf');
      const o = req.headers.get('origin');
      if (o && o !== url.origin && !this.origins.includes(o)) fail(403, 'origin');
      if (req.headers.get('sec-fetch-site') === 'cross-site') fail(403, 'origin');
    }
    let seg;
    try {
      seg = path.split('/').filter(Boolean).map(decodeURIComponent); // ['api', ...]
    } catch {
      fail(400, 'path');
    }
    if (seg[0] !== 'api') fail(404, 'not_found');
    const [, a, b, c, d] = seg;
    const is = (m, ...parts) => M === m && parts.every((p, i) => p === undefined || p === seg[i + 1]) && seg.length === parts.length + 1;

    // Public
    if (is('GET', 'health')) {
      return json({ ok: true, setup: !this.setupOk });
    }
    if (is('GET', 'public')) {
      const rev = this.kv('rev', 0);
      const etag = `W/"r${rev}"`;
      const h = { etag, 'cache-control': 'no-cache' };
      if (req.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers: h });
      return json(this.publicData(), 200, h);
    }
    if (is('POST', 'apply')) return this.apply(req);
    if (is('POST', 'visit')) return this.visit(req);
    if (is('POST', 'demo')) return this.demoClosed();
    if (is('POST', 'demo', 'open')) return this.demoOpen(req);
    if (is('POST', 'demo', 'login')) return this.demoLogin(req);
    if (is('GET', 'cours')) return this.coursRoute(req, url);
    if (is('GET', 'catalogue')) return this.catalogueRoute(req, url);
    if (M === 'POST' && a === 'apply' && b && c === 'wa' && seg.length === 4) return this.waClick(req, b);
    if (is('POST', 'salt')) return this.salt(req);
    if (is('POST', 'login')) return this.loginStudent(req);
    if (is('POST', 'logout')) return this.logoutMember(req);
    if (is('GET', 'me')) {
      const s = await this.session(req, 'student');
      const st = s && this.student(s.sub);
      if (!st) fail(401, 'auth');
      if (!st.active) {
        this.sql.exec('DELETE FROM sessions WHERE h = ?', s.h);
        fail(403, 'suspended');
      }
      return json(this.member(st, url.searchParams.get('faq') || ''));
    }
    if (is('PUT', 'me', 'password')) return this.studentPassword(req);
    if (is('PUT', 'me', 'progress')) {
      const s = await this.session(req, 'student');
      const st = s && this.student(s.sub);
      if (!st) fail(401, 'auth');
      const body = await readJSON(req, 160 * 1024);
      st.progress = mergeProgress(cleanProgress(st.progress), cleanProgress(body.progress));
      this.saveStudent(st);
      return json({ progress: st.progress });
    }

    // Espace équipe
    if (a !== 'admin') fail(404, 'not_found');
    if (is('POST', 'admin', 'setup')) return this.setup(req);
    if (is('POST', 'admin', 'login')) return this.loginAdmin(req);
    if (is('POST', 'admin', 'logout')) return this.logout(req, 'admin');
    if (is('PUT', 'admin', 'faq')) return this.putFaq(req);
    await this.needAdmin(req);
    if (is('GET', 'admin', 'me')) return json({ ok: true });
    if (is('POST', 'admin', 'password')) return this.password(req);
    if (is('GET', 'admin', 'state')) return json(this.state());
    if (is('GET', 'admin', 'ab')) return json(this.abStats(url));
    if (is('GET', 'admin', 'export')) return json({ exported: iso(), ...this.state(true) }, 200, { 'content-disposition': 'attachment; filename="hooked-academy-export.json"' });
    if (is('PUT', 'admin', 'settings')) return this.putSettings(req);
    // Inscriptions
    if (M === 'PATCH' && b === 'apps' && c && !d) return this.patchApp(req, c);
    if (M === 'POST' && b === 'apps' && c && d === 'validate') return this.validate(req, c);
    if (M === 'POST' && b === 'apps' && c && d === 'demo' && seg.length === 5) return this.openDemo(c);
    if (M === 'POST' && b === 'apps' && c && d === 'meta' && seg.length === 5) return this.metaRetry(req, c);
    if (M === 'GET' && b === 'apps' && c && d === 'meta' && seg.length === 5) return json({ meta: this.metaLog(c), configured: !!this.meta });
    if (M === 'DELETE' && b === 'apps' && c && !d) return this.deleteApp(c);
    // Étudiants
    if (is('POST', 'admin', 'students')) return this.addStudent(req);
    if (M === 'PATCH' && b === 'students' && c && !d) return this.patchStudent(req, c);
    if (M === 'POST' && b === 'students' && c && d === 'code') return this.newCode(c);
    if (M === 'DELETE' && b === 'students' && c && !d) return this.deleteStudent(c);
    // Contenus modifiés (leçons, modules), une langue à la fois
    if ((M === 'PUT' || M === 'DELETE') && b === 'edit' && (c === 'lesson' || c === 'module') && d && seg[5] && seg.length === 6) return this.edit(req, c, d, seg[5]);
    // Fichiers, ressources, voix off
    if (is('POST', 'admin', 'files')) return this.upload(req, url);
    if (M === 'DELETE' && b === 'files' && c && !d) return this.deleteFile(c);
    if ((M === 'PUT' || M === 'DELETE') && b === 'res' && c && !d) return this.putRes(req, c);
    if ((M === 'PUT' || M === 'DELETE') && b === 'voix' && c && !d) return this.putVoix(req, c);
    fail(404, 'not_found');
  }

  /* --------------------------- inscriptions ------------------------ */

  async apply(req) {
    const ipk = this.ipKey(req);
    // Une adresse = parfois des centaines de clients d'un même opérateur mobile : 60 par heure ; 5 par jour et par numéro
    if (!this.take(`apply:${ipk}`, 60, 3600e3)) fail(429, 'rate');
    // Plafond général par heure (et pas par jour : un robot ne ferme pas les inscriptions pour la journée) ;
    // seules les inscriptions valables comptent
    if (this.peek('apply:h') >= 1000) fail(429, 'rate');
    const v = await readJSON(req, 16 * 1024);
    // Champ piège invisible : un robot le remplit, on fait semblant d'accepter
    if (S(v.website, 200)) return json({ ok: true, id: rid('ins-', 12) });
    const name = S(v.name, 80);
    if (name.length < 2) fail(400, 'fields');
    // Numéro faux (trop court, 0550 00 00 00, 0612345678…) : refusé, la page le dit à la personne
    const phone = mobileDZ(S(v.phone, 30));
    if (!phone) fail(400, 'phone');
    // Wilaya obligatoire : numéro de 01 à 58 (sites/hooked-academy/data/wilayas.js)
    const ws = typeof v.wilaya === 'string' || typeof v.wilaya === 'number' ? String(v.wilaya).trim() : '';
    const wn = /^\d{1,2}$/.test(ws) ? Number(ws) : 0;
    if (wn < 1 || wn > 58) fail(400, 'wilaya');
    if (!this.take(`applytel:${phone}`, 5, 864e5)) fail(429, 'rate');
    // Questionnaire : les trois réponses ensemble (et l'objectif d'une ancienne page), ou aucune (page restée en cache)
    const q = Object.keys(QUIZ).every((k) => QUIZ[k].includes(v[k]))
      ? { ...Object.fromEntries(Object.keys(QUIZ).map((k) => [k, v[k]])), ...(QUIZ_OBJECTIF.includes(v.q_objectif) ? { q_objectif: v.q_objectif } : {}) }
      : null;
    const ok = q ? qualifies(q) : true;
    const status = ok ? 'nouvelle' : 'non_qualifiee';
    const app = {
      id: rid('ins-', 12),
      createdAt: iso(),
      name,
      phone,
      email: normEmail(v.email),
      wilaya: String(wn).padStart(2, '0'),
      city: S(v.city, 60),
      // Le profil est la réponse à la question 1 ; sans questionnaire (ancienne page en cache), le champ profil s'il existe
      profil: q ? q.q_activite : PROFILS.includes(v.profil) ? v.profil : '',
      formation: PACKS.includes(v.formation) ? v.formation : 'both',
      lang: LANGS.includes(v.lang) ? v.lang : 'fr',
      ...(q ? { ...q, qualifiee: ok } : {}),
      niveau: S(v.niveau, 200),
      objectif: S(v.objectif, 500),
      source: S(v.source, 40) || 'Landing',
      // Campagne publicitaire (liens UTM des publicités) : vides sans UTM, comme pour les anciennes inscriptions
      utm_source: S(v.utm_source, 150),
      utm_campaign: S(v.utm_campaign, 150),
      utm_content: S(v.utm_content, 150),
      // Variante du test A/B 50/50 (A = /ia/, B = landing) : seulement si elle correspond à la page d'envoi
      ab: (v.ab === 'A' && S(v.source, 40) === 'Landing IA') || (v.ab === 'B' && (S(v.source, 40) || 'Landing') === 'Landing') ? v.ab : '',
      status,
      notes: [],
      history: [{ at: iso(), status, by: 'Formulaire' }],
    };
    // Pour l'API Conversions de Meta : le même event_id que le Lead du navigateur (dédoublonnage), les cookies du pixel,
    // l'adresse et le navigateur du visiteur, la page d'envoi (même site seulement)
    const url = new URL(req.url);
    let page = '';
    try {
      const u = new URL(S(v.source_url, 1000));
      if ((u.protocol === 'https:' || u.protocol === 'http:') && u.host === url.host) page = `${u.origin}${u.pathname}${u.search}`;
    } catch {}
    let fbc = fbId(v.fbc);
    // Pas de cookie _fbc mais un fbclid dans l'adresse de la page : fbc au format de Meta (fb.1.<ms>.<fbclid>)
    if (!fbc && page) {
      const clid = new URL(page).searchParams.get('fbclid') || '';
      if (/^[A-Za-z0-9_.-]{1,500}$/.test(clid)) fbc = `fb.1.${Date.now()}.${clid}`;
    }
    const tech = { event_id: crypto.randomUUID(), fbp: fbId(v.fbp), fbc, ip: ipOk(this.ipOf(req)), user_agent: S(req.headers.get('user-agent') || '', 512), event_source_url: page || `${url.origin}${this.P}/` };
    const nul = (x) => x || null;
    this.sql.exec(
      'INSERT INTO apps (id, at, v, q_activite, q_objectif, q_delai, q_budget, qualifiee, utm_source, utm_campaign, utm_content, event_id, fbp, fbc, ip, user_agent, event_source_url) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
      app.id,
      Date.now(),
      JSON.stringify(app),
      nul(q?.q_activite),
      nul(q?.q_objectif),
      nul(q?.q_delai),
      nul(q?.q_budget),
      q ? (ok ? 1 : 0) : null,
      nul(app.utm_source),
      nul(app.utm_campaign),
      nul(app.utm_content),
      tech.event_id,
      nul(tech.fbp),
      nul(tech.fbc),
      nul(tech.ip),
      nul(tech.user_agent),
      tech.event_source_url,
    );
    this.take('apply:h', 1000, 3600e3);
    // Lead serveur : inscriptions qualifiées seulement, envoyé après la réponse (un échec de Meta ne bloque rien)
    if (q && ok) this.metaSend('Lead', app.id).catch(() => {});
    return json({ ok: true, id: app.id, qualifiee: q ? ok : null, event_id: tech.event_id });
  }
  /**
   * Test A/B des landings : un visiteur par page (« a » = landing, « ia » = /ia/, « A » / « B » = les deux moitiés
   * de la répartition 50/50), reconnu par un identifiant anonyme gardé dans son navigateur ; sans identifiant,
   * un réseau par jour, comme avant. Les visites d'avant le changement de méthode restent dans kv « ab »
   * (un réseau par jour et par page) et ne bougent plus ; « abSwitch » = l'heure de la première visite comptée ainsi.
   */
  async visit(req) {
    const v = await readJSON(req, 1024);
    const page = AB_PAGES.includes(v.page) ? v.page : null;
    if (!page) fail(400, 'page');
    const ipk = this.ipKey(req);
    if (!this.take(`visit:${ipk}`, 300, 3600e3) || !this.take('visit:all', 50000, 864e5)) return json({ ok: true });
    const k = AB_VARIANTS[v.ab] === page ? v.ab : page;
    const vid = typeof v.vid === 'string' && /^[A-Za-z0-9_-]{16,64}$/.test(v.vid) ? `v:${v.vid}` : `n:${ipk}:${iso().slice(0, 10)}`;
    const now = Date.now();
    this.sql.exec('INSERT INTO visitors (vid, k, first, last) VALUES (?, ?, ?, ?) ON CONFLICT (vid, k) DO UPDATE SET last = excluded.last', vid, k, now, now);
    if (!this.kv('abSwitch')) this.setKv('abSwitch', now);
    return json({ ok: true });
  }
  /**
   * Ancien compte démo en libre-service (app/?demo=1) : fermé. Plus aucun compte n'est créé ici ; l'espace étudiant
   * renvoie vers la landing. Les démos s'ouvrent depuis la fiche d'une inscription (openDemo) ; celles déjà ouvertes
   * continuent jusqu'à leur fin (elles se jouent dans le navigateur, assets/js/store.js).
   */
  demoClosed() {
    fail(410, 'closed');
  }
  /**
   * L'équipe ouvre un compte démo de 24 h depuis la fiche d'une inscription : un lien app/?essai=<clé> à envoyer
   * sur WhatsApp. Une démo en cours garde sa fin (pas de prolongation) ; une démo terminée peut être rouverte.
   */
  openDemo(id) {
    const a = this.app(id);
    if (!a) fail(404, 'not_found');
    if (a.status === 'validee') fail(409, 'validated');
    const now = Date.now();
    if (a.demo && Date.parse(a.demo.until) > now) {
      if (!a.demo.key) a.demo.key = rid('', 20);
    } else {
      a.demo = { until: new Date(now + DEMO_MS).toISOString(), from: 'admin', phone: dzMobile(a.phone), key: rid('', 20) };
      this.log('compte démo', `${a.id} ${a.formation}`);
    }
    if (['nouvelle', 'contactee', 'non_qualifiee'].includes(a.status)) {
      a.history.push({ at: iso(), status: 'demo', by: 'Équipe' });
      a.status = 'demo';
    }
    this.saveApp(a);
    return json({ app: a });
  }
  /**
   * Lien envoyé par l'équipe (app/?essai=<clé>) : la démo de cette inscription, sans rien créer. Démo en cours : une
   * session démo (cookie) jusqu'à sa fin, pour recevoir les leçons de démo (/api/cours). Un essai déjà ouvert sur cet
   * appareil (avant les sessions démo) se rouvre avec l'identifiant de son inscription, tant qu'il n'est pas terminé.
   */
  async demoOpen(req) {
    if (!this.take(`demoopen:${this.ipKey(req)}`, 100, 3600e3)) fail(429, 'rate');
    const v = await readJSON(req, 1024);
    const key = typeof v.key === 'string' && /^[a-z2-7]{20}$/.test(v.key) ? v.key : '';
    const id = !key && typeof v.id === 'string' && /^ins-[a-z2-7]{12}$/.test(v.id) ? v.id : '';
    const r = key ? this.sql.exec("SELECT v FROM apps WHERE json_extract(v, '$.demo.key') = ? LIMIT 1", key).toArray()[0] : id ? this.sql.exec('SELECT v FROM apps WHERE id = ?', id).toArray()[0] : null;
    const a = r && JSON.parse(r.v);
    if (!a?.demo || (id && !(Date.parse(a.demo.until) > Date.now()))) fail(404, 'not_found');
    const left = Date.parse(a.demo.until) - Date.now();
    const cookie = left > 0 ? await this.openSession('demo', a.id, Math.min(left, DEMO_MS)) : this.cookie('demo', '', 0);
    return json({ ok: true, id: a.id, until: a.demo.until, name: a.name, formation: a.formation }, 200, { 'set-cookie': cookie });
  }
  /** Compte démo générique (DEMO_LOGIN) : une session démo de 24 h. */
  async demoLogin(req) {
    if (!this.take(`demologin:${this.ipKey(req)}`, 100, 3600e3)) fail(429, 'rate');
    const v = await readJSON(req, 1024);
    if (normEmail(v.email) !== DEMO_LOGIN.email || S(v.code, 40).toUpperCase() !== DEMO_LOGIN.code) fail(401, 'bad');
    return json({ ok: true }, 200, { 'set-cookie': await this.openSession('demo', 'st-demo', DEMO_MS) });
  }
  /** Déconnexion de l'espace étudiant : la session élève et la session démo de cet appareil. */
  async logoutMember(req) {
    for (const role of ['student', 'demo']) {
      const s = await this.session(req, role);
      if (s) this.sql.exec('DELETE FROM sessions WHERE h = ?', s.h);
    }
    return json({ ok: true }, 200, { 'set-cookie': [this.cookie('student', '', 0), this.cookie('demo', '', 0)] });
  }
  /** Clic sur « Confirmer sur WhatsApp » après l'inscription : la première date est gardée (7 jours au plus après l'envoi). */
  async waClick(req, id) {
    if (!this.take(`wa:${this.ipKey(req)}`, 120, 3600e3)) return json({ ok: true });
    const a = this.app(id);
    if (a && !a.whatsapp_clic_at && Date.now() - new Date(a.createdAt).getTime() < 7 * 864e5) {
      a.whatsapp_clic_at = iso();
      this.saveApp(a);
    }
    return json({ ok: true });
  }
  /** Visiteurs comptés par identifiant depuis `since` (ms), par page et variante ; les jours d'avant restent dans state().ab. */
  abStats(url) {
    const since = Number(url.searchParams.get('since')) || 0;
    const rows = this.sql.exec('SELECT k, COUNT(*) AS n FROM visitors WHERE last >= ? GROUP BY k', since).toArray();
    return { since, switch: this.kv('abSwitch', 0), visitors: Object.fromEntries(rows.map((r) => [r.k, Number(r.n)])) };
  }
  /** Fiche d'inscription, avec le journal des envois à Meta (a.meta, colonne meta_log : jamais réécrit par saveApp). */
  app(id) {
    const r = this.sql.exec('SELECT v, meta_log FROM apps WHERE id = ?', String(id)).toArray()[0];
    return r ? withMeta(r) : null;
  }
  saveApp(a) {
    const { meta, ...v } = a;
    this.sql.exec('UPDATE apps SET v = ? WHERE id = ?', JSON.stringify(v), a.id);
  }
  async patchApp(req, id) {
    const a = this.app(id);
    if (!a) fail(404, 'not_found');
    const v = await readJSON(req);
    // Le pack réellement payé peut différer de celui choisi dans le formulaire : l'équipe le corrige avant de valider
    if (v.formation !== undefined) {
      if (!PACKS.includes(v.formation)) fail(400, 'formation');
      if (a.status === 'validee') fail(409, 'validated');
      if (v.formation !== a.formation) {
        if (!a.asked) a.asked = a.formation;
        a.formation = v.formation;
      }
    }
    // Refus : un motif obligatoire (et une note libre), modifiable ensuite depuis la fiche
    const refus = () => {
      if (!this.motifOk(v.motif)) fail(400, 'motif');
      const note = S(v.motifNote, 300);
      if (this.motifNote(v.motif) && !note) fail(400, 'motif_note');
      a.refus = { motif: v.motif, note, at: iso() };
    };
    // Âge (pendant l'appel) : une tranche de la liste, ou vide pour l'effacer
    if (v.age !== undefined) {
      if (v.age === '' || v.age === null) delete a.age;
      else if (this.ageOk(v.age)) a.age = String(v.age);
      else fail(400, 'age');
    }
    if (v.status !== undefined) {
      if (!STATUS.includes(v.status) || v.status === 'validee') fail(400, 'status');
      if (v.status === 'refusee' && (a.status !== 'refusee' || v.motif !== undefined)) refus();
      if (v.status !== a.status) {
        a.history.push({ at: iso(), status: v.status, by: S(v.by, 40) || 'Équipe' });
        // Date du (dernier) passage en « Paiement en attente », affichée dans la fiche et exportée
        if (v.status === 'paiement') a.paiement_at = iso();
      }
      a.status = v.status;
      if (a.status !== 'refusee') delete a.refus;
    } else if (v.motif !== undefined) {
      if (a.status !== 'refusee') fail(409, 'status');
      refus();
    }
    const note = S(v.note, 1000);
    if (note) a.notes.push({ at: iso(), by: 'Équipe', text: note });
    this.saveApp(a);
    this.log('inscription', `${a.id} ${a.status}${note ? ' + note' : ''}${v.age !== undefined ? ' + âge' : ''}`);
    return json({ app: a });
  }
  /**
   * Valide une inscription. Si un étudiant existe déjà avec le même e-mail ou téléphone, rien n'est fusionné
   * en silence (l'e-mail d'une inscription n'est pas vérifié : n'importe qui peut saisir celui d'un autre) :
   * le serveur renvoie 409 avec l'étudiant trouvé, et l'équipe choisit. « renew » = prolonger CE compte :
   * formations ajoutées, un an de plus, son code ne change pas et rien n'est envoyé au nouveau numéro.
   */
  async validate(req, id) {
    const a = this.app(id);
    if (!a) fail(404, 'not_found');
    const v = (req.headers.get('content-type') || '').startsWith('application/json') ? await readJSON(req, 4096) : {};
    const email = normEmail(a.email);
    const phone = normPhone(a.phone);
    let row = this.sql.exec('SELECT id FROM students WHERE id = ?', a.studentId || '').toArray()[0];
    if (!row && email) row = this.sql.exec('SELECT id FROM students WHERE email = ?', email).toArray()[0];
    if (!row && phone) row = this.sql.exec('SELECT id FROM students WHERE phone = ?', phone).toArray()[0];
    const tracks = packTracks(a.formation);
    const settings = this.kv('settings', {});
    const done = (st, code) => {
      if (a.status !== 'validee') {
        a.history.push({ at: iso(), status: 'validee', by: 'Équipe' });
        a.validee_at = iso();
      }
      a.status = 'validee';
      a.studentId = st.id;
      this.saveApp(a);
      // Paiement reçu : un Purchase à l'API Conversions de Meta, un seul par fiche (envoi en arrière-plan)
      this.metaSend('Purchase', a.id).catch(() => {});
      return json({ app: this.app(a.id) || a, student: st, code, renewed: !code });
    };
    if (row) {
      const st = this.student(row.id);
      if (v.renew !== st.id) fail(409, 'exists', { student: { id: st.id, name: st.name, email: st.email, phone: st.phone, access: st.access, until: untilOf(st), expiresAt: st.expiresAt, active: st.active } });
      st.active = true;
      // Un an de plus pour les formations payées (à partir de leur fin si elles sont encore ouvertes) ; les autres ne bougent pas
      const u = untilOf(st);
      for (const x of tracks) u[x] = yearFrom(u[x]);
      setUntil(st, u);
      this.saveStudent(st);
      this.log('réinscription', `${a.id} → ${st.id}`);
      return done(st, null);
    }
    const st = {
      id: rid('st-', 12),
      appId: a.id,
      name: a.name,
      firstName: a.name.split(/\s+/)[0] || 'Créateur',
      email,
      phone,
      createdAt: iso(),
      active: true,
      cohort: S(settings.cohort, 80) || DEFAULTS.cohort,
      progress: emptyProgress(),
    };
    setUntil(st, Object.fromEntries(tracks.map((x) => [x, iso(Date.now() + YEAR)])));
    const code = accessCode();
    this.saveStudent(st, await this.mac(`code:${code}`));
    this.log('validation', `${a.id} → ${st.id}`);
    return done(st, code);
  }
  /**
   * API Conversions de Meta : envoie le Lead (inscription qualifiée) ou le Purchase (fiche validée = paiement reçu) de
   * l'inscription `id`. Chaque envoi est noté (colonne meta_log, lue dans la fiche : a.meta) et dans le journal.
   * Lead et Purchase partent une seule fois ; un envoi raté peut repartir (même event_id : Meta ne compte qu'une fois).
   * Ne lève jamais d'erreur : retourne l'entrée du journal, ou null si rien n'est envoyé.
   * Aucune donnée personnelle en clair : téléphone, pays et identifiant de la fiche sont hachés (SHA-256).
   */
  async metaSend(type, id) {
    const M = this.meta;
    const a = this.app(id);
    if (!M || !a) return null;
    const log = this.metaLog(a.id);
    const last = log.filter((x) => x.type === type).at(-1);
    // Déjà reçu par Meta, ou en cours (moins de 2 minutes) : rien de plus
    if (last && (last.st === 'ok' || (last.st === 'pending' && Date.now() - Date.parse(last.at) < 120e3))) return null;
    if (type === 'Lead' && a.qualifiee !== true) return null;
    if (type === 'Purchase' && a.status !== 'validee') return null;
    const row = this.sql.exec('SELECT event_id, fbp, fbc, ip, user_agent, event_source_url FROM apps WHERE id = ?', a.id).toArray()[0] || {};
    if (type === 'Lead' && !row.event_id) return null;
    const f = PACKS.includes(a.formation) ? a.formation : 'both';
    const value = Number(this.kv('settings', {})?.offres?.[f]) > 0 ? Number(this.kv('settings', {}).offres[f]) : Number(this.prix[f]) || 0;
    const entry = { k: rid('m', 8), type, at: iso(), st: 'pending', event_id: type === 'Purchase' ? `purchase_${a.id}` : row.event_id, ...(M.test ? { test: true } : {}) };
    // Noté avant l'envoi (dans la même tâche que l'appel) : deux validations rapprochées n'envoient pas deux Purchase
    this.setMetaLog(a.id, [...log, entry]);
    let st = 'err';
    let msg = '';
    try {
      const dz = dzMobile(a.phone);
      const ph = dz ? `213${dz.slice(1)}` : normPhone(a.phone);
      const user_data = {
        ...(ph ? { ph: [await sha(ph)] } : {}),
        country: [await sha('dz')],
        external_id: [await sha(a.id)],
        ...(row.ip ? { client_ip_address: row.ip } : {}),
        ...(row.user_agent ? { client_user_agent: row.user_agent } : {}),
        ...(row.fbp ? { fbp: row.fbp } : {}),
        ...(row.fbc ? { fbc: row.fbc } : {}),
      };
      const custom_data = { content_name: this.noms[f] || f, value, currency: 'DZD' };
      const event =
        type === 'Lead'
          ? { event_name: 'Lead', event_time: Math.floor(Date.parse(a.createdAt) / 1000), event_id: entry.event_id, action_source: 'website', event_source_url: row.event_source_url || undefined, user_data, custom_data }
          : { event_name: 'Purchase', event_time: Math.floor(Date.now() / 1000), event_id: entry.event_id, action_source: 'system_generated', user_data, custom_data };
      if (type === 'Purchase') entry.value = value;
      const res = await fetch(`https://graph.facebook.com/${M.version}/${M.pixel}/events`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        // Jeton dans le corps (jamais dans l'adresse : elle peut finir dans des journaux)
        body: JSON.stringify({ data: [event], access_token: M.token, ...(M.test ? { test_event_code: M.test } : {}) }),
        signal: AbortSignal.timeout(15e3),
      });
      const out = await res.json().catch(() => null);
      if (res.ok && Number(out?.events_received) >= 1) {
        st = 'ok';
        if (Array.isArray(out.messages) && out.messages.length) msg = out.messages.map((m) => (typeof m === 'string' ? m : JSON.stringify(m))).join(' · ');
        if (out.fbtrace_id) entry.trace = String(out.fbtrace_id).slice(0, 64);
      } else {
        const e = out?.error || {};
        msg = [e.message || (res.ok ? `Aucun événement reçu par Meta (events_received : ${out?.events_received ?? '—'})` : `HTTP ${res.status}`), e.error_user_title, e.error_user_msg].filter(Boolean).join(' — ');
        if (e.code) msg += ` (code ${e.code}${e.error_subcode ? `/${e.error_subcode}` : ''})`;
        if (e.fbtrace_id) entry.trace = String(e.fbtrace_id).slice(0, 64);
      }
    } catch (e) {
      msg = e?.name === 'TimeoutError' ? 'Meta ne répond pas (15 s)' : `Envoi impossible : ${e?.cause?.code || e?.message || e}`;
    }
    // Le jeton ne doit jamais ressortir, même dans un message d'erreur
    msg = String(msg).split(M.token).join('•••').slice(0, 500);
    const done = { ...entry, st, ...(msg ? { msg } : {}), done: iso() };
    const now = this.metaLog(a.id);
    this.setMetaLog(a.id, now.some((x) => x.k === entry.k) ? now.map((x) => (x.k === entry.k ? done : x)) : [...now, done]);
    this.log('meta', `${a.id} ${type} ${st === 'ok' ? 'reçu' : `erreur : ${msg}`}${M.test ? ' (test)' : ''}`, 'serveur');
    return done;
  }
  /** Journal des envois à Meta d'une inscription (colonne meta_log), 20 derniers. */
  metaLog(id) {
    try {
      const v = JSON.parse(this.sql.exec('SELECT meta_log FROM apps WHERE id = ?', id).toArray()[0]?.meta_log || '[]');
      return Array.isArray(v) ? v : [];
    } catch {
      return [];
    }
  }
  setMetaLog(id, list) {
    this.sql.exec('UPDATE apps SET meta_log = ? WHERE id = ?', JSON.stringify(list.slice(-META_LOG)), id);
  }
  /** Fiche : renvoyer un Lead ou un Purchase que Meta n'a pas reçu (même event_id : jamais compté deux fois). */
  async metaRetry(req, id) {
    const a = this.app(id);
    if (!a) fail(404, 'not_found');
    if (!this.meta) fail(409, 'meta_off');
    const v = await readJSON(req, 1024);
    const type = v.type === 'Lead' || v.type === 'Purchase' ? v.type : '';
    if (!type) fail(400, 'type');
    if (type === 'Purchase' && a.status !== 'validee') fail(409, 'status');
    if (type === 'Lead' && a.qualifiee !== true) fail(409, 'not_qualified');
    if (type === 'Lead' && !this.sql.exec('SELECT event_id FROM apps WHERE id = ?', a.id).toArray()[0]?.event_id) fail(409, 'no_event');
    const r = await this.metaSend(type, a.id);
    if (!r) fail(409, 'already');
    return json({ app: this.app(a.id), meta: r });
  }
  deleteApp(id) {
    if (!this.app(id)) fail(404, 'not_found');
    this.sql.exec('DELETE FROM apps WHERE id = ?', id);
    this.log('inscription supprimée', id);
    return json({ ok: true });
  }

  /* --------------------------- comptes étudiants ------------------- */

  async addStudent(req) {
    const v = await readJSON(req);
    const name = S(v.name, 80);
    const email = normEmail(v.email);
    const phone = normPhone(v.phone);
    if (name.length < 2 || (!email && !phone)) fail(400, 'fields');
    if (email && this.sql.exec('SELECT id FROM students WHERE email = ?', email).toArray().length) fail(409, 'exists');
    if (phone && this.sql.exec('SELECT id FROM students WHERE phone = ?', phone).toArray().length) fail(409, 'exists');
    const s = this.kv('settings', {});
    const tracks = packTracks(v.formation);
    const st = {
      id: rid('st-', 12),
      appId: null,
      name,
      firstName: S(v.firstName, 40) || name.split(/\s+/)[0],
      email,
      phone,
      createdAt: iso(),
      active: true,
      cohort: S(s.cohort, 80) || DEFAULTS.cohort,
      progress: emptyProgress(),
    };
    setUntil(st, Object.fromEntries(tracks.map((x) => [x, iso(Date.now() + YEAR)])));
    const code = accessCode();
    this.saveStudent(st, await this.mac(`code:${code}`));
    this.log('étudiant ajouté', st.id);
    return json({ student: st, code });
  }
  async patchStudent(req, id) {
    const st = id === TRAINER.id ? null : this.student(id);
    if (!st) fail(404, 'not_found');
    const v = await readJSON(req);
    if (typeof v.active === 'boolean') st.active = v.active;
    if (v.until && typeof v.until === 'object') {
      // Une date de fin par formation ; une formation sans date est retirée
      const u = {};
      for (const x of TRACKS) {
        if (v.until[x] == null || v.until[x] === '') continue;
        const day = ymd(v.until[x]);
        if (!day) fail(400, 'date');
        u[x] = endOfDay(day);
      }
      setUntil(st, u);
    } else if (Array.isArray(v.access) || v.expiresAt !== undefined) {
      // Ancien format : formations cochées et une date commune
      const old = untilOf(st);
      let end;
      if (v.expiresAt !== undefined) {
        const day = ymd(v.expiresAt);
        if (!day) fail(400, 'date');
        end = endOfDay(day);
      }
      const tracks = Array.isArray(v.access) ? TRACKS.filter((x) => v.access.includes(x)) : Object.keys(old);
      setUntil(st, Object.fromEntries(tracks.map((x) => [x, end ?? (x in old ? old[x] : iso(Date.now() + YEAR))])));
    }
    if (typeof v.name === 'string' && S(v.name, 80).length >= 2) st.name = S(v.name, 80);
    if (typeof v.firstName === 'string' && S(v.firstName, 40)) st.firstName = S(v.firstName, 40);
    if (typeof v.cohort === 'string') st.cohort = S(v.cohort, 80);
    if (v.email !== undefined) st.email = normEmail(v.email);
    if (v.phone !== undefined) st.phone = normPhone(v.phone);
    // Lien Telegram : l'équipe vient de cliquer sur « Envoyer » (rien ne part tout seul) ; on garde la date
    if (v.telegram === true) st.telegramAt = iso();
    this.saveStudent(st);
    // Accès coupé : les sessions ouvertes tombent tout de suite
    if (!st.active) this.sql.exec("DELETE FROM sessions WHERE role = 'student' AND sub = ?", st.id);
    this.log(v.telegram === true ? 'lien Telegram envoyé' : 'étudiant modifié', st.id);
    return json({ student: st });
  }
  async newCode(id) {
    const st = id === TRAINER.id ? null : this.student(id);
    if (!st) fail(404, 'not_found');
    const code = accessCode();
    this.pwColumn();
    this.sql.exec('UPDATE students SET code = ?, pw = NULL WHERE id = ?', await this.mac(`code:${code}`), id);
    // Quelqu'un qui aurait volé l'ancien code est déconnecté tout de suite
    this.sql.exec("DELETE FROM sessions WHERE role = 'student' AND sub = ?", id);
    this.log('nouveau code', id);
    return json({ student: st, code });
  }
  deleteStudent(id) {
    if (id === TRAINER.id || !this.student(id)) fail(404, 'not_found');
    this.sql.exec('DELETE FROM students WHERE id = ?', id);
    this.sql.exec("DELETE FROM sessions WHERE role = 'student' AND sub = ?", id);
    this.log('étudiant supprimé', id);
    return json({ ok: true });
  }

  /* --------------------------- connexions -------------------------- */

  /** Sel du compte de l'équipe. Pour un identifiant inconnu : un faux sel stable (on ne révèle pas qui existe). */
  async salt(req) {
    if (!this.take(`salt:${this.ipKey(req)}`, 200, 900e3)) fail(429, 'rate');
    const v = await readJSON(req, 4096);
    const ad = this.kv('admin') || {};
    if (!this.setupOk && !this.studentsByIdent(S(v.ident, 120)).some((r) => r.pw)) return json({ setup: true });
    const id = S(v.ident, 120).toLowerCase();
    if (same(await this.mac(`ident:${id}`), ad.ident)) return json({ salt: ad.salt, iter: ITER });
    const pw = this.studentsByIdent(id).find((r) => r.pw)?.pw;
    return json({ salt: pw ? pw.split(':')[0] : (await this.mac(`salt:${id}`)).slice(0, 32), iter: ITER });
  }
  /** Vérifie identifiant + preuve (mot de passe dérivé) de l'équipe. */
  async checkAdmin(ident, proof) {
    const ad = this.kv('admin');
    if (!this.setupOk || typeof proof !== 'string' || !/^[0-9a-f]{64}$/.test(proof)) return false;
    const okId = same(await this.mac(`ident:${S(ident, 120).toLowerCase()}`), ad.ident);
    const okPw = same(await this.mac(`pw:${proof}`), ad.ver);
    return okId && okPw;
  }
  async loginAdmin(req) {
    const ipk = this.ipKey(req);
    const ipFails = this.peek(`af:${ipk}`);
    // Compté avant toute vérification, rendu si la connexion réussit
    if (!this.take(`af:${ipk}`, 10, 900e3)) fail(429, 'rate');
    // Frein global (attaque répartie sur beaucoup d'adresses) : jamais pour un appareil de l'équipe,
    // ni pour une adresse qui n'a encore rien raté
    if (ipFails > 0 && this.peek('af:all') >= 100 && !(await this.knownDevice(req))) fail(429, 'rate');
    const v = await readJSON(req, 4096);
    if (!(await this.checkAdmin(v.ident, v.proof))) {
      this.take('af:all', 1e9, 3600e3);
      this.log('connexion refusée', `réseau ${ipk}`, 'inconnu');
      fail(401, 'bad');
    }
    this.give(`af:${ipk}`);
    this.log('connexion', `réseau ${ipk}`);
    this.sql.exec('DELETE FROM audit WHERE rowid NOT IN (SELECT rowid FROM audit ORDER BY at DESC LIMIT 2000)');
    return json({ ok: true }, 200, { 'set-cookie': [await this.openSession('admin', 'admin'), await this.addDevice()] });
  }
  /** Le code d'installation (création du compte de l'équipe, FAQ initiale) ; compté avant la vérification. */
  async setupCode(req, code) {
    const ipk = this.ipKey(req);
    const ipFails = this.peek(`setup:${ipk}`);
    if (!this.take(`setup:${ipk}`, 8, 3600e3)) fail(429, 'rate');
    if (ipFails > 0 && this.peek('setup:all') >= 200) fail(429, 'rate');
    const ok = same(await sha(String(code || '').toUpperCase().replace(/[^A-Z0-9]/g, '')), this.setupHash);
    if (!ok) {
      this.take('setup:all', 1e9, 3600e3);
      this.log('code d’installation refusé', `réseau ${ipk}`, 'inconnu');
    }
    return ok;
  }
  async setup(req) {
    if (this.setupOk) fail(409, 'done');
    const v = await readJSON(req, 4096);
    if (!(await this.setupCode(req, v.code))) fail(401, 'bad_code');
    if (this.setupOk) fail(409, 'done');
    const ident = S(v.ident, 120).toLowerCase();
    if (ident.length < 3 || !/^[0-9a-f]{32}$/.test(v.salt || '') || !/^[0-9a-f]{64}$/.test(v.proof || '')) fail(400, 'fields');
    this.setKv('admin', { ident: await this.mac(`ident:${ident}`), salt: v.salt, ver: await this.mac(`pw:${v.proof}`), setup: this.setupHash, at: iso() });
    this.closeTeam();
    this.log('compte équipe créé', `réseau ${this.ipKey(req)}`);
    return json({ ok: true }, 200, { 'set-cookie': [await this.openSession('admin', 'admin'), await this.addDevice()] });
  }
  async password(req) {
    const ipk = this.ipKey(req);
    if (!this.take(`af:${ipk}`, 10, 900e3)) fail(429, 'rate');
    const v = await readJSON(req, 4096);
    const ad = this.kv('admin');
    if (!(await this.checkAdmin(v.ident, v.proof))) fail(401, 'bad');
    this.give(`af:${ipk}`);
    const ident = S(v.newIdent || v.ident, 120).toLowerCase();
    if (ident.length < 3 || !/^[0-9a-f]{32}$/.test(v.salt || '') || !/^[0-9a-f]{64}$/.test(v.newProof || '')) fail(400, 'fields');
    this.setKv('admin', { ...ad, ident: await this.mac(`ident:${ident}`), salt: v.salt, ver: await this.mac(`pw:${v.newProof}`), at: iso() });
    // Toutes les autres portes se ferment : sessions de l'équipe, du formateur dans l'espace étudiant, appareils
    const cur = await this.session(req, 'admin');
    this.closeTeam(cur?.h || '');
    this.log('mot de passe changé');
    return json({ ok: true }, 200, { 'set-cookie': await this.addDevice() });
  }
  async loginStudent(req) {
    const ipk = this.ipKey(req);
    const propre = !this.peek(`lf:${ipk}`); // cette adresse n'a encore rien raté
    if (!this.take(`lf:${ipk}`, 30, 900e3)) fail(429, 'rate');
    const v = await readJSON(req, 4096);
    const ident = S(v.ident, 120);
    const email = normEmail(ident);
    const phone = email ? '' : normPhone(ident);
    // Même identifiant sous toutes ses écritures (+213…, 00213…, 0…, espaces) : une seule limite
    const idk = `lfid:${fnv(email || phone || ident.toLowerCase().replace(/\s+/g, ''))}`;
    // Au-delà : quelqu'un essaie des codes sur ce compte. L'élève, lui, entre toujours depuis un appareil où il s'est
    // déjà connecté, ou depuis une adresse sans échec (100 essais par heure au plus, tous appareils confondus).
    if (!this.take(idk, 15, 3600e3) && !(propre && this.peek(idk) <= 100) && !(await this.eleveConnu(req, ident))) fail(429, 'rate');
    let st = null;
    if (v.proof) {
      // Le formateur entre dans l'espace étudiant avec le compte de l'équipe ; un étudiant, avec son mot de passe
      if (await this.checkAdmin(ident, v.proof)) st = this.student(TRAINER.id);
      else {
        const row = await this.pwMatch(this.studentsByIdent(ident), v.proof);
        if (!row) fail(401, 'bad');
        st = this.student(row.id);
      }
    } else {
      const code = normCode(v.code);
      if (!code || (!email && !phone)) fail(401, 'bad');
      const h = await this.mac(`code:${code}`);
      const row = this.studentsByIdent(ident).find((r) => !r.pw && same(r.code || '', h));
      if (!row) fail(401, 'bad');
      st = this.student(row.id);
    }
    if (!st.active) fail(403, 'suspended');
    // Réussi : cet essai est rendu (les échecs précédents, eux, restent comptés)
    this.give(`lf:${ipk}`);
    this.give(idk);
    const cookies = [await this.openSession('student', st.id)];
    if (st.id !== TRAINER.id) cookies.push(this.cookie('eleve', await this.mac(`eleve:${st.id}`), DEVICE_TTL));
    return json(this.member(st), 200, { 'set-cookie': cookies });
  }
  /** Appareil où cet élève s'est déjà connecté : il n'est pas bloqué par les essais d'un inconnu (15 essais par heure à lui). */
  async eleveConnu(req, ident) {
    const tok = cookieOf(req)[COOKIE.eleve];
    if (!tok || !/^[0-9a-f]{64}$/.test(tok)) return false;
    for (const r of this.studentsByIdent(ident)) if (same(tok, await this.mac(`eleve:${r.id}`))) return this.take(`lfel:${r.id}`, 15, 3600e3);
    return false;
  }
  /** Ligne dont le mot de passe correspond à la preuve (dérivation PBKDF2 faite dans le navigateur). */
  async pwMatch(rows, proof) {
    if (typeof proof !== 'string' || !/^[0-9a-f]{64}$/.test(proof)) return null;
    const ver = await this.mac(`spw:${proof}`);
    return rows.find((r) => r.pw && same(r.pw.split(':')[1] || '', ver)) || null;
  }
  /**
   * L'étudiant choisit ou change son mot de passe. Il prouve qu'il est bien lui : son code d'accès (premier
   * mot de passe) ou son mot de passe actuel. Le code d'accès ne sert plus ensuite ; ses autres sessions se ferment.
   */
  async studentPassword(req) {
    const s = await this.session(req, 'student');
    const st = s && this.student(s.sub);
    if (!st || st.id === TRAINER.id) fail(401, 'auth');
    if (!st.active) fail(403, 'suspended');
    if (!this.take(`spw:${st.id}`, 8, 900e3)) fail(429, 'rate');
    const v = await readJSON(req, 4096);
    if (!/^[0-9a-f]{32}$/.test(v.salt || '') || !/^[0-9a-f]{64}$/.test(v.newProof || '')) fail(400, 'fields');
    this.pwColumn();
    const row = this.sql.exec('SELECT id, code, pw FROM students WHERE id = ?', st.id).toArray()[0];
    const ok = row.pw ? !!(await this.pwMatch([row], v.proof)) : !!normCode(v.code) && same(row.code || '', await this.mac(`code:${normCode(v.code)}`));
    if (!ok) fail(401, 'bad');
    this.give(`spw:${st.id}`);
    this.sql.exec('UPDATE students SET pw = ? WHERE id = ?', `${v.salt}:${await this.mac(`spw:${v.newProof}`)}`, st.id);
    this.sql.exec("DELETE FROM sessions WHERE role = 'student' AND sub = ? AND h != ?", st.id, s.h);
    this.log('mot de passe étudiant', st.id);
    return json({ ok: true });
  }
  async logout(req, role) {
    const s = await this.session(req, role);
    if (s) this.sql.exec('DELETE FROM sessions WHERE h = ?', s.h);
    return json({ ok: true }, 200, { 'set-cookie': this.cookie(role, '', 0) });
  }

  /* --------------------------- espace équipe ----------------------- */

  state(full = false) {
    const apps = this.sql.exec('SELECT v, meta_log FROM apps ORDER BY at DESC LIMIT 5000').toArray().map(withMeta);
    this.pwColumn();
    const students = this.sql.exec('SELECT v, pw IS NOT NULL AS pw FROM students ORDER BY at DESC LIMIT 5000').toArray().map((r) => ({ ...JSON.parse(r.v), hasPassword: !!r.pw }));
    students.unshift(this.student(TRAINER.id));
    const res = {};
    for (const r of this.docs('res')) res[r.id] = JSON.parse(r.v);
    const files = this.sql.exec('SELECT id, name, type, size, scope, at, lesson FROM files ORDER BY at DESC').toArray();
    const audit = this.sql.exec(`SELECT at, who, act, info FROM audit ORDER BY at DESC LIMIT ${full ? 2000 : 60}`).toArray();
    return { ...this.publicData(), ...this.teamContent(), settings: { ...DEFAULTS, ...this.kv('settings', {}) }, faqAll: this.kv('faq'), applications: apps, students, res, files, audit, ab: this.kv('ab', { days: {} }), meta: { configured: !!this.meta, test: !!this.meta?.test } };
  }
  async putSettings(req) {
    const v = await readJSON(req);
    const o = { ...this.kv('settings', {}) };
    // Lien d'invitation du groupe Telegram : jamais public (publicData), donné aux seuls étudiants avec un accès en cours
    if (v.telegram !== undefined) {
      const x = S(String(v.telegram ?? ''), 200).replace(/^(?:https?:\/\/)?(?=(?:t|telegram)\.me\/)/i, 'https://');
      if (x && !TELEGRAM.test(x)) fail(400, 'telegram');
      o.telegram = x;
    }
    if (v.whatsapp !== undefined) o.whatsapp = S(String(v.whatsapp), 24).replace(/\D/g, '');
    if (v.cohort !== undefined) o.cohort = S(String(v.cohort), 80);
    if (v.offres && typeof v.offres === 'object') {
      const of = {};
      for (const k of PACKS) {
        const n = Math.round(Number(v.offres[k]));
        if (Number.isFinite(n) && n > 0 && n <= 1e7) of[k] = n;
      }
      o.offres = of;
    }
    this.setKv('settings', o);
    this.bump();
    this.log('réglages');
    return json({ settings: { ...DEFAULTS, ...o } });
  }
  /** FAQ du site : premier démarrage, puis mises à jour (server/faq-site.mjs). */
  seedFaq(list) {
    this.setKv('faq', this.cleanFaq(list));
    this.bump();
  }
  /** Liste contrôlée : champs connus, longueurs, pas deux fois le même identifiant. */
  cleanFaq(list) {
    const seen = new Set();
    return list.map(faqItem).filter((x) => x && !seen.has(x.id) && seen.add(x.id));
  }
  async putFaq(req) {
    // L'équipe, ou (avant la création du compte) le code d'installation : sert à déposer la FAQ pro initiale
    const s = await this.session(req, 'admin');
    if (!s || !this.setupOk) {
      if (this.setupOk || !(await this.setupCode(req, req.headers.get('x-ha-setup')))) fail(401, 'auth');
    }
    const v = await readJSON(req, 2048 * 1024);
    if (!Array.isArray(v.items) || v.items.length > 600) fail(400, 'items');
    const items = this.cleanFaq(v.items);
    this.setKv('faq', items);
    this.bump();
    this.log('FAQ', `${items.length} questions`);
    return json({ items });
  }
  async edit(req, kind, id, lang) {
    if (!(kind === 'lesson' ? isLesson(id) : isModule(id)) || !LANGS.includes(lang)) fail(400, 'id');
    if (req.method === 'DELETE') {
      this.setDoc(kind, id, lang, null);
      this.bump();
      this.log('contenu rétabli', `${id} ${lang}`);
      return json({ ok: true });
    }
    const v = await readJSON(req, 200 * 1024);
    const patch = kind === 'lesson' ? lessonPatch(v.patch || {}) : modulePatch(v.patch || {});
    this.setDoc(kind, id, lang, Object.keys(patch).length ? patch : null);
    this.bump();
    this.log('contenu modifié', `${id} ${lang}`);
    return json({ patch });
  }

  /* --------------------------- fichiers, ressources, voix ---------- */

  async upload(req, url) {
    const name = S(url.searchParams.get('name') || '', 120).replace(/[\\/:*?"<>|]/g, '_');
    const ext = (name.match(/\.([a-z0-9]{1,5})$/i)?.[1] || '').toLowerCase();
    if (!name || !TYPES[ext]) fail(415, 'type');
    const scope = url.searchParams.get('scope') === 'public' ? 'public' : 'members';
    const lesson = isLesson(url.searchParams.get('lesson')) ? url.searchParams.get('lesson') : null;
    const buf = await readBody(req, MAX_FILE);
    if (!buf.byteLength) fail(400, 'empty');
    const [type, sig] = TYPES[ext];
    // Signature absente ou fausse : le fichier sera seulement téléchargeable, jamais affiché
    const okSig = !sig || sig(buf);
    if (!okSig && INLINE.test(type)) fail(415, 'signature');
    const id = rid('f');
    const n = Math.ceil(buf.byteLength / CHUNK);
    this.store.transactionSync(() => {
      for (let i = 0; i < n; i++) this.sql.exec('INSERT INTO chunks (id, i, b) VALUES (?, ?, ?)', id, i, buf.slice(i * CHUNK, (i + 1) * CHUNK).buffer);
      this.sql.exec('INSERT INTO files (id, name, type, size, scope, n, at, lesson) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', id, name, type, buf.byteLength, scope, n, Date.now(), lesson);
    });
    this.log('fichier déposé', `${name} (${Math.round(buf.byteLength / 1024)} ko)`);
    const f = this.fileRow(id);
    return json({ file: { ...f, url: this.fileUrl(f) } });
  }
  deleteFile(id) {
    const f = this.fileRow(id);
    if (!f) fail(404, 'not_found');
    this.store.transactionSync(() => {
      this.sql.exec('DELETE FROM chunks WHERE id = ?', id);
      this.sql.exec('DELETE FROM files WHERE id = ?', id);
    });
    this.log('fichier supprimé', f.name);
    return json({ ok: true });
  }
  async putRes(req, lesson) {
    if (!isLesson(lesson)) fail(400, 'id');
    if (req.method === 'DELETE') {
      this.setDoc('res', lesson, '', null);
      return json({ items: [] });
    }
    const v = await readJSON(req, 300 * 1024);
    if (!Array.isArray(v.items) || v.items.length > 60) fail(400, 'items');
    const items = [];
    for (const x of v.items) {
      if (!x || typeof x !== 'object') continue;
      const kind = KINDS.includes(x.kind) ? x.kind : 'file';
      const it = { id: S(x.id, 30).replace(/[^\w-]/g, '') || rid('r', 10), kind, title: S(x.title, 200), lang: LANGS.includes(x.lang) ? x.lang : null };
      if (kind === 'prompt') {
        it.text = S(x.text, 8000);
        if (!it.text) continue;
      } else if (kind === 'link') {
        const u = S(x.url, 1000);
        if (!/^https:\/\/[^\s"'<>]+$/i.test(u)) continue;
        it.url = u;
      } else {
        const f = this.fileRow(x.file);
        if (!f) continue;
        Object.assign(it, { file: f.id, name: f.name, size: f.size, type: f.type, url: this.fileUrl(f) });
      }
      if (!it.title) it.title = it.name || kind;
      items.push(it);
    }
    this.setDoc('res', lesson, '', items.length ? items : null);
    this.log('ressources', `${lesson} : ${items.length}`);
    return json({ items });
  }
  async putVoix(req, lesson) {
    if (!isLesson(lesson)) fail(400, 'id');
    if (req.method === 'DELETE') {
      this.setDoc('voix', lesson, '', null);
      this.bump();
      this.log('voix off retirée', lesson);
      return json({ ok: true });
    }
    const v = await readJSON(req, 16 * 1024);
    const f = this.fileRow(v.file);
    if (!f || !f.type.startsWith('audio/')) fail(400, 'file');
    if (!Array.isArray(v.d) || !v.d.length || v.d.length > 40 || !v.d.every((x) => Number.isFinite(x) && x >= 0.5 && x <= 300)) fail(400, 'd');
    // Voix off : publiques pour les leçons ouvertes à tous, sinon réservées (formation, aperçu offert, équipe)
    this.sql.exec('UPDATE files SET scope = ?, lesson = ? WHERE id = ?', FREE_OPEN.includes(lesson) || DEMO_OPEN.includes(lesson) ? 'public' : 'members', lesson, f.id);
    const doc = { file: f.id, d: v.d.map((x) => Math.round(x * 100) / 100), at: iso() };
    this.setDoc('voix', lesson, '', doc);
    this.bump();
    this.log('voix off publiée', lesson);
    return json({ voix: { ...doc, audio: this.fileUrl(f) } });
  }

  /** Lecture d'un fichier, par morceaux (Range) pour l'audio et la vidéo. */
  async media(req, path) {
    const m = path.match(/^\/media\/(f[a-z2-7]{20})(?:\.[a-z0-9]{1,5})?$/);
    const f = m && this.fileRow(m[1]);
    if (!f) fail(404, 'not_found');
    // Fichier des membres : l'équipe, ou un étudiant dont la formation contient la leçon du fichier
    if (f.scope !== 'public' && !(await this.session(req, 'admin'))) {
      // Son et vidéo d'une leçon ouverte à tous : sans compte ; aperçu offert : tout étudiant inscrit ; le reste : la formation
      const av = /^(audio|video)\//.test(f.type);
      if (!(av && f.lesson && (FREE_OPEN.includes(f.lesson) || DEMO_OPEN.includes(f.lesson)))) {
        const tracks = await this.studentAccess(req);
        if (!tracks) fail(401, 'auth');
        if (f.lesson ? !(FREE_OPEN.includes(f.lesson) || tracks.includes(trackOfLesson(f.lesson)) || (av && PREVIEW.includes(f.lesson))) : !tracks.length) fail(403, 'forbidden');
      }
    }
    const etag = `"${f.id}"`;
    const inline = INLINE.test(f.type);
    const h = {
      'x-content-type-options': 'nosniff',
      'referrer-policy': 'same-origin',
      'content-type': f.type,
      'accept-ranges': 'bytes',
      etag,
      'cache-control': f.scope === 'public' ? 'public, max-age=31536000, immutable' : 'private, max-age=3600',
      'content-disposition': `${inline ? 'inline' : 'attachment'}; filename*=UTF-8''${encodeURIComponent(f.name)}`,
      'cross-origin-resource-policy': 'same-site',
    };
    // Affichable dans un cadre seulement par les pages du site (aperçu des PDF et des images)
    const ancestors = `frame-ancestors 'self'${this.origins.map((o) => ` ${o}`).join('')}`;
    // Jamais exécuté comme une page (le lecteur PDF du navigateur ne supporte pas le bac à sable)
    h['content-security-policy'] = f.type === 'application/pdf' ? ancestors : `default-src 'none'; img-src 'self'; media-src 'self'; style-src 'unsafe-inline'; sandbox; ${ancestors}`;
    if (req.headers.get('if-none-match') === etag) return new Response(null, { status: 304, headers: h });
    let start = 0;
    let end = f.size - 1;
    let status = 200;
    const range = req.headers.get('range');
    if (range) {
      const r = range.match(/^bytes=(\d*)-(\d*)$/);
      if (!r || (!r[1] && !r[2])) return new Response(null, { status: 416, headers: { ...h, 'content-range': `bytes */${f.size}` } });
      if (r[1]) {
        start = Number(r[1]);
        end = r[2] ? Math.min(Number(r[2]), f.size - 1) : f.size - 1;
      } else {
        start = Math.max(0, f.size - Number(r[2]));
      }
      if (start > end || start >= f.size) return new Response(null, { status: 416, headers: { ...h, 'content-range': `bytes */${f.size}` } });
      status = 206;
      h['content-range'] = `bytes ${start}-${end}/${f.size}`;
    }
    h['content-length'] = String(end - start + 1);
    if (req.method === 'HEAD') return new Response(null, { status, headers: h });
    // En flux : un morceau (1 Mo) à la fois, jamais tout le fichier en mémoire
    let i = Math.floor(start / CHUNK);
    const last = Math.floor(end / CHUNK);
    const body = new ReadableStream({
      pull: (ctl) => {
        const r = i <= last && this.sql.exec('SELECT b FROM chunks WHERE id = ? AND i = ?', f.id, i).toArray()[0];
        if (!r) return ctl.close();
        const b = new Uint8Array(r.b);
        const off = i * CHUNK;
        ctl.enqueue(b.slice(Math.max(start - off, 0), Math.min(end - off + 1, b.length)));
        i++;
      },
    });
    return new Response(body, { status, headers: h });
  }
}

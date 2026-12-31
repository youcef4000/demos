// Hooked Academy sur un VPS (Hostinger + Coolify) : un seul processus Node, sans dépendance.
//  - sert le site (dossier SITE_DIR) avec ses en-têtes de sécurité, la compression et les lectures partielles ;
//  - confie /api/* et /media/* au cœur du serveur (plateforme.js), avec une base SQLite dans DATA_DIR ;
//  - protège les voix off des leçons payantes (video/voix/<leçon>.m4a) : bienvenue et démo pour tous,
//    le reste pour l'équipe et les étudiants qui ont la formation ;
//  - sauvegarde la base chaque jour (DATA_DIR/sauvegardes, 14 jours gardés).
//
// Variables : PORT (3000), SITE_DIR (../sites/hooked-academy), DATA_DIR (./data), BASE (« » : site à la racine
// du domaine), TRUST_PROXY (1 derrière Coolify/Traefik : adresse IP et https lus dans X-Forwarded-*),
// SETUP_HASH (empreinte d'un nouveau code d'installation, sinon celle de plateforme.js), META_PIXEL_ID (pixel Meta),
// META_CAPI_TOKEN, META_API_VERSION, META_TEST_EVENT_CODE (API Conversions de Meta, voir plus bas).

import { createServer } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat, readFile, mkdir, readdir, rm } from 'node:fs/promises';
import { Readable, pipeline } from 'node:stream';
import { brotliCompressSync, gzipSync, constants as Z } from 'node:zlib';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { Plateforme } from './plateforme.js';
import { headersFor } from './entetes.mjs';
import { fusion } from './faq-site.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 3000);
const SITE = path.resolve(process.env.SITE_DIR || path.join(HERE, '../sites/hooked-academy'));
const DATA = path.resolve(process.env.DATA_DIR || path.join(HERE, '../data'));
const BASE = (process.env.BASE || '').replace(/\/$/, '');
const PROXY = process.env.TRUST_PROXY === '1';
// Pixel Meta (publicité) : chargé seulement sur les pages publiques (/ et /ia/), PageView à chaque page.
// Sans META_PIXEL_ID (ou avec un ID mal formé), le script ne fait rien et les pages marchent comme avant.
const PIXEL_ID = /^\d{6,20}$/.test(String(process.env.META_PIXEL_ID || '').trim()) ? String(process.env.META_PIXEL_ID).trim() : '';
const PIXEL_JS = PIXEL_ID
  ? `// Pixel Meta de Hooked Academy (ID : variable d'environnement META_PIXEL_ID du serveur)
!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
// Page quittée tout de suite (moitié B du test A/B, /ia/early.js) : le PageView part sur la page d'arrivée
if (!window.__haLeaving) {
  fbq('init', '${PIXEL_ID}');
  fbq('track', 'PageView');
}
`
  : '// Pixel Meta désactivé : META_PIXEL_ID n’est pas défini sur le serveur.\n';
if (!PIXEL_ID && process.env.META_PIXEL_ID) console.warn('META_PIXEL_ID ignoré : il doit contenir seulement des chiffres.');
// API Conversions de Meta (Lead des inscriptions qualifiées, Purchase à la validation, envoyés par le serveur au même pixel).
// Jeton : META_CAPI_TOKEN, seulement dans /opt/hooked/.env du VPS (jamais dans le dépôt ni dans les pages) ;
// META_API_VERSION (ex. v24.0) ; META_TEST_EVENT_CODE : code de « Tester les événements », à retirer après les tests.
// Sans jeton (ou sans META_PIXEL_ID), rien n'est envoyé et les fiches affichent « Meta non configuré ».
const env = (k) => String(process.env[k] || '').trim();
const META = {
  pixel: PIXEL_ID,
  token: /^[A-Za-z0-9_|.-]{20,600}$/.test(env('META_CAPI_TOKEN')) ? env('META_CAPI_TOKEN') : '',
  version: /^v\d{1,3}\.\d{1,2}$/.test(env('META_API_VERSION')) ? env('META_API_VERSION') : 'v24.0',
  test: /^[A-Za-z0-9_-]{1,64}$/.test(env('META_TEST_EVENT_CODE')) ? env('META_TEST_EVENT_CODE') : '',
};
if (env('META_CAPI_TOKEN') && !META.token) console.warn('META_CAPI_TOKEN ignoré : format inattendu.');
if (env('META_API_VERSION') && META.version !== env('META_API_VERSION')) console.warn(`META_API_VERSION ignorée (format attendu : v24.0) : ${META.version} utilisée.`);
console.log(META.token && PIXEL_ID ? `API Conversions de Meta : active (pixel ${PIXEL_ID}, ${META.version}${META.test ? ', mode test' : ''})` : 'API Conversions de Meta : non configurée (META_CAPI_TOKEN ou META_PIXEL_ID absent)');

/* ------------------------------------------------------------------ */
/* Base SQLite (même interface que le stockage d'un Durable Object)    */
/* ------------------------------------------------------------------ */

await mkdir(path.join(DATA, 'sauvegardes'), { recursive: true });
const db = new DatabaseSync(path.join(DATA, 'academy.sqlite'));
db.exec('PRAGMA journal_mode = WAL; PRAGMA synchronous = NORMAL; PRAGMA busy_timeout = 5000;');
const stmts = new Map();
const bind = (v) => (v instanceof ArrayBuffer ? new Uint8Array(v) : v);
const sql = {
  exec(q, ...params) {
    if (!params.length && q.trim().split(';').filter((x) => x.trim()).length > 1) {
      db.exec(q);
      return { toArray: () => [] };
    }
    let st = stmts.get(q);
    if (!st) stmts.set(q, (st = db.prepare(q)));
    if (/^\s*(SELECT|WITH)\b/i.test(q)) {
      const rows = st.all(...params.map(bind));
      return { toArray: () => rows };
    }
    st.run(...params.map(bind));
    return { toArray: () => [] };
  },
};
function transactionSync(fn) {
  db.exec('BEGIN');
  try {
    const r = fn();
    db.exec('COMMIT');
    return r;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}

const clientIp = (req) => {
  if (PROXY) {
    const real = req.headers['x-real-ip'];
    if (real) return String(real).trim();
    const xff = String(req.headers['x-forwarded-for'] || '').split(',').map((x) => x.trim()).filter(Boolean);
    if (xff.length) return xff[xff.length - 1];
  }
  return req.socket.remoteAddress || '';
};
const SETUP_HASH = /^[0-9a-f]{64}$/.test(process.env.SETUP_HASH || '') ? process.env.SETUP_HASH : undefined;
// Motifs de refus et tranches d'âge : une seule liste, dans le site (data/suivi-inscriptions.js, lue aussi par /admin/).
// Fichier absent ou cassé : le serveur démarre quand même (il vérifie alors seulement la forme des valeurs).
const suivi = await import(pathToFileURL(path.join(SITE, 'data/suivi-inscriptions.js')).href).catch((e) => {
  console.warn('data/suivi-inscriptions.js illisible :', e?.message || e);
  return null;
});
// Prix de base et noms des formules (data/formules.js), les mêmes que ceux du pixel du navigateur
const formules = await import(pathToFileURL(path.join(SITE, 'data/formules.js')).href).catch((e) => {
  console.warn('data/formules.js illisible :', e?.message || e);
  return null;
});
// Programme des formations (contenu réservé : data/programme.js et ses fichiers, traductions data/i18n/en|ar/) : assemblé
// ici, servi aux comptes connectés par /api/cours et résumé pour les pages publiques par /api/catalogue. Fichier
// absent ou cassé : le serveur démarre quand même (ces deux appels répondent alors 503), le reste du site fonctionne.
const site = (f) => import(pathToFileURL(path.join(SITE, f)).href);
const cours = await (async () => {
  try {
    const [prog, sa, du] = await Promise.all([site('data/programme.js'), site('data/sites-apps.js'), site('motion/durees.js')]);
    const overlays = {};
    for (const l of ['en', 'ar'])
      overlays[l] = await site(`data/i18n/${l}/index.js`).then(
        (m) => m.default,
        (e) => (console.warn(`traduction du programme (${l}) illisible :`, e?.message || e), null),
      );
    return { construire: prog.construire, overlays, trackOpen: sa.trackOpen, sceneDuration: du.sceneDuration };
  } catch (e) {
    console.warn('data/programme.js illisible :', e?.message || e);
    return null;
  }
})();
const app = new Plateforme({ sql, transactionSync }, { base: BASE, setupHash: SETUP_HASH, ip: (r) => r.headers.get('x-ha-ip') || '', suivi, meta: META, formules, cours });

// Questions / réponses du site (data/faq.json, publiques) et des membres (server/faq-pro.json) : installées au premier
// démarrage, puis mises à jour sans toucher à ce que l'équipe a modifié ou supprimé (server/faq-site.mjs).
try {
  const lire = async (f) => JSON.parse(await readFile(f, 'utf8'));
  const [pub, pro, anciennes] = await Promise.all([lire(path.join(SITE, 'data/faq.json')), lire(path.join(HERE, 'faq-pro.json')), lire(path.join(HERE, 'faq-anciennes.json'))]);
  const livrees = app.cleanFaq([...pub.map((x) => ({ aud: 'public', ...x })), ...pro.map((x) => ({ ...x, aud: x.aud === 'both' ? 'both' : 'pro', landing: false }))]);
  const avant = app.kv('faq');
  const r = fusion(Array.isArray(avant) ? avant : [], livrees, app.kv('faq:site', {}), Array.isArray(avant) ? anciennes : {});
  if (r.ajoutees.length || r.majs.length) {
    if (Array.isArray(avant)) app.setKv('faq:avant', avant);
    app.seedFaq(r.liste);
    console.log(`FAQ : ${r.ajoutees.length} question(s) ajoutée(s), ${r.majs.length} mise(s) à jour${r.gardees.length ? `, ${r.gardees.length} modifiée(s) par l'équipe et gardée(s) : ${r.gardees.join(', ')}` : ''}`);
  }
  app.setKv('faq:site', r.etat);
} catch (e) {
  console.error('FAQ du site : mise à jour impossible', e);
}

/* ------------------------------------------------------------------ */
/* Sauvegarde quotidienne                                              */
/* ------------------------------------------------------------------ */

async function backup() {
  const day = new Date().toISOString().slice(0, 10);
  const dir = path.join(DATA, 'sauvegardes');
  const file = path.join(dir, `academy-${day}.sqlite`);
  try {
    await stat(file);
    return;
  } catch {}
  try {
    db.exec(`VACUUM INTO '${file.replace(/'/g, "''")}'`);
    const old = (await readdir(dir)).filter((f) => /^academy-\d{4}-\d{2}-\d{2}\.sqlite$/.test(f)).sort();
    for (const f of old.slice(0, Math.max(0, old.length - 14))) await rm(path.join(dir, f));
    console.log(`sauvegarde ${file}`);
  } catch (e) {
    console.error('sauvegarde impossible', e);
  }
}
setTimeout(backup, 60e3);
setInterval(backup, 3600e3);

/* ------------------------------------------------------------------ */
/* Fichiers du site                                                    */
/* ------------------------------------------------------------------ */

const TYPES = {
  html: 'text/html; charset=utf-8',
  js: 'text/javascript; charset=utf-8',
  mjs: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8',
  json: 'application/json; charset=utf-8',
  webmanifest: 'application/manifest+json',
  svg: 'image/svg+xml',
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  gif: 'image/gif',
  ico: 'image/x-icon',
  woff2: 'font/woff2',
  mp4: 'video/mp4',
  m4a: 'audio/mp4',
  mp3: 'audio/mpeg',
  pdf: 'application/pdf',
  txt: 'text/plain; charset=utf-8',
  md: 'text/plain; charset=utf-8',
  srt: 'text/plain; charset=utf-8',
};
const TEXT = /^(text\/|application\/(json|manifest\+json)|image\/svg)/;
const packed = new Map(); // fichier texte compressé, gardé en mémoire tant qu'il ne change pas
// Contenu complet des cours (programme, scripts, voix, traductions) : lu par le serveur seulement (/api/cours)
const RESERVED = /^\/data\/(programme(-[\w-]+)?\.js|hooked-lab-lecons\.js|narration\.js|voix-off\.js|videos-ecran\.js|i18n\/)/;
// Réservés aux comptes connectés (élève, démo en cours, équipe) : modèles du studio de prompts, liste des ressources
const MEMBERS = new Set(['/data/prompts.js', '/data/prompts-champs.js', '/data/prompts-textes.js', '/data/prompts-medias.js', '/data/documents.js', '/ressources/manifest.json']);
// Ressources d'une leçon (fiches PDF, fichiers déposés) : seulement pour qui a la leçon
const RES_RE = /^\/ressources\/((?:m|ia|dv)\d{1,2}-l\d{1,2})\//;
// Documents de la page Ressources : pour les élèves (dossier « tous ») ou ceux de la formation ; jamais pour la démo
const DOC_RE = /^\/ressources\/documents\/([^/]+)\//;
// Vidéos : la présentation est publique ; les autres suivent leur leçon (mêmes règles que les voix off). Une vidéo
// qui n'est liée à aucune leçon reste à l'équipe.
const VIDEO_PUBLIQUE = /^\/video\/presentation(-\d+)?\.mp4$/;
const VIDEO_LECONS = new Map(); // « /video/atelier-….mp4 » → leçons qui la montrent
try {
  const b = cours?.construire({ lang: 'fr', overlay: null, edits: { lessons: {}, modules: {} }, voix: {} });
  for (const l of (b?.MODULES || []).flatMap((m) => m.lessons)) if (l.video) VIDEO_LECONS.set(`/${l.video}`, [...(VIDEO_LECONS.get(`/${l.video}`) || []), l.id]);
} catch (e) {
  console.warn('vidéos des leçons illisibles :', e?.message || e);
}
// Fichiers versionnés (« ?v= » dans l'adresse) : gardés un an par le navigateur
const VERSIONED = /^\?v=[\w.-]{1,40}$/;

const notFound = (res, h) => {
  res.writeHead(404, { ...h, 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' });
  res.end('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>Page introuvable</title><body style="font-family:system-ui;background:#07060a;color:#f2efe8;display:grid;place-items:center;min-height:90vh;text-align:center"><div><h1>Page introuvable</h1><p><a style="color:#e0be55" href="/">Retour à l’accueil</a></p></div>');
};

async function serveFile(req, res, url, base) {
  let rel;
  try {
    rel = decodeURIComponent(url.pathname.slice(BASE.length));
  } catch {
    return notFound(res, base);
  }
  // « // » : même fichier pour le disque, mais les règles d'accès ci-dessous ne le reconnaîtraient plus
  if (rel.includes('\0') || rel.includes('//') || rel.split('/').some((p) => p === '..' || p.startsWith('.'))) return notFound(res, base);
  if (rel.endsWith('/')) rel += 'index.html';
  if (RESERVED.test(rel) || rel.endsWith('/LISEZMOI.md')) return notFound(res, base);
  let file = path.join(SITE, rel);
  if (!file.startsWith(SITE + path.sep)) return notFound(res, base);
  let st;
  try {
    st = await stat(file);
    if (st.isDirectory()) {
      res.writeHead(301, { ...base, location: `${url.pathname}/${url.search}` });
      return res.end();
    }
  } catch {
    return notFound(res, base);
  }
  // Voix off d'une leçon payante : seulement pour l'équipe et les étudiants de la formation
  const voix = rel.match(/^\/video\/voix\/((?:m|ia|dv)\d{1,2}-l\d{1,2})\.m4a$/);
  const forbid = () => {
    res.writeHead(403, { ...base, 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store' });
    res.end('Leçon réservée aux membres.');
  };
  if (voix) {
    const request = new Request(url, { headers: { cookie: req.headers.cookie || '' } });
    if (!(await app.lessonAllowed(request, voix[1]))) return forbid();
  }
  // Vidéo d'une leçon : ouverte si l'une des leçons qui la montrent l'est pour ce visiteur
  const film = /^\/video\/[^/]+\.mp4$/i.test(rel) && !VIDEO_PUBLIQUE.test(rel);
  if (film) {
    const request = new Request(url, { headers: { cookie: req.headers.cookie || '' } });
    const ids = VIDEO_LECONS.get(rel) || rel.match(/(?:m|ia|dv)\d{1,2}-l\d{1,2}(?=\.mp4$)/) || [];
    let ouvert = !ids.length && !!(await app.session(request, 'admin'));
    for (const id of ids) if ((ouvert = await app.lessonAllowed(request, id))) break;
    if (!ouvert) return forbid();
  }
  // Fichiers des membres et ressources des leçons : selon la session (mêmes règles que /api/cours)
  const resLesson = rel.match(RES_RE)?.[1];
  const docTrack = rel.match(DOC_RE)?.[1];
  const members = MEMBERS.has(rel) || !!resLesson || !!docTrack;
  if (members) {
    const acc = await app.coursAccess(new Request(url, { headers: { cookie: req.headers.cookie || '' } }));
    if (!acc || (resLesson && !acc.open(resLesson)) || (docTrack && !acc.doc?.(docTrack))) return forbid();
  }
  const ext = path.extname(file).slice(1).toLowerCase();
  const type = TYPES[ext] || 'application/octet-stream';
  const etag = `W/"${st.size.toString(36)}-${Math.floor(st.mtimeMs).toString(36)}"`;
  const h = {
    ...base,
    ...headersFor(rel),
    'content-type': type,
    etag,
    'last-modified': st.mtime.toUTCString(),
    // Pages et code : toujours vérifiés (mises à jour immédiates) ; images et médias : une heure ; fichiers
    // versionnés (?v=) : un an ; fichiers des membres : jamais dans un cache partagé
    'cache-control': VERSIONED.test(url.search) && !members && !voix && !film
      ? 'public, max-age=31536000, immutable'
      : /^(text\/|application\/(json|manifest))/.test(type) || ext === 'js'
        ? members ? 'private, no-cache' : 'no-cache'
        : voix || members || film ? 'private, max-age=3600' : 'public, max-age=3600',
    vary: 'Accept-Encoding',
  };
  if (req.headers['if-none-match'] === etag) {
    res.writeHead(304, h);
    return res.end();
  }
  // Textes : compressés (brotli, sinon gzip)
  const ae = String(req.headers['accept-encoding'] || '');
  if (TEXT.test(type) && st.size < 8e6 && (ae.includes('br') || ae.includes('gzip'))) {
    const enc = ae.includes('br') ? 'br' : 'gzip';
    const key = `${file}|${enc}`;
    let hit = packed.get(key);
    if (!hit || hit.etag !== etag) {
      const raw = await readFile(file);
      hit = { etag, buf: enc === 'br' ? brotliCompressSync(raw, { params: { [Z.BROTLI_PARAM_QUALITY]: 6 } }) : gzipSync(raw, { level: 6 }) };
      packed.set(key, hit);
    }
    res.writeHead(200, { ...h, 'content-encoding': enc, 'content-length': hit.buf.length });
    return res.end(req.method === 'HEAD' ? undefined : hit.buf);
  }
  // Médias : lectures partielles (audio, vidéo)
  let start = 0;
  let end = st.size - 1;
  let status = 200;
  const range = req.headers.range;
  if (range) {
    const m = String(range).match(/^bytes=(\d*)-(\d*)$/);
    if (!m || (!m[1] && !m[2])) {
      res.writeHead(416, { ...h, 'content-range': `bytes */${st.size}` });
      return res.end();
    }
    if (m[1]) {
      start = Number(m[1]);
      end = m[2] ? Math.min(Number(m[2]), st.size - 1) : st.size - 1;
    } else start = Math.max(0, st.size - Number(m[2]));
    if (start > end || start >= st.size) {
      res.writeHead(416, { ...h, 'content-range': `bytes */${st.size}` });
      return res.end();
    }
    status = 206;
    h['content-range'] = `bytes ${start}-${end}/${st.size}`;
  }
  res.writeHead(status, { ...h, 'accept-ranges': 'bytes', 'content-length': end - start + 1 });
  if (req.method === 'HEAD') return res.end();
  // pipeline (et pas pipe) : lecture coupée par le visiteur = fichier refermé tout de suite
  pipeline(createReadStream(file, { start, end }), res, () => {});
}

/** Réponse JSON de l'API compressée (brotli, sinon gzip) ; celles qui ont un ETag restent en mémoire (50 au plus). */
const apiPacked = new Map();
async function packJSON(req, r, out) {
  const ae = String(req.headers['accept-encoding'] || '');
  if (req.method === 'HEAD' || r.status !== 200 || !r.body || !(out['content-type'] || '').includes('json') || out['content-encoding'] || !(ae.includes('br') || ae.includes('gzip'))) return null;
  const enc = ae.includes('br') ? 'br' : 'gzip';
  const key = out.etag ? `${out.etag}|${enc}` : '';
  let buf = key && apiPacked.get(key);
  if (!buf) {
    const raw = Buffer.from(await r.arrayBuffer());
    if (raw.length < 1024) return { buf: raw, enc: null };
    buf = enc === 'br' ? brotliCompressSync(raw, { params: { [Z.BROTLI_PARAM_QUALITY]: 5 } }) : gzipSync(raw, { level: 6 });
    if (key) {
      apiPacked.set(key, buf);
      if (apiPacked.size > 50) apiPacked.delete(apiPacked.keys().next().value);
    }
  } else await r.body.cancel();
  return { buf, enc };
}

/* ------------------------------------------------------------------ */
/* Serveur HTTP                                                        */
/* ------------------------------------------------------------------ */

const server = createServer(async (req, res) => {
  const https = PROXY ? String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim() === 'https' : false;
  const host = (PROXY && req.headers['x-forwarded-host']) || req.headers.host || 'localhost';
  let url;
  try {
    // L'hôte vient de l'en-tête Host, jamais du chemin (« //autre-site/api/… », adresse absolue)
    if (!req.url.startsWith('/')) throw new Error('adresse');
    url = new URL(req.url.replace(/^[/\\]{2,}/, '/'), `${https ? 'https' : 'http'}://${host}`);
  } catch {
    res.writeHead(400);
    return res.end();
  }
  const base = {
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'strict-origin-when-cross-origin',
    'x-frame-options': 'SAMEORIGIN',
    'cross-origin-opener-policy': 'same-origin',
    ...(https ? { 'strict-transport-security': 'max-age=31536000; includeSubDomains' } : {}),
  };
  try {
    if (BASE && url.pathname === BASE) {
      res.writeHead(301, { ...base, location: `${BASE}/${url.search}` });
      return res.end();
    }
    if (!url.pathname.startsWith(`${BASE}/`)) return notFound(res, base);
    const sub = url.pathname.slice(BASE.length);
    if (sub.startsWith('/api/') || sub.startsWith('/media/')) {
      // Requête standard pour le cœur du serveur ; l'adresse du visiteur vient du proxy, jamais du visiteur
      const headers = new Headers();
      for (const [k, v] of Object.entries(req.headers)) if (v != null && k !== 'x-ha-ip') headers.set(k, Array.isArray(v) ? v.join(', ') : String(v));
      headers.set('x-ha-ip', clientIp(req));
      const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
      const r = await app.fetch(new Request(url, { method: req.method, headers, body: hasBody ? Readable.toWeb(req) : undefined, duplex: 'half' }));
      const out = {};
      r.headers.forEach((v, k) => k !== 'set-cookie' && (out[k] = v));
      const cookies = r.headers.getSetCookie();
      if (cookies.length) out['set-cookie'] = cookies;
      if (base['strict-transport-security']) out['strict-transport-security'] = base['strict-transport-security'];
      const z = await packJSON(req, r, out);
      if (z) {
        if (z.enc) Object.assign(out, { 'content-encoding': z.enc, vary: 'Accept-Encoding' });
        out['content-length'] = z.buf.length;
        res.writeHead(r.status, out);
        return res.end(z.buf);
      }
      res.writeHead(r.status, out);
      if (!r.body || req.method === 'HEAD') return res.end();
      return pipeline(Readable.fromWeb(r.body), res, () => {});
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { ...base, allow: 'GET, HEAD' });
      return res.end();
    }
    // Pixel Meta des pages publiques : l'ID vient de la variable d'environnement META_PIXEL_ID, jamais du dépôt
    if (sub === '/meta-pixel.js') {
      res.writeHead(200, { ...base, 'content-type': 'text/javascript; charset=utf-8', 'cache-control': 'no-cache' });
      return res.end(req.method === 'HEAD' ? undefined : PIXEL_JS);
    }
    return await serveFile(req, res, url, base);
  } catch (e) {
    console.error(e);
    if (!res.headersSent) res.writeHead(500, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('Erreur du serveur');
  }
});
server.requestTimeout = 5 * 60e3;
server.headersTimeout = 30e3;
server.listen(PORT, () => console.log(`Hooked Academy : http://localhost:${PORT}${BASE}/ (site ${SITE}, données ${DATA})`));

const stop = () => {
  server.close(() => {
    db.close();
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 5000).unref();
};
process.on('SIGTERM', stop);
process.on('SIGINT', stop);

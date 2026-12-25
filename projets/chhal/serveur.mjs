// Le serveur de Chhal : les prix et les promos que les gens partagent, le relevé officiel deux fois par jour, et le site lui-même. Node 22, aucune dépendance.
// Lancer :  CHHAL_SECRET=… node serveur.mjs      (voir README.md)
import { createServer } from 'node:http';
import { mkdirSync } from 'node:fs';
import { readFile, rename, stat, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Prix } from '../../sites/chhal/js/prix.js';
import { Base } from './base.mjs';
import { Commun, Refus } from './commun.mjs';
import { Lecture } from './lecture.mjs';
import { collecter, enTexte, FICHIER } from './releve/collecter.mjs';

const SITE = fileURLToPath(new URL('../../sites/chhal/', import.meta.url)), DEMO = 'https://demos.bornzstudio.com/chhal/', H = 36e5;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8' };
// Par heure et par adresse IP. Un opérateur mobile met beaucoup de téléphones derrière une même adresse : les plafonds sont larges, les vraies limites sont par téléphone.
const PLAFONDS = { etat: 6000, prix: 2000, promos: 200, vote: 1500, lire: 60 }, TAILLES = { lire: 3e6 };
const non = (fr, ar, statut) => { throw new Refus(fr, ar, statut); };

export function creerServeur({ base = new Base(), secret, releve, lecture = new Lecture({ base }), adresse = 'http://127.0.0.1:8798', proxy = false, maintenant = Date.now }) {
  if (!secret || secret.length < 32) throw new Error('CHHAL_SECRET doit faire au moins 32 caractères.');
  let donnees = releve, texte = enTexte(releve), officiel = new Prix(donnees, { maintenant }); const sur = adresse.startsWith('https:'), hote = new URL(adresse).host;
  const commun = new Commun(base, { secret, maintenant, reference: (id, w) => officiel.de(id, w)?.prix ?? null });
  const freins = new Map(), limiter = (quoi, max, duree = H) => { const t = maintenant(); let f = freins.get(quoi); if (!f || f.fin <= t) freins.set(quoi, (f = { n: 0, fin: t + duree })); if (++f.n > max) non('Trop de demandes. Réessaie dans un moment.', 'طلبات كثيرة. أعد المحاولة بعد قليل.', 429); };
  async function corps(req, max) { if (Number(req.headers['content-length']) > max) non('C’est trop lourd.', 'الحجم كبير جدا.', 413); const l = []; let n = 0; for await (const b of req) { n += b.length; if (n > max) non('C’est trop lourd.', 'الحجم كبير جدا.', 413); l.push(b); } return Buffer.concat(l).toString('utf8'); }

  async function api(req, url, dire) {
    const action = url.pathname.slice(5), ip = (proxy && String(req.headers['x-forwarded-for'] || '').split(',').at(-1).trim()) || req.socket.remoteAddress;
    if (action === 'sante' && req.method === 'GET') { base.un('SELECT 1'); return { ok: true, prix: donnees.maj, lecture: lecture.prete }; }
    if (!Object.hasOwn(PLAFONDS, action)) non('Adresse inconnue.', 'عنوان غير معروف.', 404); limiter(`${action} ${ip}`, PLAFONDS[action]);
    if (action === 'etat') { if (req.method !== 'GET') non('Méthode refusée.', 'طريقة مرفوضة.', 405); return commun.etat(Number(url.searchParams.get('w'))); }
    if (req.method !== 'POST') non('Méthode refusée.', 'طريقة مرفوضة.', 405);
    // seul le site lui-même peut faire agir quelqu'un
    if (req.headers.origin && (URL.canParse(req.headers.origin) ? new URL(req.headers.origin).host : '') !== (sur ? hote : req.headers.host)) non('Origine refusée.', 'مصدر مرفوض.', 403); if (!String(req.headers['content-type']).startsWith('application/json')) non('Format refusé.', 'صيغة مرفوضة.', 415);
    let d; const brut = await corps(req, TAILLES[action] || 2e4); try { d = JSON.parse(brut); } catch { non('Demande illisible.', 'طلب غير مقروء.'); } if (!d || typeof d !== 'object' || Array.isArray(d)) non('Demande illisible.', 'طلب غير مقروء.'); dire(d.langue);
    const q = commun.qui(d, ip); if (action === 'prix') return commun.prix(q, d); if (action === 'promos') return commun.publier(q, d); if (action === 'vote') return commun.voter(q, d);
    if (lecture.prete) limiter(`lire ${q.appareil}`, 12, 24 * H); return lecture.lire(d.image);
  }

  // Sur le vrai site, la mention « démonstration » disparaît et les adresses deviennent celles du propriétaire.
  const vraie = (h) => h.replace(/<!--demo-->[\s\S]*?<!--\/demo-->/g, '').replaceAll(DEMO, `${adresse}/`);
  async function fichier(req, res, url) {
    let p; try { p = decodeURIComponent(url.pathname); } catch { non('Adresse illisible.', 'عنوان غير مقروء.'); }
    const donner = (x, type) => { const b = Buffer.from(x), e = `"${createHash('sha1').update(b).digest('base64url')}"`; res.setHeader('Content-Type', type); if (!res.hasHeader('Cache-Control')) res.setHeader('Cache-Control', 'no-cache'); res.setHeader('ETag', e); if (req.headers['if-none-match'] === e) { res.statusCode = 304; return res.end(); } res.setHeader('Content-Length', b.length); res.end(req.method === 'HEAD' ? undefined : b); };
    if (p === '/js/config.js') return donner("export const API = '/api';\n", TYPES['.js']); if (p === '/data/prix.json') return donner(texte, TYPES['.json']);
    if (p.endsWith('/')) p += 'index.html'; const f = normalize(join(SITE, p)), type = TYPES[extname(f)], s = f.startsWith(SITE) && !p.includes('\0') && !p.split('/').some((x) => x.startsWith('.')) && (await stat(f).catch(() => null));
    if (s && s.isDirectory()) { res.writeHead(301, { Location: `${encodeURI(p)}/${url.search}` }); return res.end(); }
    if (!s || !type) { res.statusCode = 404; return donner('<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page introuvable</title><link rel="stylesheet" href="/css/theme.css"><main style="max-width:480px;margin:18vh auto;padding:0 20px"><h1>Rien à cette adresse.</h1><p style="margin-top:20px"><a class="bouton" href="/">Chhal</a></p></main></html>', TYPES['.html']); }
    if (type.startsWith('font/')) res.setHeader('Cache-Control', 'public, max-age=2592000'); donner(type.startsWith('text/html') ? vraie(await readFile(f, 'utf8')) : await readFile(f), type);
  }

  const serveur = createServer(async (req, res) => {
    let langue = 'fr'; res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'same-origin'); res.setHeader('Content-Security-Policy', "frame-ancestors 'self'"); if (sur) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
    try {
      const url = new URL(req.url, 'http://x'); if (!url.pathname.startsWith('/api/')) { if (!['GET', 'HEAD'].includes(req.method)) non('Méthode refusée.', 'طريقة مرفوضة.', 405); return await fichier(req, res, url); }
      const d = await api(req, url, (l) => { if (l === 'ar') langue = 'ar'; }); res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(d));
    } catch (e) {
      const connu = e instanceof Refus; if (!connu) console.error(e); if (res.headersSent) return res.destroy();
      res.statusCode = connu ? e.statut : 500; if (!req.complete) res.setHeader('Connection', 'close'); res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify({ erreur: connu ? e[langue] : langue === 'ar' ? 'حدث خطأ. أعد المحاولة.' : 'Quelque chose n’a pas marché. Réessaie.' }));
    }
  });
  Object.assign(serveur, { commun, nouveauReleve: (d) => { donnees = d; texte = enTexte(d); officiel = new Prix(d, { maintenant }); }, menage: () => { commun.menage(); const t = maintenant(); for (const [k, f] of freins) if (f.fin < t) freins.delete(k); } });
  return serveur;
}

// ── Lancement
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const v = process.env, prod = v.NODE_ENV === 'production', port = Number(v.PORT || 8798), dossier = resolve(v.CHHAL_DONNEES || 'donnees'); mkdirSync(dossier, { recursive: true });
  if (prod && !(v.CHHAL_ADRESSE || '').startsWith('https://')) throw new Error('En production, CHHAL_ADRESSE doit commencer par https://');
  // Le relevé du serveur vit avec ses données ; celui du site sert de départ, et reprend la main s'il est plus récent.
  const garde = join(dossier, 'prix.json'), lireReleve = (f) => readFile(f, 'utf8').then(JSON.parse).catch(() => null), duSite = await lireReleve(FICHIER), aSoi = await lireReleve(garde); let releve = aSoi && (!duSite || aSoi.maj >= duSite.maj) ? aSoi : duSite; if (!releve) throw new Error('Il manque sites/chhal/data/prix.json.');
  const base = new Base(join(dossier, 'chhal.db')), s = creerServeur({ base, secret: v.CHHAL_SECRET, releve, adresse: (v.CHHAL_ADRESSE || `http://127.0.0.1:${port}`).replace(/\/$/, ''), proxy: v.PROXY === '1', lecture: new Lecture({ base, cle: v.OPENROUTER_CLE, ...(v.CHHAL_MODELE ? { modele: v.CHHAL_MODELE } : {}), parJour: Number(v.CHHAL_LECTURES || 300) }) });
  const relever = async () => { try { const { d, bilan, change } = await collecter({ ancien: releve }); console.log(bilan.join('\n')); if (change) { releve = d; s.nouveauReleve(d); await writeFile(`${garde}.neuf`, enTexte(d)); await rename(`${garde}.neuf`, garde); } } catch (e) { console.error('Relevé :', e.message); } };
  const menage = () => { try { s.menage(); base.sauver(new Date().getDay()); } catch (e) { console.error(e); } }; menage(); setInterval(menage, H).unref(); if (v.CHHAL_RELEVE !== '0') { relever(); setInterval(relever, 12 * H).unref(); }
  s.listen(port, v.HOTE || '127.0.0.1', () => console.log(`Chhal est ouvert : http://${v.HOTE || '127.0.0.1'}:${port}/`));
  for (const x of ['SIGINT', 'SIGTERM']) process.on(x, () => { s.close(() => { base.fermer(); process.exit(0); }); s.closeAllConnections?.(); });
}

// Le serveur de Filmini : l'API, et au même endroit le site et le studio. Node 22, aucune dépendance.
// Lancer :  FILMINI_SECRET=… OPENROUTER_CLE=… node serveur.mjs      (voir README.md)
import { createServer } from 'node:http';
import { createReadStream, existsSync, mkdirSync } from 'node:fs';
import { copyFile, readFile, stat, unlink, writeFile } from 'node:fs/promises';
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { extname, join, normalize, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { MARQUE, PACKS } from '../../sites/filmini/js/marque.js';
import { DUREES, FORMATS, LANGUES, NIVEAUX, PACK, SONS, compose, demandeUnePersonne, prix, recette } from '../../sites/filmini/js/recettes.js';
import { Atelier, MIME, enUri } from './atelier.mjs';
import { Base } from './base.mjs';
import { courrier } from './courriel.mjs';
import { Fal } from './fal.mjs';
import { typeDe } from './fournisseur.mjs';
import { OpenRouter } from './openrouter.mjs';
import { Paiement } from './paiement.mjs';
import { Regard } from './regard.mjs';
import { Veille } from './veille.mjs';

const SITE = fileURLToPath(new URL('../../sites/filmini/', import.meta.url)), DEMO = 'https://demos.bornzstudio.com/filmini/';
const MIN = 6e4, H = 36e5, JOUR = 864e5, SESSION = 120 * JOUR;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.mp4': 'video/mp4', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8' };

class Refus extends Error { constructor(statut, message, plus) { super(message); this.statut = statut; this.plus = plus; } }
const refuser = (statut, message, plus) => { throw new Refus(statut, message, plus); };
const texte = (v, max) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max);
const entier = (v, min, max, defaut) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : defaut; };
const nouvelId = () => randomBytes(12).toString('base64url');
const mailDe = (v) => { const m = texte(v, 120).toLowerCase(); if (!/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[a-z]{2,}$/.test(m)) refuser(400, 'Cette adresse n’a pas l’air complète.'); return m; };
// a.b+promo@gmail.com et ab@gmail.com sont la même boîte : une seule bienvenue
const memeBoite = (m) => { let [a, d] = m.split('@'); a = a.split('+')[0]; if (d === 'gmail.com' || d === 'googlemail.com') { a = a.replaceAll('.', ''); d = 'gmail.com'; } return `${a}@${d}`; };
const SIGNES = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'; // sans 0, O, 1, I : on recopie ces codes à la main

export function creerServeur({ base = new Base(), secret, dossier, sources = {}, lireListes, courriel = courrier(), paiement = new Paiement(), admins = [], adresse = 'http://127.0.0.1:8795', proxy = false, prive = false, bienvenue = MARQUE.bienvenue, extraire, maintenant = Date.now }) {
  if (!secret || secret.length < 32) throw new Error('FILMINI_SECRET doit faire au moins 32 caractères.');
  mkdirSync(dossier, { recursive: true });
  const $ = base, sceau = (usage, x) => createHmac('sha256', secret).update(`${usage}|${x}`).digest('hex'), sur = adresse.startsWith('https:'), hoteAttendu = new URL(adresse).host, LES_ADMINS = new Set(admins.map((m) => m.toLowerCase()));
  const ecrire = (a, sujet, t) => courriel({ a, sujet, texte: `${t}\n\n${MARQUE.nom}\n${adresse}` }), discret = (...x) => ecrire(...x).catch((e) => console.error('e-mail non parti :', e.message));
  const auxAdmins = (sujet, t) => { for (const m of LES_ADMINS) discret(m, sujet, t); };
  // Tout crédit passe par ici, et laisse une ligne. La base refuse un solde négatif et un doublon.
  const crediter = (compte, n, quoi, ref = null) => { $.faire('INSERT INTO mouvements (compte, n, quoi, ref, le) VALUES (?, ?, ?, ?, ?)', compte, n, quoi, ref, maintenant()); $.faire('UPDATE comptes SET credits = credits + ? WHERE id = ?', n, compte); };
  const frais = (usd) => $.faire('INSERT INTO frais VALUES (?, ?) ON CONFLICT DO UPDATE SET usd = usd + excluded.usd', new Date(maintenant()).toISOString().slice(0, 10), usd);
  const regard = new Regard(sources, frais), veille = new Veille({ base, prevenir: auxAdmins, maintenant, ...(lireListes ? { chercher: lireListes } : {}) }), pret = () => Object.values(sources).some((x) => x.pret);
  const atelier = new Atelier({ base, sources, veille, regard, dossier, crediter, prevenir: auxAdmins, maintenant, ...(extraire ? { extraire } : {}) });

  // ── Freins : trop d'essais, on attend ─────────────────────────────────────────────────
  const freins = new Map();
  const limiter = (quoi, max, duree) => { const t = maintenant(); let f = freins.get(quoi); if (!f || f.fin <= t) freins.set(quoi, (f = { n: 0, fin: t + duree })); if (++f.n > max) refuser(429, 'Trop d’essais d’un coup. Attends un peu et recommence.'); };

  // ── Qui est là ────────────────────────────────────────────────────────────────────────
  const jeton = (req) => /(?:^|;\s*)filmini=([\w-]{20,})/.exec(req.headers.cookie || '')?.[1];
  const compte = (req) => { const j = jeton(req); return (j && $.un('SELECT c.* FROM sessions s JOIN comptes c ON c.id = s.compte WHERE s.jeton = ? AND s.expire > ? AND c.mail IS NOT NULL', sceau('session', j), maintenant())) || null; };
  const exiger = (req) => { const c = compte(req) || refuser(401, 'Connecte-toi d’abord avec ton adresse.'); if (c.bloque) refuser(403, 'Ce compte est suspendu.'); return c; };
  const estAdmin = (c) => !!c && LES_ADMINS.has(c.mail), admin = (req) => { const c = exiger(req); if (!estAdmin(c)) refuser(403, 'Cette page est réservée à l’équipe.'); return c; };
  const cookie = (v, age) => `filmini=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${sur ? '; Secure' : ''}`;
  const moi = (c) => ({ mail: c.mail, credits: $.un('SELECT credits FROM comptes WHERE id = ?', c.id).credits, admin: estAdmin(c) });
  const pretAPenser = (c) => { if (!pret()) refuser(503, 'La génération n’est pas encore branchée.'); if (c.credits < 4 && !estAdmin(c)) refuser(402, 'Il faut quelques crédits pour utiliser l’assistant.'); };

  // ── Créations ─────────────────────────────────────────────────────────────────────────
  const montrer = (c) => { const r = JSON.parse(c.reglages), a = c.avis && JSON.parse(c.avis); return { id: c.id, type: c.type, recette: c.recette, niveau: c.niveau, format: c.format, duree: c.duree, credits: c.credits, statut: c.statut, essai: c.essai, rendu: !!c.rendu, message: c.message || '', avis: a && { fidele: a.fidele, note: a.note }, url: c.statut === 'fini' && c.fichier ? `/api/fichier/${c.fichier}` : '', apercu: c.apercu ? `/api/fichier/${c.apercu}` : '', le: c.cree_le, nom: r.nom || '', reglages: { idee: r.idee, libre: r.libre, titre: r.titre, prix: r.prix, cta: r.cta, son: r.son, langue: r.langue, voix: r.voix, mains: r.mains } }; };
  const mesPhotos = (c, l) => { const p = (Array.isArray(l) ? l : []).slice(0, 6).map((x) => texte(x, 40)); if (!p.length) refuser(400, 'Ajoute au moins une photo du produit.'); for (const x of p) if (!$.un('SELECT 1 FROM photos WHERE id = ? AND compte = ?', x, c.id)) refuser(404, 'Une photo a disparu. Remets-la.'); return p; };
  const uris = async (l) => { const o = []; for (const x of l) { const p = await atelier.photo(x); if (p) o.push(enUri(p.b, p.type)); } return o; };
  const effacer = (nom) => nom && unlink(join(dossier, nom)).catch(() => {});
  const vider = async (l, p) => { for (const c of l) { for (let e = 0; e <= c.essai; e++) for (const x of [...['jpg', 'png', 'webp', 'mp4', 'webm'].map((t) => `${c.id}-${e}.${t}`), `${c.id}-${e}-vue.jpg`]) if (existsSync(join(dossier, x))) await effacer(x); } for (const x of p) await effacer(`${x.id}.${x.type}`); };
  const dernieres = new Map(); // une demande renvoyée deux fois (réseau faible) n'est payée qu'une fois

  function creer(c, d) {
    const cle = texte(d.cle, 40), vu = cle && dernieres.get(`${c.id} ${cle}`); if (vu) return vu;
    const type = d.type === 'video' ? 'video' : d.type === 'image' ? 'image' : refuser(400, 'Image ou vidéo ?'), niveau = texte(d.niveau, 20), N = NIVEAUX[type][niveau] || refuser(400, 'Choisis un niveau.'), m = veille.voies(type, niveau)[0];
    const libre = texte(d.libre, 6000), ids = libre ? ['libre'] : d.pack === true && type === 'image' ? PACK : [texte(d.recette, 20)]; for (const r of ids) if (r !== 'libre' && !recette(type, r)) refuser(400, 'Cette recette n’existe pas.');
    const format = FORMATS[type][d.format] ? d.format : refuser(400, 'Choisis un format.'), duree = type === 'video' ? (DUREES.includes(Number(d.duree)) ? Number(d.duree) : refuser(400, 'Choisis une durée.')) : 0; if (duree > (N.max || 0)) refuser(400, `Au niveau ${N.nom}, une vidéo dure ${N.max} secondes au plus.`);
    const nombre = d.pack === true ? 1 : entier(d.nombre, 1, type === 'image' ? 4 : 2, 1), photos = mesPhotos(c, d.photos);
    const r = { photos, nom: texte(d.nom, 80), fiche: texte(d.fiche, 900), avantages: texte(d.avantages, 400), idee: texte(d.idee, 1500), libre, titre: texte(d.titre, 70), prix: texte(d.prix, 24), cta: texte(d.cta, 30), son: SONS[d.son] ? d.son : 'ambiance', langue: LANGUES[d.langue] ? d.langue : 'fr', voix: texte(d.voix, 700), mains: d.mains !== false };
    if ([r.idee, r.libre, r.titre].some(demandeUnePersonne)) refuser(400, `${MARQUE.nom} ne crée ni avatar ni personne : seulement ton produit, et des mains si tu veux. Reformule sans la personne.`);
    if (!pret()) refuser(503, 'La génération n’est pas encore branchée.');
    if ($.un("SELECT COUNT(*) AS n FROM creations WHERE compte = ? AND statut IN ('attente', 'envoye', 'controle')", c.id).n + ids.length * nombre > 10) refuser(429, 'Dix créations tournent déjà. Attends qu’une se termine.');
    const un = prix(type, niveau, { duree }), total = un * ids.length * nombre, t = maintenant(), faites = [];
    if (moi(c).credits < total) refuser(402, `Il te faut ${total} crédits, tu en as ${moi(c).credits}.`, { manque: total - moi(c).credits });
    $.ensemble(() => { for (const k of ids) for (let i = 0; i < nombre; i++) {
      const id = nouvelId(), prompt = compose(type, { ...r, recette: k, format, duree, photos: Math.min(photos.length, m.photos), ref: m.ref });
      $.faire("INSERT INTO creations (id, compte, type, recette, niveau, format, duree, credits, statut, reglages, prompt, modele, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'attente', ?, ?, ?, ?)", id, c.id, type, k, niveau, format, duree, un, JSON.stringify(r), prompt, m.id, t + faites.length); crediter(c.id, -un, 'creation', id); faites.push(id);
    } });
    const rep = { credits: moi(c).credits, creations: faites.map((id) => montrer($.un('SELECT * FROM creations WHERE id = ?', id))) };
    if (cle) { dernieres.set(`${c.id} ${cle}`, rep); if (dernieres.size > 2000) dernieres.delete(dernieres.keys().next().value); } return rep;
  }

  // ── Paiement ──────────────────────────────────────────────────────────────────────────
  function encaisser(p, moyen) {
    const a = (p.ref && $.un('SELECT * FROM achats WHERE ref = ?', String(p.ref))) || (p.achat && $.un('SELECT * FROM achats WHERE id = ?', String(p.achat)));
    if (!a || (moyen === 'stripe') !== (a.monnaie === 'eur')) { console.error('paiement inconnu', moyen, p.ref); return; }
    if (p.etat === 'echec') { $.faire("UPDATE achats SET statut = 'echec' WHERE id = ? AND statut = 'attente'", a.id); return; }
    if (p.etat !== 'paye' || !['attente', 'echec'].includes(a.statut)) return; // les prestataires répètent leurs messages
    if (p.montant !== a.montant || p.monnaie !== a.monnaie) { auxAdmins('Un paiement ne correspond pas', `Achat ${a.id} : attendu ${a.montant} ${a.monnaie}, reçu ${p.montant} ${p.monnaie}. Aucun crédit donné.`); return; }
    $.ensemble(() => { $.faire("UPDATE achats SET statut = 'paye', paiement = ?, paye_le = ? WHERE id = ?", p.paiement ? String(p.paiement) : null, maintenant(), a.id); crediter(a.compte, a.credits, 'achat', a.id); });
    const c = $.un('SELECT mail FROM comptes WHERE id = ?', a.compte); if (c?.mail) discret(c.mail, `${a.credits} crédits ajoutés`, `Paiement reçu : ${a.montant.toLocaleString('fr-FR')} ${a.monnaie === 'eur' ? '€' : 'DA'}.\nTes ${a.credits} crédits sont dans ton studio, sans date de fin.`);
  }

  const leModele = (d) => { const type = d.type === 'video' ? 'video' : 'image', niveau = texte(d.niveau, 20), id = texte(d.id, 120); if (!NIVEAUX[type][niveau]) refuser(400, 'Quel niveau ?'); if (!veille.fiche(id, type)) refuser(404, 'Ce modèle n’est plus proposé.'); return { type, niveau, id }; };
  function gestion() {
    const t = maintenant(), d = t - 30 * JOUR, somme = (m) => $.un("SELECT COALESCE(SUM(montant), 0) AS s, COUNT(*) AS n FROM achats WHERE statut = 'paye' AND monnaie = ? AND paye_le > ?", m, d), j = new Date(d).toISOString().slice(0, 10);
    return { moteur: { pret: pret(), panne: atelier.panne, sources: atelier.etat(), attente: $.un("SELECT COUNT(*) AS n FROM creations WHERE statut IN ('attente', 'envoye', 'controle')").n }, moyens: { chargily: paiement.pret('da'), stripe: paiement.pret('eur') },
      comptes: $.un('SELECT COUNT(*) AS n, COALESCE(SUM(credits), 0) AS credits FROM comptes WHERE mail IS NOT NULL'), da: somme('da'), eur: somme('eur'), bons: $.un('SELECT COALESCE(SUM(credits), 0) AS pris, COUNT(*) AS n FROM bons WHERE pris_le > ?', d),
      depense: { creations: $.un('SELECT COALESCE(SUM(cout), 0) AS s FROM creations WHERE cree_le > ?', d).s, assistant: $.un('SELECT COALESCE(SUM(usd), 0) AS s FROM frais WHERE jour >= ?', j).s },
      jours: $.tous("SELECT date(cree_le / 1000, 'unixepoch') AS jour, SUM(type = 'image') AS images, SUM(type = 'video') AS videos FROM creations WHERE cree_le > ? GROUP BY jour ORDER BY jour", d),
      niveaux: $.tous("SELECT type, niveau, modele, COUNT(*) AS n, SUM(rendu) AS rendus, AVG(json_extract(avis, '$.fidele')) AS fidele, AVG((fini_le - cree_le) / 1000.0) AS secondes, SUM(cout) AS cout, SUM(CASE WHEN rendu THEN 0 ELSE credits END) AS credits FROM creations WHERE cree_le > ? AND json_extract(reglages, '$.banc') IS NULL GROUP BY type, niveau, modele ORDER BY n DESC", d),
      gens: $.tous('SELECT c.mail, c.credits, c.bloque, c.cree_le AS le, (SELECT COUNT(*) FROM creations WHERE compte = c.id) AS n FROM comptes c WHERE c.mail IS NOT NULL ORDER BY c.vu_le DESC LIMIT 60'),
      soucis: $.tous("SELECT id, type, recette, niveau, message, cree_le AS le FROM creations WHERE (statut = 'echec' OR rendu = 1) AND credits > 0 AND cree_le > ? ORDER BY cree_le DESC LIMIT 25", d), codes: $.tous('SELECT fin, credits, note, cree_le AS le, pris_le AS pris FROM bons ORDER BY cree_le DESC, fin LIMIT 60'), veille: veille.etat() };
  }

  // ── Routes ────────────────────────────────────────────────────────────────────────────
  const ROUTES = {
    'GET /sante': () => ({ ok: true, moteur: pret() && !atelier.panne }),
    'GET /config': () => ({ pret: pret(), moyens: { da: paiement.pret('da'), eur: paiement.pret('eur') }, bienvenue, prive }),
    'POST /code': async ({ d, ip }) => {
      const mail = mailDe(d.mail); limiter(`code-ip ${ip}`, 20, H); if (prive && !LES_ADMINS.has(mail)) refuser(403, `${MARQUE.nom} est en essai privé : seule l’équipe peut entrer pour l’instant.`); limiter(`code ${mail}`, 4, H); const code = String(randomInt(0, 1e6)).padStart(6, '0');
      $.faire('INSERT INTO codes VALUES (?, ?, 0, ?) ON CONFLICT DO UPDATE SET code = excluded.code, essais = 0, expire = excluded.expire', mail, sceau('code', `${mail}|${code}`), maintenant() + 10 * MIN);
      try { await ecrire(mail, `${code.slice(0, 3)} ${code.slice(3)}, ton code ${MARQUE.nom}`, `Ton code : ${code.slice(0, 3)} ${code.slice(3)}\nIl marche dix minutes. Si tu n’as rien demandé, ignore ce message.`); } catch (e) { console.error(e.message); refuser(502, 'L’e-mail n’est pas parti. Vérifie l’adresse et réessaie.'); } return { ok: true };
    },
    'POST /entrer': ({ d, ip, res }) => {
      const mail = mailDe(d.mail), code = texte(d.code, 12).replace(/\D/g, ''), t = maintenant(); limiter(`entrer ${ip}`, 40, H);
      const r = $.un('SELECT * FROM codes WHERE mail = ? AND expire > ?', mail, t); if (!r) refuser(400, 'Ce code a expiré. Demande-en un autre.'); if (r.essais >= 5) refuser(429, 'Trop d’essais. Demande un autre code.');
      if (!timingSafeEqual(Buffer.from(r.code), Buffer.from(sceau('code', `${mail}|${code}`)))) { $.faire('UPDATE codes SET essais = essais + 1 WHERE mail = ?', mail); refuser(400, 'Ce n’est pas le bon code.'); }
      const j = randomBytes(32).toString('base64url'); let offert = 0;
      $.ensemble(() => {
        $.faire('DELETE FROM codes WHERE mail = ?', mail); let c = $.un('SELECT * FROM comptes WHERE mail = ?', mail);
        if (!c) {
          c = { id: nouvelId() }; const b = memeBoite(mail), e = sceau('bienvenue', b); $.faire('INSERT INTO comptes (id, mail, unique_a, cree_le, vu_le) VALUES (?, ?, ?, ?, ?)', c.id, mail, e, t, t);
          let trop = false; try { limiter(`bienvenue ${ip}`, 4, JOUR); } catch { trop = true; } // une classe derrière la même box : quatre bienvenues par jour
          if (bienvenue && !trop && $.faire('INSERT OR IGNORE INTO bienvenus VALUES (?, ?)', e, t).changes) crediter(c.id, (offert = bienvenue), 'bienvenue', c.id);
        }
        $.faire('INSERT INTO sessions VALUES (?, ?, ?)', sceau('session', j), c.id, t + SESSION); $.faire('UPDATE comptes SET vu_le = ? WHERE id = ?', t, c.id);
      });
      res.setHeader('Set-Cookie', cookie(j, SESSION / 1000)); return { ...moi($.un('SELECT * FROM comptes WHERE mail = ?', mail)), offert };
    },
    'POST /sortir': ({ req, res }) => { const j = jeton(req); if (j) $.faire('DELETE FROM sessions WHERE jeton = ?', sceau('session', j)); res.setHeader('Set-Cookie', cookie('', 0)); return { ok: true }; },
    'GET /moi': ({ req }) => { const c = compte(req); return c ? moi(c) : { mail: null }; },
    'GET /mouvements': ({ req }) => ({ lignes: $.tous('SELECT n, quoi, le FROM mouvements WHERE compte = ? ORDER BY id DESC LIMIT 60', exiger(req).id) }),
    // Effacer son compte : photos et créations partent tout de suite, les paiements restent sans nom (comptabilité).
    'DELETE /compte': async ({ req, res }) => {
      const c = exiger(req); if ($.un("SELECT 1 FROM creations WHERE compte = ? AND statut IN ('attente', 'envoye', 'controle')", c.id)) refuser(409, 'Une création est en cours. Attends qu’elle se termine.');
      await vider($.tous('SELECT id, essai FROM creations WHERE compte = ?', c.id), $.tous('SELECT id, type FROM photos WHERE compte = ?', c.id));
      $.ensemble(() => { for (const x of ['sessions', 'creations', 'photos']) $.faire(`DELETE FROM ${x} WHERE compte = ?`, c.id); $.faire('UPDATE comptes SET mail = NULL, credits = 0 WHERE id = ?', c.id); }); res.setHeader('Set-Cookie', cookie('', 0)); return { ok: true };
    },
    // Photos et vidéo modèle : le fichier brut, son type est relu dans ses octets
    'POST /photos': async ({ req, brut }) => { const c = exiger(req); limiter(`photos ${c.id}`, 120, H); const type = typeDe(brut); if (!['jpg', 'png', 'webp'].includes(type)) refuser(415, 'Envoie une photo JPG, PNG ou WebP.'); const id = nouvelId(); await writeFile(join(dossier, `${id}.${type}`), brut); $.faire('INSERT INTO photos VALUES (?, ?, ?, ?, ?)', id, c.id, type, brut.length, maintenant()); return { id }; },
    'POST /modele': async ({ req, brut }) => { const c = exiger(req); pretAPenser(c); limiter(`modele ${c.id}`, 8, H); if (typeDe(brut) !== 'mp4') refuser(415, 'Envoie une vidéo MP4 ou MOV.'); return { plan: await regard.lireVideo(enUri(brut, 'mp4')) }; },
    'POST /lire': async ({ req, d }) => { const c = exiger(req); pretAPenser(c); limiter(`lire ${c.id}`, 40, H); return regard.lire(await uris(mesPhotos(c, d.photos).slice(0, 4))); },
    'POST /ecrire': async ({ req, d }) => {
      const c = exiger(req); pretAPenser(c); limiter(`ecrire ${c.id}`, 40, H); if (demandeUnePersonne(d.idee)) refuser(400, `${MARQUE.nom} ne crée ni avatar ni personne. Reformule sans la personne.`);
      return { texte: await regard.ecrire({ quoi: ['voix', 'image', 'video'].includes(d.quoi) ? d.quoi : 'video', langue: texte(d.langue, 4), duree: entier(d.duree, 4, 30, 10), nom: texte(d.nom, 80), fiche: texte(d.fiche, 900), avantages: texte(d.avantages, 400), idee: texte(d.idee, 1500) }) };
    },
    'POST /creer': ({ req, d }) => { const c = exiger(req); limiter(`creer ${c.id}`, 200, H); return creer(c, d); },
    'GET /creations': ({ req, q }) => { const c = exiger(req), av = entier(q.get('avant') || 9e15, 1, 9e15, 9e15); return { ...moi(c), creations: $.tous("SELECT * FROM creations WHERE compte = ? AND cree_le < ? AND json_extract(reglages, '$.banc') IS NULL ORDER BY cree_le DESC LIMIT 40", c.id, av).map(montrer) }; },
    'GET /etat': ({ req, q }) => { const c = exiger(req); return { credits: c.credits, creations: String(q.get('ids') || '').split(',').slice(0, 20).map((id) => $.un('SELECT * FROM creations WHERE id = ? AND compte = ?', id, c.id)).filter(Boolean).map(montrer) }; },
    'POST /effacer': async ({ req, d }) => { const c = exiger(req), x = $.un("SELECT * FROM creations WHERE id = ? AND compte = ? AND statut IN ('fini', 'echec')", texte(d.id, 40), c.id) || refuser(404, 'Cette création n’existe plus.'); await vider([x], []); $.faire('DELETE FROM creations WHERE id = ?', x.id); return { ok: true }; },
    // Une image réussie devient la photo de départ d'une vidéo
    'POST /reprendre': async ({ req, d }) => { const c = exiger(req), x = $.un("SELECT * FROM creations WHERE id = ? AND compte = ? AND type = 'image' AND statut = 'fini'", texte(d.id, 40), c.id) || refuser(404, 'Cette image n’existe plus.'), type = x.fichier.split('.').at(-1), id = nouvelId(); await copyFile(join(dossier, x.fichier), join(dossier, `${id}.${type}`)); $.faire('INSERT INTO photos VALUES (?, ?, ?, ?, ?)', id, c.id, type, 0, maintenant()); return { id, url: `/api/fichier/${x.fichier}` }; },
    'POST /payer': async ({ req, d }) => {
      const c = exiger(req), p = PACKS.find((x) => x.id === d.pack) || refuser(400, 'Choisis un pack.'), monnaie = d.moyen === 'carte' ? 'eur' : 'da', moyen = monnaie === 'eur' ? 'carte' : d.moyen === 'cib' ? 'cib' : 'edahabia'; limiter(`payer ${c.id}`, 15, H); if (!paiement.pret(monnaie)) refuser(503, 'Ce moyen de paiement n’est pas encore ouvert.');
      const a = { id: nouvelId(), monnaie, montant: p[monnaie], moyen, cle: p.id }; $.faire("INSERT INTO achats (id, compte, pack, credits, monnaie, montant, moyen, statut, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?, 'attente', ?)", a.id, c.id, p.id, p.credits, monnaie, a.montant, moyen, maintenant());
      try { const o = await paiement.ouvrir(a, { nom: `${MARQUE.nom}, pack ${p.nom}, ${p.credits} crédits`, mail: c.mail, adresse }); $.faire('UPDATE achats SET ref = ? WHERE id = ?', o.ref, a.id); return { url: o.url }; } catch (e) { console.error(e.message); $.faire("UPDATE achats SET statut = 'echec' WHERE id = ?", a.id); refuser(502, 'La page de paiement ne s’ouvre pas. Rien n’a été débité, réessaie.'); }
    },
    'POST /recharger': ({ req, d, ip }) => {
      const c = exiger(req); limiter(`bon ${c.id}`, 12, H); limiter(`bon-ip ${ip}`, 40, H); const code = texte(d.code, 30).toUpperCase().replace(/[^A-Z0-9]/g, ''), e = sceau('bon', code), b = $.un('SELECT * FROM bons WHERE empreinte = ?', e);
      if (!b) refuser(404, 'Ce code n’existe pas. Vérifie chaque signe.'); if (b.pris_le) refuser(409, 'Ce code a déjà servi.');
      $.ensemble(() => { if (!$.faire('UPDATE bons SET compte = ?, pris_le = ? WHERE empreinte = ? AND pris_le IS NULL', c.id, maintenant(), e).changes) refuser(409, 'Ce code a déjà servi.'); crediter(c.id, b.credits, 'bon', e.slice(0, 24)); }); return { ...moi(c), ajoute: b.credits };
    },
    'GET /gestion': ({ req }) => { admin(req); return gestion(); },
    'POST /gestion/crediter': ({ req, d }) => { admin(req); const c = $.un('SELECT * FROM comptes WHERE mail = ?', mailDe(d.mail)) || refuser(404, 'Cette personne doit d’abord se connecter une fois.'), n = entier(d.credits, -1e5, 1e5, 0); if (!n) refuser(400, 'Combien de crédits ?'); if (c.credits + n < 0) refuser(400, `Ce compte n’a que ${c.credits} crédits.`); $.ensemble(() => crediter(c.id, n, 'cadeau')); return gestion(); },
    'POST /gestion/bloquer': ({ req, d }) => { admin(req); $.faire('UPDATE comptes SET bloque = ? WHERE mail = ?', d.bloque ? 1 : 0, mailDe(d.mail)); return gestion(); },
    // Modèles : chercher les nouveautés, en essayer une à côté du modèle actuel, la mettre en service, revenir en arrière
    'POST /gestion/veille': async ({ req }) => { admin(req); limiter('veille', 10, H); await veille.passer({ force: true }); return gestion(); },
    'POST /gestion/essayer': ({ req, d }) => {
      const c = admin(req), { type, niveau, id } = leModele(d), photos = mesPhotos(c, [d.photo]), t = maintenant(); if (!pret()) refuser(503, 'La génération n’est pas encore branchée.');
      const actuel = veille.voies(type, niveau).find((v) => v.chez === 'openrouter').id, dejaVu = (m) => $.un("SELECT 1 FROM creations WHERE modele = ? AND niveau = ? AND type = ? AND json_extract(reglages, '$.banc') IS NOT NULL AND json_extract(reglages, '$.photos[0]') = ? AND statut != 'echec'", m, niveau, type, photos[0]);
      if ($.un("SELECT COUNT(*) AS n FROM creations WHERE json_extract(reglages, '$.banc') IS NOT NULL AND statut IN ('attente', 'envoye', 'controle')").n > 5) refuser(429, 'Des essais tournent déjà. Attends qu’ils se terminent.');
      [id, ...(actuel !== id && !dejaVu(actuel) ? [actuel] : [])].forEach((m, i) => { const r = { photos, fiche: texte(d.fiche, 900), son: 'ambiance', langue: 'fr', mains: false, banc: { id: m } };
        $.faire("INSERT INTO creations (id, compte, type, recette, niveau, format, duree, credits, statut, reglages, prompt, modele, cree_le) VALUES (?, ?, ?, 'studio', ?, ?, ?, 0, 'attente', ?, '', ?, ?)", nouvelId(), c.id, type, niveau, type === 'video' ? '9:16' : '4:5', type === 'video' ? 5 : 0, JSON.stringify(r), m, t - i); }); return gestion();
    },
    'POST /gestion/activer': ({ req, d }) => { admin(req); const { type, niveau, id } = leModele(d), non = veille.empeche(type, niveau, id); if (non) refuser(400, non); veille.activer(type, niveau, id); return gestion(); },
    'POST /gestion/revenir': ({ req, d }) => { admin(req); if (!NIVEAUX[d.type]?.[d.niveau]) refuser(400, 'Quel niveau ?'); veille.revenir(d.type, d.niveau); return gestion(); },
    'POST /gestion/ecarter': ({ req, d }) => { admin(req); veille.ecarter(texte(d.id, 120)); return gestion(); },
    // Codes de recharge à vendre à la main (BaridiMob, CCP, en classe). Ils s'affichent une seule fois.
    'POST /gestion/codes': ({ req, d }) => {
      admin(req); const nombre = entier(d.nombre, 1, 200, 1), credits = entier(d.credits, 10, 1e5, 0) || refuser(400, 'Combien de crédits par code ?'), codes = [];
      $.ensemble(() => { for (let i = 0; i < nombre; i++) { const s = Array.from({ length: 12 }, () => SIGNES[randomInt(SIGNES.length)]).join(''); $.faire('INSERT INTO bons (empreinte, fin, credits, note, cree_le) VALUES (?, ?, ?, ?, ?)', sceau('bon', s), s.slice(-4), credits, texte(d.note, 60), maintenant()); codes.push(s.match(/.{4}/g).join('-')); } }); return { nouveaux: codes, ...gestion() };
    },
  };
  const BRUTS = { 'POST /photos': 9e6, 'POST /modele': 14e6 };

  async function corps(req, max) { if (Number(req.headers['content-length']) > max) refuser(413, 'Ce fichier est trop lourd.'); const l = []; let n = 0; for await (const b of req) { n += b.length; if (n > max) refuser(413, 'Ce fichier est trop lourd.'); l.push(b); } return Buffer.concat(l); }
  async function api(req, res, url) {
    const chemin = url.pathname.slice(4), nom = `${req.method} ${chemin}`, ip = (proxy && String(req.headers['x-forwarded-for'] || '').split(',').at(-1).trim()) || req.socket.remoteAddress;
    if (nom === 'POST /chargily' || nom === 'POST /stripe') {
      const b = (await corps(req, 2e5)).toString('utf8'), p = chemin === '/stripe' ? paiement.lireStripe(b, req.headers['stripe-signature'], maintenant()) : paiement.lireChargily(b, req.headers.signature); if (!p) refuser(403, 'Signature refusée.'); encaisser(p, chemin.slice(1)); return { ok: true };
    }
    const f = ROUTES[nom]; if (!f) refuser(404, 'Rien à cette adresse.'); let d = {}, brut;
    if (req.method !== 'GET') { // seul le site lui-même peut faire agir quelqu'un
      if (req.headers.origin && new URL(req.headers.origin).host !== (sur ? hoteAttendu : req.headers.host)) refuser(403, 'Origine refusée.');
      if (BRUTS[nom]) { if (!/^(image|video)\//.test(req.headers['content-type'] || '')) refuser(415, 'Format refusé.'); exiger(req); brut = await corps(req, BRUTS[nom]); }
      else if (req.method === 'POST') { if (!String(req.headers['content-type']).startsWith('application/json')) refuser(415, 'Format refusé.'); try { d = JSON.parse((await corps(req, 1e5)).toString('utf8') || '{}'); } catch (e) { if (e instanceof Refus) throw e; refuser(400, 'Message illisible.'); } if (!d || typeof d !== 'object' || Array.isArray(d)) refuser(400, 'Message illisible.'); }
    }
    try { return await f({ req, res, d, ip, brut, q: url.searchParams }); } catch (e) { if (e instanceof Refus || e.code) throw e; console.error(nom, e.message); refuser(502, 'L’assistant ne répond pas. Réessaie dans un instant.'); }
  }

  // ── Fichiers ──────────────────────────────────────────────────────────────────────────
  function morceaux(req, res, f, taille) { // les iPhone lisent les vidéos par morceaux
    res.setHeader('Accept-Ranges', 'bytes'); const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || ''); let a = 0, z = taille - 1;
    if (r && (r[1] || r[2])) { if (r[1]) { a = Number(r[1]); if (r[2]) z = Math.min(z, Number(r[2])); } else a = Math.max(0, taille - Number(r[2])); if (a > z) { res.writeHead(416, { 'Content-Range': `bytes */${taille}` }); return res.end(); } res.statusCode = 206; res.setHeader('Content-Range', `bytes ${a}-${z}/${taille}`); }
    res.setHeader('Content-Length', z - a + 1); if (req.method === 'HEAD') return res.end(); createReadStream(f, { start: a, end: z }).on('error', () => res.destroy()).pipe(res);
  }
  async function creation(req, res, url) {
    const m = /^\/api\/fichier\/(([\w-]{16})-\d(?:-vue)?\.(\w+))$/.exec(url.pathname), c = exiger(req), x = m && $.un('SELECT * FROM creations WHERE id = ?', m[2]); if (!x || (x.compte !== c.id && !estAdmin(c)) || ![x.fichier, x.apercu].includes(m[1])) refuser(404, 'Ce fichier n’existe plus.');
    const f = join(dossier, m[1]), s = await stat(f).catch(() => null); if (!s) refuser(404, 'Ce fichier n’existe plus.');
    res.setHeader('Content-Type', MIME[m[3]]); res.setHeader('Cache-Control', 'private, max-age=604800, immutable'); if (url.searchParams.has('garder')) res.setHeader('Content-Disposition', `attachment; filename="${x.type}-${x.recette}-${x.format.replace(':', 'x')}.${m[3]}"`); morceaux(req, res, f, s.size);
  }
  // Sur le vrai site, les phrases « démonstration » disparaissent, les adresses et le nom deviennent ceux du propriétaire (et l'explication du nom s'en va si le nom change).
  const vraie = (h) => h.replace(/<!--demo-->[\s\S]*?<!--\/demo-->/g, '').replace(/<!--nom-->[\s\S]*?<!--\/nom-->/g, (m) => (MARQUE.nom === 'Filmini' ? m : '')).replaceAll(DEMO, `${adresse}/`).replaceAll('فيلميني', MARQUE.arabe).replaceAll('Filmini', MARQUE.nom);
  async function fichier(req, res, url) {
    let p; try { p = decodeURIComponent(url.pathname); } catch { refuser(400, 'Adresse illisible.'); }
    const envoyer = (x, type) => { const b = Buffer.from(x), e = `"${createHash('sha1').update(b).digest('base64url')}"`; res.setHeader('Content-Type', type); res.setHeader('Cache-Control', 'no-cache'); res.setHeader('ETag', e); if (req.headers['if-none-match'] === e) { res.statusCode = 304; return res.end(); } res.setHeader('Content-Length', b.length); res.end(req.method === 'HEAD' ? undefined : b); };
    if (p === '/js/config.js') return envoyer("export const API = '/api';\n", TYPES['.js']);
    if (p.endsWith('/')) p += 'index.html';
    const f = normalize(join(SITE, p)), type = TYPES[extname(f)], s = f.startsWith(SITE) && !p.split('/').some((x) => x.startsWith('.')) && (await stat(f).catch(() => null)); if (s && s.isDirectory()) { res.writeHead(301, { Location: `${url.pathname}/` }); return res.end(); }
    if (!s || !type) { res.statusCode = 404; return envoyer(`<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page introuvable</title><link rel="stylesheet" href="/css/theme.css"><main class="perdu"><h1>Rien à cette adresse.</h1><p><a class="bouton" href="/">Retour à l’accueil</a></p></main></html>`, TYPES['.html']); }
    if (type.startsWith('text/html')) return envoyer(vraie(await readFile(f, 'utf8')), type); if (/text|manifest|json/.test(type)) return envoyer(await readFile(f), type);
    res.setHeader('Content-Type', type); res.setHeader('Cache-Control', 'public, max-age=604800'); morceaux(req, res, f, s.size);
  }

  const serveur = createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin'); res.setHeader('Content-Security-Policy', "frame-ancestors 'none'"); if (sur) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
    try {
      const url = new URL(req.url, 'http://x'), lecture = req.method === 'GET' || req.method === 'HEAD';
      if (!url.pathname.startsWith('/api/')) { if (!lecture) refuser(405, 'Non.'); return await fichier(req, res, url); }
      if (lecture && url.pathname.startsWith('/api/fichier/')) return await creation(req, res, url);
      const d = await api(req, res, url); res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(d));
    } catch (e) {
      if (!(e instanceof Refus)) console.error(e); if (res.headersSent) return res.destroy();
      res.statusCode = e instanceof Refus ? e.statut : 500; if (!req.complete) res.setHeader('Connection', 'close'); res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify({ ...(e.plus || {}), message: e instanceof Refus ? e.message : 'Le serveur a un problème. Réessaie dans un instant.' }));
    }
  });
  serveur.atelier = atelier; serveur.veille = veille;
  // Chaque heure : codes et sessions périmés, créations et photos trop vieilles.
  serveur.menage = async () => {
    const t = maintenant(), vieux = t - MARQUE.garde * JOUR; $.faire('DELETE FROM codes WHERE expire < ?', t); $.faire('DELETE FROM sessions WHERE expire < ?', t); $.faire("UPDATE achats SET statut = 'echec' WHERE statut = 'attente' AND cree_le < ?", t - 3 * JOUR); for (const [k, f] of freins) if (f.fin < t) freins.delete(k);
    const l = $.tous("SELECT id, essai FROM creations WHERE cree_le < ? AND statut IN ('fini', 'echec') AND (fichier IS NOT NULL OR apercu IS NOT NULL)", vieux), p = $.tous('SELECT id, type FROM photos WHERE cree_le < ?', vieux); await vider(l, p);
    for (const c of l) $.faire("UPDATE creations SET fichier = NULL, apercu = NULL, message = 'Fichier effacé après sa durée de garde.' WHERE id = ?", c.id); for (const x of p) $.faire('DELETE FROM photos WHERE id = ?', x.id);
  };
  return serveur;
}

// ── Lancement ─────────────────────────────────────────────────────────────────────────────
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const v = process.env, prod = v.NODE_ENV === 'production', port = Number(v.PORT || 8795), donnees = resolve(v.FILMINI_DONNEES || 'donnees'); mkdirSync(donnees, { recursive: true });
  if (prod && !(v.FILMINI_ADRESSE || '').startsWith('https://')) throw new Error('En production, FILMINI_ADRESSE doit commencer par https://');
  // Sans clé Resend, aucun e-mail ne part. En production, le site s'ouvre alors en essai privé : seules les adresses de FILMINI_ADMINS entrent, avec un code lu dans le journal du serveur.
  const prive = prod && !v.RESEND_CLE; if (prive && !(v.FILMINI_ADMINS || '').trim()) throw new Error('Sans RESEND_CLE, FILMINI_ADMINS est obligatoire : ce sont les seules adresses qui peuvent entrer.'); if (prive) console.warn('Essai privé : pas de clé Resend. Seules les adresses de FILMINI_ADMINS peuvent entrer ; leur code s’affiche dans ce journal.');
  const cleOr = (v.OPENROUTER_CLE || '').trim().replace(/^Bearer\s+/i, ''), cleFal = (v.FAL_CLE || '').trim().replace(/^Key\s+/i, '');
  if (!cleOr) console.warn('OPENROUTER_CLE est vide : aucune création ne marchera tant qu’un fournisseur n’est pas branché.'); else if (!cleOr.startsWith('sk-or-')) console.warn('OPENROUTER_CLE ne ressemble pas à une clé OpenRouter : elle commence par sk-or-.');
  if (cleFal && !/^[^:\s]+:[^:\s]+$/.test(cleFal)) console.warn('FAL_CLE est incomplète : fal.ai attend identifiant:secret, en un seul morceau. Le secours ne marchera pas.');
  const base = new Base(join(donnees, 'filmini.db')), s = creerServeur({ base, secret: v.FILMINI_SECRET, dossier: join(donnees, 'fichiers'), sources: { openrouter: new OpenRouter({ cle: cleOr }), fal: new Fal({ cle: cleFal }) }, adresse: (v.FILMINI_ADRESSE || `http://127.0.0.1:${port}`).replace(/\/$/, ''), proxy: v.PROXY === '1', admins: (v.FILMINI_ADMINS || '').split(',').map((x) => x.trim()).filter(Boolean), prive, ...(prive ? { bienvenue: 2000 } : v.FILMINI_BIENVENUE ? { bienvenue: Number(v.FILMINI_BIENVENUE) } : {}), // 2 000 crédits coûtent environ 10 $ de fournisseur
    courriel: courrier({ cle: v.RESEND_CLE, ...(v.COURRIEL_DE ? { de: v.COURRIEL_DE } : {}) }), paiement: new Paiement({ chargily: v.CHARGILY_CLE, stripe: v.STRIPE_CLE, stripeSignature: v.STRIPE_SIGNATURE }) });
  const regarder = () => s.veille.passer().catch((e) => console.error('veille', e.message));
  const menage = async () => { regarder(); try { await s.menage(); base.sauver(new Date().getDay()); } catch (e) { console.error(e); } }; menage(); setInterval(menage, H).unref(); setInterval(() => s.atelier.tour().catch((e) => console.error(e)), 1000).unref();
  s.listen(port, v.HOTE || '127.0.0.1', () => console.log(`${MARQUE.nom} est ouvert : http://${v.HOTE || '127.0.0.1'}:${port}/`));
  for (const x of ['SIGINT', 'SIGTERM']) process.on(x, () => { s.close(() => { base.fermer(); process.exit(0); }); s.closeAllConnections?.(); });
}

// Serveur de Batima : l'API et, au même endroit, le site et l'application. Node 22 et ffmpeg, aucune dépendance npm.
// Lancer :  BATIMA_SECRET=… node serveur.mjs      (voir README.md)
import { createServer } from 'node:http';
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { LANGUES, NIVEAUX, REGLES, RUBRIQUES, duree, lecons, slug, verifierCours } from '../../sites/batima/js/regles.js';
import { EXEMPLES } from '../../sites/batima/js/exemples.js';
import { Base } from './base.mjs';
import { bornes, calcule, jourDe, lAbo, moisDe, plusMois } from './paie.mjs';
import { Paiement } from './paiement.mjs';
import { courrier } from './courriel.mjs';
import { MORCEAU, TAILLE_MAX, Videos } from './videos.mjs';

const SITE = fileURLToPath(new URL('../../sites/batima/', import.meta.url));
const DEMO = 'https://demos.bornzstudio.com/batima/';
const MIN = 6e4, H = 36e5, JOUR = 864e5, SESSION = 180 * JOUR, RENDRE = 7 * JOUR, PREAVIS = 30 * JOUR;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp4': 'video/mp4', '.vtt': 'text/vtt; charset=utf-8', '.webmanifest': 'application/manifest+json' };

class Refus extends Error { constructor(statut, message, code) { super(message); this.statut = statut; this.code = code; } }
const refuser = (statut, message, code) => { throw new Refus(statut, message, code); };
const texte = (v, max) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max);
const entier = (v, min, max, defaut) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : defaut; };
const date = (t) => new Date(t + H).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const moisEcrit = (m) => new Date(`${m}-15T12:00Z`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const nombre = (n) => Math.round(n).toLocaleString('fr-FR').replace(/\s/g, ' ');
const prix = (a) => (a.monnaie === 'eur' ? `${a.montant} €` : `${nombre(a.montant)} DA`);
const nouvelId = () => randomBytes(12).toString('base64url');
const seul = (o, k) => (Object.hasOwn(o, k) ? k : null);

export function creerServeur({ base = new Base(), dossier, secret, courriel = courrier(), paiement = new Paiement(), admins = [], adresse = 'http://127.0.0.1:8791', exemples = true, proxy = false, maintenant = () => Date.now() }) {
  if (!secret || secret.length < 32) throw new Error('BATIMA_SECRET doit faire au moins 32 caractères.');
  if (!dossier) throw new Error('Il faut un dossier pour les vidéos (BATIMA_VIDEOS).');
  const $ = base, sceau = (usage, x) => createHmac('sha256', secret).update(`${usage}|${x}`).digest('hex'), IMAGES = join(dossier, 'images'); mkdirSync(IMAGES, { recursive: true });
  const LES_ADMINS = new Set(admins.map((m) => m.toLowerCase())), sur = adresse.startsWith('https:'), hoteAttendu = new URL(adresse).host, EX = exemples ? EXEMPLES : [];
  const ecrire = (a, sujet, t) => courriel({ a, sujet, texte: `${t}\n\nBatima\n${adresse}` });
  const discret = (...x) => ecrire(...x).catch((e) => console.error('e-mail non parti :', e.message));
  const auxAdmins = (sujet, t) => { for (const m of LES_ADMINS) discret(m, sujet, t); };
  const adresseDe = (id) => $.un('SELECT courriel FROM comptes WHERE id = ?', id)?.courriel;
  const videos = new Videos({ base, dossier, maintenant, prevenir: (v) => { if (v.statut === 'echec' && adresseDe(v.auteur)) discret(adresseDe(v.auteur), 'Une vidéo à renvoyer', `« ${v.nom} » n’a pas pu être préparée.\n${v.erreur}\n\n${adresse}/studio/#/cours/${v.cours}`); } });

  // ── Freins : trop d'essais, on attend ─────────────────────────────────────────────────
  const freins = new Map();
  const limiter = (quoi, max, dure) => { const t = maintenant(); let f = freins.get(quoi); if (!f || f.fin <= t) freins.set(quoi, (f = { n: 0, fin: t + dure })); if (++f.n > max) refuser(429, 'Trop d’essais. Attends un peu, puis recommence.'); };

  // ── Qui est là ────────────────────────────────────────────────────────────────────────
  const jeton = (req) => /(?:^|;\s*)batima=([\w-]{20,})/.exec(req.headers.cookie || '')?.[1];
  const compte = (req) => { const j = jeton(req); return (j && $.un('SELECT c.* FROM sessions s JOIN comptes c ON c.id = s.compte WHERE s.jeton = ? AND s.expire > ? AND c.courriel IS NOT NULL', sceau('session', j), maintenant())) || null; };
  const exiger = (req) => compte(req) || refuser(401, 'Connecte-toi d’abord.', 'entrer');
  const estAdmin = (c) => !!c && LES_ADMINS.has(c.courriel);
  const admin = (req) => { const c = exiger(req); if (!estAdmin(c)) refuser(403, 'Réservé à l’équipe.'); return c; };
  const formateur = (id) => $.un('SELECT * FROM formateurs WHERE compte = ?', id);
  const exigerFormateur = (req) => { const c = exiger(req); c.formateur = formateur(c.id) || refuser(403, 'Ouvre d’abord ton espace formateur.'); return c; };
  const cookie = (v, age) => `batima=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${sur ? '; Secure' : ''}`;

  // ── Abonnements ───────────────────────────────────────────────────────────────────────
  const abonne = (id, t = maintenant()) => !!$.un("SELECT 1 FROM achats WHERE compte = ? AND statut IN ('paye', 'offert') AND debut <= ? AND fin > ?", id, t, t);
  const finDe = (id) => $.un("SELECT MAX(fin) AS f FROM achats WHERE compte = ? AND statut IN ('paye', 'offert')", id).f || 0;
  function donner(a, statut) { // la durée s'ajoute après l'abonnement en cours
    const t = maintenant(), debut = Math.max(t, finDe(a.compte)), fin = plusMois(debut, lAbo(a.abo).duree);
    const premiere = statut === 'paye' && !$.un("SELECT 1 FROM achats WHERE compte = ? AND statut IN ('paye', 'rendu', 'a_rendre') AND id <> ?", a.compte, a.id) ? 1 : 0;
    $.faire('UPDATE achats SET statut = ?, paye_le = ?, debut = ?, fin = ?, premiere = ? WHERE id = ?', statut, t, debut, fin, premiere, a.id); return { debut, fin };
  }
  function encaisser(p, moyen) {
    const a = (p.ref && $.un('SELECT * FROM achats WHERE ref = ?', String(p.ref))) || (p.achat && $.un('SELECT * FROM achats WHERE id = ?', String(p.achat)));
    if (!a || (moyen === 'stripe') !== (a.monnaie === 'eur')) { console.error('paiement inconnu', moyen, p.ref); return; }
    if (p.etat === 'echec') { $.faire("UPDATE achats SET statut = 'echec' WHERE id = ? AND statut = 'attente'", a.id); return; }
    if (p.etat !== 'paye' || !['attente', 'echec'].includes(a.statut)) return; // déjà traité : les prestataires répètent leurs messages
    if (p.montant !== a.montant || p.monnaie !== a.monnaie) { console.error('montant inattendu', a.id, p.montant, p.monnaie); auxAdmins('Un paiement ne correspond pas', `Achat ${a.id} : attendu ${prix(a)}, reçu ${p.montant} ${p.monnaie}. L’abonnement n’a pas été ouvert.`); return; }
    const { fin } = $.ensemble(() => { $.faire('UPDATE achats SET paiement = ? WHERE id = ?', p.paiement ? String(p.paiement) : null, a.id); return donner(a, 'paye'); }), m = adresseDe(a.compte);
    if (m) discret(m, 'Ton abonnement est ouvert', `${lAbo(a.abo).nom}, ${prix(a)} payés le ${date(maintenant())}.\nTous les cours sont ouverts jusqu’au ${date(fin)}. Rien ne se renouvelle tout seul.\n\nTu as sept jours pour changer d’avis et être remboursé : ${adresse}/app/#/moi\nNuméro d’achat : ${a.id}`);
  }

  // ── Les cours ─────────────────────────────────────────────────────────────────────────
  const image = (id) => (/^i-[\w-]+\.(webp|jpg|png)$/.test(id) ? join(IMAGES, id) : null);
  function rangerImage(v, avant) { // une image arrive dans le texte du cours ; on la range à côté et on garde son adresse
    if (!v) return null; if (v === avant) return v;
    const deja = /^\/api\/image\/([\w-]+(?:\.\w+)?)$/.exec(v)?.[1]; if (deja) return (image(deja) && existsSync(image(deja))) || videos.lire(deja) ? v : null;
    const m = /^data:image\/(?:webp|jpeg|png);base64,([A-Za-z0-9+/=]+)$/.exec(v); if (!m) return null; const b = Buffer.from(m[1], 'base64'); if (b.length > 9e5) refuser(413, 'Cette image est trop lourde.');
    const x = b.subarray(0, 3).toString('hex') === 'ffd8ff' ? 'jpg' : b.subarray(0, 4).toString('hex') === '89504e47' ? 'png' : b.subarray(8, 12).toString() === 'WEBP' ? 'webp' : null; if (!x) return null;
    const n = `i-${createHash('sha256').update(b).digest('base64url').slice(0, 24)}.${x}`; if (!existsSync(join(IMAGES, n))) writeFileSync(join(IMAGES, n), b); return `/api/image/${n}`;
  }
  const liste = (l, n, max) => (Array.isArray(l) ? l : []).slice(0, n).map((x) => texte(x, max));
  function nettoyer(d, avant, auteur) {
    const vus = new Set(), ident = (x) => { if (!/^[\w-]{4,24}$/.test(x) || vus.has(x)) refuser(400, 'Ce cours est abîmé. Recharge la page.'); vus.add(x); return x; };
    return { titre: texte(d.titre, 80) || avant.titre, accroche: texte(d.accroche, 140), description: texte(d.description, 1500), niveau: seul(NIVEAUX, d.niveau) || 'debutant', langue: seul(LANGUES, d.langue) || 'dz', acquis: liste(d.acquis, 8, 120), prerequis: liste(d.prerequis, 8, 120), pourqui: texte(d.pourqui, 140), image: rangerImage(d.image, avant.image),
      sections: (Array.isArray(d.sections) ? d.sections : []).slice(0, 40).map((s) => ({ id: ident(s.id), titre: texte(s.titre, 80), lecons: (Array.isArray(s.lecons) ? s.lecons : []).slice(0, 100).map((l) => ({ id: ident(l.id), titre: texte(l.titre, 90), gratuit: !!l.gratuit, video: $.un('SELECT id FROM videos WHERE id = ? AND auteur = ?', String(l.video || ''), auteur)?.id || null, soustitres: String(l.soustitres || '').startsWith('WEBVTT') ? String(l.soustitres).slice(0, 2e5) : null })) })) };
  }
  const lesVideos = (doc) => lecons(doc).map((l) => l.video).filter(Boolean);
  // Ce que le serveur sait des vidéos (durée, taille, volume, images) est ajouté à la lecture : le navigateur ne peut pas l'inventer.
  function habiller(doc, prive) {
    for (const s of doc.sections) s.lecons = s.lecons.map((l) => {
      const v = l.video && videos.lire(l.video), pret = v?.statut === 'pret';
      return { id: l.id, titre: l.titre, gratuit: l.gratuit, duree: v?.duree || 0, video: prive ? l.video : !!pret, soustitres: prive ? l.soustitres : !!l.soustitres, ...(pret ? { poster: `/api/image/${v.id}`, ...(prive ? { l: v.l, h: v.h, son: v.son, vignettes: [`/api/film/${v.id}`] } : {}) } : {}), ...(prive && v && !pret ? { conversion: v.statut !== 'echec', souci: v.erreur || (v.statut === 'envoi' ? 'L’envoi s’est arrêté. Choisis encore le même fichier : il reprendra où il en était.' : null) } : {}) };
    });
    return doc;
  }
  const enLigne = (r) => !!r.public && !r.retire_le;
  const qui = (id) => { const f = formateur(id); return { slug: f.code, nom: f.nom, metier: f.metier, bio: f.bio, photo: f.photo }; };
  const lesAvis = (id) => $.tous('SELECT a.cours, a.note, a.texte, a.le, c.prenom AS de FROM avis a JOIN comptes c ON c.id = a.compte WHERE a.cours = ? ORDER BY a.le DESC LIMIT 60', id);
  const enTete = (r) => ({ id: r.id, slug: r.slug, cat: r.cat, statut: r.statut, retour: r.retour, maj: r.maj, envoyeLe: r.envoye_le, publieLe: r.publie_le, enLigne: enLigne(r) });
  function montrer(r, { travail = false, prive = false, c } = {}) {
    const doc = habiller(JSON.parse(travail || !r.public ? r.doc : r.public), prive), g = lecons(doc).find((l) => l.gratuit);
    const v = !travail && r.public && lesVideos(JSON.parse(r.public))[0]; return { ...enTete(r), ...doc, boucle: v ? `/api/boucle/${v}` : null, mien: r.auteur === c?.id, avis: lesAvis(r.id), formateur: qui(r.auteur), gratuit: g?.id };
  }
  const montrerExemple = (e) => ({ ...structuredClone(e), image: e.image ? `../videos/${e.image}.webp` : null, boucle: e.boucle ? `../videos/boucle-${e.boucle}.mp4` : null, mien: false, avis: lesAvis(e.id) });
  const resume = (m) => { const l = lecons(m), r = { ...m, lecons: l.length, duree: duree(m), gratuit: l.find((x) => x.gratuit)?.id }; delete r.sections; delete r.retour; return r; };
  const catalogue = (c) => [...$.tous('SELECT * FROM cours WHERE public IS NOT NULL AND retire_le IS NULL ORDER BY publie_le DESC').map((r) => resume(montrer(r, { c }))), ...EX.map((e) => resume(montrerExemple(e)))];
  // Un cours, vu par quelqu'un. Le formateur et l'équipe voient aussi ce qui n'est pas en ligne.
  function trouver(x, c) {
    const e = EX.find((y) => y.id === x || y.slug === x); if (e) return { exemple: e, id: e.id };
    const r = $.un("SELECT * FROM cours WHERE (id = ? OR slug = ?) AND statut <> 'efface'", x, x), dedans = r && (r.auteur === c?.id || estAdmin(c)); if (!r) return null;
    if (dedans) return { r, id: r.id, auteur: r.auteur, dedans };
    return r.public && (!r.retire_le || (r.retire_le > maintenant() && c && $.un('SELECT 1 FROM progres WHERE compte = ? AND cours = ?', c.id, r.id))) ? { r, id: r.id, auteur: r.auteur } : null;
  }
  const absent = () => refuser(404, 'Ce cours n’existe pas ou plus.', 'absent');
  function laLecon(x, id) { // la leçon telle qu'elle est en base, avec la vraie durée
    if (x.exemple) return lecons(x.exemple).find((l) => l.id === id) || absent();
    const l = [x.dedans && x.r.doc, x.r.public].filter(Boolean).flatMap((d) => lecons(JSON.parse(d))).find((y) => y.id === id && y.video) || absent(), v = videos.lire(l.video); return { ...l, duree: v?.duree || 0, statut: v?.statut };
  }
  const leMien = (c, id) => { const r = $.un("SELECT * FROM cours WHERE id = ? AND statut <> 'efface'", String(id || '')); if (!r || r.auteur !== c.id) absent(); return r; };
  const prive = (r) => ({ ...montrer(r, { travail: true, prive: true, c: { id: r.auteur } }), formateur: undefined, avis: undefined });
  const slugLibre = (t, id) => { const s = slug(t); return EXEMPLES.some((e) => e.slug === s) || $.un('SELECT 1 FROM cours WHERE slug = ? AND id <> ?', s, id) ? `${s}-${id.slice(0, 4).toLowerCase().replace(/[^a-z0-9]/g, 'x')}` : s; };
  const lien = (id) => { const e = 1e3 * Math.ceil((maintenant() + 6 * H) / 1e3); return `/api/video/${id}?e=${e}&s=${sceau('video', `${id}|${e}`)}`; };

  // On garde les paiements et les minutes, sans nom ni adresse : la comptabilité et la paie des formateurs en ont besoin.
  function oublier(id) {
    $.ensemble(() => {
      for (const x of ['sessions', 'progres', 'notes', 'questions', 'avis', 'favoris']) $.faire(`DELETE FROM ${x} WHERE compte = ?`, id);
      $.faire("UPDATE comptes SET courriel = NULL, prenom = '' WHERE id = ?", id);
      $.faire("UPDATE cours SET statut = 'efface', public = NULL, doc = '{\"titre\":\"\",\"sections\":[]}', slug = id WHERE auteur = ?", id);
    });
    for (const v of $.tous('SELECT id FROM videos WHERE auteur = ?', id)) videos.effacer(v.id); anonymes();
  }
  // Un formateur parti garde son nom et son numéro de compte ici tant qu'on lui doit de l'argent, puis tout s'efface.
  const anonymes = () => { for (const f of $.tous('SELECT f.compte, f.code FROM formateurs f JOIN comptes c ON c.id = f.compte WHERE c.courriel IS NULL AND f.nom <> ?', 'Compte effacé')) {
    if ($.un('SELECT 1 FROM releves WHERE formateur = ? AND verse_le IS NULL AND (da > 0 OR eur > 0)', f.compte) || $.un('SELECT 1 FROM minutes m JOIN cours c ON c.id = m.cours WHERE c.auteur = ? AND m.payees > 0 AND substr(m.jour, 1, 7) NOT IN (SELECT mois FROM clotures)', f.compte)) continue;
    $.faire("UPDATE formateurs SET nom = 'Compte effacé', metier = '', bio = '', photo = NULL, rib = '', code = compte WHERE compte = ?", f.compte); } };

  function moi(c) {
    const t = maintenant(), a = $.un("SELECT * FROM achats WHERE compte = ? AND statut IN ('paye', 'offert') AND fin > ? ORDER BY fin DESC LIMIT 1", c.id, t), der = $.un('SELECT statut, cree_le FROM achats WHERE compte = ? ORDER BY cree_le DESC, rowid DESC LIMIT 1', c.id), f = formateur(c.id);
    return { prenom: c.prenom, courriel: c.courriel, depuis: c.cree_le, abo: a ? { id: a.abo, depuis: a.statut === 'paye' ? a.paye_le : 0, fin: a.fin } : null, abonne: abonne(c.id, t), attente: der?.statut === 'attente' && t - der.cree_le < H, equipe: estAdmin(c), exemple: false,
      formateur: f ? { nom: f.nom, metier: f.metier, bio: f.bio, code: f.code, photo: f.photo, rib: f.rib } : null };
  }
  const question = (q) => ({ id: q.id, cours: q.cours, lecon: q.lecon, t: q.t, texte: q.texte, le: q.le, de: q.prenom || 'Quelqu’un', reponse: q.reponse || undefined, reponduLe: q.repondu_le || undefined });

  // ── L'argent des formateurs ───────────────────────────────────────────────────────────
  // Le plus vieux mois pas encore arrêté. On attend le 9 du mois suivant : d'ici là, un abonnement peut encore être remboursé.
  function aArreter(t) {
    const p = $.un('SELECT MIN(paye_le) AS t FROM achats WHERE paye_le IS NOT NULL').t; if (!p) return null;
    const der = $.un('SELECT MAX(mois) AS m FROM clotures').m, mois = der ? moisDe(bornes(der)[1]) : moisDe(p); return mois < moisDe(t) && t >= bornes(mois)[1] + 8 * JOUR ? mois : null;
  }
  function arreter() {
    for (let mois; (mois = aArreter(maintenant()));) {
      const c = calcule($, mois); $.ensemble(() => { $.faire('INSERT INTO clotures VALUES (?, ?)', mois, maintenant()); for (const [f, x] of Object.entries(c.formateurs)) $.faire('INSERT INTO releves (mois, formateur, da, eur, secondes, amenes) VALUES (?, ?, ?, ?, ?, ?)', mois, f, Math.round(x.da), Math.round(x.eur * 100) / 100, x.secondes, x.amenes); });
      auxAdmins(`Le mois de ${moisEcrit(mois)} est arrêté`, `À verser demain : ${aVerser().map((v) => `\n${v.nom} : ${nombre(v.da)} DA${v.eur ? ` et ${v.eur} €` : ''}`).join('') || 'rien'}\n\n${adresse}/admin/#/argent`);
    }
  }
  const dus = () => $.tous('SELECT r.formateur AS id, f.nom, f.rib, SUM(r.da) AS da, ROUND(SUM(r.eur), 2) AS eur, MIN(r.mois) AS du, MAX(r.mois) AS au, SUM(r.secondes) AS secondes, SUM(r.amenes) AS amenes, c.courriel FROM releves r JOIN formateurs f ON f.compte = r.formateur JOIN comptes c ON c.id = r.formateur WHERE r.verse_le IS NULL GROUP BY r.formateur HAVING SUM(r.da) > 0 OR SUM(r.eur) > 0 ORDER BY SUM(r.da) DESC');
  const aVerser = () => dus().filter((v) => v.da >= REGLES.seuilDa || v.eur >= REGLES.seuilEur || !v.courriel).map((v) => ({ id: v.id, nom: v.nom, rib: v.rib, da: v.da, eur: v.eur, mois: v.du === v.au ? moisEcrit(v.au) : `${moisEcrit(v.du)} à ${moisEcrit(v.au)}` }));
  function argent() {
    const t = maintenant(), mois = moisDe(t), c = calcule($, mois), [d] = bornes(mois), enc = (m) => $.un("SELECT COALESCE(SUM(montant), 0) AS s FROM achats WHERE statut = 'paye' AND monnaie = ? AND paye_le >= ?", m, d).s;
    return { mois: moisEcrit(mois), abonnes: $.un("SELECT COUNT(DISTINCT compte) AS n FROM achats WHERE statut IN ('paye', 'offert') AND debut <= ? AND fin > ?", t, t).n, encaisse: enc('da'), encaisseEur: enc('eur'), recu: c.total.da, recuEur: c.total.eur, seuil: REGLES.seuilDa, aVerser: aVerser(), reporte: dus().length - aVerser().length,
      rembourser: $.tous("SELECT a.id, COALESCE(c.courriel, 'compte effacé') AS courriel, a.montant, a.monnaie, a.ref, a.rendu_le AS le FROM achats a LEFT JOIN comptes c ON c.id = a.compte WHERE a.statut = 'a_rendre' ORDER BY a.rendu_le") };
  }
  function chiffres(c) {
    const t = maintenant(), mois = moisDe(t), p = calcule($, mois).formateurs[c.id], l = $.tous('SELECT * FROM cours WHERE auteur = ? AND public IS NOT NULL', c.id), j30 = Array.from({ length: 30 }, (_, i) => jourDe(t - (29 - i) * JOUR));
    const parJour = Object.fromEntries($.tous('SELECT m.jour, SUM(m.secondes) AS s FROM minutes m JOIN cours c ON c.id = m.cours WHERE c.auteur = ? AND m.jour >= ? GROUP BY m.jour', c.id, j30[0]).map((x) => [x.jour, x.s])), jours = j30.map((jour) => ({ jour, secondes: parJour[jour] || 0 }));
    return { exemple: false, jours, secondes: jours.reduce((s, x) => s + x.secondes, 0), gain: p?.da || 0, gainEur: p?.eur || 0, amenes: p?.amenes || 0,
      eleves: $.un('SELECT COUNT(DISTINCT m.compte) AS n FROM minutes m JOIN cours c ON c.id = m.cours WHERE c.auteur = ? AND m.jour LIKE ?', c.id, `${mois}-%`).n,
      cours: l.map((r) => { const d = JSON.parse(r.public), n = lecons(d).length, m = $.un('SELECT COALESCE(SUM(secondes), 0) AS s, COUNT(DISTINCT compte) AS n FROM minutes WHERE cours = ? AND jour >= ?', r.id, j30[0]); return { id: r.id, titre: d.titre, cat: r.cat, secondes: m.s, eleves: m.n, finis: $.un('SELECT COUNT(*) AS n FROM (SELECT compte FROM progres WHERE cours = ? AND fini IS NOT NULL GROUP BY compte HAVING COUNT(*) >= ?)', r.id, n).n }; }),
      versements: $.tous('SELECT mois, da, eur, verse_le FROM releves WHERE formateur = ? ORDER BY mois DESC LIMIT 24', c.id).map((r) => ({ mois: moisEcrit(r.mois), da: r.da, eur: r.eur, etat: r.verse_le ? `Versé le ${date(r.verse_le)}` : 'Reporté ou en cours' })) };
  }

  // ── Routes ────────────────────────────────────────────────────────────────────────────
  const ROUTES = {
    'GET /sante': () => ({ ok: true }),
    'POST /code': async ({ d, ip }) => {
      const m = texte(d.courriel, 120).toLowerCase(); if (!/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[a-z]{2,}$/.test(m)) refuser(400, 'Cette adresse n’a pas l’air complète.');
      limiter(`code-ip ${ip}`, 20, H); limiter(`code ${m}`, 3, H); const code = String(randomInt(0, 1e6)).padStart(6, '0');
      $.faire('INSERT INTO codes VALUES (?, ?, 0, ?) ON CONFLICT DO UPDATE SET code = excluded.code, essais = 0, expire = excluded.expire', m, sceau('code', `${m}|${code}`), maintenant() + 10 * MIN);
      try { await ecrire(m, `${code.slice(0, 3)} ${code.slice(3)}, ton code Batima`, `Ton code : ${code.slice(0, 3)} ${code.slice(3)}\nIl marche dix minutes. Si tu n’as rien demandé, ignore ce message.`); } catch (e) { console.error(e.message); refuser(502, 'Le message n’est pas parti. Réessaie dans un instant.'); }
      return { ok: true };
    },
    'POST /entrer': ({ d, ip, res }) => {
      const m = texte(d.courriel, 120).toLowerCase(), code = texte(d.code, 12).replace(/\D/g, ''), t = maintenant(); limiter(`entrer ${ip}`, 40, H);
      const r = $.un('SELECT * FROM codes WHERE courriel = ? AND expire > ?', m, t); if (!r) refuser(400, 'Ce code a expiré. Demande-en un autre.'); if (r.essais >= 5) refuser(429, 'Trop d’essais. Demande un autre code.');
      $.faire('UPDATE codes SET essais = essais + 1 WHERE courriel = ?', m); if (!timingSafeEqual(Buffer.from(r.code), Buffer.from(sceau('code', `${m}|${code}`)))) refuser(400, 'Ce n’est pas le bon code.'); $.faire('DELETE FROM codes WHERE courriel = ?', m);
      let c = $.un('SELECT * FROM comptes WHERE courriel = ?', m); const p = texte(d.prenom, 40);
      if (!c) { $.faire('INSERT INTO comptes (id, courriel, prenom, cree_le, vu_le) VALUES (?, ?, ?, ?, ?)', nouvelId(), m, p || m.split('@')[0].slice(0, 40), t, t); c = $.un('SELECT * FROM comptes WHERE courriel = ?', m); } else if (p) { $.faire('UPDATE comptes SET prenom = ? WHERE id = ?', p, c.id); c.prenom = p; }
      const j = randomBytes(32).toString('base64url'); $.faire('INSERT INTO sessions VALUES (?, ?, ?)', sceau('session', j), c.id, t + SESSION); res.setHeader('Set-Cookie', cookie(j, SESSION / 1000)); return moi(c);
    },
    'POST /sortir': ({ req, res }) => { const j = jeton(req); if (j) $.faire('DELETE FROM sessions WHERE jeton = ?', sceau('session', j)); res.setHeader('Set-Cookie', cookie('', 0)); return { ok: true }; },
    'GET /moi': ({ req }) => { const c = compte(req); if (!c) return null; $.faire('UPDATE comptes SET vu_le = ? WHERE id = ?', maintenant(), c.id); return moi(c); },
    'POST /profil': ({ req, d }) => { const c = exiger(req), p = texte(d.prenom, 40); if (!p) refuser(400, 'Écris ton prénom.'); $.faire('UPDATE comptes SET prenom = ? WHERE id = ?', p, c.id); return { ok: true }; },
    'DELETE /compte': ({ req, res }) => { oublier(exiger(req).id); res.setHeader('Set-Cookie', cookie('', 0)); return { ok: true }; },
    'GET /donnees': ({ req }) => { const c = exiger(req); return { moi: moi(c), ...Object.fromEntries(['progres', 'minutes', 'notes', 'questions', 'avis', 'favoris'].map((x) => [x, $.tous(`SELECT * FROM ${x} WHERE compte = ?`, c.id)])), achats: $.tous('SELECT id, abo, montant, monnaie, statut, paye_le, debut, fin FROM achats WHERE compte = ?', c.id), cours: $.tous("SELECT * FROM cours WHERE auteur = ? AND statut <> 'efface'", c.id).map((r) => ({ slug: r.slug, statut: r.statut, ...JSON.parse(r.doc) })) }; },

    // apprendre
    'GET /catalogue': ({ req }) => catalogue(compte(req)),
    'GET /cours': ({ req, q }) => { const c = compte(req), x = trouver(q.get('x') || '', c) || absent(); if (x.exemple) return montrerExemple(x.exemple); const m = montrer(x.r, { c, travail: x.dedans }); if (!x.dedans) delete m.retour; return m; },
    'GET /source': ({ req, q }) => {
      const c = compte(req), x = trouver(q.get('cours') || '', c) || absent(), l = laLecon(x, q.get('lecon'));
      if (x.exemple) return { url: `../videos/${l.video}.mp4`, poster: `../videos/${l.video}.webp`, soustitres: `../videos/${l.video}.vtt` };
      if (!l.gratuit && !x.dedans && !(c && abonne(c.id))) refuser(402, 'Cette leçon est comprise dans l’abonnement.', 'abonnement'); if (l.statut !== 'pret') refuser(409, 'Cette vidéo est encore en préparation.', 'attente');
      return { url: lien(l.video), poster: `/api/image/${l.video}`, texte: l.soustitres };
    },
    'POST /avancer': ({ req, d }) => {
      const c = exiger(req), t = maintenant(), x = trouver(String(d.cours), c) || absent(), l = laLecon(x, d.lecon), plein = abonne(c.id, t); if (!x.exemple && !l.gratuit && !x.dedans && !plein) refuser(402, 'Cette leçon est comprise dans l’abonnement.', 'abonnement');
      // un compte ne regarde pas plus vite que l'horloge : deux fois la vitesse au plus, même sur trois téléphones
      const plus = Math.min(entier(d.plus, 0, 90, 0), Math.floor((t - c.bat) / 500) + 5), jour = jourDe(t), max = Math.max(1, l.duree), fini = d.fini ? 1 : 0;
      $.ensemble(() => {
        $.faire('UPDATE comptes SET bat = ? WHERE id = ?', t, c.id);
        $.faire('INSERT INTO progres VALUES (?, ?, ?, ?, ?, NULL, ?) ON CONFLICT DO UPDATE SET position = excluded.position, vu = vu + excluded.vu, maj = excluded.maj', c.id, x.id, l.id, entier(d.position, 0, Math.ceil(max), 0), plus, t);
        // finie quand la moitié au moins a vraiment défilé : sauter à la fin ne donne pas d'attestation
        if (fini) $.faire('UPDATE progres SET fini = ? WHERE compte = ? AND cours = ? AND lecon = ? AND fini IS NULL AND vu >= ?', t, c.id, x.id, l.id, Math.floor(max / 2));
        if (plus && x.auteur !== c.id) {
          const deja = $.un('SELECT COALESCE(SUM(payees), 0) AS s FROM minutes WHERE compte = ? AND cours = ? AND lecon = ? AND jour LIKE ?', c.id, x.id, l.id, `${jour.slice(0, 7)}-%`).s, paye = plein && x.auteur ? Math.max(0, Math.min(plus, Math.floor(max * REGLES.plafond) - deja)) : 0;
          $.faire('INSERT INTO minutes VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET secondes = secondes + excluded.secondes, payees = payees + excluded.payees', c.id, x.id, l.id, jour, plus, paye);
        }
      }); return { ok: true };
    },
    'GET /progres': ({ req }) => { const c = compte(req), r = {}; if (c) for (const p of $.tous('SELECT * FROM progres WHERE compte = ?', c.id)) (r[p.cours] ||= {})[p.lecon] = { position: p.position, vu: p.vu, maj: p.maj, ...(p.fini ? { fini: p.fini } : {}) }; return r; },
    'GET /semaine': ({ req }) => { const c = compte(req), t = maintenant(); return Array.from({ length: 7 }, (_, i) => { const jour = jourDe(t - (6 - i) * JOUR); return { jour, secondes: c ? $.un('SELECT COALESCE(SUM(secondes), 0) AS s FROM minutes WHERE compte = ? AND jour = ?', c.id, jour).s : 0 }; }); },
    'GET /notes': ({ req, q }) => { const c = compte(req), x = q.get('cours'); return !c ? [] : x ? $.tous('SELECT id, cours, lecon, t, texte, le FROM notes WHERE compte = ? AND cours = ? ORDER BY t', c.id, x) : $.tous('SELECT id, cours, lecon, t, texte, le FROM notes WHERE compte = ? ORDER BY le DESC LIMIT 300', c.id); },
    'POST /noter': ({ req, d }) => { const c = exiger(req), x = trouver(String(d.cours), c) || absent(), l = laLecon(x, d.lecon), n = { id: nouvelId(), cours: x.id, lecon: l.id, t: entier(d.t, 0, 1e5, 0), texte: texte(d.texte, 600), le: maintenant() }; if (!n.texte) refuser(400, 'Ta note est vide.'); limiter(`note ${c.id}`, 200, JOUR); $.faire('INSERT INTO notes VALUES (?, ?, ?, ?, ?, ?, ?)', n.id, c.id, n.cours, n.lecon, n.t, n.texte, n.le); return n; },
    'POST /notes/effacer': ({ req, d }) => { $.faire('DELETE FROM notes WHERE id = ? AND compte = ?', String(d.id), exiger(req).id); return { ok: true }; },
    'GET /questions': ({ req, q }) => { const c = compte(req), x = q.get('cours'), J = 'SELECT q.*, c.prenom FROM questions q JOIN comptes c ON c.id = q.compte WHERE '; return (x ? $.tous(`${J} q.cours = ? AND (q.compte = ? OR q.reponse IS NOT NULL) ORDER BY q.t LIMIT 300`, x, c?.id || '') : c ? $.tous(`${J} q.compte = ? ORDER BY q.le DESC LIMIT 100`, c.id) : []).map(question); },
    'POST /demander': ({ req, d }) => {
      const c = exiger(req), x = trouver(String(d.cours), c) || absent(), l = laLecon(x, d.lecon), q = { id: nouvelId(), cours: x.id, lecon: l.id, t: entier(d.t, 0, 1e5, 0), texte: texte(d.texte, 600), le: maintenant() }; if (!q.texte) refuser(400, 'Écris ta question.'); limiter(`question ${c.id}`, 20, JOUR);
      $.faire('INSERT INTO questions (id, compte, cours, lecon, t, texte, le) VALUES (?, ?, ?, ?, ?, ?, ?)', q.id, c.id, q.cours, q.lecon, q.t, q.texte, q.le); const m = x.auteur && adresseDe(x.auteur);
      if (m) discret(m, 'Une question sur ton cours', `${c.prenom}, leçon « ${l.titre} », à ${Math.floor(q.t / 60)} min ${String(q.t % 60).padStart(2, '0')} :\n\n${q.texte}\n\nRépondre : ${adresse}/studio/#/questions`); return { ...q, de: c.prenom };
    },
    'POST /avis': ({ req, d }) => {
      const c = exiger(req), x = trouver(String(d.cours), c) || absent(), n = entier(d.note, 1, 5, 0); if (!n) refuser(400, 'Choisis une note.'); if (x.auteur === c.id) refuser(403, 'On ne note pas son propre cours.');
      const tout = lecons(x.exemple || JSON.parse(x.r.public || x.r.doc)).length, vues = $.un('SELECT COUNT(*) AS n FROM progres WHERE compte = ? AND cours = ? AND fini IS NOT NULL', c.id, x.id).n; if (vues < tout / 2) refuser(403, 'Regarde au moins la moitié du cours avant de donner ton avis.');
      $.faire('INSERT INTO avis VALUES (?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET note = excluded.note, texte = excluded.texte, le = excluded.le', c.id, x.id, n, texte(d.texte, 600), maintenant()); return { ok: true };
    },
    'GET /favoris': ({ req }) => { const c = compte(req); return c ? $.tous('SELECT cours FROM favoris WHERE compte = ?', c.id).map((x) => x.cours) : []; },
    'POST /favori': ({ req, d }) => { const c = exiger(req), x = trouver(String(d.cours), c) || absent(), ote = $.faire('DELETE FROM favoris WHERE compte = ? AND cours = ?', c.id, x.id).changes; if (!ote) $.faire('INSERT INTO favoris VALUES (?, ?)', c.id, x.id); return { garde: !ote }; },
    'POST /payer': async ({ req, d }) => {
      const c = exiger(req), k = lAbo(d.abo), monnaie = d.monnaie === 'eur' ? 'eur' : 'da'; if (!k) refuser(400, 'Choisis une durée.'); limiter(`payer ${c.id}`, 12, H);
      if (!paiement.pret(monnaie)) refuser(503, monnaie === 'da' ? 'Le paiement en dinars n’est pas encore ouvert.' : 'Le paiement en euros n’est pas encore ouvert.');
      const de = $.un('SELECT compte FROM formateurs WHERE code = ?', texte(d.de, 60))?.compte, a = { id: nouvelId(), compte: c.id, abo: k.id, monnaie, montant: k[monnaie], moyen: monnaie === 'eur' ? 'carte' : d.moyen === 'cib' ? 'cib' : 'edahabia' };
      $.faire("INSERT INTO achats (id, compte, abo, monnaie, montant, moyen, statut, de, cree_le) VALUES (?, ?, ?, ?, ?, ?, 'attente', ?, ?)", a.id, a.compte, a.abo, a.monnaie, a.montant, a.moyen, de && de !== c.id ? de : null, maintenant());
      try { const p = await paiement.ouvrir(a, { nom: `abonnement ${k.nom.toLowerCase()}`, courriel: c.courriel, adresse }); if (!p.url || !p.ref) throw new Error('réponse sans adresse de paiement'); $.faire('UPDATE achats SET ref = ? WHERE id = ?', p.ref, a.id); return { url: p.url }; }
      catch (e) { console.error(e.message); $.faire("UPDATE achats SET statut = 'echec' WHERE id = ?", a.id); refuser(502, 'La banque ne répond pas. Rien n’a été débité. Réessaie dans un instant.'); }
    },
    'POST /rembourser': async ({ req }) => {
      const c = exiger(req), t = maintenant(), a = $.un("SELECT * FROM achats WHERE compte = ? AND statut = 'paye' ORDER BY fin DESC LIMIT 1", c.id);
      if (!a) refuser(400, 'Tu n’as pas d’abonnement à rembourser.'); if (t - a.paye_le > RENDRE) refuser(400, 'Les sept jours sont passés. Écris-nous depuis la page Aide.');
      // l'abonnement s'arrête d'abord : deux clics ne remboursent pas deux fois
      if (!$.faire("UPDATE achats SET statut = 'a_rendre', rendu_le = ?, fin = MIN(fin, MAX(debut, ?)) WHERE id = ? AND statut = 'paye'", t, t, a.id).changes) refuser(409, 'C’est déjà fait.');
      let auto = false; try { auto = await paiement.rembourser(a); } catch (e) { console.error(e.message); }
      if (auto) $.faire("UPDATE achats SET statut = 'rendu' WHERE id = ?", a.id); else auxAdmins('Un remboursement à faire', `${c.courriel} : ${prix(a)}, ${a.moyen}, paiement ${a.ref}.\nÀ faire à la main, puis à cocher ici : ${adresse}/admin/#/argent`);
      discret(c.courriel, 'Ton remboursement', `On te rembourse ${prix(a)}. ${auto ? 'L’argent arrive sur ta carte en cinq à dix jours.' : 'On s’en occupe à la main, sous sept jours.'}\nTes notes et ta progression restent.\nNuméro d’achat : ${a.id}`);
      return { message: auto ? `${prix(a)} reviennent sur ta carte en cinq à dix jours.` : `On te rembourse ${prix(a)} sous sept jours.` };
    },

    // enseigner
    'POST /enseigner': ({ req, d }) => {
      const c = exiger(req), nom = texte(d.nom, 60), f = formateur(c.id); if (!nom) refuser(400, 'Il manque ton nom.'); let code = f?.code; if (!code) { code = slug(nom).slice(0, 36); if (code.length < 2 || $.un('SELECT 1 FROM formateurs WHERE code = ?', code)) code = `${code.slice(0, 30)}-${randomInt(100, 1e4)}`; }
      $.faire('INSERT INTO formateurs VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO UPDATE SET nom = excluded.nom, metier = excluded.metier, bio = excluded.bio, photo = excluded.photo, rib = excluded.rib', c.id, code, nom, texte(d.metier ?? f?.metier, 90), texte(d.bio ?? f?.bio, 500), d.photo === undefined ? f?.photo ?? null : rangerImage(d.photo, f?.photo), d.rib === undefined ? f?.rib ?? '' : texte(d.rib, 60), maintenant());
      if (!f) { discret(c.courriel, 'Ton espace formateur est ouvert', `${nom}, tu peux envoyer tes vidéos : ${adresse}/studio/\n\nTon lien : ${adresse}/?de=${code}\nQuand quelqu’un s’abonne avec, tu reçois ${REGLES.parrain * 100} % du net de son premier abonnement, en plus de tes minutes.`); auxAdmins('Un nouveau formateur', `${nom}, ${texte(d.metier, 90)}`); } return moi(c).formateur;
    },
    'GET /studio/cours': ({ req }) => { const c = exigerFormateur(req); return $.tous("SELECT * FROM cours WHERE auteur = ? AND statut <> 'efface' ORDER BY maj DESC", c.id).map(prive); },
    'GET /studio/un': ({ req, q }) => prive(leMien(exigerFormateur(req), q.get('id'))),
    'POST /studio/creer': ({ req, d }) => {
      const c = exigerFormateur(req), titre = texte(d.titre, 80), cat = seul(RUBRIQUES, d.cat); if (!titre || !cat) refuser(400, 'Il manque le titre ou la catégorie.'); limiter(`creer ${c.id}`, 20, JOUR);
      const id = nouvelId(), doc = { titre, accroche: '', description: '', niveau: 'debutant', langue: 'dz', acquis: ['', '', ''], prerequis: [''], pourqui: '', image: null, sections: [{ id: nouvelId(), titre: 'Pour commencer', lecons: [] }] };
      $.faire("INSERT INTO cours (id, auteur, slug, cat, statut, doc, maj) VALUES (?, ?, ?, ?, 'brouillon', ?, ?)", id, c.id, slugLibre(titre, id), cat, JSON.stringify(doc), maintenant()); return prive(leMien(c, id));
    },
    'POST /studio/enregistrer': ({ req, d }) => {
      const c = exigerFormateur(req), r = leMien(c, d.id); if (r.statut === 'relecture') refuser(409, 'Ton cours est en relecture. Reprends-le avant de le modifier.');
      const doc = nettoyer(d, JSON.parse(r.doc), c.id), cat = seul(RUBRIQUES, d.cat) || r.cat, connues = r.public ? new Set(lesVideos(JSON.parse(r.public))) : null, deja = connues && lesVideos(doc).every((v) => connues.has(v)) && !verifierCours({ ...habiller(structuredClone(doc)), image: doc.image }).some((x) => x.bloque);
      // En ligne : corriger un texte se voit tout de suite. Ajouter ou changer une vidéo repasse par l'équipe.
      const direct = r.statut === 'publie' && deja; $.faire('UPDATE cours SET doc = ?, cat = ?, maj = ?, slug = ?, statut = ?, public = ? WHERE id = ?', JSON.stringify(doc), cat, maintenant(), r.publie_le ? r.slug : slugLibre(doc.titre, r.id), direct ? 'publie' : r.statut === 'publie' ? 'brouillon' : r.statut, direct ? JSON.stringify(doc) : r.public, r.id);
      const n = leMien(c, r.id); return { ...enTete(n), image: doc.image };
    },
    'POST /studio/envoyer': ({ req, d }) => {
      const c = exigerFormateur(req), r = leMien(c, d.id); if (!['brouillon', 'a_revoir'].includes(r.statut)) refuser(409, 'Ce cours est déjà parti.'); const m = prive(r), non = verifierCours(m).find((x) => x.bloque); if (non) refuser(400, `Il manque : ${non.texte.toLowerCase()}.`, 'incomplet');
      const v = lecons(m); if (v.some((l) => l.souci)) refuser(400, 'Une vidéo n’est pas arrivée entière. Remplace-la avant d’envoyer.'); if (v.some((l) => l.conversion)) refuser(409, 'Une vidéo est encore en préparation. Attends quelques minutes.');
      $.faire("UPDATE cours SET statut = 'relecture', envoye_le = ?, retour = NULL WHERE id = ?", maintenant(), r.id); auxAdmins('Un cours à relire', `« ${m.titre} », par ${c.formateur.nom}.\n${adresse}/admin/#/relire/${r.id}`); return prive(leMien(c, r.id));
    },
    'POST /studio/retirer': ({ req, d }) => {
      const c = exigerFormateur(req), r = leMien(c, d.id), t = maintenant(); if (r.statut === 'relecture') $.faire("UPDATE cours SET statut = 'brouillon' WHERE id = ?", r.id);
      else if (enLigne(r)) $.faire("UPDATE cours SET statut = 'brouillon', retire_le = ? WHERE id = ?", t + PREAVIS, r.id); // ceux qui l'ont commencé ont trente jours pour finir
      return prive(leMien(c, r.id));
    },
    'POST /studio/supprimer': ({ req, d }) => {
      const c = exigerFormateur(req), r = leMien(c, d.id); if (enLigne(r)) refuser(409, 'Retire d’abord ce cours du catalogue.'); if (r.public) refuser(409, `Des élèves le finissent encore. Tu pourras l’effacer après le ${date(r.retire_le)}.`);
      $.ensemble(() => { for (const x of ['notes', 'questions', 'avis', 'favoris', 'progres']) $.faire(`DELETE FROM ${x} WHERE cours = ?`, r.id); $.faire("UPDATE cours SET statut = 'efface', public = NULL, doc = '{\"titre\":\"\",\"sections\":[]}', slug = id WHERE id = ?", r.id); });
      for (const v of $.tous('SELECT id FROM videos WHERE cours = ?', r.id)) videos.effacer(v.id); return { ok: true };
    },
    'POST /studio/video': async ({ req, d }) => {
      const c = exigerFormateur(req), r = leMien(c, d.cours), taille = entier(d.taille, 0, Number.MAX_SAFE_INTEGER, 0), nom = texte(d.nom, 160) || 'vidéo'; limiter(`video ${c.id}`, 150, JOUR);
      if (taille < 2e4) refuser(400, 'Ce fichier est vide.'); if (taille > TAILLE_MAX) refuser(413, 'Cette vidéo dépasse 4 Go. Coupe-la en deux leçons.'); if (!await videos.place(taille)) { auxAdmins('Plus de place pour les vidéos', `${c.formateur.nom} n’a pas pu envoyer ${nom} (${Math.round(taille / 1e6)} Mo).`); refuser(507, 'On n’a plus de place pour l’instant. L’équipe est prévenue.'); }
      return { ...videos.commencer({ auteur: c.id, cours: r.id, nom, taille }), morceau: MORCEAU / 4 };
    },
    'PUT /studio/video': async ({ req, q }) => { const c = exigerFormateur(req), v = videos.lire(q.get('id') || ''); if (!v || v.auteur !== c.id) refuser(404, 'Cette vidéo n’existe plus.'); try { return await videos.ecrire(v, entier(q.get('a'), 0, TAILLE_MAX, -1), req); } catch (e) { console.error('envoi', v.id, e.message); refuser(400, 'L’envoi a été coupé.'); } },
    'GET /studio/video': ({ req, q }) => { const c = exigerFormateur(req), v = videos.lire(q.get('id') || ''); if (!v || v.auteur !== c.id) refuser(404, 'Cette vidéo n’existe plus.'); return { statut: v.statut, recu: v.statut === 'envoi' ? videos.recu(v.id) : v.taille, erreur: v.erreur }; },
    'GET /studio/chiffres': ({ req }) => chiffres(exigerFormateur(req)),
    'GET /studio/questions': ({ req }) => { const c = exigerFormateur(req); return $.tous('SELECT q.*, a.prenom, c.doc FROM questions q JOIN comptes a ON a.id = q.compte JOIN cours c ON c.id = q.cours WHERE c.auteur = ? ORDER BY q.reponse IS NOT NULL, q.le DESC LIMIT 200', c.id).map((q) => ({ ...question(q), titre: JSON.parse(q.doc).titre })); },
    'POST /studio/repondre': ({ req, d }) => {
      const c = exigerFormateur(req), q = $.un('SELECT q.*, c.auteur, c.slug, a.courriel FROM questions q JOIN cours c ON c.id = q.cours JOIN comptes a ON a.id = q.compte WHERE q.id = ?', String(d.id)), r = texte(d.reponse, 800); if (!q || q.auteur !== c.id) refuser(404, 'Cette question n’existe plus.'); if (!r) refuser(400, 'Écris ta réponse.');
      $.faire('UPDATE questions SET reponse = ?, repondu_le = ? WHERE id = ?', r, maintenant(), q.id); if (q.courriel) discret(q.courriel, `${c.formateur.nom} t’a répondu`, `Ta question :\n${q.texte}\n\nLa réponse :\n${r}\n\n${adresse}/app/#/lire/${q.slug}/${q.lecon}?t=${q.t}`); return { ok: true };
    },

    // équipe
    'GET /equipe/relire': ({ req }) => { admin(req); return $.tous("SELECT * FROM cours WHERE statut = 'relecture' ORDER BY envoye_le").map((r) => ({ ...montrer(r, { travail: true, prive: true }), deja: !!r.public })); },
    'POST /equipe/decider': ({ req, d }) => {
      admin(req); const r = $.un("SELECT * FROM cours WHERE id = ? AND statut = 'relecture'", String(d.id)), t = maintenant(), mot = texte(d.mot, 800); if (!r) refuser(409, 'Le formateur a repris ce cours, ou quelqu’un a déjà répondu.'); if (!d.ok && mot.length < 12) refuser(400, 'Écris au formateur ce qu’il doit reprendre.'); const doc = JSON.parse(r.doc), m = adresseDe(r.auteur);
      if (d.ok) $.faire("UPDATE cours SET statut = 'publie', public = doc, retour = NULL, retire_le = NULL, publie_le = COALESCE(publie_le, ?) WHERE id = ?", t, r.id); else $.faire("UPDATE cours SET statut = 'a_revoir', retour = ? WHERE id = ?", mot, r.id);
      if (m) discret(m, d.ok ? 'Ton cours est en ligne' : 'Ton cours est presque prêt', d.ok ? `« ${doc.titre} » est dans le catalogue.\n${adresse}/app/#/cours/${r.slug}${mot ? `\n\n${mot}` : ''}` : `« ${doc.titre} » : voici ce qu’il reste à reprendre.\n\n${mot}\n\n${adresse}/studio/#/cours/${r.id}`); return { ok: true };
    },
    'GET /equipe/formateurs': ({ req }) => { admin(req); return [...$.tous("SELECT f.*, (SELECT COUNT(*) FROM cours c WHERE c.auteur = f.compte AND c.public IS NOT NULL AND c.retire_le IS NULL) AS n, (SELECT COUNT(*) FROM cours c WHERE c.auteur = f.compte AND c.statut = 'relecture') AS attente FROM formateurs f WHERE f.nom <> 'Compte effacé' ORDER BY f.depuis DESC").map((f) => ({ nom: f.nom, metier: f.metier, cours: f.n, attente: f.attente })), ...EX.map((e) => ({ nom: e.formateur.nom, metier: e.formateur.metier, cours: 1, attente: 0, exemple: true }))]; },
    'GET /equipe/argent': ({ req }) => { admin(req); return argent(); },
    'POST /equipe/verser': ({ req, d }) => { admin(req); const v = dus().find((x) => x.id === d.id) || refuser(404, 'Déjà noté.'); $.faire('UPDATE releves SET verse_le = ? WHERE formateur = ? AND verse_le IS NULL', maintenant(), v.id); if (v.courriel) discret(v.courriel, 'Ton versement est parti', `${v.nom}, on t’a versé ${nombre(v.da)} DA${v.eur ? ` et ${v.eur.toFixed(2).replace('.', ',')} €` : ''}.\n${nombre(v.secondes / 60)} minutes regardées${v.amenes ? `, ${v.amenes} personnes amenées` : ''}.\n\nLe détail : ${adresse}/studio/#/chiffres`); anonymes(); return argent(); },
    'POST /equipe/rembourse': ({ req, d }) => { admin(req); if (!$.faire("UPDATE achats SET statut = 'rendu' WHERE id = ? AND statut = 'a_rendre'", String(d.id)).changes) refuser(404, 'Déjà noté.'); return argent(); },
    'POST /equipe/offrir': ({ req, d }) => {
      admin(req); const m = texte(d.courriel, 120).toLowerCase(), k = lAbo(d.abo), c = $.un('SELECT * FROM comptes WHERE courriel = ?', m); if (!k) refuser(400, 'Choisis une durée.'); if (!c) refuser(404, 'Cette personne doit d’abord créer son compte.');
      const id = nouvelId(); $.faire("INSERT INTO achats (id, compte, abo, monnaie, montant, moyen, statut, cree_le) VALUES (?, ?, ?, 'da', 0, 'offert', 'attente', ?)", id, c.id, k.id, maintenant()); const { fin } = donner({ id, compte: c.id, abo: k.id }, 'offert'); discret(m, 'Un abonnement pour toi', `Batima t’offre tous les cours jusqu’au ${date(fin)}.\n${adresse}/app/`); return argent();
    },
  };

  async function corps(req, max) { const l = []; let n = 0; for await (const b of req) { n += b.length; if (n > max) refuser(413, 'C’est trop lourd.'); l.push(b); } return Buffer.concat(l).toString('utf8'); }

  async function api(req, res, url) {
    const chemin = url.pathname.slice(4), ip = (proxy && String(req.headers['x-forwarded-for'] || '').split(',').at(-1).trim()) || req.socket.remoteAddress;
    if (req.method === 'POST' && (chemin === '/chargily' || chemin === '/stripe')) {
      const brut = await corps(req, 2e5), p = chemin === '/stripe' ? paiement.lireStripe(brut, req.headers['stripe-signature'], maintenant()) : paiement.lireChargily(brut, req.headers.signature);
      if (!p) refuser(403, 'Signature refusée.'); encaisser(p, chemin.slice(1)); return { ok: true };
    }
    const f = ROUTES[`${req.method} ${chemin}`]; if (!f) refuser(404, 'Rien à cette adresse.'); let d = {};
    if (req.method !== 'GET') {
      // seul le site lui-même peut faire agir quelqu'un
      if (req.headers.origin && new URL(req.headers.origin).host !== (sur ? hoteAttendu : req.headers.host)) refuser(403, 'Origine refusée.');
      if (req.method === 'PUT' && req.headers['content-type'] !== 'application/octet-stream') refuser(415, 'Format refusé.');
      if (req.method === 'POST') { if (!String(req.headers['content-type']).startsWith('application/json')) refuser(415, 'Format refusé.'); try { d = JSON.parse((await corps(req, chemin === '/studio/enregistrer' ? 8e6 : 15e5)) || '{}'); } catch (e) { if (e instanceof Refus) throw e; refuser(400, 'Message illisible.'); } if (!d || typeof d !== 'object' || Array.isArray(d)) refuser(400, 'Message illisible.'); }
    }
    return f({ req, res, d, ip, q: url.searchParams });
  }

  // ── Les vidéos et les images des formateurs ───────────────────────────────────────────
  async function media(req, res, url) {
    const m = /^\/api\/(video|image|film|boucle)\/([\w-]+(?:\.\w+)?)$/.exec(url.pathname); if (!m) return false; const [, quoi, id] = m;
    if (quoi === 'video') { // l'adresse est signée et ne marche que six heures
      const e = Number(url.searchParams.get('e')), s = Buffer.from(url.searchParams.get('s') || ''), bon = Buffer.from(sceau('video', `${id}|${e}`)); if (!(e > maintenant()) || s.length !== bon.length || !timingSafeEqual(s, bon)) refuser(403, 'Ce lien a expiré. Recharge la page.');
      return await Videos.servir(req, res, videos.fichier(id), 'video/mp4', 'private, max-age=21600') || refuser(404, 'Cette vidéo n’existe plus.');
    }
    const i = quoi === 'image' && image(id), f = i || (/^[0-9a-f]{24}$/.test(id) ? videos.fichier(id, { image: '.webp', film: '.film.webp', boucle: '.boucle.mp4' }[quoi]) : null);
    return (f && await Videos.servir(req, res, f, TYPES[extname(f)], 'public, max-age=604800, immutable')) || refuser(404, 'Cette image n’existe plus.');
  }

  // ── Le site ───────────────────────────────────────────────────────────────────────────
  // Sur le vrai site, les phrases « démonstration » disparaissent et les adresses deviennent les bonnes.
  const vraie = (h) => h.replace(/<!--demo-->[\s\S]*?<!--\/demo-->/g, '').replace(/<!--vrai([\s\S]*?)-->/g, '$1').replaceAll(DEMO, `${adresse}/`);
  async function fichier(req, res, url) {
    let p; try { p = decodeURIComponent(url.pathname); } catch { refuser(400, 'Adresse illisible.'); }
    const envoyer = (corps_, type, cache) => { const b = Buffer.from(corps_), e = `"${createHash('sha1').update(b).digest('base64url')}"`; res.setHeader('Content-Type', type); res.setHeader('Cache-Control', cache); res.setHeader('ETag', e); if (req.headers['if-none-match'] === e) { res.statusCode = 304; return res.end(); } res.setHeader('Content-Length', b.length); res.end(req.method === 'HEAD' ? undefined : b); };
    if (p === '/js/config.js') return envoyer("export const API='/api';\n", TYPES['.js'], 'no-cache');
    // le registre (chiffres et stratégie) n'est ouvert qu'à l'équipe
    if (/^\/pilotage(\/|$)/.test(p) && !estAdmin(compte(req))) return perdu(req, res);
    if (p.endsWith('/')) p += 'index.html';
    const f = normalize(join(SITE, p)), type = TYPES[extname(f)]; if (!f.startsWith(SITE.endsWith(sep) ? SITE : SITE + sep) || p.split('/').some((x) => x.startsWith('.'))) return perdu(req, res);
    const s = await stat(f).catch(() => null); if (s?.isDirectory()) { res.writeHead(301, { Location: `${url.pathname}/` }); return res.end(); } if (!s || !type) return perdu(req, res);
    if (type.startsWith('text/html')) return envoyer(vraie(await readFile(f, 'utf8')), type, 'no-cache'); if (/text|manifest/.test(type)) return envoyer(await readFile(f), type, 'no-cache');
    await Videos.servir(req, res, f, type, 'public, max-age=604800');
  }
  const perdu = (req, res) => { res.writeHead(404, { 'Content-Type': TYPES['.html'] }); res.end('<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Batima, page introuvable</title><link rel="stylesheet" href="/css/batima.css"><main style="padding:12vh 24px;max-width:640px;margin:auto"><h1 style="font-size:3rem">Cette page n’existe pas.</h1><p style="margin:20px 0 28px">L’adresse a changé, ou n’a jamais existé.</p><a class="btn" href="/app/">Voir les cours</a></main></html>'); };

  const serveur = createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin'); res.setHeader('Content-Security-Policy', "frame-ancestors 'none'"); if (sur) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
    try {
      const url = new URL(req.url, 'http://x'), lire = req.method === 'GET' || req.method === 'HEAD';
      if (!url.pathname.startsWith('/api/')) { if (!lire) refuser(405, 'Non.'); return await fichier(req, res, url); }
      if (lire && await media(req, res, url)) return;
      const d = await api(req, res, url); res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(d));
    } catch (e) {
      if (!(e instanceof Refus)) console.error(e); if (res.headersSent) return res.destroy();
      res.statusCode = e instanceof Refus ? e.statut : 500; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify({ message: e instanceof Refus ? e.message : 'Le serveur a un problème. Réessaie dans un instant.', code: e.code }));
    }
  });
  serveur.requestTimeout = 20 * MIN; serveur.videos = videos; // un morceau de vidéo peut être long à arriver avec une petite connexion

  // ── Chaque heure : ménage, mois à arrêter, et un mot une semaine avant la fin d'un abonnement ──
  serveur.menage = () => {
    const t = maintenant(); $.faire('DELETE FROM codes WHERE expire < ?', t); $.faire('DELETE FROM sessions WHERE expire < ?', t); $.faire("UPDATE achats SET statut = 'echec' WHERE statut = 'attente' AND cree_le < ?", t - 3 * JOUR); for (const [k, f] of freins) if (f.fin < t) freins.delete(k);
    arreter(); $.faire('UPDATE cours SET public = NULL, retire_le = NULL WHERE retire_le < ?', t);
    // les vidéos qui ne sont plus dans aucun cours, et les envois abandonnés
    const gardees = new Set($.tous('SELECT doc, public FROM cours').flatMap((c) => [c.doc, c.public].filter(Boolean).flatMap((d) => lesVideos(JSON.parse(d))))); for (const v of $.tous("SELECT id, statut FROM videos WHERE maj < ? AND statut <> 'travail'", t - 2 * JOUR)) if (!gardees.has(v.id)) videos.effacer(v.id);
    // trois ans sans venir : le compte est effacé, comme promis dans les règles. Pas celui d'un formateur dont les cours sont en ligne.
    for (const c of $.tous('SELECT id FROM comptes WHERE courriel IS NOT NULL AND vu_le < ?', t - 1096 * JOUR)) if (finDe(c.id) < t && !$.un('SELECT 1 FROM cours WHERE auteur = ? AND public IS NOT NULL', c.id)) oublier(c.id); anonymes();
    for (const a of $.tous("SELECT a.id, a.fin, c.courriel, c.prenom FROM achats a JOIN comptes c ON c.id = a.compte WHERE a.statut = 'paye' AND a.prevenu = 0 AND a.fin > ? AND a.fin < ? AND c.courriel IS NOT NULL AND a.fin = (SELECT MAX(fin) FROM achats b WHERE b.compte = a.compte AND b.statut IN ('paye', 'offert'))", t, t + 7 * JOUR)) { $.faire('UPDATE achats SET prevenu = 1 WHERE id = ?', a.id); discret(a.courriel, 'Ton abonnement finit bientôt', `${a.prenom}, ton abonnement s’arrête le ${date(a.fin)}. Rien ne sera prélevé.\nTu restes ? ${adresse}/app/#/abonnement\nSinon, tes notes et ta progression t’attendent, et la première leçon de chaque cours reste gratuite.`); }
  };
  return serveur;
}

// ── Lancement ────────────────────────────────────────────────────────────────────────────
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const v = process.env, prod = v.NODE_ENV === 'production';
  if (prod && !(v.BATIMA_ADRESSE || '').startsWith('https://')) throw new Error('En production, BATIMA_ADRESSE doit commencer par https://');
  if (prod && !v.RESEND_CLE) throw new Error('En production, RESEND_CLE est obligatoire : sans elle, personne ne reçoit son code.');
  const port = Number(v.PORT || 8791), base = new Base(v.BATIMA_BASE || 'batima.db');
  const s = creerServeur({ base, dossier: v.BATIMA_VIDEOS || 'videos', secret: v.BATIMA_SECRET, adresse: (v.BATIMA_ADRESSE || `http://127.0.0.1:${port}`).replace(/\/$/, ''), proxy: v.PROXY === '1', exemples: v.BATIMA_EXEMPLES !== '0', admins: (v.BATIMA_ADMINS || '').split(',').map((x) => x.trim()).filter(Boolean),
    courriel: courrier({ cle: v.RESEND_CLE, ...(v.COURRIEL_DE ? { de: v.COURRIEL_DE } : {}) }), paiement: new Paiement({ chargily: v.CHARGILY_CLE, stripe: v.STRIPE_CLE, stripeSignature: v.STRIPE_SIGNATURE }) });
  const tour = () => { try { s.menage(); base.sauver(new Date().getDay()); } catch (e) { console.error(e); } }; tour(); setInterval(tour, H).unref(); s.videos.convertir();
  s.listen(port, v.HOTE || '127.0.0.1', () => console.log(`Batima est ouvert : http://${v.HOTE || '127.0.0.1'}:${port}/`));
  for (const x of ['SIGINT', 'SIGTERM']) process.on(x, () => { s.close(() => { base.fermer(); process.exit(0); }); s.closeAllConnections?.(); });
}

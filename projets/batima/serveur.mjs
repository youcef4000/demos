// Serveur de Batima : l'API et, au même endroit, le site et l'application. Node 22, aucune dépendance.
// Lancer :  BATIMA_SECRET=… node serveur.mjs      (voir README.md)
import { createServer } from 'node:http';
import { createReadStream, readFileSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createHash, createHmac, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { CLES, ENVIES, ORDRE, PORTES } from '../../sites/batima/js/immeuble.js';
import { Base } from './base.mjs';
import { bornes, calcule, jourDe, laCle, moisDe, plusMois } from './paie.mjs';
import { Paiement } from './paiement.mjs';
import { courrier } from './courriel.mjs';

const SITE = fileURLToPath(new URL('../../sites/batima/', import.meta.url));
const DEMO = 'https://demos.bornzstudio.com/batima/';
const MIN = 6e4, H = 36e5, JOUR = 864e5, SESSION = 180 * JOUR, RENDRE = 7 * JOUR;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };

class Refus extends Error { constructor(statut, message) { super(message); this.statut = statut; } }
const refuser = (statut, message) => { throw new Refus(statut, message); };
const texte = (v, max) => String(v ?? '').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, ' ').trim().slice(0, max);
const entier = (v, min, max, defaut) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : defaut; };
const lecon = (c) => { const m = /^([a-z]+)-([0-5])$/.exec(c); return m && PORTES[m[1]] ? [m[1], Number(m[2])] : null; };
const date = (t) => new Date(t + H).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const prix = (a) => (a.monnaie === 'eur' ? `${a.montant} €` : `${a.montant.toLocaleString('fr-FR').replace(/\s/g, ' ')} DA`);
const nouvelId = () => randomBytes(12).toString('base64url');

export function creerServeur({ base = new Base(), secret, courriel = courrier(), paiement = new Paiement(), admins = [], adresse = 'http://127.0.0.1:8791', lecons = join(SITE, 'js/lecons'), proxy = false, maintenant = () => Date.now() }) {
  if (!secret || secret.length < 32) throw new Error('BATIMA_SECRET doit faire au moins 32 caractères.');
  const $ = base, sceau = (usage, x) => createHmac('sha256', secret).update(`${usage}|${x}`).digest('hex');
  const LES_ADMINS = new Set(admins.map((m) => m.toLowerCase())), sur = adresse.startsWith('https:'), hoteAttendu = new URL(adresse).host;
  const ecrire = (a, sujet, t) => courriel({ a, sujet, texte: `${t}\n\nBatima\n${adresse}` });
  const discret = (...x) => ecrire(...x).catch((e) => console.error('e-mail non parti :', e.message));
  const auxAdmins = (sujet, t) => { for (const m of LES_ADMINS) discret(m, sujet, t); };
  // Leçons : le fichier entier pour qui a une clé, la première leçon seulement pour les autres.
  const L = Object.fromEntries(ORDRE.map((k) => { const s = readFileSync(join(lecons, `${k}.js`), 'utf8'), b = s.split('/*§*/'); if (b.length !== 6) throw new Error(`${k}.js : six leçons séparées par /*§*/ attendues`); return [k, { entier: s, court: `${b[0].trimEnd().replace(/,$/, '')},null,null,null,null,null];\n` }]; }));

  // ── Freins : trop d'essais, on attend ─────────────────────────────────────────────────
  const freins = new Map();
  const limiter = (quoi, max, duree) => { const t = maintenant(); let f = freins.get(quoi); if (!f || f.fin <= t) freins.set(quoi, (f = { n: 0, fin: t + duree })); if (++f.n > max) refuser(429, 'Trop d’essais. Attends un peu, puis recommence.'); };

  // ── Qui est là ────────────────────────────────────────────────────────────────────────
  const jeton = (req) => /(?:^|;\s*)batima=([\w-]{20,})/.exec(req.headers.cookie || '')?.[1];
  const compte = (req) => { const j = jeton(req); return (j && $.un('SELECT c.* FROM sessions s JOIN comptes c ON c.id = s.compte WHERE s.jeton = ? AND s.expire > ? AND c.mail IS NOT NULL', sceau('session', j), maintenant())) || null; };
  const exiger = (req) => compte(req) || refuser(401, 'Entre d’abord avec ton adresse.');
  const estAdmin = (c) => !!c && LES_ADMINS.has(c.mail);
  const cookie = (v, age) => `batima=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${sur ? '; Secure' : ''}`;

  // ── Clés ──────────────────────────────────────────────────────────────────────────────
  const ouverte = (id, t) => !!$.un("SELECT 1 FROM achats WHERE compte = ? AND statut IN ('paye', 'offert') AND debut <= ? AND fin > ?", id, t, t);
  const finDe = (id) => $.un("SELECT MAX(fin) AS f FROM achats WHERE compte = ? AND statut IN ('paye', 'offert')", id).f || 0;
  function donner(a, statut) { // la durée s'ajoute après la clé en cours
    const t = maintenant(), debut = Math.max(t, finDe(a.compte)), fin = plusMois(debut, laCle(a.cle).duree);
    const premiere = statut === 'paye' && !$.un("SELECT 1 FROM achats WHERE compte = ? AND statut IN ('paye', 'rendu', 'a_rendre') AND id <> ?", a.compte, a.id) ? 1 : 0;
    $.faire('UPDATE achats SET statut = ?, paye_le = ?, debut = ?, fin = ?, premiere = ? WHERE id = ?', statut, t, debut, fin, premiere, a.id); return { debut, fin };
  }
  function encaisser(p, moyen) {
    const a = (p.ref && $.un('SELECT * FROM achats WHERE ref = ?', String(p.ref))) || (p.achat && $.un('SELECT * FROM achats WHERE id = ?', String(p.achat)));
    if (!a || (moyen === 'stripe') !== (a.monnaie === 'eur')) { console.error('paiement inconnu', moyen, p.ref); return; }
    if (p.etat === 'echec') { $.faire("UPDATE achats SET statut = 'echec' WHERE id = ? AND statut = 'attente'", a.id); return; }
    if (p.etat !== 'paye' || !['attente', 'echec'].includes(a.statut)) return; // déjà traité : les prestataires répètent leurs messages
    if (p.montant !== a.montant || p.monnaie !== a.monnaie) { console.error('montant inattendu', a.id, p.montant, p.monnaie); auxAdmins('Un paiement ne correspond pas', `Achat ${a.id} : attendu ${prix(a)}, reçu ${p.montant} ${p.monnaie}. La clé n’a pas été donnée.`); return; }
    const { fin } = $.ensemble(() => { $.faire('UPDATE achats SET paiement = ? WHERE id = ?', p.paiement ? String(p.paiement) : null, a.id); return donner(a, 'paye'); });
    const c = $.un('SELECT mail FROM comptes WHERE id = ?', a.compte);
    if (c?.mail) discret(c.mail, 'Ta clé est prête', `${laCle(a.cle).nom}, ${prix(a)} payés le ${date(maintenant())}.\nElle ouvre toutes les portes jusqu’au ${date(fin)}, et ne se renouvelle pas toute seule.\n\nTu as sept jours pour la rendre et être remboursé : ${adresse}/app/#cle\nNuméro d’achat : ${a.id}`);
  }

  // On garde les paiements et les minutes, sans nom ni adresse : la comptabilité et la paie des formateurs en ont besoin.
  const oublier = (id) => $.ensemble(() => { for (const x of ['sessions', 'vus', 'pas', 'questions']) $.faire(`DELETE FROM ${x} WHERE compte = ?`, id); $.faire("UPDATE comptes SET mail = NULL, nom = '', envie = '', mem = '{}' WHERE id = ?", id); });

  // ── Ce que l'application reçoit ───────────────────────────────────────────────────────
  function etat(c) {
    const t = maintenant(), a = $.un("SELECT * FROM achats WHERE compte = ? AND statut IN ('paye', 'offert') ORDER BY fin DESC LIMIT 1", c.id), der = $.un('SELECT statut, cree_le FROM achats WHERE compte = ? ORDER BY cree_le DESC, rowid DESC LIMIT 1', c.id);
    return { mail: c.mail, nom: c.nom, envie: c.envie, soirs: c.soirs, temps: c.temps, lang: c.lang, mem: JSON.parse(c.mem),
      vus: $.tous('SELECT lecon FROM vus WHERE compte = ?', c.id).map((x) => x.lecon),
      log: $.tous('SELECT t, porte AS k, i, min, ok, g FROM gestes WHERE compte = ? AND t > ? ORDER BY t', c.id, t - 400 * JOUR),
      cle: a ? { id: a.cle, t: a.paye_le, fin: a.fin, eur: a.monnaie === 'eur' } : null, attente: der?.statut === 'attente' && t - der.cree_le < H, mes: mesPortes(c),
      achats: $.tous('SELECT id, cle, montant, monnaie, moyen, statut, paye_le, fin FROM achats WHERE compte = ? AND paye_le IS NOT NULL ORDER BY paye_le', c.id),
      questions: $.tous('SELECT porte AS k, i, texte, reponse FROM questions WHERE compte = ? ORDER BY id DESC LIMIT 60', c.id) };
  }
  function ranger(c, d) {
    const t = maintenant(), mem = JSON.parse(c.mem);
    for (const [k, m] of Object.entries(d.mem || {}).slice(0, 100)) { if (!lecon(k) || typeof m !== 'object' || !m) continue; const x = { r: entier(m.r, 0, 20, 0), t: entier(m.t, 0, t, 0) }; if (!mem[k] || mem[k].t <= x.t) mem[k] = x; }
    $.ensemble(() => {
      $.faire('UPDATE comptes SET nom = ?, envie = ?, soirs = ?, temps = ?, lang = ?, mem = ?, vu_le = ? WHERE id = ?', texte(d.nom, 24) || c.nom, ENVIES[d.envie] ? d.envie : c.envie, [2, 3, 5].includes(d.soirs) ? d.soirs : c.soirs, [5, 15, 30].includes(d.temps) ? d.temps : c.temps, d.lang === 'ar' ? 'ar' : 'fr', JSON.stringify(mem), t, c.id);
      for (const k of (Array.isArray(d.vus) ? d.vus : []).slice(0, 100)) if (typeof k === 'string' && lecon(k)) $.faire('INSERT OR IGNORE INTO vus VALUES (?, ?)', c.id, k);
      for (const e of (Array.isArray(d.log) ? d.log : []).slice(0, 500)) {
        const x = e && lecon(`${e.k}-${e.i}`), q = entier(e?.t, 0, Infinity, 0); if (!x || q > t + 5 * MIN || q < t - 400 * JOUR) continue;
        // seules les minutes regardées avec une clé paient quelqu'un, et 35 jours au plus après coup
        const g = e.g ? 1 : 0, paye = q > t - 35 * JOUR && ouverte(c.id, q) ? 1 : 0;
        $.faire('INSERT OR IGNORE INTO gestes VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', c.id, x[0], x[1], jourDe(q), g, q, g ? entier(e.min, 1, 15, 1) : 1, e.ok ? 1 : 0, paye);
      }
      for (const [k, n] of Object.entries(d.pas || {}).slice(0, 100)) { const x = lecon(k); if (x) $.faire('INSERT INTO pas VALUES (?, ?, ?, ?) ON CONFLICT DO UPDATE SET n = MAX(n, excluded.n)', c.id, x[0], x[1], entier(n, 0, 4, 0)); }
    });
    return etat($.un('SELECT * FROM comptes WHERE id = ?', c.id));
  }

  // ── Le studio d'une porte ─────────────────────────────────────────────────────────────
  const mesPortes = (c) => (estAdmin(c) ? ORDRE : $.tous('SELECT porte FROM portes WHERE mail = ?', c.mail).map((p) => p.porte));
  const saPorte = (c, k) => { const l = mesPortes(c); if (!l.length) refuser(403, 'Aucune porte n’est à ton nom.'); if (k && !l.includes(k)) refuser(403, 'Cette porte n’est pas à toi.'); return k || l[0]; };
  function studio(c, voulue) {
    const k = saPorte(c, voulue), t = maintenant(), j0 = jourDe(t) - 29, mois = moisDe(t), p = calcule($, mois).portes[k], un = 'SELECT COUNT(DISTINCT compte) AS n FROM gestes WHERE porte = ? AND t > ?';
    const jours = Array(30).fill(0); for (const x of $.tous('SELECT jour, SUM(min) AS m FROM gestes WHERE porte = ? AND jour >= ? GROUP BY jour', k, j0)) if (jours[x.jour - j0] !== undefined) jours[x.jour - j0] = x.m;
    const etapes = Array.from({ length: 6 }, () => [0, 0, 0, 0, 0]); for (const x of $.tous('SELECT i, n, COUNT(*) AS c FROM pas WHERE porte = ? GROUP BY i, n', k)) for (let s = 0; s <= x.n; s++) etapes[x.i][s] += x.c;
    const direct = Array(6).fill(null); for (const x of $.tous('SELECT i, AVG(ok) AS a FROM gestes WHERE porte = ? AND g = 1 GROUP BY i', k)) direct[x.i] = Math.round(x.a * 100);
    return { portes: mesPortes(c), porte: k, lien: `${adresse}/?de=${k}`, jours, etapes, direct,
      semaine: { gens: $.un(un, k, t - 7 * JOUR).n, reviennent: $.un('SELECT COUNT(*) AS n FROM (SELECT compte FROM gestes WHERE porte = ? AND t > ? GROUP BY compte HAVING COUNT(DISTINCT i) > 1)', k, t - 7 * JOUR).n },
      questions: $.tous('SELECT q.id, c.nom, q.i, q.texte, q.reponse FROM questions q JOIN comptes c ON c.id = q.compte WHERE q.porte = ? AND (q.reponse IS NULL OR q.repondu_le > ?) ORDER BY q.reponse IS NOT NULL, q.id LIMIT 20', k, t - 2 * JOUR),
      paie: { mois, da: p.da, eur: p.eur, minutes: p.minutes, gestes: p.gestes, amenes: p.amenes, tempsDa: p.tempsDa, gestesDa: p.gestesDa, parrainDa: p.parrainDa },
      relu: Object.fromEntries($.tous('SELECT i, quoi, le FROM relu WHERE porte = ? AND le > ?', k, t - 90 * JOUR).map((r) => [r.i, r.quoi === 'vrai' ? `Relu le ${date(r.le).replace(/ \d{4}$/, '')}` : 'Demandé'])) };
  }

  // Le plus vieux mois pas encore clôturé. On attend le 9 du mois suivant : d'ici là, une clé peut encore être rendue.
  function aClore(t) {
    const p = $.un('SELECT MIN(paye_le) AS t FROM achats WHERE paye_le IS NOT NULL').t; if (!p) return null;
    const der = $.un('SELECT MAX(mois) AS m FROM clotures').m, mois = der ? moisDe(bornes(der)[1]) : moisDe(p); return mois < moisDe(t) ? { mois, ouvrable: t >= bornes(mois)[1] + 8 * JOUR } : null;
  }

  // ── La loge : le tableau de bord de la maison ─────────────────────────────────────────
  function loge() {
    const t = maintenant(), mois = moisDe(t), c = calcule($, mois), actifs = (x) => $.un("SELECT COUNT(DISTINCT compte) AS n FROM achats WHERE statut IN ('paye', 'offert') AND debut <= ? AND fin > ?", x, x).n, [d] = bornes(mois);
    const tenues = Object.fromEntries($.tous('SELECT * FROM portes').map((p) => [p.porte, p])), attente = Object.fromEntries($.tous('SELECT porte, COUNT(*) AS n FROM questions WHERE reponse IS NULL GROUP BY porte').map((x) => [x.porte, x.n]));
    const gens = Object.fromEntries($.tous('SELECT porte, COUNT(DISTINCT compte) AS n FROM gestes WHERE t >= ? GROUP BY porte', d).map((x) => [x.porte, x.n]));
    const enc = (m) => $.un("SELECT COALESCE(SUM(montant), 0) AS s FROM achats WHERE statut = 'paye' AND monnaie = ? AND paye_le >= ?", m, d).s;
    const cl = aClore(t);
    return { mois, abonnes: { actifs: actifs(t), semaine: $.un("SELECT COUNT(*) AS n FROM achats WHERE statut = 'paye' AND paye_le > ?", t - 7 * JOUR).n, finissent: $.un("SELECT COUNT(*) AS n FROM (SELECT MAX(fin) AS f FROM achats WHERE statut IN ('paye', 'offert') GROUP BY compte) WHERE f > ? AND f < ?", t, t + 7 * JOUR).n, comptes: $.un('SELECT COUNT(*) AS n FROM comptes WHERE mail IS NOT NULL').n },
      semaines: Array.from({ length: 12 }, (_, i) => actifs(t - (11 - i) * 7 * JOUR)), argent: { encaisseDa: enc('da'), encaisseEur: enc('eur'), da: c.total.da, eur: c.total.eur },
      portes: ORDRE.map((k) => ({ porte: k, nom: tenues[k]?.nom || '', mail: tenues[k]?.mail || '', gens: gens[k] || 0, minutes: c.portes[k].minutes, da: c.portes[k].da, eur: c.portes[k].eur, questions: attente[k] || 0 })),
      cloture: cl, versements: $.tous('SELECT porte, mail, nom, SUM(da) AS da, SUM(eur) AS eur, MIN(mois) AS du, MAX(mois) AS au FROM releves WHERE verse_le IS NULL GROUP BY porte, mail HAVING SUM(da) > 0 OR SUM(eur) > 0 ORDER BY au, porte')
        .map((v) => ({ ...v, pret: v.da >= 2000 || v.eur >= 15 || tenues[v.porte]?.mail !== v.mail })),
      verses: $.tous('SELECT porte, nom, SUM(da) AS da, SUM(eur) AS eur, verse_le AS le FROM releves WHERE verse_le > ? GROUP BY porte, mail, verse_le ORDER BY verse_le DESC LIMIT 12', t - 40 * JOUR),
      rembourser: $.tous("SELECT a.id, COALESCE(c.mail, 'compte effacé') AS mail, a.montant, a.monnaie, a.moyen, a.ref, a.rendu_le AS le FROM achats a LEFT JOIN comptes c ON c.id = a.compte WHERE a.statut = 'a_rendre' ORDER BY a.rendu_le"),
      candidatures: $.tous('SELECT * FROM candidatures WHERE vue = 0 ORDER BY id DESC LIMIT 30'), relire: $.tous("SELECT porte, i, le FROM relu WHERE quoi = 'retourner' ORDER BY le DESC LIMIT 20") };
  }

  // ── Routes ────────────────────────────────────────────────────────────────────────────
  const ROUTES = {
    'GET /sante': () => ({ ok: true }),
    'POST /code': async ({ d, ip }) => {
      const mail = texte(d.mail, 120).toLowerCase(); if (!/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[a-z]{2,}$/.test(mail)) refuser(400, 'Cette adresse n’a pas l’air complète.');
      limiter(`code-ip ${ip}`, 20, H); limiter(`code ${mail}`, 3, H);
      const code = String(randomInt(0, 1e6)).padStart(6, '0');
      $.faire('INSERT INTO codes VALUES (?, ?, 0, ?) ON CONFLICT DO UPDATE SET code = excluded.code, essais = 0, expire = excluded.expire', mail, sceau('code', `${mail}|${code}`), maintenant() + 10 * MIN);
      try { await ecrire(mail, `${code.slice(0, 3)} ${code.slice(3)}, ton code Batima`, `Ton code : ${code.slice(0, 3)} ${code.slice(3)}\nIl marche dix minutes. Si tu n’as rien demandé, ignore ce message.`); } catch (e) { console.error(e.message); refuser(502, 'Le message n’est pas parti. Réessaie dans un instant.'); }
      return { ok: true };
    },
    'POST /entrer': ({ d, ip, res }) => {
      const mail = texte(d.mail, 120).toLowerCase(), code = texte(d.code, 6), t = maintenant(); limiter(`entrer ${ip}`, 40, H);
      const r = $.un('SELECT * FROM codes WHERE mail = ? AND expire > ?', mail, t); if (!r) refuser(400, 'Ce code a expiré. Demande-en un autre.');
      if (r.essais >= 5) refuser(429, 'Trop d’essais. Demande un autre code.');
      $.faire('UPDATE codes SET essais = essais + 1 WHERE mail = ?', mail);
      if (!timingSafeEqual(Buffer.from(r.code), Buffer.from(sceau('code', `${mail}|${code}`)))) refuser(400, 'Ce n’est pas le bon code.');
      $.faire('DELETE FROM codes WHERE mail = ?', mail);
      let c = $.un('SELECT * FROM comptes WHERE mail = ?', mail);
      if (!c) { $.faire('INSERT INTO comptes (id, mail, nom, cree_le, vu_le) VALUES (?, ?, ?, ?, ?)', nouvelId(), mail, texte(d.nom, 24), t, t); c = $.un('SELECT * FROM comptes WHERE mail = ?', mail); }
      const j = randomBytes(32).toString('base64url'); $.faire('INSERT INTO sessions VALUES (?, ?, ?)', sceau('session', j), c.id, t + SESSION);
      res.setHeader('Set-Cookie', cookie(j, SESSION / 1000)); return etat(c);
    },
    'POST /sortir': ({ req, res }) => { const j = jeton(req); if (j) $.faire('DELETE FROM sessions WHERE jeton = ?', sceau('session', j)); res.setHeader('Set-Cookie', cookie('', 0)); return { ok: true }; },
    'GET /etat': ({ req }) => { const c = exiger(req); $.faire('UPDATE comptes SET vu_le = ? WHERE id = ?', maintenant(), c.id); return etat(c); },
    'POST /etat': ({ req, d }) => ranger(exiger(req), d),
    'DELETE /compte': ({ req, res }) => {
      oublier(exiger(req).id); res.setHeader('Set-Cookie', cookie('', 0)); return { ok: true };
    },
    'POST /payer': async ({ req, d }) => {
      const c = exiger(req), k = laCle(d.cle), monnaie = d.monnaie === 'eur' ? 'eur' : 'da'; if (!k) refuser(400, 'Choisis une clé.'); limiter(`payer ${c.id}`, 12, H);
      if (!paiement.pret(monnaie)) refuser(503, monnaie === 'da' ? 'Le paiement en dinars n’est pas encore ouvert.' : 'Le paiement en euros n’est pas encore ouvert.');
      const de = PORTES[d.de] && $.un('SELECT mail FROM portes WHERE porte = ?', d.de), a = { id: nouvelId(), compte: c.id, cle: k.id, monnaie, montant: k[monnaie], moyen: monnaie === 'eur' ? 'carte' : d.moyen === 'cib' ? 'cib' : 'edahabia' };
      $.faire("INSERT INTO achats (id, compte, cle, monnaie, montant, moyen, statut, de, cree_le) VALUES (?, ?, ?, ?, ?, ?, 'attente', ?, ?)", a.id, a.compte, a.cle, a.monnaie, a.montant, a.moyen, de && de.mail !== c.mail ? d.de : null, maintenant());
      try { const p = await paiement.ouvrir(a, { nom: k.nom, mail: c.mail, adresse }); if (!p.url || !p.ref) throw new Error('réponse sans adresse de paiement'); $.faire('UPDATE achats SET ref = ? WHERE id = ?', p.ref, a.id); return { url: p.url }; }
      catch (e) { console.error(e.message); $.faire("UPDATE achats SET statut = 'echec' WHERE id = ?", a.id); refuser(502, 'La banque ne répond pas. Rien n’a été débité. Réessaie dans un instant.'); }
    },
    'POST /rembourser': async ({ req }) => {
      const c = exiger(req), t = maintenant(), a = $.un("SELECT * FROM achats WHERE compte = ? AND statut = 'paye' ORDER BY fin DESC LIMIT 1", c.id);
      if (!a) refuser(400, 'Tu n’as pas de clé à rendre.'); if (t - a.paye_le > RENDRE) refuser(400, 'Les sept jours sont passés. Écris-nous depuis la page Aide.');
      // la clé se ferme d'abord : deux clics ne remboursent pas deux fois
      if (!$.faire("UPDATE achats SET statut = 'a_rendre', rendu_le = ?, fin = MIN(fin, MAX(debut, ?)) WHERE id = ? AND statut = 'paye'", t, t, a.id).changes) refuser(409, 'C’est déjà fait.');
      let auto = false; try { auto = await paiement.rembourser(a); } catch (e) { console.error(e.message); }
      if (auto) $.faire("UPDATE achats SET statut = 'rendu' WHERE id = ?", a.id); else auxAdmins('Un remboursement à faire', `${c.mail} rend sa clé : ${prix(a)}, ${a.moyen}, paiement ${a.ref}.\nÀ faire à la main, puis à cocher dans la loge : ${adresse}/loge/`);
      discret(c.mail, 'Ta clé est rendue', `On te rembourse ${prix(a)}. ${auto ? 'L’argent arrive sur ta carte en cinq à dix jours.' : 'On s’en occupe à la main, sous sept jours.'}\nTes lampes et tes fenêtres restent.\nNuméro d’achat : ${a.id}`);
      return { message: auto ? `${prix(a)} reviennent sur ta carte en cinq à dix jours.` : `On te rembourse ${prix(a)} sous sept jours. Tu as reçu un message de confirmation.` };
    },
    'POST /question': ({ req, d }) => {
      const c = exiger(req), x = lecon(`${d.k}-${d.i}`), q = texte(d.texte, 600); if (!x || !q) refuser(400, 'Écris ta question.'); limiter(`question ${c.id}`, 10, JOUR);
      $.faire('INSERT INTO questions (compte, porte, i, texte, cree_le) VALUES (?, ?, ?, ?, ?)', c.id, x[0], x[1], q, maintenant());
      const p = $.un('SELECT mail FROM portes WHERE porte = ?', x[0]), m = `${c.nom || 'Quelqu’un'}, leçon « ${PORTES[x[0]].lecons[x[1]]} » :\n\n${q}\n\nRépondre : ${adresse}/studio/`; if (p) discret(p.mail, 'On sonne chez toi', m); else auxAdmins(`Question à la porte ${PORTES[x[0]].nom}`, m);
      return { ok: true };
    },
    'POST /candidature': ({ d, ip }) => {
      limiter(`candidature ${ip}`, 5, H); const v = ['nom', 'metier', 'ville', 'lien', 'contact', 'geste'].map((k) => texte(d[k], k === 'geste' ? 600 : 160)); if (!v[0] || !v[1] || !v[4] || !v[5]) refuser(400, 'Il manque ton nom, ton métier, ton geste ou un moyen de te répondre.');
      $.faire('INSERT INTO candidatures (nom, metier, ville, lien, contact, geste, cree_le) VALUES (?, ?, ?, ?, ?, ?, ?)', ...v, maintenant()); auxAdmins('Quelqu’un propose une porte', `${v[0]}, ${v[1]}${v[2] ? `, ${v[2]}` : ''}\n« ${v[5]} »\n${v[3]}\nRépondre à : ${v[4]}`); return { ok: true };
    },
    'GET /studio': ({ req, q }) => studio(exiger(req), q.get('porte') || ''),
    'POST /studio/repondre': ({ req, d }) => {
      const c = exiger(req), q = $.un('SELECT q.*, c.mail, c.nom FROM questions q JOIN comptes c ON c.id = q.compte WHERE q.id = ?', entier(d.id, 0, 2 ** 40, 0)), r = texte(d.texte, 600); if (!q) refuser(404, 'Cette question n’existe plus.'); saPorte(c, q.porte); if (!r) refuser(400, 'Écris ta réponse.'); if (q.reponse) refuser(409, 'Déjà répondu.');
      $.faire('UPDATE questions SET reponse = ?, repondu_le = ? WHERE id = ?', r, maintenant(), q.id); if (q.mail) discret(q.mail, 'On t’a répondu', `Ta question sur « ${PORTES[q.porte].lecons[q.i]} » :\n${q.texte}\n\nLa réponse :\n${r}\n\n${adresse}/app/#porte/${q.porte}`); return { ok: true };
    },
    'POST /studio/relu': ({ req, d }) => {
      const c = exiger(req), x = lecon(`${d.porte}-${d.i}`), quoi = d.quoi === 'retourner' ? 'retourner' : 'vrai'; if (!x) refuser(400, 'Leçon inconnue.'); saPorte(c, x[0]);
      $.faire('INSERT INTO relu VALUES (?, ?, ?, ?) ON CONFLICT DO UPDATE SET quoi = excluded.quoi, le = excluded.le', x[0], x[1], quoi, maintenant()); if (quoi === 'retourner') auxAdmins('Une leçon à retourner', `Porte ${PORTES[x[0]].nom}, « ${PORTES[x[0]].lecons[x[1]]} ».`); return { ok: true };
    },
    'GET /loge': ({ req }) => { admin(req); return loge(); },
    'POST /loge/porte': ({ req, d }) => {
      admin(req); if (!PORTES[d.porte]) refuser(400, 'Porte inconnue.'); const mail = texte(d.mail, 120).toLowerCase(), nom = texte(d.nom, 40);
      if (!mail && !nom) $.faire('DELETE FROM portes WHERE porte = ?', d.porte); else { if (!/^\S+@\S+\.\S+$/.test(mail) || !nom) refuser(400, 'Il faut un nom et une adresse e-mail.'); $.faire('INSERT INTO portes VALUES (?, ?, ?, ?) ON CONFLICT DO UPDATE SET mail = excluded.mail, nom = excluded.nom, depuis = excluded.depuis', d.porte, mail, nom, maintenant()); discret(mail, 'Ta porte est ouverte', `${nom}, la porte ${PORTES[d.porte].nom} est à toi.\n\nTon studio : ${adresse}/studio/ (entre avec cette adresse)\nTon lien, pour que les gens que tu amènes comptent dans ta paie : ${adresse}/?de=${d.porte}`); }
      return loge();
    },
    'POST /loge/offrir': ({ req, d }) => {
      admin(req); const mail = texte(d.mail, 120).toLowerCase(), k = laCle(d.cle), c = $.un('SELECT * FROM comptes WHERE mail = ?', mail); if (!k) refuser(400, 'Choisis une clé.'); if (!c) refuser(404, 'Cette personne doit d’abord entrer une fois dans l’application.');
      const id = nouvelId(); $.faire("INSERT INTO achats (id, compte, cle, monnaie, montant, moyen, statut, cree_le) VALUES (?, ?, ?, 'da', 0, 'offert', 'attente', ?)", id, c.id, k.id, maintenant()); const { fin } = donner({ id, compte: c.id, cle: k.id }, 'offert'); discret(mail, 'Une clé pour toi', `La maison t’offre une clé. Elle ouvre toutes les portes jusqu’au ${date(fin)}.\n${adresse}/app/`); return loge();
    },
    'POST /loge/rembourse': ({ req, d }) => { admin(req); if (!$.faire("UPDATE achats SET statut = 'rendu' WHERE id = ? AND statut = 'a_rendre'", texte(d.id, 40)).changes) refuser(404, 'Déjà coché.'); return loge(); },
    'POST /loge/candidature': ({ req, d }) => { admin(req); $.faire('UPDATE candidatures SET vue = 1 WHERE id = ?', entier(d.id, 0, 2 ** 40, 0)); return loge(); },
    'POST /loge/cloturer': ({ req }) => {
      admin(req); const l = aClore(maintenant()); if (!l) refuser(409, 'Tous les mois finis sont clôturés.'); if (!l.ouvrable) refuser(409, 'Attends le 9 du mois : les clés du dernier jour peuvent encore être rendues.');
      const c = calcule($, l.mois); $.ensemble(() => { $.faire('INSERT INTO clotures VALUES (?, ?)', l.mois, maintenant()); for (const p of $.tous('SELECT * FROM portes')) { const x = c.portes[p.porte]; $.faire('INSERT INTO releves (mois, porte, mail, nom, da, eur, minutes, gestes, amenes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)', l.mois, p.porte, p.mail, p.nom, Math.round(x.da), Math.round(x.eur * 100) / 100, x.minutes, x.gestes, x.amenes); } }); return loge();
    },
    'POST /loge/verse': ({ req, d }) => { admin(req); const p = texte(d.porte, 20), m = texte(d.mail, 120), r = $.un('SELECT nom, mail, SUM(da) AS da, SUM(eur) AS eur, SUM(minutes) AS minutes, SUM(gestes) AS gestes, SUM(amenes) AS amenes FROM releves WHERE porte = ? AND mail = ? AND verse_le IS NULL', p, m); if (!r.mail) refuser(404, 'Déjà coché.'); $.faire('UPDATE releves SET verse_le = ? WHERE porte = ? AND mail = ? AND verse_le IS NULL', maintenant(), p, m); discret(r.mail, 'Ta paie est partie', `${r.nom}, on t’a versé ${r.da.toLocaleString('fr-FR').replace(/\s/g, ' ')} DA${r.eur ? ` et ${r.eur.toFixed(2).replace('.', ',')} €` : ''}.\n${r.minutes} minutes regardées, ${r.gestes} gestes réussis, ${r.amenes} personnes amenées.`); return loge(); },
  };
  const admin = (req) => { const c = exiger(req); if (!estAdmin(c)) refuser(403, 'La loge est réservée à la maison.'); return c; };

  async function corps(req, max) { const l = []; let n = 0; for await (const b of req) { n += b.length; if (n > max) refuser(413, 'C’est trop lourd.'); l.push(b); } return Buffer.concat(l).toString('utf8'); }

  async function api(req, res, url) {
    const chemin = url.pathname.slice(4), ip = (proxy && String(req.headers['x-forwarded-for'] || '').split(',').at(-1).trim()) || req.socket.remoteAddress;
    if (req.method === 'POST' && (chemin === '/chargily' || chemin === '/stripe')) {
      const brut = await corps(req, 2e5), p = chemin === '/stripe' ? paiement.lireStripe(brut, req.headers['stripe-signature'], maintenant()) : paiement.lireChargily(brut, req.headers.signature);
      if (!p) refuser(403, 'Signature refusée.'); encaisser(p, chemin.slice(1)); return { ok: true };
    }
    const f = ROUTES[`${req.method} ${chemin}`]; if (!f) refuser(404, 'Rien à cette adresse.');
    let d = {};
    if (req.method !== 'GET') {
      // seul le site lui-même peut faire agir quelqu'un
      if (req.headers.origin && new URL(req.headers.origin).host !== (sur ? hoteAttendu : req.headers.host)) refuser(403, 'Origine refusée.');
      if (req.method === 'POST') { if (!String(req.headers['content-type']).startsWith('application/json')) refuser(415, 'Format refusé.'); try { d = JSON.parse((await corps(req, 3e5)) || '{}'); } catch (e) { if (e instanceof Refus) throw e; refuser(400, 'Message illisible.'); } if (!d || typeof d !== 'object' || Array.isArray(d)) refuser(400, 'Message illisible.'); }
    }
    return f({ req, res, d, ip, q: url.searchParams });
  }

  // ── Le site ───────────────────────────────────────────────────────────────────────────
  // Sur le vrai site, les phrases « démonstration » disparaissent et les adresses deviennent les bonnes.
  const vraie = (h) => h.replace(/<!--demo-->[\s\S]*?<!--\/demo-->/g, '').replace(/<!--vrai([\s\S]*?)-->/g, '$1').replaceAll(DEMO, `${adresse}/`);
  async function fichier(req, res, url) {
    let p; try { p = decodeURIComponent(url.pathname); } catch { refuser(400, 'Adresse illisible.'); }
    const envoyer = (corps_, type, cache) => { const b = Buffer.from(corps_), e = `"${createHash('sha1').update(b).digest('base64url')}"`; res.setHeader('Content-Type', type); res.setHeader('Cache-Control', cache); res.setHeader('ETag', e); if (req.headers['if-none-match'] === e) { res.statusCode = 304; return res.end(); } res.setHeader('Content-Length', b.length); res.end(req.method === 'HEAD' ? undefined : b); };
    if (p === '/js/config.js') return envoyer("export const API='/api';\n", TYPES['.js'], 'no-cache');
    const l = /^\/js\/lecons\/([a-z]+)\.js$/.exec(p);
    if (l && L[l[1]]) { const c = compte(req); return envoyer(c && (ouverte(c.id, maintenant()) || mesPortes(c).includes(l[1])) ? L[l[1]].entier : L[l[1]].court, TYPES['.js'], 'private, no-cache'); }
    // le registre (chiffres et stratégie) n'est ouvert qu'à la maison
    if (/^\/pilotage(\/|$)/.test(p) && !estAdmin(compte(req))) return perdu(req, res);
    if (p.endsWith('/')) p += 'index.html';
    const f = normalize(join(SITE, p)), type = TYPES[extname(f)]; if (!f.startsWith(SITE.endsWith(sep) ? SITE : SITE + sep) || p.split('/').some((x) => x.startsWith('.'))) return perdu(req, res);
    const s = await stat(f).catch(() => null); if (s?.isDirectory()) { res.writeHead(301, { Location: `${url.pathname}/` }); return res.end(); }
    if (!s || !type) return perdu(req, res);
    if (type.startsWith('text/html')) return envoyer(vraie(await readFile(f, 'utf8')), type, 'no-cache');
    if (/text|manifest/.test(type)) return envoyer(await readFile(f), type, 'no-cache');
    res.setHeader('Content-Type', type); res.setHeader('Cache-Control', 'public, max-age=604800'); res.setHeader('Accept-Ranges', 'bytes');
    // les iPhone demandent le son par morceaux
    const r = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || ''); let a = 0, z = s.size - 1;
    if (r && (r[1] || r[2])) { if (r[1]) { a = Number(r[1]); if (r[2]) z = Math.min(z, Number(r[2])); } else a = Math.max(0, s.size - Number(r[2])); if (a > z) { res.writeHead(416, { 'Content-Range': `bytes */${s.size}` }); return res.end(); } res.statusCode = 206; res.setHeader('Content-Range', `bytes ${a}-${z}/${s.size}`); }
    res.setHeader('Content-Length', z - a + 1); if (req.method === 'HEAD') return res.end(); createReadStream(f, { start: a, end: z }).on('error', () => res.destroy()).pipe(res);
  }
  const perdu = (req, res) => { res.writeHead(404, { 'Content-Type': TYPES['.html'] }); res.end('<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Batima, porte introuvable</title><link rel="stylesheet" href="/css/batima.css"><main style="padding:12vh 24px;max-width:640px;margin:auto"><h1 style="font-size:3rem">Personne à cette porte.</h1><p style="margin:20px 0 28px">L’adresse a changé, ou n’a jamais existé.</p><a class="sonne" href="/">Revenir à l’entrée</a></main></html>'); };

  const serveur = createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin'); res.setHeader('Content-Security-Policy', "frame-ancestors 'none'"); if (sur) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
    try {
      const url = new URL(req.url, 'http://x');
      if (!url.pathname.startsWith('/api/')) { if (req.method !== 'GET' && req.method !== 'HEAD') refuser(405, 'Non.'); return await fichier(req, res, url); }
      const d = await api(req, res, url); res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(d));
    } catch (e) {
      if (!(e instanceof Refus)) console.error(e); if (res.headersSent) return res.destroy();
      res.statusCode = e instanceof Refus ? e.statut : 500; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify({ message: e instanceof Refus ? e.message : 'Le serveur a un problème. Réessaie dans un instant.' }));
    }
  });
  // ── Chaque heure : ménage, et un mot une semaine avant la fin d'une clé ───────────────
  serveur.menage = () => {
    const t = maintenant(); $.faire('DELETE FROM codes WHERE expire < ?', t); $.faire('DELETE FROM sessions WHERE expire < ?', t); $.faire("UPDATE achats SET statut = 'echec' WHERE statut = 'attente' AND cree_le < ?", t - 3 * JOUR); for (const [k, f] of freins) if (f.fin < t) freins.delete(k);
    // trois ans sans venir : le compte est effacé, comme promis dans les règles
    for (const c of $.tous('SELECT id FROM comptes WHERE mail IS NOT NULL AND vu_le < ?', t - 1096 * JOUR)) if (finDe(c.id) < t) oublier(c.id);
    for (const a of $.tous("SELECT a.id, a.fin, c.mail, c.nom FROM achats a JOIN comptes c ON c.id = a.compte WHERE a.statut = 'paye' AND a.prevenu = 0 AND a.fin > ? AND a.fin < ? AND c.mail IS NOT NULL AND a.fin = (SELECT MAX(fin) FROM achats b WHERE b.compte = a.compte AND b.statut IN ('paye', 'offert'))", t, t + 7 * JOUR)) { $.faire('UPDATE achats SET prevenu = 1 WHERE id = ?', a.id); discret(a.mail, 'Ta clé finit bientôt', `${a.nom ? `${a.nom}, ta` : 'Ta'} clé s’arrête le ${date(a.fin)}. Rien ne sera prélevé.\nTu restes ? ${adresse}/app/#cle/an\nSinon, tes lampes et tes fenêtres t’attendent, et la première leçon de chaque porte reste ouverte.`); }
  };
  return serveur;
}

// ── Lancement ────────────────────────────────────────────────────────────────────────────
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const v = process.env, prod = v.NODE_ENV === 'production';
  if (prod && !(v.BATIMA_ADRESSE || '').startsWith('https://')) throw new Error('En production, BATIMA_ADRESSE doit commencer par https://');
  if (prod && !v.RESEND_CLE) throw new Error('En production, RESEND_CLE est obligatoire : sans elle, personne ne reçoit son code.');
  const port = Number(v.PORT || 8791), base = new Base(v.BATIMA_BASE || 'batima.db');
  const s = creerServeur({ base, secret: v.BATIMA_SECRET, adresse: (v.BATIMA_ADRESSE || `http://127.0.0.1:${port}`).replace(/\/$/, ''), proxy: v.PROXY === '1', admins: (v.BATIMA_ADMINS || '').split(',').map((x) => x.trim()).filter(Boolean), ...(v.BATIMA_LECONS ? { lecons: v.BATIMA_LECONS } : {}),
    courriel: courrier({ cle: v.RESEND_CLE, ...(v.COURRIEL_DE ? { de: v.COURRIEL_DE } : {}) }), paiement: new Paiement({ chargily: v.CHARGILY_CLE, stripe: v.STRIPE_CLE, stripeSignature: v.STRIPE_SIGNATURE }) });
  const tour = () => { try { s.menage(); base.sauver(new Date().getDay()); } catch (e) { console.error(e); } }; tour(); setInterval(tour, H).unref();
  s.listen(port, v.HOTE || '127.0.0.1', () => console.log(`Batima est ouvert : http://${v.HOTE || '127.0.0.1'}:${port}/`));
  for (const x of ['SIGINT', 'SIGTERM']) process.on(x, () => { s.close(() => { base.fermer(); process.exit(0); }); s.closeAllConnections?.(); });
}

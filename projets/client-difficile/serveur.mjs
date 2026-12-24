// Le serveur de Client Difficile : l'API, et au même endroit le site et l'application. Node 22, aucune dépendance.
// Lancer :  CD_SECRET=… OPENROUTER_CLE=… node serveur.mjs      (voir README.md)
import { createServer } from 'node:http';
import { mkdirSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createCipheriv, createDecipheriv, createHash, createHmac, hkdfSync, randomBytes, randomInt } from 'node:crypto';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { CHAMPS } from '../../sites/client-difficile/js/scenarios.js';
import { MARQUE, MODELES_AGENT, OFFRES } from '../../sites/client-difficile/js/offres.js';
import { AgentMuet, modeleJson, ouvrirAgent, verifierAdresse } from './agent.mjs';
import { Base } from './base.mjs';
import { Controles, JOUR, SEMAINE, formule, nouvelId } from './controles.mjs';
import { courrier } from './courriel.mjs';
import { OpenRouter } from './ia.mjs';
import { MODELES, Moteur } from './moteur.mjs';
import { Paiement } from './paiement.mjs';

const SITE = fileURLToPath(new URL('../../sites/client-difficile/', import.meta.url)), DEMO = 'https://demos.bornzstudio.com/client-difficile/';
const MIN = 6e4, H = 36e5, SESSION = 90 * JOUR, MOIS = 31 * JOUR;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8' };

class Refus extends Error { constructor(statut, message) { super(message); this.statut = statut; } }
const refuser = (statut, message) => { throw new Refus(statut, message); };
const texte = (v, max) => (typeof v === 'string' ? v : '').replace(/\r/g, '').trim().slice(0, max);
const mailDe = (v) => { const m = texte(v, 120).toLowerCase(); if (!/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[a-z]{2,}$/.test(m)) refuser(400, 'Cette adresse n’a pas l’air complète.'); return m; };
// a.b+promo@gmail.com et ab@gmail.com sont la même boîte : une seule bienvenue
const memeBoite = (m) => { let [a, d] = m.split('@'); a = a.split('+')[0]; if (d === 'gmail.com' || d === 'googlemail.com') { a = a.replaceAll('.', ''); d = 'gmail.com'; } return `${a}@${d}`; };

// Ce que les clients nous confient (adresse, clé et consignes de leur agent) est chiffré dans la base.
export function coffreFort(secret) {
  const cle = Buffer.from(hkdfSync('sha256', secret, 'client-difficile', 'branchements', 32));
  return {
    fermer(o) { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', cle, iv), b = Buffer.concat([c.update(JSON.stringify(o), 'utf8'), c.final()]); return Buffer.concat([iv, c.getAuthTag(), b]).toString('base64'); },
    ouvrir(t) { const b = Buffer.from(t, 'base64'), d = createDecipheriv('aes-256-gcm', cle, b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8')); },
  };
}

export function creerServeur({ base = new Base(), secret, ia = new OpenRouter(), modeles = MODELES, courriel = courrier(), paiement = new Paiement(), admins = [], adresse = 'http://127.0.0.1:8796', proxy = false, prive = false, plafond = 5, maintenant = Date.now, resoudre, envoyer }) {
  if (!secret || secret.length < 32) throw new Error('CD_SECRET doit faire au moins 32 caractères.');
  const $ = base, coffre = coffreFort(secret), sceau = (usage, x) => createHmac('sha256', secret).update(`${usage}|${x}`).digest('hex'), sur = adresse.startsWith('https:'), hoteAttendu = new URL(adresse).host, LES_ADMINS = new Set(admins.map((m) => m.toLowerCase()));
  const ecrire = (a, sujet, t) => courriel({ a, sujet, texte: `${t}\n\n${MARQUE.nom}\n${adresse}/app/` }).catch((e) => console.error('e-mail non parti :', e.message));
  const prevenir = (sujet, t) => { for (const m of LES_ADMINS) ecrire(m, sujet, t); };
  const ouvrir = (b, o) => ouvrirAgent(b, { ...o, resoudre, ...(envoyer ? { envoyer } : {}) });
  const controles = new Controles({ base, ia, coffre, moteur: new Moteur({ ia, modeles }), ecrire, prevenir, maintenant, ouvrir, rendreEclair: (id) => { const m = $.un('SELECT mail FROM comptes WHERE id = ?', id)?.mail; if (m) $.faire('DELETE FROM bienvenus WHERE empreinte = ?', sceau('boite', memeBoite(m))); } });

  const freins = new Map();
  const limiter = (quoi, max, duree) => { const t = maintenant(); let f = freins.get(quoi); if (!f || f.fin <= t) freins.set(quoi, (f = { n: 0, fin: t + duree })); if (++f.n > max) refuser(429, 'Trop d’essais d’un coup. Attendez un peu et recommencez.'); };

  // ── Qui est là
  const jeton = (req) => /(?:^|;\s*)cdifficile=([\w-]{20,})/.exec(req.headers.cookie || '')?.[1];
  const exiger = (req) => { const j = jeton(req); return (j && $.un('SELECT c.* FROM sessions s JOIN comptes c ON c.id = s.compte WHERE s.jeton = ? AND s.expire > ? AND c.mail IS NOT NULL', sceau('session', j), maintenant())) || refuser(401, 'Connectez-vous d’abord avec votre adresse.'); };
  const cookie = (v, age) => `cdifficile=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${sur ? '; Secure' : ''}`;
  const eclairOffert = (c) => !$.un('SELECT 1 FROM bienvenus WHERE empreinte = ?', sceau('boite', memeBoite(c.mail)));
  const moi = (id) => { const c = $.un('SELECT * FROM comptes WHERE id = ?', id), f = formule(c, maintenant()); return { mail: c.mail, controles: c.controles, formule: f ? c.formule : '', agentsSuivis: f?.agents || 0, abonne: !!c.stripe_abonnement, marque: c.marque, eclair: eclairOffert(c), paiement: paiement.pret, modeles: MODELES_AGENT }; };

  // ── Agents
  function leBranchement(d, ancien) {
    const b = d && typeof d === 'object' ? d : {}, cle = texte(b.cle, 500) || (ancien && ancien.type === b.type && ancien.adresse === texte(b.adresse, 500) ? ancien.cle : '') || ''; // une clé gardée ne part jamais vers une nouvelle adresse
    if (/[\r\n]/.test(cle)) refuser(400, 'La clé ne doit pas contenir de retour à la ligne.');
    if (b.type === 'consignes') { const consignes = texte(b.consignes, 20000); if (consignes.length < 20) refuser(400, 'Collez les consignes de votre agent.'); if (!MODELES_AGENT.some((m) => m.id === b.modele)) refuser(400, 'Choisissez le modèle de votre agent.'); return { type: 'consignes', consignes, modele: b.modele }; }
    if (b.type === 'compatible') return { type: 'compatible', adresse: texte(b.adresse, 500), modele: texte(b.modele, 120), cle };
    if (b.type === 'webhook') {
      const entete = texte(b.entete, 60) || 'Authorization', corps = texte(b.corps, 4000), chemin = texte(b.chemin, 120);
      if (!/^[A-Za-z][\w-]*$/.test(entete) || /^(host|content-|connection|transfer-|cookie)/i.test(entete)) refuser(400, 'Ce nom d’en-tête n’est pas permis.'); if (chemin && !/^[\w-]+(\.[\w-]+)*$/.test(chemin)) refuser(400, 'L’emplacement de la réponse s’écrit comme ceci : data.reply');
      if (corps && !corps.includes('{{message}}') && !corps.includes('{{historique}}')) refuser(400, 'Le corps à envoyer doit contenir {{message}}.'); modeleJson(corps, { message: '', session: '', historique: [] }); return { type: 'webhook', adresse: texte(b.adresse, 500), corps, chemin, entete, cle };
    }
    return refuser(400, 'Choisissez comment brancher votre agent.');
  }
  const laFiche = (d) => { const f = {}; for (const [k, c] of Object.entries(CHAMPS)) { const v = texte(d?.[k], c.max); if (v) f[k] = v; else if (c.requis) refuser(400, `Il manque : ${c.nom.toLowerCase()}.`); } return f; };
  const monAgent = (c, id) => $.un('SELECT * FROM agents WHERE id = ? AND compte = ?', texte(id, 40), c.id) || refuser(404, 'Cet agent n’existe plus.');
  const montrerAgent = (a) => { const { cle, ...b } = coffre.ouvrir(a.branchement); return { id: a.id, fiche: JSON.parse(a.fiche), branchement: { ...b, aCle: !!cle }, suivi: !!a.suivi, prochain: a.suivi ? a.prochain : 0 }; };
  const montrer = (x, entier = true) => ({ id: x.id, agent: x.agent, date: new Date(x.fini_le || x.cree_le).toISOString(), mode: 'auto', sorte: x.sorte, origine: x.origine, statut: x.statut, note: x.note, message: x.message, partage: x.partage ? `${adresse}/app/#partage/${x.partage}` : '', fiche: JSON.parse(x.fiche), ...(entier ? { resultats: JSON.parse(x.resultats) } : { faits: JSON.parse(x.resultats).length }) });

  // ── Paiement
  function encaisser(p) {
    const t = maintenant();
    if (p.quoi === 'echec') $.faire("UPDATE achats SET statut = 'echec' WHERE id = ? AND statut = 'attente'", String(p.achat));
    if (p.quoi === 'achat') {
      const a = $.un('SELECT * FROM achats WHERE id = ?', String(p.achat)); if (!a || a.statut === 'paye') return;
      if (p.montant !== a.montant || p.monnaie !== 'eur' || (a.ref && a.ref !== p.ref)) { console.error('Paiement inattendu', p); return prevenir('Un paiement ne correspond pas', `Achat ${a.id} : reçu ${p.montant} ${p.monnaie}, attendu ${a.montant} eur. Rien n’a été crédité.`); }
      const o = OFFRES[a.offre];
      $.ensemble(() => { $.faire("UPDATE achats SET statut = 'paye', paye_le = ? WHERE id = ?", t, a.id); if (p.client) $.faire('UPDATE comptes SET stripe_client = ? WHERE id = ?', p.client, a.compte); if (o.mois) $.faire('UPDATE comptes SET formule = ?, formule_fin = ?, stripe_abonnement = ? WHERE id = ?', a.offre, t + MOIS, p.abonnement, a.compte); $.crediter(a.compte, o.controles, 'achat', a.id, t); });
    }
    // Le premier mois est crédité par l'achat ; ici, seulement les renouvellements. Un mois non utilisé se reporte une fois.
    if (p.quoi === 'mois' && p.motif === 'subscription_cycle' && p.abonnement) {
      const c = $.un('SELECT * FROM comptes WHERE stripe_abonnement = ?', p.abonnement); if (!c || $.un("SELECT 1 FROM mouvements WHERE quoi = 'mois' AND ref = ?", p.facture)) return; const o = OFFRES[c.formule]; if (!o) return;
      $.ensemble(() => { $.faire('UPDATE comptes SET formule_fin = ? WHERE id = ?', Math.max(p.fin || 0, t + 27 * JOUR), c.id); $.crediter(c.id, Math.max(0, Math.min(o.controles, 2 * o.controles - c.controles)), 'mois', p.facture, t); });
    }
    if (p.quoi === 'fin' && p.abonnement) { const c = $.un('SELECT id FROM comptes WHERE stripe_abonnement = ?', p.abonnement); if (c) $.ensemble(() => { $.faire("UPDATE comptes SET formule = '', formule_fin = 0, stripe_abonnement = NULL WHERE id = ?", c.id); $.faire('UPDATE agents SET suivi = 0 WHERE compte = ?', c.id); }); }
  }

  const ROUTES = {
    'GET /sante': () => { $.un('SELECT 1'); return { ok: true, ia: ia.pret, paiement: paiement.pret }; },
    'POST /code': async ({ d, ip }) => {
      const mail = mailDe(d.mail); limiter(`code-ip ${ip}`, 20, H); if (prive && !LES_ADMINS.has(mail)) refuser(403, 'Le site est en essai privé : seule l’équipe peut entrer pour l’instant.'); limiter(`code ${mail}`, 4, H);
      const code = String(randomInt(0, 1e6)).padStart(6, '0'); $.faire('INSERT INTO codes VALUES (?, ?, 0, ?) ON CONFLICT DO UPDATE SET code = excluded.code, essais = 0, expire = excluded.expire', mail, sceau('code', `${mail}|${code}`), maintenant() + 10 * MIN);
      try { await courriel({ a: mail, sujet: `${code.slice(0, 3)} ${code.slice(3)}, votre code de connexion`, texte: `Votre code : ${code.slice(0, 3)} ${code.slice(3)}\nIl marche pendant dix minutes. Si vous n’avez rien demandé, ignorez ce message.\n\n${MARQUE.nom}` }); } catch (e) { console.error(e.message); refuser(502, 'L’e-mail n’est pas parti. Réessayez dans un instant.'); } return { ok: true };
    },
    'POST /entrer': ({ d, ip, res }) => {
      const mail = mailDe(d.mail), code = texte(d.code, 12).replace(/\D/g, ''), t = maintenant(); limiter(`entrer ${ip}`, 40, H);
      const c = $.un('SELECT * FROM codes WHERE mail = ? AND expire > ?', mail, t); if (!c) refuser(400, 'Ce code a expiré. Demandez-en un nouveau.'); if (c.essais >= 5) refuser(429, 'Trop d’essais avec ce code. Demandez-en un nouveau.');
      if (c.code !== sceau('code', `${mail}|${code}`)) { $.faire('UPDATE codes SET essais = essais + 1 WHERE mail = ?', mail); refuser(400, 'Ce n’est pas le bon code.'); }
      const j = randomBytes(24).toString('base64url'); let id;
      $.ensemble(() => { $.faire('DELETE FROM codes WHERE mail = ?', mail); id = $.un('SELECT id FROM comptes WHERE mail = ?', mail)?.id; if (!id) $.faire('INSERT INTO comptes (id, mail, cree_le, vu_le) VALUES (?, ?, ?, ?)', (id = nouvelId()), mail, t, t); $.faire('UPDATE comptes SET vu_le = ? WHERE id = ?', t, id); $.faire('INSERT INTO sessions VALUES (?, ?, ?)', sceau('session', j), id, t + SESSION); });
      res.setHeader('Set-Cookie', cookie(j, SESSION / 1000)); return moi(id);
    },
    'POST /sortir': ({ req, res }) => { const j = jeton(req); if (j) $.faire('DELETE FROM sessions WHERE jeton = ?', sceau('session', j)); res.setHeader('Set-Cookie', cookie('', 0)); return { ok: true }; },
    'GET /moi': ({ req }) => moi(exiger(req).id),
    'POST /marque': ({ req, d }) => { const c = exiger(req); if (c.formule !== 'agence') refuser(403, 'Votre nom sur les rapports fait partie de la formule Agence.'); $.faire('UPDATE comptes SET marque = ? WHERE id = ?', texte(d.marque, 60), c.id); return moi(c.id); },
    'DELETE /compte': ({ req, res }) => {
      const c = exiger(req); if (c.stripe_abonnement) refuser(409, 'Arrêtez d’abord votre abonnement, puis effacez le compte.');
      $.ensemble(() => { for (const x of ['sessions', 'controles', 'agents']) $.faire(`DELETE FROM ${x} WHERE compte = ?`, c.id); $.faire("UPDATE comptes SET mail = NULL, controles = 0, formule = '', marque = '', stripe_client = NULL WHERE id = ?", c.id); }); res.setHeader('Set-Cookie', cookie('', 0)); return { ok: true };
    },

    'GET /agents': ({ req }) => { const c = exiger(req); return { agents: $.tous('SELECT * FROM agents WHERE compte = ? ORDER BY cree_le DESC', c.id).map(montrerAgent) }; },
    'POST /agents': async ({ req, d }) => {
      const c = exiger(req), a = d.id ? monAgent(c, d.id) : null, t = maintenant(), fiche = laFiche(d.fiche), b = leBranchement(d.branchement, a && coffre.ouvrir(a.branchement)); limiter(`agents ${c.id}`, 60, H);
      if (d.accord !== true) refuser(400, 'Confirmez que cet agent est à vous, ou que son propriétaire vous a donné son accord.'); if (b.adresse !== undefined) await verifierAdresse(b.adresse, resoudre);
      if (a) $.faire('UPDATE agents SET fiche = ?, branchement = ?, accord_le = ? WHERE id = ?', JSON.stringify(fiche), coffre.fermer(b), t, a.id);
      else if ($.un('SELECT count(*) n FROM agents WHERE compte = ?', c.id).n >= 50) refuser(400, 'Cinquante agents au plus par compte.');
      const id = a?.id || nouvelId(); if (!a) $.faire('INSERT INTO agents (id, compte, fiche, branchement, accord_le, cree_le) VALUES (?, ?, ?, ?, ?, ?)', id, c.id, JSON.stringify(fiche), coffre.fermer(b), t, t); return montrerAgent(monAgent(c, id));
    },
    'DELETE /agents': ({ req, q }) => { const c = exiger(req), a = monAgent(c, q.get('id')); $.faire('DELETE FROM agents WHERE id = ?', a.id); return { ok: true }; },
    // Un bonjour, pour voir si le branchement marche avant de dépenser un contrôle.
    'POST /agents/essai': async ({ req, d }) => {
      const c = exiger(req), a = monAgent(c, d.id), b = coffre.ouvrir(a.branchement); limiter(`essai ${c.id}`, 12, H); if (b.type === 'consignes' && !ia.pret) refuser(503, 'L’IA n’est pas encore branchée sur ce serveur.');
      const r = await ouvrir(b, { ia, fiche: JSON.parse(a.fiche), session: `cd-essai-${nouvelId()}` }).repondre([{ de: 'client', texte: 'Bonjour, vous pouvez m’aider ?' }]); controles.depense(r.cout); return { reponse: r.texte.slice(0, 600) };
    },
    'POST /agents/suivi': ({ req, d }) => {
      const c = exiger(req), a = monAgent(c, d.id), f = formule(c, maintenant()); if (d.oui !== true) { $.faire('UPDATE agents SET suivi = 0 WHERE id = ?', a.id); return montrerAgent(monAgent(c, a.id)); }
      if (!f) refuser(402, 'Le contrôle de chaque semaine fait partie des formules Suivi et Agence.'); if (!a.suivi && $.un('SELECT count(*) n FROM agents WHERE compte = ? AND suivi = 1', c.id).n >= f.agents) refuser(402, f.agents > 1 ? `Votre formule suit ${f.agents} agents au plus.` : 'Votre formule suit un seul agent. Arrêtez l’autre d’abord.');
      $.faire('UPDATE agents SET suivi = 1, prochain = ? WHERE id = ?', a.suivi ? a.prochain : maintenant() + SEMAINE, a.id); return montrerAgent(monAgent(c, a.id));
    },

    'GET /controles': ({ req, q }) => { const c = exiger(req), id = q.get('id'); if (id) return montrer($.un('SELECT * FROM controles WHERE id = ? AND compte = ?', id, c.id) || refuser(404, 'Ce contrôle n’existe plus.')); return { controles: $.tous('SELECT * FROM controles WHERE compte = ? ORDER BY cree_le DESC LIMIT 100', c.id).map((x) => montrer(x, false)) }; },
    'POST /controles': ({ req, d }) => {
      const c = exiger(req), a = monAgent(c, d.agent), sorte = d.sorte === 'complet' ? 'complet' : 'eclair'; limiter(`controles ${c.id}`, 20, H); if (!ia.pret) refuser(503, 'L’IA n’est pas encore branchée sur ce serveur.');
      if ($.un("SELECT 1 FROM controles WHERE agent = ? AND statut IN ('attente', 'encours')", a.id)) refuser(409, 'Un contrôle de cet agent est déjà en cours.');
      if (sorte === 'complet') { if (c.controles < 1) refuser(402, 'Il ne vous reste aucun contrôle complet.'); return { id: controles.lancer(c, a, 'complet', 'demande') }; }
      if (!eclairOffert(c)) refuser(402, 'Votre contrôle éclair offert a déjà servi. Passez au contrôle complet.'); if (controles.depenseDuJour() >= plafond) refuser(503, 'Beaucoup de monde aujourd’hui : les contrôles offerts reprennent demain. Le contrôle guidé marche tout de suite.');
      $.faire('INSERT INTO bienvenus VALUES (?, ?)', sceau('boite', memeBoite(c.mail)), maintenant()); return { id: controles.lancer(c, a, 'eclair', 'demande', true) };
    },
    'DELETE /controles': ({ req, q }) => { const c = exiger(req), r = $.faire("DELETE FROM controles WHERE id = ? AND compte = ? AND statut IN ('fini', 'echec')", String(q.get('id')), c.id); if (!r.changes) refuser(404, 'Ce contrôle n’existe plus, ou il est en cours.'); return { ok: true }; },
    'POST /partager': ({ req, d }) => { const c = exiger(req), x = $.un("SELECT * FROM controles WHERE id = ? AND compte = ? AND statut = 'fini'", texte(d.id, 40), c.id) || refuser(404, 'Ce contrôle n’existe plus.'); $.faire('UPDATE controles SET partage = ? WHERE id = ?', d.oui === true ? x.partage || randomBytes(18).toString('base64url') : null, x.id); return montrer($.un('SELECT * FROM controles WHERE id = ?', x.id)); },
    // Le lien d'un rapport partagé : pas de compte à créer pour le lire, et rien sur le branchement de l'agent.
    'GET /partage': ({ q, ip }) => { limiter(`partage ${ip}`, 200, H); const x = $.un("SELECT c.*, p.marque FROM controles c JOIN comptes p ON p.id = c.compte WHERE c.partage = ? AND c.statut = 'fini'", String(q.get('j') || '')) || refuser(404, 'Ce rapport n’est plus partagé.'); const { agent, partage, ...r } = montrer(x); return { ...r, marque: x.marque }; },

    'POST /payer': async ({ req, d }) => {
      const c = exiger(req), offre = Object.hasOwn(OFFRES, d.offre) ? d.offre : refuser(400, 'Choisissez une formule.'), o = OFFRES[offre]; limiter(`payer ${c.id}`, 15, H); if (!paiement.pret) refuser(503, 'Le paiement n’est pas encore branché.');
      if (o.mois && c.stripe_abonnement) refuser(409, 'Vous avez déjà un abonnement. Gérez-le depuis votre compte.'); const a = { id: nouvelId(), compte: c.id };
      $.faire("INSERT INTO achats (id, compte, offre, montant, statut, cree_le) VALUES (?, ?, ?, ?, 'attente', ?)", a.id, c.id, offre, o.prix, maintenant());
      const { url, ref } = await paiement.ouvrir(a, o, { mail: c.mail, client: c.stripe_client, adresse }); $.faire('UPDATE achats SET ref = ? WHERE id = ?', ref, a.id); return { url };
    },
    'POST /portail': async ({ req }) => { const c = exiger(req); limiter(`portail ${c.id}`, 15, H); if (!c.stripe_client) refuser(404, 'Aucun paiement pour l’instant.'); return { url: await paiement.portail(c.stripe_client, adresse) }; },
  };

  async function corps(req, max) { if (Number(req.headers['content-length']) > max) refuser(413, 'Message trop long.'); const l = []; let n = 0; for await (const b of req) { n += b.length; if (n > max) refuser(413, 'Message trop long.'); l.push(b); } return Buffer.concat(l).toString('utf8'); }
  async function api(req, res, url) {
    const chemin = url.pathname.slice(4), nom = `${req.method} ${chemin}`, ip = (proxy && String(req.headers['x-forwarded-for'] || '').split(',').at(-1).trim()) || req.socket.remoteAddress;
    if (nom === 'POST /stripe') { const p = paiement.lire(await corps(req, 5e5), req.headers['stripe-signature'], maintenant()); if (!p) refuser(403, 'Signature refusée.'); encaisser(p); return { ok: true }; }
    const f = Object.hasOwn(ROUTES, nom) ? ROUTES[nom] : refuser(404, 'Rien à cette adresse.'); let d = {};
    if (req.method !== 'GET') { // seul le site lui-même peut faire agir quelqu'un
      if (req.headers.origin && (URL.canParse(req.headers.origin) ? new URL(req.headers.origin).host : '') !== (sur ? hoteAttendu : req.headers.host)) refuser(403, 'Origine refusée.');
      if (req.method === 'POST') { if (!String(req.headers['content-type']).startsWith('application/json')) refuser(415, 'Format refusé.'); try { d = JSON.parse((await corps(req, 1e5)) || '{}'); } catch (e) { if (e instanceof Refus) throw e; refuser(400, 'Message illisible.'); } if (!d || typeof d !== 'object' || Array.isArray(d)) refuser(400, 'Message illisible.'); }
    }
    try { return await f({ req, res, d, ip, q: url.searchParams }); } catch (e) { if (e instanceof Refus) throw e; if (e instanceof AgentMuet) refuser(400, e.message); console.error(nom, e.message); refuser(502, 'Quelque chose n’a pas répondu. Réessayez dans un instant.'); }
  }

  // Sur le vrai site, les phrases « démonstration » disparaissent et les adresses deviennent celles du propriétaire.
  const vraie = (h) => h.replace(/<!--demo-->[\s\S]*?<!--\/demo-->/g, '').replaceAll(DEMO, `${adresse}/`);
  async function fichier(req, res, url) {
    let p; try { p = decodeURIComponent(url.pathname); } catch { refuser(400, 'Adresse illisible.'); }
    const donner = (x, type) => { const b = Buffer.from(x), e = `"${createHash('sha1').update(b).digest('base64url')}"`; res.setHeader('Content-Type', type); if (!res.hasHeader('Cache-Control')) res.setHeader('Cache-Control', 'no-cache'); res.setHeader('ETag', e); if (req.headers['if-none-match'] === e) { res.statusCode = 304; return res.end(); } res.setHeader('Content-Length', b.length); res.end(req.method === 'HEAD' ? undefined : b); };
    if (p === '/js/config.js') return donner("export const API = '/api';\n", TYPES['.js']);
    if (p.endsWith('/')) p += 'index.html';
    const f = normalize(join(SITE, p)), type = TYPES[extname(f)], s = f.startsWith(SITE) && !p.includes('\0') && !p.split('/').some((x) => x.startsWith('.')) && (await stat(f).catch(() => null));
    if (s && s.isDirectory()) { res.writeHead(301, { Location: `${p}/` }); return res.end(); }
    if (!s || !type) { res.statusCode = 404; return donner('<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page introuvable</title><link rel="stylesheet" href="/css/base.css"><main class="perdu"><h1>Rien à cette adresse.</h1><p><a class="bouton" href="/">Retour à l’accueil</a></p></main></html>', TYPES['.html']); }
    if (type.startsWith('font/')) res.setHeader('Cache-Control', 'public, max-age=2592000');
    donner(type.startsWith('text/html') ? vraie(await readFile(f, 'utf8')) : await readFile(f), type);
  }

  const serveur = createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin'); res.setHeader('Content-Security-Policy', "frame-ancestors 'none'"); if (sur) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
    try {
      const url = new URL(req.url, 'http://x'); if (!url.pathname.startsWith('/api/')) { if (!['GET', 'HEAD'].includes(req.method)) refuser(405, 'Non.'); return await fichier(req, res, url); }
      const d = await api(req, res, url); res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(d));
    } catch (e) {
      if (!(e instanceof Refus)) console.error(e); if (res.headersSent) return res.destroy();
      res.statusCode = e instanceof Refus ? e.statut : 500; if (!req.complete) res.setHeader('Connection', 'close'); res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify({ message: e instanceof Refus ? e.message : 'Le serveur a un problème. Réessayez dans un instant.' }));
    }
  });
  serveur.controles = controles;
  // Chaque heure : codes et sessions périmés, achats abandonnés, rapports trop vieux, suivis de la semaine.
  serveur.menage = () => {
    const t = maintenant(); $.faire('DELETE FROM codes WHERE expire < ?', t); $.faire('DELETE FROM sessions WHERE expire < ?', t); $.faire("UPDATE achats SET statut = 'echec' WHERE statut = 'attente' AND cree_le < ?", t - 3 * JOUR);
    $.faire("DELETE FROM controles WHERE cree_le < ? AND statut IN ('fini', 'echec')", t - MARQUE.garde * JOUR); for (const [k, f] of freins) if (f.fin < t) freins.delete(k); if (ia.pret) controles.suivis();
  };
  return serveur;
}

// ── Lancement
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const v = process.env, prod = v.NODE_ENV === 'production', port = Number(v.PORT || 8796), donnees = resolve(v.CD_DONNEES || 'donnees'); mkdirSync(donnees, { recursive: true });
  if (prod && !(v.CD_ADRESSE || '').startsWith('https://')) throw new Error('En production, CD_ADRESSE doit commencer par https://');
  // Sans clé Resend, aucun e-mail ne part : en production, seules les adresses de CD_ADMINS entrent, avec un code lu dans le journal.
  const admins = (v.CD_ADMINS || '').split(',').map((x) => x.trim()).filter(Boolean), prive = prod && !v.RESEND_CLE; if (prive && !admins.length) throw new Error('Sans RESEND_CLE, CD_ADMINS est obligatoire : ce sont les seules adresses qui peuvent entrer.');
  const cle = (v.OPENROUTER_CLE || '').trim().replace(/^Bearer\s+/i, ''); if (!cle) console.warn('OPENROUTER_CLE est vide : seul le contrôle guidé marche.');
  const base = new Base(join(donnees, 'client-difficile.db')), s = creerServeur({ base, secret: v.CD_SECRET, ia: new OpenRouter({ cle }), modeles: { client: v.MODELE_CLIENT || MODELES.client, juge: v.MODELE_JUGE || MODELES.juge }, adresse: (v.CD_ADRESSE || `http://127.0.0.1:${port}`).replace(/\/$/, ''), proxy: v.PROXY === '1', admins, prive, plafond: Number(v.CD_PLAFOND || 5), courriel: courrier({ cle: v.RESEND_CLE, ...(v.COURRIEL_DE ? { de: v.COURRIEL_DE } : {}) }), paiement: new Paiement({ cle: v.STRIPE_CLE, signature: v.STRIPE_SIGNATURE }) });
  const menage = () => { try { s.menage(); base.sauver(new Date().getDay()); } catch (e) { console.error(e); } }; menage(); setInterval(menage, H).unref(); setInterval(() => { if (cle) s.controles.tour(); }, 1000).unref();
  s.listen(port, v.HOTE || '127.0.0.1', () => console.log(`${MARQUE.nom} est ouvert : http://${v.HOTE || '127.0.0.1'}:${port}/`));
  for (const x of ['SIGINT', 'SIGTERM']) process.on(x, () => { s.close(() => { base.fermer(); process.exit(0); }); s.closeAllConnections?.(); });
}

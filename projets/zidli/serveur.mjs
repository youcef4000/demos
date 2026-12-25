// Le serveur de Zidli : les comptes, les cartes et les paiements, et au même endroit le site et l'application. Node 22, aucune dépendance.
// Lancer :  ZIDLI_SECRET=… node serveur.mjs      (voir README.md)
import { createServer } from 'node:http';
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createHash, createHmac, randomBytes, randomInt } from 'node:crypto';
import { extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { ACTIONS, PUBLIQUES, traiter } from '../../sites/zidli/js/actions.js';
import { Moteur, Refus, refuser, texte } from '../../sites/zidli/js/moteur.js';
import { DUREES, MARQUE, PRIX } from '../../sites/zidli/js/offres.js';
import { rappel } from '../../sites/zidli/js/mots-rappels.js';
import { PAYS } from '../../sites/zidli/js/pays.js';
import { creerApi } from './api.mjs';
import { Apple } from './apple.mjs';
import { Base } from './base.mjs';
import { empreinte, lireCarte } from './codes.mjs';
import { courrier, lettreCode } from './courriel.mjs';
import { Google } from './google.mjs';
import { bande, icone } from './icone.mjs';
import { Paiement } from './paiement.mjs';
import { contenu, dessin } from './poche.mjs';
import { Push, abonnement, nouvelleCle } from './push.mjs';

const SITE = fileURLToPath(new URL('../../sites/zidli/', import.meta.url)), DEMO = 'https://demos.bornzstudio.com/zidli/', MIN = 6e4, H = 36e5, JOUR = 24 * H, SESSION = 180 * JOUR, REPIT = 2 * JOUR;
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8' };
const mailDe = (v) => { const m = texte(v, 120).toLowerCase(); return /^[^\s@,;<>"]+@[^\s@,;<>"]+\.[a-z]{2,}$/.test(m) ? m : refuser('mail'); };
// Combien de fois par heure. Au comptoir, toute une boutique partage la même adresse IP : les plafonds sont larges, sauf là où on pourrait deviner quelque chose.
const PLAFONDS = { inscrire: 150, vitrine: 3000, carte: 600, 'regler-carte': 200, 'effacer-carte': 60, annuaire: 600, abonner: 200, desabonner: 200 };

export function creerServeur({ base = new Base(), secret, courriel = courrier(), paiement = new Paiement(), admins = [], adresse = 'http://127.0.0.1:8797', proxy = false, prive = false, maintenant = Date.now, chercher = fetch, apple = null, google = null }) {
  if (!secret || secret.length < 32) throw new Error('ZIDLI_SECRET doit faire au moins 32 caractères.');
  const attente = [], moteur = new Moteur(base, { maintenant, signaler: (s) => { attente.push(s); setImmediate(livrer); } }), un = (sql, ...p) => base.pre(sql).get(...p), faire = (sql, ...p) => base.pre(sql).run(...p), id = () => randomBytes(12).toString('base64url');
  const sceau = (usage, x) => createHmac('sha256', secret).update(`${usage}|${x}`).digest('hex'), sur = adresse.startsWith('https:'), hote = new URL(adresse).host, LES_ADMINS = new Set(admins.map((m) => m.toLowerCase()));
  const prevenir = (sujet, t) => { for (const a of LES_ADMINS) courriel({ a, sujet, texte: `${t}\n\n${MARQUE.nom}\n${adresse}/app/` }).catch((e) => console.error('e-mail non parti :', e.message)); };
  const freins = new Map(), limiter = (quoi, max, duree = H) => { const t = maintenant(); let f = freins.get(quoi); if (!f || f.fin <= t) freins.set(quoi, (f = { n: 0, fin: t + duree })); if (++f.n > max) refuser('trop', {}, 429); };

  // ── Les téléphones des clients : une notification du navigateur, la carte d'Apple Wallet, celle de Google Wallet
  const gardee = (nom, faire1) => { const v = un('SELECT valeur FROM gardes WHERE nom = ?', nom)?.valeur; if (v) return v; const n = faire1(); faire('INSERT INTO gardes VALUES (?, ?)', nom, n); return n; };
  const push = new Push({ prive: gardee('push', nouvelleCle), contact: adresse, chercher, maintenant }), poches = { apple: apple && new Apple({ ...apple, adresse, sceller: sceau, maintenant }), google: google && new Google({ ...google, adresse, chercher, maintenant }) };
  const poche = (b, c) => contenu(b, c, moteur.cadeaux(c), adresse), oublier = (a) => base.oter('abonnes', { id: a.id });
  async function prevenirUn(s) {
    if (s.sorte === 'efface') { if (poches.google && s.abonnes.some((a) => a.canal === 'google')) await poches.google.fermer(s.client); return; }
    const l = base.tous('abonnes', { client: s.client }); if (!l.length) return; const b = base.un('boutiques', { id: s.boutique }), c = base.un('clients', { id: s.client }); if (!b || !c || c.efface_le) return;
    // Un passage noté met à jour les cartes rangées dans un portefeuille ; par le navigateur, pas de notification à quelqu'un qui est encore au comptoir. Tout le reste demande son accord.
    const m = s.sorte === 'solde' || (s.sorte !== 'passage' && !c.accord) ? null : rappel(b, s), v = poche(b, c);
    await Promise.all(l.map(async (a) => {
      if (a.canal === 'web') { if (m && s.sorte !== 'passage' && (await push.envoyer(a, { ...m, j: c.jeton, b: b.slug, l: b.langue })) === null) oublier(a); }
      else if (a.canal === 'apple' && poches.apple) { base.changer('abonnes', a.id, { cles: { ...a.cles, mot: m?.texte || a.cles.mot || '', le: maintenant() } }); if ((await poches.apple.pousser(a.cles.push)) === null) oublier(a); }
      else if (a.canal === 'google' && poches.google) { const gardee1 = await poches.google.changer(b, c.id, v, s.sorte === 'passage' ? null : m, s.sorte === 'passage'); if (gardee1 === null) oublier(a); else if (gardee1 && a.cles?.attente) base.changer('abonnes', a.id, { cles: {} }); }
    }));
  }
  let ouvriers = 0; const repos = []; // huit envois à la fois : une annonce à cinq cents personnes ne bloque pas le comptoir
  async function livrer() { if (ouvriers >= 8) return; ouvriers++; while (attente.length) await prevenirUn(attente.shift()).catch((e) => console.error('notification non partie :', e.message)); if (!--ouvriers) for (const f of repos.splice(0)) f(); }
  const envoyer = (b, client, r) => { try { moteur.ecrire(b, client, r.sorte, { canal: 'auto' }); } catch (e) { if (e instanceof Refus) return; throw e; } attente.push({ ...r, boutique: b.id, client }); for (let i = 0; i < 8; i++) setImmediate(livrer); };
  const annoncer = (b) => { for (const { client } of moteur.joints(b, { reposes: true })) envoyer(b, client.id, { sorte: 'annonce', texte: b.annonce.texte }); };
  // Ce que la carte sait en plus sur le vrai site : comment prévenir ce téléphone, et où la ranger.
  const completer = (c, j) => { const x = base.un('clients', { jeton: String(j) }); return { ...c, push: push.publique, prevenu: !!x && !!x.accord && base.compter('abonnes', { client: x.id, canal: 'web' }) > 0, apple: !!poches.apple, google: !!poches.google }; };
  const CARTES = {
    abonner: (d) => { const c = moteur.parJeton(d.j), a = abonnement(d.abonne) || refuser('action'); if (base.compter('abonnes', { client: c.id }) >= 10) refuser('trop'); moteur.regler(c, true); moteur.abonner(c, { canal: 'web', ...a }); return completer(moteur.carte(moteur.parJeton(d.j)), d.j); },
    desabonner: (d) => { const c = moteur.parJeton(d.j); base.oter('abonnes', { client: c.id, canal: 'web', adresse: texte(d.adresse, 900) }); return completer(moteur.carte(c), d.j); },
  };
  // Les adresses qu'Apple impose : l'iPhone s'inscrit, demande ce qui a changé, puis vient chercher la carte.
  async function pourApple(req, res, chemin, url) {
    const p = chemin.split('/').map(decodeURIComponent), a = poches.apple; if (!a || p[0] !== 'v1') refuser('action', {}, 404); if (p[1] === 'log') { for await (const x of req) void x; return res.end(); }
    const [device, sorte, client] = p[1] === 'devices' && p[3] === 'registrations' ? [texte(p[2], 100), p[4], p[5]] : p[1] === 'passes' ? ['', p[2], p[3]] : refuser('action', {}, 404); if (sorte !== a.sorte) refuser('action', {}, 404);
    if (device && !client) { const depuis = Number(url.searchParams.get('passesUpdatedSince')) || 0, l = base.tous('abonnes', { canal: 'apple', adresse: device }).filter((x) => (x.cles.le || 0) > depuis); if (!l.length) { res.statusCode = 204; return res.end(); } return rendre(res, { serialNumbers: l.map((x) => x.client), lastUpdated: String(maintenant()) }); }
    const c = base.un('clients', { id: texte(client, 40) }); if (!c || c.efface_le || req.headers.authorization !== `ApplePass ${a.secret(c.id)}`) refuser('carte', {}, 401); const ou = { client: c.id, canal: 'apple', adresse: device };
    if (!device && req.method === 'GET') { const l = base.tous('abonnes', { client: c.id, canal: 'apple' }), le = Math.max(0, ...l.map((x) => x.cles.le || 0)), vu = Date.parse(req.headers['if-modified-since'] || ''); if (le && vu >= Math.floor(le / 1000) * 1000) { res.statusCode = 304; return res.end(); } return donnerPasse(res, c, l.find((x) => x.cles.mot)?.cles.mot || '', le || maintenant()); }
    if (req.method === 'DELETE') { base.oter('abonnes', ou); return res.end(); } if (req.method !== 'POST') refuser('action', {}, 405);
    let d; try { d = JSON.parse(await corps(req, 2000)); } catch { refuser('action'); } if (!/^[0-9a-f]{20,200}$/i.test(d?.pushToken || '')) refuser('action'); const deja = base.un('abonnes', ou); if (!deja && base.compter('abonnes', { client: c.id }) >= 10) refuser('trop'); moteur.abonner(c, { canal: 'apple', adresse: device, cles: { ...deja?.cles, push: d.pushToken } }); res.statusCode = deja ? 200 : 201; res.end();
  }
  const rendre = (res, d) => { res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(d)); };
  function donnerPasse(res, c, mot, le) { const b = base.un('boutiques', { id: c.boutique }), x = poches.apple.passe(b, c.id, poche(b, c), mot, rappel(b, { sorte: 'pres' }).texte); res.setHeader('Content-Type', 'application/vnd.apple.pkpass'); res.setHeader('Content-Disposition', `attachment; filename="${b.slug}.pkpass"`); res.setHeader('Last-Modified', new Date(le).toUTCString()); res.setHeader('Cache-Control', 'no-store'); res.end(x); }

  // ── Qui est là
  const jeton = (req) => /(?:^|;\s*)zidli=([\w-]{20,})/.exec(req.headers.cookie || '')?.[1], cookie = (v, age) => `zidli=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}${sur ? '; Secure' : ''}`;
  const compteDe = (req) => { const j = jeton(req); return j ? un('SELECT c.* FROM sessions s JOIN comptes c ON c.id = s.compte WHERE s.jeton = ? AND s.expire > ?', sceau('session', j), maintenant()) : null; };
  function qui(req) {
    const e = texte(req.headers['x-equipe'], 80); if (e) { const x = base.un('equipe', { jeton: e }); return x ? { equipier: x } : refuser('entrer', {}, 401); }
    const c = compteDe(req); return c ? { compte: c.id } : {};
  }
  const exiger = (req) => compteDe(req) || refuser('entrer', {}, 401), maBoutique = (c, d) => base.un('boutiques', { id: texte(d.boutique, 40), compte: c.id }) || refuser('boutique', {}, 404);
  // la boutique telle que l'application l'attend, avec son abonnement
  const habiller = (r) => { const ajoute = (b) => (b && b.id && b.regles?.ami ? { ...b, abonne: !!un('SELECT 1 FROM abonnements WHERE boutique = ?', b.id) } : b); return Array.isArray(r?.boutiques) ? { ...r, boutiques: r.boutiques.map(ajoute) } : r?.boutique ? { ...r, boutique: ajoute(r.boutique) } : ajoute(r); };
  const etat = (c, b) => habiller(traiter(moteur, { compte: c.id }, 'boutiques', {})).boutiques.find((x) => x.id === b.id);
  const prolonger = (boutique, jours, t = maintenant()) => { const b = base.un('boutiques', { id: boutique }); if (b) base.changer('boutiques', b.id, { plus_fin: Math.max(b.plus_fin || 0, t) + jours * JOUR }); };

  // ── Paiement
  function encaisser(p) {
    const t = maintenant();
    if (p.quoi === 'echec') faire("UPDATE achats SET statut = 'echec' WHERE id = ? AND statut = 'attente'", String(p.achat));
    if (p.quoi === 'achat') {
      const a = un('SELECT * FROM achats WHERE id = ?', String(p.achat)); if (!a || a.statut === 'paye') return;
      if (p.montant !== a.montant || p.monnaie !== a.monnaie || (a.ref && a.ref !== p.ref)) { console.error('Paiement inattendu', p); return prevenir('Un paiement ne correspond pas', `Achat ${a.id} : reçu ${p.montant} ${p.monnaie}, attendu ${a.montant} ${a.monnaie}. Rien n’a été ouvert.`); }
      base.ensemble(() => {
        faire("UPDATE achats SET statut = 'paye', paye_le = ? WHERE id = ?", t, a.id); prolonger(a.boutique, DUREES[a.duree], t); if (p.client) faire('UPDATE comptes SET stripe_client = ? WHERE id = ?', p.client, a.compte);
        if (p.abonnement) faire('INSERT INTO abonnements VALUES (?, ?, ?) ON CONFLICT (boutique) DO UPDATE SET stripe = excluded.stripe', a.boutique, p.abonnement, t);
      });
    }
    // Le premier paiement passe par l'achat ; ici, les renouvellements. Deux jours de répit, le temps qu'un prélèvement passe.
    if (p.quoi === 'suite' && p.motif === 'subscription_cycle' && p.abonnement) {
      const x = un('SELECT * FROM abonnements WHERE stripe = ?', p.abonnement); if (!x || !p.facture || !faire('INSERT INTO factures VALUES (?, ?) ON CONFLICT DO NOTHING', p.facture, t).changes) return;
      const b = base.un('boutiques', { id: x.boutique }); if (b) base.changer('boutiques', b.id, { plus_fin: Math.max(b.plus_fin || 0, p.fin ? p.fin + REPIT : t + DUREES.mois * JOUR) });
    }
    if (p.quoi === 'fin' && p.abonnement) faire('DELETE FROM abonnements WHERE stripe = ?', p.abonnement); // le mois déjà payé va jusqu'au bout
  }

  // ── Ce que la démonstration n'a pas : entrer, payer, activer
  const COMPTE = {
    entrer: async ({ d, ip }) => {
      const mail = mailDe(d.mail); limiter(`entrer-ip ${ip}`, 40); if (prive && !LES_ADMINS.has(mail)) refuser('prive', {}, 403); limiter(`entrer ${mail}`, 5); const code = String(randomInt(0, 1e6)).padStart(6, '0');
      faire('INSERT INTO codes VALUES (?, ?, 0, ?) ON CONFLICT DO UPDATE SET code = excluded.code, essais = 0, expire = excluded.expire', mail, sceau('code', `${mail}|${code}`), maintenant() + 10 * MIN); await courriel({ a: mail, ...lettreCode(code, d.langue) }); return { ok: true };
    },
    code: ({ d, ip, res }) => {
      const mail = mailDe(d.mail), code = texte(d.code, 12).replace(/\D/g, ''), t = maintenant(); limiter(`code ${ip}`, 80); const c = un('SELECT * FROM codes WHERE mail = ? AND expire > ?', mail, t); if (!c) refuser('code-perime'); if (c.essais >= 5) refuser('trop', {}, 429);
      if (c.code !== sceau('code', `${mail}|${code}`)) { faire('UPDATE codes SET essais = essais + 1 WHERE mail = ?', mail); refuser('code-faux'); } const j = randomBytes(24).toString('base64url');
      base.ensemble(() => { faire('DELETE FROM codes WHERE mail = ?', mail); let x = un('SELECT id FROM comptes WHERE mail = ?', mail)?.id; if (!x) faire('INSERT INTO comptes (id, mail, cree_le, vu_le) VALUES (?, ?, ?, ?)', (x = id()), mail, t, t); else faire('UPDATE comptes SET vu_le = ? WHERE id = ?', t, x); faire('INSERT INTO sessions VALUES (?, ?, ?)', sceau('session', j), x, t + SESSION); });
      res.setHeader('Set-Cookie', cookie(j, SESSION / 1000)); return { ok: true };
    },
    sortir: ({ req, res }) => { const j = jeton(req); if (j) faire('DELETE FROM sessions WHERE jeton = ?', sceau('session', j)); res.setHeader('Set-Cookie', cookie('', 0)); return { ok: true }; },
    activer: ({ req, d }) => {
      const c = exiger(req), b = maBoutique(c, d), x = lireCarte(d.code); limiter(`activer ${c.id}`, 12); if (!x) refuser('carte-plus');
      base.ensemble(() => { const k = un('SELECT * FROM cartes WHERE empreinte = ? AND utilise_le IS NULL', empreinte(secret, x)) || refuser('carte-plus'); faire('UPDATE cartes SET utilise_le = ?, boutique = ? WHERE empreinte = ?', maintenant(), b.id, k.empreinte); prolonger(b.id, k.jours); }); return etat(c, b);
    },
    payer: async ({ req, d }) => {
      const c = exiger(req), b = maBoutique(c, d), p = PRIX[PAYS[b.pays].zone], duree = Object.hasOwn(DUREES, d.duree) ? d.duree : 'mois'; limiter(`payer ${c.id}`, 15); if (!paiement.pret(p.monnaie) || un('SELECT 1 FROM abonnements WHERE boutique = ?', b.id)) refuser('paiement', {}, 503);
      const a = { id: id(), compte: c.id, boutique: b.id, duree, montant: p[duree], monnaie: p.monnaie }; faire("INSERT INTO achats (id, compte, boutique, duree, montant, monnaie, statut, cree_le) VALUES (?, ?, ?, ?, ?, ?, 'attente', ?)", a.id, a.compte, a.boutique, a.duree, a.montant, a.monnaie, maintenant());
      const { url, ref } = await paiement.ouvrir(a, { nom: b.nom, mail: c.mail, client: c.stripe_client, adresse, langue: d.langue, moyen: d.moyen }); faire('UPDATE achats SET ref = ? WHERE id = ?', ref, a.id); return { url };
    },
    gerer: async ({ req, d }) => { const c = exiger(req); maBoutique(c, d); limiter(`gerer ${c.id}`, 15); if (!c.stripe_client) refuser('paiement', {}, 404); return { url: await paiement.portail(c.stripe_client, adresse) }; },
  };

  async function corps(req, max) { if (Number(req.headers['content-length']) > max) refuser('trop', {}, 413); const l = []; let n = 0; for await (const b of req) { n += b.length; if (n > max) refuser('trop', {}, 413); l.push(b); } return Buffer.concat(l).toString('utf8'); }
  const FAIT = Symbol('déjà répondu'), enligne = creerApi({ base, moteur, sceller: sceau, limiter, adresse, id });
  async function api(req, res, action, url) {
    const ip = (proxy && String(req.headers['x-forwarded-for'] || '').split(',').at(-1).trim()) || req.socket.remoteAddress;
    if (action === 'sante' && req.method === 'GET') { un('SELECT 1'); return { ok: true, chargily: paiement.pret('DZD'), stripe: paiement.pret('EUR'), apple: !!poches.apple, google: !!poches.google }; }
    if (action.startsWith('v1/')) { const recherche = new URL(req.url, 'http://x').searchParams, [statut, x] = enligne.repondre({ methode: req.method, chemin: action.slice(3), entete: req.headers.authorization, ip, recherche, corps: req.method === 'POST' ? await corps(req, 2e4) : '' }); res.statusCode = statut; return x; }
    if (action === 'apple/passe' && req.method === 'GET' && poches.apple) { limiter(`poche ${ip}`, 400); const c = moteur.parJeton(url.searchParams.get('j')); donnerPasse(res, c, '', maintenant()); return FAIT; }
    if (action === 'google/lien' && req.method === 'GET' && poches.google) { limiter(`poche ${ip}`, 400); const c = moteur.parJeton(url.searchParams.get('j')), b = base.un('boutiques', { id: c.boutique }), lien = await poches.google.lien(b, c.id, poche(b, c)); if (!base.un('abonnes', { client: c.id, canal: 'google' })) moteur.abonner(c, { canal: 'google', adresse: poches.google.idObjet(c.id), cles: { attente: 1 } }); res.writeHead(302, { Location: lien, 'Cache-Control': 'no-store' }); res.end(); return FAIT; }
    if (action.startsWith('apple/v1/')) { limiter(`apple ${ip}`, 3000); await pourApple(req, res, action.slice(6), url); return FAIT; }
    if (req.method !== 'POST') refuser('action', {}, 405);
    if (action === 'stripe' || action === 'chargily') { const brut = await corps(req, 5e5), p = action === 'stripe' ? paiement.lireStripe(brut, req.headers['stripe-signature'], maintenant()) : paiement.lireChargily(brut, req.headers.signature); if (!p) refuser('action', {}, 403); encaisser(p); return { ok: true }; }
    // seul le site lui-même peut faire agir quelqu'un
    if (req.headers.origin && (URL.canParse(req.headers.origin) ? new URL(req.headers.origin).host : '') !== (sur ? hote : req.headers.host)) refuser('action', {}, 403); if (!String(req.headers['content-type']).startsWith('application/json')) refuser('action', {}, 415);
    let d; const brut = await corps(req, 2e5); try { d = JSON.parse(brut || '{}'); } catch { refuser('action', {}, 400); } if (!d || typeof d !== 'object' || Array.isArray(d)) refuser('action', {}, 400);
    if (Object.hasOwn(COMPTE, action)) return COMPTE[action]({ req, res, d, ip }); if (Object.hasOwn(CARTES, action)) { limiter(`${action} ${ip}`, PLAFONDS[action]); return CARTES[action](d); }
    if (Object.hasOwn(enligne.GERER, action)) { const c = exiger(req); limiter(`cles ${c.id}`, 200); return enligne.GERER[action](maBoutique(c, d), d); } if (!Object.hasOwn(ACTIONS, action)) refuser('action', {}, 404);
    // Une carte ouverte se relit toute seule, et un opérateur mobile met des milliers de téléphones derrière une même adresse : on compte par carte, et par adresse seulement les cartes inconnues.
    if (action === 'carte') { let c; try { c = traiter(moteur, {}, action, d); } catch (e) { limiter(`carte ${ip}`, PLAFONDS.carte); throw e; } limiter(`carte ${d.j}`, 1500); return completer(c, d.j); }
    if (Object.hasOwn(PUBLIQUES, action)) { limiter(`${action} ${ip}`, PLAFONDS[action]); const r = traiter(moteur, {}, action, d); return action === 'regler-carte' ? completer(r, d.j) : r; }
    const q = qui(req); limiter(`atelier ${q.compte || q.equipier?.id || ip}`, 6000); if (['chercher', 'ajouter'].includes(action)) limiter(`${action} ${q.compte || q.equipier?.id || ip}`, 1500); const r = traiter(moteur, q, action, d); if (action === 'annoncer' && r.envoi) annoncer(base.un('boutiques', { id: r.boutique.id }));
    if (action === 'modifier' && poches.google?.classes.has(r.id)) poches.google.magasin(base.un('boutiques', { id: r.id })).catch((e) => console.error(e.message)); return habiller(r);
  }

  // ── La carte sur l'écran d'accueil : le nom du magasin, son store, et le lien secret pour la rouvrir
  const icones = new Map();
  function carte(url, donner) {
    if (url.pathname === '/c/carte.webmanifest') { const v = moteur.carte(moteur.parJeton(url.searchParams.get('j'))), b = v.boutique, i = (n) => ({ src: `icone.png?b=${b.slug}&t=${n}`, sizes: `${n}x${n}`, type: 'image/png', purpose: 'any' }); return donner(JSON.stringify({ name: b.nom, short_name: b.nom.slice(0, 14), id: `./?b=${b.slug}`, start_url: `./?j=${encodeURIComponent(url.searchParams.get('j'))}`, scope: './', display: 'standalone', background_color: '#ffffff', theme_color: b.theme.c1, icons: [i(192), i(512)] }), TYPES['.webmanifest']); }
    const b = base.un('boutiques', { slug: String(url.searchParams.get('b')) }) || refuser('boutique', {}, 404); if (url.pathname === '/c/logo.png') { const [, type, x] = /^data:(image\/(?:png|jpeg));base64,(.+)$/.exec(b.theme.logo || '') || []; if (x) return donner(Buffer.from(x, 'base64'), type); }
    if (url.pathname === '/c/bande.png') { const r = b.regles, d = dessin(r, 0, b.langue), i = Math.min(d.total, Math.max(0, Math.floor(Number(url.searchParams.get('p'))) || 0)), k1 = `${b.theme.c1}${b.theme.c2}${JSON.stringify(d)}${i}`; let p1 = icones.get(k1); if (!p1) { if (icones.size > 300) icones.clear(); icones.set(k1, (p1 = bande(b.theme, { ...d, points: i }, 1032, 336))); } return donner(p1, TYPES['.png']); }
    const n = url.searchParams.get('t') === '512' ? 512 : 192, k = `${b.theme.c1}${b.theme.c2}${n}`; let p = icones.get(k); if (!p) { if (icones.size > 300) icones.clear(); icones.set(k, (p = icone(b.theme, n))); } return donner(p, TYPES['.png']);
  }
  // Sur le vrai site, les phrases « démonstration » disparaissent et les adresses deviennent celles du propriétaire.
  const vraie = (h) => h.replace(/<!--demo-->[\s\S]*?<!--\/demo-->/g, '').replaceAll(DEMO, `${adresse}/`);
  async function fichier(req, res, url) {
    let p; try { p = decodeURIComponent(url.pathname); } catch { refuser('action', {}, 400); }
    const donner = (x, type) => { const b = Buffer.from(x), e = `"${createHash('sha1').update(b).digest('base64url')}"`; res.setHeader('Content-Type', type); if (!res.hasHeader('Cache-Control')) res.setHeader('Cache-Control', 'no-cache'); res.setHeader('ETag', e); if (req.headers['if-none-match'] === e) { res.statusCode = 304; return res.end(); } res.setHeader('Content-Length', b.length); res.end(req.method === 'HEAD' ? undefined : b); };
    if (p === '/js/config.js') return donner("export const API = '/api';\n", TYPES['.js']); if (['/c/carte.webmanifest', '/c/icone.png', '/c/logo.png', '/c/bande.png'].includes(p)) return carte(url, donner);
    if (p.endsWith('/')) p += 'index.html'; const f = normalize(join(SITE, p)), type = TYPES[extname(f)], s = f.startsWith(SITE) && !p.includes('\0') && !p.split('/').some((x) => x.startsWith('.')) && (await stat(f).catch(() => null));
    if (s && s.isDirectory()) { res.writeHead(301, { Location: `${encodeURI(p)}/${url.search}` }); return res.end(); }
    if (!s || !type) { res.statusCode = 404; return donner('<!DOCTYPE html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page introuvable</title><link rel="stylesheet" href="/css/base.css"><main class="perdu"><h1>Rien à cette adresse.</h1><a class="bouton" href="/">Zidli</a></main></html>', TYPES['.html']); }
    if (type.startsWith('font/')) res.setHeader('Cache-Control', 'public, max-age=2592000'); donner(type.startsWith('text/html') ? vraie(await readFile(f, 'utf8')) : await readFile(f), type);
  }

  const serveur = createServer(async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff'); res.setHeader('Referrer-Policy', 'same-origin'); res.setHeader('Content-Security-Policy', "frame-ancestors 'self'"); if (sur) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
    try {
      const url = new URL(req.url, 'http://x'); if (!url.pathname.startsWith('/api/')) { if (!['GET', 'HEAD'].includes(req.method)) refuser('action', {}, 405); return await fichier(req, res, url); }
      const d = await api(req, res, url.pathname.slice(5), url); if (d === FAIT) return; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(d));
    } catch (e) {
      if (!(e instanceof Refus)) console.error(e); if (res.headersSent) return res.destroy();
      res.statusCode = e instanceof Refus ? e.statut || 400 : 502; if (!req.complete) res.setHeader('Connection', 'close'); res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.setHeader('Cache-Control', 'no-store'); res.end(JSON.stringify(req.url.startsWith('/api/v1/') ? enligne.erreur(e instanceof Refus ? e : { code: 'serveur' }) : e instanceof Refus ? { code: e.code, infos: e.infos } : { code: 'serveur' }));
    }
  });
  // Chaque heure : codes et sessions périmés, paiements abandonnés, freins oubliés.
  serveur.menage = () => { const t = maintenant(); faire('DELETE FROM codes WHERE expire < ?', t); faire('DELETE FROM sessions WHERE expire < ?', t); faire("UPDATE achats SET statut = 'echec' WHERE statut = 'attente' AND cree_le < ?", t - 3 * JOUR); for (const [k, f] of freins) if (f.fin < t) freins.delete(k); };
  // Toutes les dix minutes : les rappels que chaque magasin a choisis, aux heures qu'il a choisies. Et les cartes Google proposées : gardées, ou oubliées après trois jours.
  serveur.rappeler = async () => {
    for (const { boutique } of base.pre('SELECT DISTINCT boutique FROM abonnes').all()) { const b = base.un('boutiques', { id: boutique }); if (b) for (const r of moteur.rappels(b)) envoyer(b, r.client, r); }
    if (poches.google) for (const a of base.tous('abonnes', { canal: 'google' }).filter((x) => x.cles?.attente)) try { if (await poches.google.garde(a.client)) base.changer('abonnes', a.id, { cles: {} }); else if (maintenant() - a.cree_le > 3 * JOUR) oublier(a); } catch (e) { console.error(e.message); break; }
  };
  // la file des envois est vide (pour les tests et l'arrêt)
  serveur.livre = () => new Promise((ok) => setImmediate(() => (ouvriers || attente.length ? repos.push(ok) : ok())));
  return serveur;
}

// ── Lancement
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const v = process.env, prod = v.NODE_ENV === 'production', port = Number(v.PORT || 8797), donnees = resolve(v.ZIDLI_DONNEES || 'donnees'); mkdirSync(donnees, { recursive: true });
  if (prod && !(v.ZIDLI_ADRESSE || '').startsWith('https://')) throw new Error('En production, ZIDLI_ADRESSE doit commencer par https://');
  // Sans clé Resend, aucun e-mail ne part : en production, seules les adresses de ZIDLI_ADMINS entrent, avec un code lu dans le journal.
  const admins = (v.ZIDLI_ADMINS || '').split(',').map((x) => x.trim()).filter(Boolean), prive = prod && !v.RESEND_CLE; if (prive && !admins.length) throw new Error('Sans RESEND_CLE, ZIDLI_ADMINS est obligatoire : ce sont les seules adresses qui peuvent entrer.');
  // Apple Wallet et Google Wallet : des fichiers posés dans « portefeuilles », à côté de la base (README.md). Un fichier faux n'empêche pas le site d'ouvrir.
  const pf = (n) => join(donnees, 'portefeuilles', n), lu = (n) => readFileSync(pf(n)), pret = (nom, l, f) => { if (!l.every((n) => existsSync(pf(n)))) return null; try { return f(); } catch (e) { console.error(`${nom} laissé de côté : ${e.message}`); return null; } };
  const apple = pret('Apple Wallet', ['apple-certificat.pem', 'apple-cle.pem', 'apple-wwdr.pem'], () => { const x = { certificat: lu('apple-certificat.pem'), cle: lu('apple-cle.pem'), wwdr: lu('apple-wwdr.pem') }, a = new Apple({ ...x, adresse: '', sceller: String }); if (a.fin < Date.now() + 30 * JOUR) console.error(`Le certificat Apple Wallet se périme le ${new Date(a.fin).toLocaleDateString('fr-FR')} : le renouveler.`); return x; });
  const google = pret('Google Wallet', ['google.json'], () => { const x = { compte: lu('google.json').toString('utf8'), emetteur: v.GOOGLE_EMETTEUR || '' }; new Google({ ...x, adresse: '' }); return x; });
  const base = new Base(join(donnees, 'zidli.db')), s = creerServeur({ base, apple, google, secret: v.ZIDLI_SECRET, adresse: (v.ZIDLI_ADRESSE || `http://127.0.0.1:${port}`).replace(/\/$/, ''), proxy: v.PROXY === '1', admins, prive, courriel: courrier({ cle: v.RESEND_CLE, ...(v.COURRIEL_DE ? { de: v.COURRIEL_DE } : {}) }), paiement: new Paiement({ chargily: v.CHARGILY_CLE, stripe: v.STRIPE_CLE, stripeSignature: v.STRIPE_SIGNATURE }) });
  const menage = () => { try { s.menage(); base.sauver(new Date().getDay()); } catch (e) { console.error(e); } }; menage(); setInterval(menage, H).unref(); setInterval(() => s.rappeler().catch((e) => console.error(e)), 10 * MIN).unref();
  s.listen(port, v.HOTE || '127.0.0.1', () => console.log(`${MARQUE.nom} est ouvert : http://${v.HOTE || '127.0.0.1'}:${port}/`));
  for (const x of ['SIGINT', 'SIGTERM']) process.on(x, () => { s.close(() => { base.fermer(); process.exit(0); }); s.closeAllConnections?.(); });
}

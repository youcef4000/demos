// Serveur de Référini : l'API et, au même endroit, le site et l'application. Node 22, aucune dépendance.
// Lancer :  REFERINI_SECRET=… node serveur.mjs      (voir README.md)
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { extname, join, normalize, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { Base, Coffre } from './base.mjs';
import * as moteur from '../../sites/referini/app/js/moteur.js';
import { voisines, WILAYAS } from '../../sites/referini/app/js/wilayas.js';
import { METIERS } from '../../sites/referini/app/js/metiers.js';

const SITE = fileURLToPath(new URL('../../sites/referini/', import.meta.url));
const MIN = 6e4, HEURE = 36e5, JOUR = 864e5;
const POINTS = ['travaille', 'propre', 'ponctuel', 'honnete', 'prix'];
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8', '.json': 'application/json' };

class Refus extends Error { constructor(statut, code) { super(code); this.statut = statut; this.code = code; } }
const refuser = (statut, code) => { throw new Refus(statut, code); };

// ── Lecture prudente de ce qui arrive ──────────────────────────────────────────────────
const texte = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, max);
const entier = (v, min, max, defaut) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : defaut; };
const parmi = (v, liste, defaut) => (liste.includes(v) ? v : defaut);
const CONNUS = new Set(METIERS.map((m) => m.id)), NUMEROS = new Set(WILAYAS.map((w) => w.n));
const unMetier = (v) => { const s = texte(v, 40); return CONNUS.has(s) || /^autre:.{2,32}$/.test(s) ? s : null; };
const uneWilaya = (v) => (NUMEROS.has(Number(v)) ? Number(v) : null);
const lesPoints = (v) => (Array.isArray(v) ? POINTS.filter((p) => v.includes(p)) : []);
const nouvelId = () => randomBytes(12).toString('base64url');
// « Yacine Merabet » → « Yacine M. » : le nom complet ne circule pas.
export const nomPublic = (nom) => { const [a, ...r] = nom.split(/\s+/); return r.length ? `${a} ${[...r.at(-1)][0]}.` : a; };

export function creerServeur({ base = new Base(), secret, envoyerCode, cleAdmin = '', proxy = false, maintenant = () => Date.now() }) {
  const coffre = new Coffre(secret), $ = base;
  const noter = (type, membre, o = {}) => $.faire('INSERT INTO journal (le, type, membre, metier, wilaya, n) VALUES (?, ?, ?, ?, ?, ?)', maintenant(), type, membre || null, o.metier || null, o.wilaya || null, o.n ?? null);
  const limiter = (quoi, max, duree) => { if (!$.permis(quoi, max, duree, maintenant())) refuser(429, 'trop'); };

  const ligne = (r) => ({ id: r.id, cle: r.cle, nom: r.nom, wilaya: r.wilaya, commune: r.commune, metiers: JSON.parse(r.metiers), experience: r.experience, deplacement: !!r.deplacement, joindre: r.joindre, visibilite: r.visibilite, cherche: !!r.cherche, dispo: r.dispo, dispoLe: r.dispo_le });
  const parId = (id) => { const r = $.un('SELECT * FROM membres WHERE id = ? AND suspendu = 0', String(id)); return r ? ligne(r) : null; };
  const parCle = (cle) => { const r = $.un('SELECT * FROM membres WHERE cle = ? AND suspendu = 0', cle); return r ? ligne(r) : null; };
  const versMoi = (moi, l) => ({ degre: l.degre, pont: l.pont && coffre.jeton(moi.cle, l.pont), communs: l.communs.map((c) => ({ cle: coffre.jeton(moi.cle, c.cle), reciproque: c.reciproque, avis: c.avis && { points: c.avis.points } })) });
  // Une personne telle que je peux la voir : ni numéro, ni clé, ni nom complet.
  const montrer = (moi, p, l) => ({ id: p.id, nom: nomPublic(p.nom), metiers: p.metiers, wilaya: p.wilaya, commune: p.commune, experience: p.experience, deplacement: p.deplacement, joindre: p.joindre, visibilite: p.visibilite, dispo: p.dispo, dispoLe: p.dispoLe, lien: versMoi(moi, l) });
  const monContact = (moi, jeton) => $.tous('SELECT contact FROM carnets WHERE membre = ?', moi.cle).map((r) => r.contact).find((k) => coffre.jeton(moi.cle, k) === jeton) || refuser(404, 'introuvable');
  const signales = (moi) => new Set($.tous('SELECT cible FROM signalements WHERE par = ?', moi.id).map((r) => r.cible));
  const relier = (moi, id) => {
    const p = parId(id); if (!p || p.id === moi.id || !p.metiers.length) refuser(404, 'introuvable');
    const l = moteur.lien({ ...$.contexte(moi.cle), cible: p.cle });
    // Hors de sa portée, une personne n'existe pas : même réponse que si l'identifiant était faux.
    if (!moteur.visiblePour(p, l) && !$.un('SELECT 1 FROM reponses r JOIN demandes d ON d.id = r.demande WHERE d.auteur = ? AND r.personne = ?', moi.id, p.id)) refuser(404, 'introuvable');
    return { p, l };
  };
  const candidats = (metier) => (metier
    ? $.tous('SELECT m.* FROM membre_metiers x JOIN membres m ON m.id = x.membre WHERE x.metier = ? AND m.cherche = 1 AND m.suspendu = 0', metier)
    : $.tous('SELECT * FROM membres WHERE cherche = 1 AND suspendu = 0')).map(ligne);
  const chercher = (moi, { metier, wilaya, cercle }) => {
    const caches = signales(moi);
    return moteur.chercher({ ...$.contexte(moi.cle), personnes: candidats(metier).filter((p) => !caches.has(p.id)), metier, wilaya, cercle, proches: voisines(wilaya), maintenant: maintenant() });
  };

  // ── Code reçu par SMS ou WhatsApp ────────────────────────────────────────────────────
  async function demanderCode(tel, ip) {
    limiter(`code:ip:${ip}`, 20, HEURE); limiter(`code:tel:${coffre.cleTel(tel)}`, 3, HEURE);
    const code = String(randomInt(0, 1e6)).padStart(6, '0'), cle = coffre.cleTel(tel);
    $.faire('INSERT INTO codes (cle, code, essais, expire) VALUES (?, ?, 0, ?) ON CONFLICT (cle) DO UPDATE SET code = excluded.code, essais = 0, expire = excluded.expire', cle, coffre.condense(`${cle}:${code}`), maintenant() + 10 * MIN);
    await envoyerCode(tel, code);
  }
  function verifierCode(tel, code) {
    const cle = coffre.cleTel(tel), c = $.un('SELECT * FROM codes WHERE cle = ?', cle);
    if (!c || c.expire < maintenant() || c.essais >= 5) refuser(400, 'code_expire');
    $.faire('UPDATE codes SET essais = essais + 1 WHERE cle = ?', cle);
    if (!timingSafeEqual(Buffer.from(c.code), Buffer.from(coffre.condense(`${cle}:${String(code ?? '').replace(/\D/g, '')}`)))) refuser(400, 'code_faux');
    $.faire('DELETE FROM codes WHERE cle = ?', cle);
    return cle;
  }
  const unTel = (v) => moteur.normaliserTel(v) || refuser(400, 'tel_invalide');

  // ── Routes ───────────────────────────────────────────────────────────────────────────
  const R = {
    'POST /code': { libre: true, async f({ corps, ip }) { await demanderCode(unTel(corps.tel), ip); return {}; } },
    'POST /connexion': { libre: true, f({ corps, ip }) {
      limiter(`cx:ip:${ip}`, 60, HEURE);
      const tel = unTel(corps.tel), cle = verifierCode(tel, corps.code), t = maintenant();
      let m = $.un('SELECT * FROM membres WHERE cle = ?', cle);
      if (m?.suspendu) refuser(403, 'suspendu');
      if (!m) {
        $.faire('INSERT INTO membres (id, cle, tel, cree_le, vu_le) VALUES (?, ?, ?, ?, ?)', nouvelId(), cle, coffre.fermer(tel), t, t);
        $.faire('DELETE FROM opposes WHERE cle = ?', cle);
        m = $.un('SELECT * FROM membres WHERE cle = ?', cle); noter('inscription', m.id);
      }
      const jeton = randomBytes(32).toString('base64url');
      $.faire('INSERT INTO sessions (jeton, membre, cree_le, vu_le) VALUES (?, ?, ?, ?)', coffre.condense(jeton), m.id, t, t);
      const p = ligne(m);
      return { jeton, tel, moi: m.wilaya ? { nom: p.nom, wilaya: p.wilaya, commune: p.commune, metiers: p.metiers, experience: p.experience, deplacement: p.deplacement, joindre: p.joindre, visibilite: p.visibilite, relais: !!m.relais, dispo: p.dispo, dispoLe: p.dispoLe, cherche: p.cherche } : null };
    } },
    // Une personne qui n'est pas inscrite peut refuser de servir de contact en commun.
    'POST /opposition': { libre: true, f({ corps, ip }) {
      limiter(`cx:ip:${ip}`, 60, HEURE);
      const cle = verifierCode(unTel(corps.tel), corps.code);
      $.ensemble(() => { $.faire('INSERT OR IGNORE INTO opposes (cle, le) VALUES (?, ?)', cle, maintenant()); $.faire('DELETE FROM carnets WHERE contact = ?', cle); });
      noter('opposition');
      return {};
    } },
    'POST /deconnexion': { f({ session }) { $.faire('DELETE FROM sessions WHERE jeton = ?', session); return {}; } },

    'PUT /moi': { f({ moi, corps }) {
      const w = uneWilaya(corps.wilaya) || refuser(400, 'wilaya');
      const metiers = [...new Set((Array.isArray(corps.metiers) ? corps.metiers : []).map(unMetier).filter(Boolean))].slice(0, 3), dispo = parmi(corps.dispo, ['oui', 'semaine', 'non'], null);
      $.ensemble(() => {
        $.faire('UPDATE membres SET nom = ?, wilaya = ?, commune = ?, metiers = ?, experience = ?, deplacement = ?, joindre = ?, visibilite = ?, relais = ?, cherche = ?, dispo = ?, dispo_le = ? WHERE id = ?',
          texte(corps.nom, 40), w, texte(corps.commune, 40), JSON.stringify(metiers), entier(corps.experience, 0, 60, 0), corps.deplacement ? 1 : 0, parmi(corps.joindre, ['direct', 'contact'], 'direct'),
          entier(corps.visibilite, 1, 3, 2), corps.relais === false ? 0 : 1, corps.cherche && metiers.length ? 1 : 0, dispo, dispo ? entier(corps.dispoLe, 0, maintenant(), maintenant()) : 0, moi.id);
        $.faire('DELETE FROM membre_metiers WHERE membre = ?', moi.id);
        for (const m of metiers) $.faire('INSERT INTO membre_metiers (metier, membre) VALUES (?, ?)', m, moi.id);
      });
      return {};
    } },
    // Suppression complète : profil, carnet, avis donnés et reçus, questions, demandes, journal.
    'DELETE /moi': { f({ moi }) {
      $.ensemble(() => {
        $.faire('DELETE FROM carnets WHERE membre = ?', moi.cle); $.faire('DELETE FROM avis WHERE cible = ? OR auteur = ?', moi.cle, moi.cle);
        $.faire('DELETE FROM questions WHERE de = ? OR a = ? OR cible = ?', moi.cle, moi.cle, moi.cle); $.faire('DELETE FROM journal WHERE membre = ?', moi.id);
        $.faire('DELETE FROM membres WHERE id = ?', moi.id);
      });
      return {};
    } },
    'PUT /contacts': { max: 4e5, f({ moi, corps }) {
      limiter(`carnet:${moi.id}`, 60, JOUR);
      const l = [...new Set((Array.isArray(corps.empreintes) ? corps.empreintes : []).filter((h) => /^[0-9a-f]{64}$/.test(h)))].slice(0, 3000), jetons = {};
      $.ensemble(() => {
        $.faire('DELETE FROM carnets WHERE membre = ?', moi.cle);
        for (const h of l) {
          const k = coffre.cle(h); if (k === moi.cle) continue;
          jetons[h] = coffre.jeton(moi.cle, k); // même réponse pour une personne qui s'est opposée : rien ne le laisse deviner
          if (!$.un('SELECT 1 FROM opposes WHERE cle = ?', k)) $.faire('INSERT INTO carnets (membre, contact) VALUES (?, ?)', moi.cle, k);
        }
      });
      noter('contacts', moi.id, { n: l.length });
      return { jetons };
    } },

    'GET /compte': { f({ moi, q }) {
      const l = chercher(moi, { wilaya: uneWilaya(q.get('wilaya')) || moi.wilaya, cercle: 2 }), parMetier = {};
      for (const p of l) for (const m of p.metiers) parMetier[m] = (parMetier[m] || 0) + 1;
      return { parMetier, total: l.length };
    } },
    'GET /recherche': { f({ moi, q }) {
      limiter(`recherche:${moi.id}`, 300, JOUR);
      const metier = unMetier(q.get('metier')) || refuser(400, 'metier'), wilaya = uneWilaya(q.get('wilaya')) || moi.wilaya, l = chercher(moi, { metier, wilaya });
      noter('recherche', moi.id, { metier, wilaya, n: l.filter((p) => p.lien.degre <= 2).length });
      return { liste: l.slice(0, 60).map((p) => montrer(moi, p, p.lien)) };
    } },
    'GET /personnes/:id': { f({ moi, id }) { const { p, l } = relier(moi, id); return montrer(moi, p, l); } },
    // Le numéro n'est donné qu'à une personne reliée, et seulement si l'autre accepte d'être appelée directement.
    'POST /personnes/:id/joindre': { f({ moi, id }) {
      const { p, l } = relier(moi, id), repondu = $.un('SELECT 1 FROM reponses r JOIN demandes d ON d.id = r.demande WHERE d.auteur = ? AND r.personne = ? AND r.par = ?', moi.id, p.id, p.cle);
      if (!repondu) { if (!l.degre || l.degre > 2) refuser(403, 'sans_lien'); if (p.joindre === 'contact' && l.degre !== 1) refuser(403, 'par_contact'); }
      limiter(`joindre:${moi.id}`, 40, JOUR);
      noter('appel', moi.id, { metier: p.metiers[0], wilaya: p.wilaya });
      return { tel: coffre.ouvrir($.un('SELECT tel FROM membres WHERE id = ?', p.id).tel) };
    } },
    'POST /signalements': { f({ moi, corps }) {
      const { p } = relier(moi, corps.cible);
      $.faire('INSERT OR REPLACE INTO signalements (cible, par, motif, le) VALUES (?, ?, ?, ?)', p.id, moi.id, entier(corps.motif, 0, 9, 0), maintenant());
      // Trois personnes différentes : la fiche est retirée en attendant une vérification humaine.
      if ($.un('SELECT COUNT(*) n FROM signalements WHERE cible = ?', p.id).n >= 3) $.faire('UPDATE membres SET suspendu = 1 WHERE id = ?', p.id);
      noter('signalement', moi.id);
      return {};
    } },

    'POST /avis': { f({ moi, corps }) {
      const { p } = relier(moi, corps.cible), points = lesPoints(corps.points); if (!points.length) refuser(400, 'points');
      $.faire('INSERT OR REPLACE INTO avis (cible, auteur, points, le) VALUES (?, ?, ?, ?)', p.cle, moi.cle, JSON.stringify(points), maintenant());
      noter('avis', moi.id, { metier: p.metiers[0] });
      return {};
    } },
    'POST /avis/questions': { f({ moi, corps }) {
      limiter(`question:${moi.id}`, 30, JOUR);
      const { p } = relier(moi, corps.cible), a = monContact(moi, corps.contact);
      $.faire('INSERT INTO questions (id, de, a, cible, le) VALUES (?, ?, ?, ?, ?) ON CONFLICT (de, a, cible) DO NOTHING', nouvelId(), moi.cle, a, p.cle, maintenant());
      noter('question', moi.id, { metier: p.metiers[0] });
      return {};
    } },
    'GET /avis/questions': { f({ moi }) {
      const mien = new Set($.tous('SELECT contact FROM carnets WHERE membre = ?', moi.cle).map((r) => r.contact)), liste = [];
      for (const s of $.tous('SELECT * FROM questions WHERE a = ? AND reglee = 0 ORDER BY le DESC LIMIT 20', moi.cle)) {
        const de = parCle(s.de), p = parCle(s.cible); if (!de || !p) continue;
        liste.push({ id: s.id, de: nomPublic(de.nom) || '…', via: mien.has(s.de) ? coffre.jeton(moi.cle, s.de) : null, personne: { id: p.id, nom: nomPublic(p.nom), metiers: p.metiers, wilaya: p.wilaya, commune: p.commune } });
      }
      return { liste };
    } },
    'POST /avis/questions/:id': { f({ moi, id, corps }) {
      const s = $.un('SELECT * FROM questions WHERE id = ? AND a = ?', id, moi.cle) || refuser(404, 'introuvable'), points = lesPoints(corps.points);
      $.faire('UPDATE questions SET reglee = 1 WHERE id = ?', id);
      if (points.length) { $.faire('INSERT OR REPLACE INTO avis (cible, auteur, points, le) VALUES (?, ?, ?, ?)', s.cible, moi.cle, JSON.stringify(points), maintenant()); noter('avis', moi.id); }
      return {};
    } },

    'POST /demandes': { f({ moi, corps }) {
      limiter(`demande:${moi.id}`, 10, JOUR);
      const d = { id: nouvelId(), metier: unMetier(corps.metier) || refuser(400, 'metier'), nombre: entier(corps.nombre, 1, 50, 1), quand: parmi(corps.quand, ['aujourdhui', 'demain', 'semaine', 'plustard'], 'semaine'), forme: parmi(corps.forme, ['journee', 'tache', 'contrat'], 'tache'),
        wilaya: uneWilaya(corps.wilaya) || moi.wilaya, commune: texte(corps.commune, 40), paie: texte(corps.paie, 60), note: texte(corps.note, 200), le: maintenant() };
      $.faire('INSERT INTO demandes (id, auteur, metier, nombre, quand, forme, wilaya, commune, paie, note, le) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', d.id, moi.id, d.metier, d.nombre, d.quand, d.forme, d.wilaya, d.commune, d.paie, d.note, d.le);
      noter('demande', moi.id, { metier: d.metier, wilaya: d.wilaya });
      return d;
    } },
    'GET /demandes': { f({ moi }) { return { liste: $.tous('SELECT * FROM demandes WHERE auteur = ? ORDER BY le DESC LIMIT 50', moi.id).map(({ auteur, ...d }) => ({ ...d, cloturee: !!d.cloturee })) }; } },
    // Je reçois les demandes de mes contacts (tous métiers : je connais peut-être quelqu'un)
    // et celles des contacts de mes contacts quand elles concernent mon métier.
    'GET /demandes/recues': { f({ moi }) {
      const c = $.contexte(moi.cle), liste = [], proches = voisines(moi.wilaya), quand = (d) => ({ aujourdhui: 2, demain: 3, semaine: 9, plustard: 30 })[d.quand] * JOUR;
      for (const d of $.tous('SELECT d.*, m.cle, m.nom FROM demandes d JOIN membres m ON m.id = d.auteur WHERE d.cloturee = 0 AND m.suspendu = 0 AND d.auteur <> ? AND d.le > ? ORDER BY d.le DESC LIMIT 2000', moi.id, maintenant() - 30 * JOUR)) {
        if (d.le + quand(d) < maintenant()) continue;
        const monMetier = moi.metiers.includes(d.metier) && (d.wilaya === moi.wilaya || proches.includes(d.wilaya) || moi.deplacement), l = moteur.lien({ ...c, cible: d.cle });
        if (!(l.degre === 1 || (l.degre === 2 && monMetier))) continue;
        const via = l.degre === 1 ? d.cle : l.communs[0].cle, r = $.un('SELECT 1 FROM reponses WHERE demande = ? AND par = ?', d.id, moi.cle);
        liste.push({ id: d.id, metier: d.metier, nombre: d.nombre, quand: d.quand, forme: d.forme, wilaya: d.wilaya, commune: d.commune, paie: d.paie, note: d.note, le: d.le, de: nomPublic(d.nom), via: coffre.jeton(moi.cle, via), repondu: !!r });
        if (liste.length >= 40) break;
      }
      return { liste };
    } },
    'POST /demandes/:id/reponses': { f({ moi, id, corps }) {
      const d = $.un('SELECT d.*, m.cle FROM demandes d JOIN membres m ON m.id = d.auteur WHERE d.id = ? AND d.cloturee = 0', id) || refuser(404, 'introuvable');
      const l = moteur.lien({ ...$.contexte(moi.cle), cible: d.cle }); if (!l.degre || l.degre > 2) refuser(404, 'introuvable');
      const p = corps.moi ? moi : parId(corps.refere) ? relier(moi, corps.refere).p : refuser(400, 'pas_membre');
      if (!p.metiers.length || p.id === d.auteur) refuser(400, 'pas_membre');
      $.faire('INSERT OR IGNORE INTO reponses (demande, personne, par, le) VALUES (?, ?, ?, ?)', id, p.id, moi.cle, maintenant());
      noter('reponse', moi.id, { metier: d.metier, wilaya: d.wilaya });
      return {};
    } },
    'GET /demandes/:id/reponses': { f({ moi, id }) {
      if (!$.un('SELECT 1 FROM demandes WHERE id = ? AND auteur = ?', id, moi.id)) refuser(404, 'introuvable');
      const c = $.contexte(moi.cle), mien = new Set(c.carnets.get(moi.cle)), liste = [];
      for (const r of $.tous('SELECT * FROM reponses WHERE demande = ? ORDER BY le LIMIT 60', id)) {
        const p = parId(r.personne); if (!p) continue;
        const l = moteur.lien({ ...c, cible: p.cle });
        if (r.par !== p.cle && mien.has(r.par) && !l.communs.some((x) => x.cle === r.par)) { l.communs.unshift({ cle: r.par, reciproque: false, avis: null }); if (l.degre !== 1) l.degre = 2; }
        liste.push(montrer(moi, p, l));
      }
      return { liste };
    } },
    'POST /demandes/:id/cloturer': { f({ moi, id }) { $.faire('UPDATE demandes SET cloturee = 1 WHERE id = ? AND auteur = ?', id, moi.id); return {}; } },

    'POST /travaux': { f({ moi, corps }) { const { p } = relier(moi, corps.cible); noter('travail', moi.id, { metier: unMetier(corps.metier) || p.metiers[0], wilaya: p.wilaya }); return {}; } },
    'GET /reseau': { f({ moi }) {
      const r = moteur.portee({ ...$.contexte(moi.cle), personnes: candidats() });
      return { total: r.total, parContact: r.parContact.slice(0, 100).map(([k, n]) => [coffre.jeton(moi.cle, k), n]), parMetier: r.parMetier.slice(0, 20) };
    } },

    // Chiffres du tableau de bord : des totaux, jamais une personne.
    'GET /stats': { libre: true, f({ req, ip }) {
      limiter(`stats:ip:${ip}`, 120, HEURE);
      const recu = Buffer.from(String(req.headers['x-cle-admin'] || '')), attendu = Buffer.from(cleAdmin);
      if (!cleAdmin || recu.length !== attendu.length || !timingSafeEqual(recu, attendu)) refuser(403, 'interdit');
      return statistiques($, maintenant());
    } },
  };
  const routes = Object.entries(R).map(([k, r]) => { const [m, c] = k.split(' '); return { ...r, m, re: new RegExp(`^${c.replace(':id', '([\\w-]{1,40})')}$`) }; });

  async function lireCorps(req, max) {
    if (req.method === 'GET') return {};
    const bouts = []; let n = 0;
    for await (const b of req) { n += b.length; if (n > max) refuser(413, 'trop_gros'); bouts.push(b); }
    if (!n) return {};
    try { const j = JSON.parse(Buffer.concat(bouts).toString('utf8')); return j && typeof j === 'object' && !Array.isArray(j) ? j : refuser(400, 'json'); } catch (x) { if (x instanceof Refus) throw x; refuser(400, 'json'); }
  }
  async function api(req, url) {
    const chemin = url.pathname.slice(4), r = routes.map((x) => ({ x, m: x.m === req.method && chemin.match(x.re) })).find((y) => y.m);
    if (!r) refuser(404, 'introuvable');
    const ip = (proxy && String(req.headers['x-forwarded-for'] || '').split(',').at(-1).trim()) || req.socket.remoteAddress || '';
    let moi = null, session = null;
    if (!r.x.libre) {
      const j = /^Bearer ([\w-]{43})$/.exec(req.headers.authorization || '')?.[1]; session = j && coffre.condense(j);
      const s = session && $.un('SELECT * FROM sessions WHERE jeton = ?', session);
      if (!s || s.vu_le < maintenant() - 180 * JOUR) refuser(401, 'connexion');
      moi = parId(s.membre) || refuser(401, 'connexion');
      if (s.vu_le < maintenant() - HEURE) { $.faire('UPDATE sessions SET vu_le = ? WHERE jeton = ?', maintenant(), session); $.faire('UPDATE membres SET vu_le = ? WHERE id = ?', maintenant(), moi.id); noter('visite', moi.id); }
    }
    return r.x.f({ req, moi, session, ip, id: r.m[1], q: url.searchParams, corps: await lireCorps(req, r.x.max || 2e4) });
  }

  async function fichier(req, res, url) {
    if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end();
    let c; try { c = normalize(decodeURIComponent(url.pathname)); } catch { return res.writeHead(400).end(); }
    if (c === '/app/js/config.js') return res.writeHead(200, { 'content-type': TYPES['.js'], 'cache-control': 'no-cache' }).end("export const API = '/api';\n");
    let f = join(SITE, c); if (!(f + sep).startsWith(SITE)) return res.writeHead(404).end();
    try {
      if ((await stat(f)).isDirectory()) { if (!c.endsWith('/')) return res.writeHead(301, { location: `${url.pathname}/${url.search}` }).end(); f = join(f, 'index.html'); }
      const b = await readFile(f), type = TYPES[extname(f)]; if (!type) return res.writeHead(404).end();
      res.writeHead(200, { 'content-type': type, 'content-length': b.length, 'cache-control': /\.(woff2|webp|png|jpg|svg)$/.test(f) ? 'public, max-age=604800' : 'no-cache' }).end(req.method === 'HEAD' ? undefined : b);
    } catch { res.writeHead(404, { 'content-type': TYPES['.txt'] }).end('Page introuvable'); }
  }

  // Ce qui n'a plus de raison d'être gardé disparaît tout seul.
  const menage = () => {
    const t = maintenant();
    $.faire('DELETE FROM codes WHERE expire < ?', t); $.faire('DELETE FROM compteurs WHERE fin < ?', t); $.faire('DELETE FROM sessions WHERE vu_le < ?', t - 180 * JOUR);
    $.faire('DELETE FROM demandes WHERE le < ?', t - 365 * JOUR); $.faire('DELETE FROM questions WHERE le < ?', t - 90 * JOUR); $.faire('UPDATE journal SET membre = NULL WHERE le < ?', t - 395 * JOUR);
  };
  menage(); const minuterie = setInterval(menage, HEURE); minuterie.unref();

  const serveur = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://x');
    res.setHeader('x-content-type-options', 'nosniff'); res.setHeader('referrer-policy', 'strict-origin-when-cross-origin'); res.setHeader('x-frame-options', 'DENY');
    if (!url.pathname.startsWith('/api/')) return fichier(req, res, url);
    let statut = 200, corps;
    try { corps = await api(req, url); } catch (x) {
      if (!(x instanceof Refus)) console.error(x);
      statut = x instanceof Refus ? x.statut : 500; corps = { erreur: x instanceof Refus ? x.code : 'erreur' };
    }
    res.writeHead(statut, { 'content-type': TYPES['.json'], 'cache-control': 'no-store' }).end(JSON.stringify(corps));
  });
  serveur.on('close', () => clearInterval(minuterie));
  return serveur;
}

export function statistiques($, t) {
  const n = (sql, ...v) => $.un(sql, ...v).n, depuis = t - 30 * JOUR, semaines = [];
  const inscrits = n('SELECT COUNT(*) n FROM membres');
  const entonnoir = [
    ['inscrits', inscrits],
    ['avec_contacts', n('SELECT COUNT(DISTINCT m.id) n FROM membres m JOIN carnets c ON c.membre = m.cle')],
    ['ont_cherche', n("SELECT COUNT(DISTINCT membre) n FROM journal WHERE type = 'recherche'")],
    ['ont_trouve', n("SELECT COUNT(DISTINCT membre) n FROM journal WHERE type = 'recherche' AND n > 0")],
    ['ont_appele', n("SELECT COUNT(DISTINCT membre) n FROM journal WHERE type = 'appel'")],
    ['ont_fait_travailler', n("SELECT COUNT(DISTINCT membre) n FROM journal WHERE type = 'travail'")],
    ['ont_refait_travailler', n("SELECT COUNT(*) n FROM (SELECT membre FROM journal WHERE type = 'travail' AND membre IS NOT NULL GROUP BY membre HAVING COUNT(*) > 1)")],
  ];
  for (let i = 11; i >= 0; i--) {
    const a = t - (i + 1) * 7 * JOUR, b = t - i * 7 * JOUR, c = (type) => n('SELECT COUNT(*) n FROM journal WHERE type = ? AND le > ? AND le <= ?', type, a, b);
    semaines.push({ fin: new Date(b).toISOString().slice(0, 10), inscriptions: c('inscription'), recherches: c('recherche'), appels: c('appel'), travaux: c('travail') });
  }
  const cherches = new Map($.tous("SELECT metier, COUNT(DISTINCT membre) n, SUM(CASE WHEN n = 0 THEN 1 ELSE 0 END) vides FROM journal WHERE type = 'recherche' AND le > ? GROUP BY metier", depuis).map((r) => [r.metier, r]));
  const offerts = new Map($.tous('SELECT x.metier, COUNT(*) n FROM membre_metiers x JOIN membres m ON m.id = x.membre WHERE m.cherche = 1 AND m.suspendu = 0 GROUP BY x.metier').map((r) => [r.metier, r.n]));
  // Un métier vu par moins de cinq personnes n'est pas détaillé : on ne doit reconnaître personne.
  const metiers = [...new Set([...cherches.keys(), ...offerts.keys()])].map((m) => ({ metier: m, cherches: cherches.get(m)?.n || 0, sansReponse: cherches.get(m)?.vides || 0, disponibles: offerts.get(m) || 0 })).filter((m) => m.cherches + m.disponibles >= 5).sort((a, b) => b.cherches - a.cherches);
  const taille = $.un('SELECT AVG(n) m FROM (SELECT COUNT(*) n FROM carnets GROUP BY membre)').m || 0;
  const recherches = $.un("SELECT COUNT(*) n, COALESCE(SUM(n > 0), 0) trouvees FROM journal WHERE type = 'recherche' AND le > ?", depuis);
  return { le: t, recherches30j: recherches.n, trouvees30j: recherches.trouvees, entonnoir, semaines, metiers, cherchent: n('SELECT COUNT(*) n FROM membres WHERE cherche = 1'), contactsMoyens: Math.round(taille), suspendus: n('SELECT COUNT(*) n FROM membres WHERE suspendu = 1'), demandes30j: n('SELECT COUNT(*) n FROM demandes WHERE le > ?', depuis), oppositions: n('SELECT COUNT(*) n FROM opposes') };
}

// ── Envoi du code ──────────────────────────────────────────────────────────────────────
// Un webhook reçoit { tel, code, texte } et l'envoie par SMS ou WhatsApp (fournisseur à choisir). Sans webhook : la console.
export function expediteur({ OTP_WEBHOOK_URL, OTP_WEBHOOK_SECRET } = process.env) {
  if (!OTP_WEBHOOK_URL) return async (tel, code) => console.log(`[code] ${tel.slice(0, 7)}… → ${code}`);
  return async (tel, code) => {
    const r = await fetch(OTP_WEBHOOK_URL, { method: 'POST', signal: AbortSignal.timeout(8000), headers: { 'content-type': 'application/json', authorization: `Bearer ${OTP_WEBHOOK_SECRET || ''}` }, body: JSON.stringify({ tel, code, texte: `Référini : votre code est ${code}. Ne le donnez à personne.` }) });
    if (!r.ok) throw new Error(`Envoi du code refusé (${r.status})`);
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const e = process.env, port = Number(e.PORT) || 8790;
  if (e.NODE_ENV === 'production' && !e.OTP_WEBHOOK_URL) { console.error('En production, OTP_WEBHOOK_URL est obligatoire : sans lui, les codes ne partent pas.'); process.exit(1); }
  creerServeur({ base: new Base(e.REFERINI_BASE || 'referini.db'), secret: e.REFERINI_SECRET, envoyerCode: expediteur(e), cleAdmin: e.REFERINI_ADMIN || '', proxy: e.PROXY === '1' })
    .listen(port, e.HOTE || '127.0.0.1', () => console.log(`Référini : http://127.0.0.1:${port}/`));
}

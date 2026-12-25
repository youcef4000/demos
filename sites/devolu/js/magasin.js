// Mémoire de la démonstration : tout reste dans le navigateur de la personne. Rien n'est envoyé.
import * as D from './donnees.js';
import { ETAPES, etatCode } from './regles.js';

const CLE = 'devolu.v5';
const neuf = () => structuredClone({ entre: false, moi: D.MOI, pieces: D.PIECES, offres: D.OFFRES, ventes: D.VENTES, invitations: D.INVITATIONS, messages: D.MESSAGES, candidatures: D.CANDIDATURES, alertes: [], favoris: ['sac-regente', 'fauteuil', 'bague-ovale'], devoiles: [], admissions: D.ADMISSIONS, suivant: 149 });

let e = null;
export function etat() {
  if (e) return e;
  try { const t = localStorage.getItem(CLE); if (t) e = { ...neuf(), ...JSON.parse(t) }; } catch { /* mémoire indisponible */ }
  return (e ||= neuf());
}
/** Garde l'état. Renvoie faux si le navigateur n'a plus de place (photos trop nombreuses). */
export function garde() {
  try { localStorage.setItem(CLE, JSON.stringify(etat())); return true; } catch (x) { return x?.name !== 'QuotaExceededError'; }
}
export function remetAZero() { e = neuf(); try { localStorage.removeItem(CLE); localStorage.removeItem('devolu.brouillon'); localStorage.removeItem('devolu.demande'); } catch { /* rien */ } }

try { ['devolu.v1', 'devolu.v2', 'devolu.v3', 'devolu.v4', 'devolu.palette', 'devolu.candidature'].forEach((k) => localStorage.removeItem(k)); } catch { /* rien */ } // anciennes versions de la démonstration

export const id = (p) => p + Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);
/** Un code reçu : soit le lien d'un membre, soit le code d'entrée créé par le propriétaire. */
export const CODE_ESSAI = 'DV-ESSA';
export function lisCode(saisi) {
  const c = String(saisi).toUpperCase().replace(/[^A-Z0-9]/g, '').replace(/^DV/, 'DV-');
  const entree = etat().admissions.find((a) => a.code === c && etatCode(a) === 'ouvert');
  if (entree) return { genre: 'entree', ...entree };
  if (c === CODE_ESSAI) return { genre: 'invitation', code: c, parrain: '0009' };
  const inv = etat().invitations.find((i) => i.code === c && i.statut === 'envoyee');
  return inv ? { genre: 'invitation', code: c, parrain: inv.par || etat().moi.numero } : null;
}
/** L'adresse à envoyer à la personne : le code est dans le lien, elle n'a rien à taper. */
export const lien = (c) => new URL(`../invitation/index.html#${c}`, location.href).href;
/** Le propriétaire prépare un compte : la personne reçoit un code à son nom. */
export function prepareCompte({ prenom, nom, tel, courriel }) {
  const a = { code: code(), numero: String(etat().suivant).padStart(4, '0'), prenom: prenom.trim(), nom: nom.trim(), tel: tel.trim(), courriel: courriel.trim(), ville: '', date: new Date().toISOString() };
  etat().admissions.unshift(a); etat().suivant += 1; garde(); return a;
}
/** Ouvre l'espace d'une personne admise : son compte part de zéro, le catalogue reste le même. */
export function devenir(a) {
  const adm = etat().admissions.find((x) => x.code === a.code); if (adm) adm.servi = true; // un code n'ouvre qu'une fois
  Object.assign(etat(), { entre: true, moi: { numero: a.numero, prenom: a.prenom, ville: a.ville || 'France', depuis: new Date().toISOString(), reglages: { ville: true, discrete: false, courriel: false } }, offres: [], ventes: [], alertes: [], favoris: [], devoiles: [],
    messages: [{ de: 'conseil', texte: `Bienvenue ${a.prenom}. Je suis Camille, votre conseiller. Vous pouvez m’écrire ici pour vendre, acheter ou faire estimer une pièce.`, date: new Date().toISOString() }] });
  garde();
}
export const piece = (i) => etat().pieces.find((p) => p.id === i);
export const vente = (i) => etat().ventes.find((v) => v.id === i);
export const aMoi = (p) => p.vendeur.numero === etat().moi.numero;
const LETTRES = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const code = () => 'DV-' + Array.from({ length: 4 }, () => LETTRES[Math.floor(Math.random() * LETTRES.length)]).join('');

/** Ouvre une vente à partir d'un prix accepté. */
export function ouvreVente(p, { role, prix, avec }) {
  const v = { id: id('v'), piece: p.id, role, prix, avec, etape: 1, dates: [new Date().toISOString(), new Date().toISOString()] };
  etat().ventes.unshift(v);
  p.statut = 'vendue';
  etat().offres.filter((o) => o.piece === p.id && o.statut === 'attente').forEach((o) => { o.statut = 'close'; });
  garde();
  return v;
}
export function avance(v) {
  if (v.litige || v.etape >= ETAPES.length - 1) return false;
  v.etape += 1; v.dates[v.etape] = new Date().toISOString(); garde();
  return true;
}

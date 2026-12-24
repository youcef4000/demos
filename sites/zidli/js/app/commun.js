// Ce que les cinq écrans du commerçant partagent : le magasin ouvert, les appels, les petits dessins.
import { DEMO, appeler } from '../api.js';
import { ico } from '../icones.js';
import { dico, langue, monnaieDe, mot, nombre, somme } from '../langues.js';
import { METIERS } from '../metiers.js';
import { APP } from '../mots-app.js';
import { $, bulle, html } from '../outils.js';
import { PAYS } from '../pays.js';

export const t = dico(APP);
export const S = { boutique: null, boutiques: [], onglet: 'caisse', equipier: '', exemple: false, redessiner: () => {}, choisir: async () => {} };
export const pays = () => PAYS[S.boutique.pays] || PAYS.DZ;
export const argent = (centimes) => somme(centimes, monnaieDe(S.boutique.pays));
export const appel = (action, d = {}) => appeler(action, { boutique: S.boutique?.id, ...d });
export const dire = (e) => { if (!e?.code) console.error(e); bulle(t(`refus.${e?.code && APP[`refus.${e.code}`] ? e.code : 'serveur'}`, e?.infos), 'non'); };
// une action qui peut échouer : le bouton attend, l'erreur se dit
export async function tenter(bouton, f) { if (bouton) bouton.disabled = true; try { return await f(); } catch (e) { dire(e); return null; } finally { if (bouton) bouton.disabled = false; } }
export const initiale = (c) => `<span class="initiale o-${c.origine === 'ami' || c.origine === 'voisin' ? c.origine : 'seul'}" aria-hidden="true">${html([...(c.prenom || '?')][0].toUpperCase())}</span>`;
export function progression(b, points, { avant = -1 } = {}) {
  const r = b.regles || b, dessin = METIERS[b.metier]?.icone || 'star', total = r.objectif;
  if (r.mode === 'montant') return `<div class="jauge" role="img" aria-label="${points} / ${total}"><i style="width:${Math.max(4, (points / total) * 100)}%"></i></div><p class="doux compte">${nombre(points)} / ${nombre(total)}</p>`;
  return `<div class="cases" style="--col:${total > 12 ? 10 : total > 6 ? Math.ceil(total / 2) : total}" role="img" aria-label="${points} / ${total}">${Array.from({ length: total }, (_, i) => { const plein = i < points, but = i === total - 1; return `<span class="case${plein ? ' pleine' : ''}${but ? ' but' : ''}${avant >= 0 && plein && i >= avant ? ' neuve' : ''}">${but ? ico('gift') : plein ? ico(dessin) : i + 1}</span>`; }).join('')}</div>`;
}
export const provenance = (f) => (f.par ? t(f.origine === 'ami' ? 'p.ami' : 'p.voisin', { nom: html(f.par) }) : '');
export const nomMetier = (m) => mot(METIERS[m]?.noms || METIERS.autre.noms);
export const nomPays = (p) => mot(PAYS[p].noms);
export const lireMontant = (v) => { const n = Number(String(v || '').replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 0x660).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0; };
export const symbole = () => ({ DZD: langue() === 'ar' ? 'دج' : 'DA', EUR: '€', USD: '$', CAD: '$', GBP: '£', CHF: 'CHF', MAD: 'DH', TND: 'DT' })[monnaieDe(S.boutique.pays)] || '';
export const vide = (icone, titre, texte, bouton = '') => `<div class="rien">${ico(icone)}<h2>${titre}</h2><p class="doux">${texte}</p>${bouton}</div>`;
export { DEMO, $ };

// Ce que les cinq écrans du commerçant partagent : le magasin ouvert, les appels, les petits dessins.
import { DEMO, appeler } from '../api.js';
import { dessinCarte } from '../dessin.js';
import { ico } from '../icones.js';
import { dico, langue, monnaieDe, mot, nombre, somme } from '../langues.js';
import { METIERS } from '../metiers.js';
import { APP } from '../mots-app.js';
import { $, bulle, html } from '../outils.js';
import { PAYS } from '../pays.js';

export const t = dico(APP);
// equipier : le prénom de celui qui tient le comptoir ; role : patron, responsable ou vendeur ; hors : le comptoir s'est ouvert sans réseau
export const S = { boutique: null, boutiques: [], onglet: 'caisse', equipier: '', role: 'patron', hors: false, exemple: false, redessiner: () => {}, choisir: async () => {} };
export const pays = () => PAYS[S.boutique.pays] || PAYS.DZ;
export const argent = (centimes) => somme(centimes, monnaieDe(S.boutique.pays));
export const appel = (action, d = {}) => appeler(action, { boutique: S.boutique?.id, ...d });
export const dire = (e) => { if (!e?.code) console.error(e); bulle(t(`refus.${e?.code && APP[`refus.${e.code}`] ? e.code : 'serveur'}`, e?.infos), 'non'); };
// une action qui peut échouer : le bouton attend, l'erreur se dit
export async function tenter(bouton, f) { if (bouton) bouton.disabled = true; try { return await f(); } catch (e) { dire(e); return null; } finally { if (bouton) bouton.disabled = false; } }
export const initiale = (c) => `<span class="initiale o-${c.origine === 'ami' || c.origine === 'voisin' ? c.origine : 'seul'}" aria-hidden="true">${c.prenom ? html([...c.prenom][0].toUpperCase()) : ico('identification-card')}</span>`;
// une carte sans prénom se nomme par son code
export const nomClient = (c) => (c.prenom ? html(c.prenom) : t('sansnom', { code: `<bdi>${html(c.code || '')}</bdi>` }));
export const progression = (b, points, { avant = -1 } = {}) => `${(b.regles || b).mode === 'cagnotte' ? `<p class="cagnotte"><bdi>${argent(points)}</bdi></p>` : ''}${dessinCarte(b, points, { avant, serre: true })}`;
// ce qu'un passage ou une correction ajoute, dans l'unité de la carte
export const gain = (n) => (S.boutique.regles.mode === 'cagnotte' ? argent(n) : nombre(n));
export const provenance = (f) => (f.par ? t(f.origine === 'ami' ? 'p.ami' : 'p.voisin', { nom: html(f.par) }) : '');
export const nomMetier = (m) => mot(METIERS[m]?.noms || METIERS.autre.noms);
export const nomPays = (p) => mot(PAYS[p].noms);
export const lireMontant = (v) => { const n = Number(String(v || '').replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 0x660).replace(/\s/g, '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? Math.round(n * 100) : 0; };
export const symbole = () => ({ DZD: langue() === 'ar' ? 'دج' : 'DA', EUR: '€', USD: '$', CAD: '$', GBP: '£', CHF: 'CHF', MAD: 'DH', TND: 'DT' })[monnaieDe(S.boutique.pays)] || '';
export const vide = (icone, titre, texte, bouton = '') => `<div class="rien">${ico(icone)}<h2>${titre}</h2><p class="doux">${texte}</p>${bouton}</div>`;
export { DEMO, $ };

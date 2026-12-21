// Petites briques d'interface : échappement, fil entre deux personnes, étiquettes, fenêtres, messages.
import { t, langue } from './textes.js';
import { icone } from './icones.js';
import { metierAccorde } from './metiers.js';
import { nomWilaya, nomLieu } from './wilayas.js';
import { dispoActuelle } from './moteur.js';
import { depuisIso } from './etat.js';

const ENT = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const e = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ENT[c]);
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export const prenom = (p) => p.prenom || p.nom.split(' ')[0];
export const metiersDe = (p) => p.metiers.map((m) => metierAccorde(m, p.femme, langue())).join(langue() === 'ar' ? '، ' : ', ');
export const lieuDe = (p) => [nomLieu(p.commune, langue()), nomWilaya(p.wilaya, langue())].filter((x, i, a) => x && a.indexOf(x) === i).join(langue() === 'ar' ? '، ' : ', ');
export function dateCourte(iso, long = false) {
  return new Intl.DateTimeFormat(langue() === 'ar' ? 'ar-DZ-u-nu-latn' : 'fr-DZ', long ? { weekday: 'long', day: 'numeric', month: 'long' } : { weekday: 'short', day: 'numeric', month: 'short' }).format(typeof iso === 'string' ? depuisIso(iso) : iso);
}

export const etiquetteExemple = (p) => (p.exemple ? `<span class="exemple">${t('exemple')}</span>` : '');
export function dispo(p) {
  if (!p.dispo) return '';
  const d = dispoActuelle(p);
  return `<span class="dispo d-${d}">${t(`dispo_${d}`)}</span>`;
}

// Nom du contact en commun, tel qu'il est écrit dans MON téléphone.
let annuaire = new Map();
export const definirAnnuaire = (contacts) => { annuaire = new Map(contacts.map((c) => [c.cle, c])); };
export const contactDe = (c) => annuaire.get(c.cle) || null;
export const nomCommun = (c) => c.nom || contactDe(c)?.court || contactDe(c)?.nom || '…';

export const estRecommande = (p) => p.lien.communs.some((c) => c.avis);

// Le fil : Vous ┄ contact en commun ┄ la personne. Pointillé tant que le contact n'a rien dit, plein quand il recommande.
export function fil(p, choisi = null) {
  const { degre, communs, pont } = p.lien;
  const n = (classe, nom, extra = '') => `<span class="noeud ${classe}"><i></i><b>${nom}${extra}</b></span>`;
  const brin = '<span class="brin"></span>';
  const c = choisi || communs.find((x) => x.avis) || communs[0];
  const moi = n('moi', t('vous')), cible = n('cible', e(prenom(p)));
  if (degre === 3) return `<div class="fil loin">${moi}${brin}${n('commun', e(nomCommun({ cle: pont })))}${brin}${n('inconnu', '')}${brin}${cible}</div>`;
  if (!c) return `<div class="fil direct">${moi}${brin}${cible}</div>`;
  const reste = choisi ? 0 : communs.length - 1;
  return `<div class="fil ${c.avis ? 'plein' : ''}">${moi}${brin}${n('commun', e(nomCommun(c)), reste ? `<em>+${reste}</em>` : '')}${brin}${cible}</div>`;
}
export function phraseLien(p) {
  const { degre, communs, pont } = p.lien;
  if (degre === 3) return t('connait_qqn', { c: e(nomCommun({ cle: pont })), p: e(prenom(p)) });
  const r = communs.find((c) => c.avis);
  if (r) return t('recommande_par', { c: e(nomCommun(r)) });
  if (degre === 1) return t('dans_repertoire');
  if (!communs.length) return '';
  return communs.length === 1 ? t('via', { c: e(nomCommun(communs[0])) }) : t('via_n', { c: e(nomCommun(communs[0])), n: communs.length - 1 });
}

export const bouton = (texte, action, { classe = 'b2', ico = '', data = {} } = {}) =>
  `<button type="button" class="b ${classe}" data-a="${action}"${Object.entries(data).map(([k, v]) => ` data-${k}="${e(v)}"`).join('')}>${ico ? icone(ico) : ''}<span>${texte}</span></button>`;

let minuterie;
export function dire(texte) {
  const z = $('#annonce');
  z.textContent = texte; z.classList.add('la');
  clearTimeout(minuterie); minuterie = setTimeout(() => z.classList.remove('la'), 3200);
}

// Fenêtre unique, réutilisée. Se ferme par Échap, le bouton, un toucher sur le fond ou le geste retour.
export function ouvrir(titre, corps, classe = '') {
  const d = $('#fenetre');
  d.className = classe;
  d.innerHTML = `<div class="feuille"><header><h2 id="titre-fenetre" tabindex="-1" autofocus>${titre}</h2><button type="button" class="rond" data-a="fermer" aria-label="${t('fermer')}">${icone('x')}</button></header><div class="corps">${corps}</div></div>`;
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}
export function fermer() { const d = $('#fenetre'); if (d.open) d.close(); }

export const vide = (titre, texte, action = '') => `<div class="vide"><h2>${titre}</h2><p>${texte}</p>${action}</div>`;
export const choix = (nom, options, valeur, classe = '') => `<div class="choix ${classe}" role="radiogroup">${options.map(([v, l, d]) =>
  `<label><input type="radio" name="${nom}" value="${v}" ${String(v) === String(valeur) ? 'checked' : ''}><span>${l}${d ? `<small>${d}</small>` : ''}</span></label>`).join('')}</div>`;
export const barres = (lignes) => {
  const max = Math.max(1, ...lignes.map((l) => l.n));
  return `<ul class="barres">${lignes.map((l) => `<li><span class="nom">${l.nom}</span><span class="piste"><span class="barre" style="inline-size:${Math.max(3, (l.n / max) * 100)}%"></span></span><span class="val">${l.n}</span></li>`).join('')}</ul>`;
};

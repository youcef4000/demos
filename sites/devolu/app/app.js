// Espace membre : la porte, l'ossature et le passage d'une vue à l'autre.
import { sceau, mot, cachet } from '../js/sceau.js';
import { choix } from '../js/ambiance.js';
import { etat, garde, lisCode, devenir } from '../js/magasin.js';
import { $, $$, esc, dit, fenetre } from '../js/commun.js';
import { icone } from './icones.js';
import { offresATraiter, actions, vueAccueil, vueVentes, vueVente, vueOffres, vuePieces } from './suivi.js';
import { vueCabinet, vuePiece } from './cabinet.js';
import { vueDeposer } from './depot.js';
import { vueCoffre, vueInvitations, vueMessages, vueProfil } from './compte.js';

const VUES = {
  accueil: ['Accueil', vueAccueil], cabinet: ['Le cabinet', vueCabinet], piece: ['Pièce', vuePiece], deposer: ['Déposer une pièce', vueDeposer], pieces: ['Mes pièces', vuePieces],
  offres: ['Offres', vueOffres], ventes: ['Ventes et achats', vueVentes], vente: ['Suivi', vueVente], coffre: ['Mon coffre', vueCoffre], invitations: ['Invitations', vueInvitations], messages: ['Conciergerie', vueMessages], profil: ['Mon profil', vueProfil],
};
const MENU = ['accueil', 'cabinet', 'pieces', 'offres', 'ventes', 'coffre', 'invitations', 'messages'];
const PARENT = { piece: 'cabinet', vente: 'ventes' };
const racine = $('#app');
const puces = () => ({ offres: offresATraiter().length, ventes: actions().filter((a) => a.vente).length });
const puce = (n) => (n ? `<span class="puce" aria-label="${n} en attente">${n}</span>` : '');

function porte(erreur = '') {
  document.body.classList.remove('avec-barre');
  const exemple = etat().moi.numero === '0147';
  racine.innerHTML = `<div class="porte"><form novalidate><div class="p-sceau">${sceau({ grave: true, titre: 'Dévolu' })}</div><h1>Votre code, s’il vous plaît.</h1>
<div class="champ"><label for="code" class="vh">Code d’entrée</label><input id="code" type="text" placeholder="DV-0000" maxlength="9" autocapitalize="characters" autocomplete="off"><p class="erreur" role="alert">${erreur}</p></div>
<button class="bouton">Entrer</button><button type="button" class="bouton fin" data-visite>${exemple ? 'Visiter avec un compte d’exemple' : `Reprendre comme membre ${esc(etat().moi.numero)}`}</button>
<p class="aide">${exemple ? 'Le compte d’exemple montre l’espace d’un membre fictif. ' : ''}Pas encore de code ? <a href="../candidature/index.html">Présentez votre candidature</a>.</p></form></div>`;
  $('form', racine).onsubmit = (e) => {
    e.preventDefault();
    const r = lisCode($('#code').value);
    if (r?.genre === 'entree') { devenir(r); location.hash = '#accueil'; return ouvre(); }
    if (r) { location.href = '../candidature/index.html#invitation'; return; }
    $('.erreur', racine).textContent = $('#code').value.trim() ? 'Ce code n’ouvre pas la porte. Il a peut-être déjà servi.' : 'Entrez le code reçu du bureau.';
    $('#code').focus();
  };
  $('[data-visite]').onclick = () => { etat().entre = true; garde(); ouvre(); };
}

function ossature() {
  const m = etat().moi;
  document.body.classList.add('avec-barre');
  racine.innerHTML = `<div class="app">
<header class="haut"><a class="marque" href="#accueil" aria-label="Dévolu, accueil"><span>${sceau({ grave: false })}</span><span>${mot({})}</span></a><a class="qui" href="#profil" aria-label="Mon profil">${cachet(m.numero)}</a></header>
<aside class="cote"><a class="marque" href="#accueil" aria-label="Dévolu, accueil"><span>${sceau({ grave: false })}</span><span>${mot({})}</span></a><nav aria-label="Espace membre" id="menu"></nav><a class="bouton" href="#deposer">Déposer une pièce</a>
<div class="moi"><a href="#profil"><div>${cachet(m.numero)}</div><span>Membre ${esc(m.numero)}<br><span class="doux">${esc(m.ville)}</span></span></a>${choix()}</div></aside>
<main id="vue" tabindex="-1"></main>
<nav class="bas" aria-label="Espace membre" id="bas"></nav></div>`;
}

/** Met à jour les menus : page courante et nombre d'actions en attente. */
export function menus() {
  const [r] = route(), ici = PARENT[r] || r, n = puces();
  $('#menu').innerHTML = MENU.map((k) => `<a href="#${k}" ${k === ici ? 'aria-current="page"' : ''}>${icone(k)}<span>${VUES[k][0]}</span>${puce(n[k])}</a>`).join('');
  const autres = ['pieces', 'offres', 'coffre', 'invitations', 'messages', 'profil'];
  const b = (k, nom) => `<a href="#${k}" ${k === ici ? 'aria-current="page"' : ''}>${icone(k)}<span>${nom}</span>${puce(n[k])}</a>`;
  $('#bas').innerHTML = `${b('accueil', 'Accueil')}${b('cabinet', 'Cabinet')}<a href="#deposer" class="centre" ${ici === 'deposer' ? 'aria-current="page"' : ''}><span class="rond">${icone('deposer')}</span><span>Déposer</span></a>${b('ventes', 'Suivi')}<button type="button" data-plus ${autres.includes(ici) ? 'aria-current="page"' : ''}>${icone('plus')}<span>Plus</span>${puce(n.offres)}</button>`;
  $('[data-plus]').onclick = () => {
    const d = fenetre('Votre espace', `<nav class="menu-plus">${autres.map((k) => `<a href="#${k}">${icone(k)}<span>${VUES[k][0]}</span>${puce(n[k])}</a>`).join('')}</nav>${choix()}`);
    $$('a', d).forEach((a) => a.addEventListener('click', () => d.close()));
  };
}

const route = () => { const h = decodeURIComponent(location.hash.slice(1)); const [r, ...x] = h.split('-'); return VUES[r] ? [r, x.join('-')] : ['accueil', '']; };

let premiere = true;
export function affiche() {
  if (!etat().entre) return porte();
  if (!$('#vue')) ossature();
  const [r, arg] = route();
  const pose = () => {
    const v = $('#vue'), n = document.createElement('main');
    // On remplace le nœud : les écouteurs de la vue précédente partent avec lui
    n.id = 'vue'; n.tabIndex = -1; v.replaceWith(n);
    VUES[r][1](n, arg); menus();
    document.title = `${VUES[r][0]} · Dévolu`;
    scrollTo(0, 0);
    if (!premiere) n.focus({ preventScroll: true });
    premiere = false;
  };
  if (!premiere && document.startViewTransition && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const t = document.startViewTransition(pose);
    [t.ready, t.finished].forEach((p) => p.catch(() => {}));
  } else pose();
}
/** Redessine la vue courante après une action, sans changer de place ni d'animation. */
export function rafraichit(annonce) {
  const y = scrollY, [r, arg] = route(), v = $('#vue'), n = document.createElement('main');
  n.id = 'vue'; n.tabIndex = -1; v.replaceWith(n); VUES[r][1](n, arg); menus(); scrollTo(0, y); n.focus({ preventScroll: true });
  if (annonce) dit(annonce);
}
export function ouvre() { racine.innerHTML = ''; premiere = true; affiche(); }
export function sors() { etat().entre = false; garde(); racine.innerHTML = ''; porte(); }

addEventListener('hashchange', () => { $$('dialog[open]').forEach((d) => d.close()); if (location.hash !== '#vue') affiche(); });
affiche();
if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window) navigator.serviceWorker.register('sw.js').catch(() => {});

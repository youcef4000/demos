// Espace membre : connexion, en-tête et passage d'une page à l'autre.
import { MOT } from '../js/logo.js';
import { etat, garde, lisCode, devenir } from '../js/magasin.js';
import { $, $$, esc, dit, icone, src } from '../js/commun.js';
import { vueAccueil, vueSuivi, actions, offresATraiter } from './suivi.js';
import { vueCatalogue, vuePiece, vueFavoris, vueAchats } from './acheter.js';
import { vueVendre, vueVentes } from './vendre.js';
import { vueMessages, vueCompte } from './compte.js';

const VUES = { accueil: ['Accueil', vueAccueil], catalogue: ['Catalogue', vueCatalogue], piece: ['Pièce', vuePiece], favoris: ['Favoris', vueFavoris], achats: ['Mes achats', vueAchats], vendre: ['Vendre', vueVendre], ventes: ['Mes ventes', vueVentes], suivi: ['Suivi', vueSuivi], messages: ['Messages', vueMessages], compte: ['Mon compte', vueCompte] };
const racine = $('#app');
const DEMO = '<div class="demo"><span>Site de démonstration<span class="g"> : pièces, membres et prix d’exemple.</span></span><span data-palettes></span></div>';

function porte() {
  document.body.classList.remove('avec-bas');
  const exemple = etat().moi.numero === '0147';
  racine.innerHTML = `${DEMO}<main class="porte"><div class="vue t1"><img src="${src('sac-regente')}" alt=""></div><form novalidate><a class="marque" href="../index.html" aria-label="Dévolu, retour au site">${MOT}</a><h1>Se connecter</h1>
<div class="champ"><label for="code">Code d’accès</label><input id="code" type="text" placeholder="DV-0000" maxlength="9" autocapitalize="characters" autocomplete="off"><p class="erreur" role="alert"></p></div>
<button class="b">Entrer</button><button type="button" class="b vide" data-visite>${exemple ? 'Visiter avec un compte d’exemple' : `Reprendre avec le compte de ${esc(etat().moi.prenom)}`}</button>
<p class="aide">Pas encore membre ? <a class="l" href="../candidature/index.html">Demander un accès</a></p></form></main>`;
  window.palettes();
  $('form', racine).onsubmit = (e) => {
    e.preventDefault();
    const r = lisCode($('#code').value);
    if (r?.genre === 'entree') { devenir(r); location.hash = '#accueil'; return ouvre(); }
    if (r) { location.href = '../candidature/index.html#invitation'; return; }
    $('.erreur', racine).textContent = $('#code').value.trim() ? 'Ce code n’est pas reconnu. Il a peut-être déjà servi.' : 'Entrez le code reçu par courrier électronique.';
    $('#code').focus();
  };
  $('[data-visite]').onclick = () => { etat().entre = true; garde(); ouvre(); };
}

function ossature() {
  document.body.classList.add('avec-bas');
  racine.innerHTML = `${DEMO}<header class="haut"><div class="cadre"><nav aria-label="Rubriques" id="menu"></nav><a class="marque" href="#accueil" aria-label="Dévolu, accueil">${MOT}</a><div class="outils" id="outils"></div></div></header>
<main id="vue" tabindex="-1" class="app cadre"></main><nav class="onglets-bas" aria-label="Espace membre" id="bas"></nav>`;
  window.palettes();
}

const puce = (n) => (n ? `<span class="puce" aria-label="${n} à traiter">${n}</span>` : '');
export function menus() {
  const [r, arg] = route(), a = actions(), achats = a.filter((x) => x.vente?.role === 'acheteur').length, ventes = a.length - achats, lus = etat().messages.at(-1)?.de === 'conseil' && !etat().lu ? 1 : 0;
  const ici = r === 'suivi' ? (etat().ventes.find((v) => v.id === arg)?.role === 'vendeur' ? 'ventes' : 'achats') : r === 'piece' ? 'catalogue' : r;
  const l = (k, dans, cl = '') => `<a href="#${k}" class="${cl}" ${k === ici ? 'aria-current="page"' : ''}>${dans}</a>`;
  $('#menu').innerHTML = l('catalogue', 'Catalogue') + l('vendre', 'Vendre') + l('ventes', `Mes ventes${puce(ventes)}`) + l('achats', `Mes achats${puce(achats)}`);
  $('#outils').innerHTML = l('favoris', `${icone('coeur')}<span class="vh">Favoris</span>`) + l('messages', `${icone('message')}<span class="vh">Messages</span>${puce(lus)}`, 'g2') + l('compte', `${icone('compte')}<span class="vh">Mon compte</span>`, 'g2');
  $('#bas').innerHTML = l('accueil', `${icone('grille')}<span>Accueil</span>${puce(a.length)}`) + l('catalogue', `${icone('cherche')}<span>Catalogue</span>`) + l('vendre', `${icone('plus')}<span>Vendre</span>`) + l('messages', `${icone('message')}<span>Messages</span>${puce(lus)}`) + l('compte', `${icone('compte')}<span>Compte</span>`);
}

export const route = () => { const h = decodeURIComponent(location.hash.slice(1)), [r, ...x] = h.split('-'); return VUES[r] ? [r, x.join('-')] : ['accueil', '']; };
function pose() {
  const [r, arg] = route(), v = $('#vue'), n = v.cloneNode(false); // nouveau nœud : les écouteurs de la page précédente partent avec l'ancien
  v.replaceWith(n); VUES[r][1](n, arg); menus();
  document.title = r === 'piece' && $('h1', n) ? `${$('h1', n).textContent}, Dévolu` : `${VUES[r][0]}, Dévolu`;
  return n;
}
let premiere = true;
function affiche() {
  if (!etat().entre) return porte();
  if (!$('#vue')) ossature();
  const n = pose(); scrollTo({ top: 0, behavior: 'instant' }); if (!premiere) n.focus({ preventScroll: true }); premiere = false;
}
/** Redessine la page courante après une action, sans bouger. */
export function rafraichit(annonce) { const y = scrollY, n = pose(); scrollTo({ top: y, behavior: 'instant' }); n.focus({ preventScroll: true }); if (annonce) dit(annonce); }
export const va = (h, annonce) => { if (location.hash === h) affiche(); else location.hash = h; if (annonce) dit(annonce); };
export function ouvre() { racine.innerHTML = ''; premiere = true; affiche(); }
export function sors() { etat().entre = false; garde(); racine.innerHTML = ''; porte(); }

// Le cœur fonctionne partout de la même façon
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-fav]'); if (!b) return; const f = etat().favoris, i = f.indexOf(b.dataset.fav);
  if (i < 0) f.unshift(b.dataset.fav); else f.splice(i, 1); garde();
  if (route()[0] === 'favoris') return rafraichit(); $$(`[data-fav="${b.dataset.fav}"]`).forEach((x) => { x.setAttribute('aria-pressed', i < 0); x.setAttribute('aria-label', i < 0 ? 'Retirer des favoris' : 'Ajouter aux favoris'); }); dit(i < 0 ? 'Ajoutée à vos favoris.' : 'Retirée de vos favoris.');
});
addEventListener('hashchange', () => { $$('dialog[open]').forEach((d) => d.close()); affiche(); });
affiche();
if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window) navigator.serviceWorker.register('sw.js').catch(() => {});

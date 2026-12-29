// Espace membre : connexion, en-tête et passage d'une page à l'autre.
import { MOT } from '../js/logo.js';
import { etat, garde, lisCode, devenir } from '../js/magasin.js';
import { $, $$, affichage, esc, dit, icone, src } from '../js/commun.js';
import { enHaut, glissiere, passe, pastille } from '../js/fluide.js';
import { vueAccueil, vueSuivi, actions, offresATraiter } from './suivi.js';
import { vueCatalogue, vuePiece, vueFavoris, vueAchats } from './acheter.js';
import { vueVendre, vueVentes } from './vendre.js';
import { vueMessages, vueCompte } from './compte.js';

const VUES = { accueil: ['Accueil', vueAccueil], catalogue: ['Catalogue', vueCatalogue], piece: ['Pièce', vuePiece], favoris: ['Favoris', vueFavoris], achats: ['Mes achats', vueAchats], vendre: ['Vendre', vueVendre], ventes: ['Mes ventes', vueVentes], suivi: ['Suivi', vueSuivi], messages: ['Messages', vueMessages], compte: ['Mon compte', vueCompte] };
const racine = $('#app');
const DEMO = '<p class="demo">Site de démonstration : pièces, membres et prix d’exemple.</p>';

function porte() {
  document.body.classList.remove('avec-bas'); affichage(false);
  const exemple = etat().moi.numero === '0147';
  racine.innerHTML = `${DEMO}<main class="porte"><img src="${src('sac-regente')}" alt="" width="960" height="1200"><form novalidate class="verre"><a class="marque" href="../index.html" aria-label="Dévolu, retour au site">${MOT}</a><h1>Se connecter</h1>
<div class="champ"><label for="code">Code d’accès</label><input id="code" type="text" placeholder="DV-0000" maxlength="9" autocapitalize="characters" autocomplete="off"><p class="erreur" role="alert"></p></div>
<button class="b">Entrer</button><button type="button" class="b vide" data-visite>${exemple ? 'Visiter avec un compte d’exemple' : `Reprendre avec le compte de ${esc(etat().moi.prenom)}`}</button>
<p class="aide">On devient membre sur invitation. <a class="l" href="../invitation/index.html">J’ai une invitation</a></p></form></main>`;
  $('form', racine).onsubmit = (e) => {
    e.preventDefault();
    const r = lisCode($('#code').value);
    if (r?.candidature) { devenir(r); location.hash = '#accueil'; return ouvre(); } // demande déjà validée : ses règles sont acceptées
    if (r) { location.href = `../invitation/index.html#${r.code}`; return; }
    $('.erreur', racine).textContent = $('#code').value.trim() ? 'Ce code n’est pas reconnu. Il a peut-être déjà servi.' : 'Entrez le code reçu.';
    $('#code').focus();
  };
  $('[data-visite]').onclick = () => { etat().entre = true; garde(); ouvre(); };
}

function ossature() {
  document.body.classList.add('avec-bas');
  racine.innerHTML = `<header class="tete"><a class="marque" href="#accueil" aria-label="Dévolu, accueil">${MOT}</a><div class="outils" id="outils"></div></header>
<div class="coque"><aside class="rail verre"><a class="marque" href="#accueil" aria-label="Dévolu, accueil">${MOT}</a><nav aria-label="Espace membre" id="menu"></nav><div class="pied-rail"><button type="button" class="bascule" data-affichage></button><div id="moi" style="display:contents"></div>${DEMO}</div></aside>
<main id="vue" tabindex="-1" class="app"></main></div><nav class="onglets-bas" aria-label="Espace membre" id="bas"></nav>`;
  affichage();
}

const puce = (n) => (n ? `<span class="puce" aria-label="${n} à traiter">${n}</span>` : '');
export function menus() {
  const [r, arg] = route(), a = actions(), achats = a.filter((x) => x.vente?.role === 'acheteur').length, ventes = a.length - achats, lus = etat().messages.at(-1)?.de === 'conseil' && !etat().lu ? 1 : 0;
  const ici = r === 'suivi' ? (etat().ventes.find((v) => v.id === arg)?.role === 'vendeur' ? 'ventes' : 'achats') : r === 'piece' ? 'catalogue' : r;
  const l = (k, dans, cl = '') => `<a href="#${k}" class="${cl}" ${k === ici ? 'aria-current="page"' : ''}>${dans}</a>`;
  const n = (k, i, nom, nb = 0) => l(k, `${icone(i)}<span>${nom}</span>${puce(nb)}`), m = etat().moi;
  $('#menu').innerHTML = n('accueil', 'grille', 'Accueil') + n('catalogue', 'cherche', 'Catalogue') + n('vendre', 'plus', 'Vendre') + n('ventes', 'etiquette', 'Mes ventes', ventes) + n('achats', 'sac', 'Mes achats', achats) + n('favoris', 'coeur', 'Favoris') + n('messages', 'message', 'Messages', lus);
  $('#moi').innerHTML = l('compte', `<i aria-hidden="true">${esc((m.prenom || 'M')[0])}</i><span>${esc(m.prenom || 'Mon compte')}<small>Mon compte</small></span>`, 'moi');
  $('#outils').innerHTML = l('achats', `${icone('sac')}<span class="vh">Mes achats</span>`) + l('favoris', `${icone('coeur')}<span class="vh">Favoris</span>`) + '<button type="button" data-affichage></button>'; affichage();
  $('#bas').innerHTML = n('accueil', 'grille', 'Accueil', a.length) + n('catalogue', 'cherche', 'Catalogue') + n('vendre', 'plus', 'Vendre') + n('messages', 'message', 'Messages', lus) + n('compte', 'compte', 'Compte');
  pastille($('#menu'), 'menu'); pastille($('#bas'), 'bas');
}

export const route = () => { const h = decodeURIComponent(location.hash.slice(1)), [r, ...x] = h.split('-'); return VUES[r] ? [r, x.join('-')] : ['accueil', '']; };
function pose() {
  const [r, arg] = route(), v = $('#vue'), n = v.cloneNode(false); // nouveau nœud : les écouteurs de la page précédente partent avec l'ancien
  v.replaceWith(n); VUES[r][1](n, arg); menus();
  document.title = r === 'piece' && $('h1', n) ? `${$('h1', n).textContent}, Dévolu` : `${VUES[r][0]}, Dévolu`;
  return n;
}
let premiere = true; const pile = [];
function affiche() {
  if (!etat().entre) return porte();
  if (!$('#vue')) ossature();
  const ici = location.hash || '#accueil', d = pile.at(-1), retour = pile.at(-2)?.h === ici ? pile.at(-2) : null; if (d) d.y = d.vu ?? scrollY; // en revenant en arrière, on retrouve sa place
  if (retour) pile.pop(); else if (d?.h !== ici) pile.push({ h: ici });
  const change = () => { const n = pose(); $$('.rangee', n).forEach(glissiere); enHaut(retour?.y || 0); if (!premiere) n.focus({ preventScroll: true }); premiere = false; };
  if (premiere) return change();
  // La pièce touchée grandit jusqu'à sa fiche ; au retour, elle reprend sa place dans le catalogue.
  const id = (h) => (h?.startsWith('#piece-') ? h.slice(7) : ''), vers = id(ici), depuis = id(d?.h), image = (i) => i && [...$$(`[data-piece="${CSS.escape(i)}"] img`)].find((x) => { const b = x.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight; });
  passe(change, { avant: () => image(vers) || null, apres: () => (depuis && !vers ? image(depuis) : null) });
}
addEventListener('scroll', () => { const d = pile.at(-1); if (d && d.h === (location.hash || '#accueil')) d.vu = scrollY; }, { passive: true });
/** Redessine la page courante après une action, sans bouger. */
export function rafraichit(annonce) { const y = scrollY, r = $$('.rangee').map((x) => x.scrollLeft), n = pose(); $$('.rangee', n).forEach((x, i) => { x.scrollLeft = r[i] || 0; glissiere(x); }); enHaut(y); n.focus({ preventScroll: true }); if (annonce) dit(annonce); }
export const va = (h, annonce) => { if (location.hash === h) affiche(); else location.hash = h; if (annonce) dit(annonce); };
export function ouvre() { racine.innerHTML = ''; premiere = true; pile.length = 0; affiche(); }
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

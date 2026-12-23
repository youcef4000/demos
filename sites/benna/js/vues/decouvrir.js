// Le catalogue de chaque univers et le passeport.

import { t, tl, lang } from '../i18n.js';
import { etat, sauver, appliquerRegion } from '../etat.js';
import { PAYS, REGIONS_DZ } from '../data/index.js';
import { carte, ico, esc, entete, vide, feuille, fermerFeuille } from '../ui.js';
import { tempsTotal, coutParPart, chercher } from '../core.js';
import { CRITERES } from '../criteres.js';
import { dessin } from '../dessins.js';
import { marque } from '../logo.js';
import { passeport as tampons, PAYS_CATALOGUE, REGIONS_CATALOGUE } from '../progres.js';
import { monde, autre, recettesDe, horizon, menuDe, nomCategorie } from '../monde.js';
import { tampon } from './accueil.js';

const FILTRES = {
  sale: ['rapide', 'budget', 'facile', 'saison', 'sansfour', 'vegetarien', 'ramadan', 'fetes', 'terroir', 'mer', 'sansgluten', 'enfants', 'jamais'],
  sucre: ['chocolat', 'fruits', 'amandes', 'facile', 'rapide', 'sansfour', 'budget', 'fetes', 'ramadan', 'terroir', 'sansgluten', 'enfants', 'jamais'],
};

/* ---------- Passeport ---------- */

const DESSIN_REGION = { alger: 'orange', oran: 'pain', constantine: 'miel', kabylie: 'olive', zibans: 'datte', sahara: 'theiere', cote: 'poisson' };

export function passeport() {
  const vus = tampons();
  return `<div class="page">
    ${entete(t('passeport.titre'))}
    <p class="intro">${esc(t('passeport.texte'))}</p>
    <section class="bloc"><div class="bloc-tete"><h2>${esc(t('passeport.regions'))}</h2><b>${vus.regions.size}/${REGIONS_CATALOGUE.length}</b></div>
      <div class="tampons">${REGIONS_CATALOGUE.map((x) => tampon(`#/explorer/region-${x}`, dessin(DESSIN_REGION[x]), tl(REGIONS_DZ[x]), vus.regions.has(x))).join('')}</div></section>
    <section class="bloc"><div class="bloc-tete"><h2>${esc(t('passeport.pays'))}</h2><b>${vus.pays.size}/${PAYS_CATALOGUE.length}</b></div>
      <div class="tampons">${PAYS_CATALOGUE.map((c) => tampon(`#/explorer/pays-${c}`, PAYS[c].f, PAYS[c][lang()], vus.pays.has(c))).join('')}</div></section>
  </div>`;
}

/* ---------- Catalogue ---------- */

const VIDE = () => ({ q: '', cat: '', horizon: '', pays: '', region: '', tri: '', puces: new Set(etat.foyer.evite.length ? ['matable'] : []) });
const filtres = VIDE();
let collectionCourante = null;

const TRIS = {
  temps: (a, b) => tempsTotal(a) - tempsTotal(b),
  prix: (a, b) => coutParPart(a, etat.devise, etat.prix) - coutParPart(b, etat.devise, etat.prix),
  facile: (a, b) => a.diff - b.diff || tempsTotal(a) - tempsTotal(b),
  az: (a, b) => tl(a.t).localeCompare(tl(b.t), lang()),
};

function trouvees(m = monde()) {
  let liste = chercher(recettesDe(m), filtres.q, lang());
  if (filtres.cat && m === monde()) liste = liste.filter((r) => r.cat === filtres.cat);
  if (filtres.horizon) liste = liste.filter((r) => horizon(r) === filtres.horizon);
  if (filtres.pays) liste = liste.filter((r) => r.c === filtres.pays);
  if (filtres.region) liste = liste.filter((r) => r.reg === filtres.region);
  for (const p of filtres.puces) liste = liste.filter(CRITERES[p]);
  return filtres.tri ? [...liste].sort(TRIS[filtres.tri]) : liste;
}

function resultats() {
  const liste = trouvees();
  const ailleurs = filtres.q || filtres.pays || filtres.region ? trouvees(autre(monde())) : [];
  const suite = ailleurs.length ? `<section class="section ailleurs ${autre(monde())}"><div class="section-tete"><h2>${marque()}${esc(t(`ailleurs.${autre(monde())}`))}</h2></div><div class="defile">${ailleurs.slice(0, 12).map((r) => carte(r)).join('')}</div></section>` : '';
  if (!liste.length) return suite || vide('oeuf', t('aucunResultat'), t('aucunResultatTexte'), `<button class="bouton contour" data-a="filtresVider">${esc(t('filtresVider'))}</button>`);
  return `<h2 class="hors-vue">${esc(t('nav.explorer'))}</h2><div class="grille">${liste.map((r) => carte(r)).join('')}</div>${suite}`;
}

const compte = () => esc(t('nRecettes', { n: trouvees().length }));

const categories = () => `<button class="puce ${filtres.cat ? '' : 'actif'}" data-a="filtreCat" data-c="" aria-pressed="${!filtres.cat}">${esc(t('tout'))}</button>${menuDe().map(([c]) => `<button class="puce ${filtres.cat === c ? 'actif' : ''}" data-a="filtreCat" data-c="${c}" aria-pressed="${filtres.cat === c}">${esc(nomCategorie(c))}</button>`).join('')}`;

function puces() {
  // Les filtres venus d'un lien (défi, passeport…) s'ajoutent en tête pour qu'on puisse les retirer.
  const connus = FILTRES[monde()];
  const extra = [...filtres.puces].filter((f) => !connus.includes(f) && f !== 'matable');
  const liste = [...extra, ...(etat.foyer.evite.length ? ['matable'] : []), ...connus];
  const retirer = (cle, nom) => `<button class="puce actif" data-a="filtreRetirer" data-k="${cle}" aria-pressed="true">${esc(nom)}${ico('fermer')}</button>`;
  return `${filtres.region ? retirer('region', tl(REGIONS_DZ[filtres.region])) : ''}${filtres.horizon ? retirer('horizon', t(`horizon.${filtres.horizon}`)) : ''}
   ${liste.map((f) => `<button class="puce ${filtres.puces.has(f) ? 'actif' : ''}" data-a="filtre" data-f="${f}" aria-pressed="${filtres.puces.has(f)}">${esc(t(`f.${f}`))}</button>`).join('')}`;
}

export function explorer(collection = '') {
  const cle = `${monde()}:${collection}`;
  if (cle !== collectionCourante) {
    collectionCourante = cle;
    const [type, ...reste] = collection.split('-');
    const valeur = reste.join('-');
    const { q } = filtres;
    Object.assign(filtres, VIDE());
    if (garderRecherche) filtres.q = q;
    garderRecherche = false;
    if (Object.hasOwn(CRITERES, collection)) filtres.puces.add(collection);
    else if (type === 'pays' && Object.hasOwn(PAYS, valeur)) filtres.pays = valeur;
    else if (type === 'region' && Object.hasOwn(REGIONS_DZ, valeur)) filtres.region = valeur;
    else if (type === 'horizon' && valeur) filtres.horizon = valeur;
    else if (type === 'cat' && menuDe().some(([c]) => c === valeur)) filtres.cat = valeur;
  }
  const option = (v, nom, actuel) => `<option value="${v}" ${actuel === v ? 'selected' : ''}>${esc(nom)}</option>`;
  const ici = new Set(recettesDe().map((r) => r.c));
  const chercherIci = esc(t(`chercher.${monde()}`));
  return `<div class="page large">
    ${entete(t(`explorer.${monde()}`), { retour: false })}
    <label class="recherche">${ico('chercher')}<input type="search" data-s="recherche" value="${esc(filtres.q)}" placeholder="${chercherIci}" aria-label="${chercherIci}" autocomplete="off" enterkeyhint="search"></label>
    <div class="puces rangees" id="categories">${categories()}</div>
    <div class="puces fines" id="puces">${puces()}</div>
    <div class="compte-ligne"><p class="compte" id="compte" aria-live="polite">${compte()}</p>
      <span><select data-c="filtrePays" aria-label="${esc(t('filtrePays'))}">${option('', t('tousPays'), filtres.pays)}${PAYS_CATALOGUE.filter((c) => ici.has(c) || c === filtres.pays).map((c) => option(c, `${PAYS[c].f} ${PAYS[c][lang()]}`, filtres.pays)).join('')}</select>
      <select data-c="tri" aria-label="${esc(t('tri'))}">${['', 'temps', 'prix', 'facile', 'az'].map((v) => option(v, t(`tri.${v || 'choix'}`), filtres.tri)).join('')}</select></span></div>
    <div id="resultats">${resultats()}</div>
  </div>`;
}

// Passer dans l'autre univers sans perdre ce qu'on cherchait.
let garderRecherche = false;
export function chercherDans(q) {
  filtres.q = q;
  garderRecherche = true;
  collectionCourante = null;
}
export const rechercheEnCours = () => filtres.q;

function majExplorer() {
  for (const [id, contenu] of [['categories', categories], ['puces', puces]]) {
    const p = document.getElementById(id);
    if (!p) return;
    const x = p.scrollLeft;
    p.innerHTML = contenu();
    p.scrollLeft = x;
  }
  document.getElementById('compte').innerHTML = compte();
  document.getElementById('resultats').innerHTML = resultats();
}

/* ---------- Actions ---------- */

export const actions = {
  filtreCat(el) {
    filtres.cat = el.dataset.c;
    majExplorer();
  },
  filtre(el) {
    const f = el.dataset.f;
    if (filtres.puces.has(f)) filtres.puces.delete(f);
    else filtres.puces.add(f);
    majExplorer();
  },
  filtreRetirer(el) {
    filtres[el.dataset.k] = '';
    majExplorer();
  },
  chercherAutre(el, e, app) {
    chercherDans(el.dataset.q);
    app.entrer(autre(monde()), null, '#/explorer');
  },
  filtresVider(el, e, app) {
    Object.assign(filtres, VIDE());
    app.rafraichir();
  },
  langues() {
    feuille(`<h2>${esc(t('langue'))}</h2><div class="choix-langues">${[['fr', 'Français'], ['ar', 'العربية'], ['en', 'English']].map(([l, nom]) => `<button data-a="langue" data-l="${l}" lang="${l}" class="${lang() === l ? 'actif' : ''}" aria-pressed="${lang() === l}">${nom}${lang() === l ? ico('ok') : ''}</button>`).join('')}</div>`);
  },
  langue(el, e, app) {
    fermerFeuille();
    etat.lang = el.dataset.l;
    sauver();
    app.langue();
  },
};

export const changements = {
  region(el, e, app) {
    appliquerRegion(el.value);
    sauver();
    app.rafraichir();
  },
  filtrePays(el) {
    filtres.pays = el.value;
    majExplorer();
  },
  tri(el) {
    filtres.tri = el.value;
    majExplorer();
  },
};

export const saisies = {
  recherche(el) {
    filtres.q = el.value;
    document.getElementById('compte').innerHTML = compte();
    document.getElementById('resultats').innerHTML = resultats();
  },
};

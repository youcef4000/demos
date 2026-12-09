// Accueil et exploration du catalogue.

import { t, tl, lang } from '../i18n.js';
import { etat, sauver, dejaCuisine, appliquerRegion } from '../etat.js';
import { RECETTES, PAR_ID, ASTUCES, PARCOURS, PAYS } from '../data/index.js';
import { carte, ico, esc, entete, vide, duree } from '../ui.js';
import { tempsTotal, coutParPart, niveauBudget, chercher } from '../core.js';
import { ACCUEIL, PARTENARIAT, photoRecette } from '../data/editorial.js';
import { CONFIG } from '../config.js';

const budget = (r) => niveauBudget(coutParPart(r, etat.devise, etat.prix), etat.devise);

// Les mêmes critères servent aux collections de l'accueil et aux filtres de l'exploration.
const CRITERES = {
  ramadan: (r) => r.tags.includes('ramadan'),
  rapide: (r) => tempsTotal(r) <= 30 && r.cat !== 'base',
  budget: (r) => budget(r) === 1 && r.cat !== 'base',
  fetes: (r) => r.tags.includes('aid') || r.tags.includes('fete'),
  monde: (r) => r.c !== 'dz',
  dz: (r) => r.c === 'dz',
  sansfour: (r) => r.tags.includes('sans-four'),
  vegetarien: (r) => r.tags.includes('vegetarien'),
  sansgluten: (r) => r.tags.includes('sans-gluten'),
  facile: (r) => r.diff === 1,
};
const FILTRES = ['rapide', 'budget', 'facile', 'sansfour', 'vegetarien', 'ramadan', 'fetes', 'dz', 'monde', 'sansgluten'];

function joursAvantRamadan() {
  const debut = new Date(`${CONFIG.ramadan.debut}T00:00:00`);
  return Math.ceil((debut - new Date()) / 86400000);
}

function bandeauRamadan() {
  const j = joursAvantRamadan();
  if (j < -CONFIG.ramadan.jours || j > 120) return '';
  const titre = j > 0 ? t('ramadanDans', { n: j }) : t('ramadanJour', { n: Math.min(CONFIG.ramadan.jours, 1 - j) });
  return `<a class="bandeau ramadan" href="#/plan/ramadan">
    <span class="croissant" aria-hidden="true"></span>
    <span><strong>${esc(titre)}</strong><small>${esc(t('ramadanTexte'))}</small></span>
    ${ico('suivant', 'dir')}
  </a>`;
}

function parcoursEnCours() {
  const fait = (e) => (e[0] === 'r' ? dejaCuisine(e[1]) : etat.gestesVus.includes(e[1]));
  const p = PARCOURS.find((x) => x.etapes.some(fait) && !x.etapes.every(fait)) || PARCOURS[0];
  const n = p.etapes.filter(fait).length;
  return `<a class="bandeau parcours" href="#/parcours/${p.id}">
    <span class="jauge-ronde" style="--p:${Math.round((n / p.etapes.length) * 100)}">${n}/${p.etapes.length}</span>
    <span><strong>${esc(tl(p.t))}</strong><small>${esc(tl(p.d))}</small></span>
    <span class="pastille">${esc(n ? t('continuer') : t('commencer'))}</span>
  </a>`;
}

const VEDETTE = RECETTES.find((r) => r.id === (ACCUEIL.vedette || 'couscous-sept-legumes')) || RECETTES[0];
const SELECTION = (ACCUEIL.selection || ['chorba-frik', 'makrout', 'butter-chicken', 'tiramisu'])
  .map((id) => PAR_ID[id]).filter((r) => r && !r.archive);
const texteAccueil = (cle) => esc(tl(ACCUEIL[cle]) || t(`edition.${cle}`));
const accueilFiltres = { q: '', theme: '' };
const THEMES = [
  ['', 'tout', ''],
  ['dz', 'edition.dz', 'marmite'],
  ['monde', 'edition.monde', 'langue'],
  ['sucre', 'edition.patisserie', 'toque'],
  ['rapide', 'edition.express', 'eclair'],
];
const LIBRE = [
  ['mesure', 'doses', '#/r/' + VEDETTE.id],
  ['lecture', 'guide', '#/cuisine/' + VEDETTE.id],
  ['frigo', 'frigo', '#/frigo'],
];

const filtresAccueil = () => THEMES.map(([id, cle, icone]) =>
  `<button class="puce ${accueilFiltres.theme === id ? 'actif' : ''}" data-a="accueilTheme" data-theme="${id}" aria-pressed="${accueilFiltres.theme === id}">${icone ? ico(icone) : ''}${esc(t(cle))}</button>`,
).join('');

function selectionAccueil() {
  const { q, theme } = accueilFiltres;
  let liste = q || theme ? chercher(RECETTES, q, lang()) : (SELECTION.length ? SELECTION : RECETTES.slice(0, 4));
  if (theme) liste = liste.filter(theme === 'sucre' ? (r) => r.kind === 'sucre' : CRITERES[theme]);
  if (!liste.length) return vide('chercher', t('aucunResultat'), t('aucunResultatTexte'));
  return `${q || theme ? `<p class="compte">${esc(t('nRecettes', { n: liste.length }))}</p>` : ''}
    <div class="grille grille-edition">${liste.map((r) => carte(r, '', { edition: true })).join('')}</div>`;
}

export function accueil() {
  const r = VEDETTE;
  const astuce = ASTUCES[Math.floor(Date.now() / 86400000) % ASTUCES.length];
  return `<div class="page accueil edition">
    <section class="ouverture">
      <div class="ouverture-texte">
        <p class="rubrique">${ico('idee')}${texteAccueil('surtitre')}</p>
        <h1>${texteAccueil('titre1')}<br><em>${texteAccueil('titre2')}</em></h1>
        <p class="ouverture-intro">${texteAccueil('intro')}</p>
        <div class="ouverture-actions">
          <a class="bouton" href="#/explorer">${esc(t('edition.explorer'))}${ico('fleche', 'dir')}</a>
          <a class="bouton-secondaire" href="#/cuisine/${r.id}"><span>${ico('lecture')}</span>${esc(t('edition.voirMode'))}</a>
        </div>
      </div>
      <a class="ouverture-photo" href="#/r/${r.id}">
        <img src="${esc(photoRecette(r))}" width="1440" height="960" fetchpriority="high" alt="">
        <span class="ouverture-legende">
          <span><small><i></i>${esc(t('edition.vedette'))} · ${esc(PAYS[r.c]?.[lang()])}</small>
          <strong>${esc(tl(r.t))}</strong><span class="ouverture-temps">${ico('horloge')} ${duree(tempsTotal(r))}</span></span>
          <span class="ouverture-fleche">${ico('fleche', 'dir')}</span>
        </span>
      </a>
    </section>
    <nav class="edition-outils" aria-label="${esc(t('outils'))}">
      ${LIBRE.map(([icone, cle, href]) => `<a href="${href}" class="outil-${cle}"><span class="outil-icone">${ico(icone)}</span><span><strong>${esc(t('edition.' + cle))}</strong><small>${esc(t('edition.' + cle + 'Detail'))}</small></span>${ico('suivant', 'dir outil-fleche')}</a>`).join('')}
    </nav>
    <section class="edition-recettes">
      <div class="edition-titre"><h2>${esc(t('edition.recettes'))}</h2><a href="#/explorer">${esc(t('edition.afficherTout', { n: RECETTES.length }))}${ico('fleche', 'dir')}</a></div>
      <div class="edition-filtres">
        <div class="puces" id="accueil-filtres">${filtresAccueil()}</div>
        <label class="recherche">${ico('chercher')}<input type="search" data-s="accueilRecherche" value="${esc(accueilFiltres.q)}" placeholder="${esc(t('edition.chercher'))}" aria-label="${esc(t('edition.chercher'))}" autocomplete="off"></label>
      </div>
      <div id="accueil-resultats" aria-live="polite">${selectionAccueil()}</div>
    </section>
    <section class="edition-conversion">
      <span class="outil-icone">${ico('lien')}</span>
      <div><h2>${esc(t('edition.source'))}</h2><p>${esc(t('edition.sourceTexte'))}</p></div>
      <a class="bouton contour" href="#/mes-recettes/nouvelle">${esc(t('edition.importer'))}${ico('fleche', 'dir')}</a>
    </section>
    <div class="edition-decouvertes">
      <div>${bandeauRamadan()}${parcoursEnCours()}</div>
      <aside class="astuce"><h2>${ico('idee')}${esc(t('astuceJour'))}</h2><p>${esc(tl(astuce))}</p></aside>
    </div>
    ${PARTENARIAT.campagne && PARTENARIAT.campagne.active !== false ? `<aside class="edition-partenaires">
      <div><p class="rubrique">${esc(t('edition.sponsor'))}</p><h2>${esc(tl(PARTENARIAT.campagne.titre))}</h2><p>${esc(tl(PARTENARIAT.campagne.texte))}</p></div>
      <a class="bouton contour" href="${esc(PARTENARIAT.campagne.url)}" rel="sponsored noopener noreferrer" target="_blank">${esc(t('edition.sponsorLien'))}</a>
    </aside>` : ''}
    <aside class="edition-partenaires">
      <div><h2>${esc(t('edition.partenaire'))}</h2><p>${esc(t('edition.partenaireTexte'))}</p></div>
      <a class="bouton contour" href="#/partenaires">${esc(t('partenaireBouton'))}</a>
    </aside>
    <footer class="edition-pied">
      <div><strong>${esc(t('edition.logo'))}</strong><p>${esc(t('edition.bas'))}</p></div>
      <nav aria-label="${esc(t('outils'))}"><a href="#/apprendre/sos">${esc(t('outilSos'))}</a><a href="#/plan/semaine">${esc(t('outilPlan'))}</a><a href="#/apropos">${esc(t('aPropos'))}</a></nav>
    </footer>
  </div>`;
}

/* ---------- Explorer ---------- */

const filtres = { q: '', kind: '', puces: new Set() };
let collectionCourante = '';

function resultats() {
  let liste = chercher(RECETTES, filtres.q, lang());
  if (filtres.kind) liste = liste.filter((r) => r.kind === filtres.kind);
  for (const p of filtres.puces) liste = liste.filter(CRITERES[p]);
  if (!liste.length) return vide('chercher', t('aucunResultat'), t('aucunResultatTexte'));
  return `<p class="compte">${esc(t('nRecettes', { n: liste.length }))}</p><div class="grille">${liste.map((r) => carte(r)).join('')}</div>`;
}

const puces = () =>
  `${['', 'sale', 'sucre'].map((k) => `<button class="puce ${filtres.kind === k ? 'actif' : ''}" data-a="filtreGenre" data-k="${k}" aria-pressed="${filtres.kind === k}">${esc(t(k || 'tout'))}</button>`).join('')}
   <span class="sep"></span>
   ${FILTRES.map((f) => `<button class="puce ${filtres.puces.has(f) ? 'actif' : ''}" data-a="filtre" data-f="${f}" aria-pressed="${filtres.puces.has(f)}">${esc(t(`f.${f}`))}</button>`).join('')}`;

export function explorer(collection) {
  if (collection !== collectionCourante) {
    collectionCourante = collection;
    filtres.puces = new Set(Object.hasOwn(CRITERES, collection) ? [collection] : []);
    filtres.kind = '';
    filtres.q = '';
  }
  return `<div class="page">
    ${entete(t('nav.explorer'), { retour: false })}
    <label class="recherche">${ico('chercher')}<input type="search" data-s="recherche" value="${esc(filtres.q)}" placeholder="${esc(t('rechercher'))}" aria-label="${esc(t('rechercher'))}" autocomplete="off" enterkeyhint="search"></label>
    <div class="puces" id="puces">${puces()}</div>
    <div id="resultats">${resultats()}</div>
  </div>`;
}

const majExplorer = () => {
  const p = document.getElementById('puces');
  const r = document.getElementById('resultats');
  if (p) p.innerHTML = puces();
  if (r) r.innerHTML = resultats();
};

export const actions = {
  accueilTheme(el) {
    accueilFiltres.theme = el.dataset.theme;
    document.querySelectorAll('#accueil-filtres button').forEach((bouton) => {
      const actif = bouton === el;
      bouton.classList.toggle('actif', actif);
      bouton.setAttribute('aria-pressed', String(actif));
    });
    document.getElementById('accueil-resultats').innerHTML = selectionAccueil();
  },
  filtreGenre(el) {
    filtres.kind = el.dataset.k;
    majExplorer();
  },
  filtre(el) {
    const f = el.dataset.f;
    if (filtres.puces.has(f)) filtres.puces.delete(f);
    else filtres.puces.add(f);
    majExplorer();
  },
  langue(el, e, app) {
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
    document.querySelector('#region-menu')?.focus();
  },
};

export const saisies = {
  accueilRecherche(el) {
    accueilFiltres.q = el.value;
    document.getElementById('accueil-resultats').innerHTML = selectionAccueil();
  },
  recherche(el) {
    filtres.q = el.value;
    const r = document.getElementById('resultats');
    if (r) r.innerHTML = resultats();
  },
};

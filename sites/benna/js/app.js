// Point d'entrée : navigation par l'adresse (#/…), affichage des vues, écoute des gestes de l'utilisateur.

import { etat, sauver, calculerDroits } from './etat.js';
import { t, lang, dir } from './i18n.js';
import { ico, esc, fermerFeuille, toast } from './ui.js';
import { CONFIG } from './config.js';
import { logo } from './logo.js';
import { monde, autre, choisirMonde, estMonde } from './monde.js';
import { SAVOIR, PARCOURS } from './data/index.js';
import * as porte from './vues/porte.js';
import * as accueil from './vues/accueil.js';
import * as decouvrir from './vues/decouvrir.js';
import * as recette from './vues/recette.js';
import * as outils from './vues/outils.js';
import * as apprendre from './vues/apprendre.js';
import * as moi from './vues/moi.js';
import * as pro from './vues/pro.js';
import * as famille from './vues/famille.js';
import * as orchestre from './vues/orchestre.js';
import * as boite from './vues/boite.js';
import * as minuteurs from './minuteurs.js';

const modules = [porte, accueil, decouvrir, recette, outils, apprendre, moi, pro, famille, orchestre, boite, minuteurs];
const actions = Object.assign({}, ...modules.map((m) => m.actions || {}));
const saisies = Object.assign({}, ...modules.map((m) => m.saisies || {}));
const changements = Object.assign({}, ...modules.map((m) => m.changements || {}));

const ROUTES = {
  '': () => porte.porte(),
  sale: () => accueil.accueil('sale'),
  sucre: () => accueil.accueil('sucre'),
  explorer: (a) => decouvrir.explorer(a),
  r: (id) => recette.recette(id),
  cuisine: (id) => recette.cuisine(id),
  favoris: () => recette.favoris(),
  carnet: () => recette.carnet(),
  cesoir: () => outils.cesoir(),
  frigo: () => outils.frigo(),
  courses: () => outils.courses(),
  plan: (type) => outils.plan(type),
  apprendre: (o) => apprendre.apprendre(o),
  parcours: (id) => apprendre.parcours(id),
  savoir: (id) => apprendre.savoir(id),
  moi: () => moi.moi(),
  offres: () => moi.offres(),
  partenaires: () => moi.partenaires(),
  apropos: () => moi.apropos(),
  prix: () => moi.carnetPrix(),
  pro: (s) => pro.pro(s),
  'mes-recettes': (s) => famille.mesRecettes(s),
  recevoir: (code) => famille.recevoir(code),
  vote: (ids) => famille.vote(ids),
  reglages: () => moi.reglages(),
  passeport: () => decouvrir.passeport(),
  orchestre: () => orchestre.orchestre(),
  outils: (nom) => boite.boite(nom),
};

// Onglet du bas allumé pour chaque vue.
const ONGLET = {
  '': 'accueil', sale: 'accueil', sucre: 'accueil', explorer: 'explorer', r: 'explorer',
  cesoir: 'cesoir', frigo: 'cesoir', courses: 'cesoir', plan: 'cesoir', orchestre: 'cesoir', vote: 'cesoir',
  apprendre: 'apprendre', parcours: 'apprendre', savoir: 'apprendre',
};
const ONGLETS = () => [['accueil', `#/${mondeAffiche}`, 'accueil'], ['explorer', '#/explorer', 'chercher'], ['cesoir', '#/cesoir', mondeAffiche === 'sucre' ? 'cupcake' : 'cloche'], ['apprendre', '#/apprendre', 'toque'], ['moi', '#/moi', 'livre']];

const vue = document.getElementById('vue');
const nav = document.getElementById('nav');
const enTete = document.getElementById('en-tete');
let installation = null; // invite d'installation retenue
let mondeAffiche = monde(); // l'univers de la page ouverte

function route() {
  let brut = location.hash.replace(/^#\/?/, '');
  try {
    brut = decodeURIComponent(brut);
  } catch {
    /* adresse mal formée : on la garde telle quelle */
  }
  const [chemin, ...options] = brut.split('?');
  const [nom = '', ...reste] = chemin.split('/');
  return { nom, arg: reste.join('/'), options: new URLSearchParams(options.join('?')) };
}

function afficher(garderDefilement = false) {
  let { nom, arg } = route();
  if (nom === 'activer') {
    history.replaceState(null, '', '#/offres');
    moi.activer(arg, app).then(() => afficher());
    return;
  }
  // L'univers suit la page : son accueil, ou la recette ouverte (sans oublier d'où l'on vient).
  if (estMonde(nom)) choisirMonde(nom);
  else if (nom === 'explorer' && estMonde(arg)) {
    choisirMonde(arg);
    arg = '';
  }
  const univers = {
    r: () => recette.trouver(arg)?.kind,
    cuisine: () => recette.trouver(arg)?.kind,
    savoir: () => SAVOIR.find((x) => x.id === arg)?.m,
    parcours: () => PARCOURS.find((x) => x.id === arg)?.m,
  }[nom]?.();
  if (estMonde(univers) && !etat.monde) choisirMonde(univers);
  mondeAffiche = estMonde(univers) ? univers : monde();
  appliquerTheme();
  if (nom !== 'cuisine') recette.quitterCuisine();
  const y = window.scrollY;
  const reconnue = Object.hasOwn(ROUTES, nom);
  const rendre = reconnue ? ROUTES[nom] : ROUTES[''];
  vue.innerHTML = rendre(arg);
  document.body.dataset.vue = !nom || !reconnue ? 'porte' : estMonde(nom) ? 'accueil' : nom;
  if (enTete.dataset.monde !== mondeAffiche) dessinerNav();
  const actif = ONGLET[nom] ?? (reconnue ? 'moi' : 'accueil');
  nav.querySelectorAll('a').forEach((a) => {
    const oui = a.dataset.o === actif;
    a.classList.toggle('actif', oui);
    if (oui) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  enTete.querySelector('#region-menu').value = etat.region;
  const n = etat.courses.length + etat.coursesLibres.filter((x) => !x.fait).length;
  const compteur = enTete.querySelector('#compteur-courses');
  compteur.textContent = n;
  compteur.hidden = !n;
  enTete.querySelectorAll('[data-route]').forEach((a) => {
    if (a.dataset.route.split(' ').includes(nom)) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  // L'onglet ou la catégorie choisie reste visible, même au bout de la rangée.
  vue.querySelectorAll('.onglets .actif, .rangees .actif').forEach((x) => x.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' }));
  if (garderDefilement) window.scrollTo({ top: y, behavior: 'instant' });
  else {
    window.scrollTo({ top: 0, behavior: 'instant' });
    vue.focus({ preventScroll: true });
  }
  if (nom === 'cuisine') recette.apresCuisine();
  else minuteurs.tic();
  const bouton = document.getElementById('bouton-installer');
  if (bouton) bouton.hidden = !installation;
  const h1 = vue.querySelector('h1');
  document.title = estMonde(nom) ? t(`monde.${nom}`) : h1 && nom ? `${h1.textContent} · ${CONFIG.nom}` : t('porte.page');
}

// Salé ou sucré : la bascule est toujours à portée, sur toutes les pages.
const bascule = () => `<div class="mondes" role="group" aria-label="${esc(t('monde.changer'))}">${['sale', 'sucre'].map((m) => `<a href="#/${m}" data-a="basculer" data-m="${m}" class="${m} ${m === mondeAffiche ? 'actif' : ''}" ${m === mondeAffiche ? 'aria-current="true"' : ''}>${esc(t(m))}</a>`).join('')}</div>`;

function dessinerNav() {
  enTete.dataset.monde = mondeAffiche;
  const lien = (href, route, label) => `<a href="#/${href}" data-route="${route}">${esc(t(label))}</a>`;
  enTete.innerHTML = `<div class="en-tete-interieur">
    <a class="marque" href="#/" aria-label="${esc(t('edition.logo'))} · ${esc(t('porte.titre'))}">${logo(lang())}</a>
    ${bascule()}
    <nav class="en-tete-nav" aria-label="Benna">
      ${lien(mondeAffiche, 'sale sucre', 'nav.accueil')}
      ${lien('explorer', 'explorer r', 'nav.explorer')}
      ${lien('cesoir', 'cesoir frigo plan orchestre vote', mondeAffiche === 'sucre' ? 'nav.envie' : 'nav.cesoir')}
      ${lien('apprendre', 'apprendre parcours savoir', 'nav.apprendre')}
    </nav>
    <div class="en-tete-actions">
      <label class="region-menu">${ico('repere')}<select id="region-menu" data-c="region" aria-label="${esc(t('edition.region'))}" title="${esc(t('edition.regionNote'))}">
        ${['dz', 'fr', 'ca'].map((code) => `<option value="${code}" ${etat.region === code ? 'selected' : ''}>${esc(t('edition.region.' + code))}</option>`).join('')}
      </select></label>
      <div class="langues" role="group" aria-label="${esc(t('langue'))}">
        ${[['fr', 'FR', 'Français'], ['ar', 'ع', 'العربية'], ['en', 'EN', 'English']].map(([l, court, nom]) => `<button data-a="langue" data-l="${l}" lang="${l}" aria-label="${nom}" class="${lang() === l ? 'actif' : ''}" aria-pressed="${lang() === l}">${court}</button>`).join('')}
      </div>
      <button class="en-tete-rond langue-mobile" data-a="langues" aria-label="${esc(t('langue'))}">${{ fr: 'FR', ar: 'ع', en: 'EN' }[lang()]}</button>
      <a class="en-tete-rond" href="#/favoris" data-route="favoris" data-bureau title="${esc(t('mesFavoris'))}" aria-label="${esc(t('mesFavoris'))}">${ico('coeur')}</a>
      <a class="en-tete-rond" href="#/courses" data-route="courses" title="${esc(t('outilCourses'))}" aria-label="${esc(t('outilCourses'))}">${ico('panier')}<b id="compteur-courses" hidden></b></a>
      <a class="en-tete-rond" href="#/moi" data-route="moi mes-recettes carnet passeport" data-bureau title="${esc(t('nav.moi'))}" aria-label="${esc(t('nav.moi'))}">${ico('livre')}</a>
      <a class="en-tete-rond" href="#/reglages" data-route="reglages" data-bureau title="${esc(t('reglages'))}" aria-label="${esc(t('reglages'))}">${ico('reglages')}</a>
      <a class="en-tete-pro" href="#/pro" data-route="pro">${ico('pro')}<span>Pro</span></a>
    </div>
  </div>`;
  nav.innerHTML = ONGLETS().map(([o, lien, icone]) => `<a href="${lien}" data-o="${o}" class="${o === 'cesoir' ? 'central' : ''}">${ico(icone)}<span>${esc(t(o === 'cesoir' && mondeAffiche === 'sucre' ? 'nav.envie' : `nav.${o}`))}</span></a>`).join('');
}

function appliquerLangue() {
  document.documentElement.lang = lang();
  document.documentElement.dir = dir();
  dessinerNav();
  afficher();
}

const appliquerTheme = () => window.BennaTheme.appliquer(etat, mondeAffiche);

// Change de page en enchaînant les deux vues, quand le navigateur sait le faire et que l'utilisateur accepte les animations.
function enchainer(adresse, el) {
  const changer = () => {
    history.pushState(null, '', adresse);
    fermerFeuille();
    afficher();
  };
  if (!document.startViewTransition || matchMedia('(prefers-reduced-motion: reduce)').matches) return changer();
  if (el) {
    el.classList.add('choisi');
    document.documentElement.classList.add('ouverture');
  }
  const passage = document.startViewTransition(changer);
  passage.ready.catch(() => {}); // page masquée : la vue change sans animation
  return passage.finished.catch(() => {}).then(() => document.documentElement.classList.remove('ouverture'));
}

const app = {
  rafraichir: () => afficher(true),
  aller(adresse) {
    if (location.hash === adresse) afficher();
    else location.hash = adresse;
  },
  langue: appliquerLangue,
  theme: appliquerTheme,
  entrer(m, el, adresse = `#/${m}`) {
    choisirMonde(m);
    enchainer(adresse, el);
  },
  async installer() {
    if (!installation) return;
    installation.prompt();
    await installation.userChoice;
    installation = null;
    afficher(true);
  },
};

/* ---------- Écoutes ---------- */

document.addEventListener('click', (e) => {
  // Les onglets restent dans l'univers de la page qu'on regarde.
  if (e.target.closest('#nav a, .en-tete-nav a')) choisirMonde(mondeAffiche);
  const el = e.target.closest('[data-a]');
  if (!el) return;
  const nom = el.dataset.a;
  if (nom === 'retour') {
    if (history.length > 1) history.back();
    else app.aller(`#/${monde()}`);
    return;
  }
  if (nom === 'basculer') {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    // Les pages communes aux deux univers restent ouvertes ; les autres mènent à l'accueil.
    const m = el.dataset.m || autre(mondeAffiche);
    const { nom: page, arg } = route();
    if (m === mondeAffiche && m === monde() && !['r', 'cuisine', 'savoir', 'parcours'].includes(page)) return app.aller(`#/${m}`);
    if (page === 'explorer') decouvrir.chercherDans(decouvrir.rechercheEnCours());
    app.entrer(m, null, { explorer: '#/explorer', cesoir: '#/cesoir', apprendre: `#/apprendre/${arg}` }[page] || `#/${m}`);
    return;
  }
  if (nom === 'fermerFeuille') {
    fermerFeuille();
    return; // un lien continue vers sa destination
  }
  if (actions[nom]) {
    if (el.tagName !== 'A') e.preventDefault();
    actions[nom](el, e, app);
  }
});

document.addEventListener('input', (e) => {
  const el = e.target.closest('[data-s]');
  if (el && saisies[el.dataset.s]) saisies[el.dataset.s](el, e, app);
});

document.addEventListener('change', (e) => {
  const el = e.target.closest('[data-c]');
  if (el && changements[el.dataset.c]) changements[el.dataset.c](el, e, app);
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') fermerFeuille();
  if (e.key === 'Enter' && e.target.dataset?.entree && actions[e.target.dataset.entree]) {
    e.preventDefault();
    actions[e.target.dataset.entree](e.target, e, app);
  }
  if (document.body.dataset.vue === 'cuisine' && !e.target.closest('input, textarea') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
    const avance = (e.key === 'ArrowRight') !== (dir() === 'rtl');
    actions[avance ? 'pasSuivant' : 'pasPrecedent'](null, e, app);
  }
});

// En mode cuisine, on passe d'une étape à l'autre en glissant le doigt.
let departX = null;
document.addEventListener('touchstart', (e) => {
  departX = document.body.dataset.vue === 'cuisine' && !e.target.closest('button, a, input, textarea, video') ? e.touches[0].clientX : null;
}, { passive: true });
document.addEventListener('touchend', (e) => {
  if (departX == null) return;
  const dx = e.changedTouches[0].clientX - departX;
  departX = null;
  if (Math.abs(dx) < 70) return;
  const avance = dx < 0 !== (dir() === 'rtl');
  actions[avance ? 'pasSuivant' : 'pasPrecedent'](null, e, app);
}, { passive: true });

window.addEventListener('hashchange', () => {
  fermerFeuille();
  afficher();
});
window.addEventListener('offline', () => toast(t('horsLigne')));
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  installation = e;
  const bouton = document.getElementById('bouton-installer');
  if (bouton) bouton.hidden = false;
});
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', appliquerTheme);

/* ---------- Démarrage ---------- */

const entree = route();
if (['r', 'cuisine'].includes(entree.nom) && entree.options.size) {
  recette.ouvrirVersion(entree.arg, entree.options);
  history.replaceState(null, '', `#/${entree.nom}/${encodeURIComponent(entree.arg)}`);
}

if (!['fr', 'ar', 'en'].includes(etat.lang)) etat.lang = 'fr';
sauver();
appliquerTheme();
calculerDroits().then(appliquerLangue);

setInterval(() => orchestre.surveiller(app), 20000);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

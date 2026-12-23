// Accueil (le plat sous la cloche, les étals, le défi), catalogue et passeport.

import { t, tl, lang } from '../i18n.js';
import { etat, sauver, appliquerRegion, aujourdhui } from '../etat.js';
import { RECETTES, PAR_ID, ASTUCES, PAYS, REGIONS_DZ } from '../data/index.js';
import { carte, ico, esc, entete, vide, duree, pays, prix, image, nomIngredient } from '../ui.js';
import { tempsTotal, coutParPart, chercher, hasard } from '../core.js';
import { ACCUEIL, PARTENARIAT, photoRecette } from '../data/editorial.js';
import { CONFIG } from '../config.js';
import { CRITERES, aEviter } from '../criteres.js';
import { enSaison, platDeSaison } from '../saison.js';
import { dessin } from '../dessins.js';
import { defiDeLaSemaine, passeport as tampons, PAYS_CATALOGUE, REGIONS_CATALOGUE } from '../progres.js';

const FILTRES = ['rapide', 'budget', 'facile', 'saison', 'sansfour', 'vegetarien', 'ramadan', 'fetes', 'terroir', 'mer', 'sansgluten', 'jamais'];
const locale = () => (lang() === 'ar' ? 'ar-DZ-u-nu-latn' : lang());

/* ---------- Ramadan ---------- */

function jourDuRamadan() {
  const debut = new Date(`${CONFIG.ramadan.debut}T00:00:00`);
  return Math.floor((new Date() - debut) / 86400000) + 1; // 1 = premier jour ; 0 ou moins : pas commencé
}

function bandeauRamadan() {
  const j = jourDuRamadan();
  if (j > CONFIG.ramadan.jours || j < -60) return '';
  return `<a class="bandeau ramadan" href="#/plan/ramadan">
    <span class="croissant" aria-hidden="true"></span>
    <span><strong>${esc(j > 0 ? t('ramadanJour', { n: j }) : t('ramadanDans', { n: 1 - j }))}</strong><small>${esc(t('ramadanTexte'))}</small></span>
    ${ico('suivant', 'dir')}
  </a>`;
}

/* ---------- Sous la cloche : un plat par jour ---------- */

const CHANGEMENTS = 2;
const DU_VENDREDI = /^(couscous|rechta|berkoukes|chakhchoukha)/;

function platDuJour() {
  const jour = aujourdhui();
  if (etat.cloche.jour !== jour) etat.cloche = { jour, ouverte: false, n: 0, id: null, raison: '' };
  const garde = etat.cloche.id && RECETTES.find((r) => r.id === etat.cloche.id);
  if (garde) return garde;

  const recentes = new Set(etat.journal.filter((j) => Date.now() - new Date(j.date) < 14 * 86400000).map((j) => j.id));
  const plats = RECETTES.filter((r) => ['plat', 'soupe', 'street'].includes(r.cat) && tempsTotal(r) <= 240 && !aEviter(r).length);
  const choix = plats.filter((r) => !recentes.has(r.id));
  const vendredi = new Date().getDay() === 5;
  const j = jourDuRamadan();
  const ramadan = j > 0 && j <= CONFIG.ramadan.jours;
  const raisonDe = (r) => {
    const presse = etat.presse.find((id) => r.ing.some(([x]) => x === id));
    if (vendredi && DU_VENDREDI.test(r.id)) return ['vendredi', 3];
    if (ramadan && r.tags.includes('ramadan')) return ['ramadan', 2];
    if (presse) return ['presse', 1, presse];
    if (platDeSaison(r)) return ['saison', 0.4];
    return ['', 0];
  };
  const classes = (choix.length > CHANGEMENTS ? choix : plats.length ? plats : RECETTES)
    .map((r) => ({ r, raison: raisonDe(r) }))
    .map((x) => ({ ...x, note: hasard(`${jour}:${x.r.id}`) + x.raison[1] }))
    .sort((a, b) => b.note - a.note);
  const elu = classes[etat.cloche.n % classes.length];
  etat.cloche.id = elu.r.id;
  etat.cloche.raison = elu.raison[0];
  etat.cloche.produit = elu.raison[2] || '';
  sauver();
  return elu.r;
}

function carton(r) {
  const { ouverte, n, raison, produit } = etat.cloche;
  if (!ouverte) {
    const jour = new Date().toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' });
    return `<small>${esc(jour)}</small><strong>${esc(t('cloche.titre'))}</strong>
      <button class="bouton" data-a="ouvrirCloche">${ico('cloche')}${esc(t('cloche.soulever'))}</button>`;
  }
  const reste = CHANGEMENTS - n;
  return `<small>${esc(raison ? t(`cloche.${raison}`, { nom: produit ? nomIngredient(produit).toLowerCase() : '' }) : t('cloche.aujourdhui'))}</small>
    <strong>${esc(tl(r.t))}</strong>
    <p class="meta"><span>${pays(r.c)}</span><span>${ico('horloge')}${duree(tempsTotal(r))}</span><span>${ico('prix')}${prix(coutParPart(r, etat.devise, etat.prix))} ${esc(t(r.per === 'pcs' ? 'laPiece' : 'parPers'))}</span></p>
    <a class="bouton" href="#/r/${r.id}">${esc(t('cloche.cuisiner'))}</a>
    ${reste > 0 ? `<button class="lien" data-a="autrePlat">${esc(t('cloche.autre', { n: reste }))}</button>` : `<small>${esc(t('cloche.demain'))}</small>`}`;
}

const DOME = `<svg class="cloche-dome" viewBox="0 0 320 260" aria-hidden="true">
  <defs><linearGradient id="argent" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9fb0b8"/><stop offset=".22" stop-color="#eef3f5"/><stop offset=".5" stop-color="#cfdade"/><stop offset=".8" stop-color="#f7fafb"/><stop offset="1" stop-color="#8d9fa8"/></linearGradient></defs>
  <path d="M10 226C10 118 78 48 160 48s150 70 150 178z" fill="url(#argent)"/>
  <path d="M46 206c4-68 38-116 84-132" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity=".85"/>
  <rect x="0" y="220" width="320" height="24" rx="12" fill="#b3c1c7"/><rect x="0" y="220" width="320" height="9" rx="4.500" fill="#e8eef0"/>
  <path d="M148 34h24l4 16h-32z" fill="#a9b9c0"/><circle cx="160" cy="22" r="18" fill="var(--safran)"/><circle cx="154" cy="16" r="5" fill="#fff" opacity=".7"/>
</svg>
<svg class="vapeur" viewBox="0 0 300 300" aria-hidden="true"><path d="M104 150c-20-26 20-40 0-70M150 140c-20-26 20-46 0-80M196 150c-20-26 20-40 0-70" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round"/></svg>`;

function cloche() {
  const r = platDuJour();
  return `<section class="table" aria-label="${esc(t('cloche.titre'))}">
    <button class="cloche ${etat.cloche.ouverte ? 'ouverte' : ''}" id="cloche" data-a="ouvrirCloche" aria-label="${esc(etat.cloche.ouverte ? tl(r.t) : t('cloche.soulever'))}">
      <span class="cloche-plat"><img src="${esc(image(r))}" alt="" width="960" height="723"></span>${DOME}
    </button>
    <div class="carton" id="carton" aria-live="polite">${carton(r)}</div>
  </section>`;
}

/* ---------- Accueil ---------- */

const VEDETTE = RECETTES.find((r) => r.id === (ACCUEIL.vedette || 'couscous-sept-legumes')) || RECETTES[0];
const SELECTION = (ACCUEIL.selection || ['chorba-frik', 'makrout', 'butter-chicken', 'tiramisu'])
  .map((id) => PAR_ID[id]).filter((r) => r && !r.archive);
const texteAccueil = (cle) => esc(tl(ACCUEIL[cle]) || t(`edition.${cle}`));
const accueilFiltres = { q: '', theme: '' };
const THEMES = [
  ['', 'tout', ''],
  ['dz', 'edition.dz', 'datte'],
  ['monde', 'edition.monde', 'piment'],
  ['sucre', 'edition.patisserie', 'miel'],
  ['rapide', 'edition.express', 'oeuf'],
];

const filtresAccueil = () => THEMES.map(([id, cle, image]) =>
  `<button class="puce ${accueilFiltres.theme === id ? 'actif' : ''}" data-a="accueilTheme" data-theme="${id}" aria-pressed="${accueilFiltres.theme === id}">${image ? dessin(image) : ''}${esc(t(cle))}</button>`,
).join('');

function selectionAccueil() {
  const { q, theme } = accueilFiltres;
  let liste = q || theme ? chercher(RECETTES, q, lang()) : SELECTION.length ? SELECTION : RECETTES.slice(0, 4);
  if (theme) liste = liste.filter(theme === 'sucre' ? (r) => r.kind === 'sucre' : CRITERES[theme]);
  if (!liste.length) return vide('oeuf', t('aucunResultat'), t('aucunResultatTexte'));
  const visibles = q || theme ? liste.slice(0, 8) : liste;
  return `<div class="grille">${visibles.map((r) => carte(r)).join('')}</div>
    ${liste.length > visibles.length ? `<a class="bouton contour large" href="#/explorer${theme ? `/${theme}` : ''}">${esc(t('edition.afficherTout', { n: liste.length }))}</a>` : ''}`;
}

const etal = (href, teinte, image, titre, texte, n = 0) => `<a class="etal ${teinte}" href="${href}"><strong>${esc(titre)}</strong><small>${esc(texte)}</small>${n ? `<b>${n}</b>` : ''}${dessin(image)}</a>`;

function reprises() {
  const cartes = [];
  const id = Object.keys(etat.progression).reverse().find((x) => etat.progression[x] > 0 && Object.hasOwn(PAR_ID, x));
  if (id) {
    const r = PAR_ID[id];
    cartes.push(`<a class="bandeau reprise" href="#/cuisine/${id}">${ico('lecture', 'dir')}<span><strong>${esc(tl(r.t))}</strong><small>${esc(t('reprendreEtape', { n: etat.progression[id] + 1, total: r.steps.length }))}</small></span>${ico('suivant', 'dir')}</a>`);
  }
  if (etat.orchestre.fin > Date.now() && etat.orchestre.ids.length) {
    const h = new Date(etat.orchestre.fin).toLocaleTimeString(locale(), { hour: '2-digit', minute: '2-digit' });
    cartes.push(`<a class="bandeau reprise" href="#/orchestre">${ico('marmite')}<span><strong>${esc(t('orch.aTable', { h }))}</strong><small>${esc(t('orch.voir'))}</small></span>${ico('suivant', 'dir')}</a>`);
  }
  return cartes.join('');
}

export function carteDefi() {
  const d = defiDeLaSemaine();
  return `<section class="defi ${d.reussi ? 'reussi' : ''}">${dessin(d.dessin)}
    <div><small>${esc(t(d.reussi ? 'defi.reussi' : 'defi.semaine'))}</small><h2>${esc(t(`defi.${d.id}`))}</h2><p>${esc(t(`defi.${d.id}.x`))}</p>
    ${d.reussi ? '' : `<a class="bouton petit" href="${d.lien}">${esc(t('defi.idees'))}</a>`}</div>
  </section>`;
}

export function accueil() {
  const v = VEDETTE;
  const astuce = ASTUCES[Math.floor(Date.now() / 86400000) % ASTUCES.length];
  const mois = new Date().getMonth() + 1;
  const saison = RECETTES.filter((r) => platDeSaison(r, mois) && !aEviter(r).length).map((r) => [hasard(`${aujourdhui()}s${r.id}`), r]).sort((a, b) => a[0] - b[0]).slice(0, 8).map((x) => x[1]);
  const vus = tampons().pays;
  const ordre = [...PAYS_CATALOGUE].sort((a, b) => vus.has(b) - vus.has(a));
  const campagne = PARTENARIAT.campagne;
  return `<div class="auvent" aria-hidden="true"></div>
  <div class="page large accueil">
    <div class="accueil-haut">
      <div>
        <p class="salut">${texteAccueil('surtitre')}</p>
        <h1>${texteAccueil('titre1')} <em>${texteAccueil('titre2')}</em></h1>
        <p class="intro">${texteAccueil('intro')}</p>
      </div>
      ${cloche()}
    </div>
    ${reprises()}
    <nav class="etals" aria-label="${esc(t('outils'))}">
      ${etal('#/cesoir', '', 'marmites', t('nav.cesoir'), t('etal.cesoir'))}
      ${etal('#/frigo', 't-herbe', 'frigo', t('outilFrigo'), t('etal.frigo'), etat.frigo.length)}
      ${etal('#/courses', 't-zeste', 'panier', t('outilCourses'), t('etal.courses'), etat.courses.length + etat.coursesLibres.filter((x) => !x.fait).length)}
      ${etal('#/orchestre', 't-prune', 'cloche', t('orch.titre'), t('etal.orchestre'))}
    </nav>
    ${etat.foyer.fait ? '' : `<button class="bandeau zeste" data-a="maCuisine">${dessin('toque')}<span><strong>${esc(t('regler.titre'))}</strong><small>${esc(t('regler.texte'))}</small></span>${ico('suivant', 'dir')}</button>`}
    <section class="section">
      <a class="vedette" href="#/r/${v.id}">
        <img src="${esc(photoRecette(v))}" width="960" height="723" loading="lazy" alt="">
        <span><small>${esc(t('edition.vedette'))} · ${esc(pays(v.c))}</small><strong>${esc(tl(v.t))}</strong><span>${esc(tl(v.d))}</span></span>
      </a>
    </section>
    <section class="section">
      <div class="section-tete"><h2>${esc(t('edition.recettes'))}</h2><a href="#/explorer">${esc(t('edition.afficherTout', { n: RECETTES.length }))}${ico('fleche', 'dir')}</a></div>
      <label class="recherche">${ico('chercher')}<input type="search" data-s="accueilRecherche" value="${esc(accueilFiltres.q)}" placeholder="${esc(t('edition.chercher'))}" aria-label="${esc(t('edition.chercher'))}" autocomplete="off"></label>
      <div class="puces" id="accueil-filtres">${filtresAccueil()}</div>
      <div id="accueil-resultats" aria-live="polite">${selectionAccueil()}</div>
    </section>
    <section class="section duo">${carteDefi()}
      <aside class="astuce">${dessin('oeuf')}<div><h2>${esc(t('astuceJour'))}</h2><p>${esc(tl(astuce))}</p></div></aside></section>
    ${bandeauRamadan()}
    <section class="bande herbe">
      <div class="section-tete"><h2>${esc(t('saison.titre', { mois: new Date().toLocaleDateString(locale(), { month: 'long' }) }))}</h2><a href="#/outils/saison">${esc(t('saison.lien'))}</a></div>
      <div class="produits">${enSaison(mois).map((p) => `<span>${dessin(p[1])}${esc(tl(p[2]))}</span>`).join('')}</div>
      <div class="defile">${saison.map((r) => carte(r)).join('')}</div>
    </section>
    <section class="section">
      <div class="section-tete"><h2>${esc(t('passeport.titre'))}</h2><a href="#/passeport">${esc(t('passeport.compte', { n: vus.size, total: PAYS_CATALOGUE.length }))}${ico('fleche', 'dir')}</a></div>
      <p class="intro">${esc(t('passeport.texte'))}</p>
      <div class="defile serre">${ordre.map((c) => tampon(`#/explorer/pays-${c}`, PAYS[c].f, PAYS[c][lang()], vus.has(c))).join('')}</div>
    </section>
    <a class="bandeau" href="#/mes-recettes/nouvelle">${dessin('carnet')}<span><strong>${esc(t('edition.source'))}</strong><small>${esc(t('edition.sourceTexte'))}</small></span>${ico('suivant', 'dir')}</a>
    ${campagne && campagne.active !== false ? `<aside class="partenaire-bloc">
      <div><small class="etiquette or">${esc(t('edition.sponsor'))}</small><h2>${esc(tl(campagne.titre))}</h2><p>${esc(tl(campagne.texte))}</p></div>
      <a class="bouton contour" href="${esc(campagne.url)}" rel="sponsored noopener noreferrer" target="_blank">${esc(t('edition.sponsorLien'))}</a>
    </aside>` : ''}
    <aside class="partenaire-bloc">
      <div><h2>${esc(t('edition.partenaire'))}</h2><p>${esc(t('edition.partenaireTexte'))}</p></div>
      <a class="bouton contour" href="#/partenaires">${esc(t('partenaireBouton'))}</a>
    </aside>
    <footer class="pied">
      <div><strong>${esc(t('edition.logo'))}</strong><p>${esc(t('edition.bas'))}</p></div>
      <nav aria-label="${esc(t('outils'))}"><a href="#/outils">${esc(t('boite.titre'))}</a><a href="#/apprendre/sos">${esc(t('outilSos'))}</a><a href="#/plan/semaine">${esc(t('outilPlan'))}</a><a href="#/pro">${esc(t('atelierPro'))}</a><a href="#/apropos">${esc(t('aPropos'))}</a></nav>
    </footer>
  </div>`;
}

/* ---------- Passeport ---------- */

const DESSIN_REGION = { alger: 'orange', oran: 'pain', constantine: 'miel', kabylie: 'olive', zibans: 'datte', sahara: 'theiere', cote: 'poisson' };
const tampon = (href, contenu, nom, ok) => `<a class="tampon ${ok ? 'ok' : ''}" href="${href}"><span aria-hidden="true">${contenu}</span>${esc(nom)}${ok ? `<i class="hors-vue">${esc(t('passeport.ok'))}</i>` : ''}</a>`;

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

const filtres = { q: '', kind: '', pays: '', region: '', tri: '', puces: new Set() };
let collectionCourante = null;

const TRIS = {
  temps: (a, b) => tempsTotal(a) - tempsTotal(b),
  prix: (a, b) => coutParPart(a, etat.devise, etat.prix) - coutParPart(b, etat.devise, etat.prix),
  facile: (a, b) => a.diff - b.diff || tempsTotal(a) - tempsTotal(b),
  az: (a, b) => tl(a.t).localeCompare(tl(b.t), lang()),
};

function trouvees() {
  let liste = chercher(RECETTES, filtres.q, lang());
  if (filtres.kind) liste = liste.filter((r) => r.kind === filtres.kind);
  if (filtres.pays) liste = liste.filter((r) => r.c === filtres.pays);
  if (filtres.region) liste = liste.filter((r) => r.reg === filtres.region);
  for (const p of filtres.puces) liste = liste.filter(CRITERES[p]);
  return filtres.tri ? [...liste].sort(TRIS[filtres.tri]) : liste;
}

function resultats() {
  const liste = trouvees();
  if (!liste.length) return vide('oeuf', t('aucunResultat'), t('aucunResultatTexte'), `<button class="bouton contour" data-a="filtresVider">${esc(t('filtresVider'))}</button>`);
  return `<div class="grille">${liste.map((r) => carte(r)).join('')}</div>`;
}

const compte = () => esc(t('nRecettes', { n: trouvees().length }));

function puces() {
  // Les filtres venus d'un lien (défi, passeport…) s'ajoutent en tête pour qu'on puisse les retirer.
  const extra = [...filtres.puces].filter((f) => !FILTRES.includes(f) && f !== 'matable');
  const liste = [...extra, ...(etat.foyer.evite.length ? ['matable'] : []), ...FILTRES];
  return `${['', 'sale', 'sucre'].map((k) => `<button class="puce ${filtres.kind === k ? 'actif' : ''}" data-a="filtreGenre" data-k="${k}" aria-pressed="${filtres.kind === k}">${esc(t(k || 'tout'))}</button>`).join('')}
   <span class="sep"></span>
   ${filtres.region ? `<button class="puce actif" data-a="regionVider" aria-pressed="true">${esc(tl(REGIONS_DZ[filtres.region]))}${ico('fermer')}</button>` : ''}
   ${liste.map((f) => `<button class="puce ${filtres.puces.has(f) ? 'actif' : ''}" data-a="filtre" data-f="${f}" aria-pressed="${filtres.puces.has(f)}">${esc(t(`f.${f}`))}</button>`).join('')}`;
}

const vider = () => Object.assign(filtres, { q: '', kind: '', pays: '', region: '', tri: '', puces: new Set(etat.foyer.evite.length ? ['matable'] : []) });

export function explorer(collection = '') {
  if (collection !== collectionCourante) {
    collectionCourante = collection;
    vider();
    if (Object.hasOwn(CRITERES, collection)) filtres.puces.add(collection);
    else if (['sale', 'sucre'].includes(collection)) filtres.kind = collection;
    else if (collection.startsWith('pays-') && Object.hasOwn(PAYS, collection.slice(5))) filtres.pays = collection.slice(5);
    else if (collection.startsWith('region-') && Object.hasOwn(REGIONS_DZ, collection.slice(7))) filtres.region = collection.slice(7);
  }
  const option = (v, nom, actuel) => `<option value="${v}" ${actuel === v ? 'selected' : ''}>${esc(nom)}</option>`;
  return `<div class="page large">
    ${entete(t('nav.explorer'), { retour: false })}
    <label class="recherche">${ico('chercher')}<input type="search" data-s="recherche" value="${esc(filtres.q)}" placeholder="${esc(t('rechercher'))}" aria-label="${esc(t('rechercher'))}" autocomplete="off" enterkeyhint="search"></label>
    <div class="puces" id="puces">${puces()}</div>
    <div class="compte-ligne"><p class="compte" id="compte" aria-live="polite">${compte()}</p>
      <span><select data-c="filtrePays" aria-label="${esc(t('filtrePays'))}">${option('', t('tousPays'), filtres.pays)}${PAYS_CATALOGUE.map((c) => option(c, `${PAYS[c].f} ${PAYS[c][lang()]}`, filtres.pays)).join('')}</select>
      <select data-c="tri" aria-label="${esc(t('tri'))}">${['', 'temps', 'prix', 'facile', 'az'].map((v) => option(v, t(`tri.${v || 'choix'}`), filtres.tri)).join('')}</select></span></div>
    <div id="resultats">${resultats()}</div>
  </div>`;
}

function majExplorer() {
  const p = document.getElementById('puces');
  if (!p) return;
  const x = p.scrollLeft;
  p.innerHTML = puces();
  p.scrollLeft = x;
  document.getElementById('compte').innerHTML = compte();
  document.getElementById('resultats').innerHTML = resultats();
}

/* ---------- Actions ---------- */

function devoiler() {
  const r = platDuJour();
  const el = document.getElementById('cloche');
  etat.cloche.ouverte = true;
  sauver();
  el.classList.add('ouverte');
  el.setAttribute('aria-label', tl(r.t));
  document.getElementById('carton').innerHTML = carton(r);
}

export const actions = {
  ouvrirCloche(el, e, app) {
    if (etat.cloche.ouverte && etat.cloche.jour === aujourdhui()) app.aller(`#/r/${etat.cloche.id}`);
    else devoiler();
  },
  autrePlat() {
    if (etat.cloche.n >= CHANGEMENTS) return;
    const el = document.getElementById('cloche');
    el.classList.remove('ouverte');
    Object.assign(etat.cloche, { n: etat.cloche.n + 1, id: null });
    const r = platDuJour();
    const photo = el.querySelector('img');
    setTimeout(() => {
      photo.src = image(r);
      devoiler();
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 650);
  },
  accueilTheme(el) {
    accueilFiltres.theme = el.dataset.theme;
    document.getElementById('accueil-filtres').innerHTML = filtresAccueil();
    document.getElementById('accueil-resultats').innerHTML = selectionAccueil();
    document.querySelector(`#accueil-filtres [data-theme="${accueilFiltres.theme}"]`)?.focus({ preventScroll: true });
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
  regionVider() {
    filtres.region = '';
    majExplorer();
  },
  filtresVider(el, e, app) {
    vider();
    app.rafraichir();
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
  accueilRecherche(el) {
    accueilFiltres.q = el.value;
    document.getElementById('accueil-resultats').innerHTML = selectionAccueil();
  },
  recherche(el) {
    filtres.q = el.value;
    document.getElementById('compte').innerHTML = compte();
    document.getElementById('resultats').innerHTML = resultats();
  },
};

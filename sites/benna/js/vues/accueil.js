// Les deux accueils : le marché (salé, le plat sous la cloche) et la vitrine (sucré, la douceur dans sa boîte).

import { t, tl, lang } from '../i18n.js';
import { etat, sauver, aujourdhui } from '../etat.js';
import { RECETTES, PAR_ID, ASTUCES, PAYS, SAVOIR } from '../data/index.js';
import { carte, ico, esc, vide, duree, pays, prix, image, petiteImage, nomIngredient } from '../ui.js';
import { tempsTotal, coutParPart, chercher, hasard } from '../core.js';
import { ACCUEIL, PARTENARIAT, photoRecette } from '../data/editorial.js';
import { CONFIG } from '../config.js';
import { CRITERES, aEviter } from '../criteres.js';
import { enSaison, platDeSaison } from '../saison.js';
import { dessin } from '../dessins.js';
import { marque } from '../logo.js';
import { defiDeLaSemaine, passeport as tampons, PAYS_CATALOGUE } from '../progres.js';
import { monde, autre, recettesDe, horizon, menuDe, nomCategorie } from '../monde.js';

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

/* ---------- La surprise du jour : sous la cloche côté salé, dans la boîte côté sucré ---------- */

const CHANGEMENTS = 2;
const DU_VENDREDI = /^(couscous|rechta|berkoukes|chakhchoukha)/;
const SURPRISE = {
  sale: { cle: 'cloche', ok: (r) => ['plat', 'soupe', 'street'].includes(r.cat) && tempsTotal(r) <= 240 },
  sucre: { cle: 'ecrin', ok: (r) => !['base', 'boisson'].includes(r.cat) },
};
const surprise = () => SURPRISE[monde()];
const etatSurprise = () => etat[surprise().cle];

function platDuJour() {
  const m = monde();
  const { cle, ok } = SURPRISE[m];
  const jour = aujourdhui();
  if (etat[cle].jour !== jour) etat[cle] = { jour, ouverte: false, n: 0, id: null, raison: '' };
  const du = etat[cle];
  const garde = du.id && RECETTES.find((r) => r.id === du.id);
  if (garde) return garde;

  const recentes = new Set(etat.journal.filter((j) => Date.now() - new Date(j.date) < 14 * 86400000).map((j) => j.id));
  const plats = recettesDe(m).filter((r) => ok(r) && !aEviter(r).length);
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
  const classes = (choix.length > CHANGEMENTS ? choix : plats.length ? plats : recettesDe(m))
    .map((r) => ({ r, raison: raisonDe(r) }))
    .map((x) => ({ ...x, note: hasard(`${jour}:${x.r.id}`) + x.raison[1] }))
    .sort((a, b) => b.note - a.note);
  const elu = classes[du.n % classes.length];
  du.id = elu.r.id;
  du.raison = elu.raison[0];
  du.produit = elu.raison[2] || '';
  sauver();
  return elu.r;
}

function carton(r) {
  const { cle } = surprise();
  const { ouverte, n, raison, produit } = etat[cle];
  if (!ouverte) {
    const jour = new Date().toLocaleDateString(locale(), { weekday: 'long', day: 'numeric', month: 'long' });
    return `<small>${esc(jour)}</small><strong>${esc(t(`${cle}.titre`))}</strong>
      <button class="bouton" data-a="ouvrirCloche">${ico(cle)}${esc(t(`${cle}.soulever`))}</button>`;
  }
  const reste = CHANGEMENTS - n;
  return `<small>${esc(raison ? t(`cloche.${raison}`, { nom: produit ? nomIngredient(produit).toLowerCase() : '' }) : t('cloche.aujourdhui'))}</small>
    <strong>${esc(tl(r.t))}</strong>
    <p class="meta"><span>${pays(r.c)}</span><span>${ico('horloge')}${duree(tempsTotal(r))}</span><span>${ico('prix')}${prix(coutParPart(r, etat.devise, etat.prix))} ${esc(t(r.per === 'pcs' ? 'laPiece' : 'parPers'))}</span></p>
    <a class="bouton" href="#/r/${r.id}">${esc(t('cloche.cuisiner'))}</a>
    ${reste > 0 ? `<button class="lien" data-a="autrePlat">${esc(t(`${cle}.autre`, { n: reste }))}</button>` : `<small>${esc(t(`${cle}.demain`))}</small>`}`;
}

const DOME = `<svg class="cloche-dome" viewBox="0 0 320 260" aria-hidden="true">
  <defs><linearGradient id="argent" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#9fb0b8"/><stop offset=".22" stop-color="#eef3f5"/><stop offset=".5" stop-color="#cfdade"/><stop offset=".8" stop-color="#f7fafb"/><stop offset="1" stop-color="#8d9fa8"/></linearGradient></defs>
  <path d="M10 226C10 118 78 48 160 48s150 70 150 178z" fill="url(#argent)"/>
  <path d="M46 206c4-68 38-116 84-132" fill="none" stroke="#fff" stroke-width="13" stroke-linecap="round" opacity=".85"/>
  <rect x="0" y="220" width="320" height="24" rx="12" fill="#b3c1c7"/><rect x="0" y="220" width="320" height="9" rx="4.500" fill="#e8eef0"/>
  <path d="M148 34h24l4 16h-32z" fill="#a9b9c0"/><circle cx="160" cy="22" r="18" fill="var(--safran)"/><circle cx="154" cy="16" r="5" fill="#fff" opacity=".7"/>
</svg>
<svg class="vapeur" viewBox="0 0 300 300" aria-hidden="true"><path d="M104 150c-20-26 20-40 0-70M150 140c-20-26 20-46 0-80M196 150c-20-26 20-40 0-70" fill="none" stroke="#fff" stroke-width="11" stroke-linecap="round"/></svg>`;

// La boîte du pâtissier, vue de dessus : couvercle rayé, ruban croisé, nœud.
const COUVERCLE = `<svg class="couvercle" viewBox="0 0 320 320" aria-hidden="true">
  <defs><pattern id="rayures" width="32" height="32" patternUnits="userSpaceOnUse"><path d="M0 0h32v32H0z" fill="#fff"/><path d="M0 0h12v32H0z" fill="var(--rayure)"/></pattern></defs>
  <rect x="6" y="6" width="308" height="308" rx="30" fill="url(#rayures)"/><rect x="6" y="6" width="308" height="308" rx="30" fill="none" stroke="rgba(60,20,40,.14)" stroke-width="3"/>
</svg>
<svg class="ruban" viewBox="0 0 320 320" aria-hidden="true"><path d="M142 6h36v308h-36zM6 142h308v36H6z" fill="var(--accent)"/>
  <path d="M160 160C120 96 58 92 54 128s56 50 106 32zM160 160c40-64 102-68 106-32s-56 50-106 32z" fill="var(--ruban)"/>
  <path d="M160 160c-22 22-30 52-52 76l30-2 10 26c18-30 18-66 12-100zM160 160c22 22 30 52 52 76l-30-2-10 26c-18-30-18-66-12-100z" fill="var(--ruban)"/>
  <rect x="138" y="138" width="44" height="42" rx="15" fill="var(--accent-fonce)"/></svg>`;

function surpriseDuJour() {
  const r = platDuJour();
  const { cle } = surprise();
  const ouverte = etat[cle].ouverte;
  return `<section class="table" aria-label="${esc(t(`${cle}.titre`))}">
    <button class="cloche ${cle === 'ecrin' ? 'boite' : ''} ${ouverte ? 'ouverte' : ''}" id="cloche" data-a="ouvrirCloche" aria-label="${esc(ouverte ? tl(r.t) : t(`${cle}.soulever`))}">
      <span class="cloche-plat"><img src="${esc(image(r))}" alt="" width="1040" height="780"></span>${cle === 'ecrin' ? COUVERCLE : DOME}
    </button>
    <div class="carton" id="carton" aria-live="polite">${carton(r)}</div>
  </section>`;
}

/* ---------- Sections communes ---------- */

const texteAccueil = (cle) => esc(tl(ACCUEIL[cle]) || t(`edition.${cle}`));
const etal = (href, teinte, image, titre, texte, n = 0) => `<a class="etal ${teinte}" href="${href}"><strong>${esc(titre)}</strong><small>${esc(texte)}</small>${n ? `<b>${n}</b>` : ''}${dessin(image)}</a>`;
const aAcheter = () => etat.courses.length + etat.coursesLibres.filter((x) => !x.fait).length;

// Le menu de l'univers : une photo ronde par catégorie.
const rayons = () => `<nav class="menu-cats" aria-label="${esc(t('categories'))}">${menuDe()
  .map(([c, id]) => [c, id, recettesDe().filter((r) => r.cat === c).length])
  .map(([c, id, n]) => `<a class="menu-cat" href="#/explorer/cat-${c}"><span><img src="${esc(petiteImage(PAR_ID[id]))}" width="480" height="360" alt="" loading="lazy"></span><strong>${esc(nomCategorie(c))}</strong><small>${n}</small></a>`)
  .join('')}</nav>`;

const SELECTIONS = {
  sale: ['chorba-frik', 'butter-chicken', 'spaghetti-bolognaise', 'bibimbap'],
  sucre: ['croissant', 'knafeh', 'fraisier', 'makrout-louz'],
};
const THEMES = {
  sale: [['', 'tout', ''], ['dz', 'edition.dz', 'datte'], ['monde', 'edition.monde', 'piment'], ['rapide', 'edition.express', 'oeuf'], ['vegetarien', 'f.vegetarien', 'aubergine']],
  sucre: [['', 'tout', ''], ['chocolat', 'f.chocolat', 'chocolat'], ['fruits', 'f.fruits', 'fraise'], ['dz', 'edition.dz', 'datte'], ['sansfour', 'f.sansfour', 'cupcake'], ['rapide', 'edition.express', 'fouet']],
};
const accueilFiltres = { m: '', q: '', theme: '' };

const filtresAccueil = () => THEMES[monde()].map(([id, cle, image]) =>
  `<button class="puce ${accueilFiltres.theme === id ? 'actif' : ''}" data-a="accueilTheme" data-theme="${id}" aria-pressed="${accueilFiltres.theme === id}">${image ? dessin(image) : ''}${esc(t(cle))}</button>`,
).join('');

function selectionAccueil() {
  const { q, theme } = accueilFiltres;
  const m = monde();
  const choisies = [...(ACCUEIL.selection || []), ...SELECTIONS[m]].map((id) => PAR_ID[id]).filter((r) => r && !r.archive && r.kind === m).slice(0, 4);
  let liste = q || theme ? chercher(recettesDe(m), q, lang()) : choisies;
  if (theme) liste = liste.filter(CRITERES[theme]);
  const ailleurs = q ? chercher(recettesDe(autre(m)), q, lang()).length : 0;
  const pont = ailleurs ? lienAutre(ailleurs, q) : '';
  if (!liste.length) return pont || vide('oeuf', t('aucunResultat'), t('aucunResultatTexte'));
  const visibles = q || theme ? liste.slice(0, 8) : liste;
  return `<div class="grille">${visibles.map((r) => carte(r)).join('')}</div>${pont}
    ${liste.length > visibles.length ? `<a class="bouton contour large" href="#/explorer${theme ? `/${theme}` : ''}">${esc(t('edition.afficherTout', { n: liste.length }))}</a>` : ''}`;
}

// Quand la recherche trouve aussi quelque chose dans l'autre univers.
export const lienAutre = (n, q) => `<button class="bandeau vers-autre ${autre(monde())}" data-a="chercherAutre" data-q="${esc(q)}">${marque()}<span><strong>${esc(t(`ailleurs.${autre(monde())}`))}</strong><small>${esc(t('ailleurs.n', { n, q }))}</small></span>${ico('suivant', 'dir')}</button>`;

/* Orient, Occident, Asie, Afrique */
const HORIZONS = ['orient', 'occident', 'asie', 'afrique'];
let horizonChoisi = 'orient';
const parHorizon = (h) => recettesDe().filter((r) => horizon(r) === h).sort((a, b) => (a.cat === 'base') - (b.cat === 'base'));

function horizons() {
  const dispo = HORIZONS.filter((h) => parHorizon(h).length > 1);
  if (!dispo.includes(horizonChoisi)) [horizonChoisi] = dispo;
  const liste = parHorizon(horizonChoisi);
  const montrees = liste.map((r) => [hasard(`${aujourdhui()}h${r.id}`), r]).sort((a, b) => a[0] - b[0]).slice(0, 10).map((x) => x[1]);
  return `<div class="puces">${dispo.map((h) => `<button class="puce ${h === horizonChoisi ? 'actif' : ''}" data-a="horizon" data-h="${h}" aria-pressed="${h === horizonChoisi}">${esc(t(`horizon.${h}`))} <small>${parHorizon(h).length}</small></button>`).join('')}</div>
    <div class="defile">${montrees.map((r) => carte(r)).join('')}</div>
    <p class="centre"><a class="lien" href="#/explorer/horizon-${horizonChoisi}">${esc(t('edition.afficherTout', { n: liste.length }))}</a></p>`;
}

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

export const carteSavoir = (s) => `<a class="savoir-carte" href="#/savoir/${s.id}"><img src="${esc(petiteImage(PAR_ID[s.photo]))}" width="480" height="360" alt="" loading="lazy"><span><strong>${esc(tl(s.t))}</strong><small>${esc(tl(s.d))}</small></span></a>`;

const ecole = () => `<div class="section-tete"><h2>${esc(t(`savoir.titre.${monde()}`))}</h2><a href="#/apprendre/savoir">${esc(t('savoir.tout'))}${ico('fleche', 'dir')}</a></div>
  <div class="defile savoirs">${SAVOIR.filter((s) => s.m === monde()).map(carteSavoir).join('')}</div>`;

export const tampon = (href, contenu, nom, ok) => `<a class="tampon ${ok ? 'ok' : ''}" href="${href}"><span aria-hidden="true">${contenu}</span>${esc(nom)}${ok ? `<i class="hors-vue">${esc(t('passeport.ok'))}</i>` : ''}</a>`;

const chercheur = () => `<section class="section">
  <div class="section-tete"><h2>${esc(t(`selection.${monde()}`))}</h2><a href="#/explorer">${esc(t('edition.afficherTout', { n: recettesDe().length }))}${ico('fleche', 'dir')}</a></div>
  <label class="recherche">${ico('chercher')}<input type="search" data-s="accueilRecherche" value="${esc(accueilFiltres.q)}" placeholder="${esc(t(`chercher.${monde()}`))}" aria-label="${esc(t(`chercher.${monde()}`))}" autocomplete="off"></label>
  <div class="puces" id="accueil-filtres">${filtresAccueil()}</div>
  <div id="accueil-resultats" aria-live="polite">${selectionAccueil()}</div>
</section>`;

const defiEtAstuce = () => {
  const liste = ASTUCES.filter((a) => !a.m || a.m === monde());
  const astuce = liste[Math.floor(Date.now() / 86400000) % liste.length];
  return `<section class="section duo">${carteDefi()}
    <div class="astuce">${dessin(monde() === 'sucre' ? 'fouet' : 'oeuf')}<div><h2>${esc(t('astuceJour'))}</h2><p>${esc(tl(astuce))}</p></div></div></section>`;
};

const reglage = () => (etat.foyer.fait ? '' : `<button class="bandeau zeste" data-a="maCuisine">${dessin('toque')}<span><strong>${esc(t('regler.titre'))}</strong><small>${esc(t('regler.texte'))}</small></span>${ico('suivant', 'dir')}</button>`);

function finDePage() {
  const m = monde();
  const vus = tampons().pays;
  const ici = new Set(recettesDe(m).map((r) => r.c));
  const ordre = PAYS_CATALOGUE.filter((c) => ici.has(c)).sort((a, b) => vus.has(b) - vus.has(a));
  const campagne = PARTENARIAT.campagne;
  return `<section class="section">
      <div class="section-tete"><h2>${esc(t('passeport.titre'))}</h2><a href="#/passeport">${esc(t('passeport.compte', { n: vus.size, total: PAYS_CATALOGUE.length }))}${ico('fleche', 'dir')}</a></div>
      <p class="intro">${esc(t('passeport.texte'))}</p>
      <div class="defile serre">${ordre.map((c) => tampon(`#/explorer/pays-${c}`, PAYS[c].f, PAYS[c][lang()], vus.has(c))).join('')}</div>
    </section>
    <a class="bandeau" href="#/mes-recettes/nouvelle">${dessin('carnet')}<span><strong>${esc(t('edition.source'))}</strong><small>${esc(t('edition.sourceTexte'))}</small></span>${ico('suivant', 'dir')}</a>
    <a class="passage ${autre(m)}" href="#/${autre(m)}" data-a="basculer">${marque()}<span><strong>${esc(t(`passage.${autre(m)}`))}</strong><small>${esc(t(`monde.${autre(m)}.x`))}</small></span>${ico('fleche', 'dir')}</a>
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
      <nav aria-label="${esc(t('boite.titre'))}"><a href="#/outils">${esc(t('boite.titre'))}</a><a href="#/apprendre/sos">${esc(t('outilSos'))}</a><a href="#/plan/semaine">${esc(t('outilPlan'))}</a><a href="#/pro">${esc(t('atelierPro'))}</a><a href="#/apropos">${esc(t('aPropos'))}</a></nav>
    </footer>`;
}

const vedette = (r, surtitre) => `<section class="section">
  <a class="vedette" href="#/r/${r.id}">
    <img src="${esc(photoRecette(r))}" width="1040" height="780" loading="lazy" alt="">
    <span><small>${esc(surtitre)} · ${esc(pays(r.c))}</small><strong>${esc(tl(r.t))}</strong><span>${esc(tl(r.d))}</span></span>
  </a>
</section>`;

/* ---------- Benna salé : le marché ---------- */

function accueilSale() {
  const v = RECETTES.find((r) => r.id === (ACCUEIL.vedette || 'couscous-sept-legumes')) || recettesDe('sale')[0];
  const mois = new Date().getMonth() + 1;
  const saison = recettesDe().filter((r) => platDeSaison(r, mois) && !aEviter(r).length).map((r) => [hasard(`${aujourdhui()}s${r.id}`), r]).sort((a, b) => a[0] - b[0]).slice(0, 8).map((x) => x[1]);
  return `<div class="devanture"><div class="auvent" aria-hidden="true"></div>
    <div class="page large"><div class="accueil-haut">
      <div>
        <p class="salut">${texteAccueil('surtitre')}</p>
        <h1>${texteAccueil('titre1')} <em>${texteAccueil('titre2')}</em></h1>
        <p class="intro">${texteAccueil('intro')}</p>
      </div>
      ${surpriseDuJour()}
    </div></div></div>
  <div class="page large accueil">
    ${reprises()}
    <section class="section">${rayons()}</section>
    <nav class="etals" aria-label="${esc(t('outils'))}">
      ${etal('#/cesoir', '', 'marmites', t('nav.cesoir'), t('etal.cesoir'))}
      ${etal('#/frigo', 't-herbe', 'frigo', t('outilFrigo'), t('etal.frigo'), etat.frigo.length)}
      ${etal('#/courses', 't-zeste', 'panier', t('outilCourses'), t('etal.courses'), aAcheter())}
      ${etal('#/orchestre', 't-prune', 'cloche', t('orch.titre'), t('etal.orchestre'))}
    </nav>
    ${reglage()}
    ${chercheur()}
    ${vedette(v, t('edition.vedette'))}
    <section class="section"><div class="section-tete"><h2>${esc(t('horizon.titre'))}</h2></div><div id="horizons">${horizons()}</div></section>
    ${defiEtAstuce()}
    ${bandeauRamadan()}
    <section class="bande herbe">
      <div class="section-tete"><h2>${esc(t('saison.titre', { mois: new Date().toLocaleDateString(locale(), { month: 'long' }) }))}</h2><a href="#/outils/saison">${esc(t('saison.lien'))}</a></div>
      <div class="produits">${enSaison(mois).map((p) => `<span>${dessin(p[1])}${esc(tl(p[2]))}</span>`).join('')}</div>
      <div class="defile">${saison.map((r) => carte(r)).join('')}</div>
    </section>
    <section class="section">${ecole()}</section>
    ${finDePage()}
  </div>`;
}

/* ---------- Benna sucré : la vitrine ---------- */

const GRANDS = ['fraisier', 'foret-noire', 'paris-brest', 'pavlova', 'baklawa', 'tres-leches', 'millefeuille', 'croissant'];

function accueilSucre() {
  const semaine = Math.floor(Date.now() / (7 * 86400000));
  const grand = PAR_ID[GRANDS[semaine % GRANDS.length]];
  return `<div class="devanture"><div class="nappage" aria-hidden="true"></div>
    <div class="page large"><div class="accueil-haut">
      <div>
        <p class="salut">${esc(t('sucre.surtitre'))}</p>
        <h1>${esc(t('sucre.titre1'))} <em>${esc(t('sucre.titre2'))}</em></h1>
        <p class="intro">${esc(t('sucre.intro'))}</p>
      </div>
      ${surpriseDuJour()}
    </div></div></div>
  <div class="page large accueil">
    ${reprises()}
    <section class="section comptoir"><h2>${esc(t('sucre.vitrine'))}</h2>${rayons()}</section>
    <nav class="etals" aria-label="${esc(t('outils'))}">
      ${etal('#/cesoir', '', 'cupcake', t('envie.titre'), t('etal.envie'))}
      ${etal('#/outils/convertir', 't-herbe', 'fouet', t('etal.balance'), t('etal.balance.x'))}
      ${etal('#/apprendre/sos', 't-zeste', 'part', t('etal.sos'), t('etal.sos.x'))}
      ${etal('#/courses', 't-prune', 'panier', t('outilCourses'), t('etal.courses'), aAcheter())}
    </nav>
    ${reglage()}
    ${chercheur()}
    ${vedette(grand, t('sucre.grand'))}
    <section class="section"><div class="section-tete"><h2>${esc(t('horizon.titre'))}</h2></div><div id="horizons">${horizons()}</div></section>
    <section class="bande ecole">${ecole()}</section>
    ${defiEtAstuce()}
    ${bandeauRamadan()}
    ${finDePage()}
  </div>`;
}

export function accueil(m) {
  if (accueilFiltres.m !== m) Object.assign(accueilFiltres, { m, q: '', theme: '' });
  return m === 'sucre' ? accueilSucre() : accueilSale();
}

/* ---------- Actions ---------- */

function devoiler() {
  const r = platDuJour();
  const el = document.getElementById('cloche');
  if (!el) return;
  etatSurprise().ouverte = true;
  sauver();
  el.classList.add('ouverte');
  el.setAttribute('aria-label', tl(r.t));
  document.getElementById('carton').innerHTML = carton(r);
}

export const actions = {
  ouvrirCloche(el, e, app) {
    const x = etatSurprise();
    if (x.ouverte && x.jour === aujourdhui()) app.aller(`#/r/${x.id}`);
    else devoiler();
  },
  autrePlat() {
    const x = etatSurprise();
    if (x.n >= CHANGEMENTS) return;
    const el = document.getElementById('cloche');
    el.classList.remove('ouverte');
    Object.assign(x, { n: x.n + 1, id: null });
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
  horizon(el) {
    horizonChoisi = el.dataset.h;
    document.getElementById('horizons').innerHTML = horizons();
    document.querySelector(`#horizons [data-h="${horizonChoisi}"]`)?.focus({ preventScroll: true });
  },
};

export const saisies = {
  accueilRecherche(el) {
    accueilFiltres.q = el.value;
    document.getElementById('accueil-resultats').innerHTML = selectionAccueil();
  },
};

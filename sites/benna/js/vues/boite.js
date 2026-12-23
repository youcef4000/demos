// Boîte à outils : convertisseur, minuteurs, quantités par personne, restes, saison, four.

import { t, tl, lang } from '../i18n.js';
import { etat } from '../etat.js';
import { INGREDIENTS, PAR_ID } from '../data/index.js';
import { ico, esc, entete, nomIngredient, unite, carte } from '../ui.js';
import { enGrammes, enMl, fraction, VERRE, CUP, TASSE_CA } from '../core.js';
import { dessin } from '../dessins.js';
import { PRODUITS } from '../saison.js';
import { lancer, autresMinuteurs, tic } from '../minuteurs.js';

const OUTILS = [['convertir', 'miel'], ['minuteurs', 'oeuf'], ['quantites', 'marmites'], ['restes', 'pain'], ['saison', 'potiron'], ['four', 'toque']];
const nombre = (n, d = 1) => new Intl.NumberFormat(lang() === 'ar' ? 'ar-DZ-u-nu-latn' : lang(), { maximumFractionDigits: n < 10 ? d : 0 }).format(n);

/* ---------- Convertisseur ---------- */

const conv = { id: 'farine', q: 250, u: 'g' };
const convertibles = Object.values(INGREDIENTS).filter((i) => i.d > 0 && !['confiture'].includes(i.id));
const tasse = () => (etat.region === 'ca' ? TASSE_CA : CUP);
const enVolume = { verre: () => VERRE, cup: tasse };

function mesures() {
  const ing = INGREDIENTS[conv.id];
  const q = Number(conv.q) || 0;
  const [quantite, u] = enVolume[conv.u] ? [q * enVolume[conv.u](), 'ml'] : [q, conv.u];
  return { g: enGrammes(ing, quantite, u), ml: enMl(ing, quantite, u) };
}

function resultatConversion() {
  const { g, ml } = mesures();
  if (!(ml > 0)) return '';
  const cs = ml / 15;
  const cc = ml / 5;
  const lignes = [
    [`${nombre(g)} g`, t('conv.poids')],
    [ml >= 1000 ? `${nombre(ml / 1000, 2)} l` : `${nombre(ml)} ml`, t('conv.volume')],
    ml >= VERRE / 5 ? [`${fraction(ml / VERRE)} ${unite('verre', ml / VERRE)}`, t('conv.verre')] : null,
    ml >= tasse() / 5 ? [`${fraction(ml / tasse())} ${unite('cup', ml / tasse())}`, t('conv.cup', { n: tasse() })] : null,
    cs >= 0.9 && cs <= 24 ? [`${fraction(cs)} ${unite('cs', cs)}`, t('conv.cs')] : null,
    cc <= 12 ? [`${fraction(cc)} ${unite('cc', cc)}`, t('conv.cc')] : null,
  ].filter(Boolean);
  return `<ul class="resultats-conversion">${lignes.map(([b, x]) => `<li><b>${esc(b)}</b><small>${esc(x)}</small></li>`).join('')}</ul>`;
}

const convertir = () => `<p class="intro">${esc(t('conv.intro'))}</p>
  <label class="champ large"><span>${esc(t('conv.ingredient'))}</span><select data-s="conv" data-k="id">${[...convertibles].sort((a, b) => nomIngredient(a.id).localeCompare(nomIngredient(b.id), lang())).map((i) => `<option value="${i.id}" ${i.id === conv.id ? 'selected' : ''}>${esc(nomIngredient(i.id))}</option>`).join('')}</select></label>
  <div class="champs"><label class="champ"><span>${esc(t('conv.quantite'))}</span><input type="number" inputmode="decimal" min="0" step="any" value="${esc(conv.q)}" data-s="conv" data-k="q"></label>
  <label class="champ"><span>${esc(t('conv.unite'))}</span><select data-s="conv" data-k="u">${['g', 'ml', 'verre', 'cup', 'cs', 'cc'].map((u) => `<option value="${u}" ${u === conv.u ? 'selected' : ''}>${esc(unite(u))}</option>`).join('')}</select></label></div>
  <div id="conversion" aria-live="polite">${resultatConversion()}</div>
  <p class="note">${esc(t('noteVerre'))}</p>`;

/* ---------- Minuteurs rapides ---------- */

const RAPIDES = [['coque', 3], ['mollet', 6], ['dur', 10], ['the', 5], ['pates', 10], ['riz', 12], ['repos', 30], ['levee', 60]];

const minuteurs = () => `<p class="intro">${esc(t('mt.intro'))}</p>
  ${autresMinuteurs(null) ? `<div class="choix-liste">${autresMinuteurs(null)}</div>` : ''}
  <div class="minutes bloc">${RAPIDES.map(([id, m]) => `<button data-a="minuteurRapide" data-id="${id}" data-min="${m}"><b>${m} ${esc(t('min'))}</b>${esc(t(`mt.${id}`))}</button>`).join('')}</div>
  <p class="label">${esc(t('mt.libre'))}</p>
  <div class="ajout"><input type="number" id="minutes-libres" min="1" max="600" inputmode="numeric" value="15" aria-label="${esc(t('mt.minutes'))}" data-entree="minuteurLibre"><button class="bouton" data-a="minuteurLibre">${ico('minuteur')}${esc(t('lancerMinuteur'))}</button></div>`;

/* ---------- Quantités par personne ---------- */

const PAR_PERSONNE = [['pates', 100, 'g'], ['riz', 70, 'g'], ['couscous', 90, 'g'], ['secs', 70, 'g'], ['viande', 150, 'g'], ['viandeos', 220, 'g'], ['poisson', 250, 'g'], ['legumes', 250, 'g'], ['patates', 200, 'g'], ['soupe', 300, 'ml'], ['gateaux', 3, 'pc'], ['the', 150, 'ml']];
let convives = null;

const quantites = () => {
  const n = convives || etat.foyer.n || 4;
  const total = (q, u) => (u === 'pc' ? nombre(q * n) : q * n >= 1000 ? `${nombre((q * n) / 1000, 2)} ${u === 'g' ? 'kg' : 'l'}` : `${nombre(q * n)} ${u}`);
  return `<p class="intro">${esc(t('qp.intro'))}</p>
  <div class="plan-reglage"><span>${ico('parts')}${esc(t('personnes'))}</span><div class="pas"><button class="rond" data-a="convives" data-d="-1" aria-label="${esc(t('moins'))}">${ico('moins')}</button><output><b>${n}</b></output><button class="rond" data-a="convives" data-d="1" aria-label="${esc(t('plus'))}">${ico('plus')}</button></div></div>
  <table class="tableau"><thead><tr><th></th><th>${esc(t('qp.un'))}</th><th>${esc(t('qp.tous', { n }))}</th></tr></thead>
  <tbody>${PAR_PERSONNE.map(([id, q, u]) => `<tr><td>${esc(t(`qp.${id}`))}</td><td>${q}${u === 'pc' ? '' : ` ${u}`}</td><td>${total(q, u)}</td></tr>`).join('')}</tbody></table>`;
};

/* ---------- Restes ---------- */

const RESTES = [['pain', 'pain', ['pain-perdu']], ['couscous', 'ble', ['mesfouf']], ['riz', 'marmites', ['riz-cantonais']], ['poulet', 'cloche', ['tacos-poulet', 'bourek-viande']], ['legumes', 'carotte', ['veloute-potiron', 'chorba-frik']], ['patates', 'oeuf', ['tortilla']], ['herbes', 'basilic', ['taboule']], ['dattes', 'datte', ['smoothie-dattes', 'bradj']]];

const restes = () => `<p class="intro">${esc(t('rs.intro'))}</p>${RESTES.map(([id, image, ids]) => `<section class="bloc"><div class="astuce">${dessin(image)}<div><h2>${esc(t(`rs.${id}`))}</h2><p>${esc(t(`rs.${id}.x`))}</p></div></div>
  <div class="defile">${ids.map((x) => PAR_ID[x]).filter((r) => r && !r.archive).map((r) => carte(r)).join('')}</div></section>`).join('')}`;

/* ---------- Saison ---------- */

const saison = () => {
  const ici = new Date().getMonth() + 1;
  const mois = Array.from({ length: 12 }, (_, i) => i + 1);
  const noms = (liste) => liste.map((m) => new Date(2027, m - 1, 1).toLocaleDateString(lang() === 'ar' ? 'ar-DZ' : lang(), { month: 'long' })).join(', ');
  return `<p class="intro">${esc(t('saison.texte'))}</p><ul class="saison">${[...PRODUITS].sort((a, b) => b[3].includes(ici) - a[3].includes(ici)).map(([, image, nom, m]) => `<li>${dessin(image)}<div><strong>${esc(tl(nom))}</strong>${m.includes(ici) ? ` <small class="etiquette">${esc(t('saison.maintenant'))}</small>` : ''}
    <div class="saison-mois" role="img" aria-label="${esc(noms(m))}">${mois.map((x) => `<i class="${m.includes(x) ? 'on' : ''} ${x === ici ? 'ici' : ''}"></i>`).join('')}</div></div></li>`).join('')}</ul>
    <a class="bouton large" href="#/explorer/saison">${esc(t('saison.recettes'))}</a>`;
};

/* ---------- Four ---------- */

const FOUR = [[1, 'levee'], [3, 'doux'], [5, 'biscuits'], [6, 'gateaux'], [7, 'gratins'], [8, 'pain'], [9, 'pizza']];
const four = () => `<p class="intro">${esc(t('four.intro'))}</p><table class="tableau"><thead><tr><th>${esc(t('four.usage'))}</th><th>${esc(t('four.th'))}</th><th>°C</th><th>°F</th></tr></thead>
  <tbody>${FOUR.map(([th, id]) => `<tr><td>${esc(t(`four.${id}`))}</td><td>${th}</td><td>${th * 30}</td><td>${Math.round((th * 54 + 32) / 5) * 5}</td></tr>`).join('')}</tbody></table>
  <p class="conseil">${ico('idee')}${esc(t('four.chaleur'))}</p>`;

/* ---------- Page ---------- */

const PAGES = { convertir, minuteurs, quantites, restes, saison, four };

export function boite(nom) {
  if (Object.hasOwn(PAGES, nom)) return `<div class="page">${entete(t(`boite.${nom}`))}${PAGES[nom]()}</div>`;
  return `<div class="page">${entete(t('boite.titre'))}<p class="intro">${esc(t('boite.texte'))}</p>
    <div class="outils-liste">${OUTILS.map(([id, image]) => `<a class="outil" href="#/outils/${id}">${dessin(image)}<strong>${esc(t(`boite.${id}`))}</strong><small>${esc(t(`boite.${id}.x`))}</small></a>`).join('')}
    <a class="outil" href="#/apprendre/sos">${dessin('piment')}<strong>${esc(t('outilSos'))}</strong><small>${esc(t('boite.sos.x'))}</small></a>
    <a class="outil" href="#/prix">${dessin('panier')}<strong>${esc(t('carnetPrix'))}</strong><small>${esc(t('boite.prix.x'))}</small></a>
    <a class="outil" href="#/plan/semaine">${dessin('carnet')}<strong>${esc(t('outilPlan'))}</strong><small>${esc(t('boite.plan.x'))}</small></a></div></div>`;
}

export const actions = {
  minuteurRapide(el, e, app) {
    lancer(`rapide:${el.dataset.id}`, t(`mt.${el.dataset.id}`), Number(el.dataset.min));
    app.rafraichir();
    tic();
  },
  minuteurLibre(el, e, app) {
    const m = Math.min(600, Math.max(1, Math.round(Number(document.getElementById('minutes-libres')?.value) || 0)));
    lancer(`libre:${Date.now()}`, `${m} ${t('min')}`, m);
    app.rafraichir();
    tic();
  },
  convives(el, e, app) {
    convives = Math.min(60, Math.max(1, (convives || etat.foyer.n || 4) + Number(el.dataset.d)));
    app.rafraichir();
  },
};

export const saisies = {
  conv(el) {
    conv[el.dataset.k] = el.value;
    document.getElementById('conversion').innerHTML = resultatConversion();
  },
};

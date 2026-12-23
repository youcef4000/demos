// Fiche recette, mode cuisine pas à pas, fiche d'un geste, carnet d'essais.

import { t, tl, lang } from '../i18n.js';
import { etat, sauver, appliquerRegion, REGIONS } from '../etat.js';
import { photoGeste, videoGeste } from '../data/editorial.js';
import { RECETTES, PAR_ID, GESTES, REMPLACEMENTS, SOS, REGIONS_DZ } from '../data/index.js';
import { ico, esc, duree, quantite, nomIngredient, prix, boutonDevise, pays, image, vignette, feuille, fermerFeuille, toast, partager, partagerImage, points, carte, reduirePhoto, date, vide, entete, nomsAllergenes } from '../ui.js';
import { lignes, coutRecette, UNITES_COMPTEES, facteurMoule, nutrition, compositionConnue, allergenes, besoins } from '../core.js';
import { ingredientsEtape } from '../etapes.js';
import { aEviter } from '../criteres.js';
import { celebrer } from '../progres.js';
import { horizon } from '../monde.js';
import { dessin } from '../dessins.js';
import { blocMinuteur, autresMinuteurs, quandCaSonne, tic } from '../minuteurs.js';
import { dessinerCarte } from '../carte.js';
import { blocSecret, lienRecette } from './famille.js';

// Recettes du catalogue et recettes personnelles, sous une même forme.
export function trouver(id) {
  if (Object.hasOwn(PAR_ID, id)) return PAR_ID[id];
  const p = etat.perso.find((x) => x.id === id);
  if (!p) return null;
  const trois = (s) => ({ fr: s, ar: s, en: s });
  return { ...p, perso: true, reg: null, t: trois(p.titre), d: trois(''), ing: [], steps: p.etapes.map(trois), tags: [], eq: [], diff: 1, prep: 0, cook: 0 };
}

// Le nombre choisi sur la fiche, sinon celui du foyer, sinon celui de la recette.
export const partsDe = (r) => etat.portions[r.id] || (r.per !== 'pcs' && etat.foyer.n) || r.serves;

export function ouvrirVersion(id, options) {
  if (!Object.hasOwn(PAR_ID, id)) return;
  const region = options.get('region');
  if (Object.hasOwn(REGIONS, region)) appliquerRegion(region, false); // un lien reçu ne change pas la monnaie
  const langue = options.get('lang');
  if (['fr', 'ar', 'en'].includes(langue)) etat.lang = langue;
  const mesure = options.get('mesure');
  if (['metric', 'maison', 'cups'].includes(mesure)) etat.mesure = mesure;
  const parts = Number(options.get('parts'));
  if (Number.isInteger(parts) && parts >= 1 && parts <= 60) etat.portions[id] = parts;
  sauver();
}

function versionUrl(r, guide = false) {
  const url = new URL(`recettes/${r.id}/`, document.baseURI);
  url.search = new URLSearchParams({
    parts: partsDe(r), lang: lang(), region: etat.region, mesure: etat.mesure,
    ...(guide ? { mode: 'guide' } : {}),
  });
  return url.href;
}

export function texteEtape(etape) {
  return tl(etape).replace(/(\d{2,3})\s*°\s*C/gi, (mesure, c) => {
    const f = Math.round((Number(c) * 9 / 5 + 32) / 5) * 5;
    return etat.region === 'ca' ? `${f} °F (${c} °C)` : `${c} °C (${f} °F)`;
  });
}

const conseilsParRecette = {
  'couscous-sept-legumes': 'couscous-colle', 'couscous-poulet': 'couscous-colle',
  'makrout': 'makrout-effrite', 'tajine-zitoune': 'sauce-liquide', 'kabsa': 'riz-colle',
};

function aideCuisine(r) {
  const conseil = SOS.find((item) => item.id === conseilsParRecette[r.id]);
  return conseil
    ? `<button class="bouton contour" data-a="sosCuisine" data-id="${conseil.id}">${ico('sos')}${esc(t('edition.sosTitre'))}</button>`
    : `<a class="bouton contour" href="#/apprendre/sos">${ico('sos')}${esc(t('edition.sosAction'))}</a>`;
}

// La photo d'une étape : celle de l'étape, sinon celle du plat (dernière étape, ou recette ajoutée sans photo).
export const photoEtape = (r, etape) => etape.photo || (etape.img ? `img/etapes/${etape.img}.webp` : r.photo || image(r));

const illustration = (r, etape, charge = '') => {
  if (etape.video) return `<video class="guide-illustre" src="${esc(etape.video)}" ${etape.photo ? `poster="${esc(etape.photo)}"` : ''} controls playsinline preload="metadata"></video>`;
  const photo = photoEtape(r, etape);
  return photo ? `<img class="guide-illustre" src="${esc(photo)}" width="640" height="480" ${charge} alt="${etape.vu ? esc(tl(etape.vu)) : ''}">` : '';
};

// Une phrase par ligne : on lit une action à la fois, même de loin.
const phrases = (texte) => {
  const liste = texte.split(/(?<=[.!?؟])\s+(?=\p{L}|«|“)/u).filter(Boolean);
  return liste.length > 1
    ? `<ol class="etape-texte actions" id="etape-texte">${liste.map((x) => `<li>${esc(x)} </li>`).join('')}</ol>`
    : `<p class="etape-texte" id="etape-texte">${esc(texte)}</p>`;
};

// Met à l’échelle une quantité en tête d’une ligne importée.
const FRACTIONS = { '¼': 1 / 4, '½': 1 / 2, '¾': 3 / 4, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': 1 / 8 };
const QUANTITE_LIBRE = /^\s*(?:(\d+)\s+(\d+)\s*\/\s*(\d+)|(\d+)\s*\/\s*(\d+)|(\d+)?\s*([¼½¾⅓⅔⅛])|(\d+(?:[.,]\d+)?))/;

function echelle(ligne, facteur) {
  if (facteur === 1) return ligne;
  const normalisee = ligne.replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x660));
  const trouve = normalisee.match(QUANTITE_LIBRE);
  if (!trouve) return ligne;
  const [quantite, entier, numerateur, diviseur, haut, bas, unite, glyphe, decimal] = trouve;
  let nombre;
  if (diviseur) nombre = Number(entier) + Number(numerateur) / Number(diviseur);
  else if (bas) nombre = Number(haut) / Number(bas);
  else if (glyphe) nombre = Number(unite || 0) + FRACTIONS[glyphe];
  else nombre = Number(decimal.replace(',', '.'));
  if (!Number.isFinite(nombre)) return ligne;
  const affiche = new Intl.NumberFormat(lang(), { maximumFractionDigits: 2, useGrouping: false }).format(nombre * facteur);
  return affiche + ligne.slice(quantite.length);
}

function listeIngredients(r, parts) {
  if (r.perso) return `<ul class="ingredients">${r.ingredients.map((l) => `<li><span>${esc(echelle(l, parts / r.serves))}</span></li>`).join('')}</ul>`;
  let html = '<ul class="ingredients">';
  for (const l of lignes(r, parts)) {
    if (l.groupe) {
      html += `</ul><h3 class="groupe">${esc(t(`grp.${l.groupe}`))}</h3><ul class="ingredients">`;
      continue;
    }
    const q = quantite(l.id, l.q, l.u);
    const compte = UNITES_COMPTEES.includes(l.u);
    const remplace = REMPLACEMENTS[l.id] ? `<button class="lien-ico" data-a="remplacer" data-id="${l.id}" aria-label="${esc(t('remplacerPar'))}">${ico('remplacer')}</button>` : '';
    html += `<li><span>${esc(nomIngredient(l.id, l.q || 1, compte && l.u === 'pc'))}${remplace}</span>
      <span class="qte">${q.principal ? `<b>${esc(q.principal)}</b>` : ''}${q.secondaire ? `<small>${esc(q.secondaire)}</small>` : ''}</span></li>`;
  }
  return `${html}</ul>`.replace('<ul class="ingredients"></ul>', '');
}

const segmentMesures = () => `<div class="segment" role="group" aria-label="${esc(t('mesures'))}">
  ${['metric', 'maison', 'cups'].map((m) => `<button data-a="mesure" data-m="${m}" class="${etat.mesure === m ? 'actif' : ''}" aria-pressed="${etat.mesure === m}">${esc(t(`mesure.${m}`))}</button>`).join('')}
</div>${etat.mesure === 'maison' ? `<p class="note">${esc(t('noteVerre'))}</p>` : ''}
  ${etat.mesure === 'cups' ? `<p class="note">${esc(t(etat.region === 'ca' ? 'edition.cupsNoteCA' : 'edition.cupsNote'))}</p>` : ''}`;

// Ce qu'il faut sortir pour cette étape, à la quantité choisie.
function doses(r, i, parts) {
  if (r.perso) return '';
  const liste = ingredientsEtape(r, i, parts).filter((x) => x.id !== 'sel');
  if (!liste.length) return '';
  return `<ul class="doses" aria-label="${esc(t('dosesEtape'))}">${liste
    .map((x) => {
      const q = x.q == null ? '' : quantite(x.id, x.q, x.u).principal;
      return `<li>${q ? `<b>${esc(q)}</b>` : ''}${esc(nomIngredient(x.id, x.q || 1, x.u === 'pc').toLocaleLowerCase(lang()))}${x.enTout && q ? ` <small>${esc(t('enPlusieursFois'))}</small>` : ''}</li>`;
    })
    .join('')}</ul>`;
}

function blocNutrition(r) {
  const n = nutrition(r);
  const contient = allergenes(r);
  if (!compositionConnue(r)) return contient.length ? `<p class="cout">${esc(t('contient', { liste: nomsAllergenes(contient) }))}</p>` : '';
  return `<section class="bloc"><h2>${esc(t('nutri.titre'))}</h2>
    <ul class="nutri">${[['kcal', n.kcal], ['prot', `${n.prot} g`], ['gluc', `${n.gluc} g`], ['lip', `${n.lip} g`]].map(([k, v]) => `<li><b>${v}</b><small>${esc(t(`nutri.${k}`))}</small></li>`).join('')}</ul>
    <p class="note">${esc(t(r.per === 'pcs' ? 'nutri.notePiece' : 'nutri.note'))}</p>
    <p class="cout">${esc(contient.length ? t('contient', { liste: nomsAllergenes(contient) }) : t('contientRien'))} <a href="#/reglages">${esc(t('eviter.regler'))}</a></p>
  </section>`;
}

// Ce qui complète le repas : accords choisis à la main, puis un choix automatique pour le reste.
const ACCORDS = {
  'couscous-sept-legumes': ['hmiss', 'the-menthe', 'makrout'], 'couscous-poulet': ['hmiss', 'the-menthe', 'mchewek'],
  'chorba-frik': ['bourek-viande', 'khobz-dar', 'kalb-el-louz'], 'bourek-viande': ['chorba-frik', 'tajine-zitoune', 'mhalbi'],
  rechta: ['hmiss', 'citronnade', 'griwech'], 'tajine-zitoune': ['chorba-frik', 'khobz-dar', 'mhalbi'],
  garantita: ['khobz-dar', 'citronnade'], mhadjeb: ['the-menthe', 'citronnade'], kesra: ['hmiss', 'chakchouka', 'the-menthe'],
  chakchouka: ['kesra', 'citronnade', 'sables-confiture'], chakhchoukha: ['hmiss', 'the-menthe', 'bradj'], mtewem: ['chorba-frik', 'khobz-dar', 'kalb-el-louz'],
  loubia: ['khobz-dar', 'hmiss', 'mouskoutchou'], adas: ['kesra', 'hmiss', 'mouskoutchou'], hmiss: ['kesra', 'sardines-dersa', 'citronnade'],
  'dolma-courgettes': ['chorba-frik', 'khobz-dar', 'mhalbi'], 'sardines-dersa': ['hmiss', 'khobz-dar', 'citronnade'], berkoukes: ['hmiss', 'the-menthe', 'bradj'],
  'khobz-dar': ['loubia', 'chorba-frik', 'hmiss'], mesfouf: ['the-menthe', 'smoothie-dattes'], 'lham-lahlou': ['chorba-frik', 'bourek-viande', 'khobz-dar'],
  harira: ['brik-oeuf', 'msemen', 'smoothie-dattes'], 'brik-oeuf': ['harira', 'tajine-zitoune', 'mhalbi'], houmous: ['falafel', 'taboule', 'citronnade'],
  falafel: ['houmous', 'taboule', 'citronnade'], kabsa: ['taboule', 'houmous', 'mhalbi'], taboule: ['shawarma', 'houmous', 'baklawa'],
  shawarma: ['houmous', 'taboule', 'citronnade'], lahmacun: ['taboule', 'citronnade', 'baklawa'], moussaka: ['taboule', 'khobz-dar', 'baklawa'],
  'pizza-margherita': ['tiramisu', 'citronnade'], lasagnes: ['tiramisu', 'citronnade'], tortilla: ['chakchouka', 'khobz-dar', 'creme-caramel'],
  paella: ['tortilla', 'citronnade', 'creme-caramel'], 'gratin-dauphinois': ['veloute-potiron', 'fondant-chocolat'], 'veloute-potiron': ['khobz-dar', 'gratin-dauphinois', 'creme-caramel'],
  'butter-chicken': ['smoothie-dattes', 'brigadeiros'], burger: ['citronnade', 'brownie', 'cookies'], 'tacos-poulet': ['citronnade', 'brownie'],
  yassa: ['citronnade', 'smoothie-dattes'], jollof: ['citronnade', 'mouskoutchou'],
  'pad-thai': ['maki', 'citronnade'], 'nouilles-sautees': ['maki', 'citronnade'], 'riz-cantonais': ['poulet-coreen', 'citronnade'], 'poulet-coreen': ['riz-cantonais', 'citronnade'], maki: ['nouilles-sautees', 'cheesecake'],
};
// Sans accord particulier, une recette salée appelle un accompagnement et un dessert du même coin du monde.
const PAR_HORIZON = {
  orient: ['taboule', 'khobz-dar', 'basboussa'], occident: ['salade-cesar', 'baguette-maison', 'creme-brulee'],
  asie: ['samoussas', 'mango-sticky-rice', 'mochi'], afrique: ['citronnade', 'mouskoutchou'],
};
export function accords(r) {
  if (r.perso || r.cat === 'base') return [];
  const ids = ACCORDS[r.id] || (r.cat === 'boisson' ? ['makrout', 'baghrir', 'madeleines'] : r.kind === 'sucre' ? ['the-menthe', 'citronnade'] : PAR_HORIZON[horizon(r)] || []);
  return ids.filter((id) => id !== r.id).map(trouver).filter((x) => x && !x.archive && !aEviter(x).length);
}

export function recette(id) {
  const r = trouver(id);
  if (!r) return vide('cloche', t('introuvable'), t('introuvableTexte'), `<a class="bouton" href="#/explorer">${esc(t('nav.explorer'))}</a>`);
  const parts = partsDe(r);
  const fav = etat.favoris.includes(r.id);
  const dernier = [...etat.journal].reverse().find((j) => j.id === r.id);
  const evite = aEviter(r);
  const avec = accords(r);
  const total = r.perso ? 0 : coutRecette(r, parts, etat.devise, etat.prix);
  const avancer = (etat.progression[r.id] || 0) > 0 ? 'edition.reprendre' : 'cuisinerPasAPas';
  const reperes = r.perso
    ? ''
    : `<ul class="reperes">
      <li>${ico('horloge')}<b>${duree(r.prep)}</b><small>${esc(t('prep'))}</small></li>
      ${r.cook ? `<li>${ico('marmite')}<b>${duree(r.cook)}</b><small>${esc(t('cuisson'))}</small></li>` : ''}
      ${r.rest ? `<li>${ico('minuteur')}<b>${duree(r.rest)}</b><small>${esc(t('repos'))}</small></li>` : ''}
      <li>${points(r.diff)}<b>${esc(t(`diff.${r.diff}`))}</b><small>${esc(t('difficulte'))}</small></li>
      <li class="prix">${ico('prix')}<b>${prix(total / parts)}</b><small>${esc(t(r.per === 'pcs' ? 'parPiece' : 'parPart'))}</small>${boutonDevise()}</li>
    </ul>`;
  const etapes = r.steps
    .map(
      (s, i) => `<li>
      <span class="num">${i + 1}</span>
      <div>
        <p>${esc(texteEtape(s))}</p>
        ${doses(r, i, parts)}
        ${illustration(r, s, 'loading="lazy"')}
        <p class="etape-plus">
          ${s.m ? `<span class="pastille">${ico('minuteur')}${duree(s.m)}</span>` : ''}
          ${s.g ? `<button class="pastille bouton-pastille" data-a="geste" data-id="${s.g}">${ico('video')}${esc(tl(GESTES.find((g) => g.id === s.g).t))}</button>` : ''}
        </p>
        ${s.tip ? `<p class="conseil">${ico('idee')}${esc(tl(s.tip))}</p>` : ''}
      </div>
    </li>`,
    )
    .join('');
  return `<div class="page recette">
    <div class="photo">
      ${vignette(r, 'grande')}
      <div class="photo-barre">
        <button class="rond" data-a="retour" aria-label="${esc(t('retour'))}">${ico('retour', 'dir')}</button>
        <span>
          <button class="rond" data-a="partagerRecette" data-id="${r.id}" aria-label="${esc(t('partager'))}">${ico('partager')}</button>
          <button class="rond fav ${fav ? 'actif' : ''}" data-a="favori" data-id="${r.id}" aria-pressed="${fav}" aria-label="${esc(t('favori'))}">${ico('coeur')}</button>
        </span>
      </div>
    </div>
    <div class="fiche">
      <p class="sur">${r.perso ? esc(r.de ? t('deQui', { nom: r.de }) : t('maRecette')) : `<a href="#/explorer/pays-${r.c}">${pays(r.c)}</a>${r.reg ? ` · <a href="#/explorer/region-${r.reg}">${esc(tl(REGIONS_DZ[r.reg]))}</a>` : ''} · ${esc(t(`cat.${r.cat}`))}`}</p>
      <h1>${esc(tl(r.t))}</h1>
      ${tl(r.d) ? `<p class="desc">${esc(tl(r.d))}</p>` : ''}
      ${r.lien ? `<p><a class="bouton contour" href="${esc(r.lien)}" target="_blank" rel="noopener noreferrer">${ico('lien')}${esc(t('videoOrigine'))}</a></p>` : ''}
      ${evite.length ? `<p class="alerte">${ico('info')}<span>${esc(t('eviter.alerte', { liste: nomsAllergenes(evite) }))}</span></p>` : ''}
      ${reperes}
      ${r.video ? `<section class="bloc"><h2>${esc(t('edition.videoRecette'))}</h2><video class="guide-illustre" src="${esc(r.video)}" controls playsinline preload="none"></video></section>` : ''}
      <div class="fiche-actions">
        ${r.perso ? '' : `<button class="bouton contour" data-a="ajouterCourses" data-id="${r.id}">${ico('panier')}${esc(t('courses.ajout'))}</button>`}
        <button class="bouton contour" data-a="partagerRecette" data-id="${r.id}">${ico('partager')}${esc(t('partager'))}</button>
        <button class="bouton contour" data-a="imprimer">${ico('imprimer')}${esc(t('imprimer'))}</button>
        ${r.perso ? `<a class="bouton contour" href="#/mes-recettes/${r.id}">${ico('crayon')}${esc(t('modifier'))}</a>` : ''}
      </div>
      ${dernier ? `<aside class="souvenir"><strong>${esc(t('derniereFois'))} · ${'★'.repeat(dernier.etoiles || 0)}</strong>${dernier.note ? `<p>${esc(dernier.note)}</p>` : ''}</aside>` : ''}
      <section class="bloc">
        <div class="bloc-tete">
          <h2>${esc(t('ingredients'))}</h2>
          <div class="pas" role="group" aria-label="${esc(t(r.per === 'pcs' ? 'pieces' : 'personnes'))}">
            <button class="rond" data-a="portion" data-id="${r.id}" data-d="-1" aria-label="${esc(t('moins'))}">${ico('moins')}</button>
            <output><b>${parts}</b><small>${esc(t(r.per === 'pcs' ? 'pieces' : 'personnes'))}</small></output>
            <button class="rond" data-a="portion" data-id="${r.id}" data-d="1" aria-label="${esc(t('plus'))}">${ico('plus')}</button>
          </div>
        </div>
        ${r.perso ? '' : segmentMesures()}
        ${r.moule ? `<button class="bouton contour bouton-moule" data-a="ouvrirMoule" data-id="${r.id}">${ico('mesure')}${esc(t('edition.moule'))}</button>` : ''}
        ${listeIngredients(r, parts)}
        ${!r.perso && lignes(r, parts).some(({ id, q }) => id === 'oeuf' && !Number.isInteger(q)) ? `<p class="note">${esc(t('edition.portionsNote'))}</p>` : ''}
        ${r.perso ? '' : `<p class="cout">${esc(t(r.per === 'pcs' ? 'coutEstimePiece' : 'coutEstime', { total: prix(total), part: prix(total / parts) }))} <a href="#/prix">${esc(t('modifierPrix'))}</a></p>`}
      </section>
      ${r.eq.length ? `<section class="bloc"><h2>${esc(t('materiel'))}</h2><p class="puces fixes">${r.eq.map((e) => `<span class="puce">${esc(t(`eq.${e}`))}</span>`).join('')}</p></section>` : ''}
      <section class="bloc">
        <h2>${esc(t('preparation'))}</h2>
        <ol class="etapes">${etapes}</ol>
      </section>
      <button class="bouton herbe large" data-a="fait" data-id="${r.id}">${ico('ok')}${esc(t('jeLaiFait'))}</button>
      ${blocSecret(r)}
      ${r.perso ? '' : blocNutrition(r)}
      ${avec.length ? `<section class="bloc accords"><h2>${esc(t('accords.titre'))}</h2><div class="defile">${avec.map((x) => carte(x)).join('')}</div>
        <button class="bouton contour large" data-a="orchestrerAvec" data-ids="${[r, ...avec].filter((x) => x.cat !== 'boisson').map((x) => x.id).join(',')}">${ico('marmite')}${esc(t('accords.orchestre'))}</button></section>` : ''}
    </div>
    <div class="barre-action"><a class="bouton large" href="#/cuisine/${r.id}">${ico('lecture')}${esc(t(avancer))}</a></div>
  </div>`;
}

function ficheMoule(r) {
  return `<h2>${esc(t('edition.moule'))}</h2><p>${esc(t('edition.mouleDetail', { n: r.moule }))}</p>
    <div id="moule-form" data-id="${r.id}" class="moule-form">
      <select id="moule-forme" data-s="moule" aria-label="${esc(t('edition.moule'))}"><option value="rond">${esc(t('edition.mouleRond'))}</option><option value="rectangle">${esc(t('edition.mouleRectangle'))}</option></select>
      <label class="champ"><span id="moule-label">${esc(t('edition.mouleDiametre'))}</span><input data-s="moule" id="moule-dimension" type="number" min="8" max="60" step=".5" value="${r.moule}"></label>
      <label class="champ" id="moule-autre" hidden><span>${esc(t('edition.mouleLargeur'))}</span><input data-s="moule" id="moule-largeur" type="number" min="8" max="60" step=".5" value="${r.moule}"></label>
    </div><div id="moule-resultats"></div><p class="note">${esc(t('edition.mouleCuisson'))}</p>`;
}

function mettreAJourMoule() {
  const r = trouver(document.getElementById('moule-form').dataset.id);
  const forme = document.getElementById('moule-forme').value;
  const rectangle = forme === 'rectangle';
  document.getElementById('moule-autre').hidden = !rectangle;
  document.getElementById('moule-label').textContent = t(rectangle ? 'edition.mouleLongueur' : 'edition.mouleDiametre');
  const f = facteurMoule(r.moule, forme, document.getElementById('moule-dimension').value, document.getElementById('moule-largeur').value);
  const resultat = document.getElementById('moule-resultats');
  const n = new Intl.NumberFormat(lang(), { maximumFractionDigits: 2 }).format(f);
  resultat.innerHTML = f
    ? `<p class="pastille" aria-live="polite">${esc(t('edition.mouleCoefficient', { n }))}</p>
      ${listeIngredients(r, r.serves * f)}
      ${r.ing.some(([id, q]) => id === 'oeuf' && !Number.isInteger(q * f)) ? `<p class="note">${esc(t('edition.portionsNote'))}</p>` : ''}`
    : '';
}

export const saisies = { moule: mettreAJourMoule };

/* ---------- Geste ---------- */

function ficheGeste(g) {
  const avec = RECETTES.filter((r) => r.steps.some((s) => s.g === g.id));
  return `<div class="geste-fiche">
    ${media(g)}
    <h2>${esc(tl(g.t))}</h2>
    ${videoGeste(g) ? `<p class="note">${esc(t('gesteDemo'))}</p>` : ''}
    <ol class="reperes-geste">${g.pts.map((p) => `<li>${esc(tl(p))}</li>`).join('')}</ol>
    ${avec.length ? `<h3>${esc(t('recettesAvecGeste'))}</h3><p class="puces fixes">${avec.map((r) => `<a class="puce" href="#/r/${r.id}" data-a="fermerFeuille">${esc(tl(r.t))}</a>`).join('')}</p>` : ''}
  </div>`;
}

export const media = (g, classe = '') =>
  videoGeste(g)
    ? `<video class="boucle ${classe}" src="${esc(videoGeste(g))}" poster="${esc(photoGeste(g))}" autoplay loop muted playsinline preload="metadata"></video>`
    : `<img class="boucle ${classe}" src="${esc(photoGeste(g))}" alt="" loading="lazy">`;

export function ouvrirGeste(id) {
  const g = GESTES.find((x) => x.id === id);
  if (!g) return;
  if (!etat.gestesVus.includes(id)) {
    etat.gestesVus.push(id);
    sauver();
  }
  feuille(ficheGeste(g));
}

/* ---------- Carnet d'essais ---------- */

let brouillon = { etoiles: 0, photo: null };

// Produits frais du frigo que cette recette vient d'utiliser.
const sortisDuFrigo = (r) => (r.perso ? [] : besoins(r).filter((id) => etat.frigo.includes(id) || etat.presse.includes(id)));

function formulaireCarnet(id) {
  const frais = sortisDuFrigo(trouver(id));
  return `<div class="carnet-form" data-id="${id}">
    <p class="label">${esc(t('votreNote'))}</p>
    <div class="etoiles" role="group" aria-label="${esc(t('votreNote'))}">
      ${[1, 2, 3, 4, 5].map((n) => `<button data-a="etoile" data-n="${n}" class="${n <= brouillon.etoiles ? 'actif' : ''}" aria-label="${n}/5" aria-pressed="${n <= brouillon.etoiles}">${ico('etoile')}</button>`).join('')}
    </div>
    <label class="label" for="note-carnet">${esc(t('noteLibre'))}</label>
    <textarea id="note-carnet" rows="3">${esc(brouillon.note || '')}</textarea>
    <label class="bouton contour photo-bouton">${ico('photo')}<span>${esc(t(brouillon.photo ? 'photoAjoutee' : 'ajouterPhoto'))}</span><input type="file" accept="image/*" data-c="photoCarnet" hidden></label>
    ${frais.length ? `<p class="label">${esc(t('frigo.apres'))}</p><div class="puces fixes" id="sortis">${frais.map((x) => `<button class="puce" data-a="sortir" data-id="${x}" aria-pressed="false">${esc(nomIngredient(x))}</button>`).join('')}</div>` : ''}
    <button class="bouton large" data-a="enregistrerCarnet" data-id="${id}">${esc(t('enregistrer'))}</button>
  </div>`;
}

/* ---------- Mode cuisine ---------- */

const cuisineEtat = { id: null, pas: 0, fini: false }; // l'étape affichée, lue dans l'adresse
let verrou = null;
let demandeVerrou = false;
let ecoute = null;

const LANGUES_VOIX = { fr: 'fr-FR', ar: 'ar-SA', en: 'en-US' };

function dire(texte) {
  if (!('speechSynthesis' in window)) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(texte);
  u.lang = LANGUES_VOIX[lang()];
  const voix = speechSynthesis.getVoices().find((v) => v.lang.toLowerCase().startsWith(lang()));
  if (voix) u.voice = voix;
  u.rate = 0.95;
  speechSynthesis.speak(u);
}

quandCaSonne((message) => {
  if (etat.voix) dire(message);
});

async function garderEcranAllume() {
  if (demandeVerrou || (verrou && !verrou.released) || !navigator.wakeLock) return;
  demandeVerrou = true;
  try {
    const obtenu = await navigator.wakeLock.request('screen');
    if (document.body.dataset.vue === 'cuisine') verrou = obtenu;
    else await obtenu.release();
  } catch {
    verrou = null;
  } finally {
    demandeVerrou = false;
  }
}

// Commandes vocales : « suivant », « retour », « répète », « minuteur ».
const MOTS = {
  suivant: ['suivant', 'suivante', 'next', 'التالي', 'التالية', 'بعد'],
  retour: ['retour', 'précédent', 'precedent', 'back', 'previous', 'السابق', 'رجوع', 'ارجع'],
  repete: ['répète', 'repete', 'répéter', 'repeat', 'again', 'أعد', 'اعد', 'كرر'],
  minuteur: ['minuteur', 'timer', 'مؤقت', 'المؤقت'],
};

function demarrerEcoute(app) {
  const Reco = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Reco) return false;
  ecoute = new Reco();
  ecoute.lang = LANGUES_VOIX[lang()];
  ecoute.continuous = true;
  ecoute.onresult = (e) => {
    const dit = e.results[e.results.length - 1][0].transcript.toLowerCase();
    const commande = Object.keys(MOTS).find((k) => MOTS[k].some((m) => dit.includes(m)));
    if (commande === 'suivant') actions.pasSuivant(null, null, app);
    else if (commande === 'retour') actions.pasPrecedent(null, null, app);
    else if (commande === 'repete') actions.lireEtape();
    else if (commande === 'minuteur') document.querySelector('.minuteur-lancer')?.click();
  };
  ecoute.onend = () => {
    if (ecoute) {
      try {
        ecoute.start();
      } catch {
        /* déjà relancée */
      }
    }
  };
  try {
    ecoute.start();
    return true;
  } catch {
    ecoute = null;
    return false;
  }
}

function arreterEcoute() {
  const e = ecoute;
  ecoute = null;
  try {
    e?.stop();
  } catch {
    /* déjà arrêtée */
  }
}

export function quitterCuisine() {
  verrou?.release?.().catch(() => {});
  verrou = null;
  arreterEcoute();
  window.speechSynthesis?.cancel();
}

// Chaque étape a son adresse : #/cuisine/<recette>/<n>, puis #/cuisine/<recette>/fin.
// Le bouton retour du téléphone revient donc à l'étape d'avant, y compris depuis l'écran de fin.
export const recetteDe = (arg) => String(arg).split('/')[0];
const adressePas = (id, pas) => `#/cuisine/${encodeURIComponent(id)}/${pas === FIN ? FIN : pas + 1}`;
const FIN = 'fin';

function allerAuPas(app, pas) {
  const { id } = cuisineEtat;
  if (cuisineEtat.fini) brouillon.note = document.getElementById('note-carnet')?.value || ''; // la note commencée est gardée
  const r = trouver(id);
  if (!r) return;
  const ici = cuisineEtat.fini ? FIN : cuisineEtat.pas;
  if (pas === ici) return;
  // Revenir d'une étape remonte dans l'historique quand c'est bien de là que l'on vient.
  if (history.state?.pasAvant === pas && history.state.recette === id) history.back();
  else {
    history.pushState({ recette: id, pasAvant: ici }, '', adressePas(id, pas));
    app.afficher();
  }
}

// Retient l'étape ouverte, pour reprendre plus tard au même endroit.
function retenir(id, pas) {
  const avant = etat.progression[id];
  if (pas > 0) etat.progression[id] = pas;
  else delete etat.progression[id];
  if (avant !== etat.progression[id]) sauver();
}

const petitePhoto = (r, s) => {
  const photo = photoEtape(r, s);
  return photo ? `<img src="${esc(photo)}" width="640" height="480" alt="" loading="lazy">` : `<span class="sans-photo">${ico('marmite')}</span>`;
};

const listeDesPas = (r) => `<ol class="tous-les-pas">${r.steps.map((s, k) => `<li><button data-a="allerPas" data-n="${k}" ${!cuisineEtat.fini && k === cuisineEtat.pas ? 'aria-current="step"' : ''}>${petitePhoto(r, s)}<span><small>${esc(t('etapeSeule', { n: k + 1 }))}</small>${esc(texteEtape(s))}</span></button></li>`).join('')}</ol>`;

export function cuisine(arg) {
  const [id, ou] = String(arg).split('/');
  const r = trouver(id);
  if (!r) return recette(id);
  const n = r.steps.length;
  const demande = Number(ou);
  const fini = ou === FIN;
  // Sans numéro d'étape, on reprend là où l'on s'était arrêté.
  const i = fini ? n - 1 : Math.max(0, Math.min(n - 1, Number.isInteger(demande) && demande > 0 ? demande - 1 : etat.progression[id] || 0));
  if (!fini && ou !== String(i + 1)) history.replaceState(history.state, '', adressePas(id, i));
  if (cuisineEtat.id !== id) brouillon = { etoiles: 0, photo: null };
  Object.assign(cuisineEtat, { id, pas: i, fini });
  garderEcranAllume();
  if (fini) {
    retenir(id, 0);
    return `<div class="cuisine fin">
      <header>
        <button class="rond" data-a="allerPas" data-n="${n - 1}" aria-label="${esc(t('derniereEtape'))}">${ico('retour', 'dir')}</button>
        <span class="espace"></span>
        <a class="rond" href="#/r/${r.id}" aria-label="${esc(t('fermer'))}">${ico('fermer')}</a>
      </header>
      <div class="scene">
        <div class="plat-fini">${vignette(r, 'grande')}</div>
        <h1>${esc(t('bravo'))}</h1>
        <p>${esc(t('bravoTexte'))}</p>
        <div class="revenir">
          <button class="bouton contour" data-a="allerPas" data-n="${n - 1}">${ico('retour', 'dir')}${esc(t('derniereEtape'))}</button>
          <button class="bouton contour" data-a="toutesEtapes">${ico('liste')}${esc(t('toutesEtapes'))}</button>
          <button class="bouton contour" data-a="recommencer">${ico('relancer')}${esc(t('recommencer'))}</button>
        </div>
        ${formulaireCarnet(r.id)}
        <a class="lien" href="#/r/${r.id}">${esc(t('plusTard'))}</a>
      </div>
    </div>`;
  }
  retenir(id, i);
  const s = r.steps[i];
  const g = s.g && GESTES.find((x) => x.id === s.g);
  const reco = 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
  return `<div class="cuisine">
    <header>
      <a class="rond" href="#/r/${r.id}" aria-label="${esc(t('fermer'))}">${ico('fermer')}</a>
      <nav class="progres" aria-label="${esc(t('etapeN', { n: i + 1, total: n }))}">${r.steps.map((_, k) => `<button class="${k <= i ? 'on' : ''}" data-a="allerPas" data-n="${k}" aria-label="${esc(t('etapeSeule', { n: k + 1 }))}" ${k === i ? 'aria-current="step"' : ''}><i></i></button>`).join('')}</nav>
      <button class="rond" data-a="ingredientsCuisine" data-id="${r.id}" aria-label="${esc(t('ingredients'))}">${ico('mesure')}</button>
      <button class="rond ${etat.voix ? 'actif' : ''}" data-a="voix" aria-pressed="${etat.voix}" aria-label="${esc(t('voix'))}">${ico('son')}</button>
      ${reco ? `<button class="rond ${ecoute ? 'actif' : ''}" data-a="micro" aria-pressed="${!!ecoute}" aria-label="${esc(t('commandeVocale'))}">${ico('micro')}</button>` : ''}
    </header>
    <div class="scene">
      ${illustration(r, s)}
      <div class="pas-titre">
        <p class="etape-n">${esc(t('etapeN', { n: i + 1, total: n }))}</p>
        <button class="lien" data-a="toutesEtapes">${ico('liste')}${esc(t('toutesEtapes'))}</button>
        <h1 class="cuisine-recette">${esc(tl(r.t))}</h1>
      </div>
      ${phrases(texteEtape(s))}
      ${s.vu ? `<p class="repere-visuel">${ico('ok')}<span><b>${esc(t('repereVisuel'))}</b> ${esc(tl(s.vu))}</span></p>` : ''}
      ${doses(r, i, partsDe(r))}
      ${s.tip ? `<p class="conseil">${ico('idee')}${esc(tl(s.tip))}</p>` : ''}
      ${g ? `<button class="geste-apercu" data-a="geste" data-id="${g.id}">${media(g)}<span>${ico('video')}<b>${esc(tl(g.t))}</b><small>${esc(t('voirGeste'))}</small></span></button>` : ''}
      <div class="cuisine-outils">${s.m ? blocMinuteur(`${r.id}:${i}`, tl(r.t), s.m) : ''}${aideCuisine(r)}</div>
      ${autresMinuteurs(`${r.id}:${i}`)}
    </div>
    <footer>
      <button class="bouton contour" data-a="pasPrecedent" ${i ? '' : 'disabled'}>${ico('retour', 'dir')}<span>${esc(t('precedent'))}</span></button>
      <button class="bouton" data-a="pasSuivant"><span>${esc(t(i === n - 1 ? 'terminer' : 'suivantEtape'))}</span>${ico(i === n - 1 ? 'ok' : 'suivant', 'dir')}</button>
    </footer>
  </div>`;
}

// Charge d'avance les photos des étapes à venir : la suivante est prête quand on passe, et une connexion
// qui coupe en pleine cuisine ne fait pas disparaître les images.
let prechargee = '';
function precharger(r, pas) {
  const charger = (s) => {
    const img = new Image();
    img.src = photoEtape(r, s) || '';
  };
  if (r.steps[pas + 1]) charger(r.steps[pas + 1]);
  if (prechargee === r.id) return;
  prechargee = r.id;
  setTimeout(() => { if (cuisineEtat.id === r.id) r.steps.forEach(charger); }, 1500);
}

// À appeler après l'affichage du mode cuisine : lecture de l'étape et remise à l'heure des minuteurs.
export function apresCuisine() {
  tic();
  const r = trouver(cuisineEtat.id);
  if (r && !cuisineEtat.fini) precharger(r, cuisineEtat.pas);
  if (etat.voix && !cuisineEtat.fini) actions.lireEtape();
}

/* ---------- Actions ---------- */

document.addEventListener('visibilitychange', () => {
  // Le téléphone relâche le verrou d'écran quand on change d'application : on le redemande au retour.
  if (!document.hidden && document.body.dataset.vue === 'cuisine') garderEcranAllume();
});

export const actions = {
  imprimer() {
    window.print();
  },
  sortir(el) {
    const oui = el.classList.toggle('actif');
    el.setAttribute('aria-pressed', String(oui));
  },
  async carteImage(el) {
    const { id, i } = el.dataset;
    const r = trouver(id);
    if (!r) return;
    el.disabled = true;
    try {
      const blob = await dessinerCarte(r, i == null || i === '' ? null : etat.journal[Number(i)]);
      await partagerImage(blob, `benna-${r.id}.jpg`, t(i ? 'carteTexte' : 'partagerTexte', { titre: tl(r.t) }));
    } finally {
      el.disabled = false;
    }
  },
  ouvrirMoule(el) {
    const r = trouver(el.dataset.id);
    if (!r?.moule) return;
    feuille(ficheMoule(r), { large: true });
    mettreAJourMoule();
  },
  favori(el, e, app) {
    const id = el.dataset.id;
    const i = etat.favoris.indexOf(id);
    if (i >= 0) etat.favoris.splice(i, 1);
    else etat.favoris.push(id);
    sauver();
    document.querySelectorAll(`.fav[data-id="${id}"]`).forEach((b) => {
      b.classList.toggle('actif', i < 0);
      b.setAttribute('aria-pressed', String(i < 0));
    });
    if (location.hash.startsWith('#/favoris')) app.rafraichir();
  },
  portion(el, e, app) {
    const r = trouver(el.dataset.id);
    const pas = r.per === 'pcs' && r.serves >= 12 ? Math.max(1, Math.round(r.serves / 4)) : 1;
    etat.portions[r.id] = Math.min(60, Math.max(1, partsDe(r) + Number(el.dataset.d) * pas));
    sauver();
    app.rafraichir();
    document.querySelector(`[data-a="portion"][data-d="${el.dataset.d}"]`)?.focus({ preventScroll: true });
  },
  ajouterCourses(el) {
    const r = trouver(el.dataset.id);
    const deja = etat.courses.find((c) => c.id === r.id);
    if (deja) deja.parts = partsDe(r);
    else etat.courses.push({ id: r.id, parts: partsDe(r) });
    sauver();
    toast(t('ajoute'));
  },
  remplacer(el) {
    const id = el.dataset.id;
    feuille(`<h2>${esc(t('remplacerPar'))}</h2><p class="sur">${esc(nomIngredient(id))}</p><p>${esc(tl(REMPLACEMENTS[id]))}</p>`);
  },
  geste(el) {
    ouvrirGeste(el.dataset.id);
  },
  partagerRecette(el) {
    const r = trouver(el.dataset.id);
    if (!r) return;
    if (r.perso) {
      const lien = lienRecette(r.id);
      feuille(`<h2>${esc(t('famille.envoyer'))}</h2><p>${esc(t(lien ? 'famille.envoyerTexte' : 'famille.tropLong'))}</p>
        <div class="partage-options">
          ${lien ? `<button class="bouton" data-a="envoyerFamille" data-id="${r.id}">${ico('partager')}${esc(t('famille.envoyerLien'))}</button>` : ''}
          <button class="bouton contour" data-a="envoyerTexte" data-id="${r.id}">${ico('message')}${esc(t('famille.envoyerEcrit'))}</button>
          <button class="bouton contour" data-a="carteImage" data-id="${r.id}">${ico('photo')}${esc(t('carteBouton'))}</button>
        </div>`);
      return;
    }
    feuille(`<h2>${esc(t('edition.partage'))}</h2><p>${esc(t('edition.partageTexte'))}</p>
      <div class="partage-options">
        ${['edition.lienFiche', 'edition.lienGuide'].map((cle, i) => `<button class="bouton contour" data-a="copierVersion" data-id="${r.id}" data-guide="${i}">${ico('lien')}${esc(t(cle))}</button>`).join('')}
        <button class="bouton contour" data-a="carteImage" data-id="${r.id}">${ico('photo')}${esc(t('carteBouton'))}</button>
        <input id="lien-version" class="partage-url" type="url" readonly dir="ltr" aria-label="${esc(t('edition.partage'))}" value="${esc(versionUrl(r))}">
      </div>`);
  },
  copierVersion(el) {
    const r = trouver(el.dataset.id);
    if (!r || r.perso) return;
    const url = versionUrl(r, el.dataset.guide === '1');
    const champ = document.getElementById('lien-version');
    champ.value = url;
    champ.focus();
    champ.select();
    if (!navigator.clipboard?.writeText) return;
    navigator.clipboard.writeText(url).then(() => toast(t('copie')), () => {});
  },
  sosCuisine(el) {
    const conseil = SOS.find((item) => item.id === el.dataset.id);
    if (conseil) feuille(`<h2>${esc(tl(conseil.t))}</h2><p class="conseil">${ico('sos')}${esc(tl(conseil.now))}</p><p>${esc(tl(conseil.next))}</p>`);
  },
  fait(el) {
    brouillon = { etoiles: 0, photo: null };
    feuille(`<h2>${esc(t('jeLaiFait'))}</h2>${formulaireCarnet(el.dataset.id)}`);
  },
  etoile(el) {
    brouillon.etoiles = Number(el.dataset.n);
    el.parentElement.querySelectorAll('button').forEach((b) => {
      const on = Number(b.dataset.n) <= brouillon.etoiles;
      b.classList.toggle('actif', on);
      b.setAttribute('aria-pressed', String(on));
    });
  },
  enregistrerCarnet(el, e, app) {
    const id = el.dataset.id;
    const note = document.getElementById('note-carnet')?.value.trim() || '';
    const r = trouver(id);
    const sortis = [...document.querySelectorAll('#sortis .actif')].map((x) => x.dataset.id);
    etat.frigo = etat.frigo.filter((x) => !sortis.includes(x));
    etat.presse = etat.presse.filter((x) => !sortis.includes(x));
    etat.journal.push({ id, date: new Date().toISOString(), etoiles: brouillon.etoiles, note, photo: brouillon.photo, parts: partsDe(r) });
    if (!sauver()) {
      // Stockage plein : on garde l'essai sans la photo.
      etat.journal[etat.journal.length - 1].photo = null;
      sauver();
      toast(t('photoTropLourde'));
    }
    const i = etat.journal.length - 1;
    brouillon = { etoiles: 0, photo: null };
    delete etat.progression[id];
    const { defi, nouvelles } = celebrer();
    sauver();
    fermerFeuille();
    if (location.hash.startsWith('#/cuisine/')) app.aller(`#/r/${id}`);
    else app.rafraichir();
    // Après le changement de page, qui referme les feuilles.
    setTimeout(() => feuille(`<div class="fete">
      ${defi || nouvelles.length ? `<div class="stickers">${nouvelles.map((b) => `<span class="sticker"><span>${dessin(b.dessin)}</span>${esc(t(`badge.${b.id}`))}</span>`).join('')}${defi ? `<span class="sticker"><span>${dessin(defi.dessin)}</span>${esc(t(`defi.${defi.id}`))}</span>` : ''}</div>` : dessin('toque', 'bravo')}
      <h2>${esc(t(defi ? 'fete.defi' : nouvelles.length ? 'fete.badge' : 'enregistre'))}</h2>
      <p>${esc(t('fete.texte'))}</p>
      <button class="bouton large" data-a="carteImage" data-id="${id}" data-i="${i}">${ico('photo')}${esc(t('carteBouton'))}</button>
      <a class="bouton contour large" href="#/cuisine/${id}/1" data-a="fermerFeuille">${ico('relancer')}${esc(t('refaire'))}</a>
      <a class="bouton contour large" href="#/moi" data-a="fermerFeuille">${esc(t('nav.moi'))}</a></div>`), 60);
  },
  pasSuivant(el, e, app) {
    const r = trouver(cuisineEtat.id);
    if (!r || cuisineEtat.fini) return;
    allerAuPas(app, cuisineEtat.pas >= r.steps.length - 1 ? FIN : cuisineEtat.pas + 1);
  },
  pasPrecedent(el, e, app) {
    if (cuisineEtat.fini) allerAuPas(app, cuisineEtat.pas); // de « Bravo » à la dernière étape
    else if (cuisineEtat.pas > 0) allerAuPas(app, cuisineEtat.pas - 1);
  },
  allerPas(el, e, app) {
    fermerFeuille();
    allerAuPas(app, Number(el.dataset.n));
  },
  toutesEtapes() {
    const r = trouver(cuisineEtat.id);
    if (r) feuille(`<h2>${esc(t('toutesEtapes'))}</h2>${listeDesPas(r)}<button class="bouton contour large" data-a="recommencer">${ico('relancer')}${esc(t('recommencer'))}</button>`);
  },
  recommencer(el, e, app) {
    fermerFeuille();
    allerAuPas(app, 0);
  },
  voix(el, e, app) {
    etat.voix = !etat.voix;
    sauver();
    if (!etat.voix) window.speechSynthesis?.cancel();
    toast(t(etat.voix ? 'voixOn' : 'voixOff'));
    app.rafraichir();
  },
  micro(el, e, app) {
    if (ecoute) {
      arreterEcoute();
      toast(t('microOff'));
    } else toast(t(demarrerEcoute(app) ? 'microOn' : 'microIndispo'));
    app.rafraichir();
  },
  lireEtape() {
    const el = document.getElementById('etape-texte');
    if (el) dire(el.textContent);
  },
  ingredientsCuisine(el) {
    const r = trouver(el.dataset.id);
    feuille(`<h2>${esc(t('ingredients'))}</h2>${listeIngredients(r, partsDe(r))}`);
  },
};

export const changements = {
  async photoCarnet(el) {
    const f = el.files?.[0];
    if (!f) return;
    brouillon.photo = await reduirePhoto(f);
    const libelle = el.parentElement.querySelector('span');
    if (libelle) libelle.textContent = t(brouillon.photo ? 'photoAjoutee' : 'ajouterPhoto');
  },
};

/* ---------- Favoris et carnet ---------- */

export function favoris() {
  const liste = etat.favoris.map(trouver).filter(Boolean);
  return `<div class="page">
    ${entete(t('mesFavoris'))}
    ${liste.length ? `<div class="grille">${liste.map((r) => carte(r)).join('')}</div>` : vide('fraise', t('aucunFavori'), t('aucunFavoriTexte'), `<a class="bouton" href="#/explorer">${esc(t('nav.explorer'))}</a>`)}
  </div>`;
}

export function carnet() {
  const liste = [...etat.journal].reverse();
  return `<div class="page">
    ${entete(t('monCarnet'))}
    ${
      liste.length
        ? `<ul class="carnet">${liste
            .map((j) => {
              const r = trouver(j.id);
              if (!r) return '';
              return `<li>
            ${j.photo ? `<img src="${j.photo}" alt="">` : vignette(r)}
            <div><a href="#/r/${r.id}"><strong>${esc(tl(r.t))}</strong></a>
            <p class="meta"><span>${esc(date(j.date))}</span><span class="etoiles-lues">${'★'.repeat(j.etoiles || 0)}</span></p>
            ${j.note ? `<p>${esc(j.note)}</p>` : ''}
            <button class="lien" data-a="carteImage" data-id="${r.id}" data-i="${etat.journal.indexOf(j)}">${esc(t('carteBouton'))}</button></div>
          </li>`;
            })
            .join('')}</ul>`
        : vide('carnet', t('carnetVide'), t('carnetVideTexte'), `<a class="bouton" href="#/explorer">${esc(t('nav.explorer'))}</a>`)
    }
  </div>`;
}

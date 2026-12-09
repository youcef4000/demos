// Fiche recette, mode cuisine pas à pas, fiche d'un geste, carnet d'essais.

import { t, tl, lang } from '../i18n.js';
import { etat, sauver, dejaCuisine, appliquerRegion, REGIONS } from '../etat.js';
import { photoGeste, videoGeste } from '../data/editorial.js';
import { RECETTES, PAR_ID, GESTES, REMPLACEMENTS, SOS } from '../data/index.js';
import { ico, esc, duree, quantite, nomIngredient, prix, pays, vignette, feuille, fermerFeuille, toast, partager, points, carte, reduirePhoto, date, vide } from '../ui.js';
import { lignes, coutRecette, UNITES_COMPTEES, facteurMoule } from '../core.js';

// Recettes du catalogue et recettes personnelles, sous une même forme.
export function trouver(id) {
  if (Object.hasOwn(PAR_ID, id)) return PAR_ID[id];
  const p = etat.perso.find((x) => x.id === id);
  if (!p) return null;
  const trois = (s) => ({ fr: s, ar: s, en: s });
  return { ...p, perso: true, t: trois(p.titre), d: trois(''), ing: [], steps: p.etapes.map(trois), tags: [], eq: [], diff: 1, prep: 0, cook: 0 };
}

const partsDe = (r) => etat.portions[r.id] || r.serves;

export function ouvrirVersion(id, options) {
  if (!Object.hasOwn(PAR_ID, id)) return;
  const region = options.get('region');
  if (Object.hasOwn(REGIONS, region)) appliquerRegion(region);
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

function texteEtape(etape) {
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

const illustration = (etape, charge = '') => {
  if (etape.video) return `<video class="guide-illustre" src="${esc(etape.video)}" ${etape.photo ? `poster="${esc(etape.photo)}"` : ''} controls playsinline preload="metadata"></video>`;
  const photo = etape.photo || (etape.img && `img/etapes/${etape.img}.webp`);
  return photo ? `<img class="guide-illustre" src="${esc(photo)}" width="762" height="506" ${charge} alt="">` : '';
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

export function recette(id) {
  const r = trouver(id);
  if (!r) return vide('chercher', t('introuvable'), t('introuvableTexte'), `<a class="bouton" href="#/explorer">${esc(t('nav.explorer'))}</a>`);
  const parts = partsDe(r);
  const fav = etat.favoris.includes(r.id);
  const dernier = [...etat.journal].reverse().find((j) => j.id === r.id);
  const total = r.perso ? 0 : coutRecette(r, parts, etat.devise, etat.prix);
  const avancer = (etat.progression[r.id] || 0) > 0 ? 'edition.reprendre' : 'cuisinerPasAPas';
  const reperes = r.perso
    ? ''
    : `<ul class="reperes">
      <li>${ico('horloge')}<b>${duree(r.prep)}</b><small>${esc(t('prep'))}</small></li>
      ${r.cook ? `<li>${ico('marmite')}<b>${duree(r.cook)}</b><small>${esc(t('cuisson'))}</small></li>` : ''}
      ${r.rest ? `<li>${ico('minuteur')}<b>${duree(r.rest)}</b><small>${esc(t('repos'))}</small></li>` : ''}
      <li>${points(r.diff)}<b>${esc(t(`diff.${r.diff}`))}</b><small>${esc(t('difficulte'))}</small></li>
      <li>${ico('prix')}<b>${prix(total / parts)}</b><small>${esc(t(r.per === 'pcs' ? 'parPiece' : 'parPart'))}</small></li>
    </ul>`;
  const etapes = r.steps
    .map(
      (s, i) => `<li>
      <span class="num">${i + 1}</span>
      <div>
        <p>${esc(texteEtape(s))}</p>
        ${illustration(s, 'loading="lazy"')}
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
      <p class="sur">${r.perso ? esc(t('maRecette')) : `${pays(r.c)} · ${esc(t(`cat.${r.cat}`))}`}</p>
      <h1>${esc(tl(r.t))}</h1>
      ${tl(r.d) ? `<p class="desc">${esc(tl(r.d))}</p>` : ''}
      ${r.lien ? `<p><a class="bouton contour" href="${esc(r.lien)}" target="_blank" rel="noopener noreferrer">${ico('lien')}${esc(t('videoOrigine'))}</a></p>` : ''}
      ${reperes}
      ${r.video ? `<section class="bloc"><h2>${esc(t('edition.videoRecette'))}</h2><video class="guide-illustre" src="${esc(r.video)}" controls playsinline preload="none"></video></section>` : ''}
      <div class="fiche-actions">
        <a class="bouton" href="#/cuisine/${r.id}">${ico('lecture')}${esc(t(avancer))}</a>
        ${r.perso ? '' : `<button class="bouton contour" data-a="partagerRecette" data-id="${r.id}">${ico('partager')}${esc(t('edition.partage'))}</button>`}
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
        ${r.perso ? '' : `<p class="cout">${esc(t(r.per === 'pcs' ? 'coutEstimePiece' : 'coutEstime', { total: prix(total), part: prix(total / parts) }))} <a href="#/prix">${esc(t('modifierPrix'))}</a></p>
        <button class="bouton contour large" data-a="ajouterCourses" data-id="${r.id}">${ico('panier')}${esc(t('ajouterCourses'))}</button>`}
      </section>
      ${r.eq.length ? `<section class="bloc"><h2>${esc(t('materiel'))}</h2><p class="puces fixes">${r.eq.map((e) => `<span class="puce">${esc(t(`eq.${e}`))}</span>`).join('')}</p></section>` : ''}
      <section class="bloc">
        <h2>${esc(t('preparation'))}</h2>
        <ol class="etapes">${etapes}</ol>
      </section>
      <button class="bouton contour large" data-a="fait" data-id="${r.id}">${ico('ok')}${esc(t('jeLaiFait'))}</button>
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

function formulaireCarnet(id) {
  return `<div class="carnet-form" data-id="${id}">
    <p class="label">${esc(t('votreNote'))}</p>
    <div class="etoiles" role="group" aria-label="${esc(t('votreNote'))}">
      ${[1, 2, 3, 4, 5].map((n) => `<button data-a="etoile" data-n="${n}" class="${n <= brouillon.etoiles ? 'actif' : ''}" aria-label="${n}/5" aria-pressed="${n <= brouillon.etoiles}">${ico('etoile')}</button>`).join('')}
    </div>
    <label class="label" for="note-carnet">${esc(t('noteLibre'))}</label>
    <textarea id="note-carnet" rows="3"></textarea>
    <label class="bouton contour photo-bouton">${ico('photo')}<span>${esc(t(brouillon.photo ? 'photoAjoutee' : 'ajouterPhoto'))}</span><input type="file" accept="image/*" data-c="photoCarnet" hidden></label>
    <button class="bouton large" data-a="enregistrerCarnet" data-id="${id}">${esc(t('enregistrer'))}</button>
  </div>`;
}

/* ---------- Mode cuisine ---------- */

const cuisineEtat = { id: null, pas: 0, fini: false };
const minuteurs = etat.minuteurs; // { cle, titre, fin, total, sonne }
let horloge = null;
let verrou = null;
let demandeVerrou = false;
let ecoute = null;

const texteMinuteur = (s) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  return h ? `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}` : `${m}:${String(sec).padStart(2, '0')}`;
};

function sonner() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.35, 0.7].forEach((d) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = 880;
      o.connect(g);
      g.connect(ctx.destination);
      g.gain.setValueAtTime(0.25, ctx.currentTime + d);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + d + 0.28);
      o.start(ctx.currentTime + d);
      o.stop(ctx.currentTime + d + 0.3);
    });
  } catch {
    /* pas de son disponible */
  }
  navigator.vibrate?.([300, 150, 300]);
}

function tic() {
  const maintenant = Date.now();
  for (const m of minuteurs) {
    const reste = Math.max(0, Math.round((m.fin - maintenant) / 1000));
    document.querySelectorAll(`[data-minuteur="${m.cle}"]`).forEach((el) => {
      el.textContent = reste ? texteMinuteur(reste) : t('pret');
      el.closest('.minuteur')?.classList.toggle('fini', !reste);
    });
    if (!reste && !m.sonne) {
      m.sonne = true;
      sauver();
      sonner();
      toast(t('minuteurFini', { titre: m.titre }));
      if (etat.voix) dire(t('minuteurFini', { titre: m.titre }));
    }
  }
  if (!minuteurs.some((m) => !m.sonne)) {
    clearInterval(horloge);
    horloge = null;
  }
}

function blocMinuteur(r, i) {
  const s = r.steps[i];
  if (!s.m) return '';
  const cle = `${r.id}:${i}`;
  const m = minuteurs.find((x) => x.cle === cle);
  if (!m) return `<button class="bouton contour minuteur-lancer" data-a="minuteur" data-cle="${cle}" data-min="${s.m}">${ico('minuteur')}${esc(t('lancerMinuteur'))} · ${duree(s.m)}</button>`;
  const reste = Math.max(0, Math.round((m.fin - Date.now()) / 1000));
  return `<div class="minuteur ${reste ? '' : 'fini'}">${ico('minuteur')}<output data-minuteur="${cle}">${reste ? texteMinuteur(reste) : esc(t('pret'))}</output>
    <button class="rond" data-a="minuteurStop" data-cle="${cle}" aria-label="${esc(t('arreter'))}">${ico('fermer')}</button></div>`;
}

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

export function cuisine(id) {
  const r = trouver(id);
  if (!r) return recette(id);
  if (cuisineEtat.id !== id) Object.assign(cuisineEtat, { id, pas: Math.max(0, Math.min(r.steps.length - 1, etat.progression[id] || 0)), fini: false });
  garderEcranAllume();
  const n = r.steps.length;
  const i = cuisineEtat.pas;
  if (cuisineEtat.fini) {
    brouillon = { etoiles: brouillon.etoiles || 0, photo: brouillon.photo };
    return `<div class="cuisine fin">
      <header><a class="rond" href="#/r/${r.id}" aria-label="${esc(t('fermer'))}">${ico('fermer')}</a></header>
      <main>
        <div class="bravo" aria-hidden="true">${ico('ok')}</div>
        <h1>${esc(t('bravo'))}</h1>
        <p>${esc(t('bravoTexte'))}</p>
        ${formulaireCarnet(r.id)}
        <a class="lien" href="#/r/${r.id}">${esc(t('plusTard'))}</a>
      </main>
    </div>`;
  }
  const s = r.steps[i];
  const g = s.g && GESTES.find((x) => x.id === s.g);
  const reco = 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
  return `<div class="cuisine">
    <header>
      <a class="rond" href="#/r/${r.id}" aria-label="${esc(t('fermer'))}">${ico('fermer')}</a>
      <div class="progres" role="progressbar" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${i + 1}">${r.steps.map((_, k) => `<i class="${k <= i ? 'on' : ''}"></i>`).join('')}</div>
      <button class="rond" data-a="ingredientsCuisine" data-id="${r.id}" aria-label="${esc(t('ingredients'))}">${ico('liste')}</button>
      <button class="rond ${etat.voix ? 'actif' : ''}" data-a="voix" aria-pressed="${etat.voix}" aria-label="${esc(t('voix'))}">${ico('son')}</button>
      ${reco ? `<button class="rond ${ecoute ? 'actif' : ''}" data-a="micro" aria-pressed="${!!ecoute}" aria-label="${esc(t('commandeVocale'))}">${ico('micro')}</button>` : ''}
    </header>
    <main>
      <p class="etape-n">${esc(t('etapeN', { n: i + 1, total: n }))}</p>
      <h1 class="cuisine-recette">${esc(tl(r.t))}</h1>
      ${illustration(s)}
      ${g ? `<button class="geste-apercu" data-a="geste" data-id="${g.id}">${media(g)}<span>${ico('video')}${esc(tl(g.t))}</span></button>` : ''}
      <p class="etape-texte" id="etape-texte">${esc(texteEtape(s))}</p>
      ${s.tip ? `<p class="conseil">${ico('idee')}${esc(tl(s.tip))}</p>` : ''}
      <div class="cuisine-outils">${blocMinuteur(r, i)}${aideCuisine(r)}</div>
      ${minuteurs.filter((m) => m.cle.startsWith(`${r.id}:`) && m.cle !== `${r.id}:${i}`).map((m) => `<div class="minuteur petit">${ico('minuteur')}<small>${esc(m.titre)}</small><output data-minuteur="${m.cle}"></output></div>`).join('')}
    </main>
    <footer>
      <button class="bouton contour" data-a="pasPrecedent" ${i ? '' : 'disabled'}>${ico('retour', 'dir')}<span>${esc(t('precedent'))}</span></button>
      <button class="bouton" data-a="pasSuivant"><span>${esc(t(i === n - 1 ? 'terminer' : 'suivantEtape'))}</span>${ico(i === n - 1 ? 'ok' : 'suivant', 'dir')}</button>
    </footer>
  </div>`;
}

// À appeler après l'affichage du mode cuisine : lecture de l'étape et remise à l'heure des minuteurs.
export function apresCuisine() {
  tic();
  if (!horloge && minuteurs.some((m) => !m.sonne)) horloge = setInterval(tic, 1000);
  if (etat.voix && !cuisineEtat.fini) actions.lireEtape();
}

/* ---------- Actions ---------- */

export const actions = {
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
  mesure(el, e, app) {
    etat.mesure = el.dataset.m;
    sauver();
    app.rafraichir();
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
      partager(tl(r.t), t('partagerTexte', { titre: tl(r.t) }));
      return;
    }
    feuille(`<h2>${esc(t('edition.partage'))}</h2><p>${esc(t('edition.partageTexte'))}</p>
      <div class="partage-options">
        ${['edition.lienFiche', 'edition.lienGuide'].map((cle, i) => `<button class="bouton contour" data-a="copierVersion" data-id="${r.id}" data-guide="${i}">${ico('lien')}${esc(t(cle))}</button>`).join('')}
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
    etat.journal.push({ id, date: new Date().toISOString(), etoiles: brouillon.etoiles, note, photo: brouillon.photo });
    if (!sauver()) {
      // Stockage plein : on garde l'essai sans la photo.
      etat.journal[etat.journal.length - 1].photo = null;
      sauver();
    }
    brouillon = { etoiles: 0, photo: null };
    Object.assign(cuisineEtat, { id: null, pas: 0, fini: false });
    fermerFeuille();
    toast(t('enregistre'));
    if (location.hash.startsWith('#/cuisine/')) app.aller(`#/r/${id}`);
    else app.rafraichir();
  },
  pasSuivant(el, e, app) {
    const r = trouver(cuisineEtat.id);
    if (!r) return;
    if (cuisineEtat.pas >= r.steps.length - 1) {
      cuisineEtat.fini = true;
      delete etat.progression[r.id];
    } else {
      cuisineEtat.pas += 1;
      etat.progression[r.id] = cuisineEtat.pas;
    }
    sauver();
    app.rafraichir();
  },
  pasPrecedent(el, e, app) {
    if (cuisineEtat.pas > 0) {
      cuisineEtat.pas -= 1;
      etat.progression[cuisineEtat.id] = cuisineEtat.pas;
      sauver();
    }
    app.rafraichir();
  },
  minuteur(el, e, app) {
    const cle = el.dataset.cle;
    const min = Number(el.dataset.min);
    const r = trouver(cle.split(':')[0]);
    minuteurs.push({ cle, titre: tl(r.t), fin: Date.now() + min * 60000, total: min * 60, sonne: false });
    sauver();
    if (!horloge) horloge = setInterval(tic, 1000);
    app.rafraichir();
  },
  minuteurStop(el, e, app) {
    const i = minuteurs.findIndex((m) => m.cle === el.dataset.cle);
    if (i >= 0) minuteurs.splice(i, 1);
    sauver();
    app.rafraichir();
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
    <header class="barre"><button class="rond" data-a="retour" aria-label="${esc(t('retour'))}">${ico('retour', 'dir')}</button><h1>${esc(t('mesFavoris'))}</h1><span></span></header>
    ${liste.length ? `<div class="grille">${liste.map((r) => carte(r)).join('')}</div>` : vide('coeur', t('aucunFavori'), t('aucunFavoriTexte'), `<a class="bouton" href="#/explorer">${esc(t('nav.explorer'))}</a>`)}
  </div>`;
}

export function carnet() {
  const liste = [...etat.journal].reverse();
  return `<div class="page">
    <header class="barre"><button class="rond" data-a="retour" aria-label="${esc(t('retour'))}">${ico('retour', 'dir')}</button><h1>${esc(t('monCarnet'))}</h1><span></span></header>
    ${
      liste.length
        ? `<ul class="carnet">${liste
            .map((j) => {
              const r = trouver(j.id);
              if (!r) return '';
              return `<li>
            ${j.photo ? `<img src="${j.photo}" alt="">` : vignette(r)}
            <div><a href="#/r/${r.id}"><strong>${esc(tl(r.t))}</strong></a>
            <p class="meta"><span>${esc(date(j.date))}</span><span class="or">${'★'.repeat(j.etoiles || 0)}</span></p>
            ${j.note ? `<p>${esc(j.note)}</p>` : ''}</div>
          </li>`;
            })
            .join('')}</ul>`
        : vide('livre', t('carnetVide'), t('carnetVideTexte'), `<a class="bouton" href="#/explorer">${esc(t('nav.explorer'))}</a>`)
    }
  </div>`;
}

export { dejaCuisine };

// Minuteurs : ils continuent quand on change de page, et une pastille les rappelle partout.

import { t } from './i18n.js';
import { etat, sauver } from './etat.js';
import { ico, esc, duree, toast, feuille } from './ui.js';

const minuteurs = etat.minuteurs; // { cle, titre, fin, total, sonne }
let horloge = null;
let son = null;
let auSignal = () => {};

export const quandCaSonne = (f) => { auSignal = f; };

const texte = (s) => {
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
};
const reste = (m) => Math.max(0, Math.round((m.fin - Date.now()) / 1000));

// Le son doit être préparé pendant un geste de l'utilisateur, sinon le téléphone le bloque.
function preparerSon() {
  try {
    son ||= new (window.AudioContext || window.webkitAudioContext)();
    if (son.state === 'suspended') son.resume();
  } catch {
    son = null;
  }
}

export function sonner() {
  preparerSon();
  if (son) {
    [0, 0.3, 0.6, 1.3, 1.6, 1.9].forEach((d) => {
      const o = son.createOscillator();
      const g = son.createGain();
      o.frequency.value = 880;
      o.connect(g);
      g.connect(son.destination);
      g.gain.setValueAtTime(0.25, son.currentTime + d);
      g.gain.exponentialRampToValueAtTime(0.001, son.currentTime + d + 0.26);
      o.start(son.currentTime + d);
      o.stop(son.currentTime + d + 0.28);
    });
  }
  navigator.vibrate?.([300, 150, 300, 150, 300]);
}

function pastille() {
  const el = document.getElementById('minuteurs');
  if (!minuteurs.length) {
    if (el.innerHTML) el.innerHTML = '';
    return;
  }
  const fini = minuteurs.find((m) => !reste(m));
  const prochain = fini || [...minuteurs].sort((a, b) => a.fin - b.fin)[0];
  const contenu = `${ico('minuteur')}<span>${fini ? esc(t('pret')) : texte(reste(prochain))}</span>${minuteurs.length > 1 ? `<small>+${minuteurs.length - 1}</small>` : ''}`;
  let bouton = el.querySelector('button');
  if (!bouton) {
    el.innerHTML = `<button class="bulle-minuteur" data-a="voirMinuteurs"></button>`;
    bouton = el.firstElementChild;
  }
  bouton.classList.toggle('fini', !!fini);
  bouton.setAttribute('aria-label', `${t('mesMinuteurs')} (${minuteurs.length})`);
  bouton.innerHTML = contenu;
}

export function tic() {
  for (const m of minuteurs) {
    const s = reste(m);
    document.querySelectorAll('[data-minuteur]').forEach((el) => {
      if (el.dataset.minuteur !== m.cle) return;
      el.textContent = s ? texte(s) : t('pret');
      el.closest('.minuteur')?.classList.toggle('fini', !s);
    });
    if (!s && !m.sonne) {
      m.sonne = true;
      sauver();
      sonner();
      const message = t('minuteurFini', { titre: m.titre });
      toast(message);
      auSignal(message);
    }
  }
  pastille();
  if (!minuteurs.some((m) => !m.sonne)) {
    clearInterval(horloge);
    horloge = null;
  } else horloge ||= setInterval(tic, 1000);
}

export const minuteur = (cle) => minuteurs.find((m) => m.cle === cle);

export function lancer(cle, titre, min) {
  preparerSon();
  const deja = minuteurs.findIndex((m) => m.cle === cle);
  if (deja >= 0) minuteurs.splice(deja, 1);
  minuteurs.push({ cle, titre, fin: Date.now() + min * 60000, total: min * 60, sonne: false });
  sauver();
  tic();
}

export function arreter(cle) {
  const i = minuteurs.findIndex((m) => m.cle === cle);
  if (i >= 0) minuteurs.splice(i, 1);
  sauver();
  tic();
}

// Bouton « lancer », ou décompte en cours, pour l'étape d'une recette.
export function blocMinuteur(cle, titre, min) {
  const m = minuteur(cle);
  if (!m) return `<button class="bouton contour minuteur-lancer" data-a="minuteur" data-cle="${esc(cle)}" data-titre="${esc(titre)}" data-min="${min}">${ico('minuteur')}${esc(t('lancerMinuteur'))} · ${duree(min)}</button>`;
  return ligne(m);
}

const ligne = (m) => `<div class="minuteur ${reste(m) ? '' : 'fini'}">${ico('minuteur')}<output data-minuteur="${esc(m.cle)}">${reste(m) ? texte(reste(m)) : esc(t('pret'))}</output>
  <button class="rond" data-a="minuteurPlus" data-cle="${esc(m.cle)}" aria-label="${esc(t('uneMinuteDePlus'))}"><b>+1</b></button>
  <button class="rond" data-a="minuteurStop" data-cle="${esc(m.cle)}" aria-label="${esc(t('arreter'))}">${ico('fermer')}</button></div>`;

export const autresMinuteurs = (sauf) => minuteurs.filter((m) => m.cle !== sauf).map((m) => `<div class="minuteur petit">${ico('minuteur')}<small>${esc(m.titre)}</small><output data-minuteur="${esc(m.cle)}"></output></div>`).join('');

const feuilleMinuteurs = () => `<h2>${esc(t('mesMinuteurs'))}</h2><div class="choix-liste" id="liste-minuteurs">${minuteurs.map((m) => `<div><p class="label">${esc(m.titre)}</p>${ligne(m)}</div>`).join('')}</div>`;

function redessiner(app) {
  // La feuille des minuteurs est ouverte : on la met à jour sans la refermer.
  if (document.getElementById('liste-minuteurs')) {
    if (minuteurs.length) document.querySelector('.feuille-corps').lastElementChild.outerHTML = `<div class="choix-liste" id="liste-minuteurs">${minuteurs.map((m) => `<div><p class="label">${esc(m.titre)}</p>${ligne(m)}</div>`).join('')}</div>`;
    else document.querySelector('.feuille-x').click();
    if (document.body.dataset.vue !== 'cuisine') return;
  }
  app.rafraichir();
}

export const actions = {
  minuteur(el, e, app) {
    lancer(el.dataset.cle, el.dataset.titre, Number(el.dataset.min));
    app.rafraichir();
  },
  minuteurPlus(el, e, app) {
    const m = minuteur(el.dataset.cle);
    if (!m) return;
    preparerSon();
    m.fin = Math.max(m.fin, Date.now()) + 60000;
    m.sonne = false;
    sauver();
    tic();
    redessiner(app);
  },
  minuteurStop(el, e, app) {
    arreter(el.dataset.cle);
    redessiner(app);
  },
  voirMinuteurs() {
    feuille(feuilleMinuteurs());
    tic();
  },
};

// Le téléphone met les pages en veille : on remet les décomptes à l'heure au retour.
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) tic();
});

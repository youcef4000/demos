// La porte d'entrée. Le logo est le menu : le bol du haut ouvre Benna salé, le bol festonné du bas ouvre Benna sucré.

import { t, lang } from '../i18n.js';
import { etat } from '../etat.js';
import { esc, ico, image, choixDevise } from '../ui.js';
import { PAR_ID } from '../data/index.js';
import { BOL_SUCRE, logo } from '../logo.js';
import { recettesDe, photosDuJour } from '../monde.js';

// Le bord droit de chaque bol, découpé dans le tracé du logo. Le reste du bol est un simple aplat, qui s'étire.
const BORDS = {
  sale: '<svg viewBox="0 0 24.200 48.400" aria-hidden="true"><path d="M0 0a24.200 24.200 0 0 1 0 48.400z"/></svg>',
  sucre: `<svg viewBox="43 51.600 29.800 48.400" aria-hidden="true"><path d="${BOL_SUCRE}"/></svg>`,
};

const bol = (m) => `<a class="bol-porte ${m} ${etat.monde === m ? 'dernier' : ''}" href="#/${m}" data-a="entrer" data-m="${m}">
  <span class="bol-fond"><i></i>${BORDS[m]}</span>
  <span class="bol-texte"><strong>${esc(t(`monde.${m}`))}</strong><span>${esc(t(`monde.${m}.x`))}</span><small>${esc(t('nRecettes', { n: recettesDe(m).length }))}</small></span>
  <span class="bol-photos">${photosDuJour(m).map((id, i) => `<span class="bol-photo"><img src="${esc(image(PAR_ID[id]))}" width="1040" height="780" alt="" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}></span>`).join('')}</span>
</a>`;

export function porte() {
  const langues = [['fr', 'FR', 'Français'], ['ar', 'ع', 'العربية'], ['en', 'EN', 'English']];
  const n = etat.courses.length + etat.coursesLibres.filter((x) => !x.fait).length;
  return `<div class="porte">
    <header class="porte-haut">${logo(lang())}
      <div class="porte-choix">${choixDevise()}<div class="langues" role="group" aria-label="${esc(t('langue'))}">${langues.map(([l, court, nom]) => `<button data-a="langue" data-l="${l}" lang="${l}" aria-label="${nom}" class="${lang() === l ? 'actif' : ''}" aria-pressed="${lang() === l}">${court}</button>`).join('')}</div></div>
    </header>
    <h1>${esc(t('porte.titre'))}</h1>
    <nav class="porte-b" aria-label="${esc(t('porte.titre'))}">${bol('sale')}${bol('sucre')}</nav>
    <nav class="porte-bas" aria-label="${esc(t('outils'))}">
      <a href="#/frigo">${ico('frigo')}${esc(t('outilFrigo'))}</a>
      <a href="#/courses">${ico('panier')}${esc(t('outilCourses'))}${n ? `<b>${n}</b>` : ''}</a>
      <a href="#/moi">${ico('livre')}${esc(t('nav.moi'))}</a>
    </nav>
  </div>`;
}

export const actions = {
  // Le bol choisi grandit jusqu'à devenir la page, quand le navigateur sait enchaîner deux vues.
  entrer(el, e, app) {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    app.entrer(el.dataset.m, el);
  },
};

// Le logo de Benna, entièrement dessiné en tracés.
// Le B est fait de deux bols basculés : le bol du haut est salé (bord lisse), celui du bas est sucré (bord festonné
// comme un biscuit). Les deux ronds sont les points du ب et du ن de « بنّة ».
// Les couleurs suivent les variables --b-sale, --b-sucre, --p-sale et --p-sucre : une marque, deux univers.

export const BOL_SALE = 'M8 0H40.8a24.2 24.2 0 0 1 0 48.4H8a8 8 0 0 1 -8 -8V8a8 8 0 0 1 8 -8z';
export const BOL_SUCRE = 'M8 51.6H43.28Q47.4 51.6 48.8 55.8A4.46 4.46 0 1 1 57.48 57.78A4.46 4.46 0 1 1 64.44 63.33A4.46 4.46 0 1 1 68.3 71.35A4.46 4.46 0 1 1 68.3 80.25A4.46 4.46 0 1 1 64.44 88.27A4.46 4.46 0 1 1 57.48 93.82A4.46 4.46 0 1 1 48.8 95.8Q47.4 100 43.28 100H8a8 8 0 0 1 -8 -8V59.6a8 8 0 0 1 8 -8z';
export const POINT_SALE = [40.8, 24.2, 10.4];
export const POINT_SUCRE = [48.8, 75.8, 10.4];

export const ENNA = 'M57.14 78A29 29 0 1 0 53.51 86.5L36 86.5A4.25 4.25 0 0 1 36 78zM21.4 64.5a7.6 7.6 0 1 0 15.2 0a7.6 7.6 0 1 0 -15.2 0zM70 42H89.5a27.5 27.5 0 0 1 27.5 27.5V92a8 8 0 0 1 -8 8H99.1a3 3 0 0 1 -3 -3V69a6.6 6.6 0 0 0 -13.2 0V97a3 3 0 0 1 -3 3H70a8 8 0 0 1 -8 -8V50a8 8 0 0 1 8 -8zM129 42H148.5a27.5 27.5 0 0 1 27.5 27.5V92a8 8 0 0 1 -8 8H158.1a3 3 0 0 1 -3 -3V69a6.6 6.6 0 0 0 -13.2 0V97a3 3 0 0 1 -3 3H129a8 8 0 0 1 -8 -8V50a8 8 0 0 1 8 -8zM232 42H209a29 29 0 0 0 0 58H232a8 8 0 0 0 8 -8V50a8 8 0 0 0 -8 -8zM199.6 71a10.4 10.4 0 1 0 20.8 0a10.4 10.4 0 1 0 -20.8 0z';
export const BENNA_AR = 'M26 84a26 26 0 1 1 26 -26V60a5 5 0 0 0 5 5H69.5a5 5 0 0 0 5 -5V52a7 7 0 0 1 7 -7h5a7 7 0 0 1 7 7V60a5 5 0 0 0 5 5H109.5a5 5 0 0 0 5 -5V46a7 7 0 0 1 7 -7h5a7 7 0 0 1 7 7V72a12 12 0 0 1 -12 12zM17.6 58a8.4 8.4 0 1 0 16.8 0a8.4 8.4 0 1 0 -16.8 0zM9.4 20a7.6 7.6 0 1 0 15.2 0a7.6 7.6 0 1 0 -15.2 0zM27.4 20a7.6 7.6 0 1 0 15.2 0a7.6 7.6 0 1 0 -15.2 0zM76.4 31a7.6 7.6 0 1 0 15.2 0a7.6 7.6 0 1 0 -15.2 0zM116.4 98a7.6 7.6 0 1 0 15.2 0a7.6 7.6 0 1 0 -15.2 0z';
export const CHEDDA = 'M71 4v3.500a6.500 6.500 0 0 0 13 0v-2.500v2.500a6.500 6.500 0 0 0 13 0v-3.500';

const rond = ([x, y, r], classe) => `<circle class="${classe}" cx="${x}" cy="${y}" r="${r}"/>`;

// Le B seul. Chaque bol est un groupe : il gonfle quand son univers est actif.
export const marque = (classe = '') => `<svg class="logo-b ${classe}" viewBox="-2 -2 77 104" aria-hidden="true">
  <g class="bol sale"><path d="${BOL_SALE}"/>${rond(POINT_SALE, 'point')}</g>
  <g class="bol sucre"><path d="${BOL_SUCRE}"/>${rond(POINT_SUCRE, 'point')}</g></svg>`;

// Le B et la suite du mot : « enna » en caractères latins, « بنّة » en arabe.
export const mot = (langue) => (langue === 'ar'
  ? `<svg class="logo-mot" viewBox="-2 -2 137.5 112" aria-hidden="true"><path fill-rule="evenodd" d="${BENNA_AR}"/><path class="chedda" d="${CHEDDA}"/></svg>`
  : `<svg class="logo-mot" viewBox="-2 -2 244 104" aria-hidden="true"><path fill-rule="evenodd" d="${ENNA}"/></svg>`);

export const logo = (langue) => `<span class="logo">${marque()}${mot(langue)}</span>`;

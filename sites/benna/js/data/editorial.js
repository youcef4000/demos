import contenu from './contenu.js';

export const ACCUEIL = contenu.accueil || {};
export const PARTENARIAT = contenu.partenariat || {};
export const MEDIAS = contenu.medias || [];

export const photoRecette = (r) => r.photo || `img/r/${r.id}.webp`;
export const photoGeste = (g) => g.photo || `img/g/${g.id}.webp`;
export const videoGeste = (g) => g.video || (g.v ? `video/${g.id}.mp4` : '');

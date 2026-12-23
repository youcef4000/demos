// Image verticale (1080 × 1920) à publier en story : la photo du plat, son nom, la note et l'étiquette du marché.

import { t, tl, lang, dir } from './i18n.js';
import { etat } from './etat.js';
import { image, pays, prix } from './ui.js';
import { coutParPart } from './core.js';

const L = 1080;
const H = 1920;

const charger = (src) =>
  new Promise((ok, ko) => {
    const img = new Image();
    img.onload = () => ok(img);
    img.onerror = ko;
    img.src = src;
  });

function couvrir(c, img, x, y, l, h) {
  const k = Math.max(l / img.width, h / img.height);
  const [sl, sh] = [l / k, h / k];
  c.drawImage(img, (img.width - sl) / 2, (img.height - sh) / 2, sl, sh, x, y, l, h);
}

// Coupe un titre en lignes qui tiennent dans la largeur.
function couper(c, texte, largeur) {
  const lignes = [''];
  for (const mot of texte.split(' ')) {
    const essai = `${lignes.at(-1)} ${mot}`.trim();
    if (c.measureText(essai).width <= largeur || !lignes.at(-1)) lignes[lignes.length - 1] = essai;
    else lignes.push(mot);
  }
  return lignes;
}

// `essai` : { etoiles, photo, note } du carnet, ou null pour partager la recette elle-même.
export async function dessinerCarte(r, essai = null) {
  const { PALETTES } = window.BennaTheme;
  const [accent, , zeste] = PALETTES[document.documentElement.dataset.palette] || PALETTES.tomate;
  const clair = '#fffdf6';
  await Promise.all([document.fonts.load("400 90px 'Lalezar'", tl(r.t)), document.fonts.load("500 40px 'Readex Pro'", tl(r.t))]).catch(() => {});

  const toile = document.createElement('canvas');
  toile.width = L;
  toile.height = H;
  const c = toile.getContext('2d');
  c.direction = dir();
  c.textAlign = 'center';
  const titre = (px) => { c.font = `400 ${px}px 'Lalezar', 'Arial Black', sans-serif`; };
  const texte = (px, gras = 500) => { c.font = `${gras} ${px}px 'Readex Pro', sans-serif`; };

  c.fillStyle = clair;
  c.fillRect(0, 0, L, H);

  // Nappe à carreaux
  c.globalAlpha = 0.13;
  c.fillStyle = accent;
  for (let x = 0; x < L; x += 120) c.fillRect(x, 0, 60, H);
  for (let y = 0; y < H; y += 120) c.fillRect(0, y, L, 60);
  c.globalAlpha = 1;

  // Auvent rayé
  const bande = L / 9;
  for (let i = 0; i < 9; i += 1) {
    c.fillStyle = i % 2 ? clair : accent;
    c.fillRect(i * bande, 0, bande + 1, 190);
    c.beginPath();
    c.arc((i + 0.5) * bande, 190, bande / 2, 0, Math.PI);
    c.fill();
  }

  // Assiette et photo
  const [cx, cy, rayon] = [L / 2, 790, 430];
  c.save();
  c.shadowColor = 'rgba(20, 38, 27, .3)';
  c.shadowBlur = 60;
  c.shadowOffsetY = 26;
  c.fillStyle = '#fff';
  c.beginPath();
  c.arc(cx, cy, rayon + 46, 0, Math.PI * 2);
  c.fill();
  c.restore();
  c.save();
  c.beginPath();
  c.arc(cx, cy, rayon, 0, Math.PI * 2);
  c.clip();
  try {
    couvrir(c, await charger(essai?.photo || r.photo || image(r)), cx - rayon, cy - rayon, rayon * 2, rayon * 2);
  } catch {
    c.fillStyle = zeste;
    c.fillRect(cx - rayon, cy - rayon, rayon * 2, rayon * 2);
  }
  c.restore();

  // Étiquette
  if (!r.perso) {
    c.save();
    c.translate(850, 1190);
    c.rotate(-0.09);
    titre(62);
    const etiquette = prix(coutParPart(r, etat.devise, etat.prix));
    const l = Math.max(230, c.measureText(etiquette).width + 80);
    c.fillStyle = zeste;
    c.beginPath();
    c.roundRect(-l / 2, -66, l, 132, 20);
    c.fill();
    c.fillStyle = '#14261b';
    c.fillText(etiquette, 0, 12);
    texte(28);
    c.fillText(t(r.per === 'pcs' ? 'laPiece' : 'parPers'), 0, 48);
    c.restore();
  }

  // Titre, posé sur un carton blanc
  let taille = 128;
  let lignes;
  do {
    titre(taille);
    lignes = couper(c, tl(r.t), 860);
    taille -= 8;
  } while ((lignes.length > 2 || lignes.some((x) => c.measureText(x).width > 880)) && taille > 60);
  const pas = (taille + 8) * (lang() === 'ar' ? 1.2 : 0.98);
  const haut = 1330;
  c.fillStyle = '#fff';
  c.beginPath();
  c.roundRect(70, haut, L - 140, 190 + lignes.length * pas, 44);
  c.fill();
  c.fillStyle = accent;
  texte(38, 600);
  c.fillText(essai ? t('carteFait') : r.perso ? (r.de ? t('deQui', { nom: r.de }) : t('maRecette')) : pays(r.c), cx, haut + 76);
  c.fillStyle = '#14261b';
  titre(taille + 8);
  lignes.forEach((x, i) => c.fillText(x, cx, haut + 76 + pas * (i + 1)));
  if (essai?.etoiles) {
    c.fillStyle = accent;
    c.font = '58px sans-serif';
    c.fillText('★'.repeat(essai.etoiles) + '☆'.repeat(5 - essai.etoiles), cx, haut + 150 + pas * lignes.length);
  } else {
    texte(34, 400);
    c.fillStyle = '#53645a';
    c.fillText(t('carteBas'), cx, haut + 140 + pas * lignes.length);
  }

  // Signature
  c.fillStyle = accent;
  c.fillRect(0, H - 110, L, 110);
  c.fillStyle = '#fff';
  titre(64);
  c.fillText(t('edition.logo'), cx, H - 34);

  return new Promise((ok) => toile.toBlob(ok, 'image/jpeg', 0.9));
}

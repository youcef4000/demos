// Image verticale (1080 × 1920) à publier en story : la photo du plat, son nom, la note et l'étiquette du marché.

import { t, tl, lang, dir } from './i18n.js';
import { etat } from './etat.js';
import { image, pays, prix } from './ui.js';
import { coutParPart } from './core.js';
import { BOL_SALE, BOL_SUCRE, POINT_SALE, POINT_SUCRE, ENNA, BENNA_AR, CHEDDA } from './logo.js';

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

// Le logo, dessiné à partir de ses tracés. Renvoie sa largeur.
function logo(c, x, y, taille, encre, poser = true) {
  const ar = lang() === 'ar';
  const [marque, mot] = [73, ar ? 138 : 241];
  const k = taille / 100;
  const largeur = (marque + 6 + mot) * k;
  if (!poser) return largeur;
  const rond = ([a, b, r], couleur) => {
    c.fillStyle = couleur;
    c.beginPath();
    c.arc(a, b, r, 0, Math.PI * 2);
    c.fill();
  };
  c.save();
  c.translate(x + (ar ? (mot + 6) * k : 0), y);
  c.scale(k, k);
  c.fillStyle = '#fff1dc';
  c.fill(new Path2D(BOL_SALE));
  rond(POINT_SALE, '#e2371f');
  c.fillStyle = '#ffc2d6';
  c.fill(new Path2D(BOL_SUCRE));
  rond(POINT_SUCRE, '#4f7d1c');
  c.translate(ar ? -(mot + 6) : marque + 6, 0);
  c.fillStyle = encre;
  c.fill(new Path2D(ar ? BENNA_AR : ENNA), 'evenodd');
  if (ar) {
    Object.assign(c, { strokeStyle: encre, lineWidth: 7, lineCap: 'round', lineJoin: 'round' });
    c.stroke(new Path2D(CHEDDA));
  }
  c.restore();
  return largeur;
}

// `essai` : { etoiles, photo, note } du carnet, ou null pour partager la recette elle-même.
export async function dessinerCarte(r, essai = null) {
  const { PALETTES } = window.BennaTheme;
  const sucre = r.kind === 'sucre';
  const choix = Object.values(PALETTES[sucre ? 'sucre' : 'sale']);
  const [accent, , zeste] = PALETTES[sucre ? 'sucre' : 'sale'][document.documentElement.dataset.palette] || choix[0];
  const clair = sucre ? '#fff6f0' : '#fffdf6';
  const police = sucre ? 'Baloo Bhaijaan 2' : 'Lalezar';
  const poids = sucre ? 800 : 400;
  await Promise.all([document.fonts.load(`${poids} 90px '${police}'`, tl(r.t)), document.fonts.load("500 40px 'Readex Pro'", tl(r.t))]).catch(() => {});

  const toile = document.createElement('canvas');
  toile.width = L;
  toile.height = H;
  const c = toile.getContext('2d');
  c.direction = dir();
  c.textAlign = 'center';
  const titre = (px) => { c.font = `${poids} ${px}px '${police}', 'Arial Black', sans-serif`; };
  const texte = (px, gras = 500) => { c.font = `${gras} ${px}px 'Readex Pro', sans-serif`; };

  c.fillStyle = clair;
  c.fillRect(0, 0, L, H);

  c.globalAlpha = 0.13;
  c.fillStyle = accent;
  if (sucre) {
    // Napperon à pois
    for (let x = 30; x < L; x += 60) for (let y = 30; y < H; y += 60) {
      c.beginPath();
      c.arc(x, y, 8, 0, Math.PI * 2);
      c.fill();
    }
  } else {
    // Nappe à carreaux
    for (let x = 0; x < L; x += 120) c.fillRect(x, 0, 60, H);
    for (let y = 0; y < H; y += 120) c.fillRect(0, y, L, 60);
  }
  c.globalAlpha = 1;

  if (sucre) {
    // Nappage qui coule
    c.fillStyle = accent;
    c.fillRect(0, 0, L, 120);
    [190, 150, 240, 165, 205, 145, 260, 170, 210].forEach((bas, i) => {
      c.beginPath();
      c.roundRect(i * 120 + 16, 60, 88, bas, 44);
      c.fill();
    });
  } else {
    // Auvent rayé
    const bande = L / 9;
    for (let i = 0; i < 9; i += 1) {
      c.fillStyle = i % 2 ? clair : accent;
      c.fillRect(i * bande, 0, bande + 1, 190);
      c.beginPath();
      c.arc((i + 0.5) * bande, 190, bande / 2, 0, Math.PI);
      c.fill();
    }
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
  // Côté sucré, l'assiette est un napperon festonné.
  if (sucre) for (let i = 0; i < 24; i += 1) {
    const a = (i * Math.PI) / 12;
    const [x, y] = [cx + Math.cos(a) * (rayon + 40), cy + Math.sin(a) * (rayon + 40)];
    c.moveTo(x + 58, y);
    c.arc(x, y, 58, 0, Math.PI * 2);
  }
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
  logo(c, cx - logo(c, 0, 0, 66, '', false) / 2, H - 88, 66, '#fff');

  return new Promise((ok) => toile.toBlob(ok, 'image/jpeg', 0.9));
}

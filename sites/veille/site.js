// Page de vente de Veille : l'arc de lunes, le calcul « ce que tu payes », et la provenance des visites.
import { SERVICES } from './app/js/catalogue.js';
import { parAn, argent } from './app/js/outils.js';
import { noterSource, lienAchat, aVie } from './app/js/acces.js';

// L'ancienne application installée s'ouvrait ici : on l'envoie à sa nouvelle adresse.
if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) location.replace('app/' + location.search);

noterSource(new URLSearchParams(location.search).get('s'));
const acheter = document.getElementById('acheter');
acheter.href = lienAchat('page');
if (aVie()) { acheter.textContent = 'Ouvrir Veille à vie'; acheter.href = 'app/'; }

/* ---------- L'arc : sept lunes, du croissant à la pleine lune ---------- */
const NS = 'http://www.w3.org/2000/svg';
const el = (nom, attrs, texte) => {
  const e = document.createElementNS(NS, nom);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (texte) e.textContent = texte;
  return e;
};
const chemin = document.querySelector('.arc-ligne');
const zone = document.getElementById('lunes');
const L = chemin.getTotalLength();
const LUNES = [[0.05, 0.06], [0.2, 0.22], [0.345, 0.42], [0.49, 0.62], [0.635, 0.84], [0.79, 1]];
LUNES.forEach(([t, phase], k) => {
  const { x, y } = chemin.getPointAtLength(L * t);
  const r = 17 + k * 6;
  const pleine = phase === 1;
  if (pleine) zone.append(el('circle', { cx: x, cy: y, r: r * 3.4, fill: 'url(#lueur)' }));
  zone.append(el('circle', { cx: x, cy: y, r, fill: '#3b3578' }));
  // Partie éclairée : un demi-disque à droite, fermé par une demi-ellipse qui avance vers la gauche
  const rx = Math.abs(1 - 2 * phase) * r;
  zone.append(pleine
    ? el('circle', { cx: x, cy: y, r, fill: '#ffe2a0' })
    : el('path', { d: `M${x} ${y - r}A${r} ${r} 0 0 1 ${x} ${y + r}A${rx} ${r} 0 0 ${phase < 0.5 ? 0 : 1} ${x} ${y - r}Z`, fill: '#ffe2a0' }));
  if (k === 4) {
    zone.append(el('circle', { cx: x, cy: y, r: r + 10, fill: 'none', stroke: '#ff936c', 'stroke-width': 4 }));
    zone.append(el('text', { x, y: y - r - 26, 'text-anchor': 'middle' }, 'Veille te prévient'));
  }
  if (pleine) zone.append(el('text', { x, y: y - r - 20, 'text-anchor': 'middle', class: 'pale' }, 'Prélèvement'));
});

/* ---------- Le calcul ---------- */
const choix = ['netflix', 'spotify', 'prime', 'disney', 'icloud', 'youtube', 'basicfit', 'canva', 'deezer', 'applemusic', 'googleone', 'audible', 'uberone', 'dropbox'];
const pris = new Set();
const boite = document.getElementById('services');
const total = document.getElementById('total');
const sous = document.getElementById('total-sous');
const lien = document.getElementById('calcul-app');
let affiche = 0, anim = 0;

function montrer(vise) {
  cancelAnimationFrame(anim);
  const ecrire = (v) => { total.textContent = argent(Math.round(v), 'EUR', true); };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { affiche = vise; return ecrire(vise); }
  const de = affiche, t0 = performance.now();
  const pas = (t) => {
    const p = Math.min(1, (t - t0) / 420);
    affiche = de + (vise - de) * (1 - (1 - p) ** 3);
    ecrire(affiche);
    if (p < 1) anim = requestAnimationFrame(pas);
  };
  anim = requestAnimationFrame(pas);
}
function calculer() {
  const an = [...pris].reduce((s, id) => { const x = SERVICES.find((v) => v.id === id); return s + x.prix * parAn(x.cycle); }, 0);
  montrer(an);
  sous.textContent = pris.size ? `Soit ${argent(an / 12)} par mois. Et ce ne sont que ceux dont tu te souviens.` : 'Touche un service pour commencer.';
  lien.href = pris.size ? `app/?radar=1&oui=${[...pris].join(',')}` : 'app/';
}
for (const id of choix) {
  const s = SERVICES.find((x) => x.id === id);
  if (!s?.prix) continue;
  const b = document.createElement('button');
  b.type = 'button';
  b.setAttribute('aria-pressed', 'false');
  b.style.setProperty('--c', s.couleur);
  const i = document.createElement('i');
  i.textContent = s.mono;
  i.setAttribute('aria-hidden', 'true');
  b.append(i, s.nom);
  b.addEventListener('click', () => {
    if (!pris.delete(id)) pris.add(id);
    b.setAttribute('aria-pressed', String(pris.has(id)));
    calculer();
  });
  boite.append(b);
}
calculer();

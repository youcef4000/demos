// Composants d'interface : feuilles (panneaux du bas), messages, bandeau de notification, fête, compteurs.

import { mouvementReduit, vibrer, argentParts } from './outils.js';

const pile = [];
const calques = () => document.getElementById('calques');

/** Ouvre une feuille qui monte du bas (ou un écran plein avec classe « feuille-pleine »). */
export function ouvrirFeuille(html, { classe = '', titre = 'Panneau', surFermer, fermable = true } = {}) {
  const voile = document.createElement('div');
  voile.className = `voile${classe.includes('pleine') ? ' voile-plein' : ''}`;
  voile.innerHTML = `<div class="feuille ${classe}" role="dialog" aria-modal="true" aria-label="${titre}" tabindex="-1">
    ${classe.includes('pleine') ? '' : '<div class="feuille-poignee" aria-hidden="true"><span></span></div>'}
    ${fermable ? `<button class="feuille-fermer" type="button" data-ferme aria-label="Fermer"><svg aria-hidden="true"><use href="#i-croix"/></svg></button>` : ''}
    <div class="feuille-corps">${html}</div>
  </div>`;
  calques().append(voile);
  const feuille = voile.querySelector('.feuille');
  const corps = voile.querySelector('.feuille-corps');
  const precedent = document.activeElement;
  document.documentElement.classList.add('a-feuille');
  requestAnimationFrame(() => requestAnimationFrame(() => voile.classList.add('est-ouvert')));
  setTimeout(() => feuille.focus({ preventScroll: true }), 30);

  let fermee = false;
  const entree = { voile, feuille, corps, fermer, maj: (h) => { corps.innerHTML = h; } };
  function fermer() {
    if (fermee) return;
    fermee = true;
    voile.classList.remove('est-ouvert');
    voile.classList.add('se-ferme');
    const fin = () => {
      voile.remove();
      const k = pile.indexOf(entree);
      if (k >= 0) pile.splice(k, 1);
      if (!pile.length) document.documentElement.classList.remove('a-feuille');
      precedent?.focus?.({ preventScroll: true });
      surFermer?.();
    };
    if (mouvementReduit()) fin();
    else setTimeout(fin, 320);
  }
  voile.addEventListener('click', (e) => {
    if (!fermable) return;
    if (e.target === voile || e.target.closest('[data-ferme]')) fermer();
  });
  if (fermable && !classe.includes('pleine')) glisserPourFermer(feuille, fermer);
  pile.push(entree);
  return entree;
}
export const feuilleActive = () => pile[pile.length - 1] || null;
export const fermerTout = () => [...pile].reverse().forEach((f) => f.fermer());

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && pile.length) {
    const f = pile[pile.length - 1];
    if (f.voile.querySelector('[data-ferme]')) f.fermer();
  }
  // Garder le focus dans la feuille ouverte
  if (e.key === 'Tab' && pile.length) {
    const f = pile[pile.length - 1].feuille;
    const el = [...f.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter((x) => !x.disabled && x.offsetParent !== null);
    if (!el.length) return;
    const [p, d] = [el[0], el[el.length - 1]];
    if (e.shiftKey && document.activeElement === p) { e.preventDefault(); d.focus(); }
    else if (!e.shiftKey && document.activeElement === d) { e.preventDefault(); p.focus(); }
  }
});

function glisserPourFermer(feuille, fermer) {
  let y0 = null, dy = 0;
  const debut = (e) => {
    const zone = e.target.closest('.feuille-poignee') || (feuille.scrollTop <= 0 && e.clientY - feuille.getBoundingClientRect().top < 64);
    if (!zone || e.target.closest('button, input, select, textarea, a')) return;
    y0 = e.clientY;
    dy = 0;
    feuille.setPointerCapture?.(e.pointerId);
    feuille.style.transition = 'none';
  };
  const bouge = (e) => {
    if (y0 == null) return;
    dy = Math.max(0, e.clientY - y0);
    feuille.style.transform = `translateY(${dy}px)`;
  };
  const fin = () => {
    if (y0 == null) return;
    feuille.style.transition = '';
    feuille.style.transform = '';
    if (dy > 110) fermer();
    y0 = null;
  };
  feuille.addEventListener('pointerdown', debut);
  feuille.addEventListener('pointermove', bouge);
  feuille.addEventListener('pointerup', fin);
  feuille.addEventListener('pointercancel', fin);
}

/* ---------- Messages en bas d'écran ---------- */

export function toast(texte, { action, surAction, ton = '', duree = 4200, icone = '' } = {}) {
  const zone = document.getElementById('toasts');
  const t = document.createElement('div');
  t.className = `toast ${ton}`;
  t.setAttribute('role', 'status');
  t.innerHTML = `${icone ? `<svg class="ico" aria-hidden="true"><use href="#${icone}"/></svg>` : ''}<span>${texte}</span>${action ? `<button type="button">${action}</button>` : ''}`;
  zone.append(t);
  requestAnimationFrame(() => t.classList.add('est-visible'));
  const retirer = () => {
    t.classList.remove('est-visible');
    setTimeout(() => t.remove(), 300);
  };
  if (action) t.querySelector('button').addEventListener('click', () => { surAction?.(); retirer(); });
  setTimeout(retirer, duree);
  while (zone.children.length > 3) zone.firstElementChild.remove();
}

/* ---------- Bandeau façon notification (dans l'appli) ---------- */

export function banniere({ titre, corps, id, quand = 'maintenant', actions = true }) {
  document.querySelector('.banniere')?.remove();
  const b = document.createElement('div');
  b.className = 'banniere';
  b.setAttribute('role', 'alert');
  b.innerHTML = `<div class="ban-haut"><svg class="ban-logo" viewBox="0 0 64 64" aria-hidden="true"><use href="#logo-app"/></svg><span>VEILLE</span><span class="ban-quand">${quand}</span></div>
    <b>${titre}</b><p>${corps}</p>
    ${actions && id ? `<div class="ban-actions"><button type="button" data-act="garder" data-id="${id}">Je garde</button><button type="button" data-act="resilier" data-id="${id}">Résilier</button></div>` : ''}`;
  (document.querySelector('.app') || document.body).append(b);
  vibrer(18);
  requestAnimationFrame(() => requestAnimationFrame(() => b.classList.add('est-visible')));
  let y0 = null;
  const cacher = () => { b.classList.remove('est-visible'); setTimeout(() => b.remove(), 400); };
  b.addEventListener('pointerdown', (e) => { y0 = e.clientY; });
  b.addEventListener('pointerup', (e) => { if (y0 != null && y0 - e.clientY > 24) cacher(); y0 = null; });
  b.addEventListener('click', (e) => { if (e.target.closest('button')) setTimeout(cacher, 80); });
  setTimeout(cacher, 9000);
}

/* ---------- La fête quand on résilie ---------- */

export function feter(titre, sous) {
  const f = document.createElement('div');
  f.className = 'fete';
  f.setAttribute('role', 'status');
  const etoiles = mouvementReduit() ? '' : Array.from({ length: 22 }, (_, k) => {
    const a = (k / 22) * Math.PI * 2;
    const d = 90 + (k % 4) * 28;
    return `<i style="--x:${(Math.cos(a) * d).toFixed(0)}px;--y:${(Math.sin(a) * d).toFixed(0)}px;--r:${k * 37}deg;--t:${(k % 5) * 40}ms"></i>`;
  }).join('');
  f.innerHTML = `<div class="fete-c"><div class="fete-etoiles">${etoiles}</div>
    <svg class="fete-lune" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/></svg>
    <b>${titre}</b><span>${sous}</span></div>`;
  (document.querySelector('.app') || document.body).append(f);
  vibrer(30);
  requestAnimationFrame(() => f.classList.add('est-visible'));
  const fin = () => { f.classList.remove('est-visible'); setTimeout(() => f.remove(), 450); };
  f.addEventListener('click', fin);
  setTimeout(fin, 2300);
}

/* ---------- Compteurs qui montent ---------- */

export function animerCompteurs(racine = document) {
  for (const el of racine.querySelectorAll('[data-compteur]:not([data-fait])')) {
    el.dataset.fait = '1';
    const cible = Number(el.dataset.compteur);
    const devise = el.dataset.devise || 'EUR';
    if (mouvementReduit() || !cible) continue;
    const e = el.querySelector('.mg-e');
    const d = el.querySelector('.mg-d');
    const t0 = performance.now();
    const duree = 900;
    const pas = (t) => {
      const k = Math.min(1, (t - t0) / duree);
      const v = cible * (1 - Math.pow(1 - k, 3));
      const p = argentParts(v, devise);
      e.textContent = p.entier;
      d.textContent = `,${p.decimales}`;
      if (k < 1) requestAnimationFrame(pas);
    };
    requestAnimationFrame(pas);
  }
}

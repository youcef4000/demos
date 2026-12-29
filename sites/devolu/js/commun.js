// Petits outils partagés par toutes les pages.
import './fluide.js';
const IMG = new URL('../img/p/', import.meta.url).href;
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const src = (p, petit) => (String(p).startsWith('data:image/') ? p : `${IMG}${encodeURIComponent(p)}${petit && !/-[23]$/.test(p) ? '-p' : ''}.webp`);
export const dateC = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
export const depuis = (d) => { const h = (Date.now() - new Date(d)) / 36e5; return h < 1 ? 'à l’instant' : h < 24 ? `il y a ${Math.round(h)} h` : h < 48 ? 'hier' : `il y a ${Math.round(h / 24)} jours`; };
export const s = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;

const T = { lune: '<path d="M20 14.2A8.3 8.3 0 0 1 9.8 4 8.300 8.300 0 1 0 20 14.2z"/>', soleil: '<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300l1.700 1.700M17 17l1.700 1.700M18.700 5.300L17 7M7 17l-1.700 1.700"/>', cherche: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>', coeur: '<path d="M12 20.5C5.5 15.8 3 12.6 3 9.1 3 6.3 5.1 4.4 7.5 4.4c1.9 0 3.5 1 4.5 2.9 1-1.9 2.6-2.9 4.5-2.9 2.4 0 4.5 1.9 4.5 4.7 0 3.5-2.5 6.7-9 11.4z"/>', message: '<path d="M3.5 5h17v12h-9L6.5 21v-4h-3z"/>', compte: '<circle cx="12" cy="8" r="4"/><path d="M4 21c.6-4.4 3.8-6.6 8-6.6s7.4 2.2 8 6.6"/>', ferme: '<path d="M5 5l14 14M19 5L5 19"/>', coche: '<path d="M4 12.5l5 5L20 6.5"/>', plus: '<path d="M12 4v16M4 12h16"/>', photo: '<path d="M3 7.5h4.5L9 5h6l1.5 2.500H21V19H3z"/><circle cx="12" cy="13" r="3.6"/>', grille: '<path d="M4 4h6.5v6.500H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.500V20H4zM13.5 13.500H20V20h-6.5z"/>', cadenas: '<path d="M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3"/>', gauche: '<path d="M14.5 5l-7 7 7 7"/>', droite: '<path d="M9.5 5l7 7-7 7"/>', etiquette: '<path d="M3.5 3.5h8L20.5 12.5l-8 8-9-9z"/><circle cx="8" cy="8" r="1.3"/>', sac: '<path d="M4.5 8.5h15l1 12h-17zM8.5 8.500V7a3.5 3.5 0 0 1 7 0v1.5"/>', filtre: '<path d="M3 7h18M6.5 12h11M10 17h4"/>', camion: '<path d="M2.5 6h12v11h-12zM14.5 10H19l2.5 3.500V17h-7z"/><circle cx="7" cy="18" r="1.8"/><circle cx="17.5" cy="18" r="1.8"/>' };
export const icone = (n) => `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round" aria-hidden="true">${T[n]}</svg>`;

/* L'affichage clair ou noir de l'espace membre et du bureau. Le bouton dit ce qu'il va faire. */
const LIEU = 'devolu.affichage', noir = () => { try { return localStorage.getItem(LIEU) === 'noir'; } catch { return false; } };
export function affichage(dedans = true) {
  const n = noir(); document.documentElement.classList.toggle('jour', dedans && !n);
  $$('[data-affichage]').forEach((b) => { b.innerHTML = `${icone(n ? 'soleil' : 'lune')}<span>${n ? 'Affichage clair' : 'Affichage noir'}</span>`; });
}
document.addEventListener('click', (e) => { if (!e.target.closest?.('[data-affichage]')) return; try { localStorage.setItem(LIEU, noir() ? 'clair' : 'noir'); } catch { /* mémoire indisponible */ } affichage(); });

let minuterie;
export function dit(texte) {
  let z = $('#avis');
  if (!z) { z = document.createElement('div'); z.id = 'avis'; z.setAttribute('role', 'status'); document.body.append(z); }
  z.textContent = texte; z.classList.add('vu');
  clearTimeout(minuterie); minuterie = setTimeout(() => z.classList.remove('vu'), 4200);
}

// Un message d'erreur disparaît dès que la personne corrige
document.addEventListener('input', (e) => { const f = e.target.closest?.('form')?.querySelector('.erreur'); if (f) f.textContent = ''; });

/** Fenêtre de dialogue. `corps` est du HTML déjà échappé. Renvoie l'élément <dialog>. */
export function fenetre(titre, corps, classe = '') {
  const d = document.createElement('dialog');
  d.className = `fenetre ${classe}`; d.setAttribute('aria-label', titre);
  d.innerHTML = `<form method="dialog" class="f-ferme"><button aria-label="Fermer">${icone('ferme')}</button></form><h2>${esc(titre)}</h2>${corps}`;
  document.body.append(d);
  d.addEventListener('close', () => d.remove());
  d.addEventListener('click', (e) => { if (e.target === d) d.close(); });
  d.showModal();
  return d;
}

/** Réduit une photo choisie sur l'appareil, pour qu'elle tienne dans la mémoire du navigateur. */
export async function photo(fichier, cote = 900, qualite = 0.74) {
  if (!fichier?.type?.startsWith('image/')) throw new Error('Choisissez une image (JPEG, PNG ou HEIC selon votre appareil).');
  const u = URL.createObjectURL(fichier);
  try {
    const i = new Image(); i.src = u;
    try { await i.decode(); } catch { throw new Error('Cette image ne s’ouvre pas ici. Essayez en JPEG.'); }
    const k = Math.min(1, cote / Math.max(i.naturalWidth, i.naturalHeight));
    const c = document.createElement('canvas');
    c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(i, 0, 0, c.width, c.height);
    return c.toDataURL('image/jpeg', qualite);
  } finally { URL.revokeObjectURL(u); }
}

/** Un ticket inventé, pour essayer sans fournir le sien. */
export function ticketExemple(maison = 'Maison d’exemple', prix = '6 900,00') {
  const c = document.createElement('canvas'); c.width = 560; c.height = 820;
  const x = c.getContext('2d'); x.fillStyle = '#f7f4ee'; x.fillRect(0, 0, 560, 820); x.fillStyle = '#2b1c22'; x.textAlign = 'center';
  x.font = '34px serif'; x.fillText(maison.slice(0, 26), 280, 84);
  x.font = '20px sans-serif'; x.fillText('Boutique, 1 rue de l’Exemple', 280, 124); x.fillText('14 mars 2024  16:42', 280, 152);
  const l = [['Client', 'Mme Camille Exemple'], ['Téléphone', '00 00 00 00 00'], ['', ''], ['Article', '1'], ['N° de série', 'X-0000-EX'], ['', ''], ['TOTAL', `${prix} €`], ['Carte', '**** **** **** 0000']];
  l.forEach(([a, b], i) => { x.font = `${a === 'TOTAL' ? 'bold 26px' : '21px'} sans-serif`; x.textAlign = 'left'; x.fillText(a, 48, 230 + i * 52); x.textAlign = 'right'; x.fillText(b, 512, 230 + i * 52); });
  for (let i = 0; i < 90; i++) if ((i * 7919) % 5 < 3) x.fillRect(80 + i * 4.5, 670, (i * 31) % 3 ? 2 : 4, 70);
  x.textAlign = 'center'; x.font = '18px sans-serif'; x.fillText('Ticket inventé, sans valeur', 280, 780);
  return c.toDataURL('image/jpeg', 0.85);
}

/** Masquage : on trace des rectangles, ils sont gravés dans l'image avant qu'elle ne soit gardée. */
export function masque(image) {
  return new Promise((fini) => {
    const d = fenetre('Masquez vos informations personnelles', `<p class="aide">Tracez un rectangle sur votre nom, votre téléphone et votre numéro de carte. Ces zones sont effacées de la photo avant l’envoi.</p>
<canvas class="toile" tabindex="0" aria-label="Document à masquer : tracez un rectangle sur chaque zone à cacher"></canvas>
<div class="rang"><button type="button" class="b vide petit" data-m="annule">Annuler le dernier</button><button type="button" class="b petit" data-m="valide">Valider</button></div>`, 'large');
    const c = $('canvas', d), x = c.getContext('2d'), rects = [];
    let en = null, rendu = null;
    const i = new Image();
    const dessine = () => { x.drawImage(i, 0, 0); x.fillStyle = '#1d1d1d'; [...rects, ...(en ? [en] : [])].forEach((r) => x.fillRect(r.x, r.y, r.l, r.h)); };
    i.onload = () => { c.width = i.naturalWidth; c.height = i.naturalHeight; dessine(); };
    i.src = image;
    const pos = (e) => { const b = c.getBoundingClientRect(); return [(e.clientX - b.left) * c.width / b.width, (e.clientY - b.top) * c.height / b.height]; };
    let a = null;
    c.addEventListener('pointerdown', (e) => { a = pos(e); c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', (e) => { if (!a) return; const p = pos(e); en = { x: Math.min(a[0], p[0]), y: Math.min(a[1], p[1]), l: Math.abs(p[0] - a[0]), h: Math.max(Math.abs(p[1] - a[1]), 26) }; dessine(); });
    const lache = () => { if (en && en.l > 8) rects.push(en); en = null; a = null; dessine(); };
    c.addEventListener('pointerup', lache); c.addEventListener('pointercancel', lache);
    $('[data-m=annule]', d).onclick = () => { rects.pop(); dessine(); };
    $('[data-m=valide]', d).onclick = () => { dessine(); rendu = c.toDataURL('image/jpeg', 0.78); d.close(); };
    d.addEventListener('close', () => fini(rendu));
  });
}

/** Espaces insécables devant ? ! : ; et » dans tout ce qui s'affiche (typographie française). */
const lie = (n) => {
  if (n.nodeType === 3) { if (/ [?!:;»%€]|« |\d (?:h|cm|mm|km)\b|Membre \d/.test(n.data) && !n.parentElement?.closest('textarea, script, style')) n.data = n.data.replace(/ ([?!:;»%€])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (?=(?:h|cm|mm|km)\b)/g, '$1\u00a0').replace(/([Mm]embre) (?=\d)/g, '$1\u00a0'); return; }
  if (n.nodeType === 1) { const w = document.createTreeWalker(n, 4); while (w.nextNode()) lie(w.currentNode); }
};
lie(document.body);
new MutationObserver((m) => m.forEach((x) => x.addedNodes.forEach(lie))).observe(document.body, { childList: true, subtree: true });

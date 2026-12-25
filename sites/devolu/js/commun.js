// Petits outils partagés par la candidature, l'espace membre et le bureau.
import { documents, indiceProvenance } from './regles.js';
import { cachet } from './sceau.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const src = (p, petit) => (String(p).startsWith('data:image/') ? p : `../img/pieces/${encodeURIComponent(p)}${petit && !/-\d$/.test(p) ? '-p' : ''}.webp`);
export const lettres = (n, f) => (n === 1 && f ? 'une' : ['zéro', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six'][n] || String(n));
export const maj1 = (t) => t[0].toUpperCase() + t.slice(1);
export const dateC = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
export const depuis = (d) => { const h = (Date.now() - new Date(d)) / 36e5; return h < 1 ? 'à l’instant' : h < 24 ? `il y a ${Math.round(h)} h` : h < 48 ? 'hier' : `il y a ${Math.round(h / 24)} jours`; };

/** Pastille d'indice : cachet de la pièce et note de son dossier. */
export const pastille = (p) => { const i = indiceProvenance(p.categorie, p.docs); return `<span class="pastille" title="Indice de provenance : ${i.indice} sur 100">${cachet(p.id)}<b>${i.indice}</b></span>`; };

let minuterie;
export function dit(texte) {
  let z = $('#avis');
  if (!z) { z = document.createElement('div'); z.id = 'avis'; z.setAttribute('role', 'status'); document.body.append(z); }
  z.textContent = texte; z.classList.add('vu');
  clearTimeout(minuterie); minuterie = setTimeout(() => z.classList.remove('vu'), 4200);
}

/** Fenêtre de dialogue. `corps` est du HTML déjà échappé. Renvoie l'élément <dialog>. */
export function fenetre(titre, corps, classe = '') {
  const d = document.createElement('dialog');
  d.className = `fenetre ${classe}`;
  d.innerHTML = `<form method="dialog" class="f-ferme"><button aria-label="Fermer"><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="M3 3L17 17M17 3L3 17" stroke="currentColor" fill="none" stroke-width="1.4"/></svg></button></form><h2>${esc(titre)}</h2><div class="f-corps">${corps}</div>`;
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

/** Un ticket inventé, pour essayer le masquage sans fournir le sien. */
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
    const d = fenetre('Masquez ce qui vous regarde', `<p class="aide">Passez le doigt ou la souris sur votre nom, votre téléphone et votre carte. Ce qui est caché ici l’est pour tout le monde, bureau compris.</p>
<canvas class="toile" tabindex="0" aria-label="Document à masquer : tracez un rectangle sur chaque zone à cacher"></canvas>
<div class="rang"><button type="button" class="bouton fin petit" data-m="annule">Annuler le dernier</button><button type="button" class="bouton petit" data-m="valide">Garder ainsi</button></div>`, 'large');
    const c = $('canvas', d), x = c.getContext('2d'), rects = [];
    let en = null, rendu = null;
    const i = new Image();
    const dessine = () => { x.drawImage(i, 0, 0); x.fillStyle = '#1b1015'; [...rects, ...(en ? [en] : [])].forEach((r) => x.fillRect(r.x, r.y, r.l, r.h)); };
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

/** Lignes du dossier à réunir : une case par document, une photo pour les papiers. */
export const lignesDossier = (p) => documents(p.categorie).map((d) => {
  const a = p.docs?.includes(d.id), f = p.fichiers?.[d.id];
  return `<li class="doc ${a ? 'acquis' : ''}"><label><input type="checkbox" data-doc="${d.id}" ${a ? 'checked' : ''}><span><b>${d.nom}</b><small>${d.aide}</small></span></label>
<div class="d-act">${f ? `<img src="${f}" alt="Votre document, zones masquées">` : ''}<label class="lien d-photo"><input type="file" accept="image/*" data-fichier="${d.id}" class="vh"><span>${f ? 'Remplacer' : 'Ajouter la photo'}</span></label>${d.id === 'ticket' && !f ? `<button type="button" class="lien" data-exemple="${d.id}">Essayer avec un ticket inventé</button>` : ''}</div></li>`;
}).join('');

/** Branche une liste `lignesDossier`. `apres` est appelé après chaque changement. */
export function brancheDossier(zone, p, apres) {
  p.docs ||= []; p.fichiers ||= {};
  const pose = async (doc, image) => { const m = await masque(image); if (!m) return; p.fichiers[doc] = m; if (!p.docs.includes(doc)) p.docs.push(doc); apres(); };
  zone.addEventListener('change', async (e) => {
    const t = e.target;
    if (t.dataset.doc) { p.docs = t.checked ? [...new Set([...p.docs, t.dataset.doc])] : p.docs.filter((x) => x !== t.dataset.doc); if (!t.checked) delete p.fichiers[t.dataset.doc]; apres(); }
    if (t.dataset.fichier && t.files[0]) { try { await pose(t.dataset.fichier, await photo(t.files[0], 760)); } catch (x) { dit(x.message); } t.value = ''; }
  });
  zone.addEventListener('click', (e) => { const b = e.target.closest('[data-exemple]'); if (b) pose(b.dataset.exemple, ticketExemple(p.maison || undefined)); });
}

/** Jauge du dossier. */
export const jauge = (p) => { const i = indiceProvenance(p.categorie, p.docs); return `<div class="jauge" role="img" aria-label="Indice de provenance ${i.indice} sur 100"><div class="j-cachet">${cachet(p.id || p.titre || 'dossier')}</div><p><strong>${i.indice}</strong> sur 100</p><p>${i.mention}</p><i style="--v:${i.indice}%"></i></div>`; };

/** Espaces insécables devant ? ! : ; et » dans tout ce qui s'affiche (typographie française). */
const lie = (n) => {
  if (n.nodeType === 3) { if (/ [?!:;»%€]|« |\d (?:h|cm|mm|km)\b|Membre \d/.test(n.data) && !n.parentElement?.closest('textarea, script, style')) n.data = n.data.replace(/ ([?!:;»%€])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (?=(?:h|cm|mm|km)\b)/g, '$1\u00a0').replace(/([Mm]embre) (?=\d)/g, '$1\u00a0'); return; }
  if (n.nodeType === 1) { const w = document.createTreeWalker(n, 4); while (w.nextNode()) lie(w.currentNode); }
};
lie(document.body);
new MutationObserver((m) => m.forEach((x) => x.addedNodes.forEach(lie))).observe(document.body, { childList: true, subtree: true });

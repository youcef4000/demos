// Les briques de l'interface : langue, montants, quantités, icônes, feuilles et bulles.
import { PAR_ID } from './catalogue.js';
import { dessin } from './dessins.js';
import { WILAYA } from './wilayas.js';
export { dessin };
export let langue = 'fr';
export function parler(l) { langue = l === 'ar' ? 'ar' : 'fr'; document.documentElement.lang = langue; document.documentElement.dir = langue === 'ar' ? 'rtl' : 'ltr'; }
// En français, l'espace avant « ? », « : » et dans les guillemets ne se coupe jamais en fin de ligne.
const insecable = (s) => (typeof s === 'string' ? s.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0') : s);
export const t = (fr, ar) => (langue === 'ar' ? ar : insecable(fr)), T = (x) => (Array.isArray(x) ? t(x[0], x[1]) : x);
export const h = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const nb = (x, d = 0) => Number(x).toLocaleString('fr-FR', { maximumFractionDigits: d }).replace(/\u202f/g, '\u00a0'), nom = (id) => T([PAR_ID[id].fr, PAR_ID[id].ar]);
export const nomW = (w) => (WILAYA[w] ? t(WILAYA[w].fr, WILAYA[w].ar) : '');
// L'arabe compte autrement : un, deux, de trois à dix, puis au-delà.
export const compteAr = (n, un, deux, peu, plus) => (n === 1 ? un : n === 2 ? deux : n <= 10 ? `${n} ${peu}` : `${n} ${plus}`);
export const jours = (n) => t(`${n} jour${n > 1 ? 's' : ''}`, compteAr(n, 'يوم واحد', 'يومين', 'أيام', 'يوما')), moisN = (n) => t(`${n} mois`, compteAr(n, 'شهر واحد', 'شهرين', 'أشهر', 'شهرا')), semaines = (n) => t(`${n} semaine${n > 1 ? 's' : ''}`, compteAr(n, 'أسبوع واحد', 'أسبوعين', 'أسابيع', 'أسبوعا'));
export const personnes = (f) => { const a = t(`${f.adultes} adulte${f.adultes > 1 ? 's' : ''}`, compteAr(f.adultes, 'بالغ واحد', 'بالغين اثنين', 'بالغين', 'بالغا')); return f.enfants ? `${a}${t(' et ', ' و')}${t(`${f.enfants} enfant${f.enfants > 1 ? 's' : ''}`, compteAr(f.enfants, 'طفل واحد', 'طفلين', 'أطفال', 'طفلا'))}` : a; };
export const DA = () => t('DA', 'دج'), da = (x, d = 0) => `<span class="da">${nb(x, d)}<i>${DA()}</i></span>`, daT = (x, d = 0) => `${nb(x, d)} ${DA()}`;
export const num = (v) => { const s = String(v ?? '').replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x660)).replace(/[\s\u00a0\u202f]/g, '').replace(',', '.'), x = Number(s); return s && Number.isFinite(x) && x >= 0 ? x : 0; };
// « 1,5 kg », « 250 g », « 8 œufs »
export function qte(id, q) {
  const p = PAR_ID[id]; if (p.base === 'kg') return q < 1 ? `${nb(q * 1000)} ${t('g', 'غ')}` : `${nb(q, 2)} ${t('kg', 'كغ')}`; if (p.base === 'L') return q < 1 ? `${nb(q * 1000)} ${t('ml', 'مل')}` : `${nb(q, 2)} ${t('L', 'ل')}`;
  if (id === 'oeuf') return q >= 30 && q % 30 === 0 ? t(`${q / 30} plateau${q > 30 ? 'x' : ''}`, `${q / 30} بلاطو`) : t(`${nb(q)} œuf${q > 1 ? 's' : ''}`, `${nb(q)} بيضة`); if (id === 'pain') return t(`${nb(q)} baguette${q > 1 ? 's' : ''}`, `${nb(q)} خبزة`); return `× ${nb(q)}`;
}
// Le prix tel qu'on le voit au marché : au kilo, au plateau, au bidon de 5 litres.
export const alEtalage = (id) => { const p = PAR_ID[id], v = p.vente; if (id === 'oeuf') return t('le plateau de 30', 'بلاطو 30 بيضة'); if (p.base === 'u') return t('la pièce', 'للوحدة'); if (v === 1) return p.base === 'L' ? t('le litre', 'للتر') : t('le kilo', 'للكيلو'); return t(`les ${qte(id, v)}`, qte(id, v)); };
export const prixEtal = (id, u) => u * PAR_ID[id].vente;
const loc = () => (langue === 'ar' ? 'ar-DZ-u-nu-latn' : 'fr-FR'), jourDe = (x) => (typeof x === 'string' ? new Date(`${x}T12:00:00`) : new Date(x));
export const jour = (x, o = { day: 'numeric', month: 'long' }) => { const s = jourDe(x).toLocaleDateString(loc(), o); return langue === 'fr' ? s.replace(/^1 /, '1er ') : s; }, moisCourt = (m) => jourDe(`${m}-15`).toLocaleDateString(loc(), { month: 'short' }).replace('.', '');
export const pct = (x) => `<bdi>${x > 0 ? '+' : x < 0 ? '−' : ''}${Math.abs(Math.round(x))} %</bdi>`;

const I = {
  maison: 'M4 11.500 12 4.500l8 7M6 10v9.500h12V10M10 19.500v-5h4v5', etiquette: 'M11 4H4.500v6.500L13.500 20 20 13.500ZM8.200 8.200h.01', portefeuille: 'M4 7.500C4 6 5 5 6.500 5H17v3M4 7.500C4 9 5 9 6.500 9H20v10H6.500C5 19 4 18 4 16.500ZM16 14h.01', grille: 'M5 5h5.500v5.500H5ZM13.500 5H19v5.500h-5.500ZM5 13.500h5.500V19H5ZM13.500 13.500H19V19h-5.500Z',
  plus: 'M12 5v14M5 12h14', moins: 'M5 12h14', croix: 'M6 6l12 12M18 6 6 18', coche: 'M5 12.500l4.500 4.500L19 7.500', cherche: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13ZM15.500 15.500 20 20', partage: 'M12 15V4M8 7.500 12 3.800l4 3.700M6 12v7.500h12V12', change: 'M5 9h12l-3.500-3.500M19 15H7l3.500 3.500', retour: 'M15 5l-7 7 7 7',
  baisse: 'M12 5v13M6.500 12.500 12 18l5.500-5.500', hausse: 'M12 19V6M6.500 11.500 12 6l5.500 5.500', caddie: 'M3 5h3l2.500 10.500h9L20 8H7M9.500 19.500h.01M16.500 19.500h.01', balance: 'M12 5v14M7 19h10M5 7.500l7-1.500 7 1.500M5 7.500l-2.500 6h5ZM19 7.500l-2.500 6h5Z', megaphone: 'M4 10v4h3l8 4.500v-13L7 10ZM18 9.500c1.200 1.500 1.200 3.500 0 5M8 14.500 9.500 20', main: 'M8 12V6.500a1.500 1.500 0 0 1 3 0V11V5a1.500 1.500 0 0 1 3 0v6-4a1.500 1.500 0 0 1 3 0v7c0 4-2.500 6-5.500 6S7 18 5 14.500c-.8-1.500 1-2.800 2-1.500Z',
  carnet: 'M7 4h11v16H7ZM4.500 8H9M4.500 12H9M4.500 16H9M12.500 9H15M12.500 13H15', cible: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM12 15.500a3.500 3.500 0 1 0 0-7 3.500 3.500 0 0 0 0 7Z', piece: 'M12 20a8 8 0 1 0 0-16 8 8 0 0 0 0 16ZM12 8v8M9.500 10h3.500a1.600 1.600 0 0 1 0 3.500H9.500', essence: 'M5 20V5h8v15M4 20h10M7.500 8.500h3M13 11h2.500v5.500a1.700 1.700 0 0 0 3.400 0V9L16.500 6.500', calendrier: 'M5 6.500h14V19H5ZM5 10.500h14M8.500 4v4M15.500 4v4', tasse: 'M5 8h11v6c0 3-2 4.500-5.500 4.500S5 17 5 14ZM16 9.500h2a2 2 0 0 1 0 4.500h-2M8.500 4.500v1M12.500 4.500v1', muscle: 'M12 20c4 0 6.500-3 6.500-7S15.500 4 12 4 5.500 9 5.500 13s2.500 7 6.500 7Z', bouclier: 'M12 4l7 2.500V12c0 4-3 6.800-7 8-4-1.200-7-4-7-8V6.500ZM9 12l2.300 2.300L15.300 10', image: 'M4.500 5.500h15v13h-15ZM4.500 15.500l4.500-4 3.500 3 2.500-2 4.500 3.500M9 9.500h.01', reglage: 'M5 8h9M18 8h1M5 16h1M10 16h9M16 10.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400ZM8 18.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400Z', cloche: 'M7 16.500V11a5 5 0 0 1 10 0v5.500ZM5 16.500h14M10.500 19.500h3', corbeille: 'M5 7h14M9.500 7V4.500h5V7M7 7l1 12.500h8L17 7M10.500 10.500v5.500M13.500 10.500v5.500', colle: 'M8 5h8v3H8ZM8 6.500H5.500v13h13v-13H16M9 12h6M9 15.500h4', crayon: 'M5 19l1-4L16 5l3 3L9 18ZM14 7l3 3',
};
export const ic = (n) => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${I[n]}"/></svg>`;
export const SIGNE = '<svg viewBox="17 1 66 102" aria-hidden="true"><path d="M72 32.5A22 21 0 0 0 28 32.5C28 47.5 50 45 50 59" fill="none" stroke="#fff" stroke-width="17.500" stroke-linecap="round"/><path d="M59.500 77C60 68 67.500 62.500 78 64.500 76.500 74 69.500 79.500 59.500 77Z" fill="#7fe0a8"/><circle cx="50" cy="87.500" r="14.500" fill="#ff7a1a"/></svg>';
export const mouvementTag = (p) => `<span class="etiquette ${p < 0 ? 'baisse' : 'hausse'}">${ic(p < 0 ? 'baisse' : 'hausse')}${pct(p)}</span>`;
export const pasAPas = (nomGeste, v, min, max, titre) => `<span class="pas" role="group" aria-label="${h(titre)}"><button type="button" data-g="${nomGeste}" data-v="-1" aria-label="${t('Moins', 'أقل')}" ${v <= min ? 'disabled' : ''}>−</button><output>${v}</output><button type="button" data-g="${nomGeste}" data-v="1" aria-label="${t('Plus', 'أكثر')}" ${v >= max ? 'disabled' : ''}>+</button></span>`;
export const puce = (geste, v, texte, on) => `<button type="button" class="puce" data-g="${geste}" data-v="${h(v)}" aria-pressed="${!!on}">${texte}</button>`;
export const champ = (titre, corps, aide = '') => `<label class="champ"><span>${titre}</span>${corps}${aide ? `<small>${aide}</small>` : ''}</label>`;
export const montant = (nomI, v = '', { unite = DA(), ph = '', attr = '' } = {}) => `<span class="avec-unite"><input class="entree" inputmode="decimal" autocomplete="off" data-i="${nomI}" name="${nomI}" value="${v === 0 || v === null ? '' : h(v)}" placeholder="${h(ph)}" ${attr}><i>${unite}</i></span>`;

let minuteur; export function bulle(texte, action) { document.querySelector('.bulle')?.remove(); const b = document.createElement('div'); b.className = 'bulle'; b.setAttribute('role', 'status'); b.innerHTML = `<span>${h(texte)}</span>`; if (action) { const x = document.createElement('button'); x.textContent = action.texte; x.onclick = () => { b.remove(); action.faire(); }; b.append(x); } (document.querySelector('dialog[open]') || document.body).append(b); clearTimeout(minuteur); minuteur = setTimeout(() => b.remove(), action ? 6000 : 3200); }
// Une feuille qui monte du bas. gestes : ce que font ses boutons ; fermer() la range.
export function feuille(titre, corps, { gestes = {}, champs = {}, apres } = {}) {
  document.querySelector('dialog')?.remove(); const d = document.createElement('dialog'); d.innerHTML = `<div class="dedans"><div class="haut"><h2>${titre}</h2><button class="rond" data-g="fermer" aria-label="${t('Fermer', 'إغلاق')}">${ic('croix')}</button></div>${corps}</div>`; document.body.append(d);
  const fermer = () => { d.close(); d.remove(); }, api = { fermer, el: d, zone: (id, html) => { const z = d.querySelector(`#${id}`); if (z) z.innerHTML = html; } }; d.addEventListener('close', () => d.remove());
  d.addEventListener('click', (e) => { if (e.target === d) return fermer(); const b = e.target.closest('[data-g]'); if (!b || !d.contains(b)) return; e.stopPropagation(); if (b.dataset.g === 'fermer') return fermer(); gestes[b.dataset.g]?.(b, api); });
  d.addEventListener('input', (e) => { const i = e.target.closest('[data-i]'); if (i) { e.stopPropagation(); champs[i.dataset.i]?.(i, api); } }); d.addEventListener('submit', (e) => { e.preventDefault(); e.stopPropagation(); gestes.valider?.(e.target, api); }); d.showModal(); apres?.(api); return api;
}
// Partager : la feuille du téléphone si elle existe, sinon WhatsApp.
export async function partager({ texte, titre = 'Chhal', url, fichier }) {
  try { if (fichier && navigator.canShare?.({ files: [fichier] })) { await navigator.share({ files: [fichier], text: texte }); return; } if (!fichier && navigator.share) { await navigator.share({ title: titre, text: texte, ...(url ? { url } : {}) }); return; } } catch (e) { if (e.name === 'AbortError') return; }
  window.open(`https://wa.me/?text=${encodeURIComponent([texte, url].filter(Boolean).join('\n'))}`, '_blank', 'noopener');
}

// Petites choses partagées par les écrans.
import { QR } from './qr.js';
export const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
export const html = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
let minuterie; export function bulle(t, genre = '') { let b = $('#bulle'); if (!b) { b = document.createElement('div'); b.id = 'bulle'; b.setAttribute('role', 'status'); document.body.append(b); } (document.querySelector('dialog[open]') || document.body).append(b); b.className = genre; b.textContent = t; b.classList.add('vue'); clearTimeout(minuterie); minuterie = setTimeout(() => b.classList.remove('vue'), 3600); }
// Une feuille qui monte du bas. Rend l'élément ; il se ferme avec la croix, le fond ou Échap.
export function feuille(contenu, { classe = '', fermer = 'Fermer', apres = () => {} } = {}) {
  const d = document.createElement('dialog'); d.className = `feuille ${classe}`; d.innerHTML = `<button class="fermer" type="button" aria-label="${html(fermer)}"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"><path d="M5 5l14 14M19 5L5 19"/></svg></button><div class="dedans">${contenu}</div>`;
  document.body.append(d); d.addEventListener('close', () => { d.remove(); apres(); }); d.addEventListener('click', (e) => { if (e.target === d || e.target.closest('.fermer')) d.close(); }); d.showModal(); d.focus(); return d;
}
export const qr = (texte, encre = '#2a1033') => QR(texte, encre);
export async function copier(t) { try { await navigator.clipboard.writeText(t); return true; } catch { const a = document.createElement('textarea'); a.value = t; a.style.cssText = 'position:fixed;opacity:0'; document.body.append(a); a.select(); const ok = document.execCommand('copy'); a.remove(); return ok; } }
// Ouvrir la messagerie avec un texte prêt. WhatsApp partout, SMS là où les gens s'écrivent par SMS.
export const lienMessage = (canal, tel, t) => (canal === 'sms' ? `sms:${tel ? `+${tel}` : ''}?&body=${encodeURIComponent(t)}` : `https://wa.me/${tel || ''}?text=${encodeURIComponent(t)}`);
export const racine = () => new URL('..', import.meta.url).href;
export const lienCarte = (p) => `${racine()}c/?${new URLSearchParams(p)}`;
export function telecharger(nom, blob) { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nom; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); }

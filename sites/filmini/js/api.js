import { API } from './config.js';
export const branche = !!API;
export class Souci extends Error { constructor(m, statut, d) { super(m); this.statut = statut; this.d = d; } }
export async function api(chemin, corps, { methode, type } = {}) {
  let r; try { r = await fetch(API + chemin, { method: methode || (corps === undefined ? 'GET' : 'POST'), headers: corps === undefined ? {} : { 'Content-Type': type || 'application/json' }, body: corps === undefined ? undefined : type ? corps : JSON.stringify(corps) }); } catch { throw new Souci('Pas de réseau. Vérifie ta connexion, rien n’a été débité.', 0); }
  const d = await r.json().catch(() => ({})); if (!r.ok) throw new Souci(d.message || 'Le serveur a un problème. Réessaie dans un instant.', r.status, d); return d;
}
let t; export function dire(m) { let e = document.querySelector('.mot'); if (!e) { e = document.createElement('div'); e.className = 'mot'; e.setAttribute('role', 'status'); document.body.append(e); } e.textContent = m; requestAnimationFrame(() => e.classList.add('vu')); clearTimeout(t); t = setTimeout(() => e.classList.remove('vu'), 4200); }
export async function copier(x) { try { await navigator.clipboard.writeText(x); dire('Copié'); } catch { const a = document.createElement('textarea'); a.value = x; document.body.append(a); a.select(); document.execCommand('copy'); a.remove(); dire('Copié'); } }
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const nombre = (n) => Number(n).toLocaleString('fr-FR').replace(/\s/g, ' ');

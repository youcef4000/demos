export const $ = (q, d = document) => d.querySelector(q);
export const $$ = (q, d = document) => [...d.querySelectorAll(q)];
export const esc = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' })[c]);
// Pour l'affichage seulement : jamais un « ? » seul au début d'une ligne
export const fin = (t) => esc(t).replace(/ (?=[?!:;»])/g, '\u00a0').replace(/« /g, '«\u00a0');
export const doux = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const attendre = (ms) => new Promise((r) => setTimeout(r, ms));
export const jourLong = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
export const jourCourt = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
export async function copier(texte) {
  try { await navigator.clipboard.writeText(texte); return true; } catch { /* page ouverte sans HTTPS, ou navigateur intégré */ }
  const z = document.createElement('textarea'); z.value = texte; z.style.cssText = 'position:fixed;opacity:0'; document.body.append(z); z.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* rien */ } z.remove(); return ok;
}
// Un bouton qui copie et le dit, sans changer de taille
export async function copierAvec(bouton, texte, fait = 'Copié') { const ok = await copier(texte), avant = bouton.dataset.avant || (bouton.dataset.avant = bouton.textContent); bouton.style.minWidth = `${bouton.offsetWidth}px`; bouton.textContent = ok ? fait : 'Copie refusée'; clearTimeout(bouton.minuteur); bouton.minuteur = setTimeout(() => { bouton.textContent = avant; }, 1800); return ok; }

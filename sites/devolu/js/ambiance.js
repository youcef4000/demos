// Les trois ambiances : bois de violette, nacre, malachite. Le choix reste dans le navigateur.
export const AMBIANCES = { violette: 'Bois de violette', nacre: 'Nacre', malachite: 'Malachite' };
const CLE = 'devolu.ambiance';
const lire = () => { try { return localStorage.getItem(CLE); } catch { return null; } };

export function pose(a, garde = true) {
  const v = AMBIANCES[a] ? a : 'violette';
  document.documentElement.dataset.ambiance = v;
  if (garde) try { localStorage.setItem(CLE, v); } catch { /* navigation privée */ }
  document.querySelectorAll('.ambiances button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.a === v)));
  return v;
}
export const courante = () => document.documentElement.dataset.ambiance || 'violette';
export const choix = () => `<div class="ambiances" role="group" aria-label="Ambiance">${Object.entries(AMBIANCES).map(([k, n]) => `<button type="button" data-a="${k}" aria-pressed="${courante() === k}" title="${n}"><i></i><span class="vh">${n}</span></button>`).join('')}</div>`;

pose(lire() || document.documentElement.dataset.ambiance, false);
document.addEventListener('click', (e) => { const b = e.target.closest('.ambiances button'); if (b) pose(b.dataset.a); });

// Choix de la palette : posé avant l'affichage, puis dessiné dans les emplacements [data-palettes].
(() => {
  const P = { vert: ['Vert anglais et rose', '#1f4a38', '#f3cdcf'], grenat: ['Grenat et beurre', '#6b1226', '#f2e0b0'], roi: ['Bleu roi et pêche', '#22397a', '#f4cfc0'], tabac: ['Tabac et bleu ciel', '#643a20', '#c3dae7'] };
  const r = document.documentElement; let c = 'vert';
  try { c = localStorage.getItem('devolu.palette') || c; } catch { /* mémoire indisponible */ }
  const pose = (k) => { c = P[k] ? k : 'vert'; r.dataset.palette = c; document.querySelectorAll('.palettes button').forEach((b) => b.setAttribute('aria-pressed', b.value === c)); document.querySelector('meta[name=theme-color]')?.setAttribute('content', '#ffffff'); };
  pose(c);
  window.palettes = () => document.querySelectorAll('[data-palettes]:empty').forEach((z) => {
    z.innerHTML = `<div class="palettes" role="group" aria-label="Couleurs du site"><span>Couleurs</span>${Object.entries(P).map(([k, [n, a, b]]) => `<button type="button" value="${k}" aria-label="${n}" title="${n}" aria-pressed="${k === c}"><i style="background:${a}"></i><i style="background:${b}"></i></button>`).join('')}</div>`;
    z.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; pose(b.value); try { localStorage.setItem('devolu.palette', b.value); } catch { /* rien */ } };
  });
  document.addEventListener('DOMContentLoaded', window.palettes);
})();

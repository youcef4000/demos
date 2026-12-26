// Essai : trois matières pour le fond, dans les mêmes couleurs, à comparer sur le vrai site.
// Quand le choix est fait, il ne reste qu'une matière dans js/fond.js et ce fichier disparaît.
(() => {
  const M = { or: 'Or liquide', verre: 'Verre', halo: 'Halo' };
  const racine = document.documentElement, CLE = 'devolu.matiere', lit = () => { try { return localStorage.getItem(CLE); } catch { return null; } };
  const demande = new URLSearchParams(location.search).get('matiere');
  let ici = M[demande] ? demande : M[lit()] ? lit() : 'or';
  const pose = (k) => { ici = k; racine.dataset.matiere = k; try { localStorage.setItem(CLE, k); } catch { /* mémoire indisponible */ } racine.dispatchEvent(new CustomEvent('matiere', { detail: k })); };
  pose(ici);
  addEventListener('DOMContentLoaded', () => {
    const z = document.createElement('div'); z.className = 'matieres'; z.setAttribute('role', 'group'); z.setAttribute('aria-label', 'Essayer une autre matière');
    z.innerHTML = Object.entries(M).map(([k, nom]) => `<button type="button" data-k="${k}" aria-pressed="${k === ici}"><i class="m-${k}"></i><span>${nom}</span></button>`).join('');
    // Sur téléphone, les trois pastilles se rangent en une seule dès qu'on fait défiler la page.
    const etroit = matchMedia('(max-width:1360px)'); let y = scrollY; addEventListener('scroll', () => { if (Math.abs(scrollY - y) > 60) { y = scrollY; z.classList.add('plie'); } }, { passive: true });
    z.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (z.classList.contains('plie') && etroit.matches) { z.classList.remove('plie'); return; } const va = () => { pose(b.dataset.k); z.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); }; if (document.startViewTransition && !matchMedia('(prefers-reduced-motion:reduce)').matches) document.startViewTransition(va).ready.catch(() => {}); else va(); };
    document.body.append(z);
  });
})();

// Essai : les trois mariages de couleurs, à comparer sur le vrai site. Un clair, un foncé, et une troisième couleur, rare.
// Quand le choix est fait, il ne reste qu'un mariage dans css/style.css et ce fichier disparaît.
(() => {
  const M = { nude: ['Nude et or rose', '#f2e4da', '#5e4b42', '#b87866'], rouge: ['Charbon et rouge', '#ede6d8', '#1c1c1c', '#b3261e'], orange: ['Charbon et orange', '#f2eadd', '#171719', '#ff552e'] };
  const racine = document.documentElement, CLE = 'devolu.mariage', lit = () => { try { return localStorage.getItem(CLE); } catch { return null; } };
  const demande = new URLSearchParams(location.search).get('couleurs');
  let ici = M[demande] ? demande : M[lit()] ? lit() : 'orange';
  const pose = (k) => { ici = k; racine.dataset.mariage = k; try { localStorage.setItem(CLE, k); } catch { /* mémoire indisponible */ } document.querySelector('meta[name=theme-color]')?.setAttribute('content', M[k][1]); racine.dispatchEvent(new CustomEvent('mariage', { detail: k })); };
  pose(ici);
  addEventListener('DOMContentLoaded', () => {
    const z = document.createElement('div'); z.className = 'mariages'; z.setAttribute('role', 'group'); z.setAttribute('aria-label', 'Essayer les couleurs');
    z.innerHTML = Object.entries(M).map(([k, [nom, c, f, r]]) => `<button type="button" data-k="${k}" aria-label="${nom}" title="${nom}" aria-pressed="${k === ici}"><i style="background:conic-gradient(${r} 0 25%,${f} 0 62.5%,${c} 0)"></i></button>`).join('');
    z.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (z.classList.contains('plie') && etroit.matches) { z.classList.remove('plie'); return; } const va = () => { pose(b.dataset.k); z.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); }; if (document.startViewTransition && !matchMedia('(prefers-reduced-motion:reduce)').matches) document.startViewTransition(va).ready.catch(() => {}); else va(); };
    // Sur téléphone, les trois pastilles se rangent en une seule dès qu'on fait défiler la page.
    const etroit = matchMedia('(max-width:1000px)'); let y = scrollY; addEventListener('scroll', () => { if (Math.abs(scrollY - y) > 60) { y = scrollY; z.classList.add('plie'); } }, { passive: true });
    document.body.append(z);
  });
})();

// Essai : quatre mariages de couleurs neutres, à comparer sur le vrai site (les valeurs sont en haut de css/style.css).
// Quand le choix est fait, il ne reste qu'un bloc de couleurs dans css/style.css et ce fichier disparaît.
(() => {
  const M = { nuit: 'Bleu nuit', titane: 'Titane', champagne: 'Champagne', bronze: 'Bronze' };
  const racine = document.documentElement, CLE = 'devolu.couleurs', lit = () => { try { return localStorage.getItem(CLE); } catch { return null; } };
  const adresse = new URLSearchParams(location.search), demande = adresse.get('couleurs');
  racine.dataset.matiere = adresse.get('matiere') || 'or'; // or, verre ou halo : le fond, voir js/fond.js
  let ici = M[demande] ? demande : M[lit()] ? lit() : 'nuit';
  const pose = (k) => { ici = k; racine.dataset.couleurs = k; try { localStorage.setItem(CLE, k); } catch { /* mémoire indisponible */ } document.querySelector('meta[name=theme-color]')?.setAttribute('content', getComputedStyle(racine).getPropertyValue('--clair').trim() || '#edecea'); racine.dispatchEvent(new CustomEvent('couleurs', { detail: k })); };
  pose(ici);
  addEventListener('DOMContentLoaded', () => {
    const z = document.createElement('div'); z.className = 'essais'; z.setAttribute('role', 'group'); z.setAttribute('aria-label', 'Essayer d’autres couleurs');
    z.innerHTML = Object.entries(M).map(([k, nom]) => `<button type="button" data-k="${k}" aria-pressed="${k === ici}"><i class="c-${k}"></i><span>${nom}</span></button>`).join('');
    // Sur téléphone, les quatre pastilles se rangent en une seule dès qu'on fait défiler la page.
    const etroit = matchMedia('(max-width:1360px)'); let y = scrollY; addEventListener('scroll', () => { if (Math.abs(scrollY - y) > 60) { y = scrollY; z.classList.add('plie'); } }, { passive: true });
    z.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (z.classList.contains('plie') && etroit.matches) { z.classList.remove('plie'); return; } const va = () => { pose(b.dataset.k); z.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b)); }; if (document.startViewTransition && !matchMedia('(prefers-reduced-motion:reduce)').matches) document.startViewTransition(va).ready.catch(() => {}); else va(); };
    document.body.append(z);
  });
})();

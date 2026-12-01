// Animations seulement si le script tourne et sans « mouvement réduit » ; filet de sécurité :
// si la page n'a pas démarré au bout de 4 s, tout s'affiche sans animation.
(function (d) {
  var rm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  d.className += rm ? ' js rm' : ' js';
  setTimeout(function () {
    if (!window.__haReady) d.className = d.className.replace(/\bjs\b/, 'nojs');
  }, 4000);
})(document.documentElement);

// Test A/B 50/50 (seulement avec ?ab=1) : chaque visiteur est tiré au sort une fois (mémorisé dans le navigateur) :
// A reste sur /ia/, B part tout de suite vers la landing / avec les mêmes paramètres (lang, plan, utm_*), sans
// afficher /ia/. La variante de l'onglet (sessionStorage « ha-ab-v ») part avec la visite et l'inscription.
(function () {
  try {
    var q = new URLSearchParams(location.search);
    if (q.get('ab') !== '1') return;
    var v = null;
    try {
      v = localStorage.getItem('ha-ab');
    } catch (e) {}
    if (v !== 'A' && v !== 'B') {
      v = Math.random() < 0.5 ? 'A' : 'B';
      try {
        localStorage.setItem('ha-ab', v);
      } catch (e) {}
    }
    try {
      sessionStorage.setItem('ha-ab-v', v);
    } catch (e) {}
    if (v === 'B') {
      q.delete('ab');
      var s = q.toString();
      // la page part : le pixel, l'écran vidéo et le compteur de visites ne tournent pas ici (ils tournent sur /)
      window.__haLeaving = true;
      document.documentElement.style.visibility = 'hidden';
      location.replace(new URL('../' + (s ? '?' + s : '') + location.hash, location.href).href);
    }
  } catch (e) {}
})();

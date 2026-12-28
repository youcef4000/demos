// Pages simplifiées (version Créative) : script classique du <head>, avant l'affichage. Les animations d'entrée
// seulement si le script tourne et sans « mouvement réduit » ; filet de sécurité : si la page n'a pas démarré au bout
// de 4 s (assets/js/funnel.js pose window.__haReady), tout s'affiche sans animation.
// La version IA charge ia/early.js, qui fait la même chose et garde le test A/B (?ab=1).
(function (d) {
  var rm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  d.className += rm ? ' js rm' : ' js';
  setTimeout(function () {
    if (!window.__haReady) d.className = d.className.replace(/\bjs\b/, 'nojs');
  }, 4000);
})(document.documentElement);

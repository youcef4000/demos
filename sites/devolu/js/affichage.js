// L'espace membre et le bureau s'ouvrent en clair, ou en noir si la personne l'a choisi. Posé avant le premier dessin de la page, pour qu'elle ne clignote pas.
(() => {
  const h = document.documentElement;
  try { if (localStorage.getItem('devolu.affichage') !== 'noir' && (h.classList.contains('bureau') || JSON.parse(localStorage.getItem('devolu.v5'))?.entre)) h.classList.add('jour'); } catch { /* mémoire indisponible */ }
})();

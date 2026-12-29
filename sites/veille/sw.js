// L'application a déménagé dans /veille/app/, avec son propre service worker.
// Celui-ci remplace l'ancien chez les personnes qui l'avaient déjà : il vide ses caches et se retire.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((cles) => Promise.all(cles.filter((k) => /^veille-2026-1[0-2]-2/.test(k)).map((k) => caches.delete(k))))
      .then(() => self.registration.unregister()),
  );
});

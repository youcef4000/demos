// Septain a été remplacé par Kitabor : cette version retire l'ancienne copie hors connexion des téléphones déjà venus.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n.startsWith('septain-')).map(n => caches.delete(n)))).then(() => self.registration.unregister())));

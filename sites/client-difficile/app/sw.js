// Hors ligne : le réseau d'abord, la copie ensuite. L'API n'est jamais gardée.
const VERSION = 'cd-1';
const FICHIERS = ['./', './app.webmanifest', '../css/base.css', '../css/rapport.css', '../css/app.css', '../fonts/anybody.woff2', '../fonts/schibsted.woff2', '../img/icone.svg', ...['app', 'api', 'stock', 'config', 'outils', 'scenarios', 'note', 'signaux', 'offres', 'dessin', 'conversation', 'rapport'].map((n) => `../js/${n}.js`)];
self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('cd-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok && r.type === 'basic') { const copie = r.clone(); e.waitUntil(caches.open(VERSION).then((c) => c.put(e.request, copie))); } return r; }).catch(async () => (await caches.match(e.request, { ignoreSearch: true })) || (e.request.mode === 'navigate' ? caches.match('./') : null) || Response.error()));
});

// Hors ligne : l'application s'ouvre sans réseau. Le réseau d'abord, la copie gardée en secours ; jamais l'API.
const VERSION = 'referini-1';
const FICHIERS = ['./', 'app.css', 'manifest.webmanifest', ...['app', 'carte', 'config', 'etat', 'exemples', 'icones', 'metiers', 'moteur', 'qrcode', 'source', 'source-distante', 'source-locale', 'textes', 'ui', 'vues', 'wilayas'].map((f) => `js/${f}.js`),
  '../fonts/readex-latin.woff2', '../fonts/readex-arabe.woff2', '../img/logo.svg', '../img/logo-blanc.svg', '../img/icone.svg', '../img/icone-192.png'];

self.addEventListener('install', (e) => e.waitUntil(caches.open(VERSION).then((c) => c.addAll(FICHIERS)).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('referini-') && k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/')) return;
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const copie = r.clone(); caches.open(VERSION).then((c) => c.put(e.request, copie)); }
    return r;
  }).catch(() => caches.match(e.request, { ignoreSearch: true }).then((r) => r || (e.request.mode === 'navigate' ? caches.match('./') : Response.error()))));
});

/* Batima : le réseau d'abord pour les pages, la réserve d'abord pour les images et les polices. Les vidéos ne sont jamais mises en réserve. */
const V = 'batima-6';
const LISTE = ['./', 'app.css', 'app.js', 'lecteur.js', '../css/batima.css', ...['regles', 'exemples', 'api', 'config', 'stock', 'local', 'ui', 'video'].map((n) => `../js/${n}.js`), '../fonts/funnel-display-latin.woff2', '../fonts/funnel-sans-latin.woff2', '../img/icone.svg'];
self.addEventListener('install', (e) => e.waitUntil(caches.open(V).then((c) => Promise.allSettled(LISTE.map((u) => c.add(u)))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('batima-') && k !== V).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const r = e.request, u = new URL(r.url);
  if (r.method !== 'GET' || u.origin !== location.origin || r.headers.has('range') || u.pathname.includes('/api/') || /\.(mp4|webm|mov)$/.test(u.pathname)) return;
  const met = (p) => { if (p.ok && p.status === 200) { const c = p.clone(); caches.open(V).then((x) => x.put(r, c)); } return p; };
  if (/\.(webp|png|svg|jpg|woff2)$/.test(u.pathname)) e.respondWith(caches.match(r).then((c) => c || fetch(r).then(met)));
  else e.respondWith(fetch(r).then(met).catch(() => caches.match(r).then((c) => c || caches.match(r, { ignoreSearch: true })).then((c) => c || (r.mode === 'navigate' ? caches.match('./') : Response.error()))));
});

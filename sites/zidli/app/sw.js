// L'application s'ouvre même quand le réseau est mauvais : le réseau d'abord, la dernière copie sinon. Les données, elles, viennent toujours du serveur.
const CACHE = 'zidli-app-1', AMOI = (k) => k === 'zidli-1' || k.startsWith('zidli-app-');
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => AMOI(k) && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/') || u.search) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(e.request, c)); } return r; }).catch(async () => (await caches.match(e.request)) || Response.error()));
});

// Le service worker du dossier app/ : garde la page de l'espace membre pour l'ouvrir même sans réseau. Le réseau passe toujours en premier.
const CACHE = 'devolu-11';
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((k) => Promise.all(k.filter((n) => n.startsWith('devolu-') && n !== CACHE).map((n) => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((k) => k.put(e.request, c)).catch(() => {}); } return r; }).catch(() => caches.match(e.request).then((r) => r || Response.error())));
});

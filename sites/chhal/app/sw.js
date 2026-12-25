// Hors connexion : l'application s'ouvre et calcule avec les derniers prix reçus. Les prix passent toujours par le réseau d'abord.
const CACHE = 'chhal-1', R = '../';
const FICHIERS = ['./', 'manifest.webmanifest', ...['theme', 'app'].map((x) => `${R}css/${x}.css`), ...['latin', 'arabic'].map((x) => `${R}fonts/rubik-${x}.woff2`), ...['mot', 'mot-clair', 'mot-ar', 'mot-ar-clair', 'icone'].map((x) => `${R}img/${x}.svg`),
  ...['app', 'budget', 'calculs', 'catalogue', 'config', 'depot', 'dessins', 'image', 'lire', 'partage', 'planifier', 'prix', 'recettes', 'reseau', 'ui', 'wilayas', 'vues/accueil', 'vues/depenses', 'vues/outils', 'vues/prix', 'vues/promos', 'vues/yekfini'].map((x) => `${R}js/${x}.js`), `${R}data/prix.json`];
self.addEventListener('install', (e) => e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('chhal-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/')) return; const cle = e.request.mode === 'navigate' ? './' : e.request;
  // Réseau d'abord, trois secondes au plus : une mise à jour ou un nouveau prix arrive dès la première ouverture.
  e.respondWith((async () => { const c = await caches.open(CACHE), garde = await c.match(cle, { ignoreSearch: true }), net = fetch(e.request).then((r) => { if (r.ok) c.put(cle, r.clone()); return r; }); if (!garde) return net; return Promise.race([net.catch(() => garde), new Promise((ok) => setTimeout(() => ok(garde), 3000))]); })());
});

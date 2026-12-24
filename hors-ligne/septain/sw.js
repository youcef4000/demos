// Lecture hors connexion. Réseau d'abord (les corrections arrivent tout de suite), copie locale si le réseau manque.
const NOM = 'septain-1', BASE = ['lire/', 'css/site.css', 'css/lire.css', 'js/lire.js', 'js/bandes.js', 'js/coffre.js', 'data/extraits.json', 'data/coffre.json', 'img/logo.svg', 'fonts/hubot-sans.woff2', 'fonts/chiffres.woff2', 'fonts/literata.woff2', ...['cameleon', 'poisson', 'perroquet', 'taupe', 'souris', 'elephant', 'renard'].map(a => `img/${a}.svg`)];
self.addEventListener('install', e => e.waitUntil(caches.open(NOM).then(c => c.addAll(BASE)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(l => Promise.all(l.filter(n => n.startsWith('septain-') && n !== NOM).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  const cle = u.origin + u.pathname;                       // jamais les paramètres : une clé d'accès ne doit pas finir dans le cache
  e.respondWith(fetch(e.request).then(r => { if (r.ok && r.status === 200) { const c = r.clone(); e.waitUntil(caches.open(NOM).then(x => x.put(cle, c))); } return r; }).catch(() => caches.match(cle).then(r => r || Response.error())));
});

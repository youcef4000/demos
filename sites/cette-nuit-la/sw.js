// Hors ligne : le réseau d'abord pour les pages et le code (jamais de vieille version), le cache d'abord pour ce qui ne change pas.
const C = 'cnl-3', BASE = ['creer/', 'c/', 'merci/', 'css/polices.css', 'css/site.css', 'css/app.css', 'css/cadeau.css', 'js/ciel.js', 'js/son.js', 'js/sons.js', 'js/silhouettes.js', 'js/choixson.js', 'js/encodeur.js', 'js/affiche.js', 'js/cadeau.js', 'js/commun.js', 'js/villes.js', 'js/vivant.js', 'js/textes.js', 'js/creer.js', 'js/merci.js', 'js/ouvrir.js', 'vendor/astronomy.min.js', 'vendor/fflate.js', 'vendor/qrcode.js', 'data/ciel.json', 'data/coffre.json', 'data/villes.txt', 'fonts/fell-canon.woff2', 'fonts/fell-canon-i.woff2', 'fonts/fell-pica.woff2', 'fonts/fell-pica-i.woff2', 'fonts/familjen.woff2'];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(BASE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('cnl-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(new URL('./', location).pathname)) return;
  const cle = u.origin + u.pathname, garde = r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(cle, k)); } return r; };
  if (/\/(fonts|vendor|img)\//.test(u.pathname) || /\/(data\/(ciel|villes)|sons\/)/.test(u.pathname)) e.respondWith(caches.match(cle).then(r => r || fetch(e.request).then(garde)));
  else e.respondWith(fetch(e.request).then(garde).catch(() => caches.match(cle).then(r => r || Response.error())));
});

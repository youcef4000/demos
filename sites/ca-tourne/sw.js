// Hors ligne : le réseau d'abord pour les pages et le code (jamais de vieille version), le cache d'abord pour ce qui ne change pas.
// Les films d'exemple ne sont pas gardés : ils pèsent lourd et se lisent par morceaux.
const C = 'ca-tourne-1', ORT = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist/';
const BASE = ['studio/', 'css/polices.css', 'css/studio.css', 'manifest.webmanifest', 'img/marque.svg', 'img/icone.svg', 'modeles/u2netp.onnx', 'vendor/mediabunny.min.mjs', 'vendor/mediabunny-aac-encoder.min.mjs',
  ...['claude', 'couleurs', 'detourage', 'export', 'film', 'maquettes', 'modele', 'musique', 'nuanceurs', 'rendu', 'scenario', 'son-ouvrier', 'studio', 'styles', 'texte', 'tournage'].map(n => `js/${n}.js`),
  ...['archivo', 'archivo-large', 'archivo-serre'].map(n => `fonts/${n}.v.woff2`), ...['bodoni', 'bagel', 'young', 'marcellus', 'tilt', 'unbounded', 'reem', 'reem-arabic', 'alexandria-arabic'].map(n => `fonts/${n}.woff2`)];
self.addEventListener('install', e => { e.waitUntil(caches.open(C).then(c => c.addAll(BASE)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('ca-tourne-') && x !== C).map(x => caches.delete(x)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return; const u = new URL(e.request.url), ici = u.origin === location.origin && u.pathname.startsWith(new URL('./', location).pathname), ort = e.request.url.startsWith(ORT);
  if ((!ici && !ort) || /\/films\//.test(u.pathname) || e.request.headers.has('range')) return;
  const cle = u.origin + u.pathname, garde = r => { if (r.ok && r.status === 200) { const k = r.clone(); caches.open(C).then(c => c.put(cle, k)).catch(() => { }); } return r; };
  if (ort || /\/(fonts|vendor|img|modeles)\//.test(u.pathname)) e.respondWith(caches.match(cle).then(r => r || fetch(e.request).then(garde)));
  else e.respondWith(fetch(e.request).then(garde).catch(() => caches.match(cle).then(r => r || Response.error())));
});

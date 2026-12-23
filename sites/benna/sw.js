// Service worker de Benna (portée : /benna/) : l'application s'ouvre et les recettes se lisent sans réseau.
// - Pages, scripts, styles : réseau d'abord (dernière version), copie en cache pour le hors-ligne.
// - Images, polices, vidéos : cache d'abord, rafraîchi en arrière-plan.
// Changer VERSION à chaque modification de ce fichier : les anciens caches sont supprimés.

const VERSION = 'benna-deux-mondes-12';
// Photos gardées à la demande (réglages) : ce cache survit aux mises à jour.
const PHOTOS = 'benna-photos';
const COQUILLE = [
  './', 'style.css', 'manifest.webmanifest', 'img/logo.svg', 'img/logo-192.png',
  'fonts/lalezar-arabic-400-normal.woff2', 'fonts/lalezar-latin-400-normal.woff2',
  'fonts/readex-pro-arabic-wght-normal.woff2', 'fonts/readex-pro-latin-wght-normal.woff2',
  'fonts/baloo-bhaijaan-2-arabic-wght-normal.woff2', 'fonts/baloo-bhaijaan-2-latin-wght-normal.woff2',
  'js/agenda.js', 'js/app.js', 'js/carte.js', 'js/config.js', 'js/core.js', 'js/criteres.js',
  'js/dessins.js', 'js/etapes.js', 'js/etat.js', 'js/i18n.js', 'js/logo.js', 'js/memoire.js', 'js/minuteurs.js', 'js/monde.js',
  'js/progres.js', 'js/saison.js', 'js/textes.js', 'js/theme.js', 'js/ui.js', 'js/villes.js',
  'js/data/contenu.js', 'js/data/editorial.js', 'js/data/etapes-photos.js', 'js/data/extras.js', 'js/data/extras-suite.js', 'js/data/index.js',
  'js/data/ingredients.js', 'js/data/nutrition.js', 'js/data/recette-vedette.js', 'js/data/recettes-dz-sale.js',
  'js/data/recettes-dz-sucre.js', 'js/data/recettes-dz-suite.js', 'js/data/recettes-monde-sale.js', 'js/data/recettes-monde-sucre.js',
  'js/data/recettes-monde-suite.js', 'js/data/recettes-sale-monde-1.js', 'js/data/recettes-sale-monde-2.js',
  'js/data/recettes-sucre-monde-1.js', 'js/data/recettes-sucre-monde-2.js', 'js/data/savoir.js',
  'js/vues/accueil.js', 'js/vues/apprendre.js', 'js/vues/boite.js', 'js/vues/decouvrir.js', 'js/vues/famille.js', 'js/vues/moi.js',
  'js/vues/orchestre.js', 'js/vues/outils.js', 'js/vues/porte.js', 'js/vues/pro.js', 'js/vues/recette.js',
  'img/v/couscous-sept-legumes.webp', 'img/v/chorba-frik.webp', 'img/v/makrout.webp',
  'img/v/butter-chicken.webp', 'img/v/tiramisu.webp', 'img/v/croissant.webp', 'img/v/fraisier.webp',
];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(COQUILLE.map((u) => new Request(new URL(u, self.registration.scope), { cache: 'no-cache' })))));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((cles) => Promise.all(cles.filter((k) => k.startsWith('benna-') && k !== VERSION && k !== PHOTOS).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const statique = (p) => /\.(png|svg|webp|jpe?g|ico|woff2?|mp4|webm)$/i.test(p);

async function reseauDabord(req) {
  const cache = await caches.open(VERSION);
  try {
    // Toujours vérifier auprès du site : sinon le navigateur ressort sa copie pendant plusieurs minutes.
    const res = await fetch(req, { cache: 'no-cache' });
    if (res.ok) cache.put(req, res.clone());
    return res;
  } catch (err) {
    const hit = await cache.match(req, { ignoreSearch: true });
    if (hit) return hit;
    if (req.mode === 'navigate') return cache.match(new URL('./', self.registration.scope));
    throw err;
  }
}

async function cacheDabord(req) {
  const cache = await caches.open(VERSION);
  const hit = (await cache.match(req)) || (await caches.match(req, { cacheName: PHOTOS }));
  const maj = fetch(req)
    .then((res) => {
      // Une réponse partielle (vidéo lue par morceaux) ne se met pas en cache.
      if (res.ok && res.status === 200) cache.put(req, res.clone());
      return res;
    })
    .catch(() => null);
  return hit || (await maj) || Response.error();
}

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  const portee = new URL(self.registration.scope);
  if (url.origin !== portee.origin || !url.pathname.startsWith(portee.pathname)) return;
  if (req.headers.has('range')) return; // la lecture par morceaux passe directement par le réseau
  e.respondWith(statique(url.pathname) ? cacheDabord(req) : reseauDabord(req));
});

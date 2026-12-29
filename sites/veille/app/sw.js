// Service worker de Veille (portée : /veille/app/).
// 1. L'appli s'ouvre sans réseau : pages, scripts et styles en « réseau d'abord », images et polices en cache.
// 2. Les alertes : un clic sur « Je garde » ou « Résilier » dans une notification rouvre l'appli sur la bonne action.
// 3. En arrière-plan (Android, appli installée) : le réveil périodique lit le calendrier des alertes écrit par l'appli
//    dans le cache « veille-donnees » et montre celles du jour. Aucun serveur n'est nécessaire.
// Changer VERSION à chaque modification de ce fichier : les anciens caches sont supprimés.

const VERSION = 'veille-2026-12-30a';
const DONNEES = 'veille-donnees';
const COQUILLE = ['./', 'app.css', 'polices/polices.css', 'polices/figtree.woff2', 'polices/fraunces.woff2', 'polices/fraunces-italique.woff2', 'js/app.js', 'js/etat.js', 'js/outils.js', 'js/catalogue.js', 'js/analyse.js', 'js/alertes.js', 'js/vues.js', 'js/feuilles.js', 'js/radar.js', 'js/ui.js', 'js/svg.js', 'js/acces.js', 'js/offre.js', 'manifest.webmanifest', 'img/icone.svg', 'img/icone-192.png', 'img/badge-96.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(COQUILLE.map((u) => new URL(u, self.registration.scope)))));
  self.skipWaiting();
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((cles) => Promise.all(cles.filter((k) => k.startsWith('veille-') && k !== VERSION && k !== DONNEES).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

const statique = (p) => /\.(png|svg|webp|jpe?g|ico|woff2?|ttf)$/i.test(p);

async function reseauDabord(req) {
  const cache = await caches.open(VERSION);
  try {
    const res = await fetch(req);
    if (res.ok) cache.put(req, res.clone());
    // Site fermé ou page en erreur : la copie enregistrée continue de servir
    else return (await cache.match(req, { ignoreSearch: true })) || res;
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
  const hit = await cache.match(req);
  const maj = fetch(req)
    .then((res) => {
      if (res.ok || res.type === 'opaque') cache.put(req, res.clone());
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
  if (url.pathname.includes('/__veille/')) return; // données de l'appli, jamais sur le réseau
  e.respondWith(statique(url.pathname) ? cacheDabord(req) : reseauDabord(req));
});

/* ---------- Notifications ---------- */

self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const id = e.notification.data?.id;
  const action = e.action || 'ouvrir';
  e.waitUntil(
    (async () => {
      const fenetres = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const portee = self.registration.scope;
      const ouverte = fenetres.find((c) => c.url.startsWith(portee));
      if (ouverte) {
        await ouverte.focus();
        ouverte.postMessage({ type: 'notif', id, action });
      } else {
        await self.clients.openWindow(`${portee}?abo=${encodeURIComponent(id || '')}&action=${encodeURIComponent(action)}`);
      }
    })(),
  );
});

/* ---------- Alertes en arrière-plan ---------- */

const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

async function alertesDuJour() {
  const cache = await caches.open(DONNEES);
  const base = self.registration.scope;
  const rEch = await cache.match(new URL('__veille/echeances.json', base).href);
  if (!rEch) return;
  const { actif, liste = [] } = await rEch.json();
  if (!actif) return;
  const urlVues = new URL('__veille/vues.json', base).href;
  const rVues = await cache.match(urlVues);
  const vues = rVues ? await rVues.json() : {};
  const maintenant = new Date();
  const jour = iso(maintenant);
  let change = false;
  for (const a of liste) {
    if (a.jour > jour || vues[a.cle]) continue;
    if (a.jour === jour && maintenant.getHours() < (a.heure ?? 9)) continue;
    if (a.jour < jour && a.cle.split('|')[1] < jour) { vues[a.cle] = jour; change = true; continue; } // échéance passée
    await self.registration.showNotification(a.titre, {
      body: a.corps,
      tag: `veille-${a.id}`,
      icon: 'img/icone-192.png',
      badge: 'img/badge-96.png',
      data: { id: a.id },
      actions: [{ action: 'garder', title: 'Je garde' }, { action: 'resilier', title: 'Résilier' }],
    });
    vues[a.cle] = jour;
    change = true;
  }
  if (change) await cache.put(urlVues, new Response(JSON.stringify(vues), { headers: { 'Content-Type': 'application/json' } }));
}

self.addEventListener('periodicsync', (e) => {
  if (e.tag === 'veille-alertes') e.waitUntil(alertesDuJour());
});

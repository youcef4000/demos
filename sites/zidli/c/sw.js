// La carte s'ouvre même sans réseau, et le téléphone prévient quand il se passe quelque chose. Le réseau d'abord, la dernière copie sinon.
const CACHE = 'zidli-carte-1', ICI = new URL('./', self.registration.scope).href;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('zidli-carte-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/')) return;
  const page = e.request.mode === 'navigate'; if (page ? u.origin + u.pathname !== ICI : u.search) return;
  const cle = page ? ICI : e.request; // la page est la même pour toutes les cartes : le lien secret ne va pas dans le cache
  e.respondWith(fetch(e.request).then((r) => { if (r.ok) { const c = r.clone(); caches.open(CACHE).then((x) => x.put(cle, c)); } return r; }).catch(async () => (await caches.match(cle)) || Response.error()));
});
self.addEventListener('push', (e) => { let d = {}; try { d = e.data.json(); } catch { /* message vide */ } if (d.titre) e.waitUntil(self.registration.showNotification(d.titre, { body: d.texte, icon: d.b ? `icone.png?b=${encodeURIComponent(d.b)}` : undefined, tag: `zidli-${d.b || ''}`, renotify: true, lang: d.l, dir: d.l === 'ar' ? 'rtl' : 'ltr', data: { j: d.j } })); });
self.addEventListener('notificationclick', (e) => {
  e.notification.close(); const u = `${ICI}?j=${encodeURIComponent(e.notification.data?.j || '')}`;
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then((l) => { const f = l.find((x) => x.url.startsWith(ICI)); return f ? f.navigate(u).then((x) => x?.focus()).catch(() => self.clients.openWindow(u)) : self.clients.openWindow(u); }));
});

const cacheName = "lotika-comptoir-v1";
const base = new URL("./", self.location.href);
const shell = [
  "./",
  "./admin/",
  "./espace/",
  "./analyse-seo.html",
  "./runtime.json",
  "./catalog.json",
  "./shop.js",
  "./ui.js",
  "./storefront.js",
  "./demo-store.js",
  "./espace.js",
  "./commercial.js",
  "./seo.js",
  "./sheet.js",
  "./install.js",
  "./style.css",
  "./comptoir.css",
  "./atelier.css",
  "./app.webmanifest",
  "./assets/vendor/gsap.min.js",
  "./assets/depot.webp",
  "./assets/atelier.webp",
  "./assets/dm-sans-latin-wght-normal.woff2",
  "./assets/logo.svg",
  "./assets/app-192.png",
  "./assets/app-512.png",
];
self.addEventListener("install", (e) =>
  e.waitUntil(
    (async () => {
      const catalog = await fetch(new URL("catalog.json", base)).then((r) =>
          r.json(),
        ),
        cache = await caches.open(cacheName);
      const urls = [
        ...shell,
        ...catalog.flatMap((p) => [
          "./assets/lot-" + p.image + ".webp",
          "./produits/" + p.sku.toLowerCase() + "/",
        ]),
        ...["barquettes", "gobelets", "films", "sacs"].flatMap((s, i) => [
          "./univers/" + s + "/",
          "./assets/famille-" + i + ".webp",
        ]),
      ];
      await cache.addAll(urls.map((p) => new URL(p, base).href));
      await self.skipWaiting();
    })(),
  ),
);
self.addEventListener("activate", (e) =>
  e.waitUntil(
    (async () => {
      for (const name of await caches.keys())
        if (name.startsWith("lotika-comptoir-") && name !== cacheName)
          await caches.delete(name);
      await self.clients.claim();
    })(),
  ),
);
self.addEventListener("fetch", (e) => {
  const url = new URL(e.request.url);
  if (
    e.request.method !== "GET" ||
    url.origin !== base.origin ||
    !url.pathname.startsWith(base.pathname) ||
    url.pathname.startsWith(base.pathname + "api/")
  )
    return;
  e.respondWith(
    (async () => {
      try {
        return await fetch(e.request);
      } catch {
        const cache = await caches.open(cacheName);
        return (
          (await cache.match(url.origin + url.pathname)) || Response.error()
        );
      }
    })(),
  );
});

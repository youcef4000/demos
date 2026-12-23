/* Batima hors connexion : le réseau d'abord pour les pages, la réserve d'abord pour images, polices et voix. */
const V='batima-4',N=['photo','son','analyse','boutique','agents','apps','psy','parole','couture','barbier','patisserie','solaire'];
const LISTE=['./','app.css','app.js','../css/batima.css','../css/polices.css','../js/immeuble.js','../js/lecons.js','../js/oeuf.js','../js/verre.js','../js/exos.js','../js/compte.js','../js/config.js','../fonts/funnel-display-latin.woff2','../fonts/funnel-sans-latin.woff2','../img/hall.webp','../img/terrasse.webp','../img/icone.svg','../voix/oeuf.mp3',...N.flatMap(k=>[`../img/${k}.webp`,`../js/lecons/${k}.js`])];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>Promise.allSettled(LISTE.map(u=>c.add(u)))).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(k=>k.startsWith('batima-')&&k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const r=e.request,u=new URL(r.url);if(r.method!=='GET'||u.origin!==location.origin||u.pathname.startsWith('/api/'))return;
  const range=r.headers.get('range');
  if(range){e.respondWith(fetch(r).catch(async()=>{const c=await caches.match(u.href,{ignoreSearch:true});if(!c)return Response.error();const b=await c.arrayBuffer(),[,a,z]=/bytes=(\d+)-(\d*)/.exec(range)||[0,0,''],f=z?+z:b.byteLength-1;return new Response(b.slice(+a,f+1),{status:206,headers:{'Content-Type':'audio/mpeg','Content-Range':`bytes ${a}-${f}/${b.byteLength}`,'Accept-Ranges':'bytes'}})}));return}
  const met=p=>{if(p.ok&&p.status===200){const c=p.clone();caches.open(V).then(x=>x.put(r,c))}return p};
  if(/\.(webp|png|svg|woff2|mp3)$/.test(u.pathname))e.respondWith(caches.match(r).then(c=>c||fetch(r).then(met)));
  else e.respondWith(fetch(r).then(met).catch(()=>caches.match(r).then(c=>c||caches.match(r,{ignoreSearch:true})).then(c=>c||(r.mode==='navigate'?caches.match('./'):Response.error()))))});

// Image de partage et icônes PNG, photographiées dans un navigateur à partir du vrai sceau.
// Le site doit tourner sur http://localhost:8000 (python3 -m http.server 8000 -d sites), puis : node projets/devolu/outils/icones.mjs [adresse]
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.argv[2] || 'http://localhost:8000/devolu/', img = fileURLToPath(new URL('../../../sites/devolu/img/', import.meta.url));
const nav = await chromium.launch();
const page = await nav.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(`${base}mentions/index.html`);
const pose = (html, fond = '') => page.evaluate(async ([h, f]) => {
  const { sceau, mot } = await import('../js/sceau.js');
  document.body.style.cssText = `margin:0;overflow:hidden;${f}`;
  document.body.innerHTML = h.replaceAll('{sceau}', sceau({ grave: true })).replace('{simple}', sceau({ grave: false })).replace('{mot}', mot({}));
  await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode()));
}, [html, fond]);
const V = '--sceau-fond:#2a1720;--sceau-creux:#170c10;--laiton:#cdb07a;--texte:#f1ebe5;';
await pose(`<div style="${V}position:fixed;inset:0;background:linear-gradient(90deg,rgb(18 8 11/.2),rgb(18 8 11/.5)),#1d0e14 url(../img/placage.webp) center/cover;display:grid;grid-template-columns:690px 1fr">
<div style="display:grid;place-content:center;justify-items:center;gap:24px"><div style="width:270px">{sceau}</div><div style="width:400px">{mot}</div><p style="font-size:29px;color:#f1ebe5">Le luxe change de mains, à huis clos.</p></div>
<div style="position:relative;box-shadow:-1px 0 #cdb07a,-26px 0 50px rgb(0 0 0/.5)"><img src="../img/pieces/sac.webp" style="width:100%;height:630px;object-fit:cover;object-position:50% 70%"></div></div>`);
await page.screenshot({ path: `${img}og.jpg`, type: 'jpeg', quality: 86 });
for (const [n, t, part] of [['icone-180', 180, 78], ['icone-192', 192, 78], ['icone-512', 512, 78], ['icone-masque', 512, 60]]) {
  await page.setViewportSize({ width: t, height: t });
  await pose(`<div style="${V}position:fixed;inset:0;background:radial-gradient(circle at 50% 38%,#3a1c2a,#170c10);display:grid;place-items:center"><div style="width:${part}%">${t < 300 ? '{simple}' : '{sceau}'}</div></div>`);
  await page.screenshot({ path: `${img}${n}.png` });
}
await nav.close();

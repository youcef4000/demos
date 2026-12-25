// Image de partage et icônes, photographiées dans un navigateur à partir du vrai logo.
// Le site doit tourner (python3 -m http.server 8000 -d sites), puis : node projets/devolu/outils/icones.mjs [adresse]
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readFile, writeFile } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.argv[2] || 'http://localhost:8000/devolu/', img = fileURLToPath(new URL('../../../sites/devolu/img/', import.meta.url));
const source = await readFile(new URL('../../../sites/devolu/js/logo.js', import.meta.url), 'utf8');
const D = source.match(/D = '(.*?)';/s)[1], BORDEAUX = '#3f0a1a', OR = '#ecd6a9';
// Le D en or clair sur bordeaux, avec son accent
await writeFile(`${img}icone.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><rect width="1000" height="1000" fill="${BORDEAUX}"/><g transform="translate(155 845)" color="${OR}">${D.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g></svg>\n`);
const nav = await chromium.launch(), page = await nav.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(`${base}mentions/index.html`);
const pose = (html) => page.evaluate(async (h) => { const { MOT } = await import('../js/logo.js'); document.body.style.cssText = 'margin:0;overflow:hidden;background:#fff'; document.body.innerHTML = h.replace('{mot}', MOT); await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); }, html);
await pose(`<style>.og{position:fixed;inset:0;display:grid;grid-template-columns:1.22fr 1fr;color:${BORDEAUX}}.og svg{height:128px;width:auto;display:block;stroke:currentColor;stroke-width:4}.og .accent{color:#a98146;stroke:#a98146}</style>
<div class="og"><div style="background:url(../img/satin-champagne.webp) 20% 40%/1500px;display:grid;align-content:center;padding-left:74px;gap:34px">{mot}<p style="font:400 41px/1.2 Bodoni;margin:0;max-width:12em">Pièces de luxe d’occasion, entre membres</p></div>
<div style="background:url(../img/satin-bordeaux.webp) 70% 30%/1300px;border-left:3px solid #c9a35c;display:grid;place-items:center;overflow:hidden"><img src="../img/p/montre-gousset.webp" style="height:630px;scale:1.22"></div></div>`);
await page.screenshot({ path: `${img}og.jpg`, type: 'jpeg', quality: 88 });
for (const [n, t, part] of [['icone-180', 180, 100], ['icone-192', 192, 100], ['icone-512', 512, 100], ['icone-masque', 512, 84]]) {
  await page.setViewportSize({ width: t, height: t });
  await pose(`<div style="position:fixed;inset:0;background:${BORDEAUX};display:grid;place-items:center"><img src="../img/icone.svg" style="width:${part}%"></div>`);
  await page.screenshot({ path: `${img}${n}.png` });
}
await nav.close();

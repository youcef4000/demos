// Image de partage et icônes, photographiées dans un navigateur à partir du vrai logo.
// Le site doit tourner (python3 -m http.server 8000 -d sites), puis : node projets/devolu/outils/icones.mjs [adresse]
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readFile, writeFile } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.argv[2] || 'http://localhost:8000/devolu/', img = fileURLToPath(new URL('../../../sites/devolu/img/', import.meta.url));
const source = await readFile(new URL('../../../sites/devolu/js/logo.js', import.meta.url), 'utf8');
const D = source.match(/D = '(.*?)';/s)[1], CHARBON = '#171719', CREME = '#f2eadd', ORANGE = '#ff552e';
// Le D crème sur charbon, une lame dans la couleur rare
await writeFile(`${img}icone.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><rect width="1000" height="1000" fill="${CHARBON}"/><g transform="translate(199 850)" color="${CREME}">${D.replace(/^<svg[^>]*>|<\/svg>$/g, '').replace(/class="accent" fill="currentColor"/g, `fill="${ORANGE}"`)}</g></svg>\n`);
const nav = await chromium.launch(), page = await nav.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(`${base}mentions/index.html`);
const pose = (html) => page.evaluate(async (h) => { const { MOT } = await import('../js/logo.js'); document.body.style.cssText = 'margin:0;overflow:hidden;background:#fff'; document.body.innerHTML = h.replace('{mot}', MOT); await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); }, html);
await pose(`<style>.og{position:fixed;inset:0;overflow:hidden;color:${CREME};background:repeating-linear-gradient(90deg,rgb(255 255 255/.07) 0 1px,transparent 1px 26px,rgb(0 0 0/.22) 34px),radial-gradient(420px 520px at 840px 320px,${ORANGE},rgb(255 85 46/.5) 46%,transparent),${CHARBON}}.og svg{height:74px;width:auto;display:block}.og .accent{color:${ORANGE}}</style>
<div class="og"><b style="position:absolute;left:470px;top:-26px;font:600 380px/1 Hanken;letter-spacing:-.055em">Sac</b><img src="../img/p/sac-cognac.webp" style="position:absolute;height:610px;left:590px;top:48px">
<div style="position:absolute;left:64px;top:60px">{mot}</div><p style="position:absolute;left:64px;bottom:56px;margin:0;font:500 46px/1.12 Hanken;letter-spacing:-.035em;width:430px">Pièces de luxe d’occasion, entre membres</p></div>`);
await page.screenshot({ path: `${img}og.jpg`, type: 'jpeg', quality: 88 });
for (const [n, t, part] of [['icone-180', 180, 100], ['icone-192', 192, 100], ['icone-512', 512, 100], ['icone-masque', 512, 84]]) {
  await page.setViewportSize({ width: t, height: t });
  await pose(`<div style="position:fixed;inset:0;background:${CHARBON};display:grid;place-items:center"><img src="../img/icone.svg" style="width:${part}%"></div>`);
  await page.screenshot({ path: `${img}${n}.png` });
}
await nav.close();

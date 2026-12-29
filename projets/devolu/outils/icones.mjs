// Image de partage et icônes, photographiées dans un navigateur à partir du vrai logo.
// Le site doit tourner (python3 -m http.server 8000 -d sites), puis : node projets/devolu/outils/icones.mjs [adresse]
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readFile, writeFile } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.argv[2] || 'http://localhost:8000/devolu/', img = fileURLToPath(new URL('../../../sites/devolu/img/', import.meta.url));
const source = await readFile(new URL('../../../sites/devolu/js/logo.js', import.meta.url), 'utf8');
const [HAUT, VAGUE] = [...source.match(/D = '(.*?)';/s)[1].matchAll(/ d="([^"]+)"/g)].map((m) => m[1]);
// Le D bleu roi gravé dans le dégradé du site (#8A6A3A vers #EBCB7A), avec la lumière en biais et une poussière d'or. Coins ronds pour l'onglet du navigateur, plein cadre pour les téléphones, qui arrondissent eux-mêmes.
const ECLATS = [[128, 214, 9], [866, 150, 12], [905, 512, 7], [96, 640, 6], [806, 880, 10], [642, 84, 6], [772, 232, 5], [186, 118, 5], [70, 402, 7], [928, 330, 5], [884, 716, 8], [612, 930, 6], [300, 902, 8], [148, 842, 5], [420, 60, 7], [712, 806, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
const icone = (rond, part) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><defs><linearGradient id="f" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#8a6a3a"/><stop offset=".46" stop-color="#c4934c"/><stop offset="1" stop-color="#ebcb7a"/></linearGradient><linearGradient id="l" x1="0" y1=".1" x2="1" y2=".9"><stop offset=".18" stop-color="#ffe9ab" stop-opacity="0"/><stop offset=".4" stop-color="#ffe9ab" stop-opacity=".62"/><stop offset=".56" stop-color="#ffe9ab" stop-opacity="0"/></linearGradient><linearGradient id="b" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#16308f"/><stop offset=".55" stop-color="#0a1b5e"/><stop offset="1" stop-color="#060f3c"/></linearGradient></defs><rect width="1000" height="1000" rx="${rond}" fill="url(#f)"/><rect width="1000" height="1000" rx="${rond}" fill="url(#l)"/><g fill="#fff3c9">${ECLATS}</g><g fill="url(#b)" transform="translate(${500 - 301 * part} ${500 + 350 * part}) scale(${part})"><path d="${HAUT}"/><path d="${VAGUE}"/></g></svg>\n`;
await writeFile(`${img}icone.svg`, icone(224, 1.02));
const nav = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), page = await nav.newPage({ viewport: { width: 1200, height: 630 } });
await page.addInitScript('window.fondForce = true');
const pose = (html) => page.evaluate(async (h) => { const { MOT } = await import('../js/logo.js'); document.body.style.cssText = 'margin:0;overflow:hidden;background:#8a6a3a'; document.body.innerHTML = h.replace('{mot}', MOT); await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); }, html);
// L'image de partage reprend la vitrine : la vraie page, le mur d'or et trois plaques, à côté du nom
await page.goto(`${base}index.html`);
await page.waitForSelector('.fond-vif', { state: 'attached' });
await page.addStyleTag({ content: `.demo,header,main>:not(.hero),footer,.h-tete{display:none!important}*{animation:none!important}.hero{position:fixed!important;inset:0;margin:0!important;padding:52px 52px 52px 500px!important;min-height:0!important;grid-template-rows:1fr!important}.h-plaques{height:auto!important;padding:0!important}.plaque:nth-child(n+4){display:none}.plaque.ici{flex-grow:1.9!important}.plaque img{scale:.62!important}.plaque.ici img{scale:.92!important}` });
await page.evaluate(async () => { const { MOT } = await import('./js/logo.js'); const d = document.createElement('div'); d.innerHTML = `<div style="position:fixed;left:60px;top:52px;bottom:52px;display:flex;flex-direction:column;justify-content:space-between;z-index:99"><div class="marque">${MOT}</div><p style="margin:0;font:500 50px/1 Hanken;letter-spacing:-.045em;width:400px">Le luxe d’occasion, entre membres</p></div>`; document.body.append(d); d.querySelector('svg').style.height = '92px'; });
await page.waitForTimeout(1800);
await page.screenshot({ path: `${img}og.jpg`, type: 'jpeg', quality: 88 });
await page.goto(`${base}mentions/index.html`);
for (const [n, t, part] of [['icone-180', 180, .92], ['icone-192', 192, .92], ['icone-512', 512, .92], ['icone-masque', 512, .74]]) {
  await page.setViewportSize({ width: t, height: t });
  await pose(`<div style="position:fixed;inset:0">${icone(0, part)}</div>`);
  await page.screenshot({ path: `${img}${n}.png` });
}
await nav.close();

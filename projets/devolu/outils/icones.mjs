// Image de partage et icônes, photographiées dans un navigateur à partir du vrai logo.
// Le site doit tourner (python3 -m http.server 8000 -d sites), puis : node projets/devolu/outils/icones.mjs [adresse]
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readFile, writeFile } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.argv[2] || 'http://localhost:8000/devolu/', img = fileURLToPath(new URL('../../../sites/devolu/img/', import.meta.url));
const source = await readFile(new URL('../../../sites/devolu/js/logo.js', import.meta.url), 'utf8');
const [HAUT, VAGUE] = [...source.match(/D = '(.*?)';/s)[1].matchAll(/ d="([^"]+)"/g)].map((m) => m[1]);
// Le D en or sur noir, avec la lumière en biais et une poussière d'or. Coins ronds pour l'onglet du navigateur, plein cadre pour les téléphones, qui arrondissent eux-mêmes.
const ECLATS = [[128, 214, 9], [866, 150, 12], [905, 512, 7], [96, 640, 6], [806, 880, 10], [642, 84, 6], [772, 232, 5], [186, 118, 5], [70, 402, 7], [928, 330, 5], [884, 716, 8], [612, 930, 6], [300, 902, 8], [148, 842, 5], [420, 60, 7], [712, 806, 5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
const icone = (rond, part) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><defs><radialGradient id="f" cx=".5" cy=".46" r=".62"><stop stop-color="#4a3111"/><stop offset=".55" stop-color="#19110a"/><stop offset="1" stop-color="#07060a"/></radialGradient><linearGradient id="b" x1="0" y1="0" x2="1" y2=".62"><stop stop-color="#c9a227"/><stop offset=".30" stop-color="#e9cb6c"/><stop offset=".50" stop-color="#fff3cf"/><stop offset=".70" stop-color="#d4af37"/><stop offset="1" stop-color="#a8801d"/></linearGradient></defs><rect width="1000" height="1000" rx="${rond}" fill="url(#f)"/><g fill="#f2dfa0">${ECLATS}</g><g transform="translate(${500 - 301 * part} ${500 + 350 * part}) scale(${part})" fill="url(#b)"><path d="${HAUT}"/><path d="${VAGUE}"/></g></svg>\n`;
await writeFile(`${img}icone.svg`, icone(224, 1.02));
const nav = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), page = await nav.newPage({ viewport: { width: 1200, height: 630 } });
await page.addInitScript('window.fondForce = true');
const pose = (html) => page.evaluate(async (h) => { const { MOT } = await import('../js/logo.js'); document.body.style.cssText = 'margin:0;overflow:hidden;background:#07060a'; document.body.innerHTML = h.replace('{mot}', MOT); await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); }, html);
// L'image de partage reprend l'ouverture du site : la vraie page, la pièce dans sa lumière, à côté du nom
await page.goto(`${base}index.html`);
await page.waitForSelector('.fond-vif', { state: 'attached' }); await page.waitForSelector('#h-piece img');
await page.addStyleTag({ content: `.demo,header,main>:not(.hero),footer,.h-texte,.h-choix,.h-fiche{display:none!important}.hero{position:fixed!important;inset:0;display:block!important;padding:0!important;max-width:none!important;min-height:0!important}.h-scene{position:absolute!important;left:560px;right:0;top:0;height:630px!important}.h-piece,.h-anneau{left:50%!important;top:50%!important}.h-anneau{height:92%!important}.h-piece{height:92%!important}` });
await page.evaluate(async () => { const { MOT } = await import('./js/logo.js'); const d = document.createElement('div'); d.innerHTML = `<div style="position:fixed;left:64px;top:64px;bottom:60px;display:flex;flex-direction:column;justify-content:space-between;z-index:99"><div class="marque">${MOT}</div><p style="margin:0;font:500 62px/1.02 Hanken;letter-spacing:-.045em">Le luxe d’occasion,<br><span class="grave">entre membres</span></p></div>`; document.body.append(d); d.querySelector('svg').style.height = '92px'; dispatchEvent(new Event('scroll')); });
await page.waitForTimeout(1800);
await page.screenshot({ path: `${img}og.jpg`, type: 'jpeg', quality: 88 });
await page.goto(`${base}mentions/index.html`);
for (const [n, t, part] of [['icone-180', 180, .92], ['icone-192', 192, .92], ['icone-512', 512, .92], ['icone-masque', 512, .74]]) {
  await page.setViewportSize({ width: t, height: t });
  await pose(`<div style="position:fixed;inset:0">${icone(0, part)}</div>`);
  await page.screenshot({ path: `${img}${n}.png` });
}
await nav.close();

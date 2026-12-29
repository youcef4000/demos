// Image de partage et icônes, photographiées dans un navigateur à partir du vrai logo.
// Le site doit tourner (python3 -m http.server 8000 -d sites), puis : node projets/devolu/outils/icones.mjs [adresse]
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readFile, writeFile } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.argv[2] || 'http://localhost:8000/devolu/', img = fileURLToPath(new URL('../../../sites/devolu/img/', import.meta.url));
const source = await readFile(new URL('../../../sites/devolu/js/logo.js', import.meta.url), 'utf8');
const [HAUT, VAGUE] = [...source.match(/D = '(.*?)';/s)[1].matchAll(/ d="([^"]+)"/g)].map((m) => m[1]);
// Le D en or satiné sur bleu roi : champagne en haut, sa vague qui passe du bronze à l'or. Coins ronds pour l'onglet du navigateur, plein cadre pour les téléphones, qui arrondissent eux-mêmes.
const icone = (rond, part) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><defs><radialGradient id="f" cx=".34" cy=".2" r="1"><stop stop-color="#1c3aa6"/><stop offset=".5" stop-color="#0a1b5e"/><stop offset="1" stop-color="#050d36"/></radialGradient><linearGradient id="h" x1=".1" y1="0" x2=".5" y2="1"><stop stop-color="#fdf1cf"/><stop offset=".42" stop-color="#f9e7b7"/><stop offset="1" stop-color="#dcb969"/></linearGradient><linearGradient id="v" x1="1" y1="0" x2=".1" y2=".9"><stop stop-color="#8a6a3a"/><stop offset=".5" stop-color="#d4b06a"/><stop offset="1" stop-color="#ebcb7a"/></linearGradient></defs><rect width="1000" height="1000" rx="${rond}" fill="url(#f)"/><g transform="translate(${500 - 301 * part} ${500 + 350 * part}) scale(${part})"><path fill="url(#h)" d="${HAUT}"/><path fill="url(#v)" d="${VAGUE}"/></g></svg>\n`;
await writeFile(`${img}icone.svg`, icone(224, 1.02));
const nav = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), page = await nav.newPage({ viewport: { width: 1200, height: 630 } });
await page.addInitScript('window.fondForce = true');
const pose = (html) => page.evaluate(async (h) => { const { MOT } = await import('../js/logo.js'); document.body.style.cssText = 'margin:0;overflow:hidden;background:#fff'; document.body.innerHTML = h.replace('{mot}', MOT); await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); }, html);
// L'image de partage reprend la vitrine : la vraie page, sans ses boutons, avec le fond en métal liquide
await page.goto(`${base}index.html`);
await page.waitForSelector('.fond-vif', { state: 'attached' });
await page.addStyleTag({ content: `.demo,nav,.h-index,.h-fiche,.h-texte,header{visibility:hidden!important}*{animation:none!important}` });
await page.evaluate(async () => { const { MOT } = await import('./js/logo.js'); const d = document.createElement('div'); d.innerHTML = `<div class="nuit" style="position:fixed;left:64px;bottom:78px;z-index:99"><div class="marque">${MOT}</div><p style="margin:22px 0 0;font:500 31px/1.18 Hanken;letter-spacing:-.03em;width:212px">Pièces de luxe d’occasion, entre membres</p></div>`; document.body.append(d); d.querySelector('svg').style.height = '78px'; });
await page.waitForTimeout(1800);
await page.screenshot({ path: `${img}og.jpg`, type: 'jpeg', quality: 88 });
await page.goto(`${base}mentions/index.html`);
for (const [n, t, part] of [['icone-180', 180, .92], ['icone-192', 192, .92], ['icone-512', 512, .92], ['icone-masque', 512, .74]]) {
  await page.setViewportSize({ width: t, height: t });
  await pose(`<div style="position:fixed;inset:0">${icone(0, part)}</div>`);
  await page.screenshot({ path: `${img}${n}.png` });
}
await nav.close();

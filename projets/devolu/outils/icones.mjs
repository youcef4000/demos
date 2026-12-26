// Image de partage et icônes, photographiées dans un navigateur à partir du vrai logo.
// Le site doit tourner (python3 -m http.server 8000 -d sites), puis : node projets/devolu/outils/icones.mjs [adresse]
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readFile, writeFile } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.argv[2] || 'http://localhost:8000/devolu/', img = fileURLToPath(new URL('../../../sites/devolu/img/', import.meta.url));
const source = await readFile(new URL('../../../sites/devolu/js/logo.js', import.meta.url), 'utf8');
const D = source.match(/D = '(.*?)';/s)[1], ROI = '#0a1b5e', CLAIR = '#f9e8bd', METAL = '#cfa253';
// Le D clair sur bleu roi, sa vague en métal
await writeFile(`${img}icone.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><rect width="1000" height="1000" fill="${ROI}"/><g transform="translate(199 850)" color="${CLAIR}">${D.replace(/^<svg[^>]*>|<\/svg>$/g, '').replace(/class="accent" fill="currentColor"/g, `fill="${METAL}"`)}</g></svg>\n`);
const nav = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), page = await nav.newPage({ viewport: { width: 1200, height: 630 } });
await page.addInitScript('window.fondForce = true');
const pose = (html) => page.evaluate(async (h) => { const { MOT } = await import('../js/logo.js'); document.body.style.cssText = 'margin:0;overflow:hidden;background:#fff'; document.body.innerHTML = h.replace('{mot}', MOT); await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); }, html);
// L'image de partage reprend la vitrine : la vraie page, sans ses boutons, avec le fond en métal liquide
await page.goto(`${base}index.html?couleurs=profond`);
await page.waitForSelector('.fond-vif', { state: 'attached' });
await page.addStyleTag({ content: `.demo,nav,.essais,.h-index,.h-fiche,.h-texte,header{visibility:hidden!important}*{animation:none!important}` });
await page.evaluate(async () => { const { MOT } = await import('./js/logo.js'); const d = document.createElement('div'); d.innerHTML = `<div class="nuit" style="position:fixed;left:64px;bottom:78px;z-index:99"><div class="marque">${MOT}</div><p style="margin:22px 0 0;font:500 31px/1.18 Hanken;letter-spacing:-.03em;width:212px">Pièces de luxe d’occasion, entre membres</p></div>`; document.body.append(d); d.querySelector('svg').style.height = '78px'; });
await page.waitForTimeout(1800);
await page.screenshot({ path: `${img}og.jpg`, type: 'jpeg', quality: 88 });
await page.goto(`${base}mentions/index.html`);
for (const [n, t, part] of [['icone-180', 180, 100], ['icone-192', 192, 100], ['icone-512', 512, 100], ['icone-masque', 512, 84]]) {
  await page.setViewportSize({ width: t, height: t });
  await pose(`<div style="position:fixed;inset:0;background:${ROI};display:grid;place-items:center"><img src="../img/icone.svg" style="width:${part}%"></div>`);
  await page.screenshot({ path: `${img}${n}.png` });
}
await nav.close();

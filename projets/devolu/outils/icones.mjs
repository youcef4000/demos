// Image de partage et icônes, photographiées dans un navigateur à partir du vrai logo.
// Le site doit tourner (python3 -m http.server 8000 -d sites), puis : node projets/devolu/outils/icones.mjs [adresse]
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { readFile, writeFile } from 'node:fs/promises';
const { chromium } = createRequire(import.meta.url)('playwright');
const base = process.argv[2] || 'http://localhost:8000/devolu/', img = fileURLToPath(new URL('../../../sites/devolu/img/', import.meta.url));
const source = await readFile(new URL('../../../sites/devolu/js/logo.js', import.meta.url), 'utf8');
const D = source.match(/D = '(.*?)';/s)[1], VERT = '#1f4a38', ROSE = '#f3cdcf';
// Le D en rose sur vert, avec son accent
await writeFile(`${img}icone.svg`, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><rect width="1000" height="1000" fill="${VERT}"/><g transform="translate(155 845)" color="${ROSE}">${D.replace(/^<svg[^>]*>|<\/svg>$/g, '')}</g></svg>\n`);
const nav = await chromium.launch(), page = await nav.newPage({ viewport: { width: 1200, height: 630 } });
await page.goto(`${base}mentions/index.html`);
const pose = (html) => page.evaluate(async (h) => { const { MOT } = await import('../js/logo.js'); document.body.style.cssText = 'margin:0;overflow:hidden;background:#fff'; document.body.innerHTML = h.replace('{mot}', MOT); await document.fonts.ready; await Promise.all([...document.images].map((i) => i.decode())); }, html);
const tuile = (p, c, z = 1) => `<div style="background:${c};overflow:hidden;display:grid;place-items:center"><img src="../img/p/${p}.webp" style="width:100%;height:100%;object-fit:contain;scale:${z}"></div>`;
await pose(`<style>svg{height:96px;width:auto;display:block;margin:auto;color:${VERT}}</style><div style="position:fixed;inset:0;display:grid;grid-template-rows:400px 1fr"><div style="display:grid;grid-template-columns:1.25fr 1fr 1fr 1fr">${tuile('sac-regente', '#f3cdcf', 1.12)}${tuile('montre-gousset', '#f0e0b0', 1.2)}${tuile('bague-emeraude', '#c9d6bd', 1.16)}${tuile('lampe-libellules', '#dcd4e6', 1.05)}</div>
<div style="display:grid;place-content:center;gap:18px;text-align:center">{mot}<p style="font-size:29px;margin:0">Acheter et vendre des pièces de luxe, entre membres</p></div></div>`);
await page.screenshot({ path: `${img}og.jpg`, type: 'jpeg', quality: 88 });
for (const [n, t, part] of [['icone-180', 180, 100], ['icone-192', 192, 100], ['icone-512', 512, 100], ['icone-masque', 512, 84]]) {
  await page.setViewportSize({ width: t, height: t });
  await pose(`<div style="position:fixed;inset:0;background:${VERT};display:grid;place-items:center"><img src="../img/icone.svg" style="width:${part}%"></div>`);
  await page.screenshot({ path: `${img}${n}.png` });
}
await nav.close();

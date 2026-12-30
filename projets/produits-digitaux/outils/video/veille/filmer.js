// Vidéo 1 de Veille : les scènes à filmer dans la vraie application.
// Usage : python3 -m http.server 8123 -d sites   puis   node filmer.js <dossier de travail>   (après voix.py : il lit reperes.json)
const { chromium } = require('playwright');
const fs = require('fs');
const D = process.argv[2] + '/';
const T = require('./temps.js').TEMPS(JSON.parse(fs.readFileSync(D + 'reperes.json', 'utf8')));
const { filmer } = require('../filmeur.js');

(async () => {
  const b = await chromium.launch();
  // Sept cartes : six « oui » et un « je ne sais plus » (le forfait mobile). Mêmes images que dans compo.html.
  const cartes = {};
  ['oui', 'oui', 'oui', 'oui', 'sais', 'oui', 'oui'].forEach((r, k) => { cartes[T.C[k]] = `document.querySelector('[data-act="carte-${r}"]').click()`; });
  const jour = { [T.R]: `document.querySelector('.decision [data-act="resilier"]').click()` };
  for (let i = 0; i <= 16; i++) jour[T.P - 12 + i] = `(() => { const e = (1 - Math.cos(Math.PI * ${i / 16})) / 2; window.__y ??= document.querySelector('#t-decider').getBoundingClientRect().top + scrollY - 84; scrollTo({ top: window.__y * e, behavior: 'instant' }); })()`;
  await Promise.all([
    filmer(b, D, 'cartes', async (p) => { await p.click('[data-act="accueil-radar"]'); await p.clock.runFor(1200); await p.waitForTimeout(300); }, cartes, T.T1),
    filmer(b, D, 'jour', async (p) => { await p.click('[data-act="accueil-exemple"]'); await p.clock.runFor(9000); await p.waitForTimeout(500); await p.evaluate(() => document.querySelectorAll('.toast,.bandeau-exemple,.banniere').forEach((x) => x.remove())); }, jour, T.T3 - T.T2),
  ]);
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });

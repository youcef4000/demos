// Filme la vraie application Veille, image par image : l'horloge et les animations avancent de 1/30 s à chaque photo.
// Usage : python3 -m http.server 8123 -d sites   puis   node filmer.js <dossier de travail>   (après voix.py : il lit reperes.json)
const { chromium } = require('playwright');
const fs = require('fs');
const D = process.argv[2] + '/';
const T = require('./temps.js').TEMPS(JSON.parse(fs.readFileSync(D + 'reperes.json', 'utf8')));
const PAS = 1000 / 30;

async function filmer(b, nom, preparer, actions, n) {
  fs.mkdirSync(D + nom, { recursive: true });
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'fr-FR', serviceWorkers: 'block' });
  const p = await c.newPage();
  await p.clock.install({ time: new Date().setHours(9, 30, 0, 0) }); // toujours le matin : l'application salue selon l'heure
  await p.goto('http://localhost:8123/veille/app/');
  await p.clock.runFor(1500); await p.waitForTimeout(400);
  await preparer(p);
  await p.evaluate(() => {
    const vus = new Map(); let t = 0;
    window.__pas = (dt) => {
      t += dt;
      for (const a of document.getAnimations()) {
        if (!vus.has(a)) { vus.set(a, t - (a.currentTime || 0) - dt); a.pause(); }
        const x = t - vus.get(a), fin = a.effect.getComputedTiming().endTime;
        if (x >= fin) { try { a.finish(); } catch { a.currentTime = x; } } else a.currentTime = x;
      }
    };
  });
  for (let i = 0; i < n; i++) {
    if (actions[i]) await p.evaluate(actions[i]);
    await p.clock.runFor(Math.round((i + 1) * PAS) - Math.round(i * PAS));
    await p.evaluate((dt) => window.__pas(dt), PAS);
    await p.screenshot({ path: `${D}${nom}/${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 90 });
  }
  console.log(nom, n, 'images');
  await c.close();
}

(async () => {
  const b = await chromium.launch();
  // Sept cartes : six « oui » et un « je ne sais plus » (le forfait mobile). Mêmes images que dans compo.html.
  const cartes = {};
  ['oui', 'oui', 'oui', 'oui', 'sais', 'oui', 'oui'].forEach((r, k) => { cartes[T.C[k]] = `document.querySelector('[data-act="carte-${r}"]').click()`; });
  const jour = { [T.R]: `document.querySelector('.decision [data-act="resilier"]').click()` };
  for (let i = 0; i <= 16; i++) jour[T.P - 12 + i] = `(() => { const e = (1 - Math.cos(Math.PI * ${i / 16})) / 2; window.__y ??= document.querySelector('#t-decider').getBoundingClientRect().top + scrollY - 84; scrollTo({ top: window.__y * e, behavior: 'instant' }); })()`;
  await Promise.all([
    filmer(b, 'cartes', async (p) => { await p.click('[data-act="accueil-radar"]'); await p.clock.runFor(1200); await p.waitForTimeout(300); }, cartes, T.T1),
    filmer(b, 'jour', async (p) => { await p.click('[data-act="accueil-exemple"]'); await p.clock.runFor(9000); await p.waitForTimeout(500); await p.evaluate(() => document.querySelectorAll('.toast,.bandeau-exemple,.banniere').forEach((x) => x.remove())); }, jour, T.T3 - T.T2),
  ]);
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });

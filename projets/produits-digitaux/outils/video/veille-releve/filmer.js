// Vidéo 2 de Veille : l'application lit un relevé d'exemple et trouve ce qui revient.
// Usage : python3 -m http.server 8123 -d sites   puis   node filmer.js <dossier de travail>   (après voix.py : il lit reperes.json)
const { chromium } = require('playwright');
const fs = require('fs');
const { filmer } = require('../filmeur.js');
const D = process.argv[2] + '/';
const T = require('./temps.js').TEMPS(JSON.parse(fs.readFileSync(D + 'reperes.json', 'utf8')));

(async () => {
  const b = await chromium.launch();
  const envoyer = `(() => { const d = new DataTransfer(); d.items.add(new File([window.__releve], 'releve-exemple.csv', { type: 'text/csv' })); const i = document.querySelector('#r-fichier'); i.files = d.files; i.dispatchEvent(new Event('change', { bubbles: true })); })()`;
  await filmer(b, D, 'releve', async (p) => {
    await p.click('[data-act="accueil-radar"]'); await p.clock.runFor(1200);
    await p.click('[data-act="vers-sources"]'); await p.clock.runFor(1200); await p.waitForTimeout(300);
    await p.evaluate(async () => { window.__releve = (await import('./js/catalogue.js')).releveExemple(); });
  }, { [T.ENVOI]: envoyer }, T.T3 - T.T2);
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });

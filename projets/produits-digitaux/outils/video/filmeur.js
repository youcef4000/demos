// Filme une vraie application, image par image : l'horloge et les animations avancent de 1/30 s à chaque photo.
// Sert aux fichiers <vidéo>/filmer.js. Page servie par : python3 -m http.server 8123 -d sites
const fs = require('fs');
const PAS = 1000 / 30;

exports.filmer = async function filmer(b, D, nom, preparer, actions, n) {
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
};

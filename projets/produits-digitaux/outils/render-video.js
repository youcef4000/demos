const { chromium } = require('playwright');
const fs = require('fs');
(async () => {
  const p = process.argv[2], fps = 25;
  const dir = __dirname + '/frames-' + p; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir);
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await pg.goto('file://' + __dirname + '/video.html?p=' + p, { waitUntil: 'networkidle' });
  await pg.evaluate(() => document.fonts.ready);
  await pg.waitForTimeout(300);
  const total = await pg.evaluate(() => window.TOTAL);
  const n = Math.round(total / 1000 * fps);
  for (let i = 0; i < n; i++) {
    const t = i * 1000 / fps;
    await pg.evaluate(t => document.getAnimations().forEach(a => { a.pause(); a.currentTime = t; }), t);
    await pg.screenshot({ path: `${dir}/f${String(i).padStart(4, '0')}.jpg`, type: 'jpeg', quality: 92 });
  }
  await b.close();
  console.log(p, n, 'frames');
})();

const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1300, height: 2000 } });
  await p.goto('file://' + __dirname + '/ads.html', { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(500);
  const ids = await p.$$eval('.f', els => els.map(e => e.id));
  for (const id of ids) await (await p.$('#' + id)).screenshot({ path: __dirname + '/out/' + id + '.png' });
  console.log(ids.length, 'rendered');
  await b.close();
})();

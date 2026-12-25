// Le tour complet dans un vrai navigateur : créer un compte, inviter, valider, entrer, vendre, vérifier, acheter, négocier, inviter.
// node projets/devolu/outils/parcours.mjs [dossier de captures ou -] [adresse en ligne ou -] [un seul tour : bureau, telephone, petit, calme]   (demande Playwright)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { extname, join, normalize } from 'node:path';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const RACINE = fileURLToPath(new URL('../../../sites/', import.meta.url)), sortie = process.argv[2] === '-' ? '' : process.argv[2];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const serveur = createServer(async (q, r) => {
  try { const c = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); const f = await readFile(join(RACINE, c)); r.writeHead(200, { 'content-type': TYPES[extname(c)] || 'application/octet-stream' }).end(f); } catch { r.writeHead(404).end(); }
});
await new Promise((ok) => serveur.listen(0, ok));
const base = (process.argv[3] !== '-' && process.argv[3]) || `http://localhost:${serveur.address().port}/devolu/`;
const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

async function tour(nom, vue) {
  const tel = vue.width < 700, ctx = await nav.newContext({ viewport: vue, hasTouch: tel, isMobile: tel, reducedMotion: nom === 'calme' ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage(), ennuis = [];
  p.setDefaultTimeout(3000);
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && !/GL Driver|GPU stall/.test(m.text()) && ennuis.push(m.text())); p.on('pageerror', (e) => /Transition was (aborted|skipped)/.test(e.message) || ennuis.push(e.message)); /* le test change de page pendant un fondu */ p.on('response', (r) => r.status() >= 400 && ennuis.push(`${r.status()} ${r.url()}`));
  if (nom === 'telephone' || nom === 'calme') await p.addInitScript('window.fondForce = true'); // le fond animé est testé ici, le dégradé simple dans les autres tours
  let n = 0;
  const vu = async (t) => { await p.waitForTimeout(sortie ? 450 : 100); const d = await p.evaluate((l) => Math.max(document.documentElement.scrollWidth, innerWidth) - l, vue.width); if (d > 0) ennuis.push(`${t} : déborde de ${d}px`); if (sortie) await p.screenshot({ path: join(sortie, `${nom}-${String(++n).padStart(2, '0')}-${t.replace(/\W+/g, '-')}.png`) }); };
  const suite = () => p.click('form .b:not([type=button]):not(label) >> nth=-1');
  const erreur = async (re) => assert.match(await p.textContent('.erreur >> nth=-1'), re);
  const masque = async (sel) => { await p.click(sel); const c = p.locator('dialog .toile'); await c.waitFor(); await p.waitForTimeout(450); const b = await c.boundingBox(); await p.mouse.move(b.x + b.width * .5, b.y + b.height * .26); await p.mouse.down(); await p.mouse.move(b.x + b.width * .8, b.y + b.height * .3, { steps: 4 }); await p.mouse.up(); await vu('masquage'); await p.click('dialog [data-m=valide]'); await p.waitForSelector('dialog', { state: 'detached' }); };
  const va = async (h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(220); };
  const app = async (h) => { await p.goto('about:blank'); await p.goto(`${base}app/index.html#${h}`); await p.waitForSelector('#vue h1'); };
  const bureau = async (h) => { await p.goto('about:blank'); await p.goto(`${base}comite/index.html#${h}`); await p.waitForSelector('#vue h1'); };

  try {
  // 1. Le site public
  await p.goto(`${base}index.html`); await p.waitForSelector('#grille .p, .grille .p'); await vu('site');
  for (const x of await p.locator('img').all()) await x.scrollIntoViewIfNeeded(); await vu('site-bas');
  const liens = await p.evaluate(async () => { const d = await import('./js/donnees.js'); return [...d.VITRINE, ...d.ARRIVEES]; }); await p.click('#grille a >> nth=1'); await p.waitForSelector('.achat h1'); // on suit un vrai lien, puis on ouvre chaque pièce montrée à l'accueil
  for (const i of liens) { await p.evaluate((x) => { location.hash = x; }, i); await p.waitForFunction((x) => document.querySelector('.galerie img')?.src.includes(`/${x}.webp`), i); }
  await p.goto(`${base}piece/index.html#sac-regente`); await p.waitForSelector('.achat'); await vu('fiche publique'); assert.match(await p.textContent('.achat'), /6\s200/);

  // 2. Sans code, on n'entre pas
  const invite = async (h = '') => { await p.goto('about:blank'); await p.goto(`${base}invitation/index.html${h}`); await p.waitForSelector('#page h1'); };
  await p.goto(`${base}candidature/index.html`); await p.waitForURL(/invitation/); await p.waitForSelector('#code'); await vu('invitation'); assert.equal(await p.locator('#page input').count(), 1, 'rien à remplir sans code');
  await p.click('#f-code .b'); await erreur(/Entrez/); await p.fill('#code', 'DV-0000'); await p.click('#f-code .b'); await erreur(/reconnu/); await invite('#DV-0000'); await erreur(/reconnu/);

  // 2 bis. Le propriétaire crée un compte, la personne entre avec son code, une seule fois
  await bureau('invitations'); await vu('bureau, invitations'); await p.click('[data-f] .b'); await erreur(/prénom/);
  for (const [k, v] of Object.entries({ prenom: 'Sami', nom: 'Exemple', tel: '+33 6 00 00 00 42', courriel: 'sami@exemple' })) await p.fill(`#${k}`, v);
  await p.click('[data-f] .b'); await erreur(/adresse/); await p.fill('#courriel', 'sami@exemple.fr'); await p.click('[data-f] .b'); await p.waitForSelector('dialog .lettre'); await vu('bureau, code créé');
  const direct = (await p.textContent('dialog .grandprix')).trim(); assert.match(await p.inputValue('#mo'), new RegExp(`invitation/index.html#${direct}[\\s\\S]*30 jours`)); await p.keyboard.press('Escape');
  await p.click('[data-code=DV-ADAM] [data-a=annule]'); assert.match(await p.textContent('[data-code=DV-ADAM]'), /Annulé/); await p.click('[data-code=DV-M4RS] [data-a=bloque]'); assert.match(await p.textContent('[data-code=DV-M4RS]'), /Bloqué/);
  for (const k of ['DV-ADAM', 'DV-M4RS']) { await invite(`#${k}`); await erreur(/reconnu/); }
  await invite(`#${direct}`); assert.match(await p.textContent('#page'), /Sami Exemple/); assert.ok(!/00 00 00|sami@/.test(await p.textContent('#page')), 'les coordonnées restent voilées'); await vu('compte préparé');
  await p.click('#f-compte .b'); await erreur(/Cochez/); await p.check('#oui'); await p.click('#f-compte .b'); await p.waitForSelector('#vue h1'); assert.match(await p.textContent('#vue h1'), /Sami/); await invite(`#${direct}`); await erreur(/déjà servi/);

  // 2 ter. Un membre envoie son lien : la personne remplit sa demande
  await app('compte'); await p.fill('#ip', 'Lina'); await p.click('[data-f] .b'); await p.waitForTimeout(150); const parrain = await p.getAttribute('[data-copie]', 'data-copie'); await invite(`#${parrain}`); assert.match(await p.textContent('#page'), /Le membre 0149 vous invite/);
  for (const [k, v] of Object.entries({ prenom: 'Lina', nom: 'Exemple', ville: 'Marseille', pays: 'France', courriel: 'lina@exemple.fr', tel: '+33 6 00 00 00 00', lien: 'Une amie de longue date' })) await p.fill(`#${k}`, v);
  await suite(); await erreur(/majeures/); await p.check('#majeur'); await vu('accès, vous'); await suite();
  await p.selectOption('#categorie', 'montres'); await p.fill('#maison', 'Maison d’exemple'); await p.fill('#titre', 'Montre ronde');
  await suite(); await erreur(/preuve/); await masque('[data-exemple]'); await p.check('[data-doc=garantie]'); await p.check('[data-doc=boite]'); await vu('accès, pièce'); await suite();
  await p.fill('#motif', 'Je veux vendre une montre héritée, puis acheter un sac.'); await suite(); await erreur(/règles/); await p.check('#charte'); await vu('accès, projet'); await suite(); await vu('accès, envoyé');
  assert.match(await p.textContent('h1'), /envoyée/); await bureau('invitations'); assert.match(await p.textContent(`[data-code=${parrain}]`), /À valider/); await bureau('demandes');

  // 3. Le bureau lit, note, admet
  await p.click('.dossiers a >> nth=0'); await p.waitForSelector('.detail h2'); assert.match(await p.textContent('.detail h2'), /Lina/);
  assert.ok(await p.isDisabled('[data-d=admis]')); await p.check('[data-porte=identite]'); await p.check('[data-porte=preuve]');
  await p.click('[data-d=admis]'); await p.waitForSelector('dialog'); assert.ok(await p.isVisible('#pq'), 'sous le seuil, une raison est demandée'); await p.keyboard.press('Escape');
  for (const [q, k] of [['entretien', 5], ['intention', 3]]) for (let i = 0; i < k; i++) await p.click(`label:has([name=${q}${i}][value="4"])`);
  await vu('bureau, demande'); const total = parseInt(await p.textContent('.score strong')); assert.ok(total >= 70, `note ${total}`);
  await p.click('[data-d=admis]'); await vu('message'); await p.click('dialog form .b'); await p.waitForTimeout(250);
  const code = (await p.textContent('.encart')).match(/DV-\w{4}/)[0]; await bureau('invitations'); assert.match(await p.textContent(`[data-code=${parrain}]`), /Devenu membre/); await bureau('demandes'); await vu('bureau, liste'); await bureau('ventes'); await vu('bureau, ventes');

  // 4. Entrer avec le code
  await app('compte'); await p.click('[data-sors]'); await p.waitForSelector('#code'); await vu('connexion'); await p.fill('#code', 'DV-0000'); await p.click('form .b'); await erreur(/reconnu/);
  await p.fill('#code', code); await p.click('form .b'); await p.waitForSelector('#vue h1'); assert.match(await p.textContent('#vue h1'), /Lina/); await vu('accueil neuf');
  await va('compte'); await p.click('[data-sors]'); await p.fill('#code', code); await p.click('form .b'); await erreur(/déjà servi/); await p.click('[data-visite]'); await p.waitForSelector('#vue h1');

  // 5. Vendre une pièce
  await va('vendre'); await suite(); await p.waitForTimeout(100); assert.match(await p.textContent('#v-err'), /catégorie/); await p.selectOption('#v-cat', 'sacs'); await p.fill('#v-mai', 'Maison d’exemple'); await p.fill('#v-tit', 'Sac de voyage'); await p.check('[name=etat][value=parfait]');
  const image = Buffer.from(await p.evaluate(async () => { const c = document.createElement('canvas'); c.width = 600; c.height = 750; const x = c.getContext('2d'); x.fillStyle = '#b98'; x.fillRect(0, 0, 600, 750); return c.toDataURL('image/png').split(',')[1]; }), 'base64');
  await p.setInputFiles('[data-photos]', [1, 2, 3].map((i) => ({ name: `${i}.png`, mimeType: 'image/png', buffer: image }))); await p.waitForFunction(() => document.querySelectorAll('#photos img').length === 3);
  await masque('[data-exemple]'); await p.fill('#v-prix', '300'); await suite(); assert.match(await p.textContent('#v-err'), /500/);
  await p.fill('#v-prix', '4200'); assert.match(await p.textContent('#apercu .net'), /3\s696/); await vu('vendre'); await suite(); await p.waitForTimeout(300);
  assert.match(await p.textContent('#vue'), /Sac de voyage[\s\S]*Chez votre conseiller/); await vu('mes ventes');

  // 6. Vérification, puis mise en vente
  await bureau('pieces'); const f = p.locator('article', { hasText: 'Sac de voyage' });
  assert.ok(await f.locator('[data-a=vente]').isDisabled()); for (const c of await f.locator('[data-c]').all()) await c.check(); await vu('bureau, pièce'); await f.locator('[data-a=vente]').click();
  await app('catalogue'); assert.ok(await p.locator('.p', { hasText: 'Sac de voyage' }).count()); await vu('catalogue');
  const avant = await p.locator('#grille .p').count(); await p.fill('#q', 'diamant'); const apres = await p.locator('#grille .p').count(); assert.ok(apres > 0 && apres < avant); await p.click('[data-vide]'); assert.equal(await p.locator('#grille .p').count(), avant);
  if (tel) await p.click('.b-filtres'); await p.selectOption('[data-f=teinte]', 'rouge'); await vu('filtres'); await p.selectOption('[data-f=tri]', 'bas'); await p.click('[data-raz]');

  // 7. Acheter et suivre jusqu'au bout
  await va('piece-montre-meridienne'); await vu('fiche'); await p.click('.achat [data-fav]'); await p.waitForTimeout(60); assert.match(await p.textContent('.achat [data-fav]'), /Dans vos favoris/);
  await p.click('[data-achat]'); await vu('achat'); await p.click('dialog form .b'); await p.waitForSelector('.etapes');
  for (let i = 0; i < 6 && !(await p.locator('[data-accord]').count()); i++) { await p.click('[data-avance]'); await p.waitForTimeout(120); } await vu('suivi'); await p.click('[data-accord]'); await p.waitForTimeout(200); assert.match(await p.textContent('[aria-current=step]'), /Vendeur payé/);
  await p.click('[data-rapport]'); await vu('rapport'); await p.keyboard.press('Escape');

  // 8. Offre, contre-proposition, accord
  await va('piece-escarpins-satin'); await p.click('[data-offrir]'); await p.fill('#om', '100'); await p.click('dialog form .b:not([type=button])'); assert.match(await p.textContent('dialog .erreur'), /minimale/); await p.fill('#om', '500'); await vu('offre'); await p.click('dialog form .b:not([type=button])'); await p.waitForTimeout(150);
  await va('achats'); await p.click('[data-jeu=contre]'); await p.waitForTimeout(120); await vu('contre-proposition'); await p.click('[data-prends]'); await p.waitForSelector('.etapes'); await va('achats'); await vu('mes achats');

  // 9. Le reste de l'espace
  await va('favoris'); await vu('favoris'); await va('messages'); await p.click('[data-s] >> nth=0'); await p.click('[data-f] .b:not([type=button])'); await p.waitForTimeout(150); await vu('messages'); assert.ok(await p.locator('.fil .moi').count());
  await va('compte'); await p.fill('#ip', 'Nour'); await p.click('[data-f] .b'); await p.waitForTimeout(150); assert.match(await p.textContent('.lignes >> nth=-1'), /Nour/); await vu('compte');
  await p.click('[data-raz]'); await p.click('dialog [data-oui]'); await p.waitForTimeout(250); assert.match(await p.textContent('#vue h1'), /Louise/); await vu('accueil');

  // 10. Côté vendeur : accepter une offre, fixer le coursier, signaler un écart, rembourser
  await va('ventes'); await vu('offre reçue'); await p.click('[data-oui]'); await p.waitForSelector('[data-creneau]'); await p.click('[data-creneau] >> nth=1'); await p.waitForTimeout(150); assert.match(await p.textContent('.encart'), /Coursier prévu/); await vu('coursier');
  await va('suivi-v2'); await p.click('[data-ecart]'); await p.fill('#ec', 'La branche est rayée.'); await p.click('dialog form .b'); await p.waitForTimeout(150); assert.match(await p.textContent('.encart'), /branche/);
  await bureau('ventes'); await p.click('[data-a=rembourse]'); await app('suivi-v2'); assert.match(await p.textContent('.encart'), /remboursé/);
  await p.goto(`${base}mentions/index.html`); await vu('mentions');
  } catch (x) { if (sortie) await p.screenshot({ path: join(sortie, `${nom}-panne.png`) }); throw x; }
  await ctx.close();
  assert.deepEqual(ennuis, [], nom); console.log(`${nom} : parcours complet, aucune erreur`);
}
try {
  const TOURS = { bureau: { width: 1366, height: 820 }, telephone: { width: 390, height: 780 }, petit: { width: 340, height: 620 }, calme: { width: 900, height: 700 } };
  const r = await Promise.allSettled(Object.entries(TOURS).filter(([k]) => !process.argv[4] || k === process.argv[4]).map(([k, v]) => tour(k, v)));
  r.filter((x) => x.status === 'rejected').forEach((x) => { console.error(x.reason.stack?.split('\n').slice(0, 9).join('\n')); process.exitCode = 1; });
} finally { await nav.close(); serveur.close(); }

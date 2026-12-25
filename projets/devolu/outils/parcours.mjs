// Le tour complet dans un vrai navigateur : candidater, admettre, entrer, déposer, expertiser, acheter, négocier, inviter.
// node projets/devolu/outils/parcours.mjs [dossier de captures]   (demande Playwright)
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { extname, join, normalize } from 'node:path';
import assert from 'node:assert/strict';
const { chromium } = createRequire(import.meta.url)('playwright');
const RACINE = fileURLToPath(new URL('../../../sites/', import.meta.url)), sortie = process.argv[2];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const serveur = createServer(async (q, r) => {
  try { const c = normalize(decodeURIComponent(new URL(q.url, 'http://x').pathname)); const f = await readFile(join(RACINE, c)); r.writeHead(200, { 'content-type': TYPES[extname(c)] || 'application/octet-stream' }).end(f); } catch { r.writeHead(404).end(); }
});
await new Promise((ok) => serveur.listen(0, ok));
const base = `http://localhost:${serveur.address().port}/devolu/`;
const nav = await chromium.launch();

async function tour(nom, vue, ambiance) {
  const ctx = await nav.newContext({ viewport: vue, hasTouch: vue.width < 700, isMobile: vue.width < 700, reducedMotion: nom === 'calme' ? 'reduce' : 'no-preference' });
  const p = await ctx.newPage(), ennuis = [];
  p.setDefaultTimeout(6000);
  p.on('console', (m) => ['error', 'warning'].includes(m.type()) && ennuis.push(m.text())); p.on('pageerror', (e) => ennuis.push(e.message)); p.on('response', (r) => r.status() >= 400 && ennuis.push(`${r.status()} ${r.url()}`));
  await p.addInitScript((a) => localStorage.setItem('devolu.ambiance', a), ambiance);
  let n = 0;
  const vu = async (t) => { await p.waitForTimeout(sortie ? 700 : 120); const d = await p.evaluate((l) => Math.max(document.documentElement.scrollWidth, innerWidth) - l, vue.width); if (d > 0) ennuis.push(`${t} : déborde de ${d}px`); if (sortie) await p.screenshot({ path: join(sortie, `${nom}-${n++}.jpg`), type: 'jpeg', quality: 80 }); };
  const suite = () => p.click('form .bouton:not([type=button]):not(a) >> nth=-1');
  const masque = async (sel) => { await p.click(sel); const c = p.locator('dialog .toile'); await c.waitFor(); await p.waitForTimeout(550); const b = await c.boundingBox(); await p.mouse.move(b.x + b.width * .5, b.y + b.height * .26); await p.mouse.down(); await p.mouse.move(b.x + b.width * .95, b.y + b.height * .36, { steps: 4 }); await p.mouse.up(); await vu('masquage'); await p.click('dialog [data-m=valide]'); await p.waitForSelector('.d-act img'); };
  const va = async (h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(260); };

  // 1. Candidature, avec un code d'invitation
  await p.goto(`${base}candidature/index.html#invitation`);
  await p.fill('#code', 'dv essa'); await p.click('[data-verif]');
  for (const [k, v] of Object.entries({ prenom: 'Lina', nom: 'Exemple', ville: 'Marseille', pays: 'France', courriel: 'lina@exemple.fr', tel: '+33 6 00 00 00 00' })) await p.fill(`#${k}`, v);
  await suite(); assert.match(await p.textContent('.erreur'), /majeures/); await p.check('#majeur'); await suite();
  assert.equal(await p.inputValue('#p0'), 'Membre 0009'); await vu('parrains'); await suite();
  await p.selectOption('#categorie', 'montres'); await p.fill('#maison', 'Maison d’exemple'); await p.fill('#titre', 'Montre ronde');
  await suite(); assert.match(await p.textContent('.erreur'), /preuve/);
  await masque('[data-exemple]'); await p.check('[data-doc=garantie]'); await p.check('[data-doc=boite]'); await vu('pièce'); await suite();
  await p.fill('#motif', 'Je veux céder une montre héritée, sans qu’elle passe sur un site public.'); await suite();
  const s = p.locator('#signer'); await s.scrollIntoViewIfNeeded(); const b = await s.boundingBox(); await p.mouse.move(b.x + 60, b.y + 60); await p.mouse.down(); await p.waitForTimeout(1400); await p.mouse.up();
  await vu('charte'); assert.match(await p.textContent('#signe-dit'), /signée/); await suite(); await vu('relecture'); await suite(); await vu('reçu');
  assert.match(await p.textContent('h1'), /Lina/);

  // 2. Le bureau lit, note, admet
  await p.click('a[href="../comite/index.html"]'); await p.waitForSelector('.file a');
  await p.locator('.file a', { hasText: 'Lina' }).click(); await p.waitForTimeout(200);
  assert.ok(await p.isDisabled('[data-d=admis]'));
  await p.check('[data-porte=identite]'); await p.check('[data-porte=preuve]');
  await p.click('[data-d=admis]'); await p.waitForSelector('dialog'); assert.ok(await p.isVisible('#pq'), 'sous le seuil, une raison est demandée'); await p.keyboard.press('Escape');
  for (const [q, k] of [['entretien', 5], ['intention', 3]]) for (let i = 0; i < k; i++) await p.check(`[name=${q}${i}][value="4"]`);
  await vu('barème'); const total = parseInt(await p.textContent('.score strong')); assert.ok(total >= 70, `note ${total}`);
  await p.click('[data-d=admis]'); await vu('lettre'); await p.click('dialog form button:not([aria-label])'); await p.waitForTimeout(300);
  const code = (await p.textContent('.note')).match(/DV-\w{4}/)[0];
  await p.goto(`${base}comite/index.html#ventes`); await vu('bureau, ventes'); await va('methode'); await vu('méthode');

  // 3. Entrer avec le code
  await p.goto(`${base}app/index.html`); await p.fill('#code', 'DV-0000'); await p.click('form .bouton'); assert.match(await p.textContent('.erreur'), /n’ouvre pas/);
  await p.fill('#code', code); await p.click('form .bouton'); await p.waitForSelector('#vue h1'); assert.match(await p.textContent('#vue h1'), /Lina/); await vu('accueil neuf');
  await va('profil'); await p.click('[data-sors]'); await p.fill('#code', code); await p.click('form .bouton'); assert.match(await p.textContent('.erreur'), /n’ouvre pas/, 'un code ne sert qu’une fois'); await p.click('[data-visite]'); await p.waitForSelector('#vue');

  // 4. Déposer une pièce
  await va('deposer'); await p.check('[name=categorie][value=sacs]'); await suite();
  await p.fill('#maison', 'Maison d’exemple'); await p.fill('#titre', 'Sac de voyage'); await p.check('[name=etat][value=parfait]'); await vu('dépôt, pièce'); await suite();
  await masque('[data-exemple]'); await vu('dépôt, dossier'); await suite();
  await p.click('[data-modeles]'); await vu('dépôt, photos'); await suite();
  await p.fill('#prix', '300'); await suite(); assert.match(await p.textContent('.erreur'), /500/);
  await p.fill('#prix', '4200'); assert.match(await p.textContent('#dc'), /3\s?696/); await vu('dépôt, prix'); await suite(); await vu('dépôt, relecture'); await suite(); await p.waitForTimeout(400);
  assert.match(await p.textContent('.note'), /expertise/i); await vu('pièce confiée');

  // 5. Expertise, puis entrée au cabinet
  await p.goto(`${base}comite/index.html#expertise`); const f = p.locator('.piece-b', { hasText: 'Sac de voyage' });
  assert.ok(await f.locator('[data-a=cabinet]').isDisabled()); for (const c of await f.locator('[data-c]').all()) await c.check(); await vu('expertise'); await f.locator('[data-a=cabinet]').click();
  await p.goto(`${base}app/index.html#cabinet`); await p.waitForSelector('.niche'); assert.ok(await p.locator('.niche', { hasText: 'Sac de voyage' }).count()); await vu('cabinet');
  await p.fill('#q', 'emeraude'); assert.equal(await p.locator('.niche').count(), 0, 'une pièce voilée ne se trouve pas par son nom'); await p.fill('#q', '');

  // 6. Lever un voile, jeter son dévolu, régler, suivre jusqu'au bout
  await va('piece-bague'); await p.click('[data-leve]'); await p.waitForTimeout(250); assert.match(await p.textContent('h1'), /émeraude/); await vu('voile levé');
  await va('piece-montre'); await p.click('[data-devolu]'); await p.waitForTimeout(800); await vu('dévolu jeté'); assert.ok(await p.isVisible('.pose'));
  await va('accueil'); assert.match(await p.textContent('.agir'), /vous attend/); await va('piece-montre');
  await p.click('[data-regle]'); await vu('règlement'); await p.click('dialog [data-ok]'); await p.waitForSelector('.pistes');
  for (let i = 0; i < 3; i++) { await p.click('[data-avance]'); await p.waitForTimeout(150); } await vu('suivi'); await p.click('[data-accord]'); await p.waitForTimeout(250); assert.match(await p.textContent('.pistes'), /Vendeur/);

  // 7. Offre, contre-proposition, accord
  await va('piece-escarpins'); await p.click('[data-offre]'); await p.fill('#om', '100'); await p.click('dialog form .bouton'); assert.match(await p.textContent('dialog .erreur'), /entre/); await p.fill('#om', '500'); await vu('offre'); await p.click('dialog form .bouton'); await p.waitForSelector('.offre');
  await p.click('[data-jeu=contre]'); await vu('contre'); await p.click('[data-prends]'); await p.waitForTimeout(200); await va('ventes'); assert.equal(await p.locator('.ligne-v').count(), 2);

  // 8. Le reste de l'espace
  await va('invitations'); await p.fill('#ip', 'Nour'); await p.fill('#il', 'Amie d’enfance'); await p.click('[data-f] .bouton'); await p.waitForSelector('.carton'); await vu('invitation');
  await va('coffre'); await p.click('[data-ajoute]'); await p.fill('#cm', 'Maison d’exemple'); await p.fill('#ct', 'Broche'); await p.fill('#cv', '900'); await p.click('dialog form button.bouton'); await p.waitForTimeout(200); await vu('coffre'); await p.click('[data-vend]'); await p.waitForTimeout(300); assert.equal(await p.inputValue('#titre'), 'Broche');
  await va('messages'); await p.click('[data-s] >> nth=0'); await p.click('[data-f] .bouton'); await va('pieces'); await vu('mes pièces'); await va('profil'); await vu('profil');
  await p.click('[data-raz]'); await p.click('dialog [data-oui]'); await p.waitForTimeout(300); assert.match(await p.textContent('#vue .entete'), /0147/);

  // 9. Côté vendeur : accepter une offre, fixer le coursier, signaler un écart
  await va('offres'); await p.click('[data-oui]'); await p.waitForTimeout(200); await va('vente-v1'); await p.click('[data-creneau]'); await p.check('dialog [name=q] >> nth=1'); await p.click('dialog form button.bouton'); await p.waitForTimeout(200); assert.match(await p.textContent('.note'), /Enlèvement fixé/); await vu('coursier');
  await va('vente-v2'); await p.click('[data-ecart]'); await p.fill('#ec', 'Une branche est rayée.'); await p.click('dialog form button.bouton'); await p.waitForTimeout(200); assert.match(await p.textContent('.note'), /gardé/);
  await p.goto(`${base}comite/index.html#ventes`); await p.click('[data-a=rembourse]'); await p.goto(`${base}app/index.html#vente-v2`); await p.waitForSelector('.note'); assert.match(await p.textContent('.note'), /remboursé/);
  await ctx.close();
  assert.deepEqual(ennuis, [], nom); console.log(`${nom} : parcours complet, aucune erreur`);
}
try {
  const r = await Promise.allSettled([tour('bureau', { width: 1366, height: 820 }, 'violette'), tour('telephone', { width: 390, height: 780 }, 'nacre'), tour('petit', { width: 340, height: 620 }, 'malachite'), tour('calme', { width: 900, height: 700 }, 'violette')]);
  r.filter((x) => x.status === 'rejected').forEach((x) => { console.error(x.reason.stack?.split('\n').slice(0, 9).join('\n')); process.exitCode = 1; });
} finally { await nav.close(); serveur.close(); }

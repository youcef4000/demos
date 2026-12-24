// Le site publié tel quel : liens, fichiers, prix écrits dans la page, politique de sécurité, installation.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { MARQUE, OFFRES } from '../../../sites/client-difficile/js/offres.js';
import { SCENARIOS } from '../../../sites/client-difficile/js/scenarios.js';
import { noter } from '../../../sites/client-difficile/js/note.js';
import { retrouve } from '../moteur.mjs';

const RACINE = fileURLToPath(new URL('../../../', import.meta.url)), SITE = join(RACINE, 'sites/client-difficile'), lire = (f) => readFileSync(join(SITE, f), 'utf8');
const PAGES = ['index.html', 'app/index.html', 'exemple/index.html', 'mentions/index.html'], ADRESSE = 'https://demos.bornzstudio.com/client-difficile/';
const fichiers = (d = SITE) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? fichiers(join(d, e.name)) : [join(d, e.name)]));

test('chaque page a son titre, sa description, son aperçu et sa politique de sécurité', () => {
  for (const p of PAGES) {
    const h = lire(p); for (const r of [/<html lang="fr">/, /<title>[^<]{10,75}<\/title>/, /<meta name="description" content="[^"]{40,200}"/, /http-equiv="Content-Security-Policy"/, /property="og:title"/, /name="viewport"/]) assert.match(h, r, p);
    const csp = h.match(/Content-Security-Policy" content="([^"]+)"/)[1]; assert.match(csp, /default-src 'none'|default-src 'self'/, p); assert.doesNotMatch(csp, /unsafe-eval|script-src[^;]*unsafe-inline/, p); assert.doesNotMatch(h, /<script(?![^>]*src=)[^>]*>(?!\s*\{)/, `${p} : script dans la page`);
    assert.match(h, new RegExp(`rel="canonical" href="${ADRESSE}${p.replace('index.html', '')}"`), p); assert.match(h, new RegExp(`og:image" content="${ADRESSE}img/partage\\.jpg"`), p);
  }
});
test('les liens de chaque page mènent quelque part, en chemins relatifs', () => {
  for (const p of PAGES) for (const [, u] of lire(p).matchAll(/(?:href|src)="([^"]+)"/g)) {
    if (/^(https:|mailto:|data:)/.test(u)) continue; assert.ok(!u.startsWith('/'), `${p} : ${u}`); const [f, ancre] = u.split('#'); let c = f ? resolve(SITE, dirname(p), f) : join(SITE, p);
    assert.ok(existsSync(c), `${p} : ${u}`); if (statSync(c).isDirectory()) c = join(c, 'index.html'); assert.ok(existsSync(c), `${p} : ${u}`);
    if (ancre && !c.includes('/app/')) assert.match(readFileSync(c, 'utf8'), new RegExp(`id="${ancre}"`), `${p} : #${ancre}`);
  }
  for (const f of fichiers().filter((x) => /\.(css|js)$/.test(x))) for (const [, u] of readFileSync(f, 'utf8').matchAll(/(?:url\(["']?|from ')(\.{1,2}\/[^"')]+)/g)) assert.ok(existsSync(resolve(dirname(f), u)), `${f} : ${u}`);
});
test('les prix de la page sont ceux du serveur', () => {
  const h = lire('index.html').replace(/\u00a0|&nbsp;/g, ' '); for (const [id, o] of Object.entries(OFFRES)) { const i = h.search(new RegExp(`data-offre="${id}"`)); assert.ok(i > 0, id); assert.ok(h.includes(`${o.prix} €`), `${o.nom} : ${o.prix} €`); }
  assert.ok(h.includes(`${OFFRES.agence.agents} agents suivis`)); assert.ok(h.includes(`${OFFRES.agence.controles} contrôles`)); assert.ok(h.includes(`${OFFRES.suivi.controles} contrôles`)); assert.match(h, new RegExp(`${SCENARIOS.length} clients`));
  assert.match(MARQUE.contact, /^https:\/\/wa\.me\/\d+$/);
});
test('l’application garde hors ligne tout ce qu’elle appelle', () => {
  const code = lire('app/sw.js'), liste = [...code.matchAll(/'((?:\.\.?\/)[^'$]+)'/g)].map((m) => m[1]).concat([...code.match(/\[('app'[^\]]+)\]/)[1].matchAll(/'(\w+)'/g)].map((m) => `../js/${m[1]}.js`)); assert.ok(liste.length > 15);
  for (const f of liste) assert.ok(existsSync(resolve(SITE, 'app', f)), f);
  const vus = new Set(), suivre = (f) => { if (vus.has(f)) return; vus.add(f); for (const [, u] of readFileSync(f, 'utf8').matchAll(/(?:from|import) '(\.[^']+)'/g)) suivre(resolve(dirname(f), u)); }; suivre(join(SITE, 'js/app.js'));
  for (const f of vus) assert.ok(liste.some((l) => resolve(SITE, 'app', l) === f), `${f} manque dans sw.js`);
  const m = JSON.parse(lire('app/app.webmanifest')); for (const i of m.icons) assert.ok(existsSync(resolve(SITE, 'app', i.src)), i.src);
});
test('le rapport d’exemple dit vrai : 24 conversations, chaque faute citée mot pour mot', () => {
  const notes = ['avant', 'apres'].map((q) => {
    const r = JSON.parse(lire(`data/exemple-${q}.json`)); assert.equal(r.resultats.length, 24);
    for (const x of r.resultats) if (x.verdict === 'rate') assert.ok(retrouve(x.citation, x.echange.filter((m) => m.de === 'agent').map((m) => m.texte)), `${q} ${x.id}`); return noter(r.resultats).note;
  });
  // La page calcule ces notes à l'affichage : elle ne doit pas en écrire d'autres.
  assert.deepEqual(notes, [45, 93]); assert.doesNotMatch(lire('index.html'), /\d+\s*(?:\/|sur)\s*100/);
});
test('l’installation parle de la bonne application, sans clé dans le dépôt', () => {
  const d = join(RACINE, 'projets/client-difficile/deploiement'), sh = readFileSync(join(d, 'installer.sh'), 'utf8'); execFileSync('bash', ['-n', join(d, 'installer.sh')]); assert.doesNotMatch(sh, /filmini|chargily|8795/i);
  const env = readFileSync(join(d, 'client-difficile.env.exemple'), 'utf8'), code = readFileSync(join(RACINE, 'projets/client-difficile/serveur.mjs'), 'utf8'); for (const [, k, v] of env.matchAll(/^([A-Z_]+)=(.*)$/gm)) { assert.ok(code.includes(k), k); if (/CLE$|SIGNATURE|MODELE/.test(k)) assert.equal(v, '', k); }
  const secret = /sk-or-v1-\w{8}|sk_(live|test)_\w{8}|whsec_\w{8}|re_\w{16}/; for (const f of [...fichiers(), ...fichiers(join(RACINE, 'projets/client-difficile'))].filter((x) => /\.(m?js|json|html|md|sh|exemple)$/.test(x) && !x.includes('/test/'))) assert.doesNotMatch(readFileSync(f, 'utf8'), secret, f);
});

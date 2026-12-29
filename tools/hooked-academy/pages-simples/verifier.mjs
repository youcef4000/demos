// Vérifie les pages simplifiées : chaque texte du HTML a sa traduction anglaise et arabe, et la règle des numéros
// WhatsApp (data/telephone.js) refuse les faux numéros connus et accepte les vrais formats.
//   node tools/hooked-academy/pages-simples/verifier.mjs      (code 1 au premier problème)
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const SITE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../sites/hooked-academy');
globalThis.localStorage = { getItem: () => null, setItem: () => {} };
const i18n = await import(pathToFileURL(path.join(SITE, 'assets/js/i18n.js')).href);
await import(pathToFileURL(path.join(SITE, 'assets/js/i18n/funnel.js')).href);
const { mobileDZ } = await import(pathToFileURL(path.join(SITE, 'data/telephone.js')).href);

let bad = 0;
for (const f of ['index.html', 'ia/index.html']) {
  const s = await readFile(path.join(SITE, f), 'utf8');
  const keys = new Set([
    ...[...s.matchAll(/data-i18n(?:-html)?="([^"]+)"/g)].map((m) => m[1]),
    ...[...s.matchAll(/data-i18n-attr="([^"]+)"/g)].flatMap((m) => m[1].split(';').map((p) => p.split(':')[1].trim())),
  ]);
  for (const k of keys) for (const l of ['en', 'ar']) if (!i18n.has(k, l)) (bad++, console.error(`✗ ${f} : « ${k} » sans ${l}`));
  console.log(`${f} : ${keys.size} textes`);
}
// faux numéros vus dans des inscriptions, et formats valides (chiffres inventés)
const faux = ['050 00000', '0550000000', '05 50 00 00 00', '0555555555', '0612345678', '0798765432', '0550505050', '0212345678', '+33 6 12 34 56 78', '123'];
const vrais = [['0661 47 29 83', '0661472983'], ['+213 770 81 64 25', '0770816425'], ['00213 550 93 17 48', '0550931748'], ['05.59.42.68.13', '0559426813']];
for (const n of faux) if (mobileDZ(n)) (bad++, console.error(`✗ numéro accepté à tort : ${n}`));
for (const [n, want] of vrais) if (mobileDZ(n) !== want) (bad++, console.error(`✗ numéro refusé à tort : ${n}`));
console.log(`numéros : ${faux.length} faux refusés, ${vrais.length} vrais acceptés`);
process.exit(bad ? 1 : 0);

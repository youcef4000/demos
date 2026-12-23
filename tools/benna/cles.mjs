// Vérifie que chaque texte demandé par l'interface existe dans les trois langues, avec les mêmes variables.
import { readdirSync, readFileSync } from 'node:fs';
const racine = new URL('../../sites/benna/js/', import.meta.url);
globalThis.localStorage ??= { getItem: () => null, setItem() {}, removeItem() {} };
if (!globalThis.navigator) globalThis.navigator = { language: 'fr' };
const { CLES, triplet } = await import(new URL('i18n.js', racine));
const connues = new Set(CLES);
const fichiers = [...readdirSync(racine), ...readdirSync(new URL('vues/', racine)).map((f) => `vues/${f}`)].filter((f) => f.endsWith('.js') && !/^admin/.test(f));
const code = fichiers.map((f) => readFileSync(new URL(f, racine), 'utf8')).join('\n');
const erreurs = [];
for (const [, cle] of code.matchAll(/\bt\(\s*'([\w.\-]+)'/g)) if (!cle.endsWith('.') && !connues.has(cle)) erreurs.push(`clé absente : ${cle}`);
for (const [, a, b] of code.matchAll(/\bt\([^'`()]*\? '([\w.\-]+)' : '([\w.\-]+)'/g)) for (const c of [a, b]) if (!connues.has(c)) erreurs.push(`clé absente : ${c}`);
for (const [, debut] of code.matchAll(/\bt\(`([\w.\-]+)\$\{/g)) if (!CLES.some((c) => c.startsWith(debut))) erreurs.push(`famille absente : ${debut}*`);
for (const cle of CLES) {
  const x = triplet(cle);
  const vars = Object.values(x).map((s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join());
  if (new Set(vars).size > 1) erreurs.push(`variables différentes : ${cle} (${vars.join(' | ')})`);
  if (!cle.startsWith('u.') && Object.values(x).some((s) => !s)) erreurs.push(`langue vide : ${cle}`);
}
console.log(erreurs.length ? [...new Set(erreurs)].join('\n') : `${CLES.length} textes, trois langues : tout est bon.`);
process.exitCode = erreurs.length ? 1 : 0;

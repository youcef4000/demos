// Écrit server/faq-anciennes.json : empreintes de toutes les versions des questions livrées avec le site avant la mise à
// jour automatique (server/faq-site.mjs), lues dans l'historique git. À ne lancer qu'une fois : depuis, le serveur
// retient lui-même la dernière version installée (kv « faq:site »).
import { execFileSync } from 'node:child_process';
import { writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { empreinte } from '../../../server/faq-site.mjs';

const RACINE = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const git = (...a) => execFileSync('git', a, { cwd: RACINE, encoding: 'utf8', maxBuffer: 64e6 });
const fin = process.argv[2] || 'HEAD';
const o = {};
let n = 0;
for (const f of ['sites/hooked-academy/data/faq.json', 'server/faq-pro.json'])
  for (const c of git('log', '--format=%H', fin, '--', f).trim().split('\n').filter(Boolean)) {
    let v;
    try {
      v = JSON.parse(git('show', `${c}:${f}`));
    } catch {
      continue;
    }
    n++;
    for (const x of v) (o[x.id] ||= new Set()).add(empreinte(x));
  }
const json = Object.fromEntries(Object.entries(o).map(([k, s]) => [k, [...s]]));
await writeFile(path.join(RACINE, 'server/faq-anciennes.json'), `${JSON.stringify(json, null, 1)}\n`);
console.log(`${Object.keys(json).length} questions, ${Object.values(json).flat().length} versions (${n} fichiers lus)`);

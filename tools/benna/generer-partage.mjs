import { mkdir, writeFile } from 'node:fs/promises';
import { RECETTES_ADMIN } from '../../sites/benna/js/data/index.js';

import { pageRecette } from '../../sites/benna/js/pages-recettes.js';

for (const recette of RECETTES_ADMIN) {
  const dossier = new URL(`../../sites/benna/recettes/${recette.id}/`, import.meta.url);
  await mkdir(dossier, { recursive: true });
  await writeFile(new URL('index.html', dossier), pageRecette(recette));
}

import { mkdir, writeFile } from 'node:fs/promises';
import { RECETTES } from '../../sites/benna/js/data/index.js';

const domaine = 'https://demos.bornzstudio.com/benna/';
const esc = (texte) => String(texte).replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[c]);

for (const recette of RECETTES) {
  const dossier = new URL(`../../sites/benna/recettes/${recette.id}/`, import.meta.url);
  const url = `${domaine}recettes/${recette.id}/`;
  const titre = esc(`${recette.t.fr} · Benna`);
  const description = esc(recette.d.fr);
  await mkdir(dossier, { recursive: true });
  await writeFile(new URL('index.html', dossier), `<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; base-uri 'none'; object-src 'none'">
<title>${titre}</title>
<meta name="description" content="${description}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Benna">
<meta property="og:title" content="${titre}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${domaine}img/r/${recette.id}.webp">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="../../style.css">
<link rel="icon" href="../../img/icone.svg" type="image/svg+xml">
<script defer src="../../js/ouvrir-recette.js"></script>
</head>
<body data-recette="${recette.id}">
<main class="page">
  <h1>${esc(recette.t.fr)}</h1>
  <p>${description}</p>
  <p><a class="bouton" href="../../#/r/${recette.id}">Ouvrir la recette · Open recipe · افتح الوصفة</a></p>
  <img width="960" height="723" src="../../img/r/${recette.id}.webp" alt="">
</main>
</body>
</html>
`);
}

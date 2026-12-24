#!/bin/sh
# Assemble scene.js avec three.js. Usage : ./assembler.sh <dossier où « npm i three@0.180.0 esbuild@0.25.9 » a été lancé>
cd "$(dirname "$0")" && NODE_PATH="$1/node_modules" "$1/node_modules/.bin/esbuild" scene.js --bundle --minify --format=esm --target=es2020 --legal-comments=none \
  --banner:js="/* Kitabor : source dans projets/produits-digitaux/outils/kitabor/scene.js. Contient three.js 0.180.0, licence MIT, (c) 2010-2025 three.js authors. */" --outfile=../../../../sites/kitabor/js/scene.js

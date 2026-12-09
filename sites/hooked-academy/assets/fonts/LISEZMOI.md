# Polices de la landing (/ et /ia/)

Fichiers WOFF2 téléchargés depuis Google Fonts (mêmes découpes : `latin`, `latin-ext`, `arabic`), servis par le site :
les pages publiques ne demandent plus rien à Google. Les autres pages (espace élève, espace équipe) chargent encore
leurs polices depuis Google Fonts.

- `index.html` : polices du premier écran (`@font-face` dans la page, `font-display: swap`). Seule la police du titre
  (`sofia-sans-xc-latin`) est préchargée.
- `assets/css/polices-suite.css` : Courier Prime, Alexandria, Marhey, ajoutées par `assets/js/landing.js` après le
  premier affichage.
- `ia/index.html` : polices de /ia/.

Les adresses portent `?v=1` : le serveur les garde un an en cache (`immutable`). Si un fichier change, changer le numéro
partout où il est cité.

## Licences

| Police | Licence |
| --- | --- |
| Sofia Sans, Sofia Sans Extra Condensed | SIL Open Font License 1.1 |
| IBM Plex Sans Arabic | SIL Open Font License 1.1 |
| Doto, Alexandria, Marhey, Courier Prime | SIL Open Font License 1.1 |
| Archivo, Figtree, JetBrains Mono | SIL Open Font License 1.1 |
| Permanent Marker | Apache License 2.0 |

Textes complets : https://openfontlicense.org et https://www.apache.org/licenses/LICENSE-2.0

## Polices réduites (premier écran de la page d'accueil)

Trois petites polices ne contiennent que les lettres affichées au premier écran. Elles évitent de charger les fichiers
complets avant l'affichage (voir `assets/css/landing.css`) :

| Nom dans la page | Fichier | Lettres |
| --- | --- | --- |
| `Lettre ع` (bouton de langue) | `plex-arabic-700-ain.woff2` | espace, ع |
| `Logo HA` (logo HOOKED ACADEMY) | `plex-arabic-600-logo.woff2`, `plex-arabic-700-logo.woff2` | espace, A C D E H K M O Y |
| `Clap HA` (textes du clap, français et anglais) | `permanent-marker-400-clap.woff2` | voir la commande |

Si le texte du logo ou d'une case du clap change (`slate.you`, `slate.darija`, `join.scene`), refaire le fichier avec
les nouvelles lettres et mettre à jour `unicode-range` dans `index.html`. Commandes (fontTools, depuis ce dossier) :

```bash
python3 -m fontTools.subset plex-arabic-700-arabic.woff2 --unicodes="U+0020,U+0639" \
  --layout-features='*' --flavor=woff2 --output-file=plex-arabic-700-ain.woff2
for g in 600 700; do
  python3 -m fontTools.subset plex-arabic-$g-latin.woff2 \
    --unicodes="U+0020,U+0041,U+0043-0045,U+0048,U+004B,U+004D,U+004F,U+0059" \
    --layout-features='*' --flavor=woff2 --output-file=plex-arabic-$g-logo.woff2
done
python3 -m fontTools.subset permanent-marker-400-latin.woff2 \
  --text="Hooked Academy Toi You 0123456789 . Darija Inscription Sign-up …" \
  --layout-features='*' --flavor=woff2 --output-file=permanent-marker-400-clap.woff2
```

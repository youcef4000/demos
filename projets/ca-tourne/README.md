# Ça tourne

Une photo, une phrase ou une vidéo modèle → un film de 15 à 30 secondes du produit, avec musique et textes.
Vitrine : `sites/ca-tourne/` · studio : `sites/ca-tourne/studio/` (application installable).

Tout est calculé dans le navigateur : aucun serveur, aucun compte, aucune clé, aucun coût par vidéo.

## Ce que le moteur fait, et ne fait pas

- Il **met en scène la vraie photo** : découpe, relief, lumière, ombres, reflets, décor, caméra, textes, musique.
- Il **n'est pas un générateur d'images par IA** (type Veo, Sora, Kling) : pas d'acteurs, pas de scène de vie, pas d'arrière du produit.
- Il n'écrit jamais un prix, un chiffre, une qualité ou un avis que la personne n'a pas donné (vérifié par les tests).

## Le chemin d'une vidéo

| Étape | Fichier (`sites/ca-tourne/js/`) |
| --- | --- |
| Découpe de la photo (fond uni : calcul ; fond chargé : U²-Net) | `detourage.js` |
| Couleurs du produit, palette du décor | `couleurs.js`, `styles.js` |
| Lecture de la phrase, écriture du scénario | `scenario.js` |
| Analyse d'une vidéo modèle : coupes, mouvements, tempo, couleurs | `modele.js` |
| Maquettes 3D quand il n'y a pas de photo | `maquettes.js` |
| Plans, caméra, raccords | `film.js` |
| Rendu WebGL 2 et nuanceurs | `rendu.js`, `nuanceurs.js`, `tournage.js` |
| Lettres animées (latin et arabe) | `texte.js` |
| Musique composée note par note, calée sur les coupes | `musique.js`, `son-ouvrier.js` |
| Fichier MP4 (H.264 et AAC), ou enregistrement direct si le navigateur est ancien | `export.js` |
| Interface | `studio.js`, `accueil.js` |

Ajouter une ambiance : une entrée dans `STYLES` (`styles.js`), un répertoire de plans dans `REP` (`scenario.js`), un genre
dans `musique.js`, une image dans `img/ambiances/` et un bouton dans `index.html`.

Après un changement de fichier dans `fonts/`, `vendor/`, `img/` ou `modeles/`, augmenter le numéro de `C` dans `sw.js`.

## Tests

```bash
cd projets/ca-tourne && npm test
```

## Brancher plus tard un générateur d'images par IA

Il faudrait un serveur : une clé ne peut pas rester dans une page publique. `verifie()` dans `scenario.js` accepte déjà un
scénario écrit ailleurs (par un modèle de langage, par exemple) et le nettoie avant de tourner.

## Films d'exemple

`sites/ca-tourne/films/` : rendus par ce moteur, à partir des photos de `img/exemples/`. Produits et marques inventés,
modélisés en 3D sous Blender. Licences des logiciels et des polices : `sites/ca-tourne/vendor/LICENCES.txt`.

## La version « Claude réalisateur »

Le module `sites/ca-tourne/js/claude.js` ne s'active que si le studio est ouvert dans claude.ai. La photo et l'idée sont alors
envoyées à Claude, qui choisit l'ambiance et écrit le découpage. Le film automatique tourne en attendant et reste en place si
Claude ne répond pas. Sur le site public, ce module ne fait rien : aucune photo n'est envoyée, aucune clé n'existe.

`accorde()` relit chaque réponse avant de tourner : durées ajustées à la durée demandée, prix, chiffres et contacts que la
personne n'a pas donnés retirés, arguments oubliés remis (`test/claude.test.js`).

Préparer les fichiers de cette page, à publier ensuite comme artefact claude.ai avec les droits `sample` (images),
`downloads` et `microphone` :

```bash
npm pack onnxruntime-web@1.31.1 && mkdir ort && tar xzf onnxruntime-web-1.31.1.tgz -C ort
node <dépôt>/projets/ca-tourne/outils/page-claude.mjs ./sortie ./ort/package/dist
```

Dans un dossier temporaire, hors du dépôt.

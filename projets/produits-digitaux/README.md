# Produits digitaux : méthode

Des produits **100 % numériques** (applications, PDF, modèles) vendus en ligne par BORNZ LTD. Ce dossier n'est **pas publié** :
les boutiques vivent dans `sites/<slug>/`, ici on garde la méthode, la liste des produits (`pipeline.json`),
le calendrier des vidéos (`publications.md`) et les outils.

> Dépôt public : ne jamais écrire ici de clé, de code d'accès, de donnée de client ni de chiffre de vente nominatif.

## Le cap (décidé par Youcef le 29/12/2026)

- **Marché** : France, Belgique et Suisse, en français. Ensuite les États-Unis, en anglais. Plus de marché algérien.
- **Paiement** : Stripe seulement, livraison automatique. Aucune vente à la main.
- **Trafic** : vidéos TikTok gratuites d'abord. La publicité vient quand un produit s'est déjà vendu, avec l'accord de Youcef à chaque fois.
- **Rythme** : au plus 2 produits par semaine. Un produit qui a déjà sa page et son paiement passe avant une idée neuve.

## Une page par produit

Oui, toujours. Une vidéo promet une chose : la page doit montrer cette chose, avec un seul bouton. Une boutique commune
oblige à chercher, et on ne sait plus quel produit a intéressé. La page ne coûte presque rien : on repart d'une page existante
(`sites/veille/` pour une application, `sites/planner-ramadan/` pour un fichier).

Une page est prête quand :

1. le titre dit le résultat, et la première image montre le vrai produit ;
2. le prix est affiché, sans prix barré qui n'a jamais été demandé, sans avis ni chiffre inventé (un chiffre = sa source) ;
3. le bouton ouvre Stripe, et Stripe renvoie vers `merci/`, qui livre tout de suite ;
4. les mentions sont là : vendeur, livraison, remboursement sous 14 jours, données ;
5. aucun pixel et aucune police chargée chez un tiers. Si on fait de la publicité plus tard, le pixel demande d'abord l'accord du visiteur ;
6. tout est essayé sur un écran de téléphone, jusqu'à la page de paiement et la page `merci/`.

## Le tour d'un produit (10 à 14 jours)

1. **Choisir** : grille ci-dessous, 21/30 au moins.
2. **Fabriquer** : produit, page, lien Stripe, page `merci/`. Pousser sur `main`.
3. **Filmer** : 3 vidéos avec 3 accroches différentes, le vrai produit à l'écran, une voix-off du pays (règle ci-dessous), 15 à 22 secondes, compréhensibles aussi sans le son.
4. **Publier** : une vidéo par jour au plus par compte. Chaque lien finit par `?s=<nom de la vidéo>`.
5. **Regarder** au bout de 3 jours, puis décider avec le tableau.

### Ce qu'on mesure, sans pistage

- **Vues** : dans TikTok.
- **Paiements ouverts** : chaque clic sur « Acheter » crée une session dans Stripe, même sans achat. Le champ
  `client_reference_id` dit d'où vient la personne (`tiktok1_page`, `tiktok1_app`…).
- **Ventes** : les sessions payées. On sait donc quelle vidéo vend.

### Décider (seuils de départ, à corriger avec les vrais chiffres)

| On voit | On fait |
|---|---|
| Moins de 300 vues sur 3 vidéos | changer l'accroche et la première seconde, garder le produit |
| 3 000 vues au total, aucun paiement ouvert | changer la promesse de la page |
| 10 paiements ouverts, aucune vente | revoir le prix ou ce qui rassure |
| 6 vidéos, 5 000 vues, aucune vente | arrêter, passer au produit suivant |
| Une première vente | 3 vidéos de plus sur la même accroche |
| 5 ventes gratuites | proposer à Youcef une publicité à petit budget |

## La voix-off (décidé par Youcef le 30/12/2026, voix validées le même jour)

**Toutes les vidéos ont une voix-off très naturelle, celle du pays où l'on vend.** Une proposition de vidéo contient donc toujours le texte de la voix.

| Marché | Voix |
|---|---|
| France, Belgique, Suisse | accent de France, français de tous les jours (« t'as », « y a ») ; jamais une voix étrangère qui parle français |
| États-Unis | accent américain courant, anglais parlé (« you're », « gonna ») ; texte récrit pour l'Amérique, pas traduit, prix en dollars |
| Un autre pays | une voix née dans ce pays, et un texte relu par quelqu'un qui y vit |

- **Ton** : quelqu'un qui parle à un ami. Pas de ton de publicité, pas de voix aiguë, 45 à 65 mots.
- **Vrai** : la voix ne dit jamais « j'ai testé » ni « mes clients » : ce serait un faux avis. Elle décrit ce qu'on voit.
- **Fabriquer** : Higgsfield, modèle `seed_audio_1_5`, environ 5 crédits par prise (la consigne compte aussi), 2 prises avec la consigne de `voix.json`. Ne pas prendre les voix
  toutes prêtes de Higgsfield : elles sont surtout anglaises. ElevenLabs a de vraies voix françaises (« Dylan », « Solène »), si le compte a des crédits.
- **Garder la même voix** d'une vidéo à l'autre pour un même produit (le jeune homme pour Veille, la jeune femme pour le Planner Ramadan) : donner la `prise_retenue` de `voix.json` comme échantillon (`audio_references`).
- **Contrôler** : `voix.py` réécoute la prise et s'arrête s'il manque un mot repère. Youcef écoute toujours avant la publication.
- **Dire que c'est une IA** : la légende contient « Voix créée avec l'IA » (à la main, activer aussi « Contenu généré par IA »). TikTok le demande pour un son réaliste fait par IA
  (https://support.tiktok.com/en/using-tiktok/creating-videos/ai-generated-content).

## Grille de choix (chaque critère sur 5, total sur 30)

| Critère | 5 = | 1 = |
|---|---|---|
| Demande | des gens en parlent et en achètent déjà | aucun signe |
| Saison | une date proche oblige à décider | aucune raison d'acheter maintenant |
| Concurrence | peu d'offres en français, ou offres faibles | le même produit existe gratuitement |
| Fabrication | prêt en moins d'une journée | plusieurs jours |
| Prix | 15 € ou plus, crédible | moins de 5 € |
| Se montre en vidéo | on comprend en 3 secondes sans le son | il faut expliquer |

On reprend une **mécanique** qui marche, jamais un texte, un logo ou une image.

## Livraison

Après le paiement, Stripe renvoie vers `sites/<slug>/merci/` et la facture contient le même lien.

- **Application** (Veille) : l'adresse contient une clé ; la page n'en connaît que l'empreinte.
- **Fichier** (planner, budget) : l'adresse contient l'identifiant du fichier Google Drive, partagé par lien.

La clé et l'identifiant ne sont que dans la configuration du lien Stripe, **jamais** dans le dépôt.

## Publier sur TikTok

Depuis le 30/12/2026, la plateforme de publication accepte une vidéo déjà montée, et le robot du PC la publie dans la nuit, vers 3 h.
Chaque vidéo a sa fiche dans `outils/video/<vidéo>/fiche.json` : titre, légende mot pour mot, compte et date. Dans le dépôt `automation` :

```bash
node tools/brain.mjs video film.mp4 fiche.json
```

- Envoyer seulement une vidéo que Youcef a vue et entendue.
- `publish_at` : 14 h la veille du jour voulu. La réponse donne le compte et l'heure : les relire.
- La légende donne l'adresse courte de la page : dans la bio d'un petit compte TikTok, le lien s'affiche mais ne se touche pas.
- Le PC de Youcef doit être allumé la nuit. Contrôler le lendemain que la vidéo est sortie.

## Studio Produits

Application privée de pilotage : https://claude.ai/artifact/Fy6wrjwJhND4dBBZ1WnTtL (lanceur : `sites/studio-produits/`).
Elle a été faite pour les tests Meta : elle servira de nouveau si on lance des publicités.

## Outils (`outils/`)

Tous s'exécutent avec le Playwright préinstallé (`node <script>`), depuis ce dossier :

- `render.js in.html out.pdf` : PDF A4 depuis une page HTML (sources dans `outils/sources/`).
- `ads.html` + `render-ads.js` : visuels statiques 1080×1350 et 1080×1920 + image OG 1200×630
  (créer `outils/out/` avant). Ajouter un produit = ajouter une entrée dans l'objet `C`.
- `video.html` + `render-video.js <p>` : vidéo motion 13 s, 4 scènes (accroche mot à mot / visuel / « Dedans » /
  prix + CTA), images dans `frames-<p>/`, puis :
  `ffmpeg -y -framerate 25 -i frames-<p>/f%04d.jpg -c:v libx264 -pix_fmt yuv420p -crf 23 -movflags +faststart video-9x16.mp4`.
- `shot.js` : captures d'écran des pages.
- `kitabor/` : atelier de la librairie Kitabor (`fabrique.py`, `pages.py`, `couvertures.py`, `identite.py`, `images.js`, `photos/`). Mode d'emploi : `kitabor.md`.
- `video/` : vidéos 1080 × 1920 avec le vrai produit. `filmeur.js` filme une application image par image,
  `<produit>/compo.html` met en scène, `<produit>/sons.py` fabrique les sons avec `sonorites.py` (aucun droit à payer), `monter.js` assemble.
  Ordre : la voix, `voix.py` (repères), `filmer.js` pour une application, puis `monter.js`. C'est la voix qui donne le rythme des images.
  Environ deux minutes par vidéo ; seule la voix se paie. Mode d'emploi en tête de chaque fichier.

# Kitabor : la librairie de livres pratiques

Site : https://demos.bornzstudio.com/kitabor/ (`sites/kitabor/`, hors galerie). Atelier : `outils/kitabor/`.

## L'idée
Des livres courts, en français, pour vendre et gagner du temps. **On voit un livre, on le paie, on le lit.** Rien d'autre à comprendre.

- Kitabor = « kitab » (livre, en arabe) + « or ». Le K du logo est un livre ouvert : le dos, puis les pages qui tournent.
- **Palette : une dominante, un soutien, un accent** (environ 60 / 30 / 10), choisie sur les tendances 2027, jamais à parts égales :
  - aqua `#8fd8da` (d'après « Aqua Splash », couleur Pantone 2027) et sa version claire `#ebf8f8` : les fonds ;
  - bleu lumineux `#1d2ad6` (d'après « Luminous Blue », couleur WGSN × Coloro 2027) et son encre `#0b1147` : livres, titres, logo, textes ;
  - orange `#ff6a2b` (d'après « Energy Orange », même palette WGSN, opposé du bleu) : seulement le bouton principal, les cases à cocher et la
    tranche des livres. Ce qui est orange se touche ou s'ouvre.
  Les codes sont des équivalents choisis à l'œil, pas les valeurs officielles. Ne pas ajouter de quatrième couleur. Une première palette
  noir, bleu et or a été refusée par le propriétaire (« ne mélange pas »). Les couleurs sont définies dans `identite.py` et en tête de `css/site.css`.
- Une collection : toutes les couvertures sont bleues. Chacune porte une seule image gravée en lignes claires, qui dit le sujet
  (un sac, un sceau, une bulle…).
- Titres à l'infinitif et sans jeu de mots : le titre dit ce qu'on apprend. La phrase dessous aussi.
- Première version (Septain, kits de sept jours, animaux) abandonnée : le propriétaire l'a trouvée trop compliquée. Ne pas y revenir.
  Avant d'ajouter une fonction, se demander si un visiteur pressé comprend encore la page en cinq secondes.

## Marché
1. **Europe francophone d'abord** : le même contenu se vend en anglais chez beaucoup d'autres licenciés, bien moins en français.
2. **Algérie en parallèle** : même site, prix en dinars (détecté, modifiable en haut de page), WhatsApp puis BaridiMob ou CCP.
3. Arabe et anglais plus tard, si le français se vend.

Prix de départ, à valider par le propriétaire : 12 € ou 1 500 DA le livre, 39 € ou 4 900 DA les six.

## Ce que la licence Entrepedia interdit (lu en décembre 2026 sur entrepedia.co, à relire avant tout nouveau format)
- Transmettre à un client des droits de revente (PLR, MRR) ou la licence elle-même.
- Recréer l'offre d'Entrepedia, c'est-à-dire vendre l'accès à la bibliothèque.
- Publier un contenu non modifié sur Amazon KDP, revendre le « AI Skill Pack », utiliser le logo d'Entrepedia.
- Permis : modifier, renommer, signer, regrouper, vendre à son prix.

La traduction n'est pas nommée dans la licence. La modification est permise, mais une confirmation écrite du support serait plus sûre.

## Ajouter un livre (à chaque nouveauté intéressante)
1. Copier le dossier privé du Drive « Kitabor — livres et accès (privé) » dans un dossier **hors du dépôt**.
2. Écrire `<livre>.md` sur le modèle des autres : sept chapitres, 3 000 à 4 000 mots, un exemple suivi, des chiffres recalculés. Adapter à la
   France et à l'Algérie, enlever ce qui dépend d'un menu ou d'un tarif de logiciel.
3. Ajouter le livre dans `catalogue.json` (`slug`, `annonce`, `gravure`, `lignes` de la couverture) et son slug dans `stripe`.
   Dessiner la gravure dans `couvertures.py`. Le nombre de livres écrit sur le site suit tout seul ; le prix du lot (`tout`, `separes`) est à revoir.
4. `python3 -m http.server 8123 -d sites` à la racine, puis dans `outils/kitabor/` : `python3 couvertures.py`, `node images.js couvertures livres`,
   `python3 fabrique.py <dossier des livres>`, `node images.js etagere og`. Relire le PDF en entier.
5. Remettre `<livre>.md`, `cles.json` et le PDF dans le Drive.

`scene.js` (étagère et livres en 3D) : après une modification, `./assembler.sh <dossier avec three et esbuild>`.

## Vendre et livrer
- Tant que `stripe` est vide dans `catalogue.json`, « Acheter » ouvre WhatsApp avec un message prêt. Les réponses à envoyer, avec le lien de
  chaque livre, sont dans le Drive (« Messages de livraison »).
- Avec Stripe : un lien de paiement par livre et un pour le lot, redirection vers `…/kitabor/telecharger/?c=<code>`. L'URL du lien de paiement va dans
  `catalogue.json` (elle est publique), **le code jamais**. Puis `python3 fabrique.py <dossier> --pages`.
- Un code par offre, donc partageable. Pour en changer : effacer l'offre dans `cles.json`, refabriquer, mettre à jour Stripe et le Drive. Les anciens
  acheteurs devront recevoir le nouveau lien.
- Les fichiers dans `sites/kitabor/data/` sont chiffrés : le dépôt est public, les livres ne le sont pas.
- TVA : vendre un produit numérique à un particulier de l'Union européenne depuis le Royaume-Uni relève du guichet OSS dès la première vente.
  À régler avec le comptable avant de pousser la publicité.

## À faire par le propriétaire
- [ ] Relire les six livres (PDF dans le Drive).
- [ ] Valider les prix, puis la création des liens Stripe.
- [ ] Vérifier « Kitabor » à l'INPI, à l'UKIPO et à l'INAPI avant de déposer. Aucune marque trouvée par recherche web, ce n'est pas une vérification juridique.
- [ ] Acheter un domaine. Le 24/12/2026, kitabor.com, kitabor.fr, kitabor.app et kitabor.store semblaient libres.

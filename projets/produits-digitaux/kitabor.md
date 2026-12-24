# Kitabor : la librairie de livres pratiques

Site : https://demos.bornzstudio.com/kitabor/ (`sites/kitabor/`, hors galerie). Atelier : `outils/kitabor/`.

## L'idée
Des livres courts, en français, pour vendre et gagner du temps. **On voit un livre, on le paie, on le lit.** Rien d'autre à comprendre.

- Kitabor = « kitab » (livre, en arabe) + « or ». Le K du logo est un livre ouvert : le dos, puis les pages qui tournent.
- **Des photos, pas de 3D.** Chaque couverture est une image photoréaliste qui montre ce que le livre apporte, sous une bande de verre givré qui
  porte le titre. Le propriétaire a refusé la 3D et les dessins : ne remettre ni livre en volume, ni gravure, ni rendu de synthèse.
  Scènes et consignes : `outils/kitabor/photos/LISEZ-MOI.md`.
- **Thème : verre glacé.** Des plaques de verre dépoli (`.verre` dans `css/site.css`) posées sur de vraies photos. Dans les PDF, la photo du livre est
  givrée au chapitre 1 et devient nette au chapitre 7.
- **Trois couleurs, pas une de plus** : glace `#e0edf7` (fonds, verre), bleu `#163fb8` (titres, logo ; encre `#0c1e4f` pour le texte) et orange
  `#ff6a1f` (le bouton à toucher, et l'objet de chaque photo). Bleu lumineux et orange viennent de la palette WGSN × Coloro 2027 ; codes choisis à l'œil,
  accordés aux photos. Refusés par le propriétaire : noir, bleu et or à parts égales, puis l'aqua avec les livres en 3D.
  Les couleurs sont définies dans `identite.py` et en tête de `css/site.css`.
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
3. Ajouter le livre dans `catalogue.json` (`slug`, `haut` : pixels coupés en haut de la photo, `annonce`, `lignes` de la couverture) et son slug dans `stripe`.
   Mettre sa photo (1664 × 2496) dans `outils/kitabor/photos/<slug>.webp`. Le nombre de livres écrit sur le site suit tout seul ; le prix du lot (`tout`, `separes`) est à revoir.
4. `python3 -m http.server 8123 -d sites` à la racine, puis dans `outils/kitabor/` : `python3 couvertures.py`,
   `python3 fabrique.py <dossier des livres>`, `node images.js og`. Relire le PDF en entier.
5. Remettre `<livre>.md`, `cles.json` et le PDF dans le Drive.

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

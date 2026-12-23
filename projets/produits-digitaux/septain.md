# Septain — la plateforme des kits de sept jours

Site : https://demos.bornzstudio.com/septain/ (`sites/septain/`, hors galerie). Atelier : `outils/septain/`.

## L'idée
Le propriétaire a une licence à vie Entrepedia : environ 1 200 livres, cours et modèles en anglais, et de nouvelles sorties
régulières. Les mêmes fichiers sont vendus en anglais par beaucoup d'autres licenciés. Revendre les fichiers tels quels,
c'est donc se battre sur le prix. Septain vend autre chose : **un problème, sept jours, un kit, en français**.

- Un septain est une strophe de sept vers. Chaque jour a son vers ; les sept forment la strophe qui résume le kit.
- Chaque problème est un animal coupé en sept bandes (livre méli-mélo). Un jour fini = une bande remise en place.
- Logo : sept barres (les vers) qui dessinent une tête. Les yeux regardent le nom. Fichiers dans `sites/septain/img/` :
  `logo.svg`, `logo-clair.svg`, `logo-couleurs.svg`, `symbole*.svg`, `icone*.svg`. Ne jamais employer le logo d'Entrepedia.

## Marché
1. **Europe francophone d'abord** : paiement par carte déjà en place chez BORNZ LTD, moins de concurrence qu'en anglais.
2. **Algérie en parallèle** : même site, prix en dinars, WhatsApp puis BaridiMob ou CCP.
3. Anglais et arabe plus tard, si le français se vend.

Prix de départ, à valider par le propriétaire : 19 € ou 2 900 DA le kit, 39 € ou 5 900 DA les trois.

## Ce que la licence interdit (lu en décembre 2026 sur entrepedia.co, à relire avant tout nouveau format)
- Transmettre à un client des droits de revente (PLR, MRR) ou la licence elle-même.
- Recréer l'offre d'Entrepedia, c'est-à-dire vendre l'accès à la bibliothèque.
- Publier un contenu non modifié sur Amazon KDP, revendre le « AI Skill Pack ».
- Permis : modifier, renommer, signer, regrouper, vendre à son prix, vendre par abonnement.

La traduction n'est pas nommée dans la licence. La modification est permise, mais une confirmation écrite du support serait plus sûre.

## Ajouter un kit (les quatre suivants sont déjà annoncés : taupe, souris, éléphant, renard)
1. Récupérer le dossier privé du Drive « Septain — sources et clés (privé) » dans un dossier **hors du dépôt**.
2. Lire la source (modules 04, 02, 05, 03 de « Bornz AI - The AI Office Kit » pour les quatre annoncés, sinon un thème des nouveautés).
3. Écrire `<kit>.md` sur le modèle des autres : sept jours, 4 000 mots environ, un exemple suivi, des chiffres recalculés, un vers par jour
   (rimes ABABCCB). Adapter à la France et à l'Algérie, enlever ce qui dépend d'un menu ou d'un tarif de logiciel.
4. Dans `catalogue.json`, remplacer `titre` et `annonce` du problème par `"kit": "<slug>"` et ajouter le slug dans `stripe`.
5. `python3 fabrique.py <sources>` puis `node images.js`. Relire le PDF en entier. Changer `NOM` dans `sw.js` si un fichier de base change.
   L'offre `trio` contient tous les kits parus : revoir son nom, son prix et les textes « trois kits » à partir du quatrième.
6. Remettre `<kit>.md` et `cles.json` à jour dans le Drive. Après sept kits : ouvrir une deuxième strophe avec sept autres animaux.

## Vendre et livrer
- Tant que `stripe` est vide dans `catalogue.json`, « Commander » ouvre WhatsApp avec un message prêt. Les réponses à envoyer, avec les
  liens d'accès, sont dans le Drive (« Messages de livraison »).
- Avec Stripe : un lien de paiement par offre, redirection vers `https://demos.bornzstudio.com/septain/lire/?c=<clé de l'offre>`. L'URL du
  lien de paiement va dans `catalogue.json` (elle est publique), **la clé jamais**. Puis `python3 fabrique.py <sources> --pages`.
- Une clé par offre, donc partageable. Pour en changer : effacer l'offre dans `cles.json`, refabriquer, mettre à jour Stripe et le Drive.
  Les acheteurs déjà entrés gardent leur accès sur leurs appareils.
- TVA : vendre un produit numérique à un particulier de l'Union européenne depuis le Royaume-Uni relève du guichet OSS dès la première vente.
  À régler avec le comptable avant de pousser la publicité.

## À faire par le propriétaire
- [ ] Relire les trois kits (PDF dans le Drive).
- [ ] Valider les prix, puis la création des liens Stripe.
- [ ] Vérifier « Septain » à l'INPI, à l'UKIPO et à l'INAPI avant de déposer. Aucune marque trouvée par recherche web, ce n'est pas une vérification juridique.
- [ ] Acheter un domaine. Le 23/12/2026, septain.fr, septain.co et septain.app semblaient libres ; septain.com est pris.

# Lotika · pilote B2B à Alger

Lotika permet de vendre des emballages à partir du stock d’un partenaire. Le projet comprend le catalogue mobile, la réservation, les documents imprimables et le bureau commercial. L’assortiment, les photographies d’illustration, les prix, le transport et les quantités sont simulés.

## Démarrer le pilote partagé

Node.js 24 recommandé. Depuis la racine du dépôt, utiliser Bash et exécuter les commandes suivantes. Le mot de passe commercial doit contenir au moins 12 caractères. Le serveur utilise SQLite intégré et les fichiers statiques du dépôt.

```bash
cd projets/lotika
read -rsp 'Mot de passe commercial : ' LOTIKA_ADMIN_PASSWORD
echo
export LOTIKA_ADMIN_PASSWORD
npm start
```

Le serveur écoute par défaut sur le port 3100 de la machine. La boutique se trouve sur la route `/` et le bureau sur `/commercial.html`. Le paramètre `DATA_DIR` choisit le répertoire privé persistant de la base (par défaut `projets/lotika/data/`). Les variables `HOST` et `PORT` choisissent l’interface et le port. Pour un aperçu cloud, utiliser `HOST=0.0.0.0 PORT=3100 npm start` et configurer le port HTTP 3100 dans l’environnement. Prévoir HTTPS et `COOKIE_SECURE=1` pour une installation accessible sur Internet.

Le site statique `sites/lotika/` peut aussi être servi seul pour une démonstration sur un appareil. Dans ce mode, les commandes fictives sont conservées dans le navigateur. Dans la démo publique, la confirmation, les changements de stock et la facturation se testent dans le même navigateur. Le serveur Node partage ces opérations entre appareils. Les clients retrouvent leurs demandes sur le même navigateur ou via un lien privé transmis par le commercial.

## Tester un cycle

1. Choisir la barquette BAR-750. Le fardeau contient 150 pièces à 3 150 DA HT. Une palette contient 24 fardeaux, soit 3 600 pièces à 70 560 DA HT. Les prix unitaires correspondants sont 21 DA et 19,60 DA.
2. Commander une palette avec des coordonnées fictives. Le retrait est gratuit et la livraison pilote sur Alger vaut 800 DA HT. La demande produit une pro forma et réserve 24 fardeaux dans SQLite.
3. Ouvrir le bureau commercial. Vérifier les coordonnées, appeler l’acheteur, puis confirmer. La facture reçoit un numéro distinct et garde les lignes, les prix, la TVA et l’émetteur de la demande.
4. Imprimer la facture ou l’enregistrer en PDF. Le bouton de lien privé donne accès au suivi et au document sur un autre appareil. Transmettre ce lien uniquement à l’acheteur. Le navigateur conserve les favoris, le panier et les accès de suivi sur l’appareil.
5. Passer la commande en expédiée puis en livrée. Une annulation avant expédition libère une fois les fardeaux réservés. Le client peut reprendre les articles d’une commande dans son panier, aux tarifs actuels.
6. Lancer les tests depuis `projets/lotika` avec `npm test`. Ils utilisent une base temporaire indépendante des données du pilote.

## Brancher le stock du fournisseur

Commencer par convenir des références, unités, comptages et heures de relevé avec Solution Pro Emballage. Un fardeau est l’unité de stock, même quand le produit est vendu à la palette. Pour SAC-100, l’unité interne au fardeau est un rouleau.

Le bureau accepte un fichier CSV UTF-8 ou du texte collé avec cette structure exacte. Le stock physique correspond aux fardeaux présents au dépôt, réservations Lotika incluses et commandes **déjà expédiées exclues**. Faire le relevé et l’import au même point de coupe que les mouvements du dépôt. Un écart entre les deux heures demande un rapprochement avant import.

```csv
sku;stock;packPrice;palletPrice
BAR-750;82;3150;70560
GOB-330;54;6800;102400
```

Un import recalcule le disponible après déduction des réservations en cours, modifie les prix des demandes futures et laisse les références absentes intactes. Une ligne invalide annule tout l’import. Les prix sont des DA HT entiers. Le pilote utilise un fournisseur et ses relevés de stock. La synchronisation automatique avec son logiciel dépendra de son format d’export, de ses identifiants produits et de la fréquence autorisée.

Pour élargir l’assortiment, ajouter les nouvelles références dans `sites/lotika/catalog.json` et leurs visuels numérotés dans `assets`. Le serveur insère les nouveaux SKU au démarrage. Les familles sont affichées à partir des données. Les articles existants conservent les soldes et tarifs de la base.

## Avant les premières ventes réelles

- Confirmer avec le fournisseur les références effectives, les visuels, les dimensions, les unités, le minimum de commande, les prix et la responsabilité en cas d’écart de stock.
- Compléter l’identité de l’émetteur et le taux de TVA dans le bureau commercial avant la saisie des commandes. Le pilote applique un taux commun aux articles et au transport. Faire valider par le comptable mentions, séquence, catégories fiscales, traitement des annulations et éventuels avoirs. Les documents portent une mention pilote.
- Valider la zone desservie, le prix réel de livraison, le mode d’encaissement et les retours. Le pilote prévoit un appel et une livraison organisés par l’équipe. Il ne prélève aucun paiement.
- Installer le serveur sous HTTPS avec stockage persistant et sauvegardes SQLite cohérentes, secret commercial protégé, coordonnées de contact et information des clients sur l’usage et la durée de conservation de leurs données. Les fichiers publics et le dépôt Git ne doivent contenir aucune donnée client.
- Vérifier le nom auprès de l’INAPI, les domaines et les identifiants sociaux avant achat média.


## Youcef Demo et application installable

La boutique, l’espace acheteur, le bureau commercial et l’audit SEO sont disponibles respectivement sur les routes `/lotika/`, `/lotika/espace/`, `/lotika/admin/` et `/lotika/analyse-seo.html`. GitHub Pages sert le mode `demo` de `runtime.json`. Les commandes, les tarifs et les réservations sont enregistrés ensemble dans IndexedDB sur cet appareil. Les six commandes initiales sont des exemples fictifs. Le serveur Node sert explicitement le mode `server` avec identifiants commerciaux et SQLite. Une erreur du serveur ne convertit pas une commande réelle en simulation.

Le catalogue comprend des pages HTML individuelles pour quatre familles et neuf références. Après une modification de leur contenu, exécuter `node pages.mjs` depuis `projets/lotika`. Le vérificateur SEO relit les pages servies. Le manifeste et le service worker prennent en charge l’installation et la consultation hors connexion de la démo après le premier chargement. Sur un navigateur compatible, installer depuis le menu du navigateur ou le bouton proposé dans l’espace pro. Les commandes de démonstration restent sur l’appareil.

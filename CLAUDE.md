# Dépôt `demos` — sites de démonstration pour prospects

Chaque démo est un site vitrine statique, montré à un prospect (souvent avant qu'il achète son nom de domaine)
ou publié sur LinkedIn. Les démos sont publiées par **GitHub Pages** : pousser sur `main` suffit à mettre en ligne
(1 à 2 minutes, workflow `.github/workflows/pages.yml`). Aucun serveur, aucun autre hébergeur pour les démos.

> **Dépôt public** : tout ce qui est ici est visible par tous. Jamais de clé d'API, de mot de passe, de données
> de clients réels dans le dépôt.

## Règles de travail

- Travailler directement sur `main` et pousser (`git push origin main`). Pas de branche par démo.
- Une démo = un dossier `sites/<slug>/` avec son `index.html`. Le slug est en minuscules,
  sans accents, avec des tirets : `agence-immo-oran`, `cafe-el-bahdja`.
- Adresse publique : `https://demos.bornzstudio.com/<slug>/`. Les balises `canonical`, `og:url` et `og:image` utilisent
  `https://demos.bornzstudio.com/`.
- Chemins **relatifs** uniquement dans une démo (`./style.css`, `img/photo.webp`), jamais `/style.css` :
  la démo vit dans un sous-dossier.
- Démos 100 % statiques : pas de code serveur, pas de clé secrète dans le navigateur. GitHub Pages n'envoie pas
  d'en-têtes personnalisés : une politique de sécurité se met dans la page (`<meta http-equiv="Content-Security-Policy">`).
- Fichiers de moins de 100 Mo (limite de GitHub) ; site publié sous 1 Go.
- Aucune dépendance de build : HTML, CSS et JS. Les librairies se chargent depuis
  `cdn.jsdelivr.net` avec une version fixée, ou sont copiées dans le dossier de la démo.
- Ajouter l'entrée de la démo dans `sites/demos.json` :
  `{ "slug", "title", "sector", "city", "color", "public" }`.
  `public: false` garde la démo hors de la galerie d'accueil (lien partagé en privé).
- Pas de faux avis, de faux chiffres ni de faux logos de clients : les contenus d'exemple sont
  présentés comme tels.
- `sites/404.html` : page des liens cassés ; elle renvoie aussi les anciens liens `/hooked-academy/…` vers
  https://hooked-academy.tech.
- Démos retirées : dans `hors-ligne/` (jamais publié).
- Brouillons et documents de formations pour Hooked Academy : dans `formations/<slug>/` (jamais publié).
  Ex. `formations/sites-et-apps/` : aide-mémoire, recherches, scripts de tournage et modèles de la Formation Sites & Apps,
  dont les leçons vivent dans `sites/hooked-academy/data/programme-dev-*.js` (formation `dev`, leçons `dv…`).
- Code serveur d'un projet client (hors démo) : dans `projets/<client>/` (jamais publié, ne tourne pas sur le VPS).
  Ex. `projets/maxi-gastro/` : moteur Node de synchro fournisseurs → Shopify, tests avec `npm test`.
  Ex. `projets/referini/` : serveur de l'application Référini (contacts en commun), étude de marché et stratégie, tests avec `npm test`.
  Ex. `projets/batima/` : serveur de la plateforme de cours vidéo Batima (`sites/batima/`) : comptes, envoi et conversion des vidéos (ffmpeg), relecture, paiement Chargily et Stripe,
  paie des formateurs à la minute, tests avec `npm test`. Les prix et les parts ne sont que dans `sites/batima/js/regles.js`. Les cours sont tournés par de vrais formateurs : jamais de cours fait par une IA.
  Ex. `projets/filmini/` : serveur de Filmini (`sites/filmini/`, ancien nom Dawi : `sites/dawi/` ne fait que rediriger), images et vidéos de produits par IA (OpenRouter, fal.ai en secours) :
  comptes, crédits, contrôle produit, Chargily et Stripe, codes de recharge, installation (`deploiement/installer.sh`), tests avec `npm test`.
  Jamais d'avatar, de visage, de 3D ni de produit dessiné : seulement de vraies photos et vidéos libres de droits (licences dans `projets/filmini/PHOTOS.md`,
  recettes dans `js/medias.js`), dites comme telles. `js/exemples.js` ne contient que de vraies générations, qui prennent leur place.
  Design : panneaux de verre (`.verre`, `.fume` dans `css/theme.css`) sur un fond de couleurs vivant (`js/ambiance.js`), qui prend les teintes de la photo du produit.
  Ex. `projets/ca-tourne/` : documentation et tests (`npm test`) de l'application vidéo `sites/ca-tourne/`, qui n'a pas de serveur.
  Ex. `projets/client-difficile/` : serveur de Client Difficile (`sites/client-difficile/`), 24 clients simulés qui contrôlent les agents IA des entreprises (OpenRouter, Stripe) :
  comptes, contrôles, suivi de chaque semaine, étude de marché et plan de vente (`docs/`), installation (`deploiement/installer.sh`), tests avec `npm test`.
  Les prix ne se changent que dans `js/offres.js` (la page d'accueil les répète, un test le vérifie). Un avis « raté » cite toujours l'agent mot pour mot ; les deux rapports
  d'exemple (`data/`) sont de vraies conversations d'un agent d'essai : ne pas les retoucher.
  Ex. `projets/zidli/` : serveur de Zidli (`sites/zidli/`), la carte de magasin qui amène des clients (amis, voisins, deuxième visite, absents) :
  comptes, équipe, notifications, Apple Wallet et Google Wallet, API des sites de vente (`api.mjs`, documentée dans `sites/zidli/developpeurs/`), Chargily, Stripe et codes vendus
  en espèces, étude de marché, comparaison avec Fidelix et plan de vente (`docs/`), installation (`deploiement/installer.sh`), tests avec `npm test`.
  Le moteur (`sites/zidli/js/moteur.js`, `actions.js`) sert à la démonstration et au serveur : ne pas l'écrire deux fois. Les prix ne sont que dans `js/offres.js`.
  Jamais de tirage au sort, de cadeau contre un avis ni de chiffre promis ; l'exemple (`js/exemple.js`) est inventé et le dit.
  Ex. `projets/chhal/` : serveur de Chhal (`sites/chhal/`), l'application algérienne des prix et des économies (« j'ai 2 000 DA, chhal yekfini ? ») :
  relevé des prix officiels (`releve/`), prix et promos partagés, commerçants vérifiés, lecture d'affiches (OpenRouter), étude de marché et lancement (`docs/`),
  installation (`deploiement/installer.sh`), tests avec `npm test`. `sites/chhal/data/prix.json` est écrit deux fois par jour par `.github/workflows/prix-chhal.yml` :
  ne pas le modifier à la main. `index.html` et `ar/index.html` sont générés par `outils/pages.mjs`. Chaque prix montré a une source et une date ;
  pas de collecte automatique sur Facebook ; une promo est jugée contre le marché, même celle d'un commerçant qui paie.
  Ex. `projets/produits-digitaux/` (chaque vidéo a une voix-off naturelle du pays où l'on vend, voir README) : méthode, pipeline (`pipeline.json`) et outils de production des boutiques de produits
  numériques (`sites/kit-campus-france/`, `sites/planner-ramadan/`, `sites/budget-2027/`, `sites/cette-nuit-la/`).
  `sites/cette-nuit-la/` : les clés de déblocage ne sont que dans Stripe ; `index.html` et `en/index.html` sont générés par
  `projets/produits-digitaux/outils/cette-nuit-la/pages.py`.
  `sites/kitabor/` : boutique de livres numériques ; pages, images et fichiers chiffrés générés par
  `projets/produits-digitaux/outils/kitabor/` (`couvertures.py`, `fabrique.py`, `images.js`) ; les textes payants et les clés restent
  dans le Drive du propriétaire, jamais dans le dépôt (voir `projets/produits-digitaux/kitabor.md`).
  `sites/veille/` : Veille, suivi des abonnements, vendu 19 € une seule fois par Stripe (France, Belgique, Suisse). `index.html` est la page de vente, `app/` l'application,
  `merci/` la page qui débloque après le paiement. La clé n'est que dans Stripe ; `app/js/acces.js` n'en garde que l'empreinte et le prix affiché. Changer `VERSION` dans `app/sw.js`
  à chaque modification de l'application. Aucun faux avis, aucun chiffre sans source.
  `sites/audit/` : adresse courte de l'audit de site payant ; elle ne fait que renvoyer vers la plateforme Brain & Co (dépôt `Automation`,
  `server/src/audit/`). Ne pas la supprimer : les publications y renvoient.

## Hooked Academy (à part)

`sites/hooked-academy/` n'est pas publié par GitHub Pages : la formation a son propre site, https://hooked-academy.tech,
servi par le VPS Hostinger avec son serveur (`server/index.mjs`, `server/plateforme.js`, voir README et
DEPLOIEMENT-VPS.md). Le VPS récupère `main` toutes les 5 minutes. Une erreur dans `server/` met Hooked Academy
hors ligne : tester avec `node server/index.mjs` avant de pousser.
Hooked Lab n'est pas encore ouvert : il est masqué partout (interrupteur `data/hooked-lab.js`, `LAB = false`) ; ne pas
le mentionner dans les nouveaux contenus tant que l'interrupteur est éteint.

## Qualité attendue

- Mobile d'abord : la plupart des visiteurs arrivent depuis LinkedIn, Instagram ou WhatsApp.
- Français par défaut ; arabe (RTL) et anglais si le prospect le demande.
- Balises `<title>`, `description` et Open Graph renseignées : le lien partagé doit afficher un aperçu.
- Respecter `prefers-reduced-motion`.

## Tester en local

```bash
python3 -m http.server 8000 -d sites
```

puis ouvrir http://localhost:8000/<slug>/ (Hooked Academy : `node server/index.mjs`, puis http://localhost:3000/).

# demos

Sites de démonstration pour prospects : un dossier par démo dans `sites/`, publié par GitHub Pages.

En ligne sur **https://demos.bornzstudio.com** :

| Adresse | Contenu |
|---|---|
| `/` | Galerie des démos marquées `public` dans `sites/demos.json` |
| `/<slug>/` | La démo du dossier `sites/<slug>/` |
| `/hooked-academy/…` | Renvoie vers https://hooked-academy.tech (la formation a son propre site) |

## Ajouter une démo

1. Créer `sites/<slug>/index.html` (et ses fichiers, avec des chemins relatifs).
2. Ajouter l'entrée dans `sites/demos.json` (`"public": false` pour un lien envoyé en privé).
3. Pousser sur `main` : la démo est en ligne une à deux minutes plus tard sur
   `https://demos.bornzstudio.com/<slug>/` (suivi dans l'onglet **Actions** → « Publier les démos »).

Les consignes détaillées sont dans `CLAUDE.md`.

## Réglage de GitHub Pages (une seule fois)

1. **Settings → Pages** : **Source : GitHub Actions**.
2. Même page : **Custom domain** : `demos.bornzstudio.com` → **Save**, puis cocher **Enforce HTTPS** quand GitHub
   le propose (le certificat arrive en quelques minutes).
3. DNS de `bornzstudio.com` : un enregistrement `CNAME` nommé `demos` vers `youcef4000.github.io`, sans proxy
   (déjà en place).

Le dépôt doit rester **public** : avec le plan GitHub gratuit, un dépôt privé ne peut pas être publié.

## Discount Horeca — nouvelle boutique (`sites/discount-horeca/`)

Proposition de refonte de https://www.discounthoreca.be (HF Concept SRL, showroom à Sint-Pieters-Leeuw), sur le thème de
la démo grossiste CHR : 9 univers (dont « Friterie & snack ») et 60 catégories avec photos, prix **HTVA et TVAC**,
promotions et économie, bonnes affaires et modèles d’exposition, packs d’ouverture et simulateur de budget, commande
**sans compte** ou avec un compte pro (numéro d’entreprise BCE contrôlé, TVA calculée), comptes revendeurs validés avec
remise, livraison en Belgique gratuite dès 1 200 € HTVA, retrait au showroom, installation sur devis, paiement
Bancontact / Payconiq / carte / virement / acompte de 30 % (simulés), devis PDF, suivi de commande, bouton WhatsApp.
Espace admin (`/discount-horeca/admin/`) : produits, promotions, catégories, commandes, clients, devis, réglages.
**Version Premium** : boutique en français, néerlandais et anglais (`#/nl/…`, `#/en/…`, hreflang), facture Peppol
(fichier UBL 2.1 / Peppol BIS Billing 3.0, envoi simulé), fournisseurs (règles et synchronisation simulée des prix et
stocks, journal), « SEO et langues » (contrôles calculés sur le catalogue, mots-clés cibles, plan de trois mois) et
traductions relues fiche par fiche dans l’éditeur de produit.
Analyse du site actuel : `/discount-horeca/analyse-seo.html`. Lien privé : https://demos.bornzstudio.com/discount-horeca/

- **Réel** (relevé public du 21/11/2026, 1 355 produits, 214 catégories) : 325 produits de la démo avec noms (casse et
  fautes corrigées), références, marques, prix HTVA, prix avant promotion, stocks, descriptions, caractéristiques et
  photos ; coordonnées, horaires et conditions de vente (franco, acompte, garantie) publiés sur le site.
- **Exemples** : clients, commandes, devis, 6 modèles d’exposition (`-EXPO`), remise revendeur (10 %), frais de
  livraison sous le franco (65 € HTVA). Photos d’ambiance : illustrations générées, à remplacer par le showroom.
- Textes éditoriaux et SEO : `sites/discount-horeca/js/univers.js`. Logo redessiné (texte vectorisé) : `img/logo.svg`.
- Rafraîchir le catalogue : `python3 tools/discount-horeca/scrape.py /tmp/dh` puis
  `python3 tools/discount-horeca/generer.py /tmp/dh sites/discount-horeca`.
- Langues : textes d’interface dans `tools/discount-horeca/textes_ui.py` (clés : `cles_ui.json`), gammes, catégories et
  FAQ dans `textes_contenu.py`, puis `python3 tools/discount-horeca/i18n_ui.py` écrit `js/i18n-nl.js` et `js/i18n-en.js`.
  Fiches produits : `traduire.py` (traduction automatique locale, noms traduits à la main dans `noms_traduits.py`)
  écrit `js/catalogue-nl.js` et `js/catalogue-en.js` ; la boutique signale ces fiches tant qu’elles ne sont pas relues.

## Stockinox — plateforme de vente en gros (`sites/grossiste-chr/`)

Site B2B d’un grossiste en matériel CHR qui vend **aux revendeurs** (grossistes, magasins,
e-commerçants, cuisinistes, export), dans le style de FourniResto : univers avec pastille, compteurs et photo
d'ambiance, sous-catégories numérotées avec image, catalogue, fiches, barre d'onglets mobile, animations au défilement.
Prix revendeur réservés aux comptes validés ; prix public conseillé (PPC) et marge sur chaque fiche ; colisage par lot,
prix dégressifs (3 lots, palette), niveaux revendeurs (Silver, Gold, Distributeur), minimum de commande, franco,
livraison directe chez le client final sous étiquette neutre, devis volume / conteneur, commande rapide par référence,
export du catalogue en CSV pour le site du revendeur, suivi de commande. Espace admin (`/grossiste-chr/admin/`) :
produits (PPC, prix revendeur, colisage, palette, arrivage, photos), catégories, commandes et statuts, validation des
revendeurs et niveau, devis, réglages. Analyse SEO : `/grossiste-chr/analyse-seo.html`.
Lien privé : https://demos.bornzstudio.com/grossiste-chr/

Nom « Stockinox », logo, adresse, téléphone et e-mail sont **fictifs** (`img/logo.svg`, réglages dans l’admin) :
la démo ne montre ni le nom ni les coordonnées du client.

- **Réel** (relevé public sur le site du client le 15/11/2026) : 129 produits, références, marques, prix publics HT,
  stocks, délais, fiches et photos.
- **Exemples** : remise revendeur (30 % du PPC), colisage, palettes, arrivages, paliers, niveaux, minimum, franco,
  articles « second choix », revendeurs, commandes et devis (présentés comme tels). Photos d'ambiance des univers :
  illustrations générées par ordinateur, à remplacer par des photos du showroom et de l'entrepôt.
- Tout reste dans le navigateur (localStorage) : l'admin et la boutique ouverts dans le même navigateur se répondent.
  La vraie version demande un serveur (base de données, comptes, paiement, e-mails) et de vraies adresses par page.
- Textes éditoriaux et SEO des univers : `sites/grossiste-chr/js/univers.js`.
- Rafraîchir le catalogue : `python3 tools/grossiste-chr/scrape.py /tmp/mcf` puis
  `python3 tools/grossiste-chr/generer.py /tmp/mcf sites/grossiste-chr`.

## Référini — trouver quelqu'un par un contact en commun (`sites/referini/`, `projets/referini/`)

Application installable (PWA), en français et en arabe : on cherche un métier, elle montre les personnes disponibles avec
qui on a un contact en commun, et ce que ce contact en dit. Nom, logo (les deux « i » sont deux personnes, le point
au-dessus du « n » leur contact commun) et identité créés pour la démo. Lien privé : https://demos.bornzstudio.com/referini/

- **Application** (`app/`) : 57 métiers cherchés en français, en arabe ou en darija, 69 wilayas, fil « vous, votre contact, la personne »,
  avis demandé au contact par WhatsApp, demandes, équipe avec travaux réguliers et rappels, carte à partager que chaque contact peut
  recommander, contacts ajoutés par le sélecteur du téléphone, un fichier `.vcf` ou à la main. Tout reste dans le téléphone (`localStorage`).
- **Site** : `python3 tools/referini/site.py` écrit les pages en français et en arabe. Aperçu de partage : `tools/referini/apercu.html`.
- **Pilotage** (`pilotage/`) : tableau de bord, et calcul du nombre d'inscrits nécessaires pour lancer une commune.
- **Réel** : les chiffres de l'ONS, avec leur source. **Exemples** : toutes les personnes de la recherche et les chiffres du pilotage.
- **Version complète** : le serveur est écrit et testé dans `projets/referini/` (`npm test`), mais il n'est pas déployé. Étude de
  marché, stratégie et liste avant ouverture dans `projets/referini/docs/`.
- Après une modification de l'application, changer `VERSION` dans `app/sw.js`.

## Sarraf — carnet du cambiste (`sites/sarraf/`)

Application installable (PWA) : après chaque appel, un mémo (vocal ou écrit) devient une fiche à vérifier — sommes,
taux, par qui, à qui, bénéfice net, reste à régler — dans plusieurs pays et plusieurs monnaies. Tout reste dans le
téléphone (IndexedDB), sans serveur : un mémo écrit remplit la fiche tout seul, un mémo vocal se réécoute pour la
remplir. Sauvegarde et export Excel depuis **Réglages**. Lien privé : https://demos.bornzstudio.com/sarraf/

## Veille — les abonnements, sous bonne veille (`sites/veille/`)

Application installable (PWA), conçue comme un produit : elle retrouve les abonnements d'une personne, même ceux qu'elle
a oubliés, et la prévient avant chaque prélèvement, avec « Je garde » ou « Résilier » dans l'alerte.
Nom, logo (l'anneau du cycle, le point juste avant qu'il se referme, la lune presque pleine) et identité créés pour la démo.
Lien privé : https://demos.bornzstudio.com/veille/

- **Radar** (onboarding) : on ne demande pas de se souvenir, on fait reconnaître. Cartes à glisser (oui / non /
  « je ne sais plus »), puis relevé bancaire CSV analysé dans le navigateur (prélèvements qui reviennent, hausses de prix),
  SMS ou e-mail collé, liens directs vers les abonnements App Store et Google Play, recherche Gmail prête.
  « Je ne sais plus » devient une liste « à vérifier », avec une recherche Gmail par service.
- **Ciel** : les 30 prochains jours en orbite ; chaque abonnement est une lune qui se remplit jusqu'au prélèvement.
  « À décider » (garder, résilier, redemander demain), essais gratuits, conseils calculés (hausse de prix, fin de mois
  serrée avant la paie, mode rotation des plateformes vidéo, coût par utilisation, annuel qui arrive, frais partagés).
- **Alertes sans serveur** : notifications avec boutons (à l'ouverture, et en arrière-plan sur Android quand l'appli est
  installée, via `periodicsync` et un calendrier écrit dans le cache) ; fichier agenda `.ics` avec rappels (J-3 et la
  veille par défaut, 2 semaines avant pour un annuel) qui sonnent même appli fermée.
- Ajout par phrase libre (« netflix 13,49 le 5 », « essai canva 30 jours », « youtube famille 25,99 partagé à 4 »),
  résiliation guidée (page du compte, modèle d'e-mail), tri du mois, calendrier, sauvegarde JSON, mode nuit, hors-ligne.
- **Réel** : rien (aucun client). **Exemples** : le profil « Léa » et le relevé d'exemple sont fictifs ; les prix du
  catalogue (`js/catalogue.js`) sont des prix courants indicatifs, à vérifier avant un lancement.
- **Version complète** (affichée comme telle dans l'appli) : connexion bancaire DSP2 via un agrégateur, lecture des reçus
  de la boîte mail, alertes e-mail / WhatsApp / SMS, comptes et synchronisation. Tout le reste tourne déjà sans serveur
  (données dans `localStorage`).

## Benna, la cuisine pas à pas (`sites/benna/`)

Application installable (PWA), en français, en arabe et en anglais : 170 recettes d'Algérie et du monde. Tout reste dans
le téléphone, sans serveur. Lien privé : https://demos.bornzstudio.com/benna/

- **Choisir** : un plat du jour sous la cloche, « Ce soir on mange quoi ? », vote de la famille par WhatsApp, frigo avec
  les produits à finir vite, calendrier des saisons, filtres (pays, budget, temps, ce qu'on évite).
- **Cuisiner** : une photo et un « bon repère » à chaque étape, quantités, retour en arrière même après la fin, voix, minuteurs qui suivent d'une page à l'autre, chef d'orchestre (deux à
  quatre plats prêts à la même heure, ou au coucher du soleil), convertisseur, SOS, valeurs nutritives et allergènes.
- **Revenir** : défi de la semaine, passeport des pays et des régions, étiquettes, tirelire, carnet, image à partager,
  cahier de famille avec le secret et la voix de la personne, transmis par un lien.
- **Prix** : en dinars pour tout le monde au départ ; un bouton DA / € dans l'en-tête et près des prix.
- **Planifier et vendre** : menus de la semaine et du Ramadan, atelier Pro (prix de revient, devis, commandes). Tout est
  ouvert pendant la démo (`proDemo` dans `js/config.js`).

Repères pour modifier :

- Couleurs : six palettes dans `style.css` (`html[data-palette='…']`) et `js/theme.js` ; textes dans `js/i18n.js` et `js/textes.js`.
- Réglages (prix des offres, numéro WhatsApp, date du Ramadan, clé publique) : `js/config.js`.
- Liens d'activation : `licences.html`, avec la clé privée, qui n'est **pas** dans le dépôt. Contenu : `admin.html`
  (voir `projets/benna/ADMINISTRATION.md`).
- Ajouter une recette : un objet dans `js/data/recettes-*.js`, sa photo dans `img/r/<id>.webp` (960 × 723), sa vignette
  dans `img/v/<id>.webp` (480 px), puis `node tools/benna/generer-partage.mjs`.
- Pas à pas : `js/data/etapes-photos.js` associe à chaque étape sa photo (`img/etapes/<clé>.webp`, 640 × 480) et son bon
  repère en trois langues. La dernière étape reprend la photo du plat.
- Nouveau fichier JS ou nouvelle police : l'ajouter à la liste de `sw.js` et changer `VERSION`.
- Vérifier : `node tools/benna/test.mjs` (données, calculs, fichiers hors connexion) et `node tools/benna/cles.mjs` (textes).
- Photos des plats, des étapes et boucles de gestes : illustrations générées par ordinateur, à remplacer par des prises de vue.

## Client Difficile — le contrôle des agents IA (`sites/client-difficile/`, `projets/client-difficile/`)

Site et application installable (PWA), en français : 24 clients simulés (pressés, rusés, en colère) parlent au chatbot d'une
entreprise, qui reçoit une note, les phrases en faute citées mot pour mot et les règles à ajouter à ses consignes.
Lien privé : https://demos.bornzstudio.com/client-difficile/

- **Démo** : le contrôle guidé (8 clients, à la main) marche en entier dans le navigateur, avec rapport, PDF et contre-visite.
- **Réel** : les deux rapports d'exemple (45 puis 93 sur 100), produits par un agent d'essai et relus un par un. **Fictif** : le salon Amarante.
- **Version complète** : le serveur (contrôle automatique, comptes, suivi, Stripe) est écrit et testé, mais pas déployé. Mode d'emploi :
  `projets/client-difficile/README.md` ; étude de marché et plan de vente dans `docs/`.
- Après une modification de l'application, changer `VERSION` dans `app/sw.js`.

## Cabinet d'expertise comptable (`sites/cabinet-expert-comptable/`, `projets/cabinet-expert-comptable/`)

Site public, application associé / collaborateur / client et agents IA (lecture des pièces, imputation SCF) pour un
cabinet algérien : pièces déposées en photo, écritures validées puis exportées vers PC Compta, G50 prête à saisir,
résultat du mois, échéancier, relances validées avant envoi. Démo (données fictives, tout dans le navigateur) :
https://demos.bornzstudio.com/cabinet-expert-comptable/ — version réelle (serveur Node, SQLite) et documents (mémos
transcrits, besoins, architecture, abonnements, guide, livraison) dans `projets/cabinet-expert-comptable/`.

## Hooked Academy (`sites/hooked-academy/`, `server/`)

La formation a un vrai serveur (inscriptions, comptes étudiants, contenus modifiés depuis l'espace équipe,
voix off, ressources, FAQ), en ligne sur **https://hooked-academy.tech**, servi par le VPS Hostinger :

- `server/plateforme.js` : le cœur, indépendant de l'hébergeur ;
- `server/index.mjs` + `server/Dockerfile` : Node seul, base SQLite dans le volume `academy-data` du VPS ;
- `server/installer-vps.sh` : installation du VPS en une commande (Docker, Caddy pour le HTTPS, mise à jour
  automatique depuis `main` toutes les 5 minutes). Détails : **DEPLOIEMENT-VPS.md**.

Compte de l'équipe : créé à la première visite de l'espace équipe avec un code d'installation à usage
unique (100 bits). Seule son empreinte SHA-256 est dans `server/plateforme.js` (`SETUP`, ou la variable
`SETUP_HASH` du serveur) ; la remplacer désactive le compte existant (procédure « mot de passe perdu »).

Tester en local : `node server/index.mjs`, puis http://localhost:3000/admin/.

Test A/B des landings : la landing principale (`/`, page « a ») et la landing Formation IA (`/ia/`, page « ia »,
`sites/hooked-academy/ia/`, non indexée). Chaque page envoie `POST api/visit` (une visite par jour, par réseau
et par page) ; les inscriptions de `/ia/` arrivent avec la source « Landing IA ». La vue d'ensemble de l'espace
équipe affiche visiteurs, inscriptions et taux de chaque page depuis le premier jour mesuré. Textes de `/ia/` en
trois langues : `ia/ia-i18n.js`, vérifiés par `node tools/hooked-academy/ia-check.mjs`.

Contenu des cours : le programme complet (`data/programme*.js`, `data/hooked-lab-lecons.js`, voix off, textes des
leçons) n'est jamais servi tel quel (404). L'espace élève le reçoit par `GET api/cours` (`data/cours.js`), réservé
aux comptes connectés : un élève reçoit ses formations, une démo active seulement ses leçons, un visiteur un refus.
Les landings n'utilisent que le catalogue léger `data/catalogue.js` (codes, titres, nombre de leçons, extrait public
M01 · L01). Le serveur compresse (brotli/gzip) et garde un an en cache les fichiers appelés avec `?v=` : changer le
numéro quand le fichier change. Polices des landings : `sites/hooked-academy/assets/fonts/LISEZMOI.md`.

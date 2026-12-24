# Cette nuit-là (That Night) : étude, fonctionnement, plan de lancement

Boutique et application : https://demos.bornzstudio.com/cette-nuit-la/ (anglais : `/en/`). Écrit le 23 décembre 2026.

## Le produit

L'acheteur donne une date et un lieu. Le site recalcule le vrai ciel de ce moment. Le cadeau animé s'ouvre avec le
son que l'acheteur a choisi. L'acheteur reçoit tout de suite :

| Offre | Prix | Contenu |
|---|---|---|
| L'affiche | 12,90 € | PDF A3 et A4, image 30 × 40 cm, fond d'écran |
| Le cadeau complet | 19 € | L'affiche, le cadeau animé avec le son choisi, par lien, la carte à plier avec QR code, le son choisi en fichier audio de cinq minutes |
| Passer de l'une à l'autre | 6,10 € | Proposé seulement aux acheteurs de l'affiche, sur la page de livraison |

## Pourquoi ce produit (données relevées le 23/12/2026)

- **Le besoin tombe maintenant.** 40 % des Français achètent des cadeaux dans la dernière semaine avant Noël (YouGov pour Ankorstore,
  [CNews](https://www.cnews.fr/conso/2026-12-07/noel-2026-45-des-hommes-feront-des-achats-de-derniere-minute-contre-34-des-femmes)). Le 24 et le 25, plus rien
  ne peut être livré : seul un cadeau numérique arrive à temps.
- **On le cherche déjà.** Google propose « cadeau dernière minute à imprimer » et « carte du ciel personnalisée ».
- **Des gens paient ce prix.** Fichier numérique seul : 14,90 € ([Notre Ciel](https://notreciel.fr/), [Science Labs](https://science-labs.com/carte-du-ciel-personnalisee/)),
  19 € ([Carte du ciel étoilé](https://www.carteducieletoile.fr/)), 19,99 $ ([Gift the Stars](https://giftthestars.com/products/digital)). Ils livrent un fichier plat.
- **Le cadeau numérique animé se vend.** « Chanson personnalisée » : 567 annonces actives en France dans la bibliothèque Meta. Page couple avec
  QR code : aucune en France, alors que [LovePanda](https://lovepanda.co/about) (Brésil) annonce plus de 200 000 cadeaux (chiffre donné par eux).
- **La suite est écrite d'avance.** Saint-Valentin (14/02), fête des mères (30/05), fête des pères (20/06), mariages, naissances. Le bandeau du site change seul.

Écartés : modèles de contrats de travail britanniques (risque juridique, pas un achat du 24 décembre), facturation électronique (échéance trop loin),
chansons personnalisées (demande une IA musicale payante), CV et planners (saturés).

## Les sons

Demandes du propriétaire : **ni musique, ni instrument** (23/12), puis **beaucoup de sons au choix, pas seulement la mer** (24/12).

- **Dix-huit sons**, en cinq familles : l'eau (mer, galets, lac, ruisseau, cascade), au chaud (feu de bois, chat), pluie et vent (pluie sur les feuilles,
  sur une tente, orage, vent dans les arbres, vent du désert), la nuit (grillons, grenouilles, hiboux), les oiseaux (rossignol, merle, aube).
- **Le client en prend un, ou en mélange deux** et règle le dosage. Six mélanges tout prêts. Le son proposé au départ dépend de l'occasion (`SONS_OCC` dans `js/textes.js`).
- **Tous sont de vraies prises de son du domaine public** (radio aporee, sur archive.org). La liste, les auteurs et les noms affichés sont dans `js/sons.js` ;
  `pages.py` s'en sert pour les accueils et pour les crédits de la page de mentions.
- Les sons ne viennent ni du lieu ni de la date choisis : c'est écrit dans les questions et dans les mentions. Ne jamais écrire le contraire dans une annonce.
- Une synthèse de 36 publications ([Buxton et al., PNAS 2021](https://pmc.ncbi.nlm.nih.gov/articles/PMC8040792)) place les sons d'eau en tête pour le bien-être et les
  oiseaux en tête contre le stress. À ne pas transformer en promesse de santé.
- Contrôle : un modèle de reconnaissance sonore (YAMNet) a servi à écarter voix, moteurs et musique, puis à relire les fichiers finis. Personne n'a encore tout écouté à l'oreille.
- **Ajouter un son** : une ligne dans `outils/cette-nuit-la/sons.py`, une ligne dans `js/sons.js`, puis `sons.py` et `pages.py`. Ne jamais renommer une clé (`mer`, `pluie`…) : les cadeaux
  déjà envoyés la contiennent. Un ancien cadeau, sans choix de son, garde la mer.
- Le fichier audio de cinq minutes est mélangé et encodé en MP3 sur l'appareil du client (lamejs) : une vingtaine de secondes sur ordinateur, plus long sur téléphone.

## Ce qui est automatique

1. Le visiteur crée son ciel : rien n'est envoyé à un serveur.
2. Stripe encaisse, crée la facture et renvoie vers `/merci/` avec la clé de l'offre.
3. La clé ouvre `data/coffre.json`, puis le navigateur fabrique les PDF, l'image, la carte, et signe le lien du cadeau.
4. Le destinataire ouvre le lien : `/c/` vérifie la signature et ouvre le ciel.

Ce qui reste à la main : un remboursement demandé (Stripe, 1 minute) et les questions WhatsApp.

## Limites connues

- Une clé par offre, la même pour tous les acheteurs : quelqu'un peut la partager. Si cela arrive, créer deux nouvelles clés, refaire le coffre et changer
  l'adresse de retour des liens Stripe. Les anciens acheteurs devront recevoir la nouvelle adresse.
- Les clés et la clé de signature ne doivent jamais entrer dans ce dépôt, dans une annonce ou dans une capture d'écran.
- TVA : une société britannique qui vend des fichiers à des particuliers de l'Union européenne doit la TVA du pays de l'acheteur dès la première vente (guichet unique OSS).
  À voir avec le comptable avant de monter le volume.

## Chiffres pour décider

Frais Stripe estimés à 1,5 à 3,3 % + 0,25 € par vente, à vérifier dans le compte. Il reste donc environ 12,20 à 12,45 € sur l'affiche et 18,10 à 18,50 € sur le cadeau.
Seule mesure disponible sur le compte publicitaire : 0,66 € par clic sur une autre offre (AI Office Kit, États-Unis et Royaume-Uni).

| Coût par clic | Achats pour 100 clics | Dépense | Encaissé (panier moyen 16 €) | Résultat avant frais |
|---|---|---|---|---|
| 0,40 € | 2 | 40 € | 32 € | −8 € |
| 0,40 € | 4 | 40 € | 64 € | +24 € |
| 0,66 € | 2 | 66 € | 32 € | −34 € |
| 0,66 € | 4 | 66 € | 64 € | −2 € |
| 0,66 € | 6 | 66 € | 96 € | +30 € |

Le panier moyen et les taux d'achat sont des hypothèses. Le seuil est simple : **coût par clic ÷ 16 €** donne le taux d'achat minimum (0,40 € → 2,5 %, 0,66 € → 4,1 %).

## Plan

- **23 au 25/12.** Annonce « c'est trop tard pour livrer, pas pour offrir ». France, Belgique, Suisse, 25 à 55 ans. Couper une annonce qui a dépensé 20 € sans clic sur « Payer ».
- **26/12 au 5/01.** Angle « cadeau en retard » et naissances. Budget minimal, le temps de lire les chiffres.
- **20/01 au 14/02.** Saint-Valentin : c'est le vrai pic. Angle « le soir de notre rencontre », en français et en anglais.
- **Sans budget.** Publier la vidéo en Reel, TikTok et Short avec le son ; envoyer un ciel offert à 10 proches qui le partageront.

## Refaire les fichiers

```bash
python3 projets/produits-digitaux/outils/cette-nuit-la/pages.py          # accueils français et anglais
python3 -m http.server 8123 -d sites &                                    # puis :
python3 -I projets/produits-digitaux/outils/cette-nuit-la/sons.py          # les 18 sons (prises d'origine téléchargées, plusieurs minutes)
node projets/produits-digitaux/outils/cette-nuit-la/images.js             # exemples, images de partage, icônes
node projets/produits-digitaux/outils/cette-nuit-la/annonces.js images     # visuels 4:5 et 9:16, dans sites/cette-nuit-la/ads/
node projets/produits-digitaux/outils/cette-nuit-la/annonces.js video fr-noel   # aussi : fr, en-noel
```

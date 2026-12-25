# Zidli

« Un client en amène un autre. » Une application pour les commerçants et une carte sans installation pour leurs clients.

- **Le site, l'application et la carte :** `sites/zidli/` (démonstration sur https://demos.bornzstudio.com/zidli/, tout reste dans le navigateur)
- **Le serveur :** ce dossier. Node 22.13 ou plus récent, aucune dépendance, une base SQLite.
- **Pourquoi ce produit :** [docs/etude-de-marche.md](docs/etude-de-marche.md)
- **Comment le vendre :** [docs/vendre.md](docs/vendre.md)
- **Ce que nous avons appris de Fidelix :** [docs/fidelix.md](docs/fidelix.md)

## Comment c'est fait

Le moteur est écrit une seule fois, dans `sites/zidli/js/`. En démonstration, la page l'appelle avec un rangement dans le navigateur (`depot.js`). Installé, le serveur appelle le même code avec SQLite (`base.mjs`). Les tests passent les deux.

| Fichier | Rôle |
| --- | --- |
| `sites/zidli/js/moteur.js` | Toutes les règles : passages, cadeaux, amis, voisins, absents, résultats |
| `sites/zidli/js/actions.js` | Ce que chacun a le droit de demander : client, vendeur, patron |
| `sites/zidli/js/metiers.js` | Les 14 métiers : cadeaux, couleurs et écriture de départ |
| `sites/zidli/js/offres.js` | **Les prix, à un seul endroit** |
| `sites/zidli/js/mots-*.js` | Les textes en français, arabe et anglais |
| `sites/zidli/js/theme.js` | Les couleurs, le store et le logo de chaque magasin |
| `sites/zidli/js/mots-rappels.js` | Les notifications, mot pour mot : le commerçant les voit avant |
| `serveur.mjs` | Comptes, sessions, paiements, fichiers, rappels toutes les dix minutes |
| `push.mjs` | Notifications chiffrées, sans service payant |
| `apple.mjs`, `google.mjs`, `poche.mjs`, `icone.mjs` | Les cartes des deux portefeuilles et leurs images |
| `api.mjs` | L'API des sites de vente, documentée dans `sites/zidli/developpeurs/` |
| `codes.mjs` | Codes d'activation vendus en espèces |

## Essayer

```bash
npm test
```

```bash
ZIDLI_SECRET=$(openssl rand -hex 32) npm start
```

Puis ouvrir http://127.0.0.1:8797/. Sans clé Resend, le code de connexion s'affiche dans le terminal.

## Installer sur un VPS

Depuis la racine du dépôt, en root :

```bash
bash projets/zidli/deploiement/installer.sh mon-domaine.com
```

Le script pose Docker si besoin, demande les clés, et cohabite avec Hooked Academy si elle tourne sur la même machine. Sans clé Resend, le site s'ouvre en essai privé pour l'adresse d'administration. On peut le relancer pour mettre à jour.

- `zidli-gerer` : les magasins et les ventes
- `zidli-gerer codes 10 mois "note"` : dix codes à vendre (affichés une seule fois)
- `zidli-gerer offrir cafe-du-port 30` : trente jours offerts
- `zidli-gerer effacer nom@exemple.fr` : efface un compte et ses clients

Une copie de la base est faite chaque jour, sept jours glissants, sur la même machine. Pour survivre à une panne du VPS, il faut aussi la copier ailleurs.

## Brancher Apple Wallet et Google Wallet

Facultatif : sans ces comptes, les boutons ne s'affichent pas et tout le reste marche. Les fichiers vont dans `portefeuilles/`, à côté du fichier de réglages sur le VPS, **jamais dans ce dépôt**. Relancer ensuite l'installateur ou redémarrer Zidli.

**Apple Wallet** demande un compte Apple Developer payant. Y créer un « Pass Type ID », son certificat, et l'exporter en `.p12` depuis un Mac. Puis :

```bash
openssl pkcs12 -in passe.p12 -clcerts -nokeys -out apple-certificat.pem
```

```bash
openssl pkcs12 -in passe.p12 -nocerts -nodes -out apple-cle.pem
```

Le certificat intermédiaire « Worldwide Developer Relations », version G4 ([aide d'Apple](https://developer.apple.com/help/account/certificates/wwdr-intermediate-certificates/)), se télécharge chez [Apple](https://www.apple.com/certificateauthority/) :

```bash
openssl x509 -inform DER -in AppleWWDRCAG4.cer -out apple-wwdr.pem
```

Le certificat a une date de fin, et Zidli prévient dans son journal trente jours avant. Passé cette date, les cartes déjà rangées restent, mais on ne peut plus en créer ni les mettre à jour ([Apple](https://developer.apple.com/support/certificates/)).

**Google Wallet** demande un compte émetteur dans la [console Google Pay & Wallet](https://pay.google.com/business/console), puis un compte de service avec sa clé JSON, invité comme utilisateur de la console. Enregistrer la clé sous `google.json` et le numéro d'émetteur dans `GOOGLE_EMETTEUR`. Au départ, seuls des comptes d'essai peuvent ranger une carte, et elle porte la mention « TEST ONLY ». Demander ensuite l'[accès à la publication](https://developers.google.com/wallet/retail/loyalty-cards/test-and-go-live/request-publishing-access).

L'adresse `/api/sante` dit si chacun est branché. Avant l'ouverture au public, remplacer nos deux boutons par les badges officiels d'Apple et de Google, dont l'usage est réglementé.

## Règles à garder

- Jamais de jeu ni de tirage au sort, jamais de cadeau contre un avis.
- Une promesse faite à un client reste due, même si le magasin ne paie plus.
- Une notification part pour un cadeau qui arrive, sinon une fois par semaine au plus. Jamais sans l'accord donné sur le téléphone.
- Un cadeau se remet au comptoir et demande le réseau. Un passage, non.
- Un voisin ne voit jamais les clients d'un autre. Un vendeur ne voit ni les numéros ni les chiffres.
- Les résultats comptent les passages validés, sans prétendre savoir qui serait venu de toute façon.
- `exemple.js` ne fabrique que des gens inventés, et l'écran le dit.

## Pas encore fait, ou pas vérifié

- Aucun paiement réel, aucun e-mail réel et aucune installation sur un vrai VPS n'ont été essayés. Les tests utilisent une fausse banque.
- Apple Wallet et Google Wallet : testés avec de faux comptes. La signature Apple est vérifiée par OpenSSL, aucune carte n'a encore été ouverte sur un vrai téléphone.
- Notifications : le chiffrement est vérifié avec l'exemple de la norme et la réception dans Chromium. Aucun envoi réel par Google, Apple ou Mozilla.
- La puce NFC n'a pas été écrite avec un vrai téléphone.
- Une seule adresse par carte : deux magasins du même patron ont deux cartes.
- L'arabe a été écrit avec soin mais doit être relu par quelqu'un dont c'est la langue.

# Batima, le serveur

Il sert le site et l'application (`sites/batima/`) et tout ce qui demande un serveur : comptes, envoi et conversion des
vidéos, relecture, progression, paiement, paie des formateurs. Node 22.13 ou plus et ffmpeg, aucune dépendance npm,
une base SQLite dans un seul fichier, un dossier pour les vidéos.

La démonstration en ligne (`https://demos.bornzstudio.com/batima/`) marche sans lui : tout reste dans le navigateur.
Dès que ce serveur sert le site, les phrases « démonstration » disparaissent, les comptes et les paiements s'ouvrent.

## Essayer chez soi

```bash
cd projets/batima
npm test
```

```bash
BATIMA_SECRET=$(openssl rand -hex 32) BATIMA_ADMINS=toi@exemple.dz node serveur.mjs
```

Puis ouvrir http://127.0.0.1:8791/. Sans clé Resend, les e-mails (donc les codes) s'affichent dans le terminal.

## Les fichiers

| Fichier | Ce qu'il fait |
| --- | --- |
| `serveur.mjs` | Les routes, les droits, la relecture, le ménage de chaque heure. |
| `videos.mjs` | Recevoir une vidéo par morceaux, la vérifier, la convertir, la servir. |
| `paie.mjs` | Partager un mois entre les formateurs, à la minute. |
| `paiement.mjs` | Chargily (dinars) et Stripe (euros). |
| `courriel.mjs`, `base.mjs` | Les e-mails, la base et ses copies. |

Les prix, la part des formateurs et les plafonds ne sont que dans `sites/batima/js/regles.js`.
`sites/batima/js/distant.js` parle à ce serveur ; `js/local.js` fait la même chose sans serveur, pour la démonstration.

## Le chemin d'une vidéo

1. Le formateur choisit un fichier (4 Go au plus). Il part par morceaux de 2 Mo : une coupure ne fait perdre qu'un morceau.
2. ffprobe vérifie que c'est une vraie vidéo, d'au moins 480 lignes. ffmpeg n'ouvre que des fichiers MP4, MOV et WebM.
3. ffmpeg la convertit : 720 lignes, 30 images par seconde, son ramené au même volume pour tous les cours. Il fait aussi
   l'image, la pellicule et un extrait muet de sept secondes. Une vidéo à la fois. L'original est ensuite effacé.
4. L'équipe regarde le cours en entier dans `/admin/`, l'accepte ou le renvoie avec un mot.
5. Les élèves reçoivent une adresse signée qui marche six heures. Sans abonnement, seule la leçon gratuite s'ouvre.
   Cela n'empêche pas quelqu'un d'enregistrer son écran : aucune plateforme n'y arrive vraiment.

Un cours en ligne a deux copies. Corriger un texte se voit tout de suite. Ajouter ou changer une vidéo repasse par l'équipe,
et l'ancienne version reste en ligne en attendant.

## Réglages (variables d'environnement, jamais dans le dépôt)

| Nom | À quoi ça sert |
| --- | --- |
| `BATIMA_SECRET` | Obligatoire, 32 caractères au moins. Le changer déconnecte tout le monde. |
| `BATIMA_ADRESSE` | L'adresse publique, par exemple `https://batima.com.dz`. Obligatoire en production. |
| `BATIMA_ADMINS` | Les adresses e-mail de l'équipe, séparées par des virgules. |
| `BATIMA_BASE` | Le fichier de la base. Par défaut `batima.db`. |
| `BATIMA_VIDEOS` | Le dossier des vidéos et des images. Par défaut `videos`. |
| `BATIMA_EXEMPLES` | `0` retire les dix cours d'exemple. À faire quand les premiers vrais cours sont là. |
| `RESEND_CLE`, `COURRIEL_DE` | Envoi des e-mails. Exemple : `Batima <bonjour@batima.com.dz>`. |
| `CHARGILY_CLE` | Paiement CIB et Edahabia. Une clé `test_sk_…` utilise le mode test, `live_sk_…` le vrai. |
| `STRIPE_CLE`, `STRIPE_SIGNATURE` | Paiement en euros, et secret de signature des messages de Stripe. |
| `PORT`, `HOTE`, `PROXY` | Par défaut 8791 et 127.0.0.1. `PROXY=1` derrière Caddy. |
| `NODE_ENV` | `production` : le serveur refuse de démarrer sans adresse https ni clé d'e-mail. |

Messages des banques à régler dans leurs tableaux de bord : `/api/chargily` et `/api/stripe`
(événements Stripe : `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
`checkout.session.async_payment_failed`, `checkout.session.expired`).

## Ce que les tests vérifient

- Codes à six chiffres : dix minutes, cinq essais, trois envois par heure et par adresse.
- Un envoi coupé reprend, et personne d'autre ne peut écrire dans la vidéo d'un formateur.
- Une vraie conversion ffmpeg, un fichier trop petit refusé, un fichier piégé refusé.
- Un cours n'arrive au catalogue qu'après l'accord de l'équipe. Un formateur ne peut pas valider le sien.
- Un abonnement ne s'ouvre qu'avec une vraie signature de la banque et le bon montant. Un message répété ne le rallonge pas.
- La moitié du net de chaque abonné va aux formateurs qu'il a regardés, et pas un dinar ne se perd dans le partage.
- Tricher ne rapporte rien : une leçon compte au plus deux fois sa durée par mois, personne ne regarde plus vite que
  l'horloge, et ses propres vues ne comptent pas.
- Un mois arrêté ne bouge plus. Sous 2 000 DA, la somme passe au mois suivant.
- Effacer un compte retire le nom, l'adresse, la progression et les questions. Les montants et les minutes restent, sans nom.

Les banques et les e-mails sont imités dans les tests. Aucun vrai paiement n'a encore été fait.

## Avant d'ouvrir

1. **Chargily.** Faire un paiement de test. La documentation ne dit pas si `amount` est en dinars ou en centimes : le code envoie des dinars.
   Si la page de paiement affiche 12 DA au lieu de 1 200 DA, corriger dans `paiement.mjs` (envoi et lecture).
2. **Place et débit.** À 720 lignes, une heure de cours pèse 1,1 Go au plus, et souvent la moitié. Chaque heure regardée en envoie autant.
   Choisir un hébergement où le trafic est compris, et surveiller le disque. Au-delà de quelques centaines d'abonnés,
   déplacer le dossier des vidéos vers un stockage avec CDN : seules les fonctions `lien` et `media` de `serveur.mjs` changent.
3. **Loi 18-05.** La vente en ligne en Algérie demande un registre du commerce et un site hébergé en Algérie, en `.com.dz`.
   À confirmer avec un juriste, comme l'encaissement en euros.
4. **Loi 18-07, modifiée par la loi 25-11.** Déclarer le traitement à l'ANPDP, nommer un délégué, et demander l'accord pour les prestataires hors d'Algérie.
5. **Pages légales.** Compléter les passages entre crochets de `sites/batima/legal/` et `sites/batima/enseigner/contrat.html`.

## Mettre en ligne

Voir `deploiement/` : `batima.service` (systemd), `Caddyfile` (https automatique), `batima.env.exemple`.
Ne pas l'installer sur le VPS de Hooked Academy sans l'avoir décidé : c'est un autre service, et la conversion des vidéos
prend tout le processeur pendant qu'elle tourne.

```bash
sudo apt-get install -y ffmpeg
```

```bash
sudo useradd --system --home /var/lib/batima --create-home batima
```

```bash
sudo git clone --depth 1 https://github.com/youcef4000/demos.git /opt/batima
```

```bash
sudo install -m 600 /opt/batima/projets/batima/deploiement/batima.env.exemple /etc/batima.env
```

Remplir `/etc/batima.env`, puis :

```bash
sudo cp /opt/batima/projets/batima/deploiement/batima.service /etc/systemd/system/ && sudo systemctl enable --now batima
```

Sauvegarde : le serveur garde sept copies de la base à côté d'elle (`batima.db.copie-0` à `-6`), mais aucune des vidéos.
Copier la base et le dossier des vidéos ailleurs chaque semaine. Les originaux des formateurs ne sont pas gardés.

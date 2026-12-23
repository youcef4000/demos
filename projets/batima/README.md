# Batima, le serveur

Il sert le site et l'application (`sites/batima/`) et tout ce qui demande un serveur : comptes, progression, paiement,
paie des formateurs, studio, loge. Node 22.13 ou plus, aucune dépendance, une base SQLite dans un seul fichier.

La démonstration en ligne (`https://demos.bornzstudio.com/batima/`) marche sans lui : tout reste dans le téléphone.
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

## Réglages (variables d'environnement, jamais dans le dépôt)

| Nom | À quoi ça sert |
| --- | --- |
| `BATIMA_SECRET` | Obligatoire, 32 caractères au moins. Le changer déconnecte tout le monde. |
| `BATIMA_ADRESSE` | L'adresse publique, par exemple `https://batima.com.dz`. Obligatoire en production. |
| `BATIMA_ADMINS` | Les adresses qui ouvrent la loge et le registre, séparées par des virgules. |
| `BATIMA_BASE` | Le fichier de la base. Par défaut `batima.db`. |
| `BATIMA_LECONS` | Un dossier privé qui remplace `sites/batima/js/lecons/`. |
| `RESEND_CLE`, `COURRIEL_DE` | Envoi des e-mails. Exemple : `Batima <bonjour@batima.com.dz>`. |
| `CHARGILY_CLE` | Paiement CIB et Edahabia. Une clé `test_sk_…` utilise le mode test, `live_sk_…` le vrai. |
| `STRIPE_CLE`, `STRIPE_SIGNATURE` | Paiement en euros, et secret de signature des messages de Stripe. |
| `PORT`, `HOTE`, `PROXY` | Par défaut 8791 et 127.0.0.1. `PROXY=1` derrière Caddy. |
| `NODE_ENV` | `production` : le serveur refuse de démarrer sans adresse https ni clé d'e-mail. |

Messages des banques à régler dans leurs tableaux de bord : `/api/chargily` et `/api/stripe`
(événements Stripe : `checkout.session.completed`, `checkout.session.async_payment_succeeded`,
`checkout.session.async_payment_failed`, `checkout.session.expired`).

## Ce qui est garanti par les tests

- Codes à six chiffres : dix minutes, cinq essais, trois envois par heure et par adresse.
- Sans clé valide, le serveur ne donne que la première leçon de chaque porte.
- Une clé n'arrive qu'avec une vraie signature et le bon montant. Un message répété ne la rallonge pas.
- La moitié du net de chaque abonné va aux portes qu'il a regardées, et pas un dinar ne se perd dans le partage.
- Un mois clôturé ne bouge plus. Sous 2 000 DA, la somme passe au mois suivant.
- Effacer un compte retire le nom, l'adresse, la progression et les questions. Les montants et les minutes restent, sans nom.

Les banques sont imitées dans les tests. Aucun vrai paiement n'a encore été fait.

## Avant de vendre

1. **Leçons.** Ce dépôt est public et la démo aussi : les 72 leçons y sont lisibles par tous. Copier `sites/batima/js/lecons/`
   dans un dépôt privé, le donner au serveur avec `BATIMA_LECONS`, puis ne laisser ici que la première leçon de chaque porte.
   Le fichier privé doit garder le repère `/*§*/` entre les leçons, et ses `import` pointent vers `../exos.js`.
2. **Chargily.** Faire un paiement de test. La documentation ne dit pas si `amount` est en dinars ou en centimes : le code envoie des dinars.
   Si la page de paiement affiche 12 DA au lieu de 1 200 DA, corriger dans `paiement.mjs` (envoi et lecture).
3. **Loi 18-05.** La vente en ligne en Algérie demande un registre du commerce et un site hébergé en Algérie, en `.com.dz`.
   À confirmer avec un juriste, comme l'encaissement en euros.
4. **Loi 18-07, modifiée par la loi 25-11.** Déclarer le traitement à l'ANPDP, nommer un délégué, et demander l'accord pour les prestataires hors d'Algérie.
5. **Pages légales.** Compléter les passages entre crochets de `sites/batima/legal/` et `sites/batima/createurs/contrat.html`.

## Mettre en ligne

Voir `deploiement/` : `batima.service` (systemd), `Caddyfile` (https automatique), `batima.env.exemple`.
Ne pas l'installer sur le VPS de Hooked Academy sans l'avoir décidé : c'est un autre service.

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

Sauvegarde : le serveur garde sept copies de la base à côté d'elle (`batima.db.copie-0` à `-6`). En copier une ailleurs chaque semaine.

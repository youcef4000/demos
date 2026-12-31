# Le VPS Hostinger : Hooked Academy (et Hooked Lab)

Le VPS sert https://hooked-academy.tech et https://hooked-lab.com. Docker fait tourner un conteneur par site,
Caddy s'occupe du HTTPS. Les sites ne s'endorment jamais et leurs données restent sur le disque du VPS.
Les démos pour prospects ne passent pas par le VPS : elles sont publiées par GitHub Pages depuis ce dépôt.

> **Sécurité** — mots de passe et clés se tapent **uniquement** dans le terminal du VPS ou chez Hostinger.
> Jamais dans un chat, jamais dans une capture d'écran, jamais dans le dépôt GitHub.

| Pièce | Rôle |
|---|---|
| `server/installer-vps.sh` | Installe ou répare le VPS en une commande (on peut le relancer sans risque). |
| `server/index.mjs` + `server/Dockerfile` | Conteneur `academy` : Hooked Academy et sa base SQLite (volume `academy-data`). |
| `server/installer-hooked-lab.sh` | Ajoute Hooked Lab à côté (dépôt séparé). |
| `server/verifier-vps.sh` | Contrôle de sécurité du VPS : il lit seulement, ne change rien. |
| `server/depot-prive.sh` | Donne au VPS sa clé de lecture GitHub, avant de rendre le dépôt privé. |
| `/opt/hooked` | Sur le VPS : le dépôt (`demos/`), les clés de Hooked Lab (`hooked-lab.env`), le `Caddyfile`. |

---

## 1. Installation

Hostinger → **VPS** → **Terminal du navigateur** (ou `ssh root@<adresse IP>`), puis :

```bash
bash /opt/hooked/demos/server/installer-vps.sh hooked-academy.tech
```

Le script installe Docker, ouvre seulement les ports 22, 80 et 443, lance la plateforme et Caddy, et installe la
mise à jour automatique : toutes les 5 minutes, si `main` a changé sur GitHub, la plateforme est reconstruite
(les données restent).

Vérification : https://hooked-academy.tech/api/health répond `{"ok":true,...}`.
Journal : `cd /opt/hooked && docker compose logs -f academy`.

## 2. Compte de l'équipe

Ouvre `https://hooked-academy.tech/admin/`, saisis le **code d'installation** (donné à part, une seule fois), ton
identifiant (ton e-mail) et un mot de passe que tu n'utilises nulle part ailleurs.

Mot de passe perdu : demande un nouveau code d'installation. Son empreinte va dans `server/plateforme.js` (`SETUP`) ;
l'ancien compte est désactivé et tu en recrées un.

## 3. Sauvegardes

- La plateforme copie sa base chaque jour dans le volume `academy-data` (`sauvegardes/`, 14 jours gardés).
- Espace équipe → **Réglages** → **Exporter (JSON)** : une copie lisible sur ton ordinateur, de temps en temps.
- Hostinger → VPS → **Instantanés** : une image complète du VPS avant une grosse modification.

## 4. Pixel Meta (publicités Facebook / Instagram)

Le pixel est chargé seulement sur les pages publiques (`/` et `/ia/`) par `/meta-pixel.js`, que le serveur construit
avec la variable d'environnement `META_PIXEL_ID`. L'ID n'est jamais écrit dans le dépôt. Sans ID, rien n'est envoyé
et le site marche comme avant.

Dans le terminal du VPS, une seule fois (remplace `123456789012345` par l'ID du pixel, Gestionnaire d'événements Meta) :

```bash
grep -v '^META_PIXEL_ID=' /opt/hooked/.env 2>/dev/null > /opt/hooked/.env.tmp; echo 'META_PIXEL_ID=123456789012345' >> /opt/hooked/.env.tmp; mv /opt/hooked/.env.tmp /opt/hooked/.env
bash /opt/hooked/demos/server/installer-vps.sh hooked-academy.tech
```

Vérification : https://hooked-academy.tech/meta-pixel.js affiche `fbq('init', '…')` avec ton ID.
Pour changer d'ID : même commande avec le nouvel ID. Pour couper le pixel : supprime la ligne de `/opt/hooked/.env`
et relance l'installateur.

Événements envoyés (`sites/hooked-academy/assets/js/suivi.js`) :

| Événement | Quand |
|---|---|
| `PageView` | à chaque page publique |
| `ViewContent` | « Voir une leçon » / lecture de la leçon démo (landing), clic sur « Essayer le compte démo » (`content_name` : `Leçon démo` ou `Compte démo`) |
| `QuizStart` | la question 1 du questionnaire s'affiche |
| `Lead` | après une inscription **qualifiée** acceptée par le serveur, jamais au simple clic : `content_name` = la formule, `value` = son prix en DA, `currency: 'DZD'`, et `eventID` = celui du Lead envoyé par le serveur (section 5) |
| `LeadNonQualifie` | à la place de `Lead`, pour une inscription non qualifiée |

Liens des publicités : `?plan=creative|ia|sites|pack2|pack3` présélectionne la formule du formulaire
(`pack2` = Créative + IA, `pack3` = pack complet), `?lang=fr|en|ar` ouvre la page dans la langue, et
`utm_source`, `utm_campaign`, `utm_content` sont gardés pendant la visite puis enregistrés avec l'inscription.
Exemple : `https://hooked-academy.tech/?lang=ar&plan=pack2&utm_source=facebook&utm_campaign=lancement&utm_content=video-1`.
Une ancre (`#inscription`, `#formation-dev`…) dans un lien de publicité est ignorée : la page s'ouvre en haut.

Écran vidéo d'arrivée (`sites/hooked-academy/assets/js/gate.js`) : à la première visite de `/` ou `/ia/`, la vidéo de
présentation s'affiche par-dessus le site flouté ; le bouton « voir la formation » se débloque après 45 s de lecture
réelle (`GATE_SECONDS`), ou tout de suite si la vidéo ne démarre pas (10 s), échoue ou si le réseau est coupé.
Vidéo et image : `GATE_VIDEO_SRC` et `GATE_VIDEO_POSTER` en tête du fichier (une vidéo 9:16 marche aussi).
Un visiteur qui a débloqué l'écran ne le revoit pas ; `?gate=0` le coupe (pour tester la page).
Pixel : `VideoGatePlay` (lancement), `VideoGate50` (moitié de la vidéo), `VideoGateUnlock` (clic sur le bouton débloqué).

## 5. API Conversions de Meta (ventes et Leads envoyés par le serveur)

Le serveur envoie lui-même au pixel (`server/plateforme.js`, `metaSend`) :

- **`Lead`** : inscription qualifiée, au moment de l'envoi du formulaire, avec le même `event_id` que le Lead du
  navigateur : Meta le reçoit des deux côtés et ne le compte qu'une fois. Rien pour une inscription non qualifiée.
- **`Purchase`** : quand une fiche passe à « Validée » (= paiement reçu), **une seule fois par fiche** même si le statut
  change ensuite : `event_id` = `purchase_<id de la fiche>`, `value` = prix de la formule (Réglages), `currency: 'DZD'`.

Envoyé à Meta : téléphone (213…), pays et identifiant de la fiche **hachés en SHA-256** ; adresse IP, navigateur et
cookies `_fbp` / `_fbc` du visiteur, comme le pixel. Jamais de nom, d'e-mail ni de numéro en clair. Un envoi raté ou
lent ne bloque jamais une inscription ni une validation. Chaque fiche (`/admin/` → Inscriptions) affiche
« Envoyé à Meta ✓ », le message d'erreur exact de Meta (bouton « Renvoyer », même `event_id`), ou « Meta non configuré ».

Mise en place, une fois :

1. Gestionnaire d'événements Meta → ton pixel → **Paramètres** → **API Conversions** → « Générer un jeton d'accès ».
   Le jeton ne va **que** dans `/opt/hooked/.env` sur le VPS : jamais dans le dépôt, un chat, un e-mail ou une capture.
2. Pour tester : Gestionnaire d'événements → **Tester les événements** → copie le code de test (ex. `TEST12345`).
3. Dans le terminal du VPS, ouvre le fichier (rien ne reste dans l'historique du terminal) :

   ```bash
   nano /opt/hooked/.env
   ```

   ajoute ces trois lignes (ton jeton, ton code de test) :

   ```text
   META_CAPI_TOKEN=le_jeton_généré
   META_API_VERSION=v24.0
   META_TEST_EVENT_CODE=TEST12345
   ```

   enregistre (Ctrl+O, Entrée, Ctrl+X), puis :

   ```bash
   chmod 600 /opt/hooked/.env
   bash /opt/hooked/demos/server/installer-vps.sh hooked-academy.tech
   cd /opt/hooked && docker compose logs academy | grep "API Conversions"
   ```

   La dernière commande doit afficher `API Conversions de Meta : active (pixel …, v24.0, mode test)`.
4. Test : une inscription qualifiée sur le site → « Tester les événements » montre un `Lead` reçu du navigateur et du
   serveur, dédoublonné. Passe une fiche de test « Pack » à « Validée » → un `Purchase` de 35 000 DZD ; la repasser à
   « Validée » n'en envoie pas un second. (La validation crée un compte étudiant : désactive-le après le test.)
5. **Après les tests** : supprime la ligne `META_TEST_EVENT_CODE` de `/opt/hooked/.env` et relance l'installateur
   (commande du point 3). Tant qu'elle est là, la fiche affiche une pastille « test » à côté de chaque envoi.

`META_API_VERSION` vide = `v24.0`. Pour changer de jeton : même méthode. Sans `META_CAPI_TOKEN` (ou sans
`META_PIXEL_ID`), rien n'est envoyé et le site marche comme avant.

## 6. Contrôle du VPS

```bash
bash /opt/hooked/demos/server/verifier-vps.sh
```

Le script lit seulement (mises à jour, SSH, pare-feu, ports, conteneurs, sauvegardes, droits des réglages) et n'affiche ni clé
ni adresse IP.

## 7. Rendre le dépôt privé

À faire dans cet ordre, sinon les démos (GitHub Pages) ou les mises à jour du site s'arrêtent :

1. **GitHub Pro** sur le compte propriétaire : avec l'offre gratuite, GitHub Pages ne publie pas un dépôt privé
   (`demos.bornzstudio.com` tomberait).
2. **Clé du VPS** : `bash /opt/hooked/demos/server/depot-prive.sh`, ajouter la clé affichée dans le dépôt → Settings →
   Deploy keys (lecture seule), puis attendre « C'est prêt ». Le site ne s'arrête pas.
3. **Dépôt → Settings → General → Change visibility → Private.**
4. Vérifier https://demos.bornzstudio.com (sinon : Settings → Pages → Source « GitHub Actions », puis relancer l'action
   « Publier les démos ») et, après un envoi sur `main`, la mise à jour de https://hooked-academy.tech.

---

## Tester sur ton ordinateur (facultatif)

```bash
node server/index.mjs
```

puis http://localhost:3000/. Les données vont dans `data/` (ignoré par Git).

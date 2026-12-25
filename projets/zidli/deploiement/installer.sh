#!/usr/bin/env bash
# Installe Zidli sur un VPS Ubuntu ou Debian, en root, depuis le dossier qui contient sites/zidli et projets/zidli :
#   bash projets/zidli/deploiement/installer.sh mon-domaine.com
# On peut le relancer : les réglages, les comptes et les fichiers restent. Pour mettre à jour, remplacer les deux dossiers et relancer.
set -euo pipefail
DOMAINE="${1:-}"; DIR="${ZIDLI_DIR:-/opt/zidli}"; HOOKED="${HOOKED_DIR:-/opt/hooked}"; COMMANDES="${ZIDLI_COMMANDES:-/usr/local/bin}"; RACINE="$(cd "$(dirname "$0")/../../.." && pwd)"
[ "$(id -u)" = 0 ] || { echo "À lancer en root."; exit 1; }
[[ "$DOMAINE" =~ ^[a-z0-9.-]+\.[a-z]{2,}$ ]] || { echo "Donne le nom de domaine : bash installer.sh mon-domaine.com"; exit 1; }
[ -f "$RACINE/projets/zidli/serveur.mjs" ] && [ -f "$RACINE/sites/zidli/index.html" ] || { echo "Il manque sites/zidli ou projets/zidli à côté de ce script."; exit 1; }
demande() { local v; read -r -p "$1" v < /dev/tty; printf '%s' "$v"; }
demande_cle() { local v; read -r -s -p "$1" v < /dev/tty; echo > /dev/tty; printf '%s' "$v"; }

command -v docker >/dev/null 2>&1 || { echo "==> Installation de Docker"; curl -fsSL https://get.docker.com | sh; }
mkdir -p "$DIR" "$DIR/portefeuilles"
# Apple Wallet et Google Wallet (facultatif, voir README.md) : les fichiers posés ici ne sont lus que par Zidli.
chown -R 1000:1000 "$DIR/portefeuilles"; chmod 700 "$DIR/portefeuilles"; find "$DIR/portefeuilles" -type f -exec chmod 600 {} +
if [ ! -f "$DIR/zidli.env" ]; then
  echo "==> Réglages (Entrée pour laisser vide ; les clés ne s'affichent pas)"
  ADMIN=$(demande "Ton adresse e-mail d'administration : ")
  echo "    Sans clé Resend, Zidli s'ouvre en essai privé : toi seul peux entrer. Tu pourras l'ajouter plus tard."
  RESEND=$(demande_cle "Clé Resend (e-mails de connexion ; Entrée pour l'essai privé) : "); DE=""
  [ -z "$RESEND" ] || DE=$(demande "Adresse d'envoi vérifiée chez Resend [bonjour@$DOMAINE] : ")
  CHARGILY=$(demande_cle "Clé secrète Chargily, pour l'Algérie (facultatif) : ")
  STRIPE=$(demande_cle "Clé secrète Stripe (facultatif) : ")
  SIGNATURE=$(demande_cle "Secret du webhook Stripe (facultatif) : ")
  EMETTEUR=$(demande "Numéro d'émetteur Google Wallet (facultatif) : ")
  [[ "$ADMIN" == ?*@?*.?* ]] || { echo "Il faut ton adresse e-mail d'administration. Relance."; exit 1; }
  umask 077
  cat > "$DIR/zidli.env" <<EOF
ZIDLI_ADRESSE=https://$DOMAINE
ZIDLI_SECRET=$(openssl rand -hex 32)
ZIDLI_ADMINS=$ADMIN
RESEND_CLE=$RESEND
COURRIEL_DE=Zidli <${DE:-bonjour@$DOMAINE}>
CHARGILY_CLE=$CHARGILY
STRIPE_CLE=$STRIPE
STRIPE_SIGNATURE=$SIGNATURE
GOOGLE_EMETTEUR=$EMETTEUR
EOF
  umask 022
fi

echo "==> Construction"
docker build -q -t zidli -f "$RACINE/projets/zidli/deploiement/Dockerfile" "$RACINE"
BLOC="$DOMAINE {
  encode zstd gzip
  request_body {
    max_size 1MB
  }
  reverse_proxy AMONT:8797
}"
# Trois cas : le serveur est libre ; Hooked Academy y tourne déjà et son Caddy sert aussi Zidli ; un autre site occupe les ports.
CADDY=""; RESEAU=""
if [ -f "$HOOKED/docker-compose.yml" ] && [ -f "$HOOKED/Caddyfile" ]; then
  CADDY=$(cd "$HOOKED" && docker compose ps -q caddy 2>/dev/null || true)
  [ -z "$CADDY" ] || RESEAU=$(docker inspect -f '{{range $k, $v := .NetworkSettings.Networks}}{{$k}} {{end}}' "$CADDY" | awk '{print $1}')
fi
if [ -n "$RESEAU" ]; then CAS=hooked
elif ss -ltn 2>/dev/null | grep -qE ':(80|443)\s' && ! docker ps --format '{{.Names}}' | grep -q '^zidli-caddy'; then CAS=autre
else CAS=libre; fi

{
  cat <<'EOF'
name: zidli
services:
  zidli:
    image: zidli
    restart: unless-stopped
    env_file: ./zidli.env
    volumes: ["donnees:/donnees", "./portefeuilles:/donnees/portefeuilles:ro"]
EOF
  case "$CAS" in
    hooked) printf '    networks: [hooked]\nnetworks:\n  hooked:\n    name: %s\n    external: true\nvolumes:\n  donnees:\n' "$RESEAU" ;;
    autre) printf '    ports: ["127.0.0.1:8797:8797"]\nvolumes:\n  donnees:\n' ;;
    libre) cat <<'EOF'
  caddy:
    image: caddy:2
    restart: unless-stopped
    ports: ["80:80", "443:443", "443:443/udp"]
    volumes: ["./Caddyfile:/etc/caddy/Caddyfile:ro", "caddy:/data"]
    depends_on: [zidli]
volumes:
  donnees:
  caddy:
EOF
    ;;
  esac
} > "$DIR/docker-compose.yml"
[ "$CAS" != libre ] || printf '%s\n' "${BLOC/AMONT/zidli}" > "$DIR/Caddyfile"

# « zidli-code » : le dernier code de connexion, pour l'essai privé ; « zidli-gerer » : magasins, codes d'activation, effacement
cat > "$COMMANDES/zidli-code" <<EOF
#!/usr/bin/env bash
cd "$DIR" && docker compose logs --no-log-prefix --since 10m zidli 2>/dev/null | grep -oE "^ +[0-9]{3} [0-9]{3}[, ]" | tr -d "," | tail -1 | grep . || echo "Aucun code depuis dix minutes. Demande-le d'abord sur le site."
EOF
cat > "$COMMANDES/zidli-gerer" <<EOF
#!/usr/bin/env bash
cd "$DIR" && docker compose exec -T zidli node --disable-warning=ExperimentalWarning projets/zidli/outils/gerer.mjs "\$@"
EOF
chmod +x "$COMMANDES/zidli-code" "$COMMANDES/zidli-gerer"

cd "$DIR"; docker compose up -d
E=0; for _ in $(seq 20); do docker compose exec -T zidli node -e "fetch('http://127.0.0.1:8797/api/sante').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))" && { E=1; break; }; sleep "${ZIDLI_PAUSE:-2}"; done
[ "$E" = 1 ] || { echo "Zidli ne répond pas. Journal : cd $DIR && docker compose logs zidli"; exit 1; }

if [ "$CAS" = hooked ]; then
  # Si installer-vps.sh de Hooked Academy est relancé, il réécrit son Caddyfile sans ce bloc : relancer alors ce script-ci, qui le remet.
  # Le Caddyfile est monté dans le conteneur : on écrit dedans sans le remplacer, sinon Caddy garde l'ancien.
  printf '\n%s\n' "${BLOC/AMONT/zidli}" > "$HOOKED/Caddyfile.zidli"
  if ! grep -qF "$DOMAINE {" "$HOOKED/Caddyfile"; then
    cp "$HOOKED/Caddyfile" "$HOOKED/Caddyfile.avant-zidli"; cat "$HOOKED/Caddyfile.zidli" >> "$HOOKED/Caddyfile"
    if ! { docker exec "$CADDY" caddy validate --config /etc/caddy/Caddyfile >/dev/null 2>&1 && docker exec "$CADDY" caddy reload --config /etc/caddy/Caddyfile >/dev/null 2>&1; }; then
      cat "$HOOKED/Caddyfile.avant-zidli" > "$HOOKED/Caddyfile"; rm -f "$HOOKED/Caddyfile.zidli"
      echo "Caddy refuse le nouveau réglage : l'ancien est remis, Hooked Academy n'a pas bougé. Envoie ce message à la personne qui t'aide."; exit 1
    fi
  fi
fi

echo; echo "==> Zidli tourne."
if [ "$CAS" = autre ]; then
  echo "    Un autre site utilise déjà les ports 80 et 443. Ajoute ce bloc à son Caddyfile, puis recharge Caddy :"; echo; printf '%s\n' "${BLOC/AMONT/127.0.0.1}"; echo
  echo "    Si Caddy tourne dans Docker : docker network connect zidli_default NOM_DU_CONTENEUR_CADDY, puis écris zidli-zidli-1 à la place de 127.0.0.1."
else
  IP=$(curl -4 -fsS -m 8 https://api.ipify.org 2>/dev/null || true); VU=$(getent ahostsv4 "$DOMAINE" 2>/dev/null | awk 'NR==1{print $1}' || true)
  OU="$IP"; [ -n "$OU" ] || OU="l'adresse de ce serveur"
  if [ -n "$IP" ] && [ "$VU" = "$IP" ]; then echo "    Ouvre https://$DOMAINE (le certificat se crée tout seul, en une minute environ)."
  else echo "    Il reste le nom de domaine : chez ton hébergeur, crée un enregistrement A pour $DOMAINE vers $OU. Ouvre ensuite https://$DOMAINE."; fi
fi
grep -q '^RESEND_CLE=.' "$DIR/zidli.env" || echo "    Essai privé : connecte-toi avec ton adresse d'administration, puis lance ici « zidli-code » pour lire ton code."
echo "    Magasins, ventes et codes : zidli-gerer    Réglages : $DIR/zidli.env, puis « cd $DIR && docker compose up -d »"

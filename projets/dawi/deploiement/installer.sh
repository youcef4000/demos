#!/usr/bin/env bash
# Installe Dawi sur un VPS Ubuntu ou Debian, en root, depuis le dossier qui contient sites/dawi et projets/dawi :
#   bash projets/dawi/deploiement/installer.sh mon-domaine.com
# On peut le relancer : les réglages, les comptes et les fichiers restent. Pour mettre à jour, remplacer les deux dossiers et relancer.
set -euo pipefail
DOMAINE="${1:-}"; DIR=/opt/dawi; RACINE="$(cd "$(dirname "$0")/../../.." && pwd)"
[ "$(id -u)" = 0 ] || { echo "À lancer en root."; exit 1; }
[[ "$DOMAINE" =~ ^[a-z0-9.-]+\.[a-z]{2,}$ ]] || { echo "Donne le nom de domaine : bash installer.sh mon-domaine.com"; exit 1; }
[ -f "$RACINE/projets/dawi/serveur.mjs" ] && [ -f "$RACINE/sites/dawi/index.html" ] || { echo "Il manque sites/dawi ou projets/dawi à côté de ce script."; exit 1; }
demande() { local v; read -r -p "$1" v < /dev/tty; printf '%s' "$v"; }
demande_cle() { local v; read -r -s -p "$1" v < /dev/tty; echo > /dev/tty; printf '%s' "$v"; }

command -v docker >/dev/null 2>&1 || { echo "==> Installation de Docker"; curl -fsSL https://get.docker.com | sh; }
mkdir -p "$DIR"
if [ ! -f "$DIR/dawi.env" ]; then
  echo "==> Réglages (Entrée pour laisser vide ; les clés ne s'affichent pas)"
  ADMIN=$(demande "Ton adresse e-mail d'administration : ")
  FAL=$(demande_cle "Clé fal.ai (les deux moitiés : identifiant:secret) : "); FAL="${FAL#Key }"
  [ -z "$FAL" ] || [[ "$FAL" == ?*:?* ]] || { echo "Cette clé fal.ai est incomplète : il faut l'identifiant, deux points, puis le secret. Relance avec la clé entière."; exit 1; }
  RESEND=$(demande_cle "Clé Resend (e-mails de connexion, obligatoire) : ")
  DE=$(demande "Adresse d'envoi vérifiée chez Resend [bonjour@$DOMAINE] : ")
  CHARGILY=$(demande_cle "Clé secrète Chargily : ")
  STRIPE=$(demande_cle "Clé secrète Stripe (facultatif) : ")
  SIGNATURE=$(demande_cle "Secret du webhook Stripe (facultatif) : ")
  [ -n "$RESEND" ] || { echo "Sans clé Resend, personne ne peut se connecter. Relance quand tu l'as."; exit 1; }
  umask 077
  cat > "$DIR/dawi.env" <<EOF
DAWI_ADRESSE=https://$DOMAINE
DAWI_SECRET=$(openssl rand -hex 32)
DAWI_ADMINS=$ADMIN
FAL_CLE=$FAL
RESEND_CLE=$RESEND
COURRIEL_DE=Dawi <${DE:-bonjour@$DOMAINE}>
CHARGILY_CLE=$CHARGILY
STRIPE_CLE=$STRIPE
STRIPE_SIGNATURE=$SIGNATURE
EOF
  umask 022
fi

echo "==> Construction"
docker build -q -t dawi -f "$RACINE/projets/dawi/deploiement/Dockerfile" "$RACINE"
BLOC="$DOMAINE {
  encode zstd gzip
  request_body {
    max_size 15MB
  }
  reverse_proxy AMONT:8795
}"
SEUL=1; if ss -ltn 2>/dev/null | grep -qE ':(80|443)\s' && ! docker ps --format '{{.Names}}' | grep -q '^dawi-caddy'; then SEUL=0; fi
if [ "$SEUL" = 1 ]; then
  printf '%s\n' "${BLOC/AMONT/dawi}" > "$DIR/Caddyfile"
  cat > "$DIR/docker-compose.yml" <<'EOF'
name: dawi
services:
  dawi:
    image: dawi
    restart: unless-stopped
    env_file: ./dawi.env
    volumes: ["donnees:/donnees"]
  caddy:
    image: caddy:2
    restart: unless-stopped
    ports: ["80:80", "443:443", "443:443/udp"]
    volumes: ["./Caddyfile:/etc/caddy/Caddyfile:ro", "caddy:/data"]
    depends_on: [dawi]
volumes:
  donnees:
  caddy:
EOF
else
  # Un autre site occupe déjà ce serveur : Dawi écoute seulement en local, on ne touche pas à l'autre site.
  cat > "$DIR/docker-compose.yml" <<'EOF'
name: dawi
services:
  dawi:
    image: dawi
    restart: unless-stopped
    env_file: ./dawi.env
    ports: ["127.0.0.1:8795:8795"]
    volumes: ["donnees:/donnees"]
volumes:
  donnees:
EOF
fi
cd "$DIR"; docker compose up -d
E=0; for _ in $(seq 20); do docker compose exec -T dawi node -e "fetch('http://127.0.0.1:8795/api/sante').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))" && { E=1; break; }; sleep 2; done
[ "$E" = 1 ] || { echo "Dawi ne répond pas. Journal : cd $DIR && docker compose logs dawi"; exit 1; }
echo; echo "==> Dawi tourne."
if [ "$SEUL" = 1 ]; then echo "    Fais pointer $DOMAINE vers ce serveur, puis ouvre https://$DOMAINE (le certificat se crée tout seul)."
else echo "    Un autre site utilise déjà les ports 80 et 443. Ajoute ce bloc à son Caddyfile, puis recharge Caddy"; echo "    (si Caddy tourne dans Docker, relie-le d'abord : docker network connect dawi_default NOM_DU_CONTENEUR_CADDY) :"; echo; printf '%s\n' "${BLOC/AMONT/dawi-dawi-1}"; fi
echo "    Gestion : https://$DOMAINE/gestion/    Réglages : $DIR/dawi.env, puis « cd $DIR && docker compose up -d »"

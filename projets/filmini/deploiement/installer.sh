#!/usr/bin/env bash
# Installe Filmini sur un VPS Ubuntu ou Debian, en root, depuis le dossier qui contient sites/filmini et projets/filmini :
#   bash projets/filmini/deploiement/installer.sh mon-domaine.com
# On peut le relancer : les réglages, les comptes et les fichiers restent. Pour mettre à jour, remplacer les deux dossiers et relancer.
set -euo pipefail
DOMAINE="${1:-}"; DIR="${FILMINI_DIR:-/opt/filmini}"; HOOKED="${HOOKED_DIR:-/opt/hooked}"; COMMANDES="${FILMINI_COMMANDES:-/usr/local/bin}"; RACINE="$(cd "$(dirname "$0")/../../.." && pwd)"
[ "$(id -u)" = 0 ] || { echo "À lancer en root."; exit 1; }
[[ "$DOMAINE" =~ ^[a-z0-9.-]+\.[a-z]{2,}$ ]] || { echo "Donne le nom de domaine : bash installer.sh mon-domaine.com"; exit 1; }
[ -f "$RACINE/projets/filmini/serveur.mjs" ] && [ -f "$RACINE/sites/filmini/index.html" ] || { echo "Il manque sites/filmini ou projets/filmini à côté de ce script."; exit 1; }
demande() { local v; read -r -p "$1" v < /dev/tty; printf '%s' "$v"; }
demande_cle() { local v; read -r -s -p "$1" v < /dev/tty; echo > /dev/tty; printf '%s' "$v"; }
cle_openrouter() { local v; v=$(demande_cle "Clé OpenRouter (commence par sk-or-) : "); v="${v#Bearer }"; [ -z "$v" ] || [[ "$v" == sk-or-* ]] || { echo "Cette clé ne vient pas d'OpenRouter : elle doit commencer par sk-or-. Relance avec la bonne clé." > /dev/tty; exit 1; }; printf '%s' "$v"; }

command -v docker >/dev/null 2>&1 || { echo "==> Installation de Docker"; curl -fsSL https://get.docker.com | sh; }
mkdir -p "$DIR"
if [ ! -f "$DIR/filmini.env" ]; then
  echo "==> Réglages (Entrée pour laisser vide ; les clés ne s'affichent pas)"
  ADMIN=$(demande "Ton adresse e-mail d'administration : ")
  OPENROUTER=$(cle_openrouter)
  FAL=$(demande_cle "Clé fal.ai de secours (facultatif ; identifiant:secret) : "); FAL="${FAL#Key }"
  [ -z "$FAL" ] || [[ "$FAL" == ?*:?* ]] || { echo "Cette clé fal.ai est incomplète : il faut l'identifiant, deux points, puis le secret. Relance avec la clé entière."; exit 1; }
  echo "    Sans clé Resend, Filmini s'ouvre en essai privé : toi seul peux entrer. Tu pourras l'ajouter plus tard."
  RESEND=$(demande_cle "Clé Resend (e-mails de connexion ; Entrée pour l'essai privé) : "); DE=""
  [ -z "$RESEND" ] || DE=$(demande "Adresse d'envoi vérifiée chez Resend [bonjour@$DOMAINE] : ")
  CHARGILY=$(demande_cle "Clé secrète Chargily : ")
  STRIPE=$(demande_cle "Clé secrète Stripe (facultatif) : ")
  SIGNATURE=$(demande_cle "Secret du webhook Stripe (facultatif) : ")
  [[ "$ADMIN" == ?*@?*.?* ]] || { echo "Il faut ton adresse e-mail d'administration. Relance."; exit 1; }
  umask 077
  cat > "$DIR/filmini.env" <<EOF
FILMINI_ADRESSE=https://$DOMAINE
FILMINI_SECRET=$(openssl rand -hex 32)
FILMINI_ADMINS=$ADMIN
OPENROUTER_CLE=$OPENROUTER
FAL_CLE=$FAL
RESEND_CLE=$RESEND
COURRIEL_DE=Filmini <${DE:-bonjour@$DOMAINE}>
CHARGILY_CLE=$CHARGILY
STRIPE_CLE=$STRIPE
STRIPE_SIGNATURE=$SIGNATURE
EOF
  umask 022
elif ! grep -q '^OPENROUTER_CLE=' "$DIR/filmini.env"; then
  # Installation d'avant OpenRouter : on ajoute la clé, le reste ne bouge pas.
  OPENROUTER=$(cle_openrouter); printf 'OPENROUTER_CLE=%s\n' "$OPENROUTER" >> "$DIR/filmini.env"
fi

echo "==> Construction"
docker build -q -t filmini -f "$RACINE/projets/filmini/deploiement/Dockerfile" "$RACINE"
BLOC="$DOMAINE {
  encode zstd gzip
  request_body {
    max_size 15MB
  }
  reverse_proxy AMONT:8795
}"
# Trois cas : le serveur est libre ; Hooked Academy y tourne déjà et son Caddy sert aussi Filmini ; un autre site occupe les ports.
CADDY=""; RESEAU=""
if [ -f "$HOOKED/docker-compose.yml" ] && [ -f "$HOOKED/Caddyfile" ]; then
  CADDY=$(cd "$HOOKED" && docker compose ps -q caddy 2>/dev/null || true)
  [ -z "$CADDY" ] || RESEAU=$(docker inspect -f '{{range $k, $v := .NetworkSettings.Networks}}{{$k}} {{end}}' "$CADDY" | awk '{print $1}')
fi
if [ -n "$RESEAU" ]; then CAS=hooked
elif ss -ltn 2>/dev/null | grep -qE ':(80|443)\s' && ! docker ps --format '{{.Names}}' | grep -q '^filmini-caddy'; then CAS=autre
else CAS=libre; fi

{
  cat <<'EOF'
name: filmini
services:
  filmini:
    image: filmini
    restart: unless-stopped
    env_file: ./filmini.env
    volumes: ["donnees:/donnees"]
EOF
  case "$CAS" in
    hooked) printf '    networks: [hooked]\nnetworks:\n  hooked:\n    name: %s\n    external: true\nvolumes:\n  donnees:\n' "$RESEAU" ;;
    autre) printf '    ports: ["127.0.0.1:8795:8795"]\nvolumes:\n  donnees:\n' ;;
    libre) cat <<'EOF'
  caddy:
    image: caddy:2
    restart: unless-stopped
    ports: ["80:80", "443:443", "443:443/udp"]
    volumes: ["./Caddyfile:/etc/caddy/Caddyfile:ro", "caddy:/data"]
    depends_on: [filmini]
volumes:
  donnees:
  caddy:
EOF
    ;;
  esac
} > "$DIR/docker-compose.yml"
[ "$CAS" != libre ] || printf '%s\n' "${BLOC/AMONT/filmini}" > "$DIR/Caddyfile"

# « filmini-code » : le dernier code de connexion, pour l'essai privé
cat > "$COMMANDES/filmini-code" <<EOF
#!/usr/bin/env bash
cd "$DIR" && docker compose logs --no-log-prefix --since 10m filmini 2>/dev/null | grep -oE "[0-9]{3} [0-9]{3}, ton code" | tail -1 | grep . || echo "Aucun code depuis dix minutes. Demande-le d'abord sur le site : Se connecter."
EOF
chmod +x "$COMMANDES/filmini-code"

cd "$DIR"; docker compose up -d
E=0; for _ in $(seq 20); do docker compose exec -T filmini node -e "fetch('http://127.0.0.1:8795/api/sante').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))" && { E=1; break; }; sleep "${FILMINI_PAUSE:-2}"; done
[ "$E" = 1 ] || { echo "Filmini ne répond pas. Journal : cd $DIR && docker compose logs filmini"; exit 1; }

if [ "$CAS" = hooked ]; then
  # Le bloc est gardé à part : installer-vps.sh le remet dans le Caddyfile s'il est relancé.
  # Le Caddyfile est monté dans le conteneur : on écrit dedans sans le remplacer, sinon Caddy garde l'ancien.
  printf '\n%s\n' "${BLOC/AMONT/filmini}" > "$HOOKED/Caddyfile.filmini"
  if ! grep -qF "$DOMAINE {" "$HOOKED/Caddyfile"; then
    cp "$HOOKED/Caddyfile" "$HOOKED/Caddyfile.avant-filmini"; cat "$HOOKED/Caddyfile.filmini" >> "$HOOKED/Caddyfile"
    if ! { docker exec "$CADDY" caddy validate --config /etc/caddy/Caddyfile >/dev/null 2>&1 && docker exec "$CADDY" caddy reload --config /etc/caddy/Caddyfile >/dev/null 2>&1; }; then
      cat "$HOOKED/Caddyfile.avant-filmini" > "$HOOKED/Caddyfile"; rm -f "$HOOKED/Caddyfile.filmini"
      echo "Caddy refuse le nouveau réglage : l'ancien est remis, Hooked Academy n'a pas bougé. Envoie ce message à la personne qui t'aide."; exit 1
    fi
  fi
fi

echo; echo "==> Filmini tourne."
if [ "$CAS" = autre ]; then
  echo "    Un autre site utilise déjà les ports 80 et 443. Ajoute ce bloc à son Caddyfile, puis recharge Caddy :"; echo; printf '%s\n' "${BLOC/AMONT/127.0.0.1}"; echo
  echo "    Si Caddy tourne dans Docker : docker network connect filmini_default NOM_DU_CONTENEUR_CADDY, puis écris filmini-filmini-1 à la place de 127.0.0.1."
else
  IP=$(curl -4 -fsS -m 8 https://api.ipify.org 2>/dev/null || true); VU=$(getent ahostsv4 "$DOMAINE" 2>/dev/null | awk 'NR==1{print $1}' || true)
  OU="$IP"; [ -n "$OU" ] || OU="l'adresse de ce serveur"
  if [ -n "$IP" ] && [ "$VU" = "$IP" ]; then echo "    Ouvre https://$DOMAINE (le certificat se crée tout seul, en une minute environ)."
  else echo "    Il reste le nom de domaine : chez ton hébergeur, crée un enregistrement A pour $DOMAINE vers $OU. Ouvre ensuite https://$DOMAINE."; fi
fi
grep -q '^RESEND_CLE=.' "$DIR/filmini.env" || echo "    Essai privé : connecte-toi avec ton adresse d'administration, puis lance ici « filmini-code » pour lire ton code."
echo "    Gestion : https://$DOMAINE/gestion/    Réglages : $DIR/filmini.env, puis « cd $DIR && docker compose up -d »"

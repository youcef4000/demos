#!/usr/bin/env bash
# Installe Chhal sur un VPS Ubuntu ou Debian, en root, depuis le dossier qui contient sites/chhal et projets/chhal :
#   bash projets/chhal/deploiement/installer.sh mon-domaine.com
# On peut le relancer : les réglages, les prix partagés et les promos restent. Pour mettre à jour, remplacer les deux dossiers et relancer.
set -euo pipefail
DOMAINE="${1:-}"; DIR="${CHHAL_DIR:-/opt/chhal}"; HOOKED="${HOOKED_DIR:-/opt/hooked}"; COMMANDES="${CHHAL_COMMANDES:-/usr/local/bin}"; RACINE="$(cd "$(dirname "$0")/../../.." && pwd)"
[ "$(id -u)" = 0 ] || { echo "À lancer en root."; exit 1; }
[[ "$DOMAINE" =~ ^[a-z0-9.-]+\.[a-z]{2,}$ ]] || { echo "Donne le nom de domaine : bash installer.sh mon-domaine.com"; exit 1; }
[ -f "$RACINE/projets/chhal/serveur.mjs" ] && [ -f "$RACINE/sites/chhal/index.html" ] || { echo "Il manque sites/chhal ou projets/chhal à côté de ce script."; exit 1; }
demande_cle() { local v; read -r -s -p "$1" v < /dev/tty; echo > /dev/tty; printf '%s' "$v"; }

command -v docker >/dev/null 2>&1 || { echo "==> Installation de Docker"; curl -fsSL https://get.docker.com | sh; }
mkdir -p "$DIR"
if [ ! -f "$DIR/chhal.env" ]; then
  echo "==> Réglages (Entrée pour laisser vide ; la clé ne s'affiche pas)"
  CLE=$(demande_cle "Clé OpenRouter, pour lire les photos d'affiches (facultatif) : ")
  umask 077
  cat > "$DIR/chhal.env" <<EOF
CHHAL_ADRESSE=https://$DOMAINE
CHHAL_SECRET=$(openssl rand -hex 32)
OPENROUTER_CLE=$CLE
CHHAL_LECTURES=300
EOF
  umask 022
fi

echo "==> Construction"
docker build -q -t chhal -f "$RACINE/projets/chhal/deploiement/Dockerfile" "$RACINE"
BLOC="$DOMAINE {
  encode zstd gzip
  request_body {
    max_size 4MB
  }
  reverse_proxy AMONT:8798
}"
# Trois cas : le serveur est libre ; Hooked Academy y tourne déjà et son Caddy sert aussi Chhal ; un autre site occupe les ports.
CADDY=""; RESEAU=""
if [ -f "$HOOKED/docker-compose.yml" ] && [ -f "$HOOKED/Caddyfile" ]; then
  CADDY=$(cd "$HOOKED" && docker compose ps -q caddy 2>/dev/null || true)
  [ -z "$CADDY" ] || RESEAU=$(docker inspect -f '{{range $k, $v := .NetworkSettings.Networks}}{{$k}} {{end}}' "$CADDY" | awk '{print $1}')
fi
if [ -n "$RESEAU" ]; then CAS=hooked
elif ss -ltn 2>/dev/null | grep -qE ':(80|443)\s' && ! docker ps --format '{{.Names}}' | grep -q '^chhal-caddy'; then CAS=autre
else CAS=libre; fi

{
  cat <<'EOF'
name: chhal
services:
  chhal:
    image: chhal
    restart: unless-stopped
    env_file: ./chhal.env
    volumes: ["donnees:/donnees"]
EOF
  case "$CAS" in
    hooked) printf '    networks: [hooked]\nnetworks:\n  hooked:\n    name: %s\n    external: true\nvolumes:\n  donnees:\n' "$RESEAU" ;;
    autre) printf '    ports: ["127.0.0.1:8798:8798"]\nvolumes:\n  donnees:\n' ;;
    libre) cat <<'EOF'
  caddy:
    image: caddy:2
    restart: unless-stopped
    ports: ["80:80", "443:443", "443:443/udp"]
    volumes: ["./Caddyfile:/etc/caddy/Caddyfile:ro", "caddy:/data"]
    depends_on: [chhal]
volumes:
  donnees:
  caddy:
EOF
    ;;
  esac
} > "$DIR/docker-compose.yml"
[ "$CAS" != libre ] || printf '%s\n' "${BLOC/AMONT/chhal}" > "$DIR/Caddyfile"

# « chhal-gerer » : ce qui est partagé, les commerçants vérifiés, les promos à retirer
cat > "$COMMANDES/chhal-gerer" <<EOF
#!/usr/bin/env bash
cd "$DIR" && docker compose exec -T chhal node --disable-warning=ExperimentalWarning projets/chhal/outils/gerer.mjs "\$@"
EOF
chmod +x "$COMMANDES/chhal-gerer"

cd "$DIR"; docker compose up -d
E=0; for _ in $(seq 20); do docker compose exec -T chhal node -e "fetch('http://127.0.0.1:8798/api/sante').then((r) => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))" && { E=1; break; }; sleep "${CHHAL_PAUSE:-2}"; done
[ "$E" = 1 ] || { echo "Chhal ne répond pas. Journal : cd $DIR && docker compose logs chhal"; exit 1; }

if [ "$CAS" = hooked ]; then
  # Si installer-vps.sh de Hooked Academy est relancé, il réécrit son Caddyfile sans ce bloc : relancer alors ce script-ci, qui le remet.
  # Le Caddyfile est monté dans le conteneur : on écrit dedans sans le remplacer, sinon Caddy garde l'ancien.
  printf '\n%s\n' "${BLOC/AMONT/chhal}" > "$HOOKED/Caddyfile.chhal"
  if ! grep -qF "$DOMAINE {" "$HOOKED/Caddyfile"; then
    cp "$HOOKED/Caddyfile" "$HOOKED/Caddyfile.avant-chhal"; cat "$HOOKED/Caddyfile.chhal" >> "$HOOKED/Caddyfile"
    if ! { docker exec "$CADDY" caddy validate --config /etc/caddy/Caddyfile >/dev/null 2>&1 && docker exec "$CADDY" caddy reload --config /etc/caddy/Caddyfile >/dev/null 2>&1; }; then
      cat "$HOOKED/Caddyfile.avant-chhal" > "$HOOKED/Caddyfile"; rm -f "$HOOKED/Caddyfile.chhal"
      echo "Caddy refuse le nouveau réglage : l'ancien est remis, Hooked Academy n'a pas bougé. Envoie ce message à la personne qui t'aide."; exit 1
    fi
  fi
fi

echo; echo "==> Chhal tourne."
if [ "$CAS" = autre ]; then
  echo "    Un autre site utilise déjà les ports 80 et 443. Ajoute ce bloc à son Caddyfile, puis recharge Caddy :"; echo; printf '%s\n' "${BLOC/AMONT/127.0.0.1}"; echo
  echo "    Si Caddy tourne dans Docker : docker network connect chhal_default NOM_DU_CONTENEUR_CADDY, puis écris chhal-chhal-1 à la place de 127.0.0.1."
else
  IP=$(curl -4 -fsS -m 8 https://api.ipify.org 2>/dev/null || true); VU=$(getent ahostsv4 "$DOMAINE" 2>/dev/null | awk 'NR==1{print $1}' || true)
  OU="$IP"; [ -n "$OU" ] || OU="l'adresse de ce serveur"
  if [ -n "$IP" ] && [ "$VU" = "$IP" ]; then echo "    Ouvre https://$DOMAINE (le certificat se crée tout seul, en une minute environ)."
  else echo "    Il reste le nom de domaine : chez ton hébergeur, crée un enregistrement A pour $DOMAINE vers $OU. Ouvre ensuite https://$DOMAINE."; fi
fi
echo "    Commerçants et promos : chhal-gerer    Réglages : $DIR/chhal.env, puis « cd $DIR && docker compose up -d »"

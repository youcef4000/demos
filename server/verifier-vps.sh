#!/usr/bin/env bash
# Contrôle de sécurité du VPS, en root. Il LIT seulement : il ne change rien, n'arrête rien, n'affiche ni clé ni adresse IP.
#   bash /opt/hooked/demos/server/verifier-vps.sh
set -uo pipefail
[ "$(id -u)" = 0 ] || { echo "À lancer en root."; exit 1; }
DIR=/opt/hooked
bien() { echo "OK         $1"; }
voir() { echo "À VOIR     $1"; }
info() { echo "           $1"; }

echo "=== Contrôle du VPS ($(date -u +%F)) ==="
. /etc/os-release 2>/dev/null; info "Système : ${PRETTY_NAME:-inconnu}"

# Mises à jour du système
N=$(apt-get -s upgrade 2>/dev/null | grep -c '^Inst' || true); S=$(apt-get -s upgrade 2>/dev/null | grep '^Inst' | grep -ci security || true)
[ "${S:-0}" = 0 ] && bien "aucune mise à jour de sécurité connue en attente ($N mise(s) à jour en tout)" || voir "$S mise(s) à jour de sécurité en attente"
systemctl is-enabled -q unattended-upgrades 2>/dev/null && bien "mises à jour de sécurité automatiques" || voir "mises à jour de sécurité automatiques absentes"
[ -f /var/run/reboot-required ] && voir "un redémarrage est demandé par le système"

# Accès SSH
R=$(sshd -T 2>/dev/null)
if [ -n "$R" ]; then
  grep -q '^passwordauthentication no' <<<"$R" && bien "SSH : connexion par mot de passe fermée" || voir "SSH : la connexion par mot de passe est ouverte"
  info "SSH : root = $(awk '/^permitrootlogin/{print $2}' <<<"$R"), clés autorisées pour root = $(grep -c '^[^#]' /root/.ssh/authorized_keys 2>/dev/null || true)"
fi
systemctl is-active -q fail2ban 2>/dev/null && bien "fail2ban actif (bloque les robots SSH)" || voir "fail2ban absent"
E1=$(journalctl -u ssh -u sshd --since "24 hours ago" 2>/dev/null | grep -c 'Failed password' || true); info "SSH : $E1 mot(s) de passe faux en 24 h"

# Pare-feu et ports
command -v ufw >/dev/null && ufw status | grep -q '^Status: active' && bien "pare-feu actif" || voir "pare-feu inactif"
P=$(ss -Hltn 2>/dev/null | awk '{print $4}' | grep -vE '^(127\.|\[::1\])' | sed 's/.*://' | sort -un | tr '\n' ' ')
AUTRES=$(tr ' ' '\n' <<<"$P" | grep -vE '^(22|80|443|)$' | tr '\n' ' ')
[ -z "${AUTRES// /}" ] && bien "ports ouverts vers l'extérieur : $P" || voir "autres ports à l'écoute : $AUTRES(le pare-feu peut les fermer)"

# Conteneurs
if command -v docker >/dev/null; then
  docker ps --format '{{.Names}} : {{.Status}}' | while read -r l; do info "$l"; done
  C=$(cd "$DIR" 2>/dev/null && docker compose ps -q academy 2>/dev/null)
  if [ -n "$C" ]; then
    [ "$(docker inspect -f '{{.Config.User}}' "$C")" = node ] && bien "Hooked Academy ne tourne pas en root" || voir "Hooked Academy tourne en root"
    info "fichiers ouverts par le serveur : $(docker exec "$C" sh -c 'ls /proc/1/fd | wc -l; echo sur; ulimit -n' | tr '\n' ' ')"
    B=$(docker exec "$C" sh -c 'ls /data/sauvegardes | tail -1; ls /data/sauvegardes | wc -l' 2>/dev/null | tr '\n' ' ')
    [ -n "${B// /}" ] && bien "dernière sauvegarde, nombre : $B" || voir "aucune sauvegarde trouvée"
  fi
fi

# Fichiers de réglages, disque, mise à jour automatique
for f in "$DIR"/.env "$DIR"/*.env /opt/*/*.env; do
  [ -f "$f" ] || continue
  M=$(stat -c %a "$f"); [ "${M: -2}" = 00 ] && bien "$f lisible par root seul" || voir "$f est lisible par d'autres comptes (droits $M)"
done
D=$(df --output=pcent / | tail -1 | tr -dc 0-9); [ "$D" -lt 80 ] && bien "disque rempli à $D %" || voir "disque rempli à $D %"
systemctl is-active -q hooked-maj.timer 2>/dev/null && bien "mise à jour automatique du site active" || voir "mise à jour automatique du site arrêtée"
for g in /opt/*/.git /opt/*/*/.git; do [ -d "$g" ] && info "dépôt ${g%/.git} : $(git -C "${g%/.git}" remote get-url origin 2>/dev/null | sed -E 's#//[^/@]+@#//#')"; done
echo "=== Fin. Copie ce texte et envoie-le. ==="

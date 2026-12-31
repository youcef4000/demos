#!/usr/bin/env bash
# Prépare le VPS au passage du dépôt « demos » en privé, en root :
#   bash /opt/hooked/demos/server/depot-prive.sh
#
# Le VPS lit aujourd'hui le dépôt sans mot de passe. Ce script lui donne sa propre clé, en lecture seule, puis change
# l'adresse du dépôt SEULEMENT si la clé fonctionne. Le site ne s'arrête pas, on peut relancer le script sans risque.
# À faire avant de rendre le dépôt privé : la clé marche aussi avec un dépôt public.
set -euo pipefail

DEPOT="${DEPOT_DIR:-/opt/hooked/demos}"
SSH_DIR="${CLE_DIR:-/root/.ssh}"
CLE="$SSH_DIR/hooked_demos_deploy"
HOTES="$SSH_DIR/hooked_github_hosts"
ADRESSE=git@github.com:youcef4000/demos.git

[ "$(id -u)" = 0 ] || { echo "À lancer en root."; exit 1; }
[ -d "$DEPOT/.git" ] || { echo "Dépôt introuvable : $DEPOT"; exit 1; }

mkdir -p "$SSH_DIR" && chmod 700 "$SSH_DIR"
[ -f "$CLE" ] || ssh-keygen -q -t ed25519 -N '' -C "vps-hooked-academy" -f "$CLE"
# Clé publique officielle de GitHub (https://api.github.com/meta) : le VPS ne parle à aucun autre serveur
echo 'github.com ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl' > "$HOTES"
SSH_CMD="ssh -i $CLE -o IdentitiesOnly=yes -o BatchMode=yes -o ConnectTimeout=15 -o UserKnownHostsFile=$HOTES -o StrictHostKeyChecking=yes"
marche() { GIT_SSH_COMMAND="$SSH_CMD" git ls-remote "$ADRESSE" refs/heads/main 2>/dev/null | grep -q refs/heads/main; }

if ! marche; then
  echo
  echo "==> Ajoute cette clé sur GitHub : dépôt demos → Settings → Deploy keys → Add deploy key"
  echo "    Titre : VPS Hooked Academy. NE PAS cocher « Allow write access »."
  echo
  cat "$CLE.pub"
  echo
  for essai in 1 2 3; do
    read -r -p "Appuie sur Entrée quand la clé est ajoutée… " _ < /dev/tty
    marche && break
    [ "$essai" = 3 ] || echo "    GitHub ne reconnaît pas encore la clé. Vérifie qu'elle est copiée en entier, puis réessaie."
  done
fi
if ! marche; then
  echo "La clé ne marche pas encore. Rien n'a changé : le site et ses mises à jour continuent comme avant. Relance ce script."
  exit 1
fi

AVANT=$(git -C "$DEPOT" remote get-url origin)
git -C "$DEPOT" config core.sshCommand "$SSH_CMD"
git -C "$DEPOT" remote set-url origin "$ADRESSE"
if ! git -C "$DEPOT" fetch -q origin main; then
  git -C "$DEPOT" remote set-url origin "$AVANT"
  git -C "$DEPOT" config --unset core.sshCommand || true
  echo "La mise à jour de test a échoué : l'ancienne adresse est remise, rien n'a changé."
  exit 1
fi
echo
echo "==> C'est prêt : le VPS lit le dépôt avec sa clé. Tu peux rendre le dépôt privé, le site continuera de se mettre à jour."

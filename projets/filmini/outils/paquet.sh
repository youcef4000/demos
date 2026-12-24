#!/usr/bin/env bash
# Prépare l'archive à remettre à un acheteur : le site, le serveur et l'installation, sans données ni clés.
set -euo pipefail
cd "$(dirname "$0")/../../.."; F="${1:-$PWD/filmini.tar.gz}"
tar --exclude='projets/filmini/essais' --exclude='projets/filmini/donnees' --exclude='*.db*' --exclude='.env*' -czf "$F" sites/filmini projets/filmini
echo "$F ($(du -h "$F" | cut -f1))"

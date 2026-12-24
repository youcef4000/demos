#!/usr/bin/env bash
# Prépare l'archive à remettre à un acheteur : le site, le serveur et l'installation, sans données ni clés.
set -euo pipefail
cd "$(dirname "$0")/../../.."; F="${1:-$PWD/dawi.tar.gz}"
tar --exclude='projets/dawi/essais' --exclude='projets/dawi/donnees' --exclude='*.db*' --exclude='.env*' -czf "$F" sites/dawi projets/dawi
echo "$F ($(du -h "$F" | cut -f1))"

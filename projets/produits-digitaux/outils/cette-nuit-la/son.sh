#!/usr/bin/env bash
# Le son du cadeau : de vraies vagues, enregistrées de nuit. Aucune musique, aucun instrument, rien de synthétique.
# Source : Felix Blume, plage de Klong Muang (Thaïlande), 19/10/2018, domaine public, via radio aporee / archive.org.
# Usage : bash son.sh [dossier où garder les originaux]     (ffmpeg et curl)
set -euo pipefail
ICI=$(cd "$(dirname "$0")" && pwd); SORTIE="$ICI/../../../../sites/cette-nuit-la/sons"; SRC=${1:-$(mktemp -d)}; mkdir -p "$SORTIE" "$SRC"
prendre() { [ -s "$SRC/$1.mp3" ] || curl -fsSL -o "$SRC/$1.mp3" "https://archive.org/download/$1/$2"; }
prendre aporee_47896_54429 "$(curl -fsS https://archive.org/metadata/aporee_47896_54429/files | grep -o '"name":"[^"]*\.mp3"' | head -1 | cut -d'"' -f4)"
prendre aporee_47950_54511 "$(curl -fsS https://archive.org/metadata/aporee_47950_54511/files | grep -o '"name":"[^"]*\.mp3"' | head -1 | cut -d'"' -f4)"
A="$SRC/aporee_47896_54429.mp3"; B="$SRC/aporee_47950_54511.mp3"
DOUX='highpass=f=35,highshelf=f=5500:g=-2.5'   # on retire le grondement et on adoucit l'aigu, rien d'autre
FIN='alimiter=limit=0.79:attack=8:release=120:level=false,aresample=44100'
# Boucle du site : 60 s, du creux d'une vague au creux d'une autre (le fondu de raccord est fait dans js/son.js).
ffmpeg -y -v error -ss 48.6 -t 60.4 -i "$A" -af "$DOUX,volume=${GAIN_A:-4.2}dB,$FIN" -c:a libmp3lame -b:a 112k -map_metadata -1 "$SORTIE/mer.mp3"
# Fichier à garder : 5 minutes, les deux prises de la même nuit enchaînées en fondu.
ffmpeg -y -v error -i "$A" -i "$B" -filter_complex "[0]$DOUX,volume=${GAIN_A:-4.2}dB,atrim=0:178,asetpts=N/SR/TB[a];[1]$DOUX,volume=${GAIN_B:-1}dB,atrim=2:134,asetpts=N/SR/TB[b];[a][b]acrossfade=d=10:c1=qsin:c2=qsin,atrim=0:300,afade=t=in:d=3,afade=t=out:st=290:d=10,$FIN" -c:a libmp3lame -b:a 128k -map_metadata -1 -metadata title="La mer, la nuit" -metadata comment="Enregistrement : Felix Blume, domaine public" "$SORTIE/mer-5-minutes.mp3"
ls -l "$SORTIE"

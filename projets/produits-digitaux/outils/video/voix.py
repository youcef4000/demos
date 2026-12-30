"""Prépare la voix d'une vidéo : la réécoute, vérifie le texte et note l'instant de chaque repère.

Usage : python voix.py <veille|veille-releve|planner> <prise.wav> <dossier de travail>
Écrit voix.wav (silences trop longs raccourcis) et reperes.json, que suivent filmer.js, compo.html et sons.py.
Installation, une fois : python3 -m venv oreille && oreille/bin/pip install faster-whisper numpy (gratuit, tourne sur place).
Le texte, la voix choisie et les mots repères sont dans <produit>/voix.json.
"""
import json, re, subprocess, sys, unicodedata, wave
from pathlib import Path
import numpy as np
from faster_whisper import WhisperModel

SR, AVANT, PAUSE = 48000, 0.2, 0.3  # silence avant la voix, pause la plus longue gardée entre deux phrases
fiche = json.loads((Path(__file__).parent / sys.argv[1] / 'voix.json').read_text('utf8'))
prise, dossier = sys.argv[2], Path(sys.argv[3])

def lire(f, sr):
    return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', str(f), '-ac', '1', '-ar', str(sr), '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32)

def nu(t):  # « Résilies, » -> « resilies »
    return re.sub(r"[^a-z0-9]", '', unicodedata.normalize('NFD', t.lower()).encode('ascii', 'ignore').decode())

def ecrire(f, son):
    with wave.open(str(f), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes((np.clip(son, -1, 1) * 32767).astype('<i2').tobytes())

# 1. Raccourcir les silences, d'après le volume réel (jamais dans un mot)
son = lire(prise, SR); pas = SR // 100
volume = np.sqrt(np.convolve(son ** 2, np.ones(pas) / pas, 'same'))[::pas]
muet = volume < max(volume.max() * 0.018, 1e-4)
parle = np.flatnonzero(~muet); morceaux = []; debut = max(0, parle[0] - 3)
for a, b in zip(parle[:-1], parle[1:]):
    if (b - a) / 100 > PAUSE:
        g = int(PAUSE * 50); morceaux.append((debut, a + g)); debut = b - g
morceaux.append((debut, min(len(volume), parle[-1] + 12)))
bouts = [np.zeros(int(AVANT * SR), np.float32)]
for a, b in morceaux:
    x = son[a * pas : b * pas].copy(); m = min(len(x) // 2, SR // 200)
    x[:m] *= np.linspace(0, 1, m); x[-m:] *= np.linspace(1, 0, m); bouts.append(x)
son = np.concatenate(bouts); ecrire(dossier / 'voix.wav', son)

# 2. Réécouter
modele = WhisperModel('deepdml/faster-whisper-large-v3-turbo-ct2', device='cpu', compute_type='int8', cpu_threads=4)
segments, _ = modele.transcribe(lire(dossier / 'voix.wav', 16000), language=fiche.get('langue', 'fr'), word_timestamps=True, condition_on_previous_text=False)
mots = [(w.word.strip(), w.start, w.end) for s in segments for w in s.words]

# 3. Les repères, cherchés dans l'ordre du texte
reperes, i = {}, 0
for nom, choix in fiche['reperes'].items():
    k = next((k for k in range(i, len(mots)) if any(nu(mots[k][0]).startswith(c) for c in choix)), None)
    if k is None: sys.exit(f'Repère introuvable : {nom} {choix}\n' + ' '.join(m[0] for m in mots))
    reperes[nom] = round(mots[k][1], 3); i = k + 1
reperes['fin_voix'] = round(len(son) / SR, 3)
(dossier / 'reperes.json').write_text(json.dumps(reperes, indent=1), 'utf8')
print(' '.join(m[0] for m in mots)); print(reperes)

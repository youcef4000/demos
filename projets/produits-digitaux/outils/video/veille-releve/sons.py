"""Bande-son de la vidéo 2 de Veille : une cloche au chiffre, une montée pour l'année, une note par paiement trouvé."""
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parents[1]))
from sonorites import Piste, cloche, pince, souffle

piste = Piste(float(sys.argv[2])); poser = piste.poser; piste.nappe()
r = json.load(open(sys.argv[3], encoding='utf8'))  # repères de la voix, en secondes (mêmes calculs que temps.js)
T2, T3 = r['trouver'] - 0.2, r['gratuit'] - 0.13

for k in range(13): poser(pince(81 + (k % 3) * 2, 0.25), r['moyenne'] + 1.1 + k * 0.1, 0.1)  # les 13 lunes
for k in range(9): poser(pince(64 + k * 2, 0.3), r['an'] - 0.2 + k * 0.06, 0.16)
poser(cloche(76), r['an'] + 0.4, 0.3)
for k in range(4): poser(pince((72, 69, 67, 67)[k]), r['premier'] - 0.1 + k * 0.16, 0.24)
poser(souffle(), T2 - 0.1, 0.9)
poser(pince(76), r['releve'] + 0.07, 0.25)
for k, note in enumerate((69, 72, 74, 76, 79, 81, 84)): poser(pince(note), r['releve'] + 1.4 + k * 0.06, 0.2)
poser(souffle(), T3 - 0.35, 0.9)
for k, m in enumerate((69, 76, 81)): poser(cloche(m, 3), T3 + 0.1 + k * 0.12, 0.2)
piste.ecrire(sys.argv[1])

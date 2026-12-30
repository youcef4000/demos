"""Bande-son de la vidéo 1 de Veille : une note par carte, une cloche au total, une nappe douce."""
import json, sys
from pathlib import Path
sys.path.insert(0, str(Path(__file__).parents[1]))
from sonorites import Piste, cloche, pince, souffle

piste = Piste(float(sys.argv[2])); poser = piste.poser; piste.nappe()
r = json.load(open(sys.argv[3], encoding='utf8'))  # repères de la voix, en secondes (mêmes calculs que temps.js)

for k, note in enumerate((69, 72, 74, 76, 67, 79, 81)):  # les cartes : ça monte
    poser(pince(note), r[f'c{k}'] + 0.23, 0.34)
T2, T3 = r['appli'] - 0.27, r['gratuit'] - 0.13
T1 = max(r['total'] - 0.27, r['c6'] + 0.57)
poser(souffle(), T1 - 0.05, 0.9)
poser(cloche(69), T1 + 0.3, 0.4); poser(cloche(45, 1.6), T1 + 0.3, 0.4)
poser(souffle(), T2 - 0.1, 0.9); poser(pince(76), r['previent'] - 0.2, 0.25); poser(pince(81), r['resilies'] - 0.27, 0.2)
poser(souffle(), T3 - 0.35, 0.9)
for k, m in enumerate((69, 76, 81)): poser(cloche(m, 3), T3 + 0.1 + k * 0.12, 0.2)
piste.ecrire(sys.argv[1])

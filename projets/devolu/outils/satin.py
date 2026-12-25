"""Le satin du site : une photo Pexels (n° 7717488) passée en niveaux de gris, que la page teinte en champagne ou en bordeaux.
python3 satin.py photo.jpg   → sites/devolu/img/satin.webp (gris, pour l'animation), satin-champagne.webp et satin-bordeaux.webp (sans animation)"""
import sys
from pathlib import Path
import numpy as np
from PIL import Image
SORTIE = Path(__file__).resolve().parents[3] / 'sites/devolu/img'
# Mêmes teintes que dans sites/devolu/js/satin.js
CHAMPAGNE = [(0, '#c3a78f'), (.35, '#dcc7b3'), (.65, '#ebdccc'), (.88, '#f6ecdf'), (1, '#fffaf1')]
BORDEAUX = [(0, '#1a040a'), (.35, '#38091a'), (.65, '#560f24'), (.88, '#7d2439'), (1, '#944050')]
def boite(x, r):
    """Moyenne glissante sur un carré de côté 2r+1."""
    for axe in (0, 1):
        p = np.pad(x, [(r + 1, r) if k == axe else (0, 0) for k in (0, 1)], mode='edge').cumsum(axe); n = x.shape[axe]
        x = (np.take(p, range(2 * r + 1, 2 * r + 1 + n), axe) - np.take(p, range(n), axe)) / (2 * r + 1)
    return x
def lisse(x, r, e):
    """Filtre guidé : efface le grain de la photo et garde l'arête des plis."""
    m = boite(x, r); v = boite(x * x, r) - m * m; k = v / (v + e); return boite(k, r) * x + boite(m * (1 - k), r)
a = Image.open(sys.argv[1]).convert('L'); a = np.asarray(a.resize((1600, round(a.height * 1600 / a.width)), Image.LANCZOS), float)
a = lisse(lisse(a, 9, 160), 5, 60)
L = a; bas, haut = np.percentile(L, [1, 99.2]); L = np.clip((L - bas) / (haut - bas), 0, 1)
Image.fromarray((L * 255).astype('uint8')).save(SORTIE / 'satin.webp', quality=93, method=6)
def teinte(stops):
    c = np.array([[int(s[1][i:i + 2], 16) for i in (1, 3, 5)] for s in stops], float)
    return Image.fromarray(np.stack([np.interp(L, [s[0] for s in stops], c[:, k]) for k in range(3)], -1).astype('uint8'))
for nom, s in (('champagne', CHAMPAGNE), ('bordeaux', BORDEAUX)): teinte(s).save(SORTIE / f'satin-{nom}.webp', quality=88, method=6)

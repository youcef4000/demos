"""Prépare les photos du site : cadrage, étalonnage commun (bruns violacés, lumière chaude), WebP.
   python3 projets/devolu/outils/photos.py DOSSIER_DES_ORIGINAUX     (sources : projets/devolu/PHOTOS.md)"""
import sys
import numpy as np
from PIL import Image
from pathlib import Path

SRC = Path(sys.argv[1]); OUT = Path(__file__).resolve().parents[3] / 'sites/devolu/img'

def cadre(im, ratio, cx=.5, cy=.5, zoom=1.0):
    w, h = im.size
    cw, ch = (w, w / ratio) if w / h < ratio else (h * ratio, h)
    cw, ch = cw / zoom, ch / zoom
    x = min(max(cx * w - cw / 2, 0), w - cw); y = min(max(cy * h - ch / 2, 0), h - ch)
    return im.crop((round(x), round(y), round(x + cw), round(y + ch)))

def etalonne(im, force=.5, expo=.9, vignette=.55, sat=.8):
    a = np.asarray(im.convert('RGB')).astype('float32') / 255
    a = np.clip(a * expo, 0, 1) ** 1.12
    l = (a @ np.array([.2126, .7152, .0722], 'float32'))[..., None]
    p = np.array([0, .25, .55, .8, 1.]); c = np.array([[16, 8, 11], [64, 33, 35], [150, 104, 84], [222, 196, 170], [246, 238, 228]], float) / 255
    ton = np.stack([np.interp(l[..., 0], p, c[:, k]) for k in range(3)], -1)
    a = l + (a - l) * sat
    a = a * (1 - force) + ton * force
    h, w = l.shape[:2]; yy, xx = np.mgrid[0:h, 0:w]
    r = np.hypot((xx / w - .5) * 1.05, (yy / h - .5) * 1.05)
    a *= (1 - vignette * np.clip((r - .28) / .5, 0, 1) ** 1.6)[..., None]
    return Image.fromarray((np.clip(a, 0, 1) * 255).astype('uint8'))

def ecrit(im, dossier, nom, larg, q=80):
    im = im.resize((larg, round(larg * im.height / im.width)), Image.LANCZOS)
    f = OUT / dossier / f'{nom}.webp'; im.save(f, quality=q, method=6); return f.stat().st_size // 1024

R = 4 / 5
# nom : (cadrage), réglages d'étalonnage. Les quatre premières sont déjà dans la bonne lumière.
PIECES = {
    'sac': (dict(), None), 'montre': (dict(), None), 'bague': (dict(), None), 'escarpins': (dict(), None),
    'richelieus': (dict(cx=.75, cy=.62, zoom=1.75), dict(force=.45, expo=.88, sat=.85)),
    'costume': (dict(cx=.52, cy=.5), dict(force=.55, expo=.95, sat=.5)),
    'coupe': (dict(cx=.5, cy=.5), dict(force=.62, expo=.72, sat=.4, vignette=.75)),
    'manchettes': (dict(cx=.40, cy=.585, zoom=2.5), dict(force=.55, expo=.85, sat=.45)),
    'robe': (dict(cx=.24, cy=.6), dict(force=.35, expo=.8, sat=.8, vignette=.75)),
    'lunettes': (dict(cx=.5, cy=.5, zoom=1.35), dict(force=.6, expo=.68, sat=.6, vignette=.8)),
    'cartable': (dict(cx=.49, cy=.52, zoom=1.6), dict(force=.6, expo=.85, sat=.5, vignette=.7)),
    'appareils': (dict(cx=.42, cy=.6), dict(force=.7, expo=.8, sat=.4, vignette=.7)),
    'livres': (dict(cx=.5, cy=.5), dict(force=.4, expo=.95, sat=.75, vignette=.7)),
}
# Détails tirés des mêmes photos, pour les fiches
DETAILS = {
    'sac-1': ('sac', dict(cx=.46, cy=.62, zoom=2.4)), 'sac-2': ('sac', dict(cx=.5, cy=.38, zoom=2.2)), 'sac-3': ('sac', dict(cx=.7, cy=.75, zoom=2.4)),
    'montre-1': ('montre', dict(cx=.44, cy=.55, zoom=2.4)), 'montre-2': ('montre', dict(cx=.5, cy=.4, zoom=2.6)), 'montre-3': ('montre', dict(cx=.76, cy=.52, zoom=2.4)),
    'bague-1': ('bague', dict(cx=.46, cy=.46, zoom=2.6)), 'bague-2': ('bague', dict(cx=.62, cy=.32, zoom=2.2)), 'bague-3': ('bague', dict(cx=.34, cy=.7, zoom=2.2)),
    'escarpins-1': ('escarpins', dict(cx=.4, cy=.66, zoom=2.2)), 'escarpins-2': ('escarpins', dict(cx=.68, cy=.6, zoom=2.4)), 'escarpins-3': ('escarpins', dict(cx=.55, cy=.5, zoom=2.0)),
}
MUSEE = {'boite': (1500, None)}

def ouvre(n):
    f = next(p for p in SRC.iterdir() if p.stem == n); return Image.open(f).convert('RGB')

if __name__ == '__main__':
    for n, (c, e) in PIECES.items():
        im = cadre(ouvre(n), R, **c)
        if n == 'coupe':  # plaque d'immatriculation effacée
            w, h = im.size; z = tuple(round(v) for v in (-.01 * w, .74 * h, .21 * w, .845 * h))
            z = (0, z[1], z[2], z[3]); im.paste(im.crop(z).resize((3, 2), Image.BOX).resize((z[2] - z[0], z[3] - z[1]), Image.BICUBIC), z[:2])
        im = etalonne(im, **e) if e else im
        print(n, ecrit(im, 'pieces', n, 1000 if n in ('sac', 'montre', 'bague', 'escarpins') else 900), end=' ')
        ecrit(im, 'pieces', n + '-p', 480, 74)
    for n, (s, c) in DETAILS.items(): print(n, ecrit(cadre(ouvre(s), R, **c), 'pieces', n, 760, 76), end=' ')
    for n, (l, _) in MUSEE.items():
        im = ouvre(n)
        print(n, ecrit(im, 'musee', n, l, 80), end=' ')
    print()

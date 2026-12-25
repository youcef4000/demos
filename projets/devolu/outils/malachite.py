"""Dessine la malachite de l'ambiance verte : des anneaux de croissance déformés, comme dans la pierre, assemblés en miroir.
Usage : python3 malachite.py   (écrit sites/devolu/img/malachite.webp)"""
import pathlib, numpy as np
from PIL import Image

L, H = 700, 450  # un quart de l'image : le reste est son reflet, comme le placage
r = np.random.default_rng(11)

def bruit(l, h, pas, graine):
    g = np.random.default_rng(graine).random((h // pas + 3, l // pas + 3)).astype('float32')
    return np.asarray(Image.fromarray(g).resize((l + 2 * pas, h + 2 * pas), Image.BICUBIC))[:h, :l]

y, x = np.mgrid[0:H, 0:L].astype('float32')
dx = (bruit(L, H, 150, 1) - .5) * 190 + (bruit(L, H, 46, 2) - .5) * 34
dy = (bruit(L, H, 150, 3) - .5) * 190 + (bruit(L, H, 46, 4) - .5) * 34
# Chaque point appartient au foyer le plus proche : les anneaux de deux foyers se rejoignent sur une couture nette
foyers = r.uniform([-60, -60], [L + 60, H + 60], (9, 2)); taille = r.uniform(.8, 1.35, 9)
d = np.stack([np.hypot(x + dx - a, y + dy - b) * t for (a, b), t in zip(foyers, taille)])
p = d.min(0)
bandes = .5 + .5 * np.sin(p * .105 + 2.2 * np.sin(p * .021)) * .75 + .25 * .5 * np.sin(p * .41) + (bruit(L, H, 5, 6) - .5) * .12
bandes = np.clip(bandes, 0, 1) ** 1.35
sombre, moyen, clair = (np.array(c, 'float32') for c in ((5, 24, 19), (13, 62, 48), (44, 116, 90)))
t = bandes[..., None]
im = np.where(t < .55, sombre + (moyen - sombre) * (t / .55), moyen + (clair - moyen) * ((t - .55) / .45))
im *= (.74 + .3 * bruit(L, H, 190, 8))[..., None]
im = np.concatenate([im, im[:, ::-1]], 1); im = np.concatenate([im, im[::-1]], 0)
im[:, L - 1:L + 1] *= .35; im[H - 1:H + 1] *= .5  # joints
sortie = pathlib.Path(__file__).resolve().parents[3] / 'sites/devolu/img/malachite.webp'
Image.fromarray(np.clip(im, 0, 255).astype('uint8')).save(sortie, quality=80, method=6)
print(sortie, sortie.stat().st_size // 1024, 'Ko')

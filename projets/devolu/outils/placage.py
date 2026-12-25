"""Placage de bois de violette, calculé : un quart de feuille veiné en biais, ouvert en miroir (« en aile de papillon »).
   python3 projets/devolu/outils/placage.py"""
import numpy as np
from PIL import Image, ImageFilter
from pathlib import Path

SORTIE = Path(__file__).resolve().parents[3] / 'sites/devolu/img'
rng = np.random.default_rng(147)

def bruit(h, l, ech_y, ech_x, octaves=4):
    s = np.zeros((h, l)); a = 1.0; tot = 0
    for o in range(octaves):
        gy, gx = max(2, int(h / ech_y * 2**o) + 2), max(2, int(l / ech_x * 2**o) + 2)
        g = Image.fromarray(rng.random((gy, gx)).astype('float32'), 'F').resize((l, h), Image.BICUBIC)
        s += a * np.asarray(g); tot += a; a *= 0.5
    return s / tot

def quart(h, l, angle=38):
    H = int(np.hypot(h, l)) + 80
    yy, xx = np.mgrid[0:H, 0:H].astype('float32')
    onde = bruit(H, H, 420, 260, 3)
    # Veines longues : fréquence serrée en travers, très étirée dans le fil
    v = yy + 62 * onde + 10 * bruit(H, H, 60, 900, 3)
    larges = 0.5 + 0.5 * np.sin(v / 12.5 + 4 * bruit(H, H, 200, 1400, 2))
    fines = 0.5 + 0.5 * np.sin(v / 4.1)
    fil = bruit(H, H, 3, 420, 2)
    pores = (bruit(H, H, 2.2, 46, 1) > 0.80).astype('float32')
    t = 0.52 * larges**1.6 + 0.16 * fines + 0.42 * fil - 0.22 * pores
    t = (t - t.min()) / (t.max() - t.min())
    im = Image.fromarray((t * 255).astype('uint8')).rotate(angle, Image.BICUBIC)
    o = (H - h) // 2, (H - l) // 2
    return np.asarray(im)[o[0]:o[0] + h, o[1]:o[1] + l] / 255.0

def couleur(t):
    pts = np.array([0, .3, .55, .78, 1.0])
    cols = np.array([[20, 9, 11], [42, 20, 22], [70, 33, 31], [101, 51, 42], [134, 76, 58]], float)
    return np.stack([np.interp(t, pts, cols[:, k]) for k in range(3)], -1)

def feuille(h, l, nom, q=62):
    t = quart(h // 2, l // 2)
    t = np.concatenate([t[:, ::-1], t], 1); t = np.concatenate([t, t[::-1]], 0)
    rgb = couleur(t * 0.86)
    # Vernis : la lumière glisse en biais, les bords tombent dans l'ombre
    yy, xx = np.mgrid[0:rgb.shape[0], 0:rgb.shape[1]]
    y, x = yy / rgb.shape[0], xx / rgb.shape[1]
    lum = 0.55 + 0.5 * np.exp(-(((x * 0.8 + y * 0.6) - 0.52) / 0.30) ** 2)
    joints = 1 - 0.55 * (np.exp(-((x - .5) * l / 1.4) ** 2) + np.exp(-((y - .5) * h / 1.4) ** 2))
    rgb = rgb * (lum * np.clip(joints, 0, 1))[..., None]
    im = Image.fromarray(np.clip(rgb, 0, 255).astype('uint8')).filter(ImageFilter.UnsharpMask(1.2, 60, 2))
    im.save(SORTIE / nom, quality=q, method=6); print(nom, im.size, (SORTIE / nom).stat().st_size // 1024, 'Ko')

if __name__ == '__main__':
    feuille(1500, 1000, 'placage.webp')

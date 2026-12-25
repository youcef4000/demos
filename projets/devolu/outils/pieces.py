"""Fabrique les images du catalogue : chaque objet détouré, posé sur un fond transparent, même cadrage, même ombre.

usage : python3 pieces.py <dossier des détourages> <dossier des photos> <dossier de sortie>
Les photos et leurs licences sont listées dans PHOTOS.md. Le fond est donné par la page : la même image sert partout.
"""
import sys, os, concurrent.futures as cf
from PIL import Image, ImageFilter, ImageDraw, ImageChops, ImageEnhance

L, H = 960, 1200
# nom : (source, mode, largeur max, hauteur max, éclaircissement, détails [(cx, cy, zoom)])  — debout : posé sur le sol ; plat : vu de dessus
P = {
 'sac-regente': ('v1-sac', 'debout', .70, .70, 1.22, [(.47, .62, .52), (.5, .24, .62)]),
 'sac-coralie': ('sac-rouge', 'debout', .80, .62, 1, [(.6, .52, .46), (.3, .8, .5)]),
 'sac-besace': ('sac-rose', 'debout', .76, .62, 1, [(.36, .42, .55), (.72, .62, .42)]),
 'montre-meridienne': ('v1-montre', 'debout', .80, .58, 1.12, [(.4, .5, .46), (.8, .42, .42)]),
 'montre-gousset': ('gousset', 'plat', .58, .68, 1, [(.5, .6, .52), (.5, .16, .6)]),
 'bague-emeraude': ('v1-bague', 'debout', .66, .66, 1.2, [(.44, .46, .5), (.5, .74, .7)]),
 'bracelet-emeraudes': ('bracelet', 'plat', .90, .40, 1.05, [(.5, .5, .17), (.22, .5, .2)]),
 'boucles-perles': ('boucles', 'plat', .72, .62, 1.04, [(.27, .28, .44), (.77, .72, .4)]),
 'broche-noeud': ('broche', 'plat', .66, .62, 1.04, [(.5, .5, .46), (.24, .3, .44)]),
 'camee': ('camee', 'plat', .54, .62, 1, [(.52, .52, .62), (.5, .12, .62)]),
 'collier': ('collier', 'plat', .54, .78, 1.12, [(.5, .62, .7), (.5, .12, .9)]),
 'escarpins-satin': ('v1-escarpins', 'debout', .82, .60, 1.2, [(.4, .7, .44), (.84, .42, .36)]),
 'escarpins-noeud': ('escarpins-fuchsia', 'debout', .78, .62, 1, [(.24, .66, .46), (.74, .8, .44)]),
 'escarpins-velours': ('escarpins-rouges', 'debout', .84, .60, 1, [(.24, .4, .44), (.66, .7, .46)]),
 'veste-marine': ('costume-marine', 'plat', .72, .80, 1, [(.5, .24, .56), (.6, .62, .5)]),
 'chale': ('chale', 'plat', .84, .72, 1.03, [(.5, .5, .44), (.22, .22, .42)]),
 'lampe-libellules': ('lampe', 'debout', .62, .76, 1.05, [(.5, .28, .72), (.5, .66, .56)]),
 'fauteuil-dore': ('fauteuil-dore', 'debout', .70, .76, 1.04, [(.42, .24, .6), (.62, .6, .62)]),
 'chaise-palmette': ('chaise-verte', 'debout', .56, .76, 1.04, [(.62, .18, .72), (.48, .5, .86)]),
 'pendule': ('pendule', 'debout', .56, .74, 1.02, [(.5, .42, .6), (.5, .8, .7)]),
 'secretaire-laque': ('secretaire', 'debout', .74, .74, 1.12, [(.46, .26, .6), (.5, .46, .62)]),
 'vase-camee': ('vase-rose', 'debout', .60, .70, 1, [(.5, .64, .62), (.5, .18, .62)]),
 'vase-ambre': ('vase-ambre', 'debout', .58, .68, 1, [(.52, .62, .56), (.4, .26, .6)]),
 'carafe-argent': ('carafe-verte', 'debout', .68, .70, 1, [(.2, .44, .46), (.58, .18, .5)]),
 'carafe-bleue': ('carafe-bleue', 'debout', .46, .74, 1.05, [(.5, .74, .9), (.5, .16, .86)]),
 'theiere': ('theiere', 'debout', .82, .58, 1.03, [(.46, .6, .44), (.18, .4, .4)]),
 'coupe-argent': ('coupe-punch', 'debout', .80, .58, 1.08, [(.5, .3, .5), (.14, .26, .34)]),
 'cafetiere': ('cafetiere', 'debout', .54, .74, 1.24, [(.5, .72, .7), (.48, .12, .8)]),
 'appareil': ('appareil-argent', 'debout', .80, .60, 1.04, [(.34, .44, .52), (.76, .62, .44)]),
 'flacon-email': ('flacon-vert', 'plat', .74, .52, 1.03, [(.36, .4, .34), (.74, .7, .4)]),
 'etui-email': ('etui', 'plat', .78, .46, 1.18, [(.58, .62, .38), (.24, .46, .44)]),
 'peigne-muguet': ('peigne', 'plat', .54, .66, 1.04, [(.56, .3, .66), (.42, .7, .66)]),
}

def ouvre(src, dec):
    if src == 'chale':                       # l'outil troue le tissu : on le sépare du mur clair par la couleur
        im = Image.open(f'{sys.argv[2]}/chale.png').convert('RGB'); fond = im.getpixel((12, 12))
        d = ImageChops.difference(im, Image.new('RGB', im.size, fond)); r, v, b = d.split()
        a = ImageChops.lighter(ImageChops.lighter(r, v), b).point(lambda x: max(0, min(255, int((x - 26) * 7))))
        w, h = im.size; ImageDraw.Draw(a).rectangle((w*.127, h*.112, w*.885, h*.872), fill=255)
        im.putalpha(a.filter(ImageFilter.GaussianBlur(.7))); return im
    im = Image.open(f'{dec}/{src}.png').convert('RGBA'); a = im.getchannel('A').point(lambda v: 0 if v < 46 else min(255, int((v - 46) * 255 / 190)))
    im.putalpha(a); im = im.crop(a.point(lambda v: 255 if v > 90 else 0).getbbox()); w, h = im.size; a = im.getchannel('A'); d = ImageDraw.Draw(a)
    if src == 'v1-sac':                      # l'ombre prise dans l'anse
        z = tuple(int(x) for x in (w*.18, 0, w*.80, h*.315)); m = a.crop(z).point(lambda v: 255 if v > 250 else 0).filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.GaussianBlur(2.2)).point(lambda v: max(0, min(255, int((v - 128) * 2.6))))
        a.paste(ImageChops.darker(a.crop(z), m), z); d.polygon([(0, h*.93), (w*.08, h*.936), (w*.16, h*.95), (w*.16, h), (0, h)], fill=0)
    if src == 'boucles':                     # le présentoir
        d.polygon([(0, 0), (w*.17, 0), (w*.075, h*.10), (w*.10, h*.16), (0, h*.18)], fill=0); d.rectangle((w*.475, 0, w*.60, h*.125), fill=0)
    if src == 'escarpins-rouges':            # le bijou posé sur la pointe et la signature de la semelle
        d.polygon([(w*.835, h*.49), (w, h*.49), (w, h*.685), (w*.955, h*.672), (w*.90, h*.655), (w*.845, h*.632)], fill=0)
        z = tuple(int(x) for x in (w*.165, h*.33, w*.345, h*.73)); f = im.crop(z).filter(ImageFilter.GaussianBlur(9)); m = Image.new('L', f.size, 0)
        ImageDraw.Draw(m).polygon([(0, 0), (f.width*.52, 0), (f.width*.98, f.height*.92), (f.width*.70, f.height)], fill=255); im.paste(f, z[:2], m.filter(ImageFilter.GaussianBlur(4)))
    if src == 'costume-marine':              # le pied du mannequin
        d.rectangle((0, h*.945, w, h), fill=0); d.polygon([(w*.462, h*.93), (w*.505, h*.855), (w*.56, h*.93), (w*.56, h), (w*.462, h)], fill=0)
    if src == 'sac-rose':                    # miettes du mur : on ne garde que les morceaux d'un seul tenant
        r = a.resize((w // 3, h // 3)).point(lambda v: 1 if v > 60 else 0); q = r.load(); vu = set()
        for i in range(r.width):
            for j in range(r.height):
                if q[i, j] and (i, j) not in vu:
                    pile, bloc = [(i, j)], []; vu.add((i, j))
                    while pile:
                        X, Y = pile.pop(); bloc.append((X, Y))
                        for n in ((X+1, Y), (X-1, Y), (X, Y+1), (X, Y-1)):
                            if 0 <= n[0] < r.width and 0 <= n[1] < r.height and q[n] and n not in vu: vu.add(n); pile.append(n)
                    if len(bloc) < 900:
                        for X, Y in bloc: d.rectangle((X*3 - 4, Y*3 - 4, X*3 + 6, Y*3 + 6), fill=0)
    if src == 'v1-escarpins': d.rectangle((0, h*.80, w*.18, h), fill=0); d.rectangle((w*.86, h*.66, w, h*.80), fill=0)
    im.putalpha(a); return im.crop(a.point(lambda v: 255 if v > 90 else 0).getbbox())

def une(nom):
    src, mode, lm, hm, lum, det = P[nom]; dec, _, sor = sys.argv[1:4]
    im = ouvre(src, dec); a = im.getchannel('A')
    if lum != 1: im = ImageEnhance.Brightness(im.convert('RGB').point(lambda v: int(255 * (v / 255) ** (1 / lum)))).enhance(1.0); im.putalpha(a)
    grand = im; k = min(L * lm / im.width, H * hm / im.height); im = im.resize((round(im.width * k), round(im.height * k)), Image.LANCZOS); a = im.getchannel('A')
    x = (L - im.width) // 2; y = round(H * .845) - im.height if mode == 'debout' and im.height > H * .5 else (H - im.height) // 2 + (30 if mode == 'debout' else 0)
    ombre = Image.new('L', (L, H), 0)
    if mode == 'debout':                     # ombre de contact : elle suit le bas de l'objet, colonne par colonne (pieds, talons, coins)
        q = a.point(lambda v: 255 if v > 120 else 0).transpose(Image.ROTATE_270); c = Image.new('L', (L, H), 0); t = ImageDraw.Draw(c); px = q.load(); seuil = im.height * .27
        for i in range(im.width):
            for j in range(0, int(seuil), 2):
                if px[j, i]: v = int(255 * (1 - j / seuil) ** 1.5); t.line([(x + i, y + im.height - j - 5), (x + i, y + im.height - j + 7)], fill=v); break
        sol = Image.new('L', (L, H), 0); ImageDraw.Draw(sol).ellipse((x + im.width * .06, y + im.height - 26, x + im.width * .94, y + im.height + 16), fill=255)
        ombre = ImageChops.add(c.filter(ImageFilter.GaussianBlur(5)).point(lambda v: int(v * .50)), ImageChops.add(c.filter(ImageFilter.GaussianBlur(16)).point(lambda v: int(v * .42)), sol.filter(ImageFilter.GaussianBlur(20)).point(lambda v: int(v * .13))))
    else:
        s = Image.new('L', (L, H), 0); s.paste(a, (x + 5, y + 13)); ombre = s.filter(ImageFilter.GaussianBlur(13)).point(lambda v: int(v * .26))
    f = Image.new('RGBA', (L, H), (38, 24, 20, 0)); f.putalpha(ombre); o = Image.new('RGBA', (L, H), (0, 0, 0, 0)); o.paste(im, (x, y)); f = Image.alpha_composite(f, o)
    f.save(f'{sor}/{nom}.webp', quality=84, method=4); f.resize((L // 2, H // 2), Image.LANCZOS).save(f'{sor}/{nom}-p.webp', quality=82, method=4)
    for i, (cx, cy, part) in enumerate(det, 2):                           # gros plans : même objet, même fond transparent
        w = grand.width * part; h = w * 1.25; X = cx * grand.width - w / 2; Y = cy * grand.height - h / 2
        if h < grand.height: Y = min(max(-h * .10, Y), grand.height - h * .90)
        n = min(900, max(620, int(w))); g = Image.new('RGBA', (int(w), int(h)), (0, 0, 0, 0)); g.paste(grand, (-int(X), -int(Y))); g.resize((n, round(n * 1.25)), Image.LANCZOS).save(f'{sor}/{nom}-{i}.webp', quality=80, method=4)
    return nom

if __name__ == '__main__':
    os.makedirs(sys.argv[3], exist_ok=True)
    with cf.ProcessPoolExecutor(4) as e: print(len(list(e.map(une, sys.argv[4:] or P))))

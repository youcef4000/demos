"""Fabrique les images du catalogue : chaque objet détouré, posé sur un fond transparent, même cadrage, même ombre.

usage : python3 pieces.py <dossier des détourages> <dossier des photos> <dossier de sortie>
Les photos et leurs licences sont listées dans PHOTOS.md. Le fond est donné par la page : la même image sert partout.
"""
import sys, os, concurrent.futures as cf
from PIL import Image, ImageFilter, ImageDraw, ImageChops, ImageEnhance

L, H = 960, 1200
# nom : (source, mode, largeur max, hauteur max, éclaircissement, détails [(cx, cy, zoom)])  — debout : posé sur le sol ; plat : vu de dessus
P = {
 'sac-regente': ('v1-sac', 'debout', .74, .72, 1.22, [(.47, .62, .52), (.5, .24, .62)]),
 'sac-cognac': ('sac-cognac', 'debout', .84, .62, 1, [(.56, .5, .5), (.14, .26, .4)]),
 'sac-coralie': ('sac-rouge', 'debout', .80, .62, 1, [(.6, .52, .46), (.3, .8, .5)]),
 'sac-besace': ('sac-rose', 'debout', .76, .62, 1, [(.36, .42, .55), (.72, .62, .42)]),
 'sac-structure': ('sac-structure', 'debout', .68, .72, 1, [(.52, .5, .6), (.3, .28, .6)]),
 'cabas': ('cabas', 'debout', .74, .76, 1, [(.44, .66, .56), (.5, .18, .7)]),
 'sac-week-end': ('sac-olive', 'debout', .88, .66, 1.16, [(.24, .5, .44), (.62, .46, .42)]),
 'sac-reporter': ('sac-photo', 'debout', .86, .62, 1.1, [(.6, .34, .5), (.88, .56, .36)]),
 'montre-meridienne': ('v1-montre', 'debout', .80, .58, 1.12, [(.4, .5, .46), (.8, .42, .42)]),
 'montre-fine': ('montre-fine', 'debout', .74, .64, 1.04, [(.62, .52, .56), (.3, .3, .5)]),
 'solitaire': ('solitaire', 'debout', .60, .66, 1.03, [(.5, .1, .6), (.6, .74, .7)]),
 'bague-ovale': ('bague-ovale', 'plat', .82, .50, 1.05, [(.5, .5, .5), (.82, .5, .34)]),
 'jonc': ('jonc-or', 'plat', .74, .60, 1.06, [(.78, .66, .5), (.2, .18, .44)]),
 'escarpins-satin': ('v1-escarpins', 'debout', .82, .60, 1.2, [(.4, .7, .44), (.62, .34, .46)]),
 'escarpins-noirs': ('escarpins-noirs', 'plat', .84, .62, 1.06, [(.2, .3, .44), (.76, .7, .46)]),
 'escarpins-velours': ('escarpins-rouges', 'debout', .84, .60, 1, [(.24, .4, .44), (.66, .7, .46)]),
 'bottines': ('bottines', 'debout', .80, .64, 1.08, [(.7, .3, .5), (.3, .82, .5)]),
 'veste-marine': ('costume-marine', 'plat', .72, .80, 1, [(.5, .24, .56), (.6, .62, .5)]),
 'trench': ('trench', 'plat', .62, .84, 1.02, [(.5, .2, .8), (.72, .5, .6)]),
 'lunettes-ecaille': ('lunettes', 'debout', .84, .44, 1, [(.66, .5, .5), (.2, .6, .36)]),
 'lunettes-noires': ('lunettes-noires', 'debout', .84, .46, 1.05, [(.68, .6, .5), (.2, .4, .36)]),
 'fauteuil': ('fauteuil', 'debout', .84, .70, 1, [(.3, .28, .56), (.6, .6, .5)]),
 'lampe-bras': ('lampe-noire', 'debout', .72, .78, 1, [(.74, .28, .5), (.36, .1, .5)]),
 'vase-lune': ('vase-beige', 'debout', .56, .70, 1, [(.6, .62, .66), (.5, .2, .66)]),
 'vase-ocre': ('vase-ocre', 'debout', .50, .72, 1, [(.5, .6, .7), (.5, .2, .76)]),
}

def teinte(im, sat, r, v, b):
    """Change la couleur du cuir ou du satin et laisse le métal : seuls les rouges saturés sont touchés."""
    h, s, l = im.convert('RGB').convert('HSV').split(); m = ImageChops.multiply(h.point(lambda x: 255 if x > 168 or x < 13 else 0), s.point(lambda x: 255 if x > 22 else 0)).filter(ImageFilter.MedianFilter(5)).filter(ImageFilter.GaussianBlur(2))
    g = im.convert('L').point(lambda x: min(255, int(x * sat))); t = Image.merge('RGB', [g.point(lambda x, k=k: min(255, int(x * k))) for k in (r, v, b)]); o = im.convert('RGB'); o.paste(t, (0, 0), m); o.putalpha(im.getchannel('A')); return o

def ouvre(src, dec):
    im = Image.open(f'{dec}/{src}.png').convert('RGBA'); a = im.getchannel('A').point(lambda v: 0 if v < 46 else min(255, int((v - 46) * 255 / 190)))
    im.putalpha(a); im = im.crop(a.point(lambda v: 255 if v > 90 else 0).getbbox()); w, h = im.size; a = im.getchannel('A'); d = ImageDraw.Draw(a)
    if src == 'v1-sac':                      # l'ombre prise dans l'anse
        z = tuple(int(x) for x in (w*.18, 0, w*.80, h*.315)); m = a.crop(z).point(lambda v: 255 if v > 250 else 0).filter(ImageFilter.MedianFilter(9)).filter(ImageFilter.GaussianBlur(2.2)).point(lambda v: max(0, min(255, int((v - 128) * 2.6))))
        a.paste(ImageChops.darker(a.crop(z), m), z); d.polygon([(0, h*.93), (w*.08, h*.936), (w*.16, h*.95), (w*.16, h), (0, h)], fill=0)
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
    if src == 'v1-escarpins': d.rectangle((0, h*.80, w*.18, h), fill=0); d.rectangle((w*.93, h*.62, w, h*.80), fill=0); d.rectangle((w*.80, h*.712, w, h*.80), fill=0)
    if src == 'sac-structure':               # la marque frappée dans le cuir, recouverte par le cuir voisin
        z = (int(w*.70), int(h*.80), int(w*.88), int(h*.955)); q = im.crop((z[0] - int(w*.24), z[1], z[2] - int(w*.24), z[3])); m = Image.new('L', q.size, 0); ImageDraw.Draw(m).rounded_rectangle((14, 14, q.width - 14, q.height - 14), 30, fill=255); im.paste(q, z[:2], m.filter(ImageFilter.GaussianBlur(9)))
    if src in ('lunettes', 'lunettes-noires'):   # le numéro imprimé sur la branche
        z = tuple(int(k) for k in ((w*.70, h*.0, w*.84, h*.10) if src == 'lunettes' else (w*.70, h*.075, w*.84, h*.20))); q = im.crop(z).filter(ImageFilter.MedianFilter(15)).filter(ImageFilter.GaussianBlur(3)); m = Image.new('L', q.size, 0); ImageDraw.Draw(m).rounded_rectangle((10, 8, q.width - 10, q.height - 8), 8, fill=255); im.paste(q, z[:2], m.filter(ImageFilter.GaussianBlur(4)))
    if src == 'jonc-or':                     # l'or de la photo tirait vers le vert
        c = im.convert('RGB').split(); q = Image.merge('RGB', [c[0].point(lambda v: min(255, int(v*1.05))), c[1].point(lambda v: int(v*.93)), c[2].point(lambda v: int(v*.88))]); im.paste(q, (0, 0))
    if src == 'escarpins-noirs': a = a.point(lambda v: 0 if v < 150 else v); d = ImageDraw.Draw(a)
    if src == 'escarpins-noirs':             # l'intérieur en cuir, pris dans la photo d'origine
        q = Image.open(f'{sys.argv[2]}/{src}.png').convert('RGB').crop((144, 276, 144 + w, 276 + h)); m = Image.new('L', im.size, 0); k = w / 1000
        ImageDraw.Draw(m).polygon([(x*k, y*k) for x, y in ((84, 8), (130, 45), (200, 110), (262, 162), (350, 241), (400, 269), (445, 284), (478, 306), (478, 330), (455, 361), (420, 378), (385, 375), (340, 350), (290, 300), (230, 225), (170, 140), (110, 60), (84, 30))], fill=255)
        m = m.filter(ImageFilter.GaussianBlur(1.5)); im.paste(q, (0, 0), m); a = ImageChops.lighter(a, m); d = ImageDraw.Draw(a); d.ellipse((888*k, 486*k, 933*k, 544*k), fill=0)
    if src == 'trench':                      # le manteau seul, sans la chaise ni le chapeau
        for z in ((.555, .40, 1, 1), (.53, .50, 1, 1), (.30, .602, 1, 1), (0, .674, 1, 1)): d.rectangle((w*z[0], h*z[1], w*z[2], h*z[3]), fill=0)
    im.putalpha(a)
    if src == 'v1-sac': im = teinte(im, .74, 1.0, .955, .935)
    if src == 'v1-escarpins': im = teinte(im, 1.45, 1.0, .80, .69)
    return im.crop(a.point(lambda v: 255 if v > 90 else 0).getbbox())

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

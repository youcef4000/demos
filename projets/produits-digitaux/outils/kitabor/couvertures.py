"""Les couvertures : une collection bleue, une gravure de lignes claires par livre.
    python3 couvertures.py    écrit gravures/<slug>.svg (textes vectorisés)"""
import json, math, pathlib
from identite import BLEU, texte, largeur
L, H, M = 1480, 2100, 112
CAT = json.loads((pathlib.Path(__file__).parent / "catalogue.json").read_text(encoding="utf-8"))
n = lambda v: f"{v:.1f}".rstrip("0").rstrip(".")
def poly(pts, ferme=True): return "M" + "L".join(f"{n(x)} {n(y)}" for x, y in pts) + ("Z" if ferme else "")
def arrondi(pts, r):
    """Polygone aux coins arrondis."""
    s = ""; k = len(pts)
    for i, (x, y) in enumerate(pts):
        (ax, ay), (bx, by) = pts[i-1], pts[(i+1) % k]
        def vers(px, py):
            d = math.hypot(px-x, py-y); t = min(r, d/2)/d; return x+(px-x)*t, y+(py-y)*t
        p, q = vers(ax, ay), vers(bx, by); s += f"{'M' if not i else 'L'}{n(p[0])} {n(p[1])}Q{n(x)} {n(y)} {n(q[0])} {n(q[1])}"
    return s + "Z"

# ---------- les six gravures : chacune renvoie une liste de (tracé, épaisseur) ----------
def sceau():        # la marque : un sceau tourné comme sur un billet
    cx, cy, s = 740, 1385, []
    for i in range(30):
        R = 585 - i*13; a = .15*(1 - i/46); ph = i*.105
        s.append((poly([(cx + R*(1+a*math.cos(9*t+ph))*math.cos(t), cy + R*(1+a*math.cos(9*t+ph))*math.sin(t)) for t in [2*math.pi*j/360 for j in range(360)]]), 4.6))
    for r in (150, 134): s.append((poly([(cx+r*math.cos(2*math.pi*j/90), cy+r*math.sin(2*math.pi*j/90)) for j in range(90)]), 4.6))
    return s
def sac():          # la vente : un sac qui se remplit
    s = []
    for i in range(25):
        k = 1 - i*.0385; b = 2010 - i*7; l0, l1, h = 540*k, 470*k, 1000*k
        s.append((arrondi([(740-l0, b), (740-l1, b-h), (740+l1, b-h), (740+l0, b)], 60*k+6), 5))
    for i in range(7):
        r = 262 - i*17; y = 1010
        s.append((f"M{740-r} {y}V{y-60}A{r} {r} 0 0 1 {740+r} {y-60}V{y}", 5))
    return s
def bulle():        # la parole : une question qui résonne
    from shapely.geometry import Polygon      # pip install shapely
    P = Polygon([(112, 860), (1368, 860), (1368, 1660), (720, 1660), (360, 2000), (400, 1660), (112, 1660)]).buffer(-110).buffer(110, quad_segs=24); s = []
    for i in range(22):
        g = P.buffer(-i*18.5, quad_segs=24)
        for q in getattr(g, "geoms", [g]):
            if q.area > 900: s.append((poly(list(q.exterior.coords)[:-1]), 5))
    return s
def lecture():      # la vidéo : lecture
    s = []; cx, cy = 690, 1420
    for i in range(26):
        k = 1 - i*.0375; R = 730*k
        s.append((arrondi([(cx + R*math.cos(a), cy + R*math.sin(a)) for a in (0, 2*math.pi/3, 4*math.pi/3)], 96*k+3), 5.2))
    return s
def horloge():      # le temps : des rayons qui laissent voir l'heure
    s = []; cx, cy, N = 740, 1410, 156
    def ecart(a, b): return abs((a-b+math.pi) % (2*math.pi) - math.pi)
    ap, ag = math.radians(-90+300), math.radians(-90+60)      # 10 h 10
    for i in range(N):
        a = 2*math.pi*i/N - math.pi/2; r0 = 74
        for h, r in ((ap, 330), (ag, 470)):
            if ecart(a, h) < .058: r0 = max(r0, r)
        r1 = 596 if i % 13 else 642
        s.append((f"M{n(cx+r0*math.cos(a))} {n(cy+r0*math.sin(a))}L{n(cx+r1*math.cos(a))} {n(cy+r1*math.sin(a))}", 6))
    return s
def courbe():       # les chiffres : une montée, avec ses creux
    s = []; N = 74
    for i in range(N):
        t = i/(N-1); x = 112 + t*1256; h = 180 + 900*t**1.35 + 105*math.sin(t*12.4)*(1-t*.35)
        s.append((f"M{n(x)} 1950V{n(1950-h)}", 7.4))
    return s
GRAVURES = dict(sceau=sceau, sac=sac, bulle=bulle, lecture=lecture, horloge=horloge, courbe=courbe)

def couverture(b):
    encre = "url(#encre)"
    s = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {L} {H}"><defs><linearGradient id="encre" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="{L}" y2="{H}"><stop offset="0" stop-color="#f3fdfd"/><stop offset=".42" stop-color="#9be0e2"/><stop offset=".64" stop-color="#e6fafa"/><stop offset="1" stop-color="#7fd0d4"/></linearGradient></defs><rect width="{L}" height="{H}" fill="{BLEU}"/><g fill="none" stroke="{encre}" stroke-linecap="round" stroke-linejoin="round">'
    for d, e in GRAVURES[b["gravure"]](): e *= 1.2; s += f'<path stroke-width="{e:.1f}" d="{d}"/>'
    s += f'</g><g fill="{encre}">'; y = 282; corps = 178
    for l in b["lignes"]:
        assert largeur(l, corps, 560, -.03) < L - 2*M + 8, (l, largeur(l, corps, 560, -.03)); d, _ = texte(l, M-10, y, corps, 560, -.03); s += f'<path d="{d}"/>'; y += 184
    return s + "</g></svg>"

if __name__ == "__main__":
    for b in CAT["livres"]: (pathlib.Path(__file__).parent / f"gravures/{b['slug']}.svg").write_text(couverture(b), encoding="utf-8")

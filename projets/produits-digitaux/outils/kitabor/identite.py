"""Le logo Kitabor : un K dont les bras sont des pages qui se tournent, puis ITABOR.
    python3 identite.py    écrit les SVG dans sites/kitabor/img/   (pip install fonttools brotli)"""
import functools, pathlib
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
SITE = pathlib.Path(__file__).resolve().parents[4] / "sites/kitabor"
# Une dominante, un soutien, un accent (60 / 30 / 10). BRUME et ENCRE sont les neutres de la dominante et du soutien.
EAU, BLEU, FEU = "#8fd8da", "#1d2ad6", "#ff6a2b"      # « Aqua Splash » (Pantone 2027), « Luminous Blue » et « Energy Orange » (WGSN 2027)
BRUME, ENCRE = "#ebf8f8", "#0b1147"

def symbole(large=True):
    """Hauteur 100, centré en y. large : seul dans une icône ; sinon, première lettre du nom."""
    dos, x = (18, 24) if large else (15, 20); H = 50; s = f"M0-{H}H{dos}V{H}H0Z"
    for a, b in ((8, 13.5), (19.5, 27.5), (36, 72)) if large else ((7, 10.5), (15, 20.5), (26, 57)):
        for g in (-1, 1): s += f"M{x} 0Q{x+a*.18:.2f} {g*15} {x+a} {g*H}H{x+b}Q{x+b*.27:.2f} {g*7.44} {x} 0Z"
    return s
LARGE, LETTRE = 96, 77

@functools.lru_cache(None)
def police(poids, nom="zalando-expanded"):
    f = instantiateVariableFont(TTFont(SITE / f"fonts/{nom}.woff2"), {"wght": poids}); return f, f.getGlyphSet(), f.getBestCmap()
def largeur(t, corps, poids, esp=0, nom="zalando-expanded"):
    f, gs, cm = police(poids, nom); return sum(gs[cm[ord(c)]].width for c in t) * corps / f["head"].unitsPerEm + esp * corps * (len(t) - 1)
def texte(t, x, y, corps, poids, esp=0, nom="zalando-expanded"):
    """Texte vectorisé : (tracé, largeur). y = ligne de base."""
    f, gs, cm = police(poids, nom); k = corps / f["head"].unitsPerEm; s = []; x0 = x
    for c in t:
        g = gs[cm[ord(c)]]; p = SVGPathPen(gs, ntos=lambda v: f"{v:.1f}".rstrip("0").rstrip(".")); g.draw(TransformPen(p, (k, 0, 0, -k, x, y))); s.append(p.getCommands()); x += g.width * k + esp * corps
    return "".join(s), x - esp * corps - x0
def logo():
    f, gs, cm = police(560); corps = 100 * f["head"].unitsPerEm / f["OS/2"].sCapHeight
    d, l = texte("ITABOR", LETTRE + 13, 50, corps, 560, .045); return symbole(False) + d, LETTRE + 13 + l

def main():
    I = SITE / "img"; d, l = logo()
    def ecrire(n, vb, corps): (I / n).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}">{corps}</svg>', encoding="utf-8")
    vb = f"0 -50 {l:.0f} 100"
    for n, c in (("logo", BLEU), ("logo-eau", EAU), ("logo-encre", ENCRE), ("logo-blanc", "#fff")): ecrire(f"{n}.svg", vb, f'<path fill="{c}" d="{d}"/>')
    for n, c in (("symbole", BLEU), ("symbole-eau", EAU)): ecrire(f"{n}.svg", f"0 -50 {LARGE} 100", f'<path fill="{c}" d="{symbole()}"/>')
    ecrire("icone.svg", "0 0 200 200", f'<rect width="200" height="200" rx="44" fill="{BLEU}"/><path fill="{EAU}" transform="translate(48.8 100) scale(1.08)" d="{symbole()}"/>')
    ecrire("icone-pleine.svg", "0 0 200 200", f'<rect width="200" height="200" fill="{BLEU}"/><path fill="{EAU}" transform="translate(55 100) scale(.95)" d="{symbole()}"/>')
if __name__ == "__main__": main()

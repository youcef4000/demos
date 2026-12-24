#!/usr/bin/env python3
"""Le logo de Septain : une strophe qui vous regarde.

Sept barres droites, comme les sept vers d'une strophe ; leurs longueurs dessinent une tête et des épaules.
Les deux yeux regardent vers le nom. Sorties : sites/septain/img/ (logo, symbole, icônes SVG).
Dépendances : pip install fonttools brotli (le nom est converti en tracés, aucun fichier de police à fournir avec le logo).
"""
import pathlib
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
SITE = pathlib.Path(__file__).resolve().parents[4] / "sites/septain"
ENCRE, BLANC, SOLEIL = "#1d1330", "#fffaf2", "#ffb800"
LARGEURS = [210, 350, 420, 390, 270, 190, 560]          # la silhouette : crâne, front, yeux, joues, menton, cou, épaules
COULEURS = ["#ffb800", "#ff7a1a", "#1f4fd8", "#ff9ebc", "#f2452c", "#8fe0cb", "#7a52e0"]
JEU = 15                                                 # l'interligne

def symbole(barre=ENCRE, oeil=BLANC, pupille=ENCRE, couleurs=None, r=35, p=18, dx=13, jeu=JEU):
    s = "".join(f'<rect x="{280-w/2:g}" y="{i*100+jeu/2:g}" width="{w}" height="{100-jeu:g}" fill="{couleurs[i] if couleurs else barre}"/>' for i, w in enumerate(LARGEURS))
    for x in (198, 362):
        s += f'<circle cx="{x}" cy="250" r="{r}" fill="{oeil}"/><circle cx="{x+dx}" cy="250" r="{p}" fill="{pupille}"/>'
    return s

def mot(taille, x0, base, serrage=-.045):
    f = instantiateVariableFont(TTFont(SITE / "fonts/hubot-sans.woff2"), {"wght": 900, "wdth": 125})
    g, cmap, em = f.getGlyphSet(), f.getBestCmap(), f["head"].unitsPerEm
    e, x, d = taille / em, x0, ""
    for c in "septain":
        n = cmap[ord(c)]; pen = SVGPathPen(g, ntos=lambda v: f"{v:.1f}".rstrip("0").rstrip("."))
        g[n].draw(TransformPen(pen, (e, 0, 0, -e, x, base))); d += pen.getCommands()
        x += (g[n].width + serrage * em) * e
    return d, x - serrage * em * e

def fichier(nom, w, h, corps, titre="Septain"):
    (SITE / "img" / nom).write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w:g} {h:g}" role="img" aria-label="{titre}">{corps}</svg>\n', encoding="utf-8"); print(nom)

if __name__ == "__main__":
    fichier("symbole.svg", 560, 700, symbole())
    fichier("symbole-clair.svg", 560, 700, symbole(BLANC, ENCRE, BLANC))
    fichier("symbole-couleurs.svg", 560, 700, symbole(couleurs=COULEURS))
    d, fin = mot(640, 640, 550)
    for nom, coul, sym in (("logo.svg", ENCRE, symbole()), ("logo-clair.svg", BLANC, symbole(BLANC, ENCRE, BLANC)), ("logo-couleurs.svg", ENCRE, symbole(couleurs=COULEURS))):
        fichier(nom, fin, 700, sym + f'<path d="{d}" fill="{coul}"/>')
    # icônes : la tête déborde en bas, les épaules touchent les bords, les yeux grossissent pour rester lisibles à 16 px
    def buste(e, haut):
        larges = LARGEURS[:6] + [512 / e]
        t = "".join(f'<rect x="{256-w*e/2:.1f}" y="{haut+i*100*e+(9*e if i else 0):.1f}" width="{w*e:.1f}" height="{(82*e if i<6 else 512):.1f}" fill="{ENCRE}"/>' for i, w in enumerate(larges))
        return t + "".join(f'<circle cx="{256+c*88*e:.1f}" cy="{haut+250*e:.1f}" r="{60*e:.1f}" fill="{BLANC}"/><circle cx="{256+(c*88+20)*e:.1f}" cy="{haut+250*e:.1f}" r="{33*e:.1f}" fill="{ENCRE}"/>' for c in (-1, 1))
    fichier("icone.svg", 512, 512, f'<clipPath id="c"><rect width="512" height="512" rx="112"/></clipPath><g clip-path="url(#c)"><rect width="512" height="512" fill="{SOLEIL}"/>{buste(.68, 44)}</g>')
    fichier("icone-pleine.svg", 512, 512, f'<rect width="512" height="512" fill="{SOLEIL}"/>{buste(.6, 84)}')

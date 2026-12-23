#!/usr/bin/env python3
"""Le bestiaire de Septain : un animal par problème, dessiné sur la même grille de 7 bandes.

Toile 560 × 700, bandes de 100. Toutes les têtes passent par les mêmes points à chaque coupe : deux animaux
découpés se raccordent toujours. Bande 1 crête, 2 front, 3 yeux, 4 nez, 5 bouche, 6 cou, 7 épaules.
Ajouter un animal = ajouter une fonction, puis : python3 bestiaire.py
"""
import pathlib
SORTIE = pathlib.Path(__file__).resolve().parents[4] / "sites/septain/img"
ENCRE, BLANC = "#1d1330", "#fffaf2"
# moitié gauche de la tête : mêmes points et mêmes tangentes aux coupes y = 100, 200, 300, 400, 500, 600
FLANC = "C132,134 96,158 90,200 C84,236 80,268 80,300 C80,336 87,366 100,400 C114,438 142,466 160,500 C172,524 176,560 176,600"
TETE = "M284,{h} L280,{h} C214,{h} 170,{k} 150,100 " + FLANC + " L284,600 Z"
EPAULES = "M284,548 L196,548 C176,572 150,586 120,600 C66,622 20,646 0,672 L0,700 L284,700 Z"

def svg(fond, corps, nom):
    return (f'<svg xmlns="http://www.w3.org/2000/svg" width="560" height="700" viewBox="0 0 560 700" role="img" aria-label="{nom}">'
            f'<rect width="560" height="700" fill="{fond}"/>{corps}</svg>')
def miroir(s): return f'<g>{s}</g><g transform="matrix(-1 0 0 1 560 0)">{s}</g>'
def tete(c, h=30, k=52): return f'<path d="{TETE.format(h=h,k=k)}" fill="{c}"/>'
def ombre(c, o=.16, h=30, k=52): return f'<path transform="matrix(-1 0 0 1 560 0)" d="{TETE.format(h=h,k=k)}" fill="{c}" opacity="{o}"/>'
def habit(c): return miroir(f'<path d="{EPAULES}" fill="{c}"/>')
def rond(x, y, r, c, p=""): return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}" {p}/>'
def ch(d, c, p=""): return f'<path d="{d}" fill="{c}" {p}/>'
def tr(d, c, e, p=""): return f'<path d="{d}" fill="none" stroke="{c}" stroke-width="{e}" stroke-linecap="round" stroke-linejoin="round" {p}/>'

def cameleon():
    v, v2, cor, bleu = "#2f9e5b", "#7fce5e", "#ff6b4a", "#2b59e0"
    s = miroir(tete(v, 14, 40))
    # casque et pièces de peau qui ne vont pas ensemble : l'image change partout
    s += ch("M280,14 L330,100 L230,100 Z", v2) + ch("M150,100 L230,100 L252,200 L90,200 C96,158 132,134 150,100 Z", cor)
    s += ch("M330,100 L410,100 C428,134 464,158 470,200 L308,200 Z", bleu) + ch("M230,100 L330,100 L308,200 L252,200 Z", BLANC)
    s += "".join(rond(x, y, 7, ENCRE) for x, y in ((262,122),(298,122),(280,146),(264,172),(296,172)))
    s += ch("M100,400 C93,382 87,362 83,340 L200,340 L228,400 Z", v2) + ch("M460,400 C467,382 473,362 477,340 L360,340 L332,400 Z", "#ffd84a")
    s += ch("M228,400 L332,400 L318,470 L242,470 Z", bleu, 'opacity="0"')
    # yeux en tourelle : l'un regarde en haut, l'autre en bas
    for x, dx, dy, a in ((92, -8, -16, cor), (468, 10, 14, "#ffd84a")):
        s += rond(x, 250, 88, v2) + rond(x, 250, 66, a) + rond(x, 250, 44, BLANC) + rond(x+dx, 250+dy, 21, ENCRE)
    s += rond(256, 362, 8, ENCRE) + rond(304, 362, 8, ENCRE)
    s += tr("M128,432 C190,474 370,474 432,432", ENCRE, 13) + ch("M176,508 L384,508 L384,524 L176,524 Z", v2)
    s += habit(cor) + ch("M0,672 C20,646 66,622 120,600 L176,600 L150,700 L0,700 Z", bleu) + ch("M440,600 C494,622 540,646 560,672 L560,700 L384,700 L402,600 Z", "#ffd84a")
    s += ch("M196,548 L280,640 L364,548 Z", BLANC) + ch("M196,548 L280,640 L222,664 L170,574 Z", v2) + ch("M364,548 L280,640 L338,664 L390,574 Z", ENCRE)
    s += "".join(rond(x, 668, 9, ENCRE) for x in (40, 84, 128)) + "".join(ch(f"M{x},640 l12,0 l0,60 l-12,0 Z", cor) for x in (440, 474, 508))
    return svg("#ffb800", s, "Caméléon")

def poisson():
    o, o2 = "#ff7a1a", "#ffb15c"
    s = ch("M280,8 C336,24 396,46 420,100 L140,100 C164,46 224,24 280,8 Z", o2)
    s += "".join(tr(f"M{280+d*18},100 L{280+d*26},{24+abs(d)*13}", o, 7) for d in range(-4, 5))
    s += miroir(ch("M96,330 C40,300 6,322 -8,300 C-4,360 20,400 104,404 Z", o2) + tr("M88,350 L24,334 M94,374 L34,370", o, 7))
    s += miroir(tete(o, 44, 62))
    ec = ""
    for r, y in enumerate((112, 140, 168)):
        for i in range(-3, 4):
            x = 280 + i*44 + (22 if r % 2 else 0)
            if abs(x-280) < 118 + r*18: ec += tr(f"M{x-20},{y} a20,20 0 0 0 40,0", o2, 7)
    s += ec
    for x, d in ((158, 10), (402, -10)):
        s += rond(x, 250, 60, BLANC) + rond(x+d, 254, 34, ENCRE) + rond(x+d+11, 242, 10, BLANC)
    s += miroir(tr("M128,330 C146,352 146,376 134,396 M160,330 C178,352 178,376 166,396", "#d4530a", 9)) + rond(262, 356, 6, ENCRE) + rond(298, 356, 6, ENCRE)
    s += '<ellipse cx="280" cy="446" rx="64" ry="42" fill="#ff9ebc"/><ellipse cx="280" cy="448" rx="38" ry="22" fill="' + ENCRE + '"/>'
    s += habit(BLANC) + ch("M176,524 L384,524 L372,556 L280,574 L188,556 Z", "#ff9ebc")
    s += "".join(ch(f"M{x},{600 if 150<x<390 else 640} l22,0 l0,120 l-22,0 Z", ENCRE) for x in (170, 214, 258, 302, 346)) + ch("M148,600 L412,600 L412,612 L148,612 Z", "#ff9ebc")
    s += tr("M196,552 L160,606 M364,552 L400,606", "#ff9ebc", 12)
    return svg("#1f4fd8", s, "Poisson")

def perroquet():
    r, b, j = "#e8362a", "#1f55d6", "#ffc21a"
    s = miroir(ch("M280,124 C206,104 176,62 184,18 C232,28 268,60 280,124 Z", b)) + ch("M280,124 C246,84 254,36 280,8 C306,36 314,84 280,124 Z", j)
    s += miroir(tete(r, 66, 78))
    s += tr("M96,238 C96,40 464,40 464,238", ENCRE, 17)   # casque téléphonique
    s += miroir(ch("M196,196 C140,196 112,226 112,262 C112,306 160,330 214,322 C240,300 244,214 196,196 Z", BLANC) + tr("M128,272 L176,284 M134,292 L182,300 M126,252 L166,262", r, 5))
    s += miroir(rond(192, 250, 27, j) + rond(194, 250, 16, ENCRE) + rond(200, 244, 5, BLANC))
    s += miroir('<rect x="58" y="212" width="46" height="84" rx="21" fill="' + ENCRE + '"/>')
    s += ch("M280,284 C214,284 190,338 206,392 C222,428 252,440 266,482 C272,500 288,500 294,482 C308,440 338,428 354,392 C370,338 346,284 280,284 Z", ENCRE)
    s += ch("M280,284 C226,284 204,326 210,366 C240,342 262,338 280,338 Z", "#4a3a66") + rond(252, 318, 6, j) + rond(308, 318, 6, j)
    s += tr("M80,296 C84,400 128,452 196,456", ENCRE, 9) + '<rect x="186" y="442" width="44" height="26" rx="13" fill="' + j + '"/>'
    s += habit(b) + ch("M196,548 L280,664 L364,548 L336,532 L224,532 Z", BLANC) + ch("M262,560 L298,560 L304,592 L316,700 L244,700 L256,592 Z", r) + ch("M196,548 L170,574 L232,700 L262,700 Z", "#173f9f") + ch("M364,548 L390,574 L328,700 L298,700 Z", "#173f9f")
    return svg("#ff9ebc", s, "Perroquet")

def taupe():
    t, t2, ro = "#33204f", "#51377a", "#ff8fae"
    s = miroir(tete(t, 22, 46)) + ch("M280,22 C240,22 208,40 196,72 C236,58 262,60 280,72 C298,60 324,58 364,72 C352,40 320,22 280,22 Z", t2)
    s += miroir(tr("M214,128 L236,160 M250,112 L262,148", t2, 9))
    s += miroir(rond(186, 250, 62, BLANC) + rond(186, 250, 47, "#c9f0ff") + tr("M160,254 C172,266 200,266 212,254", ENCRE, 10) + tr("M124,244 L84,232", BLANC, 13))
    s += tr("M246,240 C264,228 296,228 314,240", BLANC, 13)
    s += '<ellipse cx="280" cy="350" rx="74" ry="47" fill="' + ro + '"/>' + ch("M280,303 C321,303 354,324 354,350 C354,376 321,397 280,397 Z", "#ee6f94") + rond(256, 348, 11, ENCRE) + rond(304, 348, 11, ENCRE)
    s += miroir(tr("M190,362 L112,346 M190,380 L116,384", BLANC, 5))
    s += tr("M208,432 C240,456 320,456 352,432", BLANC, 9) + ch("M258,449 L302,449 L300,482 L260,482 Z", BLANC) + ch("M278,449 L282,449 L282,482 L278,482 Z", t)
    s += habit(BLANC) + ch("M120,600 C66,622 20,646 0,672 L0,700 L240,700 L206,592 Z", "#e8362a") + ch("M440,600 C494,622 540,646 560,672 L560,700 L320,700 L354,592 Z", "#c4231a")
    s += ch("M280,572 L206,534 L206,612 Z", ENCRE) + ch("M280,572 L354,534 L354,612 Z", ENCRE) + '<rect x="262" y="554" width="36" height="36" rx="8" fill="' + ro + '"/>' + rond(280, 640, 7, ENCRE) + rond(280, 676, 7, ENCRE)
    return svg("#c6dc2e", s, "Taupe")

def souris():
    g, g2, ro = "#c9cbe0", "#a3a6c4", "#ff9ebc"
    s = miroir(rond(96, 102, 100, g2) + rond(96, 102, 66, ro)) + miroir(tete(g, 48, 66))
    s += miroir(tr("M232,120 C236,146 236,160 230,182", g2, 9)) + ch("M262,54 C270,96 268,128 280,158 C292,128 290,96 298,54 Z", g2)
    s += miroir(rond(186, 252, 33, ENCRE) + rond(197, 240, 11, BLANC) + tr("M140,206 C156,192 180,188 200,194", ENCRE, 9))
    s += ch("M280,398 C240,372 232,356 240,338 C250,322 310,322 320,338 C328,356 320,372 280,398 Z", ro) + rond(266, 344, 6, BLANC)
    s += miroir(tr("M214,356 L92,334 M212,374 L88,380", ENCRE, 5)) + tr("M280,398 L280,428 M280,428 C262,450 226,450 210,432 M280,428 C298,450 334,450 350,432", ENCRE, 8)
    s += ch("M256,440 L304,440 L302,486 L258,486 Z", BLANC) + ch("M278,440 L282,440 L282,486 L278,486 Z", g2)
    s += habit("#1f4fd8") + ch("M184,528 L376,528 L392,574 L168,574 Z", "#ffc21a") + ch("M168,574 L392,574 L384,598 L176,598 Z", "#e09c00")
    s += ch("M96,612 L150,596 L470,700 L330,700 Z", ENCRE) + '<rect x="186" y="626" width="52" height="26" rx="5" transform="rotate(18 212 639)" fill="#ffc21a"/>'
    return svg("#f2452c", s, "Souris")

def elephant():
    v, v2, v3 = "#5f63e6", "#8a8ff5", "#4347bf"
    s = miroir(ch("M190,150 C96,72 -30,110 -30,250 C-30,360 30,420 130,392 L190,392 Z", v2) + ch("M140,166 C66,126 14,176 14,254 C14,322 50,358 130,344 Z", "#ff9ebc"))
    s += miroir(tete(v, 34, 54)) + ch("M280,34 C262,34 246,36 232,40 C240,70 262,90 280,92 C298,90 320,70 328,40 C314,36 298,34 280,34 Z", v3)
    s += tr("M212,126 C250,138 310,138 348,126 M226,156 C256,166 304,166 334,156", v3, 8)
    s += miroir('<ellipse cx="176" cy="250" rx="36" ry="30" fill="' + BLANC + '"/>' + rond(182, 254, 18, ENCRE) + rond(188, 247, 5, BLANC) + tr("M136,226 C154,208 192,206 214,222", v3, 11))
    s += miroir(ch("M200,398 C186,430 168,468 176,500 C196,496 228,452 236,400 Z", BLANC))
    s += ch("M232,262 C212,330 222,420 232,500 C240,560 236,600 226,634 C222,668 252,684 280,684 C308,684 338,668 334,634 C324,600 320,560 328,500 C338,420 348,330 328,262 C314,240 246,240 232,262 Z", v2)
    trompe = "".join(tr(f"M{236-a},{y} C256,{y+12} 304,{y+12} {324+a},{y}", v, 7) for y, a in ((310,8),(346,8),(382,6),(418,4),(454,2),(530,-4),(566,-4),(602,-2)))
    corps = habit("#ffc21a") + ch("M196,548 L280,690 L364,548 Z", BLANC) + ch("M40,650 L112,630 L124,690 L52,710 Z", BLANC) + ch("M58,662 L108,648 L110,656 L60,670 Z", ENCRE) + ch("M62,680 L112,666 L114,674 L64,688 Z", ENCRE) + rond(420, 640, 9, ENCRE) + rond(428, 676, 9, ENCRE)
    i = s.rfind('<path d="M232,262')
    s = s[:i] + corps + s[i:] + trompe + rond(264, 656, 8, v3) + rond(296, 656, 8, v3)
    return svg("#8fe0cb", s, "Éléphant")

def renard():
    o, o2 = "#ff7a1a", "#e05d05"
    s = miroir(ch("M150,120 C110,80 84,20 88,-30 C150,-10 220,30 262,86 Z", o) + ch("M150,96 C128,66 114,30 114,4 C152,18 194,44 218,74 Z", ENCRE)) + miroir(tete(o, 52, 70))
    s += ch("M280,52 C268,110 262,150 280,214 C298,150 292,110 280,52 Z", o2)
    s += miroir(ch("M80,300 C80,336 87,366 100,400 C114,438 142,466 160,500 L284,500 L284,436 L280,436 C250,372 190,306 80,300 Z", BLANC))
    s += miroir(ch("M130,252 C156,214 206,216 232,262 C200,284 156,280 130,252 Z", BLANC) + ch("M130,252 C156,214 206,216 232,262 C212,244 160,240 130,252 Z", ENCRE) + rond(190, 256, 16, ENCRE))
    s += ch("M280,360 C250,360 232,374 236,392 C242,414 264,426 280,432 C296,426 318,414 324,392 C328,374 310,360 280,360 Z", ENCRE) + '<ellipse cx="266" cy="376" rx="10" ry="6" fill="#fff" opacity=".7"/>'
    s += tr("M280,432 L280,452 M208,440 C228,470 262,470 280,452 C300,474 350,470 372,420", ENCRE, 9)
    s += habit(ENCRE) + ch("M196,548 L280,650 L364,548 L336,528 L224,528 Z", BLANC) + ch("M258,566 L302,566 L308,600 L322,700 L238,700 L252,600 Z", "#8fe0cb") + ch("M252,600 L308,600 L310,612 L250,612 Z", ENCRE) + ch("M196,548 L160,582 L196,640 L262,700 L280,700 Z", "#3b2a60") + ch("M364,548 L400,582 L364,640 L298,700 L280,700 Z", "#3b2a60")
    s += ch("M430,640 L486,640 L470,612 L456,634 L444,612 Z", "#8fe0cb")
    return svg("#7a52e0", s, "Renard")

if __name__ == "__main__":
    SORTIE.mkdir(parents=True, exist_ok=True)
    for f in (cameleon, poisson, perroquet, taupe, souris, elephant, renard):
        (SORTIE / f"{f.__name__}.svg").write_text(f(), encoding="utf-8"); print(f.__name__)

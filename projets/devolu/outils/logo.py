"""Trace le nom et le signe de Dévolu, puis les écrit partout où ils servent (js/logo.js, pages, icône).

usage : python3 logo.py <dossier du site> [apercu.html]
Le D est plein, traversé par une vague : le bas prend la couleur rare, avec l'accent du é. Seul, il sert de signe.
"""
import sys, re, pathlib
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen

site = pathlib.Path(sys.argv[1]); n = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')

def lettres(mot, graisse, serre):
    f = instantiateVariableFont(TTFont(site / 'fonts/hanken.woff2'), {'wght': graisse}); gs, cm = f.getGlyphSet(), f.getBestCmap(); x, out, pos = 0, [], {}
    for c in mot:
        g = gs[cm[ord(c)]]; p = SVGPathPen(gs, ntos=n); g.draw(TransformPen(p, (1, 0, 0, -1, x, 0))); out.append(p.getCommands()); q = BoundsPen(gs); g.draw(q); pos[c] = (x + q.bounds[0], x + q.bounds[2], q.bounds[3]); x += g.width + serre
    return ''.join(out), x - serre, pos

dl = 602
HAUT = 'M0 -700H262C466 -700 602 -548 602 -350C602 -336 601 -322 600 -309C470 -420 372 -368 296 -290C206 -198 110 -180 0 -262Z'
BAS = 'M0 -208C122 -136 236 -160 332 -258C408 -336 486 -350 590 -254C552 -106 424 0 262 0H0Z'
mot, ml, pos = lettres('evolu', 470, -10)
e0, e1, eh = pos['e']; m = (e0 + e1) / 2; acc = f'M{n(m - 34)} {n(-eh - 74)}L{n(m + 40)} {n(-eh - 232)}H{n(m + 142)}L{n(m + 42)} {n(-eh - 74)}Z'
signe = f'<path fill="currentColor" d="{HAUT}"/><path class="accent" fill="currentColor" d="{BAS}"/>'
X = dl + 84
glisse = lambda d, dx: re.sub(r'([MLHQCT])([^A-Za-z]*)', lambda z: z[1] + ' '.join(n(float(v) + dx) if (z[1] == 'H' or i % 2 == 0) else v for i, v in enumerate(re.findall(r'-?\d+\.?\d*', z[2]))), d)
MOT = f'<svg role="img" aria-label="Dévolu" viewBox="0 -790 {n(X + ml - 90)} 800">{signe}<path fill="currentColor" d="{glisse(mot, X - pos["e"][0])}"/><path class="accent" fill="currentColor" d="{glisse(acc, X - pos["e"][0])}"/></svg>'
SIGNE = f'<svg aria-hidden="true" viewBox="0 -700 {n(dl)} 700">{signe}</svg>'
if len(sys.argv) > 2:
    h = '<meta charset=utf8><style>body{margin:0;display:grid;grid-template-columns:repeat(2,1fr);width:1500px;font-size:0}div{padding:44px;display:grid;gap:34px;align-content:start}svg{display:block}.a svg{height:74px}.b svg{height:26px}.c svg{height:150px}.d svg{height:20px}</style>'
    for f, c, a in (('#F2E4DA', '#5E4B42', '#B87866'), ('#5E4B42', '#F2E4DA', '#e9b3a1')): h += f'<div style="background:{f};color:{c}"><style>[data-a="{a}{f}"] .accent{{color:{a}}}</style><span class=a data-a="{a}{f}">{MOT}</span><span class=b data-a="{a}{f}">{MOT}</span><span class=c data-a="{a}{f}">{SIGNE}</span><span class=d data-a="{a}{f}">{SIGNE}</span></div>'
    pathlib.Path(sys.argv[2]).write_text(h); sys.exit()
(site / 'js/logo.js').write_text(f"// Le nom et le signe, tracés en courbes par projets/devolu/outils/logo.py : un D plein, traversé par une vague.\nexport const MOT = '{MOT}';\nexport const D = '{SIGNE}';\n")
for p in site.rglob('*.html'):
    s = p.read_text(); t = re.sub(r'<svg role="img" aria-label="Dévolu".*?</svg>', lambda _: MOT, s, flags=re.S)
    if t != s: p.write_text(t); print(p)

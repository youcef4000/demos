"""Les couvertures : une photo plein cadre, une bande de verre givré, le titre.
    python3 couvertures.py    écrit dans sites/kitabor/img/ : couv-, photo-, flou- et accueil   (pip install pillow numpy ; Node + Playwright)
Les photos d'origine sont dans photos/ (origine et textes de commande : photos/LISEZ-MOI.md)."""
import json, pathlib, subprocess, tempfile
import numpy as np
from PIL import Image, ImageFilter, ImageOps
from identite import SITE, GLACE, BLEU, symbole, LARGE
ICI = pathlib.Path(__file__).resolve().parent; CAT = json.loads((ICI / "catalogue.json").read_text(encoding="utf-8")); I = SITE / "img"
L, H, BANDE = 1480, 2100, .735      # A5 ; la bande de verre commence aux trois quarts de la hauteur
rvb = lambda c: tuple(int(c[i:i + 2], 16) for i in (1, 3, 5))

def photo(slug): return Image.open(ICI / f"photos/{slug}.webp").convert("RGB")
def cadre(b):
    """La photo au format A5. « haut » = pixels coupés en haut ; ce qui manque en bas est un reflet, caché par le verre."""
    p = photo(b["slug"]); h = round(p.width * H / L); y = b["haut"]
    if y + h > p.height: q = Image.new("RGB", (p.width, y + h)); q.paste(p, (0, 0)); q.paste(ImageOps.flip(p.crop((0, 2 * p.height - y - h, p.width, p.height))), (0, p.height)); p = q
    return p.crop((0, y, p.width, y + h)).resize((L, H), Image.LANCZOS)
def verre(im, y0, teinte=.64, flou=46):
    """Une plaque de verre givré posée sur l'image à partir de y0 : flou, légère réfraction, voile, arête brillante, grain."""
    y = round(im.height * y0); w, h = im.width, im.height - y; m = round(h * .09)
    z = im.filter(ImageFilter.GaussianBlur(flou)).crop((m, y - m // 2, w - m, im.height - m // 2)).resize((w, h), Image.BICUBIC)
    a = np.asarray(z, np.float32); r = np.random.default_rng(7); a = a * (1 - teinte) + np.array(rvb("#f3f9fd"), np.float32) * teinte + r.normal(0, 2.6, (h, w, 1))
    k = np.zeros((h, 1, 1), np.float32); k[:3] = .95; k[3:9] = .42; n = min(150, h - 9); k[9:9 + n, 0, 0] = .3 * (1 - np.linspace(0, 1, n)) ** 2
    a = a * (1 - k) + 255 * k; o = im.copy(); s = np.asarray(o.crop((0, y - 26, w, y)), np.float32); s = s * (1 - .2 * np.linspace(0, 1, 26)[:, None, None] ** 2)
    o.paste(Image.fromarray(s.astype("uint8")), (0, y - 26)); o.paste(Image.fromarray(a.clip(0, 255).astype("uint8")), (0, y)); return o

FLOUS = (64, 44, 30, 19, 11, 5, 0)
def ouverture(b, n):
    """L'ouverture du chapitre n : la photo, givrée au chapitre 1, nette au chapitre 7."""
    im = cadre(b); f = FLOUS[n - 1]
    if f: g = im.filter(ImageFilter.GaussianBlur(f)); im = Image.blend(g, Image.new("RGB", im.size, rvb("#f3f9fd")), .3 * f / 64)
    return verre(im, BANDE)
def titre(b):
    """Le texte de la couverture, en unités de la largeur : même mise en page pour l'image, le PDF et l'EPUB."""
    return f'<h1 class="tc">{"<br>".join(b["lignes"])}</h1><svg class="kc" viewBox="0 -50 {LARGE} 100"><path fill="{BLEU}" d="{symbole()}"/></svg>'
def style_titre(l, police): return f".tc{{position:absolute;left:calc({l}*.075);top:calc({l}*1.419*{BANDE} + {l}*.062);margin:0;font:560 calc({l}*.101)/1.06 {police};letter-spacing:-.035em;color:{BLEU};white-space:nowrap}}.kc{{position:absolute;right:calc({l}*.075);bottom:calc({l}*.07);height:calc({l}*.062)}}"

def accueil():
    """La grande photo d'accueil : le présentateur, avec le mur prolongé vers la gauche pour poser le titre."""
    p = photo("filmer-sans-camera"); l = 1230; q = p.resize((l, round(p.height * l / p.width)), Image.LANCZOS).crop((0, 24, l, 1364)); W, Hh, x = 2880, 1340, 2880 - l - 90
    a = np.asarray(q, np.float32); g = a[:, 4:60].mean(1); d = a[:, -40:-4].mean(1); lisse = lambda c: np.stack([np.convolve(np.pad(c[:, i], 60, "edge"), np.ones(121) / 121, "valid") for i in range(3)], 1)
    o = np.zeros((Hh, W, 3), np.float32); t = np.linspace(0, 1, x)[None, :, None] ** .8; o[:, :x] = np.array(rvb(GLACE), np.float32) * (1 - t) + lisse(g)[:, None] * t; o[:, x:x + l] = a; o[:, x + l:] = lisse(d)[:, None]
    f = np.linspace(0, 1, 70)[None, :, None]; o[:, x:x + 70] = lisse(g)[:, None] * (1 - f) + a[:, :70] * f; o += np.random.default_rng(3).normal(0, 1.6, o.shape[:2] + (1,))
    im = Image.fromarray(o.clip(0, 255).astype("uint8")); im.resize((2200, round(2200 * Hh / W)), Image.LANCZOS).save(I / "accueil.webp", "WEBP", quality=84, method=6)
    p.crop((60, 90, p.width, 1690)).resize((1000, round(1600 * 1000 / (p.width - 60))), Image.LANCZOS).save(I / "accueil-mobile.webp", "WEBP", quality=82, method=6)

def main():
    livres = CAT["livres"]; accueil()
    with tempfile.TemporaryDirectory() as t:
        t = pathlib.Path(t)
        for b in livres:
            s = b["slug"]; c = cadre(b); verre(c, BANDE).save(t / f"{s}.png"); p = photo(s)
            p.resize((720, 1080), Image.LANCZOS).save(I / f"photo-{s}.webp", "WEBP", quality=80, method=6)
            g = np.asarray(Image.blend(p.resize((800, 1200), Image.LANCZOS).filter(ImageFilter.GaussianBlur(30)), Image.new("RGB", (800, 1200), rvb(GLACE)), .34), np.float32); Image.fromarray((g + np.random.default_rng(5).normal(0, 1.4, g.shape[:2] + (1,))).clip(0, 255).astype("uint8")).save(I / f"flou-{s}.webp", "WEBP", quality=88, method=6)
            (t / f"{s}.html").write_text(f'<!doctype html><meta charset="utf-8"><style>@font-face{{font-family:X;src:url({(SITE / "fonts/zalando-expanded.woff2").as_uri()});font-weight:200 900}}body{{margin:0;width:{L}px;height:{H}px;background:url({s}.png);position:relative;overflow:hidden}}{style_titre(f"{L}px", "X")}</style>{titre(b)}', encoding="utf-8")
        js = f"const{{chromium}}=require('playwright');(async()=>{{const b=await chromium.launch();await Promise.all(process.argv.slice(1).map(async f=>{{const p=await b.newPage({{viewport:{{width:{L},height:{H}}}}});await p.goto('file://'+f);await p.evaluate(()=>document.fonts.ready);await p.screenshot({{path:f.replace('.html','-c.png')}})}}));await b.close()}})()"
        subprocess.run(["node", "-e", js, *[str(t / f'{b["slug"]}.html') for b in livres]], check=True)
        for b in livres:
            im = Image.open(t / f'{b["slug"]}-c.png').convert("RGB")
            for n, l, q in (("", 1000, 84), ("-p", 520, 82)): im.resize((l, round(l * H / L)), Image.LANCZOS).save(I / f'couv-{b["slug"]}{n}.webp', "WEBP", quality=q, method=6)
    print("Couvertures :", ", ".join(b["slug"] for b in livres))
if __name__ == "__main__": main()

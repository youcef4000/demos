#!/usr/bin/env python3
"""L'atelier de Kitabor : un fichier texte par livre -> PDF, EPUB, extrait gratuit et pages de la boutique.

    python3 fabrique.py /chemin/des/livres            tout refaire
    python3 fabrique.py /chemin/des/livres --pages    seulement les pages du site (rapide)

Le dossier des livres (*.md et cles.json) RESTE HORS DU DÉPÔT, qui est public : copie dans le Drive du propriétaire,
dossier « Kitabor — livres et accès (privé) ». Dans sites/kitabor/data/ : <livre>.pdf.bin et <livre>.epub.bin (AES-GCM,
une clé par livre) et coffre.json (pour chaque offre, les clés de ses livres, chiffrées par le code du lien d'achat).
Dépendances : pip install cryptography fonttools brotli shapely ; Node + Playwright ; pdftoppm.
"""
import base64, concurrent.futures, hashlib, html, json, os, pathlib, re, secrets, subprocess, sys, tempfile, uuid, zipfile
from identite import SITE, EAU, BLEU, FEU, BRUME, ENCRE
ICI = pathlib.Path(__file__).resolve().parent
CAT = json.loads((ICI / "catalogue.json").read_text(encoding="utf-8")); NB = "\u00a0"

def typo(t):
    """Espaces insécables à la française."""
    t = re.sub(r" ([;:?!»%€])", NB + r"\1", t).replace("« ", "«" + NB); t = re.sub(r"(?<=\d) (?=\d{3}(?!\d))", NB, t)
    return re.sub(r"(?<=\d) (DA|€|%|pixels|px|jours|min|cm|°C|secondes|mots|mois)\b", NB + r"\1", t)
def h(t): return html.escape(typo(t), quote=False)

def lire(p):
    tete, *ch = re.split(r"^## ", p.read_text(encoding="utf-8"), flags=re.M); k = dict(l.split(": ", 1) for l in tete.strip().splitlines()); k["chapitres"] = []
    for c in ch:
        titre, _, corps = c.partition("\n"); n, t = (x.strip() for x in titre.split(" | ")); k["chapitres"].append({"n": int(n), "titre": t, "blocs": blocs(corps)})
    return k
def blocs(corps):
    r, lignes = [], corps.splitlines(); i = 0
    while i < len(lignes):
        l = lignes[i].strip(); i += 1
        if not l: continue
        if l.startswith("### "): r.append(["h", l[4:]])
        elif l.startswith("|"):
            c = [x.strip() for x in l[1:].removesuffix("|").split("|")]
            if r and r[-1][0] == "t": r[-1][1].append(c)
            else: r.append(["t", [c]])
        elif l.startswith("> "): r.append(["c", l[2:]])
        elif l.startswith("- [ ] "): r.append(["g", l[6:]])
        elif l.startswith("? "): r.append(["q", l[2:]])
        elif l.startswith("@@ "): t, _, q = l[3:].partition(" :: "); r.append(["p", t, q, lignes[i].strip()]); i += 1
        else: r.append(["x", l])
    return r

def rendu(c, pdf=False):
    s, dans = [], None
    def ferme():
        nonlocal dans
        if dans: s.append("</div>" if dans == "g" else "</section>"); dans = None
    for b in c["blocs"]:
        k = b[0]
        if k != dans: ferme()
        if k == "x": s.append(f"<p>{h(b[1])}</p>")
        elif k == "h": s.append(f"<h3>{h(b[1])}</h3>")
        elif k == "c": s.append(f'<p class="cle">{h(b[1])}</p>')
        elif k == "t":
            a, *rg = b[1]; s.append(f'<table class="c{len(a)}"><thead><tr>' + "".join(f'<th scope="col">{h(x)}</th>' for x in a) + "</tr></thead><tbody>" + "".join("<tr>" + "".join(f"<td>{h(x)}</td>" for x in l) + "</tr>" for l in rg) + "</tbody></table>")
        elif k == "g":
            if dans != "g": s.append('<h3 class="gt">À faire</h3><div class="gestes">'); dans = "g"
            s.append(f'<p class="geste"><i class="case"></i><span>{h(b[1])}</span></p>')
        elif k == "q": s.append(f'<div class="question"><p><b>{h(b[1])}</b></p>' + ("<u></u><u></u>" if pdf else "") + "</div>")
        elif k == "p":
            if dans != "p": s.append('<section class="prompts"><h3>À copier dans votre assistant IA</h3>'); dans = "p"
            s.append(f'<figure class="prompt"><figcaption><b>{h(b[1])}</b><span>{h(b[2])}</span></figcaption><blockquote>{re.sub(r"(\[[^\]]+\])", r"<mark>\1</mark>", h(b[3]))}</blockquote></figure>')
    ferme(); return "".join(s)

# ---------- PDF ----------
def styles(k):
    f, e = BLEU, "#e6fafa"; F = f"{SITE.as_uri()}/fonts"
    return f"""@font-face{{font-family:X;src:url({F}/zalando-expanded.woff2);font-weight:200 900}}@font-face{{font-family:Z;src:url({F}/zalando-sans.woff2);font-weight:200 900}}@font-face{{font-family:L;src:url({F}/literata.woff2);font-weight:200 900}}
@page{{size:148mm 210mm;margin:16mm 17mm 18mm;@bottom-left{{content:"{k['titre']}";font:500 7.4pt Z;color:#4d5682}}@bottom-right{{content:counter(page);font:600 7.8pt Z;color:{ENCRE}}}}}
@page pleine{{margin:0;@bottom-left{{content:""}}@bottom-right{{content:""}}}}
*{{box-sizing:border-box;margin:0;-webkit-print-color-adjust:exact}}html{{font:400 9.6pt/1.55 L;color:{ENCRE}}}h1,h2,h3{{font-family:X;letter-spacing:-.02em;text-wrap:balance}}
.pleine{{page:pleine;height:210mm;width:148mm;position:relative;overflow:hidden;break-after:page;background:{f};color:{e}}}.pleine>svg{{position:absolute;inset:0;width:148mm;height:210mm}}
.ouv>svg{{opacity:.62}}.ouv b{{position:absolute;left:15mm;top:14mm;font:300 60pt/1 X;letter-spacing:-.05em}}.ouv h2{{position:absolute;left:15mm;right:14mm;bottom:17mm;font-weight:560;font-size:25pt;line-height:1.08}}.ouv .voile{{position:absolute;inset:42% 0 0;background:linear-gradient({f}00,{f} 52%)}}
.garde{{break-after:page}}.garde svg{{height:7mm;display:block;margin-bottom:24mm}}.garde h1{{font-weight:560;font-size:22pt;line-height:1.1;margin-bottom:2.5mm}}.garde .s{{font:500 11pt/1.35 Z;color:{BLEU};margin-bottom:9mm}}.garde p{{margin-bottom:3.4mm}}.garde .n{{font:400 7.4pt/1.5 Z;color:#4d5682;margin-top:12mm}}
.som{{break-after:page}}.som h2{{font-weight:560;font-size:19pt;margin-bottom:8mm}}.som ol{{list-style:none;padding:0}}.som li{{display:grid;grid-template-columns:12mm 1fr;padding:3.5mm 0;border-top:.25mm solid #bfd9e4;font:560 11.5pt/1.3 X;letter-spacing:-.015em}}.som li b{{font-weight:300;color:{BLEU}}}
p{{margin:0 0 2.9mm;orphans:3;widows:3}}h3{{font-weight:600;font-size:11.4pt;line-height:1.25;margin:6mm 0 2.2mm;break-after:avoid}}.chap>:first-child{{margin-top:0}}.chap{{break-after:page}}.chap:last-of-type{{break-after:auto}}
table{{width:100%;border-collapse:collapse;margin:3.4mm 0 5mm;font:400 8.3pt/1.4 Z;break-inside:avoid}}th{{text-align:left;font-weight:650;background:{BLEU};color:#fff;padding:1.9mm 2.4mm;vertical-align:bottom}}td{{border-bottom:.2mm solid #bfd9e4;padding:1.8mm 2.4mm;vertical-align:top}}td:first-child{{font-weight:600}}
.cle{{font:560 12.4pt/1.32 X;letter-spacing:-.015em;margin:5mm 0;padding:4.6mm 5.4mm;background:{EAU};color:{BLEU};break-inside:avoid;text-wrap:balance}}
.gestes{{break-inside:avoid}}.geste{{display:grid;grid-template-columns:6mm 1fr;font:450 9pt/1.42 Z;margin-bottom:2mm}}.case{{width:3.5mm;height:3.5mm;border:.5mm solid {FEU};margin-top:.5mm}}
.question{{break-inside:avoid;margin:4.6mm 0}}.question p{{font:600 9.4pt/1.38 Z;margin-bottom:.5mm}}.question u{{display:block;height:7.6mm;border-bottom:.2mm solid #8fb4c4}}
.prompt{{break-inside:avoid;margin:0 0 3.6mm;background:{BRUME};padding:4mm 4.4mm}}.prompt b{{font:650 9.2pt/1.3 Z;display:block}}.prompt span{{font:400 7.9pt/1.4 Z;color:#3c4576}}.prompt blockquote{{margin:2mm 0 0;font:400 8.6pt/1.52 Z}}mark{{background:#ffd9c7;color:inherit}}"""
NOTE = "Cet exemplaire est pour votre usage personnel et celui de votre activité. Il ne peut être ni revendu, ni partagé, ni publié. Les noms de marques et de logiciels cités appartiennent à leurs propriétaires, sans lien avec Kitabor. Les exemples de commerces sont inventés. Les règles des plateformes changent : vérifiez-les avant de publier. Livre adapté en français, avec l’aide d’une IA, à partir de contenus sous licence d’édition."
def svg(n): return re.sub(r"^<\?xml.*?\?>", "", n.read_text(encoding="utf-8"))
def ouverture(k, n):
    """La gravure du livre, agrandie et décalée : jamais le même morceau d'un chapitre à l'autre."""
    s = svg(ICI / f"gravures/{k['slug']}.svg"); vb = [(120, 780, 1000), (560, 700, 860), (60, 1040, 900), (420, 920, 760), (640, 1100, 840), (200, 860, 1240), (380, 640, 1100)][n - 1]; x, y, l = vb
    s = re.sub(r'viewBox="[^"]+"', f'viewBox="{x} {y} {l} {l*210/148:.0f}" preserveAspectRatio="xMidYMid slice"', s, count=1); return re.sub(r'</g><g fill="url\(#encre\)">.*?</g>', "</g>", s, count=1, flags=re.S).replace("url(#encre)", "#9be0e2")
def pdf(k, tmp):
    c = f'<section class="pleine">{svg(ICI / f"gravures/{k["slug"]}.svg")}</section>'
    c += f'<section class="garde">{svg(SITE / "img/logo.svg")}<h1>{h(k["titre"])}</h1><p class="s">{h(k["sous"])}</p><p>{h(k["promesse"])}</p><p><b>Pour qui.</b> {h(k["pour"])}</p><p><b>À la fin, vous aurez.</b> {h(k["resultat"])}</p><p><b>Ce qu’il vous faut.</b> {h(k["besoin"])}</p><p class="n">{h(NOTE)}<br/>Kitabor est édité par BORNZ LTD, Office 1410, Tottenham Court Road, London W1T 2EW.</p></section>'
    c += '<section class="som"><h2>Dans ce livre</h2><ol>' + "".join(f'<li><b>{x["n"]}</b><span>{h(x["titre"])}</span></li>' for x in k["chapitres"]) + "</ol></section>"
    for x in k["chapitres"]: c += f'<section class="pleine ouv">{ouverture(k, x["n"])}<i class="voile"></i><b>{x["n"]}</b><h2>{h(x["titre"])}</h2></section><section class="chap">{rendu(x, True)}</section>'
    (tmp / "k.html").write_text(f'<!doctype html><html lang="fr"><meta charset="utf-8"><title>{k["titre"]} | Kitabor</title><style>{styles(k)}</style><body>{c}</body></html>', encoding="utf-8")
    js = "const{chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto(process.argv[1],{waitUntil:'networkidle'});await p.evaluate(()=>document.fonts.ready);await p.pdf({path:process.argv[2],preferCSSPageSize:true,printBackground:true,tagged:true,outline:true});await b.close()})()"
    subprocess.run(["node", "-e", js, (tmp / "k.html").as_uri(), str(tmp / "k.pdf")], check=True); return (tmp / "k.pdf").read_bytes()
def apercus(k, p):
    """Trois vraies pages du chapitre 1 pour la boutique : ouverture, texte, modèles à copier."""
    from PIL import Image
    with tempfile.TemporaryDirectory() as t:
        subprocess.run(["pdftoppm", "-r", "118", "-f", "4", "-l", "12", "-png", str(p), f"{t}/p"], check=True); f = sorted(pathlib.Path(t).glob("*.png")); txt = [subprocess.run(["pdftotext", "-f", str(4 + i), "-l", str(4 + i), str(p), "-"], capture_output=True, text=True).stdout for i in range(len(f))]
        fin = next(i for i in range(2, len(f)) if len(txt[i].split()) < 40); pr = next((i for i in range(1, fin) if "copier dans votre" in txt[i]), fin - 1)
        for n, i in enumerate((0, 1, pr)): (lambda im: im.crop((0, 0, im.width - 3, im.height - 3)))(Image.open(f[i]).convert("RGB")).save(SITE / f"img/page-{k['slug']}-{n+1}.webp", "WEBP", quality=84, method=6)

# ---------- EPUB ----------
def epub(k, sortie):
    from PIL import Image; import io
    b = io.BytesIO(); Image.open(SITE / f"img/couv-{k['slug']}.webp").convert("RGB").save(b, "JPEG", quality=88); uid = "urn:uuid:" + str(uuid.uuid5(uuid.NAMESPACE_URL, "kitabor/" + k["slug"]))
    css = "body{margin:5%;line-height:1.5}h1,h2,h3,b,th,.cle{font-family:sans-serif;line-height:1.25}h2 small{display:block;font-size:.6em;font-weight:normal}.cle{font-weight:bold;font-size:1.12em;margin:1.4em 0;padding:.8em;border-left:4px solid #1d2ad6}table{width:100%;border-collapse:collapse;font-size:.88em;margin:1em 0}th,td{text-align:left;vertical-align:top;padding:.45em .5em .45em 0;border-bottom:1px solid #999}.geste{margin:.4em 0}.case{display:inline-block;width:.8em;height:.8em;border:2px solid;margin-right:.6em}.prompt{margin:1em 0;padding:.8em;border:1px solid #999}.prompt span{display:block;font-size:.85em}blockquote{margin:.6em 0 0}mark{background:none;font-weight:bold}.couv{margin:0;text-align:center}.couv img{max-width:100%;max-height:100vh}"
    page = lambda t, c: f'<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="fr" xml:lang="fr"><head><title>{h(t)}</title><link rel="stylesheet" href="s.css"/></head><body>{c}</body></html>'
    f = {"couv.xhtml": page(k["titre"], f'<section class="couv" epub:type="cover"><img src="couv.jpg" alt="{html.escape(k["titre"])}"/></section>'),
         "avant.xhtml": page(k["titre"], f'<h1>{h(k["titre"])}</h1><p><b>{h(k["sous"])}</b></p><p>{h(k["promesse"])}</p><p>{h(k["resultat"])}</p><p>{h(k["besoin"])}</p><p><small>{h(NOTE)} Kitabor, BORNZ LTD, Londres.</small></p>')}
    for x in k["chapitres"]: f[f"c{x['n']}.xhtml"] = page(x["titre"], f'<h2><small>Chapitre {x["n"]}</small>{h(x["titre"])}</h2>{rendu(x)}')
    f["nav.xhtml"] = page("Sommaire", '<nav epub:type="toc" id="toc"><h2>Sommaire</h2><ol>' + "".join(f'<li><a href="c{x["n"]}.xhtml">{h(x["titre"])}</a></li>' for x in k["chapitres"]) + "</ol></nav>")
    ordre = ["couv", "avant", "nav"] + [f"c{x['n']}" for x in k["chapitres"]]
    opf = f'<?xml version="1.0" encoding="utf-8"?>\n<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id" xml:lang="fr"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">{uid}</dc:identifier><dc:title>{h(k["titre"])}</dc:title><dc:language>fr</dc:language><dc:publisher>Kitabor</dc:publisher><dc:creator>Kitabor</dc:creator><meta property="dcterms:modified">2026-12-24T00:00:00Z</meta></metadata><manifest><item id="css" href="s.css" media-type="text/css"/><item id="img" href="couv.jpg" media-type="image/jpeg" properties="cover-image"/>' + "".join(f'<item id="{o}" href="{o}.xhtml" media-type="application/xhtml+xml"{" properties=" + chr(34) + "nav" + chr(34) if o == "nav" else ""}/>' for o in ordre) + "</manifest><spine>" + "".join(f'<itemref idref="{o}"/>' for o in ordre) + "</spine></package>"
    with zipfile.ZipFile(sortie, "w") as z:
        z.writestr(zipfile.ZipInfo("mimetype"), "application/epub+zip", zipfile.ZIP_STORED); met = lambda n, d: z.writestr(n, d, zipfile.ZIP_DEFLATED)
        met("META-INF/container.xml", '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="o/k.opf" media-type="application/oebps-package+xml"/></rootfiles></container>')
        met("o/k.opf", opf); met("o/s.css", css); met("o/couv.jpg", b.getvalue())
        for n, c in f.items(): met("o/" + n, c)

# ---------- accès ----------
ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ"
def cles(dossier, offres, livres):
    p = dossier / "cles.json"; c = json.loads(p.read_text()) if p.exists() else {"offres": {}, "livres": {}}
    for o in offres: c["offres"].setdefault(o, "".join(secrets.choice(ALPHABET) for _ in range(26)))
    for s in livres: c["livres"].setdefault(s, base64.b64encode(secrets.token_bytes(32)).decode())
    p.write_text(json.dumps(c, indent=1)); os.chmod(p, 0o600); return c
def chiffrer(cle, clair):
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    iv = secrets.token_bytes(12); return iv + AESGCM(cle).encrypt(iv, clair, None)

def main():
    dossier = pathlib.Path(sys.argv[1]).resolve()
    if ICI.parents[3] in [dossier, *dossier.parents]: sys.exit("Les livres doivent rester hors du dépôt : il est public.")
    livres = {k["slug"]: k for k in map(lire, sorted(dossier.glob("*.md")))}; ordre = [b["slug"] for b in CAT["livres"]]
    assert set(ordre) <= set(livres), f"Texte manquant : {set(ordre) - set(livres)}"
    if "--pages" not in sys.argv:
        D = SITE / "data"; D.mkdir(exist_ok=True); S = dossier / "sortie"; S.mkdir(exist_ok=True); offres = {**{s: [s] for s in ordre}, "tout": ordre}; c = cles(dossier, offres, ordre)
        def un(s):
            with tempfile.TemporaryDirectory() as t: (S / f"{s}.pdf").write_bytes(pdf(livres[s], pathlib.Path(t)))
            epub(livres[s], S / f"{s}.epub"); apercus(livres[s], S / f"{s}.pdf"); cle = base64.b64decode(c["livres"][s])
            for e in ("pdf", "epub"): (D / f"{s}.{e}.bin").write_bytes(chiffrer(cle, (S / f"{s}.{e}").read_bytes()))
            return f"{s} : PDF {(S / f'{s}.pdf').stat().st_size // 1024} Ko, EPUB {(S / f'{s}.epub').stat().st_size // 1024} Ko"
        with concurrent.futures.ThreadPoolExecutor(3) as ex: print("\n".join(ex.map(un, ordre)))
        coffre = [base64.b64encode(chiffrer(hashlib.sha256(c["offres"][o].encode()).digest(), json.dumps({"offre": o, "cles": {s: c["livres"][s] for s in ss}}).encode())).decode() for o, ss in offres.items()]; (D / "coffre.json").write_text(json.dumps(coffre), encoding="utf-8")
    import pages; pages.tout(livres, ordre, CAT, SITE, typo, h, rendu)
if __name__ == "__main__": main()

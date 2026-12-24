#!/usr/bin/env python3
"""L'atelier de Septain : un fichier texte par kit -> application, PDF, EPUB et pages de vente.

    python3 fabrique.py /chemin/des/sources          tout refaire
    python3 fabrique.py /chemin/des/sources --pages  seulement les pages de vente (rapide)

Le dossier des sources contient les kits (*.md) et cles.json. IL RESTE HORS DU DÉPÔT, qui est public
(copie dans le Drive du propriétaire, dossier « Septain — sources (privé) »). Dans sites/septain/data/ :
  extraits.json   sommaire et jour 1 de chaque kit, en clair : c'est la lecture gratuite
  <kit>.bin, <kit>.pdf.bin, <kit>.epub.bin   le contenu payant, chiffré (AES-GCM, une clé par kit)
  coffre.json     pour chaque offre, ses clés de kits, chiffrées par la clé remise à l'acheteur
Dépendances : pip install cryptography ; Node + Playwright pour le PDF.
"""
import base64, hashlib, html, json, os, pathlib, re, secrets, subprocess, sys, tempfile, uuid, zipfile
ICI = pathlib.Path(__file__).resolve().parent
SITE = ICI.parents[3] / "sites/septain"
CAT = json.loads((ICI / "catalogue.json").read_text(encoding="utf-8"))
NB = "\u00a0"

def typo(t):
    """Espaces insécables à la française."""
    t = re.sub(r" ([;:?!»%€])", NB + r"\1", t).replace("« ", "«" + NB)
    t = re.sub(r"(?<=\d) (?=\d{3}(?!\d))", NB, t)
    return re.sub(r"(?<=\d) (DA|€|%|pixels|px|jours|min|cm|°C|secondes|mots)\b", NB + r"\1", t)
def h(t): return html.escape(typo(t), quote=False)

# ---------- lecture des sources ----------
def lire(p):
    tete, *jours = re.split(r"^## ", p.read_text(encoding="utf-8"), flags=re.M)
    k = dict(l.split(": ", 1) for l in tete.strip().splitlines()); k["jours"] = []
    for j in jours:
        titre, _, corps = j.partition("\n")
        n, t, d, v = (x.strip() for x in titre.split(" | "))
        k["jours"].append({"n": int(n), "titre": t, "duree": d, "vers": v, "blocs": blocs(corps)})
    assert len(k["jours"]) == 7, f"{p.name} : il faut sept jours"
    return k

def blocs(corps):
    r, lignes = [], corps.splitlines(); i = 0
    while i < len(lignes):
        l = lignes[i].strip(); i += 1
        if not l: continue
        if l.startswith("### "): r.append(["h", l[4:]])
        elif l.startswith("| "):
            c = [x.strip() for x in l.strip("|").split("|")]
            if r and r[-1][0] == "t": r[-1][1].append(c)
            else: r.append(["t", [c]])
        elif l.startswith("> "): r.append(["c", l[2:]])
        elif l.startswith("- [ ] "): r.append(["g", l[6:]])
        elif l.startswith("? "): r.append(["q", l[2:]])
        elif l.startswith("@@ "):
            t, _, q = l[3:].partition(" :: "); r.append(["p", t, q, lignes[i].strip()]); i += 1
        else: r.append(["x", l])
    return r

def rendu(j, mode):
    """mode : app (cases, réponses, copie), pdf (cases et lignes à remplir), epub (texte seul)."""
    s, g, q, dans = [], 0, 0, None
    def ferme():
        nonlocal dans
        if dans: s.append("</div>" if dans == "g" else "</div></section>"); dans = None
    for b in j["blocs"]:
        k = b[0]
        if k != dans: ferme()
        if k == "x": s.append(f"<p>{h(b[1])}</p>")
        elif k == "h": s.append(f"<h3>{h(b[1])}</h3>")
        elif k == "c": s.append(f'<p class="cle">{h(b[1])}</p>')
        elif k == "t":
            a, *c = b[1]; long = " trois" if len(a) > 2 else ""
            s.append(f'<table class="tab{long}"><thead><tr>' + "".join(f'<th scope="col">{h(x)}</th>' for x in a) + "</tr></thead><tbody>"
                     + "".join("<tr>" + "".join(f'<td data-t="{html.escape(typo(a[n]))}">{h(x)}</td>' for n, x in enumerate(l)) + "</tr>" for l in c) + "</tbody></table>")
        elif k == "g":
            if dans != "g": s.append('<h3 class="gt">À faire aujourd’hui</h3><div class="gestes">'); dans = "g"
            s.append(f'<label class="geste"><input type="checkbox" data-g="{g}"/><span>{h(b[1])}</span></label>' if mode == "app" else f'<p class="geste"><i class="case"></i><span>{h(b[1])}</span></p>'); g += 1
        elif k == "q":
            s.append(f'<div class="question"><label for="q{j["n"]}-{q}">{h(b[1])}</label>' + (f'<textarea id="q{j["n"]}-{q}" data-q="{q}" rows="4"></textarea><small>Gardé sur cet appareil seulement.</small>' if mode == "app" else '<div class="lignes"><u></u><u></u><u></u></div>' if mode == "pdf" else "") + "</div>"); q += 1
            if mode != "app": s[-1] = re.sub(r"<label[^>]*>(.*?)</label>", r"<p><strong>\1</strong></p>", s[-1])
        elif k == "p":
            if dans != "p": s.append('<section class="prompts"><h3>À copier dans votre assistant</h3><div>'); dans = "p"
            txt = re.sub(r"(\[[^\]]+\])", r"<mark>\1</mark>", h(b[3]))
            s.append(f'<figure class="prompt"><figcaption><b>{h(b[1])}</b><span>{h(b[2])}</span></figcaption><blockquote>{txt}</blockquote>' + ('<button type="button" class="copier">Copier</button>' if mode == "app" else "") + "</figure>")
    ferme(); return "".join(s)

# ---------- PDF ----------
def styles_pdf(k):
    f, sur = CAT["couleurs"][k["animal"]]
    return f"""@font-face{{font-family:H;src:url({SITE.as_uri()}/fonts/chiffres.woff2);font-weight:200 900;font-stretch:75% 125%;unicode-range:U+30-39}}@font-face{{font-family:H;src:url({SITE.as_uri()}/fonts/hubot-sans.woff2);font-weight:200 900;font-stretch:75% 125%;unicode-range:U+0-2F,U+3A-FFFF}}@font-face{{font-family:L;src:url({SITE.as_uri()}/fonts/literata.woff2);font-weight:200 900}}
@page{{size:148mm 210mm;margin:17mm 16mm 19mm;@bottom-left{{content:"{k['titre']}";font:600 7.5pt H;color:#6d6480}}@bottom-right{{content:counter(page);font:800 8pt H;color:#1d1330}}}}
@page pleine{{margin:0;@bottom-left{{content:""}}@bottom-right{{content:""}}}}
*{{box-sizing:border-box;margin:0;-webkit-print-color-adjust:exact}}html{{font:400 9.6pt/1.56 L;color:#1d1330}}
.couv{{page:pleine;height:210mm;background:{f};color:{sur};position:relative;overflow:hidden;break-after:page}}.couv img.a{{position:absolute;left:0;bottom:0;width:148mm;height:185mm}}.couv h1{{position:absolute;left:12mm;right:12mm;top:11mm;font:900 27pt/.95 H;font-stretch:125%;letter-spacing:-.04em;word-spacing:.1em}}
.garde{{break-after:page}}.garde img{{height:9mm;margin-bottom:15mm}}h2{{font:900 21pt/1.02 H;font-stretch:125%;letter-spacing:-.035em;word-spacing:.1em;text-wrap:balance}}.garde p{{margin-top:3.4mm}}.garde h2{{font-size:18pt}}.garde .n{{font:500 7.8pt/1.5 H;color:#5b5270;margin-top:11mm}}
.poeme{{break-after:page}}.poeme .v{{margin-top:3mm}}.poeme ol{{list-style:none;padding:0;margin-top:6mm}}.poeme li{{display:grid;grid-template-columns:44mm 1fr;gap:6mm;align-items:center;height:20mm}}.bande{{display:block;height:20mm;background-size:112mm 140mm}}.poeme .bande{{background-position-x:-56mm!important}}.poeme b{{font:800 9.6pt/1.2 H;display:block}}.poeme span{{font:italic 400 9.4pt/1.35 L}}
.jour{{break-before:page}}.tete{{margin-bottom:7mm}}.tete .bande{{height:20.7mm;width:116mm;background-size:116mm 145mm;margin-bottom:5mm}}.tete small{{font:700 8pt H;display:block;margin-bottom:1.6mm}}.tete em{{display:block;font:italic 400 11pt/1.4 L;margin-top:3mm}}
p{{margin:0 0 2.7mm;orphans:3;widows:3}}h3{{font:800 11.4pt/1.2 H;letter-spacing:-.012em;margin:5.4mm 0 2mm;break-after:avoid}}
.tab{{width:100%;border-collapse:collapse;margin:3mm 0 4.4mm;font:400 8.2pt/1.36 H}}.tab th{{text-align:left;font-weight:800;border-bottom:.6mm solid #1d1330;padding:0 2.5mm 1.3mm 0;vertical-align:bottom}}.tab td{{border-bottom:.2mm solid #cfc9d8;padding:1.5mm 2.5mm 1.5mm 0;vertical-align:top}}.tab{{break-inside:avoid}}
.cle{{font:800 12.6pt/1.24 H;letter-spacing:-.015em;margin:5.5mm 0;break-inside:avoid;text-wrap:balance}}
.gestes{{break-inside:avoid}}.geste{{display:grid;grid-template-columns:5.6mm 1fr;font:500 8.9pt/1.42 H;margin-bottom:1.9mm}}.case{{width:3.4mm;height:3.4mm;border:.45mm solid #1d1330;margin-top:.55mm}}
.question{{break-inside:avoid;margin:5.5mm 0}}.question p{{font:800 9.4pt/1.35 H;margin-bottom:1mm}}.question strong{{font-weight:800}}.lignes u{{display:block;height:7.4mm;border-bottom:.2mm solid #a79fb6}}
.prompt{{break-inside:avoid;margin:0 0 3.4mm;background:#f3f0f7;padding:3.6mm 4mm}}.prompt b{{font:800 9pt/1.3 H;display:block}}.prompt span{{font:400 7.9pt/1.4 H;color:#5b5270}}.prompt blockquote{{margin:1.8mm 0 0;font:400 8.5pt/1.5 H}}mark{{background:{'#ffe08a' if k['animal']!='perroquet' else '#ffc9d9'};color:inherit}}"""

def pdf(k, tmp):
    im = f"{SITE.as_uri()}/img/{k['animal']}.svg"
    bande = lambda i: f'<i class="bande" style="background-image:url({im});background-position:0 {i*100/6:.3f}%"></i>'
    corps = f'<section class="couv"><img class="a" src="{im}" alt=""/><h1>{h(k["titre"])}</h1></section>'
    corps += f'<section class="garde"><img src="{SITE.as_uri()}/img/logo.svg" alt="Septain"/><h2>{h(k["probleme"])}</h2><p>{h(k["promesse"])}</p><p>{h(k["pour"])}</p><p><b>À la fin de la semaine.</b> {h(k["resultat"])}</p><p><b>Ce qu’il vous faut.</b> {h(k["besoin"])}</p><p class="n">Cet exemplaire est pour votre usage personnel et celui de votre activité. Il ne peut être ni revendu, ni partagé, ni publié. Les noms de marques et de logiciels cités appartiennent à leurs propriétaires, sans lien avec Septain. Les règles des plateformes changent : vérifiez-les avant de publier. Kit adapté en français à partir de contenus sous licence d’édition.<br/>Septain est édité par BORNZ LTD, Office 1410, Tottenham Court Road, London W1T 2EW.</p></section>'
    corps += '<section class="poeme"><h2>Votre semaine</h2><p class="v">Un vers par jour. Il vous tutoie exprès : c’est un pense-bête, à se répéter.</p><ol>' + "".join(f'<li>{bande(j["n"]-1)}<div><b>Jour {j["n"]}. {h(j["titre"])}</b><span>{h(j["vers"])}</span></div></li>' for j in k["jours"]) + "</ol></section>"
    for j in k["jours"]:
        corps += f'<section class="jour"><div class="tete">{bande(j["n"]-1)}<small>Jour {j["n"]}, {h(j["duree"])}</small><h2>{h(j["titre"])}</h2><em>{h(j["vers"])}</em></div>{rendu(j, "pdf")}</section>'
    (tmp / "k.html").write_text(f'<!doctype html><html lang="fr"><meta charset="utf-8"><title>{k["titre"]} | Septain</title><style>{styles_pdf(k)}</style><body>{corps}</body></html>', encoding="utf-8")
    js = "const{chromium}=require('playwright');(async()=>{const b=await chromium.launch();const p=await b.newPage();await p.goto(process.argv[1],{waitUntil:'networkidle'});await p.evaluate(()=>document.fonts.ready);await p.pdf({path:process.argv[2],preferCSSPageSize:true,printBackground:true,tagged:true,outline:true});await p.setViewportSize({width:1000,height:1250});await p.goto(process.argv[3]);await p.screenshot({path:process.argv[4]});await b.close()})()"
    (tmp / "couv.html").write_text(f'<style>@font-face{{font-family:H;src:url({SITE.as_uri()}/fonts/hubot-sans.woff2);font-weight:200 900;font-stretch:75% 125%}}body{{margin:0;background:{CAT["couleurs"][k["animal"]][0]};color:{CAT["couleurs"][k["animal"]][1]};width:1000px;height:1250px;overflow:hidden;position:relative}}img{{position:absolute;left:60px;bottom:0;width:880px}}h1{{position:absolute;left:60px;right:60px;top:44px;margin:0;font:900 96px/.92 H;font-stretch:125%;letter-spacing:-.045em;word-spacing:.1em}}</style><img src="{im}"><h1>{h(k["titre"])}</h1>', encoding="utf-8")
    subprocess.run(["node", "-e", js, (tmp/"k.html").as_uri(), str(tmp/"k.pdf"), (tmp/"couv.html").as_uri(), str(tmp/"couv.png")], check=True)
    return (tmp / "k.pdf").read_bytes(), (tmp / "couv.png").read_bytes()

# ---------- EPUB ----------
def epub(k, couv, sortie):
    uid = "urn:uuid:" + str(uuid.uuid5(uuid.NAMESPACE_URL, "septain/" + k["slug"]))
    css = "body{margin:5%;line-height:1.5}h1,h2,h3,b,th,.cle{font-family:sans-serif;line-height:1.2}h2 small{display:block;font-size:.6em;font-weight:normal}.vers{font-style:italic}.cle{font-weight:bold;font-size:1.15em;margin:1.4em 0}table{width:100%;border-collapse:collapse;font-size:.88em;margin:1em 0}th,td{text-align:left;vertical-align:top;padding:.45em .5em .45em 0;border-bottom:1px solid #999}.geste{margin:.4em 0}.case{display:inline-block;width:.8em;height:.8em;border:2px solid;margin-right:.6em}.prompt{margin:1em 0;padding:.8em;border:1px solid #999}.prompt span{display:block;font-size:.85em}blockquote{margin:.6em 0 0}mark{background:none;font-weight:bold}.couv{margin:0;text-align:center}.couv img{max-width:100%;max-height:100vh}"
    page = lambda t, c: f'<?xml version="1.0" encoding="utf-8"?>\n<!DOCTYPE html>\n<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops" lang="fr" xml:lang="fr"><head><title>{h(t)}</title><link rel="stylesheet" href="s.css"/></head><body>{c}</body></html>'
    f = {"couv.xhtml": page(k["titre"], f'<section class="couv" epub:type="cover"><img src="couv.png" alt="{html.escape(k["titre"])}"/></section>'),
         "avant.xhtml": page(k["titre"], f'<h1>{h(k["titre"])}</h1><p><b>{h(k["probleme"])}</b></p><p>{h(k["promesse"])}</p><p>{h(k["resultat"])}</p><p>{h(k["besoin"])}</p><p>Usage personnel : ni revente, ni partage, ni publication. Kit adapté en français à partir de contenus sous licence d’édition. Septain, BORNZ LTD, Londres.</p>')}
    for j in k["jours"]: f[f"jour{j['n']}.xhtml"] = page(j["titre"], f'<h2><small>Jour {j["n"]}, {h(j["duree"])}</small>{h(j["titre"])}</h2><p class="vers">{h(j["vers"])}</p>{rendu(j, "epub")}')
    f["nav.xhtml"] = page("Sommaire", '<nav epub:type="toc" id="toc"><h2>Sommaire</h2><ol>' + "".join(f'<li><a href="jour{j["n"]}.xhtml">Jour {j["n"]}. {h(j["titre"])}</a></li>' for j in k["jours"]) + "</ol></nav>")
    ordre = ["couv", "avant", "nav"] + [f"jour{n}" for n in range(1, 8)]
    opf = f'<?xml version="1.0" encoding="utf-8"?>\n<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id" xml:lang="fr"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">{uid}</dc:identifier><dc:title>{h(k["titre"])}</dc:title><dc:language>fr</dc:language><dc:publisher>Septain</dc:publisher><dc:creator>Septain</dc:creator><meta property="dcterms:modified">2026-12-23T00:00:00Z</meta></metadata><manifest><item id="css" href="s.css" media-type="text/css"/><item id="img" href="couv.png" media-type="image/png" properties="cover-image"/>' + "".join(f'<item id="{o}" href="{o}.xhtml" media-type="application/xhtml+xml"{" properties=" + chr(34) + "nav" + chr(34) if o == "nav" else ""}/>' for o in ordre) + "</manifest><spine>" + "".join(f'<itemref idref="{o}"/>' for o in ordre) + "</spine></package>"
    with zipfile.ZipFile(sortie, "w") as z:
        z.writestr(zipfile.ZipInfo("mimetype"), "application/epub+zip", zipfile.ZIP_STORED)
        def met(n, d): z.writestr(n, d, zipfile.ZIP_DEFLATED)
        met("META-INF/container.xml", '<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="o/k.opf" media-type="application/oebps-package+xml"/></rootfiles></container>')
        met("o/k.opf", opf); met("o/s.css", css); met("o/couv.png", couv)
        for n, c in f.items(): met("o/" + n, c)
    return pathlib.Path(sortie).read_bytes()

# ---------- chiffrement ----------
ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ"
def normaliser(c): return re.sub(r"[^0-9A-Z]", "", c.upper())
def cles(dossier, offres, kits):
    p = dossier / "cles.json"; c = json.loads(p.read_text()) if p.exists() else {"offres": {}, "kits": {}}
    for o in offres: c["offres"].setdefault(o, "SEPT-" + "-".join("".join(secrets.choice(ALPHABET) for _ in range(5)) for _ in range(5)))
    for s in kits: c["kits"].setdefault(s, base64.b64encode(secrets.token_bytes(32)).decode())
    p.write_text(json.dumps(c, indent=1)); os.chmod(p, 0o600); return c
def chiffrer(cle, clair):
    from cryptography.hazmat.primitives.ciphers.aead import AESGCM
    iv = secrets.token_bytes(12); return iv + AESGCM(cle).encrypt(iv, clair, None)

def main():
    dossier = pathlib.Path(sys.argv[1]).resolve()
    if ICI.parents[3] in [dossier, *dossier.parents]: sys.exit("Les sources doivent rester hors du dépôt : il est public.")
    kits = {k["slug"]: k for k in map(lire, sorted(dossier.glob("*.md")))}
    ordre = [p["kit"] for p in CAT["problemes"] if p.get("kit") in kits]
    if "--pages" not in sys.argv:
        D = SITE / "data"; D.mkdir(exist_ok=True); offres = {**{s: [s] for s in ordre}, "trio": ordre}; c = cles(dossier, offres, ordre)
        ext = {}
        for s in ordre:
            k = kits[s]; cle = base64.b64decode(c["kits"][s])
            ext[s] = {x: typo(k[x]) for x in ("slug", "numero", "animal", "titre", "probleme", "promesse", "resultat", "besoin")}
            ext[s]["jours"] = [{x: typo(j[x]) if isinstance(j[x], str) else j[x] for x in ("n", "titre", "duree", "vers")} for j in k["jours"]]
            ext[s]["jours"][0]["html"] = rendu(k["jours"][0], "app")
            (D / f"{s}.bin").write_bytes(chiffrer(cle, json.dumps([rendu(j, "app") for j in k["jours"]], ensure_ascii=False).encode()))
            with tempfile.TemporaryDirectory() as t:
                t = pathlib.Path(t); p, couv = pdf(k, t); e = epub(k, couv, t / "k.epub")
            (dossier / "sortie").mkdir(exist_ok=True); (dossier / f"sortie/{s}.pdf").write_bytes(p); (dossier / f"sortie/{s}.epub").write_bytes(e); (dossier / f"sortie/{s}.png").write_bytes(couv)
            (D / f"{s}.pdf.bin").write_bytes(chiffrer(cle, p)); (D / f"{s}.epub.bin").write_bytes(chiffrer(cle, e))
            print(f"{s} : PDF {len(p)//1024} Ko, EPUB {len(e)//1024} Ko")
        (D / "extraits.json").write_text(json.dumps(ext, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
        coffre = [base64.b64encode(chiffrer(hashlib.sha256(normaliser(c["offres"][o]).encode()).digest(), json.dumps({"offre": o, "cles": {s: c["kits"][s] for s in ss}}).encode())).decode() for o, ss in offres.items()]
        (D / "coffre.json").write_text(json.dumps(coffre), encoding="utf-8")
    import pages; pages.tout(kits, ordre, CAT, SITE, typo, h, rendu)

if __name__ == "__main__": main()

"""Moteur des documents de la page Ressources : un contenu (blocs, en fr / en / ar) → HTML (pour le PDF), Word, Excel.

Un texte est un triplet (fr, en, ar) ou une simple chaîne (identique dans les trois langues).
Blocs : ('h', T) titre · ('p', T) paragraphe · ('ul', [T]) liste · ('check', [T]) cases à cocher · ('note', T) encadré
        ('champs', [(T, lignes)]) à remplir · ('table', [T entêtes], [[T…]], [largeurs]) · ('html', T) PDF seulement
        ('saut',) nouvelle page · ('msg', [(T titre, T texte)]) messages prêts à envoyer
"""
import html as H
import pathlib
import re

ICI = pathlib.Path(__file__).resolve().parent
SITE = ICI.parents[2] / 'sites/hooked-academy'
POLICES = (SITE / 'assets/fonts').as_uri()
LANGS = ('fr', 'en', 'ar')
COULEUR = {'ecrire': '#b8860b', 'tourner': '#c2571a', 'ia': '#6d4bd0', 'mesurer': '#1f7a4d', 'clients': '#1d6fa5', 'sites': '#0f8a72'}
MARQUE = '<svg viewBox="0 0 48 48" width="36" height="36"><rect width="48" height="48" rx="12" fill="#17140c"/><g transform="translate(6 6) scale(.75)"><g fill="#e0be55"><rect x="8.5" y="9" width="5.5" height="30" rx="2.75"/><rect x="34" y="9" width="5.5" height="30" rx="2.75"/></g><g fill="none" stroke="#e0be55" stroke-width="5.5" stroke-linecap="round"><path d="M19.4 29.2 24 18.8"/><path d="M28.6 29.2 24 18.8"/></g></g></svg>'


def L(x, lang):
    """Texte d'une langue (repli : français)."""
    if isinstance(x, (tuple, list)):
        i = LANGS.index(lang)
        x = x[i] if i < len(x) and x[i] else x[0]
    if lang == 'ar' and isinstance(x, str):  # durées et pixels : écrits en toutes lettres, sinon le sens de lecture les inverse
        x = re.sub(r'^(\d+)–(\d+) s$', r'من \1 إلى \2 ث', x)
        x = re.sub(r'(\d+) px', r'\1 بكسل', x)
    return x


def fin(s):
    """Échappe, puis **gras** et [à remplir] ; insécables français avant ? ! : ; »."""
    s = H.escape(str(s), quote=False)
    s = re.sub(r'\*\*(.+?)\*\*', r'<b>\1</b>', s)
    s = re.sub(r'\[([^\]\n]+)\]', r'<span class="v">[\1]</span>', s)
    s = re.sub(r'(\d+ × \d+)', r'<bdi dir="ltr">\1</bdi>', s)
    s = re.sub(r'«([^\u0600-\u06ff»]{12,})»(?=[^<]*[\u0600-\u06ff]|$|\s*\+)', r'«<bdi dir="ltr">\1</bdi>»', s) if re.search(r'[\u0600-\u06ff]', s) or re.fullmatch(r'«[a-z ,]+»', s) else s
    s = re.sub(r' (?=[?!:;»])', '\u00a0', s).replace('« ', '«\u00a0')
    return s.replace('\n', '<br>')


CSS = """
@font-face{font-family:Fig;src:url(P/figtree-latin.woff2);font-weight:300 900}
@font-face{font-family:Fig;src:url(P/figtree-latin-ext.woff2);font-weight:300 900;unicode-range:U+0100-02FF,U+1E00-1EFF,U+20A0-20AB}
@font-face{font-family:Arc;src:url(P/archivo-latin.woff2);font-weight:100 900;font-stretch:62% 125%}
@font-face{font-family:Ara;src:url(P/plex-arabic-400-arabic.woff2);font-weight:400}
@font-face{font-family:Ara;src:url(P/plex-arabic-600-arabic.woff2);font-weight:600 900}

*{box-sizing:border-box}html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{margin:0;font:400 10.4pt/1.5 Fig,Ara,sans-serif;color:#1a1712}
[dir=rtl] body{font:400 10.8pt/1.7 Ara,Fig,sans-serif}
.tete{display:flex;align-items:flex-start;gap:14px;padding-bottom:12px;margin-bottom:14px;border-bottom:3px solid ACC}
.tete div{flex:1}.tete small{display:block;font-size:8.4pt;font-weight:700;color:ACC;letter-spacing:.02em}
.tete h1{margin:2px 0 3px;font:800 21pt/1.12 Arc,Ara,sans-serif;letter-spacing:-.01em}
[dir=rtl] .tete h1{font:700 19pt/1.4 Ara,sans-serif;letter-spacing:0}
.tete p{margin:0;color:#5b564b;font-size:10pt}
h2{margin:17px 0 7px;font:800 13pt/1.25 Arc,Ara,sans-serif;color:#17140c;break-after:avoid;display:flex;gap:8px;align-items:center}
[dir=rtl] h2{font:700 13pt/1.5 Ara,sans-serif}
h2:before{content:'';width:9px;height:9px;border-radius:3px;background:ACC;flex:none}
p{margin:0 0 8px}h2+p,h2+.note{break-after:avoid}.court{break-inside:avoid}ul,ol{margin:0 0 9px;padding-inline-start:18px}li{margin:0 0 4px}li::marker{color:ACC}
.ck{list-style:none;padding:0}.ck li{position:relative;padding-inline-start:23px;margin-bottom:6px;break-inside:avoid}
.ck li:before{content:'';position:absolute;inset-inline-start:0;top:.22em;width:12px;height:12px;border:1.5px solid #17140c;border-radius:3px}
.note{margin:10px 0 12px;padding:9px 13px;border-radius:9px;background:#f6f2e6;border-inline-start:4px solid ACC;break-inside:avoid;font-size:9.8pt}
.ch{margin:0 0 9px;break-inside:avoid}.ch b{display:block;font-size:9.8pt;margin-bottom:3px}.ch i{display:block;height:27px;border-bottom:1px solid #c9c2b0}.ch b+i{height:21px}
table{width:calc(100% - 1px);border-collapse:collapse;break-inside:auto;margin:4px 0 12px;font-size:9.3pt;line-height:1.42}
[dir=rtl] table{font-size:9.7pt;line-height:1.6}
th{background:#17140c;color:#fff;text-align:start;padding:6px 8px;font-weight:700;font-size:8.8pt}
td{border:1px solid #ddd6c5;padding:5px 8px;vertical-align:top}tr{break-inside:avoid}thead{display:table-header-group}
tbody tr:nth-child(even) td{background:#faf8f2}td.vide{height:27px}
.v{color:ACC;font-weight:600}.n{width:1%;white-space:nowrap;color:#8b8474;font-weight:700}
.msg{margin:0 0 10px;border:1px solid #ddd6c5;border-radius:10px;overflow:hidden;break-inside:avoid}
.msg b.t{display:block;padding:6px 12px;background:#f6f2e6;font-size:9.6pt}.msg div{padding:8px 12px}
.dz{font-family:Ara,sans-serif;font-size:10pt}
.saut{break-before:page}.g2{display:grid;grid-template-columns:1fr 1fr;gap:12px}
"""

PIED = {'fr': 'Hooked Academy · hooked-academy.tech', 'en': 'Hooked Academy · hooked-academy.tech', 'ar': 'Hooked Academy · hooked-academy.tech'}


def page_html(doc, lang):
    acc = COULEUR[doc['cat']]
    out = []
    for b in doc['blocs']:
        k = b[0]
        if k == 'h':
            out.append(f'<h2>{fin(L(b[1], lang))}</h2>')
        elif k == 'p':
            out.append(f'<p>{fin(L(b[1], lang))}</p>')
        elif k == 'note':
            out.append(f'<div class="note">{fin(L(b[1], lang))}</div>')
        elif k in ('ul', 'check'):
            out.append(f'<ul class="{"ck" if k == "check" else ""}">' + ''.join(f'<li>{fin(L(x, lang))}</li>' for x in b[1]) + '</ul>')
        elif k == 'champs':
            out.append(''.join(f'<div class="ch"><b>{fin(L(t, lang))}</b>{"<i></i>" * n}</div>' for t, n in b[1]))
        elif k == 'table':
            lar = b[3] if len(b) > 3 else None
            col = '<colgroup>' + ''.join(f'<col style="width:{w}%">' for w in lar) + '</colgroup>' if lar else ''
            tete = '<thead><tr>' + ''.join(f'<th>{fin(L(x, lang))}</th>' for x in b[1]) + '</tr></thead>' if b[1] else ''
            rows = ''.join('<tr>' + ''.join(f'<td class="{"" if L(c, lang) else "vide"}">{fin(L(c, lang))}</td>' for c in r) + '</tr>' for r in b[2])
            out.append(f'<table class="{"court" if len(b[2]) < 9 else ""}">{col}{tete}<tbody>{rows}</tbody></table>')
        elif k == 'msg':
            out.append(''.join(f'<div class="msg"><b class="t">{fin(L(t, lang))}</b><div>{fin(L(x, lang))}</div></div>' for t, x in b[1]))
        elif k == 'phrases':  # numéro, phrase, puis la darija à côté (en arabe : la darija seule)
            rows = ''.join(f'<tr><td class="n">{r[0]}</td><td>{fin(L(r[1], lang))}</td>' + (f'<td dir="rtl" lang="ar" class="dz">{fin(r[2][0])}</td>' if lang != 'ar' else '') + '</tr>' for r in b[1])
            out.append(f'<table class="court"><colgroup><col style="width:7%"><col{" style=width:50%" if lang != "ar" else ""}>{"<col>" if lang != "ar" else ""}</colgroup><tbody>{rows}</tbody></table>')
        elif k == 'html':
            out.append(L(b[1], lang))
        elif k == 'saut':
            out.append('<div class="saut"></div>')
    css = CSS.replace('P/', POLICES + '/').replace('ACC', acc)
    d = 'rtl' if lang == 'ar' else 'ltr'
    from contenu_cats import CATS
    return f'''<!doctype html><html lang="{lang}" dir="{d}"><head><meta charset="utf-8"><title>{H.escape(L(doc["titre"], lang))}</title><style>{css}{doc.get("css", "")}</style></head>
<body><header class="tete">{MARQUE}<div><small>{fin(L(CATS[doc["cat"]], lang))}</small><h1>{fin(L(doc["titre"], lang))}</h1><p>{fin(L(doc["sous"], lang))}</p></div></header>{"".join(out)}</body></html>'''


# ---------------------------------------------------------------- Word
def docx(doc, lang, chemin):
    from docx import Document
    from docx.enum.table import WD_TABLE_ALIGNMENT
    from docx.oxml import OxmlElement
    from docx.oxml.ns import qn
    from docx.shared import Mm, Pt, RGBColor

    rtl = lang == 'ar'
    acc = RGBColor.from_string(COULEUR[doc['cat']][1:].upper())
    d = Document()
    s = d.sections[0]
    s.page_width, s.page_height = Mm(210), Mm(297)
    s.left_margin = s.right_margin = Mm(18)
    s.top_margin = s.bottom_margin = Mm(16)
    st = d.styles['Normal']
    st.font.name = 'Arial'
    st.font.size = Pt(10.5)
    st.element.rPr.rFonts.set(qn('w:cs'), 'Arial')
    st.paragraph_format.space_after = Pt(5)

    def sens(p):
        if rtl:
            p._p.get_or_add_pPr().append(OxmlElement('w:bidi'))
        return p

    def runs(p, txt, gras=False, taille=None, couleur=None):
        for i, m in enumerate(re.split(r'\*\*(.+?)\*\*', txt)):
            if not m:
                continue
            r = p.add_run(m)
            r.bold = gras or i % 2 == 1
            if taille:
                r.font.size = Pt(taille)
                sz = OxmlElement('w:szCs')
                sz.set(qn('w:val'), str(int(taille * 2)))
                r._r.get_or_add_rPr().append(sz)
            if couleur is not None:
                r.font.color.rgb = couleur
            if rtl:
                if r.bold:
                    r._r.get_or_add_rPr().append(OxmlElement('w:bCs'))
                r._r.get_or_add_rPr().append(OxmlElement('w:rtl'))
        return p

    def para(txt, **k):
        lignes = txt.split('\n')
        for x in lignes:
            p = runs(sens(d.add_paragraph()), x, **k)
        return p

    def bord(p, cote, coul, ep):
        pb = OxmlElement('w:pBdr')
        for c in ((cote, 'between') if cote == 'bottom' else (cote,)):  # « between » : une ligne par paragraphe
            e = OxmlElement(f'w:{c}')
            for a, v in (('val', 'single'), ('sz', str(ep)), ('space', '4'), ('color', coul)):
                e.set(qn(f'w:{a}'), v)
            pb.append(e)
        p._p.get_or_add_pPr().append(pb)

    para(L(doc['titre'], lang), gras=True, taille=20).paragraph_format.space_after = Pt(2)
    p = para(L(doc['sous'], lang), couleur=RGBColor(0x5B, 0x56, 0x4B))
    bord(p, 'bottom', COULEUR[doc['cat']][1:], 18)
    for b in doc['blocs']:
        k = b[0]
        if k == 'h':
            p = para(L(b[1], lang), gras=True, taille=13, couleur=acc)
            p.paragraph_format.space_before = Pt(12)
            p.paragraph_format.keep_with_next = True
        elif k == 'p':
            para(L(b[1], lang))
        elif k == 'note':
            for x in L(b[1], lang).split('\n'):
                p = runs(sens(d.add_paragraph()), x, taille=9.5)
                bord(p, 'right' if rtl else 'left', COULEUR[doc['cat']][1:], 24)
        elif k in ('ul', 'check'):
            for x in b[1]:
                runs(sens(d.add_paragraph()), ('☐  ' if k == 'check' else '•  ') + L(x, lang)).paragraph_format.space_after = Pt(3)
        elif k == 'champs':
            for t, n in b[1]:
                runs(sens(d.add_paragraph()), L(t, lang), gras=True).paragraph_format.space_after = Pt(1)
                for _ in range(n):
                    p = sens(d.add_paragraph(' '))
                    bord(p, 'bottom', 'C9C2B0', 6)
        elif k == 'table':
            ent = b[1]
            nb = len(ent or b[2][0])
            tb = d.add_table(rows=0, cols=nb)
            tb.style = 'Table Grid'
            tb.alignment = WD_TABLE_ALIGNMENT.CENTER
            if rtl:
                tb._tbl.tblPr.append(OxmlElement('w:bidiVisual'))
            lar = b[3] if len(b) > 3 else [100 / nb] * nb
            tb.autofit = False
            for g, w in zip(tb._tbl.tblGrid.findall(qn('w:gridCol')), lar):
                g.set(qn('w:w'), str(int(174 * w / 100 * 56.7)))
            traits = OxmlElement('w:tblBorders')
            for c in ('top', 'left', 'bottom', 'right', 'insideH', 'insideV'):
                e = OxmlElement(f'w:{c}')
                for a, v in (('val', 'single'), ('sz', '4'), ('space', '0'), ('color', 'CFC7B4')):
                    e.set(qn(f'w:{a}'), v)
                traits.append(e)
            tb._tbl.tblPr.append(traits)
            for i, r in enumerate(([ent] if ent else []) + b[2]):
                rangee = tb.add_row()
                rangee.height = Mm(7.5)
                cs = rangee.cells
                for j, c in enumerate(r):
                    cs[j].width = Mm(174 * lar[j] / 100)
                    p = sens(cs[j].paragraphs[0])
                    p.paragraph_format.space_before = p.paragraph_format.space_after = Pt(2)
                    tete = bool(ent) and i == 0
                    for m, x in enumerate(L(c, lang).split('\n')):
                        if m:
                            p = sens(cs[j].add_paragraph())
                            p.paragraph_format.space_after = Pt(2)
                        runs(p, x, gras=tete, taille=9.5, couleur=RGBColor(255, 255, 255) if tete else None)
                    if tete:
                        sh = OxmlElement('w:shd')
                        for a, v in (('val', 'clear'), ('color', 'auto'), ('fill', '17140C')):
                            sh.set(qn(f'w:{a}'), v)
                        cs[j]._tc.get_or_add_tcPr().append(sh)
            p = d.add_paragraph()
            p.paragraph_format.space_after = Pt(0)
            p.paragraph_format.line_spacing = Pt(6)
        elif k == 'msg':
            for t, x in b[1]:
                runs(sens(d.add_paragraph()), L(t, lang), gras=True, couleur=acc).paragraph_format.keep_with_next = True
                para(L(x, lang))
        elif k == 'saut':
            d.add_page_break()
    d.core_properties.author = 'Hooked Academy'
    d.core_properties.title = L(doc['titre'], lang)
    d.save(chemin)


# ---------------------------------------------------------------- Excel
class Classeur:
    """Petit habillage d'openpyxl : en-tête à la marque, entêtes noires, cases à remplir en crème, calculs en gris."""

    def __init__(self, doc, lang):
        from openpyxl import Workbook

        self.doc, self.lang, self.rtl = doc, lang, lang == 'ar'
        self.sens = 2 if self.rtl else 0
        self.wb = Workbook()
        self.wb.remove(self.wb.active)
        self.acc = COULEUR[doc['cat']][1:].upper()

    def feuille(self, nom, largeurs, titre=None, aide=None):
        from openpyxl.styles import Alignment, Font

        ws = self.wb.create_sheet(L(nom, self.lang)[:31])
        ws.sheet_view.rightToLeft = self.rtl
        ws.sheet_view.showGridLines = False
        for i, w in enumerate(largeurs):
            ws.column_dimensions[chr(65 + i) if i < 26 else 'A' + chr(39 + i)].width = w
        ws['A1'] = L(titre or self.doc['titre'], self.lang)
        ws['A1'].font = Font(name='Arial', size=16, bold=True)
        ws['A2'] = L(aide or self.doc['sous'], self.lang)
        ws['A2'].font = Font(name='Arial', size=10, color='6B6558')
        ws['A2'].alignment = Alignment(wrap_text=False, vertical='center', readingOrder=self.sens)
        ws.row_dimensions[1].height = 26
        ws.row_dimensions[2].height = 18
        ws.page_setup.orientation = 'landscape'
        ws.page_setup.fitToWidth = 1
        ws.page_setup.fitToHeight = 0
        ws.sheet_properties.pageSetUpPr.fitToPage = True
        return ws

    def bord(self):
        from openpyxl.styles import Border, Side

        c = Side(style='thin', color='DDD6C5')
        return Border(left=c, right=c, top=c, bottom=c)

    def entete(self, ws, ligne, textes, col=1):
        from openpyxl.styles import Alignment, Font, PatternFill

        for i, x in enumerate(textes):
            c = ws.cell(ligne, col + i, L(x, self.lang))
            c.font = Font(name='Arial', size=10, bold=True, color='FFFFFF')
            c.fill = PatternFill('solid', fgColor='17140C')
            c.alignment = Alignment(wrap_text=True, vertical='center', horizontal='center', readingOrder=self.sens)
            c.border = self.bord()
        ws.row_dimensions[ligne].height = 42 if len(textes) > 6 else 30

    def case(self, ws, ref, v=None, calcul=False, fmt=None, gras=False, centre=False):
        """Case à remplir (crème) ou calculée (gris clair)."""
        from openpyxl.styles import Alignment, Font, PatternFill

        c = ws[ref] if isinstance(ref, str) else ws.cell(*ref)
        if v is not None:
            c.value = L(v, self.lang)
        c.fill = PatternFill('solid', fgColor='EFEDE8' if calcul else 'FFFBEF')
        c.font = Font(name='Arial', size=10, bold=gras or calcul)
        c.border = self.bord()
        c.alignment = Alignment(wrap_text=True, vertical='center', horizontal='center' if centre or calcul else None, readingOrder=self.sens)
        if fmt:
            c.number_format = fmt
        return c

    def texte(self, ws, ref, v, gras=False, couleur=None, taille=10):
        from openpyxl.styles import Alignment, Font

        c = ws[ref] if isinstance(ref, str) else ws.cell(*ref)
        c.value = L(v, self.lang)
        c.font = Font(name='Arial', size=taille, bold=gras, color=couleur)
        c.alignment = Alignment(wrap_text=True, vertical='center', readingOrder=self.sens)
        return c

    def choix(self, ws, plage, options):
        from openpyxl.worksheet.datavalidation import DataValidation

        dv = DataValidation(type='list', formula1='"' + ','.join(L(o, self.lang) for o in options) + '"', allow_blank=True)
        ws.add_data_validation(dv)
        dv.add(plage)


def valeurs(fichiers, tmp):
    """Calcule les formules avec LibreOffice et range le résultat dans le fichier : l'aperçu d'un téléphone les montre aussi."""
    import subprocess
    import zipfile

    from openpyxl import load_workbook

    a, z = tmp / 'av', tmp / 'ap'
    a.mkdir(), z.mkdir()
    for i, f in enumerate(fichiers):
        (a / f'{i}.xlsx').write_bytes(f.read_bytes())
    subprocess.run(['soffice', '--headless', '--convert-to', 'xlsx', '--outdir', str(z), *(str(a / f'{i}.xlsx') for i in range(len(fichiers)))], check=True, capture_output=True)
    for i, f in enumerate(fichiers):
        vals = load_workbook(z / f'{i}.xlsx', data_only=True)
        src = zipfile.ZipFile(a / f'{i}.xlsx')
        with zipfile.ZipFile(f, 'w', zipfile.ZIP_DEFLATED) as out:
            for n in src.namelist():
                b = src.read(n)
                m = re.fullmatch(r'xl/worksheets/sheet(\d+)\.xml', n)
                if m:
                    ws = vals.worksheets[int(m[1]) - 1]

                    def rem(k):
                        v = ws[k[1]].value
                        attrs = re.sub(r' t="[^"]*"', '', k[2])
                        if isinstance(v, (int, float)):
                            return f'<c r="{k[1]}"{attrs}>{k[3]}<v>{v}</v></c>'
                        if v is not None and not isinstance(v, str):
                            return k[0]
                        return f'<c r="{k[1]}"{attrs} t="str">{k[3]}<v>{H.escape(v or "", quote=False)}</v></c>'

                    b = re.sub(r'<c r="([A-Z]+\d+)"([^>]*)>(<f>.*?</f>)<v\s*/?>(?:</v>)?</c>', rem, b.decode('utf8')).encode('utf8')
                out.writestr(n, b)

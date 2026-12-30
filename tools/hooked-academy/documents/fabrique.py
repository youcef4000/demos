#!/usr/bin/env python3
"""Fabrique les documents de la page Ressources : PDF, Word, Excel, ZIP, vignettes et index `data/documents.js`.

  python3 tools/hooked-academy/documents/fabrique.py                 tout
  python3 tools/hooked-academy/documents/fabrique.py brief-pub …     quelques documents (l'index est toujours réécrit)

Les PDF passent par Chromium (pdf.mjs), les vignettes par pdftoppm et Pillow. Les anciens documents déjà rangés
dans ressources/<leçon>/ sont repris dans l'index (liste REPRIS), sans copie.
"""
import json
import pathlib
import subprocess
import sys
import tempfile
import unicodedata
import re

ICI = pathlib.Path(__file__).resolve().parent
sys.path.insert(0, str(ICI))
import moteur as M  # noqa: E402
from contenu_cats import CATS  # noqa: E402
import contenu_clients, contenu_ecrire, contenu_ia, contenu_mesurer, contenu_sites, contenu_tourner  # noqa: E401,E402

SITE = ICI.parents[2] / 'sites/hooked-academy'
SORTIE = SITE / 'ressources/documents'
DOCS = [d for m in (contenu_ecrire, contenu_tourner, contenu_ia, contenu_mesurer, contenu_clients, contenu_sites) for d in m.DOCS]

# Vrais documents déjà publiés avec une leçon : (id, rubrique, formation, leçons, dossier, préfixe des fichiers, titre, sous-titre)
REPRIS = [
    dict(id='techniques-de-prompt', cat='ia', t='ia', les=['ia1-l6'], dossier='ia1-l6', titre=('Le prompt avancé : les techniques des pros', 'Advanced prompting: the pros’ techniques', 'البرومبت المتقدم: تقنيات المحترفين'), sous=('Pour aller plus loin, avec des exemples à recopier.', 'To go further, with examples to copy.', 'للتعمّق مع أمثلة للنسخ.')),
    dict(id='marque-en-7-jours', cat='clients', t='creative', les=['m6-l1'], dossier='m6-l1', titre=('Ta marque en 7 jours', 'Your brand in 7 days', 'علامتك في 7 أيام'), sous=('Un petit pas par jour pour poser ta marque.', 'One small step a day to set up your brand.', 'خطوة صغيرة كل يوم لبناء علامتك.')),
    dict(id='prompts-marque-personnelle', cat='clients', t='ia', les=['ia8-l2'], dossier='ia8-l2', motif='23', titre=('23 prompts pour ta marque personnelle', '23 prompts for your personal brand', '23 برومبت لبناء علامتك الشخصية'), sous=('Profil, publications, présentation : à coller dans Claude ou ChatGPT.', 'Profile, posts, pitch: paste into Claude or ChatGPT.', 'الملف الشخصي، المنشورات، التقديم: ألصقها في Claude أو ChatGPT.')),
    dict(id='checklist-marque-personnelle', cat='clients', t='ia', les=['ia8-l2'], dossier='ia8-l2', motif='02-', titre=('Check-list ta marque personnelle', 'Your personal brand checklist', 'قائمة التحقق: علامتك الشخصية'), sous=('Tout ce qui doit être prêt avant de chercher des clients.', 'Everything to have ready before looking for clients.', 'كل ما يجب تجهيزه قبل البحث عن الزبائن.')),
    dict(id='exemple-site-salon', cat='sites', t='dev', les=['dv4-l6'], dossier='dv4-l6', titre=('Exemple complet : site d’un salon de coiffure', 'Full example: hair salon website', 'مثال كامل: موقع صالون حلاقة'), sous=('Le code d’un petit site inventé, à ouvrir et à modifier.', 'The code of a small made-up site, to open and edit.', 'كود موقع صغير مخترع للفتح والتعديل.')),
    dict(id='exemple-api-node', cat='sites', t='dev', les=['dv6-l4'], dossier='dv6-l4', titre=('Exemple : petit serveur Node', 'Example: small Node server', 'مثال: خادم Node صغير'), sous=('À mettre en ligne sur Railway pendant la leçon.', 'To put online on Railway during the lesson.', 'للنشر على Railway أثناء الدرس.')),
    dict(id='exemple-tests', cat='sites', t='dev', les=['dv10-l2'], dossier='dv10-l2', titre=('Exemple : des tests automatiques', 'Example: automated tests', 'مثال: اختبارات تلقائية'), sous=('Un calcul de prix et ses tests, prêts à lancer.', 'A price calculation and its tests, ready to run.', 'حساب سعر مع اختباراته جاهز للتشغيل.')),
    dict(id='skill-nouvelle-demo', cat='sites', t='dev', les=['dv12-l2'], dossier='dv12-l2', titre=('Exemple : un skill pour créer une démo', 'Example: a skill that builds a demo', 'مثال: skill لإنشاء نموذج'), sous=('À installer dans Claude Code pour comprendre comment ça marche.', 'Install it in Claude Code to see how it works.', 'ثبّته في Claude Code لتفهم كيف يعمل.')),
]


def slug(t):
    t = unicodedata.normalize('NFKD', t.replace('’', '-').replace("'", '-')).encode('ascii', 'ignore').decode()
    return re.sub(r'-+', '-', re.sub(r'[^A-Za-z0-9]+', '-', t)).strip('-').lower()


def vignette(pdf, out):
    from PIL import Image, ImageChops, ImageStat

    with tempfile.TemporaryDirectory() as tmp:
        subprocess.run(['pdftoppm', '-r', '110', '-f', '1', '-l', '1', '-png', str(pdf), tmp + '/p'], check=True)
        im = Image.open(next(pathlib.Path(tmp).glob('*.png'))).convert('RGB')
        if ImageStat.Stat(im.convert('L')).mean[0] < 60:  # couverture sombre : le titre est en bas
            im = im.crop((0, im.height - im.width, im.width, im.height))
        elif im.width > im.height:  # tableau : sans la marge blanche de la page
            x, y, X, Y = ImageChops.invert(im.convert('L')).point(lambda v: 255 if v > 12 else 0).getbbox() or (0, 0, *im.size)
            im = im.crop((max(0, x - 14), max(0, y - 14), min(im.width, X + 14), min(im.height, Y + 14)))
        im.thumbnail((420, 420))
        im.save(out, 'WEBP', quality=80, method=6)


def pages(pdf):
    t = subprocess.run(['pdfinfo', str(pdf)], capture_output=True, text=True, check=True).stdout
    return int(re.search(r'Pages:\s+(\d+)', t)[1])


def main():
    voulus = set(sys.argv[1:])
    inconnus = voulus - {d['id'] for d in DOCS}
    if inconnus:
        sys.exit(f'Document inconnu : {", ".join(inconnus)}')
    travail, bureau = [], []
    tmp = pathlib.Path(tempfile.mkdtemp())
    for d in DOCS:
        d['fichiers'] = {}
        dos = SORTIE / d['t'] / d['id']
        dos.mkdir(parents=True, exist_ok=True)
        faire = not voulus or d['id'] in voulus
        for lang in d.get('langues', M.LANGS):
            nom = slug(M.L(d['titre'], lang)) if lang != 'ar' else slug(M.L(d['titre'], 'fr'))
            f = {}
            for fmt in d['formats']:
                if fmt == 'zip':
                    ch = dos / (('zones-sures-calques' if d['id'] == 'formats-zones-sures' else d['id']) + '.zip')
                    if faire and lang == 'fr':
                        d['fichier_zip'](ch)
                else:
                    ch = dos / f'{nom}.{lang}.{fmt}'
                    if faire and fmt == 'pdf':
                        h = tmp / f'{d["id"]}.{lang}.html'
                        h.write_text(M.page_html(d, lang), 'utf8')
                        travail.append([str(h), str(ch), lang, M.L(d['titre'], lang), bool(d.get('paysage')), d.get('pages', 1)])
                    elif faire and fmt == 'docx':
                        M.docx(d, lang, ch)
                    elif faire and fmt == 'xlsx':
                        c = M.Classeur(d, lang)
                        d['excel'](c)
                        c.wb.properties.creator = 'Hooked Academy'
                        c.wb.properties.title = M.L(d['titre'], lang)
                        c.wb.save(ch)
                    if faire and fmt in ('docx', 'xlsx') and 'pdf' not in d['formats']:
                        bureau.append((ch, dos / f'apercu.{lang}.webp'))
                f[fmt] = ch
            d['fichiers'][lang] = f
    tab = [ch for ch, _ in bureau if ch.suffix == '.xlsx']
    if tab:
        M.valeurs(tab, tmp)
    if travail:
        liste = tmp / 'liste.json'
        liste.write_text(json.dumps(travail), 'utf8')
        subprocess.run(['node', str(ICI / 'pdf.mjs'), str(liste)], check=True)
        for _, pdf, lang, *_ in travail:
            vignette(pdf, pathlib.Path(pdf).parent / f'apercu.{lang}.webp')
    if bureau:  # Word et Excel sans PDF : LibreOffice sert seulement à dessiner la vignette
        conv = tmp / 'conv'
        conv.mkdir()
        par_nom = {}
        for i, (ch, out) in enumerate(bureau):
            cp = conv / f'd{i}{ch.suffix}'
            cp.write_bytes(ch.read_bytes())
            par_nom[f'd{i}'] = out
        subprocess.run(['soffice', '--headless', '--convert-to', 'pdf', '--outdir', str(conv), *map(str, sorted(conv.glob('d*.*')))], check=True, capture_output=True)
        for k, out in par_nom.items():
            vignette(conv / f'{k}.pdf', out)

    index = []
    for d in DOCS:
        e = dict(id=d['id'], cat=d['cat'], t=d['t'], les=d['les'], n={}, d={}, f={}, v={})
        dos = SORTIE / d['t'] / d['id']
        for lang in M.LANGS:
            e['n'][lang], e['d'][lang] = M.L(d['titre'], lang), M.L(d['sous'], lang)
        for lang, fs in d['fichiers'].items():
            e['f'][lang] = [[fmt, ch.relative_to(SITE).as_posix(), ch.stat().st_size, pages(ch) if fmt == 'pdf' else 0] for fmt, ch in fs.items()]
            v = dos / f'apercu.{lang}.webp'
            if v.exists():
                e['v'][lang] = v.relative_to(SITE).as_posix()
        index.append(e)
    for r in REPRIS:
        e = dict(id=r['id'], cat=r['cat'], t=r['t'], les=r['les'], n=dict(zip(M.LANGS, r['titre'])), d=dict(zip(M.LANGS, r['sous'])), f={}, v={}, repris=1)
        dos = SORTIE / r['t'] / r['id']
        for ch in sorted((SITE / 'ressources' / r['dossier']).iterdir()):
            if ch.suffix not in ('.pdf', '.zip') or 'fiche-de-la-le' in unicodedata.normalize('NFC', ch.name) or 'lesson-sheet' in ch.name or 'ملخص-الدرس' in ch.name or (r.get('motif') and r['motif'] not in ch.name):
                continue
            lang = ch.stem.split('.')[-1] if ch.suffix == '.pdf' else 'fr'
            e['f'][lang] = [[ch.suffix[1:], ch.relative_to(SITE).as_posix(), ch.stat().st_size, pages(ch) if ch.suffix == '.pdf' else 0]]
            if ch.suffix == '.pdf':
                dos.mkdir(parents=True, exist_ok=True)
                v = dos / f'apercu.{lang}.webp'
                vignette(ch, v)
                e['v'][lang] = v.relative_to(SITE).as_posix()
        assert e['f'], r['id']
        index.append(e)
    ordre = list(CATS)
    index.sort(key=lambda e: ordre.index(e['cat']))
    js = ('// Documents de la page Ressources (réservé aux élèves). Fichier généré par tools/hooked-academy/documents/fabrique.py.\n'
          '// t : formation (« tous » = toutes) · les : leçons liées · f : { langue: [[format, chemin, octets, pages]] } · v : vignettes\n'
          'export const RUBRIQUES = ' + json.dumps({k: dict(zip(M.LANGS, v)) for k, v in CATS.items()}, ensure_ascii=False) + ';\n'
          'export const DOCUMENTS = [\n' + ''.join('  ' + json.dumps(e, ensure_ascii=False) + ',\n' for e in index) + '];\n')
    (SITE / 'data/documents.js').write_text(js, 'utf8')
    print(f'{len(index)} documents dans l’index, {len(travail)} PDF, {len(bureau)} fichiers Word/Excel/ZIP sans PDF.')


main()

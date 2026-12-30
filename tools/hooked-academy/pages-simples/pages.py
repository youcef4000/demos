# Génère les deux pages simplifiées de Hooked Academy (version Créative et version IA), même structure.
#   python3 tools/hooked-academy/pages-simples/pages.py sites/hooked-academy <mode>
#   mode « apercu » : sites/hooked-academy/apercu/index.html et apercu/ia/index.html (pas d'indexation)
#   mode « final »  : index.html et ia/index.html
import json, os, sys, html
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from textes import T

SITE, MODE = sys.argv[1], sys.argv[2]
# Carte du formateur (photo et prénom) dans la section confiance : éteinte ; « COACH=1 » pour la voir, True pour la publier
COACH = os.environ.get('COACH') == '1'
FAQ = {x['id']: x for x in json.load(open(f'{SITE}/data/faq.json', encoding='utf-8'))}
E = lambda s: html.escape(s, quote=True)
fr = lambda k: E(T[k][0])

def txt(tag, k, cls='', extra=''):
    c = f' class="{cls}"' if cls else ''
    return f'<{tag}{c} data-i18n="{k}"{extra}>{fr(k)}</{tag}>'

SPRITE = '''<svg width="0" height="0" style="position:absolute" aria-hidden="true">
  <defs><linearGradient id="g-or" gradientUnits="userSpaceOnUse" x1="0" y1="9" x2="0" y2="39"><stop offset="0" stop-color="#f2dfa0"/><stop offset="1" stop-color="#b08a24"/></linearGradient></defs>
  <symbol id="i-mark" viewBox="0 0 48 48"><g fill="url(#g-or)"><rect x="8.5" y="9" width="5.5" height="30" rx="2.75"/><rect x="34" y="9" width="5.5" height="30" rx="2.75"/></g><path d="M19.4 29.2 24 18.8 28.6 29.2" fill="none" stroke="url(#g-or)" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/></symbol>
  <symbol id="i-arrow" viewBox="0 0 24 24"><path d="M4.5 12h15M13.5 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></symbol>
  <symbol id="i-check" viewBox="0 0 24 24"><path d="m5 12.5 4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>
  <symbol id="i-play" viewBox="0 0 24 24"><path fill="currentColor" d="M8 5.2v13.6c0 .8.9 1.3 1.6.9l10.7-6.8c.6-.4.6-1.3 0-1.7L9.6 4.3C8.9 3.9 8 4.4 8 5.2Z"/></symbol>
  <symbol id="i-shield" viewBox="0 0 24 24"><path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6L12 3Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="m8.8 12 2.2 2.2 4.3-4.4" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></symbol>
  <symbol id="i-wa" viewBox="0 0 24 24"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></symbol>
</svg>'''

def page(v):
    ia = v == 'ia'
    p = 'fn.i' if ia else 'fn.c'
    # chemin vers la racine du site
    root = {('apercu', False): '../', ('apercu', True): '../../', ('final', False): '', ('final', True): '../'}[(MODE, ia)]
    R = lambda path: root + path
    url = 'https://hooked-academy.tech/' + ('ia/' if ia else '')
    other = (R('') if ia else R('ia/')) if MODE == 'final' else ('../' if ia else 'ia/')
    track = 'ia' if ia else 'creative'
    n_lessons = 62 if ia else 65
    price = '25&#8239;000&nbsp;DA' if ia else '20&#8239;000&nbsp;DA'
    title = T[f'{p}.meta.title'][0]
    desc = T[f'{p}.meta.desc'][0]
    robots = '<meta name="robots" content="noindex, nofollow">\n<!-- Aperçu : pas encore en ligne à cette adresse -->' if MODE == 'apercu' else ('<meta name="robots" content="noindex, follow">' if ia else '')
    early = f'<script src="{R("ia/early.js")}"></script>' if ia else f'<script src="{R("assets/js/funnel-early.js")}"></script>'
    ic = lambda name, cls='ic': f'<svg class="{cls}" aria-hidden="true"><use href="#i-{name}"/></svg>'
    arrow = ic('arrow', 'ic ic--dir')

    if ia:
        # repères par-dessus l'image (textes traduits, rien n'est écrit dans l'image)
        o1 = f'<span class="cv cv--split" aria-hidden="true"><b data-i18n="fn.i.o1a">{fr("fn.i.o1a")}</b><b data-i18n="fn.i.o1b">{fr("fn.i.o1b")}</b></span>'
        o2 = f'<span class="cv cv--play" aria-hidden="true"><i></i></span><span class="cv cv--tag" aria-hidden="true"><b data-i18n="fn.i.o2">{fr("fn.i.o2")}</b></span>'
        o3 = f'<span class="cv cv--tag cv--voice" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i><b data-i18n="fn.i.o3">{fr("fn.i.o3")}</b></span>'
        cards = [('avant-apres', R('assets/img/cartes/ia-avant-apres.webp'), 880, 1100, 'l1', o1), ('video', R('assets/img/cartes/ia-video.webp'), 880, 1100, 'l2', o2), ('ugc', R('assets/img/cartes/ia-ugc.webp'), 880, 1100, 'l3', o3)]
    else:
        cards = [('createur', R('assets/img/cartes/createur-ugc.webp?v=2'), 880, 1100, 'l1', ''), ('l5-packshot', R('assets/img/exemples/l5-packshot.webp'), 1100, 828, 'l2', ''), ('couv-creative', R('assets/img/couv-creative-960.webp'), 960, 540, 'l3', '')]
    cards_html = '\n'.join(
        f'''        <li class="card" data-r><img src="{src}" alt="" width="{w}" height="{h}" loading="lazy" decoding="async">{ov}<div class="card-t">{txt('h3', f'{p}.{k}t')}{txt('p', f'{p}.{k}x')}</div></li>'''
        for (_, src, w, h, k, ov) in cards)

    bullets = '\n'.join(f'          <li data-r>{ic("check")}{txt("span", k)}</li>' for k in ['fn.b1', 'fn.b2', 'fn.b3', 'fn.b4'])
    if ia:
        # deux fenêtres d'ordinateur : une leçon, puis le Studio de prompts (captures réelles, compte de démonstration)
        bar = '<span class="win-bar" aria-hidden="true"><i></i><i></i><i></i></span>'
        media = f'''      <div class="wins" data-r>
        <figure class="win win--a">{bar}<img src="{R('assets/img/espace/ordi-lecon.webp')}" srcset="{R('assets/img/espace/ordi-lecon-600.webp')} 600w, {R('assets/img/espace/ordi-lecon.webp')} 1200w" sizes="(min-width: 900px) 420px, 70vw" alt="{fr('fn.i.app1')}" data-i18n-attr="alt:fn.i.app1" width="1200" height="1062" loading="lazy" decoding="async"></figure>
        <figure class="win win--b">{bar}<img src="{R('assets/img/espace/ordi-prompts.webp')}" srcset="{R('assets/img/espace/ordi-prompts-800.webp')} 800w, {R('assets/img/espace/ordi-prompts.webp')} 1600w" sizes="(min-width: 900px) 600px, 88vw" alt="{fr('fn.i.app2')}" data-i18n-attr="alt:fn.i.app2" width="1600" height="900" loading="lazy" decoding="async"></figure>
      </div>'''
    else:
        media = f'''      <figure class="lv" data-r>
        <div class="lv-box" id="lv-box">
          <video id="lv" muted loop playsinline preload="none" poster="{R('video/m1-l1-960.webp')}" aria-label="{fr('fn.les.label')}" data-i18n-attr="aria-label:fn.les.label">
            <source src="{R('video/m1-l1.mp4')}" type="video/mp4">
          </video>
          <button class="lv-play" id="lv-play" type="button"><span>{ic('play', '')}</span><b data-i18n="fn.les.play">{fr('fn.les.play')}</b></button>
        </div>
        {txt('figcaption', 'fn.les.cap')}
      </figure>'''

    # confiance : quatre engagements (textes de data/faq.json), chacun avec son dessin
    dr = {
        'eye': '<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z"/><circle cx="12" cy="12" r="3"/>',
        'talk': '<path d="M20.5 12a8 8 0 0 1-11.7 7.1L3.5 20.5l1.4-5.3A8 8 0 1 1 20.5 12Z"/><path d="M8.7 12h.01M12.3 12h.01M15.9 12h.01"/>',
        'help': '<rect x="3" y="4" width="18" height="12.5" rx="2"/><path d="M8.5 20.5h7M9 10.2l2.2 2.2 4-4.2"/>',
        'seal': '<circle cx="12" cy="9" r="5.8"/><path d="m8.6 14-1.4 7 4.8-2.6 4.8 2.6-1.4-7M9.8 9.1l1.6 1.6 2.9-3"/>',
    }
    proofs = '\n'.join(f'''        <li data-r><svg class="tr-ic" viewBox="0 0 24 24" aria-hidden="true">{dr[d]}</svg><div>{txt('h3', k)}{txt('p', x)}</div></li>'''
        for d, k, x in [('eye', 'fn.tr.p1', f'{p}.tr1'), ('talk', 'fn.tr.p2', 'fn.tr.p2x'), ('help', 'fn.tr.p3', 'fn.tr.p3x'), ('seal', 'fn.tr.p4', 'fn.tr.p4x')])
    coach = f'''
      <figure class="tr-co" data-r><img src="{R('assets/img/formateur.webp')}" alt="" width="480" height="480" loading="lazy" decoding="async"><figcaption><small data-i18n="fn.co.k">{fr('fn.co.k')}</small><b data-i18n="fn.co.n">{fr('fn.co.n')}</b><span data-i18n="fn.co.x">{fr('fn.co.x')}</span></figcaption></figure>''' if COACH else ''

    # formules du formulaire : la formation de la page d'abord
    radios = {
        'ia': f'<label><input type="radio" name="formation" value="ia"{{req}}><span><b data-i18n="fn.f.ia">Formation IA</b><small data-price-s="ia"></small></span></label>',
        'creative': f'<label><input type="radio" name="formation" value="creative"{{req}}><span><b data-i18n="fn.f.crea">Formation Créative</b><small data-price-s="creative"></small></span></label>',
    }
    order = ['ia', 'creative'] if ia else ['creative', 'ia']
    radios_html = '\n'.join('              ' + radios[k].replace('{req}', ' required' if i == 0 else '') for i, k in enumerate(order))

    faq_ids = ['debutant', 'outils', 'paiement', 'acces'] if ia else ['debutant', 'paiement', 'acces', 'certificat']
    faq_html = '\n'.join(f'''        <details><summary><span>{E(FAQ[i]['q']['fr'])}</span><i aria-hidden="true"></i></summary><p>{E(FAQ[i]['a']['fr'])}</p></details>''' for i in faq_ids)
    singles = [('ia', 'Formation IA', '25&#8239;000&nbsp;DA'), ('creative', 'Formation Créative', '20&#8239;000&nbsp;DA')]
    if not ia: singles.reverse()
    static_prices = '\n'.join(f'        <li>{n} : {pr}</li>' for (_, n, pr) in singles)

    return f'''<!doctype html>
<html lang="fr" dir="ltr" data-v="{v}" data-meta="{p}" data-root="{root}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{E(title)}</title>
<meta name="description" content="{E(desc)}">
{robots}
<meta name="theme-color" content="{'#0a090e' if ia else '#0c0a08'}">
<link rel="canonical" href="{url}">
<link rel="alternate" hreflang="fr" href="{url}?lang=fr">
<link rel="alternate" hreflang="en" href="{url}?lang=en">
<link rel="alternate" hreflang="ar" href="{url}?lang=ar">
<meta property="og:type" content="website">
<meta property="og:locale" content="fr_FR">
<meta property="og:site_name" content="Hooked Academy">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{E(title.split(' — ')[0] + ' — ' + T[p + '.h1a'][0].rstrip(',') + ' ' + T[p + '.h1b'][0])}">
<meta property="og:description" content="{E(T[p + '.sub'][0])}">
<meta property="og:image" content="https://hooked-academy.tech/assets/img/og.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{R('assets/img/favicon.svg')}" type="image/svg+xml">
<link rel="apple-touch-icon" href="{R('assets/img/apple-touch-icon.png')}">
<link rel="manifest" href="{R('manifest.webmanifest')}">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Hooked Academy">
<link rel="preload" href="{R('assets/fonts/archivo-latin.woff2?v=1')}" as="font" type="font/woff2" crossorigin>
{early}
<link rel="stylesheet" href="{R('assets/css/funnel.css')}">
<link rel="stylesheet" href="{R('assets/css/presentation.css')}">
<link rel="stylesheet" href="{R('assets/css/tarifs.css')}">
<link rel="stylesheet" href="{R('assets/css/quiz.css')}">
<!-- Pixel Meta : servi par le serveur à partir de META_PIXEL_ID (vide sans ID) ; PageView à chaque page -->
<script src="{R('meta-pixel.js')}"></script>
<!-- Écran vidéo d’arrivée (première visite, ?gate=0 pour le couper) : son style ici, son script au début du body -->
<link rel="stylesheet" href="{R('assets/css/gate.css')}">
<script type="module" src="{R('assets/js/funnel.js')}"></script>
</head>
<body>
<script src="{R('assets/js/gate.js')}"></script>
{SPRITE}
<a class="skip" href="#inscription" data-i18n="fn.skip">{fr('fn.skip')}</a>

<header class="nav" id="nav">
  <a class="logo" href="#top" aria-label="{fr('fn.top')}" data-i18n-attr="aria-label:fn.top">
    <span class="logo-p"><svg viewBox="0 0 48 48" aria-hidden="true"><use href="#i-mark"/></svg></span>
    <span class="logo-n"><b>HOOKED</b><span>ACADEMY</span></span>
  </a>
  <div class="lsw" id="lsw" role="group" aria-label="{fr('fn.lang')}" data-i18n-attr="aria-label:fn.lang">
    <button type="button" data-lang="fr" lang="fr" title="Français" aria-pressed="true">FR</button>
    <button type="button" data-lang="en" lang="en" title="English" aria-pressed="false">EN</button>
    <button type="button" data-lang="ar" lang="ar" title="العربية" aria-pressed="false">ع</button>
  </div>
  <a class="nav-space" href="{R('app/')}" data-i18n="fn.nav.space">{fr('fn.nav.space')}</a>
  <a class="bt nav-go" href="#inscription" data-i18n="fn.nav.join">{fr('fn.nav.join')}</a>
</header>

<main id="top">

  <!-- 1 · La vidéo d'abord (presentation.js) ============================================================ -->
  <section class="hero wrap" aria-labelledby="h1">
    <p class="chip" data-h style="--i:0"><i aria-hidden="true"></i><span data-i18n="{p}.chip">{fr(p + '.chip')}</span></p>
    <h1 class="h1" id="h1"><span class="l" style="--i:1" data-i18n="{p}.h1a">{fr(p + '.h1a')}</span> <span class="l g" style="--i:2" data-i18n="{p}.h1b">{fr(p + '.h1b')}</span></h1>
    <p class="sub" data-h style="--i:3" data-i18n="{p}.sub">{fr(p + '.sub')}</p>
    <div class="vsl" data-h style="--i:4">
      <figure class="pres" id="pres" data-pres data-dur="2:44">
        <div class="pres-box">
          <video class="pres-v" playsinline preload="none" poster="{R('assets/img/presentation-960.webp')}" aria-label="Vidéo de présentation de Hooked Academy">
            <source src="{R('video/presentation-960.mp4')}" type="video/mp4" media="(max-width: 899px)">
            <source src="{R('video/presentation.mp4')}" type="video/mp4">
          </video>
          <button class="pres-play" type="button" aria-label="Regarde la présentation">
            <span class="pres-pill"><span class="pres-ic" aria-hidden="true"><svg viewBox="0 0 24 24"><path fill="currentColor" d="M7 4.5v15a1 1 0 0 0 1.5.86l12.4-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg></span><span class="pres-txt"><b class="pres-t">Regarde la présentation</b><small class="pres-s">2:44 · avec le son</small></span></span>
          </button>
        </div>
      </figure>
    </div>
    <div class="cta-zone" data-h style="--i:5">
      <div class="cta-row">
        <a class="bt bt--l" href="#inscription"><span data-i18n="fn.cta">{fr('fn.cta')}</span>{arrow}</a>
        <a class="bt bt--g" href="#tarifs" data-i18n="fn.see">{fr('fn.see')}</a>
      </div>
      <p class="cta-sub">{ic('shield')}<span data-i18n="fn.cta.sub">{fr('fn.cta.sub')}</span></p>
    </div>
    <ul class="facts" data-h style="--i:6">
      <li>{ic('check')}<span class="js-lessons" data-track="{track}" data-lessons="{n_lessons}">{n_lessons} leçons</span></li>
      <li>{ic('check')}<span data-i18n="fn.fact.darija">{fr('fn.fact.darija')}</span></li>
      <li>{ic('check')}<span data-i18n="fn.fact.pc">{fr('fn.fact.pc')}</span></li>
      <li>{ic('check')}<span data-i18n="fn.fact.year">{fr('fn.fact.year')}</span></li>
    </ul>
  </section>

  <!-- 2 · Trois gestes =================================================================================== -->
  <section class="learn wrap" id="formation" aria-labelledby="learn-t">
    <div class="learn-head" data-r>
      {txt('p', 'fn.learn.k', 'k')}
      {txt('h2', p + '.learn.t', 'h2', ' id="learn-t"')}
    </div>
    <ul class="cards" id="cards">
{cards_html}
    </ul>
    <div class="dots" id="dots"></div>
    <!-- Barre de commande : la formation, son prix, et le bouton qui la choisit dans le formulaire (data-pick) -->
    <div class="buy" data-r>
      <div class="buy-t"><b data-i18n="{p}.bar">{fr(p + '.bar')}</b><span><span class="js-lessons" data-track="{track}" data-lessons="{n_lessons}">{n_lessons} leçons</span> · <span data-i18n="fn.fact.darija">{fr('fn.fact.darija')}</span> · <span data-i18n="fn.fact.year">{fr('fn.fact.year')}</span></span></div>
      <p class="buy-p"><b data-price-s="{track}">{price}</b><small data-i18n="fn.bar.pay">{fr('fn.bar.pay')}</small></p>
      <div class="buy-a">
        <a class="bt" href="#inscription" data-pick="{track}"><span data-i18n="fn.bar.go">{fr('fn.bar.go')}</span>{arrow}</a>
        <a class="bt bt--g" href="#tarifs" data-i18n="fn.see">{fr('fn.see')}</a>
      </div>
    </div>
  </section>

  <!-- 3 · {'La plateforme' if ia else 'La leçon'} ======================================================================================== -->
  <section class="les wrap" id="lecon" aria-labelledby="les-t">
    <div class="les-copy">
      <div data-r>
        {txt('p', p + '.les.k', 'k')}
        {txt('h2', p + '.les.t', 'h2', ' id="les-t"')}
        {txt('p', p + '.les.x', 'lead')}
      </div>
      <ul class="les-list">
{bullets}
      </ul>
      <div class="cta-in" data-r>
        <a class="bt bt--m" href="#inscription"><span data-i18n="fn.les.go">{fr('fn.les.go')}</span>{arrow}</a>
        <p class="cta-sub">{ic('shield')}<span data-i18n="fn.cta.sub">{fr('fn.cta.sub')}</span></p>
      </div>
    </div>
{media}
  </section>

  <!-- Avis des élèves (avis.js, data/avis.js) : la section s'affiche seulement s'il y a de vrais avis -->
  <section class="avis wrap" id="avis" aria-labelledby="av-t" hidden>
    <div class="price-head" data-r>
      {txt('p', 'fn.av.k', 'k')}
      {txt('h2', 'fn.av.t', 'h2', ' id="av-t"')}
      {txt('p', 'fn.av.x', 'lead')}
    </div>
    <div id="av-box"></div>
    <div class="cta-row" data-r><a class="bt bt--m" href="#inscription"><span data-i18n="fn.av.go">{fr('fn.av.go')}</span>{arrow}</a></div>
  </section>

  <!-- Confiance : ce que la personne paie et quand, puis ce que l'équipe fait pour elle =================== -->
  <section class="trust wrap" id="confiance" aria-labelledby="tr-t">
    <div class="tr-copy">
      <div data-r>
        {txt('p', 'fn.tr.k', 'k')}
        {txt('h2', 'fn.tr.t', 'h2', ' id="tr-t"')}
        {txt('p', 'fn.tr.x', 'lead')}
      </div>{coach}
      <ul class="tr-list">
{proofs}
      </ul>
    </div>
    <div class="tk" data-r>
      <p class="tk-h"><span data-i18n="fn.tk.t">{fr('fn.tk.t')}</span><b data-i18n="{p}.bar">{fr(p + '.bar')}</b></p>
      <dl class="tk-l">
        <div class="tk-now"><dt data-i18n="fn.tk.now">{fr('fn.tk.now')}</dt><dd data-i18n="fn.tk.zero">{fr('fn.tk.zero')}</dd></div>
        <div><dt data-i18n="fn.tk.del">{fr('fn.tk.del')}</dt><dd data-price-s="{track}">{price}</dd></div>
        <div><dt data-i18n="fn.tk.sub">{fr('fn.tk.sub')}</dt><dd data-i18n="fn.tk.subx">{fr('fn.tk.subx')}</dd></div>
        <div><dt data-i18n="fn.tk.acc">{fr('fn.tk.acc')}</dt><dd data-i18n="fn.tk.accx">{fr('fn.tk.accx')}</dd></div>
        <div><dt data-i18n="fn.tk.cer">{fr('fn.tk.cer')}</dt><dd data-i18n="fn.tk.cerx">{fr('fn.tk.cerx')}</dd></div>
      </dl>
      <a class="bt" href="#inscription" data-pick="{track}"><span data-i18n="fn.bar.go">{fr('fn.bar.go')}</span>{arrow}</a>
    </div>
  </section>

  <!-- 4 · Prix (tarifs.js, thème « glass ») ============================================================== -->
  <section class="price wrap" id="tarifs" aria-labelledby="price-t">
    <div class="price-head" data-r>
      {txt('p', 'fn.price.k', 'k')}
      {txt('h2', 'fn.price.t', 'h2', ' id="price-t"')}
      {txt('p', 'fn.price.x', 'lead')}
    </div>
    <div class="tf" id="offres" data-theme="glass">
      <ul class="tf-static">
        <li>Pack complet (Créative + IA) : 35&#8239;000&nbsp;DA</li>
{static_prices}
        <li>Formation Sites & Apps : bientôt disponible</li>
      </ul>
    </div>
    {txt('p', 'fn.price.note', 'price-note')}
  </section>

  <!-- 5 · Inscription (questionnaire de quiz.js, puis le formulaire ; même serveur, source « {'Landing IA' if ia else 'Landing'} ») ===== -->
  <section class="join wrap" id="inscription" aria-labelledby="join-t">
    <div class="join-in">
      <div class="join-copy" data-r>
        {txt('p', 'fn.join.k', 'k')}
        {txt('h2', 'fn.join.t', 'h2', ' id="join-t"')}
        {txt('p', 'fn.join.x', 'lead')}
        <ol class="steps">
          <li><b>1</b><div><strong data-i18n="fn.s1">{fr('fn.s1')}</strong><span data-i18n="fn.s1x">{fr('fn.s1x')}</span></div></li>
          <li><b>2</b><div><strong data-i18n="fn.s2">{fr('fn.s2')}</strong><span data-i18n="fn.s2x">{fr('fn.s2x')}</span></div></li>
          <li><b>3</b><div><strong data-i18n="fn.s3">{fr('fn.s3')}</strong><span data-i18n="fn.s3x">{fr('fn.s3x')}</span></div></li>
        </ol>
      </div>
      <form class="form" id="form" novalidate data-r>
        <fieldset class="form-in">
          <legend data-i18n="fn.f.legend">Réserve ta place en 30 secondes</legend>
          <div class="row2">
            <label class="fld"><span data-i18n="fn.f.name">Nom et prénom</span><input name="name" autocomplete="name" required minlength="2" placeholder="Ex. : Amina Benali" data-i18n-attr="placeholder:fn.f.name.ph"></label>
            <label class="fld"><span>WhatsApp</span><input name="phone" type="tel" inputmode="tel" autocomplete="tel" required placeholder="0X XX XX XX XX" dir="ltr" aria-describedby="ph-h"><small class="fld-h" id="ph-h" data-i18n="fn.f.phone.h">{fr('fn.f.phone.h')}</small></label>
          </div>
          <label class="fld"><span data-i18n="fn.f.wilaya">Wilaya</span><select name="wilaya" required autocomplete="address-level1"><option value="" disabled selected data-i18n="fn.f.wilaya.ph">Choisis ta wilaya</option></select></label>
          <div class="fld">
            <span id="f-pack" data-i18n="fn.f.pack">Choisis ta formule · accès 1 an</span>
            <!-- Formules (data/offres.js) ; Sites & Apps « bientôt » tant qu'elle n'est pas ouverte (data/sites-apps.js) -->
            <div class="seg" role="radiogroup" aria-labelledby="f-pack">
{radios_html}
              <label><input type="radio" name="formation" value="both"><span><b data-i18n="fn.f.full">Pack complet</b><small data-i18n="fn.f.full.x">Créative + IA</small><small data-price-s="both"></small></span></label>
              <label class="is-soon"><input type="radio" name="formation" value="dev" disabled><span><b data-i18n="fn.f.dev">Formation Sites & Apps</b><small data-i18n="fn.f.soon">Bientôt</small></span></label>
            </div>
          </div>
          <label class="fld"><span data-i18n-html="fn.f.email">E-mail <em>(facultatif)</em></span><input name="email" type="email" autocomplete="email" placeholder="toi@mail.com" dir="ltr" data-i18n-attr="placeholder:fn.f.email.ph"></label>
          <label class="hp" aria-hidden="true">Site web<input name="website" tabindex="-1" autocomplete="off"></label>
          <label class="check"><input type="checkbox" name="ok" required><span data-i18n="fn.f.ok">J’accepte d’être contacté·e par l’équipe Hooked Academy sur WhatsApp.</span></label>
          <button class="bt bt--l form-go" type="submit"><span data-i18n="fn.f.send">Envoyer ma demande</span>{arrow}</button>
          <p class="form-err" id="form-err" role="alert"></p>
        </fieldset>
        <div class="form-done" id="form-done" hidden tabindex="-1">
          <span class="fd-ic">{ic('check', '')}</span>
          <h3 id="done-t">🎉 Bravo, ton inscription est bien reçue !</h3>
          <ol class="fd-steps">
            <li class="is-ok" data-i18n="fn.f.ds1">✅ Inscription</li>
            <li class="is-now" aria-current="step" data-i18n="fn.f.ds2">② Confirmation sur WhatsApp (dernière étape)</li>
            <li data-i18n="fn.f.ds3">③ Un court appel, et tu commences</li>
          </ol>
          <p id="done-x">Pour réserver ta place, confirme ton inscription sur WhatsApp. Le message est déjà écrit : appuie simplement sur Envoyer. Les inscriptions confirmées sur WhatsApp sont traitées en premier.</p>
          <a class="fd-wa" id="done-wa" href="https://wa.me/213784301814" target="_blank" rel="noopener">{ic('wa', '')}<span data-i18n="fn.f.dwa">Confirmer sur WhatsApp</span></a>
          <p class="fd-cod" data-i18n="fn.f.dcod">📦 Paiement à la livraison — tu ne paies rien aujourd’hui</p>
        </div>
        <!-- Inscription non qualifiée (quiz.js) : merci, une leçon, WhatsApp -->
        <div class="form-done form-nq" id="form-nq" hidden tabindex="-1"></div>
      </form>
    </div>
  </section>

  <!-- 6 · Quatre questions (faq.js : celles de l'équipe ; ici, le texte de base) ============================== -->
  <section class="faq wrap" id="faq" aria-labelledby="faq-t">
    <div class="faq-in">
      <div class="faq-h" data-r>
        {txt('p', 'fn.faq.k', 'k')}
        {txt('h2', 'fn.faq.t', 'h2', ' id="faq-t"')}
      </div>
      <div class="qa" id="qa">
{faq_html}
      </div>
      <div class="faq-w" data-r>
        {txt('p', 'fn.faq.x', 'lead')}
        <a class="bt bt--wa" id="faq-wa" href="https://wa.me/213558678038" target="_blank" rel="noopener">{ic('wa')}<span data-i18n="fn.faq.more">{fr('fn.faq.more')}</span></a>
      </div>
    </div>
  </section>

  <!-- 7 · Dernier appel =================================================================================== -->
  <section class="end wrap" aria-labelledby="end-t">
    <div class="end-in" data-r>
      {txt('h2', 'fn.end.t', 'h2', ' id="end-t"')}
      {txt('p', 'fn.end.x', 'lead')}
      <div class="cta-row">
        <a class="bt bt--l" href="#inscription"><span data-i18n="fn.end.go">{fr('fn.end.go')}</span>{arrow}</a>
        <a class="bt bt--g" href="#tarifs" data-i18n="fn.see">{fr('fn.see')}</a>
      </div>
    </div>
  </section>
</main>

<footer class="foot">
  <div class="foot-in wrap">
    <a class="logo" href="#top" aria-label="{fr('fn.top')}" data-i18n-attr="aria-label:fn.top">
      <span class="logo-p"><svg viewBox="0 0 48 48" aria-hidden="true"><use href="#i-mark"/></svg></span>
      <span class="logo-n"><b>HOOKED</b><span>ACADEMY</span></span>
    </a>
    <nav class="foot-l" aria-label="Hooked Academy">
      <a href="{other}"><span data-i18n="{p}.other">{fr(p + '.other')}</span></a>
      <a href="{R('app/')}" data-i18n="fn.nav.space">{fr('fn.nav.space')}</a>
    </nav>
    {txt('p', 'fn.foot.note', 'foot-note')}
  </div>
</footer>

<a class="bt dock" id="dock" href="#inscription"><span data-i18n="fn.dock">{fr('fn.dock')}</span>{arrow}</a>
</body>
</html>
'''

out = {'apercu': [('apercu/index.html', 'creative'), ('apercu/ia/index.html', 'ia')], 'final': [('index.html', 'creative'), ('ia/index.html', 'ia')]}[MODE]
import os
for path, v in out:
    full = f'{SITE}/{path}'
    os.makedirs(os.path.dirname(full), exist_ok=True)
    open(full, 'w', encoding='utf-8').write(page(v))
    print('écrit', path)

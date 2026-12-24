#!/usr/bin/env python3
"""Écrit les pages d'accueil de « Cette nuit-là » (français et anglais) depuis un seul gabarit.
Usage : python3 projets/produits-digitaux/outils/cette-nuit-la/pages.py"""
import json, pathlib, re
SITE = pathlib.Path(__file__).resolve().parents[4] / 'sites' / 'cette-nuit-la'
URL = 'https://demos.bornzstudio.com/cette-nuit-la/'
CSP = "default-src 'self'; script-src 'self' https://connect.facebook.net; img-src 'self' data: blob: https://www.facebook.com; style-src 'self' 'unsafe-inline'; font-src 'self'; connect-src 'self' https://www.facebook.com https://connect.facebook.net; media-src 'self' blob:; frame-src 'self'; base-uri 'self'; form-action 'self' https://www.facebook.com"

FR = dict(
 lang='fr', racine='./', titre="Cette nuit-là : retrouvez le ciel d’une date qui compte", desc="Donnez une date et un lieu : on recalcule le vrai ciel de ce moment. Affiche à imprimer et cadeau animé, avec le son de votre choix : la mer, la pluie, un feu de bois… Prêts en 3 minutes. Dès 12,90 €.",
 saut='Aller au contenu', nav=[('#sons', 'Sons'), ('#offres', 'Prix'), ('#questions', 'Questions'), ('en/', 'English')],
 h1='Retrouvez le ciel de cette nuit-là.', sous="Votre rencontre, sa naissance, votre oui. On recalcule le vrai ciel de ce moment, et vous choisissez le son qui va avec : la mer, la pluie, un feu de bois… À imprimer, ou à envoyer tout de suite.",
 date='Quelle date ?', lieu='Où étiez-vous ?', lieuv='Paris', cta='Voir ce ciel', note='Aperçu gratuit, sans compte.',
 rh='Ce que la personne reçoit, sur son téléphone.',
 beats=[('Un lien, ou une carte avec un QR code.', 'Vous l’envoyez par message, ou vous glissez la carte imprimée dans une enveloppe.'), ('Le ciel remonte le temps.', 'De ce soir jusqu’à votre date, les années défilent et les étoiles tournent.'), ('L’aiguille passe, les étoiles s’allument.', 'En fond, le son que vous avez choisi : des vagues, la pluie, deux hiboux… De vrais enregistrements, sans musique ni instrument.'), ('Puis viennent vos mots.', 'Votre message, votre signature, et l’affiche à garder.')],
 tel0='Quelqu’un vous offre un ciel.', tel0b='Ouvrir', tel1='nous étions en', tel3='Inès & Samir', tel3b='On n’avait pas vu l’heure. Les étoiles, si.',
 sh='Quel bruit faisait cette nuit-là ?', sp='Il pleuvait ? Mettez la pluie. Vous étiez au bord de l’eau ? Prenez la mer, un lac ou un ruisseau. Touchez un son pour l’écouter, puis + pour en mélanger un deuxième. Ce sont {n} vrais enregistrements, sans musique ni instrument.',
 mh='Quelle nuit allez-vous offrir ?', ms='Six ambiances, trois formes, vos mots. Les traits autour du disque indiquent les étoiles les plus brillantes : plus l’étoile brille, plus le trait est long. Les prénoms ci-dessous sont des exemples.',
 ex=[('rencontre', 'Votre rencontre', 'Le ciel du premier soir.'), ('naissance', 'Une naissance', 'Le ciel de sa première nuit.'), ('mariage', 'Un mariage', 'Le ciel du grand oui.'), ('hommage', 'Un souvenir', 'Pour quelqu’un qui manque.'), ('anniversaire', 'Un anniversaire', 'Le ciel de l’année où tout a commencé.'), ('demande', 'Une demande', 'Le soir où la réponse a été oui.')],
 oh='Deux façons de l’offrir.', a1='L’affiche', a1p='12,90 €', a1l=['PDF prêt à imprimer, en A3 et en A4', 'Image haute définition au format 30 × 40 cm', 'Fond d’écran pour téléphone', 'Corrections illimitées après l’achat'], a1b='Créer l’affiche',
 a2='Le cadeau complet', a2p='19 €', a2l=['Toute l’affiche, dans tous ses formats', 'Le cadeau animé, avec le son que vous avez choisi, à ouvrir sur le téléphone', 'La carte à plier, avec son QR code', 'Votre son, en fichier audio de cinq minutes', 'Corrections illimitées après l’achat'], a2b='Créer le cadeau',
 gar='Paiement unique par Stripe : carte, Apple Pay ou Google Pay. Fichiers disponibles dès le paiement. Satisfait ou remboursé pendant 14 jours.',
 eh='Le vrai ciel. Vérifiable.', es='Chaque étoile est à sa place. Entrez la même date et le même lieu dans un logiciel d’astronomie comme Stellarium : vous retrouverez les mêmes étoiles, au même endroit.',
 faits=[('5 044', 'étoiles, toutes celles qu’on voit à l’œil nu sous un ciel bien noir'), ('La Lune', 'avec sa phase et son inclinaison de ce soir-là'), ('5 planètes', 'Mercure, Vénus, Mars, Jupiter et Saturne, à leur place'), ('24 350', 'villes, avec les changements d’heure de l’époque')],
 qh='Questions', qa=[("Je ne connais pas l’heure exacte.", "Gardez 22 h. En une heure, le ciel ne tourne que de 15 degrés : les constellations de la saison restent les mêmes."), ("C’était en plein jour.", "Les étoiles étaient là, cachées par la lumière du Soleil. La carte montre celles qui se trouvaient réellement au-dessus de vous."), ("Quand est-ce que je reçois mes fichiers ?", "Tout de suite. Après le paiement, vous arrivez sur votre page de téléchargement. Le lien pour y revenir figure aussi dans votre facture Stripe."), ("Comment j’imprime ?", "En A4 sur votre imprimante, ou en A3 et en 30 × 40 cm chez un imprimeur ou un service photo. Les formats correspondent aux cadres courants."), ("Et si je me suis trompé dans la date ou le prénom ?", "Vous corrigez et vous téléchargez à nouveau, autant de fois que nécessaire, sans payer une deuxième fois."), ("Qui peut lire mon message ?", "Seulement les personnes à qui vous donnez le lien. Votre texte est contenu dans le lien lui-même : il n’est ni envoyé ni enregistré sur un serveur."), ("Combien de temps le cadeau animé reste-t-il ouvert ?", "Il n’a pas de date de fin : il fonctionne tant que ce site est en ligne. L’affiche, la carte et le son sont des fichiers que vous gardez."), ("Quels sons peut-on choisir ?", "Il y en a {n} : {liste}. Vous en prenez un, ou vous en mélangez deux et vous réglez le dosage. Il n’y a ni musique ni instrument, et la personne peut couper le son d’un appui."), ("Le son vient-il vraiment de cette nuit-là ?", "Non. Le ciel est recalculé pour votre date et votre lieu, mais le son est un enregistrement réel fait ailleurs. Vous choisissez celui qui ressemble le plus à votre souvenir.")],
 fh='Une date. Un lieu. Trois minutes.', fb='Voir mon ciel', pied='Cette nuit-là est édité par BORNZ LTD, Office 1410, Tottenham Court Road, Londres W1T 2EW, Royaume-Uni.', mentions='Mentions, conditions et données', aide='Une question ? WhatsApp', og='og.jpg', creer='creer/', sfx='')
EN = dict(
 lang='en', racine='../', titre='That Night: see the sky from a date that matters', desc='Give a date and a place. We rebuild the real sky of that moment. Printable poster and animated gift, with the sound you choose: the sea, the rain, a wood fire… Ready in 3 minutes. From €12.90.',
 saut='Skip to content', nav=[('#sons', 'Sounds'), ('#offres', 'Prices'), ('#questions', 'Questions'), ('../', 'Français')],
 h1='See the sky from that night.', sous='The night you met, the night she was born, the night you said yes. We rebuild the real sky of that moment, and you choose the sound that goes with it: the sea, the rain, a wood fire… Print it, or send it right away.',
 date='What date?', lieu='Where were you?', lieuv='London', cta='Show me that sky', note='Free preview, no account.',
 rh='What they receive, on their phone.',
 beats=[('A link, or a card with a QR code.', 'Send it in a message, or slip the printed card into an envelope.'), ('The sky travels back in time.', 'From tonight to your date, the years roll by and the stars turn.'), ('The hand sweeps, the stars light up.', 'In the background, the sound you chose: waves, rain, two owls… Real recordings, no music, no instruments.'), ('Then come your words.', 'Your message, your name, and the poster to keep.')],
 tel0='Someone is giving you a sky.', tel0b='Open', tel1='back in', tel3='Inès & Samir', tel3b='We lost track of time. The stars did not.',
 sh='What did that night sound like?', sp='Was it raining? Choose the rain. Were you by the water? Take the sea, a lake or a stream. Tap a sound to hear it, then + to mix in a second one. These are {n} real recordings, with no music and no instruments.',
 mh='Which night will you give?', ms='Six moods, three shapes, your words. The marks around the disc point to the brightest stars: the brighter the star, the longer the mark. The names below are examples.',
 ex=[('rencontre', 'The night you met', 'The sky of the first evening.'), ('naissance', 'A birth', 'The sky of a first night.'), ('mariage', 'A wedding', 'The sky of the big yes.'), ('hommage', 'A memory', 'For someone who is missed.'), ('anniversaire', 'A birthday', 'The sky of the year it all began.'), ('demande', 'A proposal', 'The evening the answer was yes.')],
 oh='Two ways to give it.', a1='The poster', a1p='€12.90', a1l=['Print-ready PDF, in A3 and A4', 'High-resolution image, 30 × 40 cm (12 × 16 in)', 'Phone wallpaper', 'Unlimited corrections after purchase'], a1b='Make the poster',
 a2='The complete gift', a2p='€19', a2l=['The full poster, in every format', 'The animated gift, with the sound you chose, opened on a phone', 'The folding card, with its QR code', 'Your sound, as a five-minute audio file', 'Unlimited corrections after purchase'], a2b='Make the gift',
 gar='One-time payment through Stripe: card, Apple Pay or Google Pay. Files available as soon as you pay. Full refund within 14 days if you are not happy.',
 eh='The real sky. Check it.', es='Every star is in its place. Enter the same date and place in astronomy software such as Stellarium and you will find the same stars in the same positions.',
 faits=[('5,044', 'stars, all those the naked eye can see under a truly dark sky'), ('The Moon', 'with its phase and tilt on that night'), ('5 planets', 'Mercury, Venus, Mars, Jupiter and Saturn, where they were'), ('24,350', 'towns, with the clock changes in force at the time')],
 qh='Questions', qa=[('I don’t know the exact time.', 'Keep 10 pm. The sky turns only 15 degrees in an hour, so the constellations of the season stay the same.'), ('It was the middle of the day.', 'The stars were there, hidden by sunlight. The map shows the ones that really were above you.'), ('When do I get my files?', 'Right away. After paying you land on your download page. The link back to it is also on your Stripe invoice.'), ('How do I print it?', 'In A4 on your own printer, or in A3 and 30 × 40 cm (12 × 16 in) at a print shop or photo service. The formats match standard frames.'), ('What if I got the date or name wrong?', 'Correct it and download again, as many times as you need, without paying twice.'), ('Who can read my message?', 'Only the people you give the link to. Your text is contained in the link itself: it is never sent to or stored on a server.'), ('How long does the animated gift stay open?', 'It has no end date: it works as long as this site is online. The poster, the card and the sound are files you keep.'), ('Which sounds can I choose?', 'There are {n}: {liste}. Take one, or mix two and set the balance. There is no music and no instrument, and one tap mutes it.'), ('Does the sound really come from that night?', 'No. The sky is calculated for your date and place, but the sound is a real recording made somewhere else. You choose the one closest to your memory.')],
 fh='One date. One place. Three minutes.', fb='See my sky', pied='That Night (Cette nuit-là) is published by BORNZ LTD, Office 1410, Tottenham Court Road, London W1T 2EW, United Kingdom.', mentions='Legal, terms and data', aide='A question? WhatsApp', og='og-en.jpg', creer='../creer/', sfx='?lang=en')

def page(t):
    r = t['racine']; url = URL + ('en/' if t['lang'] == 'en' else ''); en = t['lang'] == 'en'
    ld = json.dumps({"@context": "https://schema.org", "@type": "Product", "name": "Cette nuit-là" if not en else "That Night", "description": t['desc'], "image": URL + 'img/' + t['og'], "brand": {"@type": "Brand", "name": "Cette nuit-là"}, "offers": {"@type": "AggregateOffer", "priceCurrency": "EUR", "lowPrice": "12.90", "highPrice": "19.00", "offerCount": 2, "url": url}}, ensure_ascii=False)
    li = lambda x: ''.join(f'<li>{i}</li>' for i in x)
    im = lambda n: f'{r}img/ex-{n}{"-en" if en else ""}.webp'
    return f'''<!doctype html>
<html lang="{t['lang']}" data-racine="{r}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<title>{t['titre']}</title>
<meta name="description" content="{t['desc']}">
<meta name="theme-color" content="#123f6e">
<link rel="canonical" href="{url}">
<link rel="alternate" hreflang="fr" href="{URL}"><link rel="alternate" hreflang="en" href="{URL}en/"><link rel="alternate" hreflang="x-default" href="{URL}en/">
<meta property="og:type" content="website"><meta property="og:title" content="{t['titre']}"><meta property="og:description" content="{t['desc']}">
<meta property="og:url" content="{url}"><meta property="og:image" content="{URL}img/{t['og']}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="{r}img/icone.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="{r}img/icone-180.png"><link rel="manifest" href="{r}manifest.webmanifest">
<link rel="preload" href="{r}fonts/fell-canon.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{r}css/polices.css"><link rel="stylesheet" href="{r}css/site.css">
<script type="application/ld+json">{ld}</script>
<script src="{r}vendor/astronomy.min.js" defer></script><script src="{r}vendor/gsap.min.js" defer></script><script src="{r}vendor/ScrollTrigger.min.js" defer></script>
<script type="module" src="{r}js/accueil.js"></script>
</head>
<body>
<a class="saut" href="#creer">{t['saut']}</a>
<p class="saison"></p>
<header class="ouv" id="creer">
  <div class="tete"><a class="marque" href="./">{'That Night' if en else 'Cette nuit-là'}</a><nav>{''.join(f'<a href="{h}">{x}</a>' for h, x in t['nav'])}</nav></div>
  <div class="ouv-in">
    <div class="ouv-t"><h1>{t['h1']}</h1><p class="recit">{t['sous']}</p></div>
    <div class="ouv-d"><div class="disque"><canvas role="img" aria-label="{'Star map with a hand sweeping the horizon' if en else 'Carte du ciel, avec une aiguille qui fait le tour de l’horizon'}"></canvas><button class="btn ecoute" type="button"></button></div><p class="legende" aria-live="polite"></p></div>
    <form class="demande ouv-f">
      <div class="champ"><label for="date">{t['date']}</label><input type="date" id="date" name="date"></div>
      <div class="champ"><label for="lieu">{t['lieu']}</label><input type="text" id="lieu" name="lieu" value="{t['lieuv']}"></div>
      <button class="btn">{t['cta']}</button><small>{t['note']}</small>
    </form>
  </div>
</header>
<img class="bord" src="{r}img/bord.svg" alt="" width="1600" height="80">
<main>
<section class="defile"><h2 class="defile-h">{t['rh']}</h2>
  <div class="scene">
    <div class="tel" aria-hidden="true"><canvas></canvas><div class="t0" style="opacity:1"><p>{t['tel0']}</p><span>{t['tel0b']}</span></div><div class="t1">{t['tel1']} <b>2026</b></div><div class="t2"></div><div class="t3"><p>{t['tel3']}</p><q>{t['tel3b']}</q></div></div>
    <ul class="temps">{''.join(f'<li><h3>{a}</h3><p>{b}</p></li>' for a, b in t['beats'])}</ul>
  </div>
</section>
<section class="sons" id="sons"><div class="sons-in"><div class="sons-h"><h2>{t['sh']}</h2><p class="recit">{t['sp']}</p></div><div class="choix-son"></div></div></section>
<section class="mur"><div class="mur-h"><h2>{t['mh']}</h2><p class="recit">{t['ms']}</p></div>
  <ul>{''.join(f'<li><a href="{t["creer"]}{t["sfx"]}{"&" if t["sfx"] else "?"}o={k}" data-o="{k}"><img src="{im(k)}" width="632" height="894" alt="{"Example poster" if en else "Exemple d’affiche"} : {a.lower()}" loading="lazy"><h3>{a}</h3><p>{b}</p></a></li>' for k, a, b in t['ex'])}</ul>
</section>
<section class="offres" id="offres"><div class="offres-in"><h2>{t['oh']}</h2>
  <div class="duo">
    <article class="offre"><h3>{t['a1']}</h3><p class="prix">{t['a1p']}</p><ul>{li(t['a1l'])}</ul><a class="btn creux" href="{t['creer']}{t['sfx']}">{t['a1b']}</a></article>
    <article class="offre forte"><figure><img src="{r}img/complet{'-en' if en else ''}.webp" width="1320" height="620" alt="{'Poster, folding card with QR code and phone showing the same sky' if en else 'Affiche, carte à plier avec QR code et téléphone montrant le même ciel'}" loading="lazy"></figure><h3>{t['a2']}</h3><p class="prix">{t['a2p']}</p><ul>{li(t['a2l'])}</ul><a class="btn" href="{t['creer']}{t['sfx']}">{t['a2b']}</a></article>
  </div><p class="gar">{t['gar']}</p></div>
</section>
<section class="exact"><div><h2>{t['eh']}</h2><p class="recit">{t['es']}</p></div><dl>{''.join(f'<div><dt>{a}</dt><dd>{b}</dd></div>' for a, b in t['faits'])}</dl></section>
<section class="faq" id="questions"><h2>{t['qh']}</h2>{''.join(f'<details><summary>{a}</summary><p>{b}</p></details>' for a, b in t['qa'])}</section>
<section class="fin"><h2>{t['fh']}</h2><a class="btn" href="{t['creer']}{t['sfx']}">{t['fb']}</a></section>
</main>
<footer class="pied"><p>{t['pied']}</p><p><a href="{r}mentions/{'#en' if en else ''}">{t['mentions']}</a></p><p><a href="https://wa.me/213558678038" rel="noopener">{t['aide']}</a></p></footer>
<div class="fixe"><a class="btn" href="{t['creer']}{t['sfx']}">{t['fb']}</a></div>
</body>
</html>
'''
def soin(h):  # la police colle le trait d'union au « l » : une espace fine l'écarte, sans couper le mot
    f = lambda m: m.group(0).replace('nuit-là', '<span class="nb">nuit-&#8202;là</span>')
    h = h.replace('nuit allez-vous', 'nuit <span class="nb">allez-vous</span>')
    return re.sub(r'<h1>.*?</h1>|<a class="marque".*?</a>', f, h, flags=re.S)


def sons_js():  # la liste est tenue dans js/sons.js : ici on la relit
    s = (SITE / 'js' / 'sons.js').read_text(encoding='utf8'); return json.loads(s[s.index('['):s.index('\n];') + 2])
def garnir(h, l): noms = [s[l] for s in SONS]; return h.replace('{n}', str(len(SONS))).replace('{liste}', ', '.join(noms[:-1]) + (' et ' if l == 'fr' else ' and ') + noms[-1])
def credits(l):  # un lien par prise de son
    maj = lambda x: x[0].upper() + x[1:]; mot = 'prise' if l == 'fr' else 'recording'
    return '<ul class="prises">' + ''.join(f'<li>{maj(s[l])}, {s["l" + l]} : {s["par"]}, ' + ' '.join(f'<a href="https://archive.org/details/{i}" rel="noopener">{mot}{" " + str(n + 1) if len(s["src"]) > 1 else ""}</a>' for n, i in enumerate(s['src'])) + '</li>' for s in SONS) + '</ul>'


SONS = sons_js(); m = SITE / 'mentions' / 'index.html'; x = m.read_text(encoding='utf8')
for l in ('fr', 'en'): x = re.sub(rf'<!--sons-{l}-->.*?<!--/sons-{l}-->', lambda _: f'<!--sons-{l}-->{credits(l) if l == "fr" else credits(l).replace(" : ", ": ")}<!--/sons-{l}-->', x, flags=re.S)
m.write_text(x, encoding='utf8')
(SITE / 'index.html').write_text(garnir(soin(page(FR)), 'fr'), encoding='utf8')
(SITE / 'en').mkdir(exist_ok=True); (SITE / 'en' / 'index.html').write_text(garnir(soin(page(EN)), 'en'), encoding='utf8')
print('pages écrites')

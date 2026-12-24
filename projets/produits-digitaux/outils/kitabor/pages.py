"""Les pages de Kitabor : accueil, une page par livre, téléchargement, mentions. Appelé par fabrique.py."""
import html, json, re, urllib.parse
URL = "https://demos.bornzstudio.com/kitabor/"
WA = "213558678038"
CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src {o}; base-uri 'self'; form-action 'self'"
NOMBRES = {4: "Quatre", 5: "Cinq", 6: "Six", 7: "Sept", 8: "Huit", 9: "Neuf", 10: "Dix", 11: "Onze", 12: "Douze"}

def tout(livres, ordre, CAT, SITE, typo, h, rendu):
    prix = CAT["prix"]; eu, dz = prix["eu"], prix["dz"]; N = NOMBRES[len(ordre)]; n = N.lower()

    def page(chemin, titre, desc, corps, r="", og="img/og.jpg", scripts=("site.js",), tete="", index=True, objet="'none'"):
        fin = chemin.replace("index.html", "")
        t = f'''<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="{CSP.format(o=objet)}">
<title>{titre}</title>
<meta name="description" content="{html.escape(desc)}">
<link rel="canonical" href="{URL}{fin}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Kitabor"><meta property="og:locale" content="fr_FR">
<meta property="og:title" content="{html.escape(titre)}"><meta property="og:description" content="{html.escape(desc)}">
<meta property="og:url" content="{URL}{fin}"><meta property="og:image" content="{URL}{og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#e0edf7"><meta name="referrer" content="{'strict-origin-when-cross-origin' if index else 'no-referrer'}">{"" if index else '<meta name="robots" content="noindex">'}
<link rel="icon" href="{r}img/icone.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="{r}img/icone-180.png"><link rel="manifest" href="{r}manifest.webmanifest">
<link rel="preload" href="{r}fonts/zalando-expanded.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="{r}fonts/zalando-sans.woff2" as="font" type="font/woff2" crossorigin>
<script src="{r}js/avant.js"></script>
<link rel="stylesheet" href="{r}css/site.css">
{tete}</head>
<body>
<a class="saut" href="#contenu">Aller au contenu</a>
{corps}
{"".join(f'<script type="module" src="{r}js/{s}"></script>' for s in scripts)}
</body>
</html>
'''
        t = "".join(m if m.startswith("<") else typo(m) for m in re.split(r"(<head>.*?</head>|<script.*?</script>|<[^>]+>)", t, flags=re.S))
        f = SITE / chemin; f.parent.mkdir(parents=True, exist_ok=True); f.write_text(t, encoding="utf-8")

    monnaie = '<div class="monnaie" role="group" aria-label="Monnaie"><button type="button" data-marche="eu" aria-pressed="true" aria-label="Prix en euros">€</button><button type="button" data-marche="dz" aria-pressed="false" aria-label="Prix en dinars">DA</button></div>'
    def tete(r, choix=True): a = r or "./"; return f'''<header class="tete"><a class="marque" href="{a}" aria-label="Kitabor, accueil"><img src="{r}img/logo.svg" alt="Kitabor" width="176" height="23"></a>
<nav aria-label="Principal"><a href="{a}#livres">Les livres</a><a class="large" href="{a}#comment">Comment ça marche</a></nav>{monnaie if choix else ""}</header>'''
    def pied(r): a = r or "./"; return f'''<footer class="pied"><nav aria-label="Pied de page"><a href="{a}#livres">Les livres</a><a href="{r}telecharger/">Mes livres achetés</a><a href="{r}mentions/">Mentions et conditions</a><a href="https://wa.me/{WA}" rel="noopener">Nous écrire sur WhatsApp</a></nav>
<img src="{r}img/logo-glace.svg" alt="" width="1200" height="154" loading="lazy"><small>Kitabor est édité par BORNZ LTD, Londres. Livres adaptés en français à partir de contenus sous licence d’édition. Les marques citées appartiennent à leurs propriétaires, sans lien avec Kitabor.</small></footer>'''
    donnees = '<script type="application/json" id="boutique">' + json.dumps({"whatsapp": WA, "prix": prix, "stripe": CAT["stripe"], "noms": {s: livres[s]["titre"] for s in ordre}}, ensure_ascii=False) + "</script>"
    def image(s, r, larg, attr="", nom=True): return f'<img class="couv" src="{r}img/couv-{s}.webp" srcset="{r}img/couv-{s}-p.webp 520w, {r}img/couv-{s}.webp 1000w" sizes="{larg}" alt="" width="1000" height="1419"{f" style='view-transition-name:l-{s}'" if nom else ""} {attr}>'
    def flou(s, r): return f'<img class="fond" src="{r}img/flou-{s}.webp" alt="" width="800" height="1200" loading="lazy">'
    def case(s, r): k = livres[s]; return f'''<li class="case"><a href="{r}livres/{s}/">{image(s, r, "(max-width:759px) 46vw, 30vw", 'loading="lazy"')}<h3>{h(k["titre"])}</h3><p>{h(k["accroche"])}</p><span class="bas"><b data-prix="livre">{eu["livre"]}</b><span class="voir">Voir le livre</span></span></a></li>'''
    acheter = lambda o, t: f'<a class="btn" data-acheter="{o}" href="https://wa.me/{WA}" rel="noopener">{t}</a>'
    AIDE = '<p class="aide" data-aide>Vous commandez sur WhatsApp : nous vous envoyons le lien de paiement par carte, puis votre livre.</p>'
    def lot(r): return f'''<section class="lot" id="lot"><div class="bandes" aria-hidden="true">{"".join(f'<img src="{r}img/photo-{s}.webp" alt="" width="720" height="1080" loading="lazy">' for s in ordre)}</div>
<div class="dit verre"><h2>Les {n} livres pour <span class="fixe" data-prix="tout">{eu["tout"]}</span></h2><p>Achetés un par un, ils coûtent <span class="fixe" data-prix="separes">{eu["separes"]}</span>.</p>{acheter("tout", f"Acheter les {n} livres")}{AIDE}</div></section>'''

    # ---------- accueil ----------
    un = livres[ordre[0]]
    faq = [("Sous quelle forme est le livre ?", "Un fichier PDF, à lire sur téléphone, sur ordinateur ou à imprimer, et un fichier EPUB pour les liseuses. Rien n’est envoyé par la poste."),
           ("Quelle longueur font les livres ?", "Environ trente pages, en sept chapitres courts. Chaque chapitre finit par une liste de choses à faire et par des textes à copier dans un assistant IA comme ChatGPT."),
           ("Faut-il s’y connaître ?", "Non. Les livres sont écrits pour des commerçants et des indépendants, sans jargon. Une version gratuite de ChatGPT, Claude ou Gemini suffit ; quand un outil payant est utile, c’est écrit."),
           ("Et si le livre ne me plaît pas ?", "Vous avez 14 jours pour être remboursé en entier, sans donner de raison. Un message sur WhatsApp suffit."),
           ("Qui écrit ces livres ?", "Ils sont adaptés de contenus professionnels en anglais dont nous avons la licence d’édition, puis réécrits en français avec l’aide d’une IA. Les exemples de commerces sont inventés.")]
    message = f"Bonjour, je souhaite acheter le livre « {un['titre']} » (<span data-prix=\"livre\">{eu['livre']}</span>)."
    page("index.html", f"Kitabor | {N} livres pratiques pour vendre et gagner du temps", f"{N} livres courts en français : vendre en ligne, créer sa marque, parler à l’IA, filmer sans caméra, gagner du temps, comprendre ses chiffres. À lire sur votre téléphone, {eu['livre']} le livre.", f'''{tete("")}
<main id="contenu">
<section class="ouverture"><picture><source media="(max-width:900px)" srcset="img/accueil-mobile.webp" width="1000" height="998"><img src="img/accueil.webp" width="2200" height="1024" alt="Un homme en pull orange sort d’un grand téléphone de verre givré." fetchpriority="high"></picture>
<div class="dit"><h1>{N} livres pratiques pour mieux vendre et gagner du temps.</h1><p>En français, à lire sur votre téléphone. <span class="fixe" data-prix="livre">{eu["livre"]}</span> le livre.</p><a class="btn" href="#livres">Choisir un livre</a></div></section>

<section class="livres" id="livres"><h2>Choisissez votre livre</h2><ul class="grille">{"".join(case(s, "") for s in ordre)}</ul></section>

<section class="comment" id="comment"><h2>Comment ça marche</h2><ol>
<li><div class="vue v1">{flou(ordre[0], "")}{image(ordre[0], "", "260px", 'loading="lazy"', False)}</div><h3>1. Vous choisissez un livre</h3><p>Le premier chapitre de chaque livre est gratuit : lisez-le avant de décider.</p></li>
<li><div class="vue v2">{flou(ordre[2], "")}<p class="bulle verre">{message}</p><p class="bulle nous" data-reponse>Bonjour, voici le lien pour payer par carte.</p></div><h3>2. Vous payez</h3><p data-etape>Le bouton ouvre WhatsApp avec votre message déjà écrit. Nous vous répondons avec le lien de paiement par carte.</p></li>
<li><div class="vue v3">{flou(ordre[3], "")}<img class="page a" src="img/page-{ordre[0]}-2.webp" alt="Une page de texte du livre {html.escape(un["titre"])}" width="686" height="973" loading="lazy"><img class="page b" src="img/page-{ordre[0]}-3.webp" alt="Une page de textes à copier du même livre" width="686" height="973" loading="lazy"></div><h3>3. Vous lisez</h3><p>Vous recevez un lien. Il ouvre le livre en PDF, et en EPUB pour liseuse. Il est à vous, sans abonnement.</p></li></ol></section>

{lot("")}

<section class="faq"><h2>Vos questions</h2><div>{"".join(f"<details><summary>{a}</summary><p>{b}</p></details>" for a, b in faq)}</div></section>
</main>{pied("")}{donnees}''')

    # ---------- une page par livre ----------
    for i, s in enumerate(ordre):
        k = livres[s]; R = "../../"; c1 = k["chapitres"][0]; autres = [x for x in ordre[i + 1:] + ordre[:i]][:3]
        modeles = sum(1 for c in k["chapitres"] for b in c["blocs"] if b[0] == "p"); ld = json.dumps({"@context": "https://schema.org", "@type": "Book", "name": k["titre"], "description": k["promesse"], "inLanguage": "fr", "bookFormat": "https://schema.org/EBook", "image": f"{URL}img/couv-{s}.webp", "publisher": {"@type": "Organization", "name": "Kitabor"}, "offers": {"@type": "Offer", "price": eu["valeur_livre"], "priceCurrency": "EUR", "url": f"{URL}livres/{s}/", "availability": "https://schema.org/InStock"}}, ensure_ascii=False)
        page(f"livres/{s}/index.html", f'{k["titre"]} | Livre Kitabor', f'{k["accroche"]} {k["promesse"]}', f'''{tete(R)}
<main id="contenu">
<section class="fiche"><img class="fond" src="{R}img/flou-{s}.webp" alt="" width="800" height="1200"><div class="objet">{image(s, R, "(max-width:900px) 70vw, 40vw", 'fetchpriority="high"')}</div>
<div class="dit verre"><h1>{h(k["titre"])}</h1><p class="chapo">{h(k["accroche"])}</p><p>{h(k["promesse"])}</p><p class="prix" data-prix="livre">{eu["livre"]}</p><p class="boutons">{acheter(s, "Acheter ce livre")}<a class="btn vide" href="#extrait">Lire le chapitre 1, gratuit</a></p>{AIDE}</div></section>
<section class="dedans"><div><h2>Ce qu’il y a dedans</h2><p>{len(k["chapitres"])} chapitres courts et {modeles} textes prêts à copier dans votre assistant IA. PDF et EPUB compris.</p><ol>{"".join(f'<li><b>{c["n"]}</b><span>{h(c["titre"])}</span></li>' for c in k["chapitres"])}</ol></div>
<div class="feuilles">{"".join(f'<img src="{R}img/page-{s}-{j}.webp" alt="{a}" width="686" height="973" loading="lazy">' for j, a in ((1, "Ouverture du chapitre 1"), (2, "Une page de texte du chapitre 1"), (3, "Une page de textes à copier")))}</div></section>
<section class="pour"><div><h2>Pour vous si</h2><p>{h(k["pour"])}</p></div><div><h2>À la fin, vous aurez</h2><p>{h(k["resultat"])}</p></div><div><h2>Il vous faut</h2><p>{h(k["besoin"])}</p></div></section>
<section class="extrait" id="extrait"><div class="lecture"><p class="quoi">Chapitre 1, en entier et gratuit</p><h2>{h(c1["titre"])}</h2>{rendu(c1)}<div class="fin"><p>Il reste {len(k["chapitres"]) - 1} chapitres.</p>{acheter(s, f'Acheter ce livre, <span data-prix="livre">{eu["livre"]}</span>')}</div></div></section>
<section class="livres"><h2>D’autres livres</h2><ul class="grille trois">{"".join(case(x, R) for x in autres)}</ul></section>
{lot(R)}
</main>{pied(R)}<div class="barre verre" hidden><span><b>{h(k["titre"])}</b><span data-prix="livre">{eu["livre"]}</span></span>{acheter(s, "Acheter")}</div>{donnees}''', r=R, og=f"img/og-{s}.jpg", tete=f'<script type="application/ld+json">{ld}</script>\n')

    # ---------- mes livres ----------
    page("telecharger/index.html", "Vos livres | Kitabor", "Ouvrez et téléchargez les livres Kitabor que vous avez achetés.", f'''{tete("../", False)}
<main id="contenu" class="mes"><h1 id="titre" tabindex="-1">Vos livres</h1><p id="etat" role="status">Ouverture en cours.</p><noscript><p>Cette page a besoin de JavaScript pour ouvrir vos livres.</p></noscript><ul id="liste"></ul>
<div id="aide" hidden><p>Si rien ne s’ouvre, copiez l’adresse du message reçu et collez-la dans Chrome ou Safari.</p><p>Gardez bien ce message : son lien ouvre vos livres sur tous vos appareils.</p></div>
<p id="secours" class="boutons" hidden><a class="btn" href="https://wa.me/{WA}?text={urllib.parse.quote("Bonjour, je ne retrouve plus le lien de mes livres Kitabor.")}" rel="noopener">Nous écrire sur WhatsApp</a><a class="btn vide" href="../#livres">Voir les livres</a></p></main>{pied("../")}<script type="application/json" id="noms">{json.dumps({s: livres[s]["titre"] for s in ordre}, ensure_ascii=False)}</script>''', r="../", scripts=("telecharger.js",), index=False, objet="blob:")

    # ---------- mentions ----------
    page("mentions/index.html", "Mentions et conditions | Kitabor", "Qui vend les livres Kitabor, ce que vous achetez, comment être remboursé et ce que deviennent vos données.", f'''{tete("../", False)}
<main id="contenu" class="droit"><h1>Mentions et conditions</h1>
<h2>Qui vend</h2><p>Kitabor est édité et vendu par BORNZ LTD, Office 1410, Tottenham Court Road, London W1T 2EW, Royaume-Uni. Pour nous joindre : <a href="https://wa.me/{WA}" rel="noopener">WhatsApp, +213 558 67 80 38</a>. Le site est hébergé par GitHub Pages (GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, États-Unis).</p>
<h2>Ce que vous achetez</h2><p>Un livre numérique en français, en PDF et en EPUB. Rien n’est envoyé par la poste. Prix : {eu["livre"]} ou {dz["livre"]} le livre, {eu["tout"]} ou {dz["tout"]} les {n}. Vous payez une seule fois, sans abonnement.</p>
<h2>Livraison</h2><p>Après le paiement, vous recevez sur WhatsApp un lien personnel. Il ouvre vos livres sur vos appareils, autant de fois que nécessaire. Gardez-le, et ne le donnez à personne.</p>
<h2>Remboursement</h2><p>Vous avez 14 jours après l’achat pour demander un remboursement complet, sans donner de raison, même si vous avez déjà ouvert le livre. Écrivez-nous sur WhatsApp avec la date du paiement. Le remboursement est fait par le moyen utilisé pour payer. Vos droits légaux de consommateur s’appliquent en plus de cette garantie.</p>
<h2>Usage permis</h2><p>Un livre est pour vous et votre activité. Vous pouvez l’imprimer, y écrire et réutiliser ses modèles dans votre travail. Vous ne pouvez pas le revendre, le partager, le publier, ni en donner les droits à quelqu’un d’autre.</p>
<h2>D’où viennent les textes</h2><p>Les livres sont adaptés de contenus professionnels en anglais dont nous détenons une licence d’édition. Ils sont choisis, réorganisés et réécrits en français avec l’aide d’une IA. Les exemples de commerces sont inventés, sauf mention contraire. Les conseils sont généraux : pour une question de droit, d’impôt ou de santé, consultez un professionnel. Les règles des plateformes citées changent : vérifiez-les avant de publier.</p>
<h2>Les images</h2><p>Les photos des couvertures et de l’accueil sont créées avec une IA. Les personnes et les objets montrés n’existent pas.</p>
<h2>Marques</h2><p>ChatGPT, Claude, Gemini, Etsy, Amazon, Shopify, eBay, Google, Meta et les autres marques citées appartiennent à leurs propriétaires. Kitabor n’est ni affilié à ces entreprises, ni recommandé par elles.</p>
<h2>Vos données</h2><p>Votre lien d’accès et votre choix de monnaie restent dans votre navigateur. Ils ne sont envoyés à aucun serveur. Ce site ne pose aucun traceur publicitaire. Quand vous nous écrivez sur WhatsApp, nous gardons la conversation et la preuve de paiement le temps exigé par la comptabilité. Vous pouvez demander l’accès à vos données ou leur suppression par WhatsApp, ou vous adresser à la CNIL (France), à l’ICO (Royaume-Uni) ou à l’ANPDP (Algérie).</p>
<h2>Polices et outils</h2><p>Zalando Sans et Literata, sous <a href="../fonts/ZalandoSans-OFL.txt">licence SIL Open Font</a>. Le logo est un dessin original de Kitabor.</p></main>{pied("../")}''', r="../", scripts=())

    (SITE / "manifest.webmanifest").write_text(json.dumps({"name": "Kitabor", "short_name": "Kitabor", "lang": "fr", "start_url": "./", "scope": "./", "display": "browser", "background_color": "#e0edf7", "theme_color": "#e0edf7", "icons": [{"src": f"img/icone-{t}.png", "sizes": f"{t}x{t}", "type": "image/png", "purpose": p} for t in (192, 512) for p in ("any", "maskable")]}, ensure_ascii=False, indent=1), encoding="utf-8")
    (SITE / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + "".join(f"<url><loc>{URL}{u}</loc></url>" for u in ["", *[f"livres/{s}/" for s in ordre], "mentions/"]) + "</urlset>\n", encoding="utf-8")
    print(f"Pages écrites : accueil, {len(ordre)} livres, téléchargement, mentions.")

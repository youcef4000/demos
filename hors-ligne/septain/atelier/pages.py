"""Pages de vente de Septain : accueil, une page par kit, mentions, plan du site. Appelé par fabrique.py."""
import html, json, re
URL = "https://demos.bornzstudio.com/septain/"
WA = "213558678038"
CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'"

def tout(kits, ordre, CAT, SITE, typo, h, rendu):
    P, prix = CAT["problemes"], CAT["prix"]; eu = prix["eu"]
    rang = {p["animal"]: i for i, p in enumerate(P)}

    def page(chemin, titre, desc, corps, r="", og="img/og.png", scripts=("site.js",), tete="", index=True, classe=""):
        fin = "" if chemin == "404.html" else chemin.replace("index.html", "")
        t = f'''<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<title>{titre}</title>
<meta name="description" content="{html.escape(desc)}">
<link rel="canonical" href="{URL}{fin}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Septain"><meta property="og:locale" content="fr_FR">
<meta property="og:title" content="{html.escape(titre)}"><meta property="og:description" content="{html.escape(desc)}">
<meta property="og:url" content="{URL}{fin}"><meta property="og:image" content="{URL}{og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff"><meta name="referrer" content="strict-origin-when-cross-origin">{"" if index else '<meta name="robots" content="noindex">'}
<link rel="icon" href="{r}img/icone.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="{r}img/icone-180.png"><link rel="manifest" href="{r}manifest.webmanifest">
<link rel="preload" href="{r}fonts/hubot-sans.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{r}css/site.css">
{tete}</head>
<body{f' class="{classe}"' if classe else ""}>
<a class="saut" href="#contenu">Aller au contenu</a>
{corps}
{"".join(f'<script type="module" src="{r}js/{s}"></script>' for s in scripts)}
</body>
</html>
'''
        morceaux = re.split(r"(<head>.*?</head>|<script.*?</script>|<[^>]+>)", t, flags=re.S)   # espaces insécables dans le texte seulement
        t = "".join(m if m.startswith("<") else typo(m) for m in morceaux)
        f = SITE / chemin; f.parent.mkdir(parents=True, exist_ok=True); f.write_text(t, encoding="utf-8"); print(chemin)

    def tete(r): return f'''<header class="tete"><a href="{r or "./"}" aria-label="Septain, accueil"><img src="{r}img/logo.svg" alt="Septain" width="219" height="42"></a>
<nav aria-label="Principal"><a href="{r or "./"}#kits">Les kits</a><a class="large" href="{r or "./"}#semaine">Comment ça marche</a><a href="{r}lire/">Mon espace</a></nav></header>'''
    def pied(r): return f'''<footer><a href="{r or "./"}" aria-label="Septain, accueil"><img src="{r}img/logo-clair.svg" alt="Septain" width="302" height="58" loading="lazy"></a>
<nav aria-label="Pied de page"><a href="{r or "./"}#kits">Les kits</a><a href="{r}lire/">Mon espace</a><a href="{r}mentions/">Mentions, conditions et données</a><a href="https://wa.me/{WA}" rel="noopener">WhatsApp</a></nav>
<small>Septain est édité par BORNZ LTD, Londres. Les kits sont adaptés en français à partir de contenus sous licence d’édition. Les marques citées appartiennent à leurs propriétaires et ne sont pas liées à Septain.</small></footer>'''
    def boutique(): return '<script type="application/json" id="boutique">' + json.dumps({"whatsapp": WA, "prix": prix, "stripe": CAT["stripe"], "noms": {**{s: kits[s]["titre"] for s in ordre}, "trio": "les trois kits"}}, ensure_ascii=False) + "</script>"
    def prevenir(p): return f'https://wa.me/{WA}?text=' + __import__("urllib.parse").parse.quote(f'Bonjour, prévenez-moi quand le kit « {p["titre"]} » sort sur Septain.')
    marches = '<div class="marches" role="group" aria-label="Pays de paiement"><button type="button" data-choix-marche="eu" aria-pressed="true">En euros</button><button type="button" data-choix-marche="dz" aria-pressed="false">En dinars</button></div>'

    # ---------- accueil ----------
    vers = "".join(f'<li class="a-{p["animal"]}" data-i="{i}"><span class="bande" aria-hidden="true"><i></i></span><button type="button" aria-pressed="false" data-a="{p["animal"]}">{h(p["vers"])}</button></li>' for i, p in enumerate(P))
    def choix(p):
        if p.get("kit"):
            k = kits[p["kit"]]
            return f'<div hidden data-choix="{p["animal"]}"><h2>{h(k["titre"])}</h2></div><div hidden data-choix="{p["animal"]}"><p>{h(k["promesse"])}</p><p class="boutons" style="margin-top:14px"><a class="btn" href="kits/{k["slug"]}/">Voir ce kit</a><a class="btn vide" href="lire/#{k["slug"]}/1">Lire le jour 1</a></p></div>'
        return f'<div hidden data-choix="{p["animal"]}"><h2>{h(p["titre"])}</h2></div><div hidden data-choix="{p["animal"]}"><p>{h(p["annonce"])} Ce kit est en préparation.</p><p style="margin-top:14px"><a class="btn vide" href="{prevenir(p)}" rel="noopener">Me prévenir sur WhatsApp</a></p></div>'
    ex = kits["ca-mord"]; j2 = ex["jours"][1]
    def extrait(j):
        b = j["blocs"]; t = next(x for x in b if x[0] == "t"); c = next(x for x in b if x[0] == "c"); g = [x for x in b if x[0] == "g"][:3]; p = [x for x in b if x[0] == "p"][2]
        return rendu({"n": 0, "blocs": [b[0], t, c, *g, p]}, "app")
    affiches = "".join(f'''<article class="affiche a-{k["animal"]}"><a class="image" href="kits/{s}/" tabindex="-1" aria-hidden="true"><i></i><span class="mot" style="display:block">{h(k["titre"])}</span></a>
<h3><a href="kits/{s}/">{h(k["probleme"])}</a></h3><p>{h(k["promesse"])}</p><p class="prix"><span data-prix="kit">{eu["kit"]}</span></p><p class="boutons"><a class="btn" href="kits/{s}/">Voir le kit</a><a class="btn vide" href="lire/#{s}/1">Jour 1 gratuit</a></p></article>''' for s in ordre for k in [kits[s]])
    suite = "".join(f'<li><span class="vignette a-{p["animal"]}" aria-hidden="true"></span><div><h3>{h(p["titre"])}</h3><p>{h(p["annonce"])}</p><p style="margin-top:6px"><a href="{prevenir(p)}" rel="noopener">Me prévenir</a></p></div></li>' for p in P if not p.get("kit"))
    faq = [
        ("Est-ce que c’est un livre ?", "C’est un livre découpé en sept journées. Vous le lisez dans votre navigateur, avec des cases à cocher et des réponses à écrire, ou vous téléchargez le PDF et l’EPUB pour liseuse. Les trois sont compris."),
        ("Combien de temps par jour ?", "Entre 25 et 60 minutes, lecture comprise. La durée est écrite en haut de chaque journée. Si vous sautez un jour, rien ne se perd : la bande vous attend."),
        ("Faut-il payer un outil d’intelligence artificielle ?", "Non. Les prompts fonctionnent avec les versions gratuites de ChatGPT, Claude ou Gemini. Les limites de ces versions changent souvent, elles ne dépendent pas de nous."),
        ("D’où viennent les textes ?", "Les kits sont adaptés de contenus professionnels en anglais dont nous avons la licence d’édition. Nous les choisissons, les réorganisons en sept jours et les réécrivons en français. La traduction et la mise en forme sont faites avec l’aide d’une IA."),
        ("Est-ce que cela marche à coup sûr ?", "Non, et personne ne peut le promettre. Un kit vous donne une méthode et vous fait faire le travail. Le résultat dépend de votre activité, de vos clients et de ce que vous faites des sept jours."),
        ("Puis-je partager ou revendre un kit ?", "Un kit est pour vous et votre activité. Il ne peut être ni revendu, ni partagé, ni publié."),
        ("Et si le kit ne me convient pas ?", "Vous avez 14 jours après l’achat pour demander un remboursement complet, sans donner de raison. Un message sur WhatsApp suffit."),
    ]
    page("index.html", "Septain | Un problème, sept jours, un kit", "Des kits en français pour les indépendants et les petits commerces. Chacun règle un seul problème en sept jours : lecture courte, gestes à cocher, prompts à copier. Le jour 1 est gratuit.", f'''{tete("")}
<main id="contenu">
<div class="ouverture"><h1>Tout régler en même temps, ça ne ressemble à rien.</h1>
<div class="dit"><p>Septain prend un seul problème de votre activité et vous donne sept jours pour le régler. Une lecture courte, des gestes à cocher, des prompts à copier.</p><div class="boutons"><a class="btn" href="#kits">Choisir mon kit</a></div></div></div>
<ol class="bandes strophe" aria-label="Sept problèmes. Touchez le vôtre.">{vers}</ol>
<div class="choix" aria-live="polite"><div data-choix=""><h2>Lequel est le vôtre ?</h2></div><div data-choix=""><p>Touchez un vers : l’animal retrouve sa tête et le kit s’affiche ici.</p></div>{"".join(map(choix, P))}</div>

<section class="semaine" id="semaine"><div><h2>Un jour, une bande remise en place.</h2><p class="chapo">Vous commencez avec sept morceaux qui ne vont pas ensemble. Chaque journée finie en remet un à sa place. Le septième soir, l’animal est entier et le problème a une réponse.</p><p style="margin-top:14px">Ici, la semaine du kit « {h(ex["titre"])} », pour des produits en ligne que personne n’achète.</p></div>
<ol class="bandes" data-animal="{ex["animal"]}">{"".join(f'<li class="a-{P[i]["animal"] if P[i]["animal"] != ex["animal"] else "souris"}"><span class="bande" aria-hidden="true"><i></i></span><div class="txt"><b>{h(j["titre"])}</b><span>Jour {j["n"]}, {h(j["duree"])}</span></div></li>' for i, j in enumerate(ex["jours"]))}</ol></section>

<section class="journee"><div><h2>Une journée, en vrai.</h2><ul><li><b>Une lecture de cinq minutes</b>Une idée, un exemple chiffré, un tableau quand il aide.</li><li><b>Des gestes à cocher</b>Trois ou quatre, à faire le jour même sur votre propre activité.</li><li><b>Des prompts prêts à copier</b>Vous remplissez les crochets et vous collez dans l’assistant de votre choix.</li><li><b>Une question</b>Votre réponse s’écrit sur la page et reste sur votre appareil.</li></ul></div>
<div class="page lecture a-{ex["animal"]}"><p style="font:700 .97rem Hubot,sans-serif;margin-bottom:.5em">Extrait du jour 2 de « {h(ex["titre"])} »</p><h2 style="font-size:clamp(1.5rem,3vw,2.1rem);font-family:Hubot,sans-serif;margin-bottom:.6em">{h(j2["titre"])}</h2>{extrait(j2)}</div></section>

<section id="kits"><h2>Trois kits à commencer ce soir.</h2><div class="affiches">{affiches}</div></section>
<section><h2>Quatre autres à venir.</h2><ul class="suite">{suite}</ul></section>

<section class="tarif" id="prix"><div><h2>Un prix, une fois.</h2>{marches}<p class="mot grand" style="margin-top:22px" data-prix="kit">{eu["kit"]}</p><p>le kit de sept jours</p><p class="mot" style="font-size:2rem;margin-top:20px" data-prix="trio">{eu["trio"]}</p><p>les trois kits ensemble</p></div>
<div><ul><li>Le kit dans votre navigateur, sur téléphone et sur ordinateur, même sans connexion</li><li>Le PDF à imprimer et l’EPUB pour liseuse</li><li>Aucun abonnement, aucun compte à créer</li><li>Remboursement complet pendant 14 jours</li></ul><p style="margin:22px 0 16px" data-paiement>Commande sur WhatsApp : nous vous envoyons le lien de paiement par carte, puis votre clé d’accès.</p><p class="boutons"><a class="btn" data-commander="trio" href="https://wa.me/{WA}" rel="noopener">Commander les trois kits</a><a class="btn vide" href="#kits">Choisir un seul kit</a></p></div></section>

<section class="faq"><h2>Avant de commander</h2><div>{"".join(f"<details><summary>{a}</summary><p>{b}</p></details>" for a, b in faq)}</div></section>
</main>{pied("")}{boutique()}''')

    # ---------- une page par kit ----------
    for s in ordre:
        k = kits[s]; c = CAT["couleurs"][k["animal"]]; autres = [x for x in ordre if x != s]
        ld = json.dumps({"@context": "https://schema.org", "@type": "Product", "name": f'{k["titre"]} (kit de sept jours)', "description": k["promesse"], "image": f'{URL}img/og-{s}.png', "brand": {"@type": "Brand", "name": "Septain"}, "offers": {"@type": "Offer", "price": eu["valeur_kit"], "priceCurrency": "EUR", "url": f"{URL}kits/{s}/", "availability": "https://schema.org/InStock"}}, ensure_ascii=False)
        page(f"kits/{s}/index.html", f'{k["titre"]} | Kit de sept jours, Septain', f'{k["probleme"]} ? {k["promesse"]}', f'''{tete("../../")}
<main id="contenu">
<div class="kit-tete a-{k["animal"]}"><div class="dit"><h1>{h(k["titre"])}</h1><p class="grandp">{h(k["probleme"])}.</p><p style="max-width:32em">{h(k["promesse"])}</p><p class="mot" style="font-size:2.6rem" data-prix="kit">{eu["kit"]}</p><p class="boutons"><a class="btn" data-commander="{s}" href="https://wa.me/{WA}" rel="noopener">Commander ce kit</a><a class="btn vide" href="../../lire/#{s}/1">Lire le jour 1, gratuit</a></p><p class="payer" data-paiement>Commande sur WhatsApp : nous vous envoyons le lien de paiement par carte, puis votre clé d’accès.</p></div><div class="image" role="img" aria-label="{P[rang[k["animal"]]]["nom"].capitalize()} de Septain"></div></div>
<section class="triple"><div><h3>Pour vous si</h3><p>{h(k["pour"])}</p></div><div><h3>Dans sept jours</h3><p>{h(k["resultat"])}</p></div><div><h3>Ce qu’il vous faut</h3><p>{h(k["besoin"])}</p></div></section>
<section class="semaine large"><div><h2>Votre semaine</h2><p class="chapo">Un vers par jour, à se répéter. Les sept mis bout à bout forment un septain : la strophe qui résume tout le kit.</p></div>
<ol class="bandes" data-animal="{k["animal"]}">{"".join(f'<li class="a-{autre(P, k["animal"], i)}"><span class="bande" aria-hidden="true"><i></i></span><div class="txt"><b>{h(j["titre"])}</b><em>{h(j["vers"])}</em></div></li>' for i, j in enumerate(k["jours"]))}</ol></section>
<section class="tarif"><div><h2>Ce que vous recevez</h2>{marches}</div><div><ul><li>Les sept journées dans votre navigateur, avec vos cases cochées et vos réponses gardées sur votre appareil</li><li>{sum(1 for j in k["jours"] for b in j["blocs"] if b[0] == "p")} prompts à copier, {sum(1 for j in k["jours"] for b in j["blocs"] if b[0] == "g")} gestes à cocher</li><li>Le PDF à imprimer et l’EPUB pour liseuse</li><li>14 jours pour changer d’avis et être remboursé</li></ul>
<p class="boutons" style="margin-top:24px"><a class="btn" data-commander="{s}" href="https://wa.me/{WA}" rel="noopener"><span>Commander ce kit, <span data-prix="kit">{eu["kit"]}</span></span></a><a class="btn vide" data-commander="trio" href="https://wa.me/{WA}" rel="noopener"><span>Les trois kits, <span data-prix="trio">{eu["trio"]}</span></span></a></p></div></section>
<section><h2>Les autres kits</h2><div class="affiches">{"".join(f'<article class="affiche a-{kits[x]["animal"]}"><a class="image" href="../{x}/" tabindex="-1" aria-hidden="true"><i></i><span class="mot" style="display:block">{h(kits[x]["titre"])}</span></a><h3><a href="../{x}/">{h(kits[x]["probleme"])}</a></h3></article>' for x in autres)}<div class="trio"><p class="mot">Les trois ensemble, <span data-prix="trio">{eu["trio"]}</span></p><p>Trois semaines, un problème à la fois.</p><p><a class="btn" data-commander="trio" href="https://wa.me/{WA}" rel="noopener">Commander les trois</a></p></div></div></section>
</main>{pied("../../")}{boutique()}''', r="../../", og=f"img/og-{s}.png", tete=f'<script type="application/ld+json">{ld}</script>\n')

    # ---------- mentions ----------
    page("mentions/index.html", "Mentions, conditions et données | Septain", "Qui vend les kits Septain, ce que vous achetez, comment être remboursé, et ce que deviennent vos données.", f'''{tete("../")}
<main id="contenu" class="droit"><section class="lecture" style="max-width:calc(44em + 2*var(--m))"><h1 style="font-family:Hubot,sans-serif;font-size:clamp(2rem,4.4vw,3.2rem)">Mentions, conditions et données</h1>
<h3>Qui vend</h3><p>Septain est édité et vendu par BORNZ LTD, Office 1410, Tottenham Court Road, London W1T 2EW, Royaume-Uni. Pour nous joindre : <a href="https://wa.me/{WA}" rel="noopener">WhatsApp, +213 558 67 80 38</a>. Le site est hébergé par GitHub Pages (GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, États-Unis).</p>
<h3>Ce que vous achetez</h3><p>Un kit numérique de sept journées, lisible dans votre navigateur et téléchargeable en PDF et en EPUB. Rien n’est expédié par la poste. Prix : {eu["kit"]} ou {prix["dz"]["kit"]} le kit, {eu["trio"]} ou {prix["dz"]["trio"]} les trois. Vous payez une seule fois, sans abonnement.</p>
<h3>Livraison</h3><p>Après le paiement, vous recevez une clé d’accès personnelle sur WhatsApp. Elle ouvre vos kits sur vos appareils, autant de fois que nécessaire. Gardez-la.</p>
<h3>Remboursement</h3><p>Vous avez 14 jours après l’achat pour demander un remboursement complet, sans donner de raison, même si vous avez déjà ouvert le kit. Écrivez-nous sur WhatsApp avec la date du paiement. Le remboursement est fait par le moyen utilisé pour payer. Vos droits légaux de consommateur s’appliquent en plus de cette garantie.</p>
<h3>Usage permis</h3><p>Un kit est pour vous et votre activité. Vous pouvez l’imprimer, y écrire et réutiliser les prompts dans votre travail. Vous ne pouvez pas le revendre, le partager, le publier, ni en donner les droits à quelqu’un d’autre.</p>
<h3>D’où viennent les textes</h3><p>Les kits sont adaptés de contenus professionnels en anglais dont nous détenons une licence d’édition. Ils sont choisis, réorganisés et réécrits en français avec l’aide d’une IA. Les exemples de commerces sont inventés, sauf mention contraire. Les conseils sont généraux : pour une question de droit, d’impôt ou de santé, consultez un professionnel. Les règles des plateformes citées changent : vérifiez-les avant de publier.</p>
<h3>Marques</h3><p>ChatGPT, Claude, Gemini, Etsy, Amazon, Shopify, eBay, Google, Meta et les autres marques citées appartiennent à leurs propriétaires. Septain n’est ni affilié à ces entreprises, ni recommandé par elles.</p>
<h3>Vos données</h3><p>Vos cases cochées, vos réponses et votre clé restent dans votre navigateur. Elles ne sont envoyées à aucun serveur : si vous effacez les données du site, elles disparaissent. Ce site ne pose aucun traceur publicitaire. Quand vous nous écrivez sur WhatsApp, nous gardons la conversation et la preuve de paiement le temps exigé par la comptabilité. Vous pouvez demander l’accès à vos données ou leur suppression par WhatsApp, ou vous adresser à la CNIL (France), à l’ICO (Royaume-Uni) ou à l’ANPDP (Algérie).</p>
<h3>Polices</h3><p>Hubot Sans, Mona Sans et Literata, sous licence <a href="../fonts/HubotSans-OFL.txt">SIL Open Font License</a>. Les animaux et le logo sont des dessins originaux de Septain.</p></section></main>{pied("../")}''', r="../", scripts=())
    (SITE / "sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' + "".join(f"<url><loc>{URL}{u}</loc></url>" for u in ["", *[f"kits/{s}/" for s in ordre], "mentions/"]) + "</urlset>\n")

def autre(P, animal, i):
    """L'animal qui occupe la bande i tant que le jour n'est pas fait : jamais celui du kit."""
    a = [p["animal"] for p in P]; b = a.index(animal); return a[(b + 1 + (i + b) % 6) % 7]

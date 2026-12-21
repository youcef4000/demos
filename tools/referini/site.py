#!/usr/bin/env python3
"""Écrit le site vitrine de Référini en français et en arabe : sites/referini/{,ar/}{index,confidentialite}.html
Usage : python3 tools/referini/site.py     (les métiers viennent de app/js/metiers.js, il faut Node)"""
import json, pathlib, re, subprocess
R = pathlib.Path(__file__).resolve().parents[2] / 'sites/referini'
URL = 'https://demos.bornzstudio.com/referini/'
M = json.loads(subprocess.check_output(['node', '--input-type=module', '-e',
    f"import {{METIERS,FAMILLES}} from '{(R / 'app/js/metiers.js').as_uri()}';process.stdout.write(JSON.stringify([FAMILLES,METIERS]))"]))

FR = dict(
  lang='fr', dir='ltr', base='', autre='ar/', autre_nom='العربية', autre_lang='ar', app='app/', locale='fr_DZ',
  titre='Référini, trouvez quelqu’un par un contact en commun',
  desc='Un plombier, un serveur, une couturière, ou du travail pour vous : Référini vous montre la personne que vos contacts connaissent déjà. Pensé pour l’Algérie.',
  ogt='Quelqu’un que vous connaissez le connaît déjà.',
  nav=[('#marche', 'Comment ça marche'), ('#travail', 'Je cherche du travail'), ('#vie-privee', 'Vie privée')], ouvrir='Ouvrir l’application', aller='Aller au contenu', menu='Navigation',
  h1='Quelqu’un que vous connaissez le connaît déjà.',
  chapo='Besoin d’un plombier, d’un serveur, d’une couturière ? Référini vous montre la personne disponible et le contact que vous avez en commun. Vous lui demandez son avis, puis vous appelez.',
  je_cherche='Je cherche', vous='Vous', ex='Personnes d’exemple.',
  essais=[('un plombier', 'Karim', 'votre voisin', 'Yacine', 'plombier à Kouba'), ('un maçon', 'Sofiane', 'du chantier', 'Abdelkader', 'maçon à Rouïba'), ('une cuisinière', 'Lotfi', 'du café', 'Houria', 'cuisinière à Hydra'), ('un chauffeur', 'Mourad', 'du garage', 'Bilal', 'chauffeur à Blida'), ('quelqu’un pour le ménage', 'Fatiha', 'votre tante', 'Naïma', 'ménage à Draria')],
  av_h='D’habitude, on fait le tour du répertoire.',
  av=[('Karim voisin', '« Tu connais pas un bon plombier ? »', '« Non, demande à Hamid. »'), ('Hamid quincaillerie', '« Karim m’a dit que tu connais un plombier… »', '« J’avais un numéro. Je te rappelle. »'), ('Tonton Rachid', '« Khali, un plombier, tu as ça ? »', '« Attends ce soir, je vois avec mon fils. »')],
  ap_h='Avec Référini, vous cherchez une fois.', ap_p='Yacine, plombier à Kouba, est disponible aujourd’hui. Karim le connaît : il a déjà travaillé avec lui.', ap_s='Karim était déjà dans votre téléphone. Il manquait le lien.',
  m_h='Comment ça marche',
  m=[('Choisissez vos contacts', 'Vous décidez qui ajouter, un par un ou plusieurs à la fois. Référini cherche ensuite qui, autour d’eux, est disponible pour travailler.', 'resultats', 'Résultats pour un plombier : chaque personne est reliée à vous par un contact en commun'),
     ('Demandez à celui qui le connaît', 'Le fil est en pointillé tant que votre contact n’a rien dit. Posez-lui la question sur WhatsApp : quand il recommande la personne, le fil devient plein.', 'fiche', 'Fiche d’une personne, avec le contact en commun et ce qu’il en dit'),
     ('Gardez ceux avec qui ça marche', 'Le ménage chaque semaine, le climatiseur chaque année : notez le travail, l’application vous le remet sous les yeux et le message est déjà écrit.', 'equipe', 'Mon équipe : les prochains travaux et les personnes à rappeler')],
  t_h='Vous cherchez du travail ? Faites parler de vous.',
  t_p='Référini veut dire « réfère-moi » : parle de moi à quelqu’un que tu connais. C’est gratuit pour ceux qui cherchent du travail.',
  t=[('Une carte à votre nom', 'Métier, commune, téléphone. Elle s’envoie par WhatsApp en un geste.'), ('Chaque contact peut ajouter sa parole', 'Il coche ce qu’il sait de vous, à l’heure, travail propre, honnête, et fait suivre la carte.'), ('Des demandes qui viennent de vos proches', '« Mme Belkacem cherche quelqu’un, par Nadia » : vous savez toujours par qui ça passe.'), ('Votre numéro, si vous voulez', 'Vous pouvez demander qu’on passe d’abord par votre contact en commun.')],
  t_alt='Accueil d’une personne qui cherche du travail : disponibilité et carte à partager', t_b='Créer ma carte',
  c_h='En Algérie, le travail passe déjà par les gens.',
  c_leg='Comment les personnes au chômage cherchent du travail', c_note='Plusieurs réponses possibles.',
  c=[('Relations personnelles', 73.8), ('Démarches auprès des entreprises', 55.4), ('Bureau de placement', 55.0), ('Financement ou autorisation pour s’installer à son compte', 26.4)], virg=',',
  c_src='ONS, enquête emploi du 4<sup>e</sup> trimestre 2013, rapportée par <a href="https://maghrebemergent.news/fr/trois-quarts-des-chomeurs-algeriens-ont-eu-recours-a-des-relations-personnelles-pour-trouver-un-emploi-ons/" rel="noopener">Maghreb Émergent</a>.',
  c_p='Près de quatre salariés sur dix ont trouvé leur emploi par une relation personnelle ou familiale. C’est plus souvent le cas des hommes (42,7 %) que des femmes (25,8 %).',
  c_src2='Enquête emploi 2007 de l’ONS, analysée par l’<a href="https://erf.org.eg/publications/reseaux-sociaux-et-insertion-sur-le-marche-du-travail-en-algerie/" rel="noopener">Economic Research Forum</a>. Ce sont les données publiques les plus détaillées que nous ayons trouvées sur ce sujet.',
  me_h='Tous les métiers, pas seulement les chantiers', me_p='Et si le vôtre manque, écrivez-le : la demande part quand même.',
  v_h='Votre répertoire reste à vous.',
  v_oui=('Ce qui se passe', ['Vous choisissez chaque contact que vous ajoutez.', 'Le nom affiché est celui que <em>vous</em> avez écrit dans votre téléphone.', 'Vous décidez qui peut voir que vous cherchez du travail.', 'Vous pouvez refuser de servir d’intermédiaire.', 'Vous effacez tout en deux touches.']),
  v_non=('Ce qui n’arrive jamais', ['Aucun annuaire public, aucune recherche par numéro.', 'Aucun message envoyé à vos contacts à votre place.', 'Aucun numéro montré à quelqu’un qui n’a pas de lien avec la personne.', 'Aucune vente de votre répertoire.']),
  v_l='Lire toutes les règles', n_h='Deux personnes, et celle que vous connaissez tous les deux.', n_p='Dans le logo, les deux « i » sont deux personnes. Le point au-dessus du « n », c’est votre contact en commun.',
  f_h='Essayez avec le métier dont vous avez besoin.', f_p='L’application s’ouvre dans le navigateur, sans inscription. Sur Android, elle s’installe comme les autres.', f_qr='À scanner avec votre téléphone',
  pied='Version de démonstration : les personnes affichées dans l’application sont des exemples inventés, et ce que vous écrivez reste dans votre téléphone.', par='Conçu par', regles='Vie privée',
)
AR = dict(
  lang='ar', dir='rtl', base='../', autre='../', autre_nom='Français', autre_lang='fr', app='../app/?lang=ar', locale='ar_DZ',
  titre='ريفيريني Référini، ابحث عن شخص عبر معرفة مشتركة',
  desc='سبّاك، نادل، خيّاطة، أو عمل لك أنت: ريفيريني يريك الشخص الذي يعرفه معارفك من قبل. تطبيق مصمّم للجزائر.',
  ogt='شخص تعرفه يعرفه من قبل.',
  nav=[('#marche', 'كيف يعمل'), ('#travail', 'أبحث عن عمل'), ('#vie-privee', 'الخصوصية')], ouvrir='فتح التطبيق', aller='إلى المحتوى', menu='القائمة',
  h1='شخص تعرفه يعرفه من قبل.',
  chapo='تحتاج سبّاكًا، نادلًا أو خيّاطة؟ ريفيريني يريك الشخص المتاح والمعرفة المشتركة بينكما. تسأله عن رأيه، ثم تتصل.',
  je_cherche='أبحث عن', vous='أنت', ex='أشخاص أمثلة.',
  essais=[('سبّاك', 'كريم', 'جارك', 'ياسين', 'سبّاك في القبة'), ('بنّاء', 'سفيان', 'من الورشة', 'عبد القادر', 'بنّاء في الرويبة'), ('طبّاخة', 'لطفي', 'صاحب المقهى', 'حورية', 'طبّاخة في حيدرة'), ('سائق', 'مراد', 'من الكراج', 'بلال', 'سائق في البليدة'), ('عاملة تنظيف', 'فتيحة', 'خالتك', 'نعيمة', 'تنظيف في الدرارية')],
  av_h='في العادة، نتصل بكل من نعرف.',
  av=[('كريم الجار', '«ما تعرفش بلومبي مليح؟»', '«لا، اسأل حميد.»'), ('حميد كانكايري', '«كريم قالي بلي تعرف واحد بلومبي…»', '«كان عندي رقمه. نعاود نعيطلك.»'), ('خالي رشيد', '«خالي، ما عندكش واحد بلومبي؟»', '«استنى للعشية، نشوف مع وليدي.»')],
  ap_h='مع ريفيريني، تبحث مرة واحدة.', ap_p='ياسين، سبّاك في القبة، متاح اليوم. كريم يعرفه: سبق أن عملا معًا.', ap_s='كريم كان في هاتفك من البداية. كان ينقص الرابط فقط.',
  m_h='كيف يعمل',
  m=[('اختر معارفك', 'أنت من يقرر من يضيف، واحدًا واحدًا أو عدة أشخاص معًا. ثم يبحث ريفيريني عمّن حولهم متاح للعمل.', 'resultats', 'نتائج البحث عن سبّاك: كل شخص مرتبط بك عبر معرفة مشتركة'),
     ('اسأل من يعرفه', 'يبقى الخيط متقطعًا ما دام معرفتك لم يقل شيئًا. اطرح عليه السؤال عبر واتساب: عندما يزكّي الشخص، يصبح الخيط متصلًا.', 'fiche', 'ملف شخص مع المعرفة المشتركة وشهادته'),
     ('احتفظ بمن نجح معهم العمل', 'التنظيف كل أسبوع، والمكيّف كل سنة: سجّل العمل، والتطبيق يذكّرك به والرسالة جاهزة.', 'equipe', 'فريقي: الأعمال القادمة والأشخاص الذين ستعاود الاتصال بهم')],
  t_h='تبحث عن عمل؟ خلّي معارفك يتكلمون عنك.',
  t_p='ريفيريني من كلمة «référer»: تكلّم عني لمن تعرف. مجاني لمن يبحث عن عمل.',
  t=[('بطاقة باسمك', 'المهنة والبلدية والهاتف. ترسلها عبر واتساب بلمسة.'), ('كل معرفة يضيف شهادته', 'يضع علامة على ما يعرفه عنك، يحترم الوقت، عمل متقن، أمين، ثم يوصل البطاقة.'), ('طلبات تأتي من محيطك', '«السيدة بلقاسم تبحث عن شخص، عن طريق نادية»: تعرف دائمًا من أين جاء الطلب.'), ('رقمك إذا أردت', 'يمكنك أن تطلب المرور أولًا عبر المعرفة المشتركة.')],
  t_alt='الصفحة الرئيسية لشخص يبحث عن عمل: التوفر والبطاقة', t_b='إنشاء بطاقتي',
  c_h='في الجزائر، العمل يمر عبر الناس من الأصل.',
  c_leg='كيف يبحث العاطلون عن عمل', c_note='يمكن اختيار أكثر من إجابة.',
  c=[('العلاقات الشخصية', 73.8), ('الاتصال المباشر بالمؤسسات', 55.4), ('مكتب التشغيل', 55.0), ('البحث عن تمويل أو ترخيص للعمل للحساب الخاص', 26.4)], virg=',',
  c_src='الديوان الوطني للإحصائيات، تحقيق التشغيل، الثلاثي الرابع 2013، نقلًا عن <a href="https://maghrebemergent.news/fr/trois-quarts-des-chomeurs-algeriens-ont-eu-recours-a-des-relations-personnelles-pour-trouver-un-emploi-ons/" rel="noopener">Maghreb Émergent</a>.',
  c_p='ما يقارب أربعة أجراء من كل عشرة وجدوا عملهم عبر علاقة شخصية أو عائلية. وهذا أكثر عند الرجال (42,7 %) منه عند النساء (25,8 %).',
  c_src2='تحقيق التشغيل 2007 للديوان الوطني للإحصائيات، تحليل <a href="https://erf.org.eg/publications/reseaux-sociaux-et-insertion-sur-le-marche-du-travail-en-algerie/" rel="noopener">Economic Research Forum</a>. هذه أكثر المعطيات العمومية تفصيلًا التي وجدناها حول الموضوع.',
  me_h='كل المهن، وليس الورشات فقط', me_p='وإذا كانت مهنتك غير موجودة، اكتبها: الطلب يصل في كل الأحوال.',
  v_h='جهات اتصالك تبقى ملكك.',
  v_oui=('ما يحدث', ['أنت تختار كل شخص تضيفه.', 'الاسم المعروض هو الذي كتبته <em>أنت</em> في هاتفك.', 'أنت تقرر من يرى أنك تبحث عن عمل.', 'يمكنك رفض أن تكون وسيطًا.', 'تمحو كل شيء بلمستين.']),
  v_non=('ما لا يحدث أبدًا', ['لا دليل هاتف عمومي ولا بحث برقم الهاتف.', 'لا رسائل تُرسل إلى معارفك مكانك.', 'لا يظهر أي رقم لمن لا تربطه علاقة بصاحبه.', 'لا بيع لجهات اتصالك.']),
  v_l='قراءة كل القواعد', n_h='شخصان، ومن تعرفانه أنتما الاثنان.', n_p='في الشعار، حرفا «i» هما شخصان. والنقطة فوق حرف «n» هي المعرفة المشتركة بينكما.',
  f_h='جرّب بالمهنة التي تحتاجها.', f_p='يُفتح التطبيق في المتصفح دون تسجيل. وعلى أندرويد يُثبَّت كباقي التطبيقات.', f_qr='امسحه بهاتفك',
  pied='نسخة تجريبية: الأشخاص المعروضون في التطبيق أمثلة خيالية، وما تكتبه يبقى في هاتفك.', par='تصميم', regles='الخصوصية',
)

def fine(s):  # espaces insécables du français, hors balises
    return re.sub(r' ([?!:;»%])', '\u00a0\\1', s).replace('« ', '«\u00a0')

CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none'; form-action 'self'"

def tete(d, titre, desc, page, js=True):
    b, u = d['base'], URL + ('ar/' if d['lang'] == 'ar' else '') + page
    return f'''<!doctype html>
<html lang="{d['lang']}" dir="{d['dir']}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{titre}</title>
<meta name="description" content="{desc}">
<meta http-equiv="Content-Security-Policy" content="{CSP}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<link rel="canonical" href="{u}">
<link rel="alternate" hreflang="fr" href="{URL}{page}">
<link rel="alternate" hreflang="ar" href="{URL}ar/{page}">
<meta property="og:type" content="website">
<meta property="og:locale" content="{d['locale']}">
<meta property="og:site_name" content="Référini">
<meta property="og:title" content="{d['ogt']}">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{u}">
<meta property="og:image" content="{URL}img/apercu.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Référini">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#23498f">
<link rel="icon" href="{b}img/icone.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="{b}img/icone-180.png">
<link rel="preload" href="{b}fonts/readex-{'arabe' if d['lang'] == 'ar' else 'latin'}.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{b}site.css">
{f'<script type="module" src="{b}site.js"></script>' if js else ''}
</head>
'''

def entete(d, accueil=''):
    liens = ''.join(f'<a href="{accueil}{h}">{t}</a>' for h, t in d['nav'])
    return f'''<a class="saut" href="#contenu">{d['aller']}</a>
<header class="haut"><div class="cadre">
  <a class="marque" href="{accueil or '#'}" aria-label="Référini"><img src="{d['base']}img/logo-blanc.svg" alt="Référini" width="139" height="36"></a>
  <nav aria-label="{d['menu']}">{liens}</nav>
  <a class="autre" href="{d['autre']}" lang="{d['autre_lang']}" hreflang="{d['autre_lang']}">{d['autre_nom']}</a>
  <a class="b clair petit" href="{d['app']}">{d['ouvrir']}</a>
</div></header>'''

def pied(d, accueil=''):
    return f'''<footer class="bas"><div class="cadre"><p>{d['pied']}</p>
  <p><a href="{'confidentialite.html'}">{d['regles']}</a> <a href="{d['autre']}" lang="{d['autre_lang']}">{d['autre_nom']}</a> <span>{d['par']} <a href="https://bornzstudio.com" rel="noopener">Bornz Studio</a></span></p></div></footer>'''

def accueil(d):
    b, ar = d['base'], d['lang'] == 'ar'
    e0 = d['essais'][0]
    ecran = lambda n, alt, cl='': f'<img class="ecran {cl}" src="{b}img/ecrans/{n}-{d["lang"]}.webp" alt="{alt}" width="390" height="760" loading="lazy" decoding="async">'
    puces = ''.join(f'<button type="button" aria-pressed="{"true" if i == 0 else "false"}" data-c="{x[1]}" data-cd="{x[2]}" data-p="{x[3]}" data-pd="{x[4]}">{x[0]}</button>' for i, x in enumerate(d['essais']))
    metiers = ''
    for f, fr, arb in M[0]:
        l = ''.join(f'<li><a href="{d["app"]}#/m/{m["id"]}">{m["ar" if ar else "fr"]}</a></li>' for m in M[1] if m['famille'] == f)
        metiers += f'<div><h3>{arb if ar else fr}</h3><ul>{l}</ul></div>'
    barres = ''.join(f'<li{" class=vif" if i == 0 else ""}><span>{n}</span><span class="rail"><i style="inline-size:{v}%"></i></span><b><bdi>{str(v).replace(".", d["virg"])} %</bdi></b></li>' for i, (n, v) in enumerate(d['c']))
    corps = f'''<body>
{entete(d)}
<main id="contenu">
<section class="heros"><div class="cadre">
  <h1>{d['h1']}</h1>
  <p class="chapo">{d['chapo']}</p>
  <div class="essai"><p id="je-cherche">{d['je_cherche']}</p><div class="puces" role="group" aria-labelledby="je-cherche">{puces}</div>
  <div class="lien" id="lien" aria-live="polite"><span class="t t1"></span><span class="t t2"></span>
    <div class="p moi"><i></i><b>{d['vous']}</b></div>
    <div class="p commun"><i></i><b>{e0[1]}</b><small>{e0[2]}</small></div>
    <div class="p cible"><i></i><b>{e0[3]}</b><small>{e0[4]}</small></div></div>
  <p class="ex">{d['ex']}</p></div>
  <p class="actions"><a class="b clair" href="{d['app']}">{d['ouvrir']}</a><a class="simple" href="#marche">{d['m_h']}</a></p>
</div></section>

<section class="avant"><div class="cadre deux">
  <div><h2>{d['av_h']}</h2><ol class="appels">{''.join(f'<li><b>{q}</b><p>{a}</p><p>{r}</p></li>' for q, a, r in d['av'])}</ol></div>
  <div class="apres"><h2>{d['ap_h']}</h2><p class="grand">{d['ap_p']}</p><p>{d['ap_s']}</p></div>
</div></section>

<section class="marche" id="marche"><div class="cadre"><h2>{d['m_h']}</h2>
  <ol>{''.join(f'<li><div><h3>{t}</h3><p>{p}</p></div>{ecran(i, alt)}</li>' for t, p, i, alt in d['m'])}</ol></div></section>

<section class="travail" id="travail"><div class="cadre deux">
  <div><h2>{d['t_h']}</h2><p class="chapo">{d['t_p']}</p><dl>{''.join(f'<div><dt>{a}</dt><dd>{c}</dd></div>' for a, c in d['t'])}</dl><a class="b" href="{d['app']}">{d['t_b']}</a></div>
  {ecran('cherche', d['t_alt'])}
</div></section>

<section class="preuve"><div class="cadre"><h2>{d['c_h']}</h2><div class="deux">
  <figure><figcaption>{d['c_leg']}<small>{d['c_note']}</small></figcaption><ul class="barres">{barres}</ul><p class="source">{d['c_src']}</p></figure>
  <div><p class="grand">{d['c_p']}</p><p class="source">{d['c_src2']}</p></div></div></div></section>

<section class="metiers" id="metiers"><div class="cadre"><h2>{d['me_h']}</h2><p class="chapo">{d['me_p']}</p><div class="familles">{metiers}</div></div></section>

<section class="prive" id="vie-privee"><div class="cadre"><h2>{d['v_h']}</h2><div class="deux">
  {''.join(f'<div class="{c}"><h3>{v[0]}</h3><ul>{"".join(f"<li>{x}</li>" for x in v[1])}</ul></div>' for c, v in (('oui', d['v_oui']), ('non', d['v_non'])))}</div>
  <a class="simple" href="confidentialite.html">{d['v_l']}</a></div></section>

<section class="fin"><div class="cadre">
  <div class="nom" id="nom">{(R / 'img/logo-blanc.svg').read_text()}</div>
  <h2>{d['n_h']}</h2><p>{d['n_p']}</p>
  <div class="essayer"><div><h3>{d['f_h']}</h3><p>{d['f_p']}</p><a class="b clair" href="{d['app']}">{d['ouvrir']}</a></div><figure class="qr"><img src="{b}img/qr-app.svg" alt="QR code" width="132" height="132" loading="lazy"><figcaption>{d['f_qr']}</figcaption></figure></div>
</div></section>
</main>
{pied(d)}
</body>
</html>
'''
    return tete(d, d['titre'], d['desc'], '') + corps

P_FR = [
 ('Aujourd’hui : la version de démonstration', ['Tout reste dans votre téléphone. Le site n’a pas de serveur pour cette version : votre profil, vos contacts, votre équipe et vos demandes sont gardés par votre navigateur et n’en sortent pas.', 'Les personnes montrées dans la recherche sont des exemples inventés. Aucun vrai numéro n’est derrière.', 'Quand vous envoyez votre carte, elle voyage dans le lien lui-même. La personne qui reçoit le lien voit ce que vous y avez mis : nom, métier, commune, téléphone. Toute personne à qui il est transféré le voit aussi.', 'Pour tout supprimer : Moi, puis « Tout effacer ».']),
 ('Quand le service sera ouvert : ce qui sera demandé', ['<b>Votre numéro</b>, vérifié par un code, pour que vos contacts vous reconnaissent.', '<b>Les contacts que vous choisissez.</b> Leur numéro est transformé en empreinte dans votre téléphone avant l’envoi. Leur nom n’est jamais envoyé : « Karim voisin » s’affiche parce que votre propre téléphone le connaît.', '<b>Votre profil</b>, si vous cherchez du travail : métiers, wilaya, commune, disponibilité.']),
 ('Qui voit quoi', ['Votre fiche n’apparaît qu’aux personnes reliées à vous, dans le cercle que vous avez choisi : vos contacts, les contacts de vos contacts, ou un cercle de plus.', 'Votre numéro n’est donné qu’à une personne reliée à vous, quand elle touche « Appeler ». Si vous préférez, elle doit d’abord passer par votre contact en commun.', 'Il n’y a pas d’annuaire public et pas de recherche par numéro.', 'Un numéro enregistré par énormément de monde (un taxi, une pizzeria) ne compte pas comme un contact en commun.']),
 ('Si vous n’êtes pas inscrit', ['Votre numéro peut figurer dans le répertoire de quelqu’un qui utilise Référini. Vous n’êtes alors visible que pour cette personne, qui vous connaît déjà.', 'Vous pourrez refuser de servir de contact en commun, sans créer de compte : votre numéro sera vérifié par un code, puis écarté de toutes les recherches.']),
 ('Vos droits', ['Lire, corriger, télécharger et supprimer vos données à tout moment, depuis l’application.', 'La suppression efface le profil, les empreintes de contacts, les avis et les demandes.', 'La protection des données personnelles est encadrée en Algérie par la loi n° 18-07, modifiée par la loi n° 25-11. Avant toute ouverture au public, le service devra être déclaré à l’ANPDP. Cette page sera alors complétée avec le nom du responsable et l’adresse où exercer vos droits.']),
]
P_AR = [
 ('اليوم: النسخة التجريبية', ['كل شيء يبقى في هاتفك. لا يوجد خادم لهذه النسخة: ملفك ومعارفك وفريقك وطلباتك محفوظة في متصفحك ولا تخرج منه.', 'الأشخاص المعروضون في البحث أمثلة خيالية، ولا توجد وراءهم أرقام حقيقية.', 'عندما ترسل بطاقتك فإنها تنتقل داخل الرابط نفسه. من يستلم الرابط يرى ما وضعته فيه: الاسم والمهنة والبلدية والهاتف. وكل من يُعاد إرساله إليه يراه أيضًا.', 'لحذف كل شيء: «أنا»، ثم «محو كل شيء».']),
 ('عند فتح الخدمة: ما سيُطلب منك', ['<b>رقم هاتفك</b>، مع تأكيده برمز، حتى يتعرف عليك معارفك.', '<b>جهات الاتصال التي تختارها.</b> يُحوَّل الرقم إلى بصمة داخل هاتفك قبل الإرسال. أما الاسم فلا يُرسل أبدًا: يظهر «كريم الجار» لأن هاتفك أنت يعرفه.', '<b>ملفك</b> إذا كنت تبحث عن عمل: المهن والولاية والبلدية والتوفر.']),
 ('من يرى ماذا', ['لا يظهر ملفك إلا للأشخاص المرتبطين بك، ضمن الدائرة التي اخترتها: معارفك، أو معارف معارفك، أو دائرة أبعد.', 'لا يُعطى رقمك إلا لشخص مرتبط بك عندما يلمس «اتصال». وإذا فضّلت، عليه أن يمر أولًا عبر المعرفة المشتركة.', 'لا يوجد دليل عمومي ولا بحث برقم الهاتف.', 'الرقم المسجّل لدى عدد كبير جدًا من الناس (سيارة أجرة، مطعم بيتزا) لا يُحسب معرفة مشتركة.']),
 ('إذا لم تكن مسجّلًا', ['قد يكون رقمك في هاتف شخص يستعمل ريفيريني. في هذه الحالة لا يراك إلا هذا الشخص، وهو يعرفك من قبل.', 'يمكنك أن ترفض أن تكون معرفة مشتركة دون إنشاء حساب: يُؤكَّد رقمك برمز ثم يُستبعد من كل عمليات البحث.']),
 ('حقوقك', ['الاطلاع على بياناتك وتصحيحها وتنزيلها وحذفها في أي وقت من التطبيق.', 'الحذف يمحو الملف وبصمات جهات الاتصال والشهادات والطلبات.', 'حماية المعطيات الشخصية في الجزائر ينظمها القانون رقم 18-07 المعدّل بالقانون رقم 25-11. قبل أي فتح للجمهور، يجب التصريح بالخدمة لدى السلطة الوطنية لحماية المعطيات ذات الطابع الشخصي. وستُستكمل هذه الصفحة حينها باسم المسؤول والعنوان المخصص لممارسة حقوقك.']),
]
def regles(d):
    ar = d['lang'] == 'ar'
    titre = 'قواعد الخصوصية، ريفيريني' if ar else 'Vie privée, Référini'
    h1 = 'ماذا يفعل ريفيريني بمعارفك؟' if ar else 'Ce que Référini fait de vos contacts'
    d2 = {**d, 'autre': d['autre'] + 'confidentialite.html'}
    blocs = ''.join(f'<section><h2>{t}</h2><ul>{"".join(f"<li>{x}</li>" for x in l)}</ul></section>' for t, l in (P_AR if ar else P_FR))
    return tete(d, titre, d['v_h'], 'confidentialite.html', False) + f'<body class="texte">\n{entete(d2, "./")}\n<main id="contenu"><div class="cadre etroit"><h1>{h1}</h1>{blocs}<p><a class="b" href="{d["app"]}">{d["ouvrir"]}</a></p></div></main>\n{pied(d2)}\n</body>\n</html>\n'

for d in (FR, AR):
    dos = R / ('ar' if d['lang'] == 'ar' else '.')
    for nom, f in (('index.html', accueil), ('confidentialite.html', regles)):
        h = f(d)
        if d['lang'] == 'fr':  # seulement dans le texte, pas dans les balises
            h = re.sub(r'>([^<]+)<', lambda m: '>' + fine(m[1]) + '<', h)
        (dos / nom).write_text(h)
        print(dos / nom, len(h))

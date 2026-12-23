import{el,$,$$}from'../exos.js';
import{nb,da}from'../immeuble.js';
const barres=(v,noms,max,extra='')=>`<svg viewBox="0 0 400 240"><path d="M30 210h350" stroke="#0d0d12" stroke-width="2"/>${v.map((x,i)=>{const w=300/v.length,h=Math.max(2,x/max*170),X=45+i*(330/v.length);return`<rect x="${X}" y="${210-h}" width="${w}" height="${h}" rx="6" fill="${i===v.length-1?'#de300f':'#0d0d12'}"/><text x="${X+w/2}" y="230" text-anchor="middle">${noms[i]}</text>`}).join('')}${extra}</svg>`;
export default[
{c:[[78,49,2.6,'Une boutique en ligne, c’est un tuyau. Des visites entrent, de l’argent sort.','الحانوت في الأنترنت كي التيّو: الزيارات تدخل، والدراهم تخرج.'],
    [28,48,2.6,'Entre les deux, il y a des trous : ceux qui n’ajoutent rien au panier, ceux qui ne commandent pas, les colis refusés.','بيناتهم كاين ثقاب: ناس ما تزيد والو للسلة، ناس ما تكومونديش، وكوليات مرفوضة.'],
    [69,50,3,'Le plus gros trou n’est pas toujours le premier à boucher. Regarde ce que rapporte un seul point gagné.','ماشي ديما تسقّم الثقب الكبير الأول. شوف واش تجيبلك نقطة وحدة زايدة.']],
  k:['Tu as deux points à gagner, pas un de plus. Dépasse 280 000 DA.','عندك زوج نقاط برك. فوت 280 000 دج.'],
  e:{t:'libre',faire(z,ok,rate){const B=[6,50,60],P=[0,0,0],N=['Ajoutent au panier','Passent commande','Colis acceptés'];
    const v=el(`<div class="exo tuyau"><p class="total"><span>Ce mois-ci, il reste</span><strong></strong></p><ol></ol><p class="reste" aria-live="polite"></p></div>`);z.append(v);
    const calc=()=>B.reduce((a,b,i)=>a*(b+P[i])/100,10000)*1200;
    const dess=()=>{const t=calc(),r=2-P[0]-P[1]-P[2];$('strong',v).textContent=da(t);v.style.setProperty('--n',Math.min(1,t/290000));
      $('ol',v).innerHTML=`<li><span>Visites</span><i style="--w:100%"></i><b>10 000</b></li>`+N.map((n,i)=>`<li><span>${n}</span><i style="--w:${B[i]+P[i]}%"></i><b>${B[i]+P[i]} %</b><span class="pas"><button type="button" data-i="${i}" data-d="-1" aria-label="Retirer un point : ${n}" ${P[i]?'':'disabled'}>−</button><button type="button" data-i="${i}" data-d="1" aria-label="Ajouter un point : ${n}" ${r?'':'disabled'}>+</button></span></li>`).join('');
      $('.reste',v).textContent=t>280000?'Voilà. Deux points au bon endroit : un tiers d’argent en plus.':r?`Il te reste ${r} point${r>1?'s':''} à placer.`:'Tes deux points sont placés, mais le total bouge à peine. Retire-les et essaie ailleurs.';if(t>280000)ok();else if(!r)rate()};
    v.onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;P[b.dataset.i]+=+b.dataset.d;dess()};dess()}},
  r:['Un point gagné sur un petit pourcentage vaut bien plus qu’un point gagné sur un grand.','نقطة زايدة على نسبة صغيرة تسوى كثر من نقطة على نسبة كبيرة.'],
  q:'Passer de 6 à 8 % d’ajouts au panier, ou de 60 à 62 % de colis livrés : que choisir ?',a:'Le panier : un tiers de ventes en plus, contre 3 % pour la livraison.'},
/*§*/
{c:[[64,53,3,'Quatre personnes gagnent 40 000 dinars. Le patron en gagne 400 000. La moyenne ? 112 000. Personne ici ne gagne ça.','ربعة يخلصو 40 000 دينار. الباطرون 400 000. المعدل؟ 112 000. حتى واحد ما يخلص هكذا.'],
    [78,48,3,'Une seule valeur très haute tire toute la moyenne vers elle.','قيمة وحدة عالية بزاف تجبد المعدل كامل لعندها.'],
    [69,50,2.4,'La médiane coupe le groupe en deux : la moitié gagne moins, la moitié gagne plus. Elle ne se laisse pas tirer.','الوسيط يقسم المجموعة على زوج: النص أقل، والنص أكثر. ما ينجبدش.']],
  k:['Augmente le salaire du patron jusqu’à ce que la moyenne soit le double de la médiane.','زيد في خلاص الباطرون حتى يولّي المعدل ضعف الوسيط.'],
  e:{t:'curseurs',c:[['Salaire du patron',40,500,10,60,' 000 DA']],vue:([p])=>{const m=(160+p)/5,y=v=>210-v/500*170;return barres([40,40,40,40,p],['Amine','Lila','Sofiane','Nour','Patron'],500,`<path d="M30 ${y(m)}h350" stroke="#de300f" stroke-width="4" stroke-dasharray="9 7"/><text x="34" y="${y(m)-8}" class="fort">moyenne ${nb(m)} 000</text>`)},
    dit:([p])=>{const m=(160+p)/5;return m>=80?[true,`Moyenne : ${nb(m)} 000 DA. Médiane : toujours 40 000. Quatre personnes sur cinq gagnent la moitié de « la moyenne ».`]:[false,`Moyenne : ${nb(m)} 000 DA. Médiane : 40 000. Continue.`]}},
  r:['Devant une moyenne, demande la médiane.','كي يعطوك المعدل، اسقسي على الوسيط.'],
  q:'Pourquoi la moyenne des salaires peut-elle mentir, et que demander à la place ?',a:'Une seule valeur très haute la tire vers le haut. Je demande la médiane, qui coupe le groupe en deux.'},
/*§*/
{c:[[28,48,2.8,'« Ventes par mois » n’est pas un titre, c’est une étiquette. Ton lecteur doit deviner ce qu’il faut voir.','«المبيعات في الشهر» ماشي عنوان. القاري لازم يخمّن واش يشوف.'],
    [69,50,2.6,'Écris la phrase que tu dirais à voix haute en montrant l’écran du doigt.','اكتب الجملة اللي تقولها كي تشير للشاشة بصبعك.'],
    [50,62,1.7,'Si tu as besoin de deux phrases, il te faut deux graphiques.','إذا تحتاج زوج جمل، لازملك زوج رسومات.']],
  k:['Choisis le titre qui dit ce que montre le graphique.','خيّر العنوان اللي يقول واش يبان في الرسم.'],
  e:{t:'choix',q:[{s:barres([62,60,64,61,96],['Janv.','Févr.','Mars','Avr.','Mai'],110),r:[['Mai dépasse les autres mois de moitié',1,'Oui. On le lit, on le voit, on passe à la suite.'],['Évolution des ventes de janvier à mai',0,'C’est vrai, mais ça ne dit pas quoi regarder.'],['De belles ventes cette année !',0,'Une opinion, pas une lecture. Et quatre mois sur cinq sont plats.']]},
    {s:barres([88,71,55,41,30],['Accueil','Produit','Panier','Adresse','Payé'],110),r:[['Le tunnel de conversion',0,'C’est le nom du graphique, pas ce qu’il montre.'],['Deux personnes sur trois partent avant de payer',1,'De 88 à 30 : c’est ça, l’information.'],['30 personnes ont payé',0,'Exact, mais on ne voit plus la chute.']]}]},
  r:['Un graphique, une phrase : celle que tu dirais à voix haute.','رسم واحد، جملة وحدة: اللي تقولها بصوت عالي.'],
  q:'Qu’est-ce qui fait un bon titre de graphique ?',a:'Une phrase qui dit ce qu’on doit voir, pas le nom des données.'},
/*§*/
{c:[[61,54,3.2,'98 et 100, c’est presque pareil. Mais si l’axe commence à 97, la deuxième barre paraît trois fois plus haute.','98 و 100 تقريبا كيف كيف. بصح إذا المحور يبدا من 97، العمود الثاني يبان ثلاث مرات كبير.'],
    [79,48,3.2,'On te montre ça tous les jours, dans les publicités et aux informations.','يوريوهالك كل يوم، في الإشهار وفي الأخبار.'],
    [69,50,2.4,'Des barres commencent à zéro. Toujours. Une barre, c’est une longueur.','العمود يبدا من الصفر. ديما. العمود هو طول.']],
  k:['Ce graphique triche. Ramène l’axe là où il doit commencer.','هاد الرسم يغش. رجّع المحور لبلاصتو.'],
  e:{t:'curseurs',c:[['L’axe commence à',0,97,1,97]],vue:([a])=>{const y=v=>210-(v-a)/(100-a)*165;return`<svg viewBox="0 0 400 240"><path d="M60 30v180h300" fill="none" stroke="#0d0d12" stroke-width="2"/><text x="50" y="215" text-anchor="end" class="fort">${a}</text><text x="50" y="50" text-anchor="end">100</text><rect x="100" y="${y(98)}" width="95" height="${210-y(98)}" rx="6" fill="#0d0d12"/><rect x="235" y="${y(100)}" width="95" height="${210-y(100)}" rx="6" fill="#de300f"/><text x="147" y="231" text-anchor="middle">Marque A : 98</text><text x="282" y="231" text-anchor="middle">Marque B : 100</text></svg>`},
    dit:([a])=>a===0?[true,'À zéro, on voit la vérité : elles se valent.']:[false,`Ici, B paraît ${((100-a)/(98-a)).toFixed(1).replace('.',',')} fois plus haute que A. En vrai, 1,02 fois.`]},
  r:['Des barres commencent à zéro, sinon elles mentent.','العمود يبدا من الصفر، ولا راه يكذب.'],
  q:'Que vérifies-tu en premier sur un graphique en barres ?',a:'Que l’axe commence à zéro : sinon de petites différences paraissent énormes.'},
/*§*/
{c:[[28,48,2.8,'Un tableau de bord se lit en cinq secondes, debout, entre deux clients.','طابلو يتقرا في خمس ثواني، واقف، بين زوج زباين.'],
    [69,50,2.6,'Chaque chiffre doit répondre à : qu’est-ce que je fais demain matin ?','كل رقم لازم يجاوب: واش ندير غدوة الصباح؟'],
    [50,62,1.7,'Le reste est peut-être intéressant. Mets-le ailleurs.','الباقي بالاك مليح. حطو في بلاصة أخرى.']],
  k:['Pour une petite boutique : tu gardes, ou tu enlèves ?','لحانوت صغير: تخلّيه ولا تنحّيه؟'],
  e:{t:'tri',g:['Je garde','J’enlève'],q:[['Commandes à expédier aujourd’hui',0,'Tu sais quoi faire en le lisant.'],['Nombre total de visites depuis 2021',1,'Il monte toujours. Il ne te dit rien pour demain.'],['Colis refusés cette semaine, contre la semaine d’avant',0,'Comparé, donc lisible : tu sais s’il faut appeler avant d’expédier.'],['Un camembert en 3D des couleurs vendues',1,'La 3D déforme les parts. Et tu ne décides rien avec.'],['Stock qui finit dans moins de dix jours',0,'Une alerte, une action : tu commandes.'],['Nombre d’abonnés Instagram',1,'Flatteur. Regarde plutôt les messages reçus.']],fin:'Trois chiffres, trois décisions. Ça tient sur un téléphone.'},
  r:['Un chiffre qui ne change rien demain matin n’a rien à faire là.','الرقم اللي ما يبدّل والو غدوة، ما عندو ما يدير هنا.'],
  q:'À quelle question un chiffre de tableau de bord doit-il répondre ?',a:'« Qu’est-ce que je fais demain matin ? »'},
/*§*/
{c:[[28,48,2.6,'Tu as payé une publicité. Est-ce qu’elle t’a rapporté, ou est-ce qu’elle t’a juste fait plaisir ?','خلصت إشهار. جابلك الدراهم، ولا غير فرّحك؟'],
    [64,53,3,'La marge, c’est ce qui reste sur une vente quand tout est payé, sauf la publicité.','المارج هو واش يبقى من البيعة كي تخلص كلش، من غير الإشهار.'],
    [79,48,3,'Marge fois ventes, moins publicité. Si c’est positif, tu continues. Sinon, tu changes l’annonce, pas l’espoir.','المارج ضرب المبيعات، ناقص الإشهار. إذا زايد، كمّل. إذا ناقص، بدّل الإعلان.']],
  k:['Calcule, puis décide.','احسب، ومن بعد قرّر.'],
  e:{t:'calcul',q:[{s:'Tu vends un sac 3 500 DA. Il te coûte 1 900 DA, l’emballage 100 DA. <b>Quelle est ta marge par vente ?</b>',r:1500,u:' DA',aide:'Prix de vente, moins le sac, moins l’emballage.',oui:'1 500 DA par sac livré.'},{s:'La publicité a coûté 12 000 DA et amené 20 ventes. <b>Combien de publicité par vente ?</b>',r:600,u:' DA',aide:'Divise la publicité par le nombre de ventes.',oui:'600 DA par vente, contre 1 500 de marge.'},{s:'<b>Combien te reste-t-il sur ces 20 ventes, publicité payée ?</b>',r:18000,u:' DA',aide:'Marge × 20, moins 12 000.',oui:'18 000 DA. Tu peux continuer, et surveiller ce coût par vente : au-dessus de 1 500, tu perds.'}]},
  r:['Marge × ventes − publicité. Puis tu décides.','المارج × المبيعات − الإشهار. ومن بعد قرّر.'],
  q:'Ta marge est de 1 500 DA par vente. À partir de quel coût de publicité par vente perds-tu de l’argent ?',a:'Au-dessus de 1 500 DA par vente : la publicité mange toute la marge.'},
];

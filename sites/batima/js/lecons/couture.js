const points=([t,l])=>{const m=t<=4.5?160-(t/4.5)*40:120-((t-4.5)/4.5)*36,p=l*17;let h='',b='';for(let x=30;x<380;x+=p){h+=`M${x} 94h${p*.8}L${x+p*.9} ${m}L${x+p} 94`;b+=`M${x} 146h${p*.8}L${x+p*.9} ${m}L${x+p} 146`}
  return`<svg viewBox="0 0 400 220"><rect x="20" y="96" width="360" height="23" fill="#b9a7f5"/><rect x="20" y="121" width="360" height="23" fill="#cfc3fa"/><path d="${b}" fill="none" stroke="#0d0d12" stroke-width="4" stroke-linejoin="round"/><path d="${h}" fill="none" stroke="#d3202a" stroke-width="4" stroke-linejoin="round"/><text x="24" y="70">fil du dessus</text><text x="24" y="182">fil de la canette</text></svg>`};
const patron=`<path d="M110 30H235q15 40 58 46L330 230H110z" fill="#fff" stroke="#0d0d12" stroke-width="3"/><path d="M110 18H245q13 40 58 46L344 242H110" fill="none" stroke="#0d0d12" stroke-width="2" stroke-dasharray="7 6"/><path d="M190 70v120M182 82l8-14 8 14M182 178l8 14 8-14" fill="none" stroke="#0d0d12" stroke-width="3"/><path d="M118 80h-22v90h22" fill="none" stroke="#0d0d12" stroke-width="3"/><path d="M118 74l-8 6 8 6M118 164l-8 6 8 6" fill="none" stroke="#0d0d12" stroke-width="3"/><path d="M306 128l16-4M309 138l16-4" stroke="#0d0d12" stroke-width="4"/><path d="M240 230l14-62 14 62" fill="none" stroke="#0d0d12" stroke-width="2.500"/>`;
export default[
{c:[[59,53,3.2,'Fil en haut, canette en bas. Les deux doivent se croiser au milieu du tissu, sans se voir.','الخيط من الفوق، والكانيت من التحت. لازم يتلاقاو في وسط القماش.'],
    [50,49,2.6,'Des boucles dessous ? La tension du dessus est trop faible. Le tissu fronce ? Elle est trop forte.','حلقات من التحت؟ التوتر تاع الفوق ضعيف. القماش يتكمش؟ قوي بزاف.'],
    [38,65,2.4,'Teste toujours sur une chute, avec le même tissu et le même fil.','ديما جرّب على طرف زايد، نفس القماش ونفس الخيط.']],
  k:['Règle la machine : les deux fils se croisent au milieu, avec un point moyen.','عدّل الماكينة: الخيوط يتلاقاو في الوسط، والغرزة متوسطة.'],
  e:{t:'curseurs',c:[['Tension',0,9,.5,1],['Longueur du point',1,5,.5,5,' mm']],vue:points,dit:([t,l])=>t<3.5?[false,'Le fil rouge pend sous le tissu : pas assez de tension.']:t>5.5?[false,'Le fil du dessous remonte : trop de tension, le tissu va froncer.']:l>3?[false,'Tension bonne. Le point est trop long : la couture tiendra mal.']:l<2?[false,'Tension bonne. Un point si court fragilise le tissu, et se découd mal.']:[true,'Les fils se croisent au milieu. Point de 2 à 3 mm : tu peux coudre.']},
  r:['Tension autour de 4 ou 5, point de 2 à 3 mm, et un essai sur une chute.','التوتر تقريبا 4 ولا 5، الغرزة 2 حتى 3 مم، وتجربة قبل.'],
  q:'Il y a des boucles de fil sous ton tissu. Que règles-tu ?',a:'La tension du fil du dessus : elle est trop faible. Je l’augmente, puis je teste sur une chute.'},
/*§*/
{c:[[50,49,1.8,'Un patron, c’est une carte. Il ne se lit pas, il se décode.','الباترون كي الخريطة. ما يتقراش، يتفك.'],
    [26,53,2.8,'La grande flèche suit le droit-fil : elle se pose parallèle à la lisière. Sinon, le vêtement vrille.','السهم الكبير يتبع خيط القماش: يتحط موازي للحاشية. ولا اللبسة تتعوّج.'],
    [76,52,3,'Les petits traits au bord sont des crans : ils se mettent face à face quand tu assembles.','الخطوط الصغار في الحاشية علامات: يتقابلو كي تجمع.']],
  k:['Touche le bon endroit sur le patron.','مسّ البلاصة الصحيحة في الباترون.'],
  e:{t:'zone',svg:patron,q:[['Où est la flèche du droit-fil ?',190,130,34,'Elle se pose parallèle à la lisière du tissu.'],['Où poser le pli du tissu ?',102,125,30,'Le crochet sur le bord dit : ici, tissu plié. Tu obtiens deux moitiés d’un coup.'],['Où sont les crans d’assemblage ?',315,131,28,'Ils tombent face à ceux de l’autre pièce.'],['Où est la pince ?',254,205,28,'On coud ce triangle pour donner du volume.'],['Où couper le tissu ?',180,242,20,'Sur les pointillés : la marge de couture est comprise. Vérifie toujours si ton patron l’inclut.',(x,y)=>x>96&&(y<27&&x<262||y>232||y>52&&x>294+(y-64)*.23)]]},
  r:['Droit-fil parallèle à la lisière, pli sur le crochet, cran contre cran.','السهم موازي للحاشية، الطيّة عند العلامة، وعلامة على علامة.'],
  q:'Que se passe-t-il si la flèche du droit-fil est posée de travers ?',a:'Le tissu est coupé en biais : le vêtement vrille et tombe mal.'},
/*§*/
{c:[[38,65,2.8,'Un bel ourlet, c’est un ourlet qu’on ne voit pas. Seul l’envers sait.','الأورلي المليح هو اللي ما يبانش. غير الداخل يعرف.'],
    [59,53,3.2,'L’aiguille attrape un ou deux fils du tissu, pas plus, puis elle voyage dans le repli.','الليبرة تشد خيط ولا زوج من القماش، ومن بعد تمشي داخل الطيّة.'],
    [92,45,2.2,'Ne tire pas. Un fil tendu dessine une ligne de petites bosses.','ما تجبدش. الخيط المزيّر يرسم خط تاع حفر صغار.']],
  k:['Règle ta main : on ne doit presque rien voir à l’endroit.','عدّل يدك: ما لازم يبان تقريبا والو من البرّا.'],
  e:{t:'curseurs',c:[['Tissu attrapé',.5,6,.5,5,' mm'],['Écart entre deux points',3,25,1,22,' mm']],vue:([p,e])=>{let s='';for(let x=30;x<372;x+=e*7)s+=`<path d="M${x} 150h${Math.max(1.5,p*6)}" stroke="#d3202a" stroke-width="${Math.max(1.6,p)}" stroke-linecap="round"/>`;return`<svg viewBox="0 0 400 220"><path d="M20 20h360v170q-60 ${e>14?18:2} -120 0t-120 0-120 0z" fill="#b9a7f5"/><path d="M20 150h360" stroke="#0d0d1222" stroke-width="2"/>${s}<text x="24" y="44">vu de l’endroit</text></svg>`},
    dit:([p,e])=>p>1.5?[false,'On voit chaque point depuis l’autre côté de la rue. Attrape moins de tissu.']:e>12?[false,'Invisible, mais l’ourlet bâille entre les points. Rapproche-les.']:e<6?[false,'Solide, mais tu vas y passer la nuit, et ça fait des petites bosses.']:[true,'Un ou deux fils, un point tous les centimètres environ. On ne voit rien.']},
  r:['Un ou deux fils attrapés, un point par centimètre, sans tirer.','خيط ولا زوج، غرزة في كل سنتيم، بلا ما تجبد.'],
  q:'Ton ourlet à la main se voit à l’endroit. Quelle est la première cause ?',a:'J’attrape trop de tissu : un ou deux fils suffisent, sans tirer.'},
/*§*/
{c:[[50,49,2.6,'Une fermeture fait peur parce qu’on veut aller vite. Elle se pose en cinq gestes calmes.','السنسلة تخوّف كي نحبو نروحو بالخف. تتحط بخمس حركات هادية.'],
    [59,53,3,'Monte le pied à fermeture : il passe tout près des dents sans les écraser.','ركّب الرجل تاع السنسلة: تفوت قريب من السنين.'],
    [38,65,2.4,'Arrivé au curseur, aiguille plantée, lève le pied, et fais-le passer derrière.','كي توصل للكرسور، خلّي الليبرة مغروسة، طلّع الرجل، وفوّتو من اللور.']],
  k:['Remets la pose dans l’ordre.','رتّب الخطوات.'],
  e:{t:'ordre',l:[['Coudre la couture au grand point, sur la longueur de la fermeture','Elle tiendra les bords bien droits, et tu la déferas à la fin.'],['Ouvrir la couture au fer','À plat, la fermeture se place toute seule.'],['Bâtir la fermeture à la main, dents sur la couture','Cinq minutes de fil à bâtir évitent une heure à découdre.'],['Piquer autour avec le pied à fermeture','Toujours de bas en haut, des deux côtés.'],['Découdre le grand point','Et la fermeture apparaît, droite.']],fin:'Cinq gestes, et elle glisse.'},
  r:['Grand point, fer, bâti, piqûre, on découd.','غرزة كبيرة، حديدة، تشلال، خياطة، ونحلّو.'],
  q:'Pourquoi coudre l’ouverture au grand point avant de poser la fermeture ?',a:'Pour tenir les deux bords droits pendant la pose. On défait ce point à la fin.'},
/*§*/
{c:[[8,40,2.4,'On mesure debout, avec les chaussures que la personne portera. Pas sur un cintre.','نقيسو واقف، بالصباط اللي يلبسو. ماشي فوق السانتر.'],
    [50,60,1.8,'Le tissu de l’ourlet s’ajoute à la longueur voulue. Il ne s’enlève pas.','القماش تاع الأورلي يتزاد على الطول. ما يتنقصش.'],
    [76,52,3,'Lave avant de couper, si le tissu n’a jamais été lavé. Le coton rétrécit.','اغسل قبل ما تقطع، إذا ما تغسلش من قبل. القطن يتكمّش.']],
  k:['Calcule avant de prendre les ciseaux.','احسب قبل ما ترفد المقص.'],
  e:{t:'calcul',q:[{s:'Longueur voulue : 76 cm. Ourlet : 4 cm de tissu replié. <b>À combien coupes-tu la jambe ?</b>',r:80,u:' cm',aide:'L’ourlet se replie : il faut le garder en plus.',oui:'80 cm. À 76, le pantalon finirait à 72.'},{s:'Une fois l’ancien ourlet défait, la jambe mesure 84 cm. <b>Combien enlèves-tu ?</b>',r:4,u:' cm',aide:'84 moins la longueur de coupe.',oui:'4 cm. Trace, vérifie, et coupe une seule jambe d’abord.'},{s:'Tu demandes 500 DA et tu mets 25 minutes. <b>Combien pour une heure ?</b>',r:1200,u:' DA',aide:'60 minutes, c’est 25 × 2,4.',oui:'1 200 DA de l’heure. Tu sais maintenant si ton prix est juste.'}]},
  r:['Longueur voulue + ourlet = là où tu coupes.','الطول المطلوب + الأورلي = وين تقطع.'],
  q:'Pantalon à 76 cm fini, ourlet de 4 cm : où coupes-tu ?',a:'À 80 cm : l’ourlet s’ajoute à la longueur voulue.'},
/*§*/
{c:[[92,45,2.2,'Une veste, c’est beaucoup de petites coutures simples. Aucune n’est difficile. C’est l’ordre qui compte.','الفيستا هي بزاف خياطات بسيطة. حتى وحدة ما هي صعيبة. الترتيب هو المهم.'],
    [26,53,2.6,'Fais-la d’abord en vieux drap. On appelle ça une toile : elle a le droit d’être laide.','ديرها الأولى في إيزار قديم. نسمّيوها toile: عادي تكون شينة.'],
    [50,49,2.4,'Repasse chaque couture dès qu’elle est cousue. C’est la moitié du résultat.','حدّد كل خياطة كي تكمّلها. هذا نص الخدمة.']],
  k:['Voici le plan de Sami pour sa première veste. Trouve ce qui va mal finir.','هذي خطة سامي. لقا واش رايح يخسر.'],
  e:{t:'trouve',quoi:'erreurs',x:['Je choisis un coton épais, facile à coudre.',['Je le coupe tout de suite, je laverai après.','Il rétrécira au premier lavage. On lave avant de couper.'],'Je pose le patron dans le droit-fil.',['Je saute la toile, ça fait gagner une journée.','Si l’épaule tombe mal, tu perds tout le tissu.'],'J’assemble les épaules avant les manches.',['Je repasserai tout à la fin.','Une fois montée, on ne peut plus aplatir les coutures.'],'Je fais les ourlets en dernier.'],bon:'Là, Sami a raison.',fin:'Laver, essayer en toile, repasser à chaque étape. Le reste, tu sais le coudre.'},
  r:['Laver, toile, repasser à chaque couture.','نغسلو، نجرّبو في toile، ونحدّدو بعد كل خياطة.'],
  q:'À quoi sert une toile avant de couper le vrai tissu ?',a:'À essayer et corriger la forme sur un vieux drap, sans risquer le bon tissu.'},
];

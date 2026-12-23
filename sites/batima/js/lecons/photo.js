/* Porte Photo. c = cartes [x,y,zoom,français,darija] ; k = consigne ; e = exercice ; r = à retenir ; q/a = question de rappel */
const visage=(x,y,s,g,d,o='')=>`<g transform="translate(${x} ${y}) scale(${s})"><clipPath id="tete"><ellipse rx="46" ry="60"/></clipPath><g clip-path="url(#tete)"><rect x="-50" y="-64" width="50" height="128" fill="${g}"/><rect width="50" y="-64" height="128" fill="${d}"/>${o}</g><path d="M-2 -8v22h8" fill="none" stroke="#0d0d12" stroke-width="3"/><path d="M-22 -12h12M12 -12h12M-12 34q12 8 24 0" stroke="#0d0d12" stroke-width="4" fill="none" stroke-linecap="round"/></g>`;
const gris=v=>{const n=Math.round(Math.max(0,Math.min(1,v))*255);return`rgb(${n},${Math.round(n*.97)},${Math.round(n*.94)})`};
export default[
{oeuf:true,ar:['بيضة، طابلة، لمبة. هذا ما تحتاج باش تفهم الضو.','اللمبة قدّام: البيضة تبان بلاطة. تشوف الشكل، ما تشوفش الحجم.','ديها للجنب: الظل يجي، والبيضة تولّي مدوّرة.','دوك طلّع اللمبة: الظل يهبط فوق الطابلة ويقصار.','في الجنب، شوية للفوق، 45 درجة: هذا ضو البورتري.','الوجه، في الأصل، بيضة عندها نيف.','دورك. لقاها.'],
  k:['Attrape la lampe. Trouve la lumière des portraitistes.','شد اللمبة. لقا ضو البورتري.'],
  r:['Sur le côté, un peu en hauteur, à 45 degrés.','في الجنب، شوية للفوق، 45 درجة.'],
  q:'Où placer une seule lampe pour qu’un visage ait du relief ?',a:'Sur le côté et un peu en hauteur, à 45 degrés environ.'},
/*§*/
{c:[[13,16,2.6,'Tu n’as pas de projecteur ? Tu as une fenêtre. C’est la même chose, en plus grand et gratuit.','ما عندكش بروجكتور؟ عندك طاقة. كيف كيف، كبيرة وباطل.'],
    [50,59,3,'Mets-toi de profil par rapport à elle, à un ou deux pas. Une joue claire, une joue plus sombre.','وقّف بالجنب مع الطاقة، على خطوة ولا زوج. خد ضاوي وخد مظلام شوية.'],
    [87,39,2.4,'Éteins la lampe du plafond. Deux lumières de couleurs différentes salissent la peau.','طفّي لمبة السقف. زوج ضوات بألوان مختلفة يخسرو البشرة.']],
  k:['Pose un visage, ou une tasse, à côté d’une fenêtre. Prends la photo.','حط وجه ولا فنجان حذا الطاقة. صوّر.'],
  e:{t:'photo',dit:m=>m.tout<.12?[false,'C’est très sombre. Rapproche-toi de la fenêtre.']:m.rapport<1.18?[false,`Les deux côtés ont presque la même lumière (rapport ${m.rapport.toFixed(1).replace('.',',')}). Tourne le sujet de profil par rapport à la fenêtre.`]:m.rapport>4.5?[false,'Un côté disparaît dans le noir. Recule d’un pas, ou pose une feuille blanche du côté sombre.']:[true,`Un côté est ${m.rapport.toFixed(1).replace('.',',')} fois plus clair que l’autre : il y a du relief.`],
    v:['La lumière vient d’un seul côté.','La lampe du plafond était éteinte.','On voit encore des détails dans la partie sombre.']},
  r:['De profil à la fenêtre, à un ou deux pas, plafond éteint.','بالجنب مع الطاقة، خطوة ولا زوج، والسقف طافي.'],
  q:'Pourquoi éteindre la lampe du plafond quand tu utilises la fenêtre ?',a:'Parce que deux lumières de couleurs différentes se mélangent sur la peau, et que le relief s’efface.'},
/*§*/
{c:[[50,45,1.5,'La fenêtre est derrière la personne : ton téléphone se règle sur la fenêtre, et le visage devient noir.','الطاقة من وراه: التيليفون يتبع الطاقة، والوجه يولّي كحل.'],
    [87,39,3,'Touche le visage sur l’écran. Tu dis au téléphone : c’est lui qui compte.','مسّ الوجه في الشاشة. راك تقول للتيليفون: هذا هو المهم.'],
    [50,59,2.6,'Puis monte un peu l’exposition. La fenêtre va brûler. Ce n’est pas grave, on ne regarde pas la fenêtre.','ومن بعد زيد شوية في الضو. الطاقة تولّي بيضا بزاف. ماشي مشكل، ما نشوفوش الطاقة.']],
  k:['Monte l’exposition jusqu’à lire le visage, sans l’effacer.','طلّع الضو حتى يبان الوجه، بلا ما يتمسح.'],
  e:{t:'curseurs',c:[['Exposition',-2,3,.1,-1]],vue:([v])=>{const k=Math.pow(2,v),f=.16*k,b=.75*k;return`<svg viewBox="0 0 400 240"><rect width="400" height="240" fill="${gris(f*.5)}"/><rect x="95" y="14" width="210" height="190" fill="${gris(b)}"/><path d="M200 14v190M95 108h210" stroke="${gris(f*.5)}" stroke-width="7"/><path d="M110 240q10-62 90-62t90 62z" fill="${gris(f*.55)}"/>${visage(200,118,1.12,gris(f*1.05),gris(f))}</svg>`},
    dit:([v])=>v<.7?[false,'Le visage est encore dans le noir.']:v>2.1?[false,'Trop : la peau devient blanche et les détails s’effacent.']:[true,'On lit le visage. La fenêtre a brûlé, et personne ne la regarde.']},
  r:['Touche le visage, puis monte l’exposition d’un cran ou deux.','مسّ الوجه، ومن بعد طلّع الضو درجة ولا زوج.'],
  q:'Contre une fenêtre, le visage est noir. Que fais-tu en premier ?',a:'Je touche le visage sur l’écran, puis je monte l’exposition d’un ou deux crans.'},
/*§*/
{c:[[13,16,2.4,'Une petite source fait des ombres dures. Une grande source fait des ombres douces.','ضو صغير يدير ظل قاسح. ضو كبير يدير ظل رطب.'],
    [50,59,3,'Le soleil est énorme, mais si loin qu’il devient un point. D’où les ombres nettes à midi.','الشمس كبيرة بزاف، بصح بعيدة، تولّي نقطة. على هذا الظل قاطع في نص النهار.'],
    [31,42,2,'Tends un drap blanc entre la lumière et la personne. Le drap devient la source. Plus il est près d’elle, plus il est grand pour elle.','حط إيزار بيض بين الضو والإنسان. الإيزار يولّي هو الضو. كل ما يقرب، يكبر.']],
  k:['Déplace le drap jusqu’à ce que l’ombre sur le mur soit douce.','حرّك الإيزار حتى يولّي الظل رطب.'],
  e:{t:'curseurs',c:[['Drap à',.3,3,.1,2.6,' m']],vue:([d])=>{const f=Math.max(.5,26/(d*1.9)),x=200-d*52;return`<svg viewBox="0 0 400 240"><defs><filter id="flou" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${f.toFixed(1)}"/></filter></defs><rect width="400" height="240" fill="#e9ecff"/><ellipse cx="318" cy="120" rx="42" ry="58" fill="#2450ff" opacity="${(.9-f/60).toFixed(2)}" filter="url(#flou)"/><ellipse cx="225" cy="120" rx="36" ry="48" fill="#fff" stroke="#0d0d12" stroke-width="3"/><path d="M${x} 30v180" stroke="#0d0d12" stroke-width="3"/><path d="M${x} 34q-9 44 0 88t0 84" fill="none" stroke="#2450ff" stroke-width="9" opacity=".5"/><circle cx="24" cy="120" r="13" fill="#0d0d12"/><path d="M38 116L${x} 40M38 124L${x} 200" stroke="#0d0d12" stroke-width="1.500" stroke-dasharray="4 6"/></svg>`},
    dit:([d])=>d>1.6?[false,'Le drap est loin : pour le visage, il reste petit, et l’ombre est nette.']:d>.8?[false,'Ça s’adoucit. Rapproche encore, juste en dehors du cadre.']:[true,'À moins de 80 centimètres, l’ombre n’a presque plus de bord.']},
  r:['Plus la source est grande et proche, plus l’ombre est douce.','كل ما يكون الضو كبير وقريب، الظل يولّي رطب.'],
  q:'Pour une ombre plus douce, tu rapproches ou tu éloignes le drap du visage ?',a:'Je le rapproche : vu du visage, il devient plus grand.'},
/*§*/
{c:[[50,59,3,'Un plat a un bon côté, comme un visage. Il dépend de sa forme, pas de ton goût.','الماكلة عندها جهة مليحة، كي الوجه. تتبع الشكل تاعها.'],
    [50,20,1.8,'Plat et décoré, comme une pizza ? Vu du dessus. Haut, comme un burger ? À sa hauteur.','بلاطة ومزوّقة كي البيتزا؟ من الفوق. عالية كي البرغر؟ في نفس المستوى.'],
    [13,16,2.4,'La lumière vient de derrière ou du côté, jamais de ton flash : c’est elle qui fait briller la sauce.','الضو يجي من وراه ولا من الجنب، ماشي من الفلاش: هو اللي يلمّع الصوص.']],
  k:['Associe chaque plat au bon angle.','كل ماكلة مع الزاوية تاعها.'],
  e:{t:'paires',p:[['Une pizza','Pile au-dessus','Tout est à plat : du dessus, on voit toute la garniture.'],['Un burger','À hauteur de table','Ses étages se voient de face.'],['Un bol de chorba','En plongée, à 45 degrés','On voit la surface et le bol.'],['Un verre de citronnade','À contre-jour, à sa hauteur','La lumière traverse et le liquide brille.']],fin:'Quatre plats, quatre angles. Regarde la forme avant de lever le téléphone.'},
  r:['Plat : du dessus. Haut : à sa hauteur. Creux : à 45 degrés.','بلاط: من الفوق. عالي: في مستواه. غارق: 45 درجة.'],
  q:'Sous quel angle photographier un burger ? Et une pizza ?',a:'Le burger à sa hauteur, pour voir les étages. La pizza du dessus, pour voir la garniture.'},
/*§*/
{c:[[50,59,2.8,'Tu sais tout ce qu’il faut. Une lumière de côté, un peu haute, douce, et rien d’allumé au plafond.','راك تعرف كلش. ضو من الجنب، شوية عالي، رطب، والسقف طافي.'],
    [87,39,2.6,'Recule d’un pas et zoome un peu : de trop près, le nez grossit.','ارجع خطوة وزوّم شوية: من قريب بزاف، النيف يكبر.'],
    [50,45,1.4,'Cale le téléphone sur des livres, lance le retardateur, et regarde juste au-dessus de l’objectif.','حط التيليفون فوق كتب، دير المينوتور، وشوف شوية فوق الكاميرا.']],
  k:['Fais ton portrait. Un seul, mais avec tout ce que tu as appris.','دير البورتري تاعك. واحد برك، بكل واش تعلمت.'],
  e:{t:'photo',face:true,dit:m=>m.tout<.1?[false,'Trop sombre pour lire ton visage. Rapproche la lumière.']:m.rapport<1.12?[false,'La lumière est trop égale des deux côtés. Déplace la lampe ou tourne-toi.']:m.rapport>5?[false,'Un côté se perd dans le noir. Rapproche une feuille blanche.']:[true,'Du relief, et on lit les deux côtés du visage. C’est ton portrait.'],
    v:['Une seule lumière, sur le côté et un peu en hauteur.','Le téléphone était posé, à un pas au moins.','Je pourrais montrer cette photo.']},
  r:['Une lumière, un pas de recul, un regard. C’est un portrait.','ضو واحد، خطوة للور، ونظرة. هذا بورتري.'],
  q:'Pourquoi reculer d’un pas et zoomer un peu pour un portrait ?',a:'Parce que de très près, le nez et le front grossissent par rapport au reste du visage.'},
];

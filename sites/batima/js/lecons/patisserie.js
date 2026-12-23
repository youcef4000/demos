import{el,$,$$}from'../exos.js';
export default[
{c:[[50,51,3,'Un sablé, c’est trois choses : du beurre, du sucre, de la farine. Tout est dans la proportion.','السابلي فيه ثلاث حوايج: زبدة، سكر، فرينة. كلش في القياس.'],
    [19,41,2.2,'Trop de beurre, il s’étale dans le four. Pas assez, il s’effrite avant ta bouche.','زبدة بزاف، يتمدد في الفور. شوية، يتفتت قبل ما توصل لفمك.'],
    [50,60,2.2,'Retiens un repère : pour 300 g de farine, 200 g de beurre et 100 g de sucre. Un, deux, trois.','احفظ: 300 غ فرينة، 200 زبدة، 100 سكر. واحد، زوج، ثلاثة.']],
  k:['Règle ta pâte pour 300 g de farine. Regarde ce qui sort du four.','عدّل العجينة على 300 غ فرينة. شوف واش يخرج من الفور.'],
  e:{t:'libre',faire(z,ok,rate){const v=el('<div class="exo sable"><div class="plaque-four"><svg viewBox="0 0 400 220" aria-hidden="true"><defs><radialGradient id="cuit" cx=".42" cy=".36"><stop offset="0" stop-color="#f7dca4"/><stop offset=".7" stop-color="#e9bd74"/><stop offset="1" stop-color="var(--bord,#c98a3c)"/></radialGradient></defs><g></g></svg></div><p class="reste" aria-live="polite"></p><label>Beurre <input type="range" min="60" max="340" step="10" value="300"><b></b></label><label>Farine <input type="range" min="120" max="480" step="10" value="180"><b></b></label></div>');z.append(v);const[b,f]=$$('input',v),[lb,lf]=$$('label b',v);
    const dess=()=>{const B=+b.value,F=+f.value;lb.textContent=B+' g';lf.textContent=F+' g';const r=F/B,s=Math.max(.72,Math.min(1.75,1+(1.5-r)*.62)),casse=r>1.75||F>345&&B<190,H=Math.max(5,17-(s-1)*17);
      $('g',v).innerHTML=[[85,68],[200,62],[315,68],[85,155],[200,158],[315,155]].map(([x,y],i)=>{const R=34*s;return`<g transform="translate(${x} ${y})"><ellipse cy="${H*.6}" rx="${R}" ry="${R*.62}" fill="#7a4316" opacity=".55"/><ellipse rx="${R}" ry="${R*.62}" fill="url(#cuit)" stroke="#b9772c" stroke-width="1.500"/>${s<1.2?`<path d="M${-R*.6} 0H${R*.6}M${-R*.45} ${-R*.26}H${R*.45}M${-R*.45} ${R*.26}H${R*.45}" stroke="#c98f45" stroke-width="2" opacity=".7"/>`:''}${casse?`<path d="M${-R*.9} ${-4+i%3*3}l${R*.5} 6 ${R*.3} -9 ${R*.5} 8 ${R*.5} -5" fill="none" stroke="#6b3a12" stroke-width="3"/>`:''}</g>`}).join('');
      v.style.setProperty('--bord',B+F<360?'#8a4a17':'#c98a3c');
      const bon=Math.abs(B-200)<=10&&Math.abs(F-300)<=20;$('.reste',v).textContent=bon?'100, 200, 300. Il tient, il fond, il est prêt.':B+F<360?'Trop de sucre pour si peu de pâte : ça brunit trop vite.':r<1.38?'Trop de beurre : les biscuits s’étalent.':r>1.68?'Trop de farine : la pâte craque.':B<190?'La proportion beurre et farine est bonne. Il en manque, par rapport au sucre.':'La proportion beurre et farine est bonne. Mais il n’y a plus assez de sucre.';if(bon)ok()};
    b.oninput=f.oninput=dess;dess()}},
  r:['Un, deux, trois : une part de sucre, deux de beurre, trois de farine.','واحد، زوج، ثلاثة: سكر، زبدة، فرينة.'],
  q:'Pour 300 g de farine, combien de beurre et de sucre dans un sablé ?',a:'200 g de beurre et 100 g de sucre : trois, deux, un.'},
/*§*/
{c:[[50,60,2.2,'Quand tu mélanges, la farine devient élastique. La pâte se rétracte, comme un élastique.','كي تخلّط، الفرينة تولّي تتجبّد. العجينة ترجع كي اللاستيك.'],
    [50,51,2.8,'Au froid, l’élastique se détend et le beurre durcit. Le biscuit garde sa forme.','في البارد، اللاستيك يرخى والزبدة تقساح. البيسكوي يحافظ على شكلو.'],
    [95,40,2,'Une heure au frigo. Pas dix minutes « parce que ça a l’air bon ».','ساعة في الفريجيدار. ماشي عشر دقايق.']],
  k:['Choisis le repos de la pâte et regarde les biscuits cuits.','خيّر وقت الراحة وشوف البيسكوي.'],
  e:{t:'curseurs',c:[['Repos au froid',0,180,10,0,' min']],vue:([m])=>{const f=Math.max(0,1-m/60);let s='';for(let i=0;i<3;i++){const x=80+i*120,r=38+f*24,k=f*9;s+=`<path d="${Array.from({length:40},(_,j)=>{const a=j/40*Math.PI*2,q=r+Math.sin(a*3+i)*k+Math.cos(a*5+i*2)*k*.6;return`${j?'L':'M'}${(x+Math.cos(a)*q).toFixed(1)} ${(110+Math.sin(a)*q*.92).toFixed(1)}`}).join('')}z" fill="#f58fac" stroke="#0d0d12" stroke-width="3"/>`}return`<svg viewBox="0 0 400 220"><rect x="10" y="20" width="380" height="180" rx="18" fill="#dcdfe4"/>${s}<g fill="none" stroke="#0d0d12" stroke-dasharray="4 6">${[80,200,320].map(x=>`<circle cx="${x}" cy="110" r="38"/>`).join('')}</g></svg>`},
    dit:([m])=>m<50?[false,'Ils s’étalent et se déforment. Le beurre a fondu avant que la pâte prenne.']:m>150?[true,'Parfait aussi. Tu peux même la laisser une nuit, bien filmée.']:[true,'Bien ronds, bien nets : la pâte a eu le temps de se calmer.']},
  r:['Une heure au froid : la pâte se détend, le beurre durcit.','ساعة في البارد: العجينة ترتاح، والزبدة تقساح.'],
  q:'Pourquoi laisser reposer la pâte au froid ?',a:'Pour qu’elle perde son élasticité et que le beurre durcisse : les biscuits gardent leur forme.'},
/*§*/
{c:[[95,40,2.4,'Ton four affiche 180. À l’intérieur, il fait peut-être 165. Personne ne te l’a dit.','الفور يكتب 180. في الداخل بالاك 165. حتى واحد ما قالك.'],
    [50,24,2,'Un petit thermomètre de four posé sur la grille te dit la vérité.','تيرمومتر صغير فوق الڨريّة يقولك الصح.'],
    [50,51,2.8,'Et préchauffe vraiment : quinze à vingt minutes, porte fermée.','وسخّن بالصح: 15 حتى 20 دقيقة، والباب مسكّر.']],
  k:['Apprends à corriger ton four.','تعلّم تصحّح الفور تاعك.'],
  e:{t:'calcul',q:[{s:'Le bouton est sur 180. Le thermomètre lit 165. <b>De combien ton four se trompe-t-il ?</b>',r:15,u:' °C',aide:'180 moins 165.',oui:'15 degrés de moins que ce qu’il affiche.'},{s:'Ta recette demande 180 pour de vrai. <b>Sur combien mets-tu le bouton ?</b>',r:195,tol:0,u:' °C',aide:'Ajoute ce qui manque.',oui:'195. Puis relis le thermomètre au bout de dix minutes.'},{s:'La recette donne 180 en chaleur statique. Ton four est ventilé : on baisse en général de 20. <b>Quelle température réelle vises-tu ?</b>',r:160,u:' °C',aide:'180 moins 20.',oui:'160 : l’air qui bouge cuit plus vite.'}]},
  r:['Mesure ton four une fois, note l’écart, et corrige toujours.','قيس الفور مرة، اكتب الفرق، وصحّح ديما.'],
  q:'Ton four chauffe 15 degrés de moins que ce qu’il affiche. Pour 180, tu règles sur combien ?',a:'195, puis je vérifie au thermomètre.'},
/*§*/
{c:[[19,41,2.2,'Une crème pâtissière tourne quand on verse trop vite du lait chaud sur les œufs. Ils cuisent, et ça fait des grains.','الكريمة تخسر كي نصبّو الحليب سخون بالخف على البيض. يطيب ويدير حبوب.'],
    [50,60,2.2,'Alors on réchauffe les œufs doucement : une petite louche de lait d’abord, en fouettant.','على هذا نسخّنو البيض بشوية: مغرفة صغيرة تاع حليب، ونخلّطو.'],
    [50,51,2.4,'Puis tout retourne dans la casserole, et on fouette jusqu’à la première bulle, plus une minute.','ومن بعد كلش يرجع للكسرونة، ونخلّطو حتى أول فقاعة، وزيد دقيقة.']],
  k:['Remets la recette dans l’ordre.','رتّب الوصفة.'],
  e:{t:'ordre',l:[['Chauffer le lait avec la vanille','Jusqu’au frémissement, pas plus.'],['Fouetter les jaunes avec le sucre','Tout de suite : le sucre posé sur les jaunes les « brûle ».'],['Ajouter la fécule','Elle empêchera les œufs de faire des grains.'],['Verser une petite louche de lait chaud en fouettant','On réchauffe les œufs sans les cuire.'],['Tout remettre dans la casserole, sans arrêter de fouetter','Première bulle, puis une minute.'],['Filmer au contact et mettre au froid','Le film touche la crème : pas de peau.']],fin:'Lisse, brillante, sans grains.'},
  r:['Une petite louche d’abord, puis tout, et une minute après la première bulle.','مغرفة صغيرة الأولى، ومن بعد كلش، ودقيقة بعد أول فقاعة.'],
  q:'Comment éviter que les œufs fassent des grains dans la crème pâtissière ?',a:'Je verse d’abord une petite louche de lait chaud en fouettant, pour les réchauffer doucement.'},
/*§*/
{c:[[50,24,2,'Un bon parfum se devine, il ne s’annonce pas. L’eau de fleur d’oranger, surtout.','الريحة المليحة نحسّوها، ما تصرّخش. ماء الزهر خاصة.'],
    [50,60,2.2,'Commence bas. Tu peux toujours ajouter. Tu ne peux jamais enlever.','ابدا بشوية. تقدر تزيد ديما. ما تقدرش تنقّص.'],
    [50,51,2.8,'Goûte froid : le chaud fait paraître le parfum plus fort.','ذوق بارد: السخون يبيّن الريحة أقوى.']],
  k:['Parfume 500 g de crème : on doit sentir la fleur, pas le savon.','عطّر 500 غ كريمة: نحسّو بالزهر، ماشي بالصابون.'],
  e:{t:'curseurs',c:[['Fleur d’oranger',0,60,5,60,' ml'],['Zeste de citron',0,3,.5,0,' citron']],vue:([f,z])=>{const b=(x,h,c,n)=>`<rect x="${x}" y="${190-h}" width="70" height="${h}" rx="10" fill="${c}"/><text x="${x+35}" y="212" text-anchor="middle">${n}</text>`;return`<svg viewBox="0 0 400 224"><path d="M30 190h340" stroke="#0d0d12" stroke-width="2"/><path d="M30 90h340" stroke="#0d0d12" stroke-dasharray="5 6"/><text x="368" y="82" text-anchor="end">trop fort au-dessus</text>${b(60,Math.min(150,Math.max(3,f*4)),'#f58fac','fleur')}${b(165,Math.min(150,Math.max(3,z*62)),'#ffc914','citron')}${b(270,62,'#0d0d12','crème')}</svg>`},
    dit:([f,z])=>f>25?[false,'On mange du savon. Redescends nettement.']:f<10?[false,'On ne sent presque plus la fleur.']:z<.5?[false,'La fleur est bien. Un peu de zeste la réveillerait.']:z>1.5?[false,'Le citron a pris toute la place.']:[true,'Entre une et deux cuillères à soupe, et un zeste. On devine, on en reprend.']},
  r:['Une cuillère à soupe pour 500 g, goûter froid, puis ajouter.','مغرفة كبيرة على 500 غ، ذوق بارد، ومن بعد زيد.'],
  q:'Pourquoi commencer avec très peu de fleur d’oranger ?',a:'Parce qu’on peut toujours en ajouter, jamais en enlever. Et on goûte la préparation froide.'},
/*§*/
{c:[[50,51,2.8,'Tu vends une boîte 800 dinars. Tu crois gagner 800. Tu gagnes ce qui reste.','تبيع علبة بـ 800 دينار. تظن ربحت 800. راك ربحت واش يبقى.'],
    [50,60,2.2,'Compte la matière, la boîte, le gaz. Et ton temps, même si personne ne te paie encore.','احسب السلعة، العلبة، الغاز. ووقتك، حتى إذا ما يخلصك حتى واحد.'],
    [50,24,2,'Ton prix n’est pas celui de ta voisine. C’est ton coût, plus ce que tu veux gagner.','السومة تاعك ماشي تاع جارتك. هي التكلفة، زايد واش حاب تربح.']],
  k:['Fais tes comptes pour douze boîtes. Les montants sont un exemple.','احسب على 12 علبة. الأرقام مثال.'],
  e:{t:'calcul',q:[{s:'Matières pour 12 boîtes : 3 000 DA. Boîtes en carton : 840 DA. Gaz : 360 DA. <b>Combien te coûte une boîte ?</b>',r:350,u:' DA',aide:'Additionne, puis divise par 12.',oui:'350 DA avant ton temps.'},{s:'Tu y passes 4 heures et tu veux gagner 600 DA de l’heure. <b>Combien de temps de travail par boîte, en dinars ?</b>',r:200,u:' DA',aide:'4 × 600, divisé par 12.',oui:'200 DA par boîte : ton coût réel est de 550.'},{s:'Tu vends 800 DA. <b>Combien reste-t-il par boîte, ton temps payé ?</b>',r:250,u:' DA',aide:'800 moins 550.',oui:'250 DA pour les imprévus et la suite. À 550, tu travaillerais sans rien mettre de côté.'}]},
  r:['Matière + boîte + gaz + ton temps. Puis ta marge.','السلعة + العلبة + الغاز + وقتك. ومن بعد الربح.'],
  q:'Quelles quatre choses composent le coût réel d’une boîte de gâteaux ?',a:'Les matières, l’emballage, le gaz ou l’électricité, et ton temps.'},
];

/* Les six leçons ouvertes : regarder (la caméra se promène dans la maquette), faire, retenir. */
import{Oeuf,bonneLumiere,conseil,NARRATION}from'./oeuf.js';
import{nb,da}from'./immeuble.js';
const el=(h)=>{const d=document.createElement('div');d.innerHTML=h.trim();return d.firstElementChild};
const $=(s,r)=>r.querySelector(s),$$=(s,r)=>[...r.querySelectorAll(s)];

export const LECONS={
photo:{
  oeuf:true,
  ar:['بيضة، طابلة، لمبة. هذا ما تحتاج باش تفهم الضو.','اللمبة قدّام: البيضة تبان بلاطة. تشوف الشكل، ما تشوفش الحجم.','ديها للجنب: الظل يجي، والبيضة تولّي مدوّرة.','دوك طلّع اللمبة: الظل يهبط فوق الطابلة ويقصار.','في الجنب، شوية للفوق، 45 درجة: هذا ضو البورتري.','الوجه، في الأصل، بيضة عندها نيف.','دورك. لقاها.'],
  consigne:['Attrape la lampe. Trouve la lumière des portraitistes.','شد اللمبة. لقا ضو البورتري.'],
  retiens:['Sur le côté, un peu en hauteur, à 45 degrés.','في الجنب، شوية للفوق، 45 درجة.'],
  question:'Où placer une seule lampe pour qu’un visage ait du relief ?',reponse:'Sur le côté et un peu en hauteur, à 45 degrés environ.'},
analyse:{
  cartes:[{x:52,y:36,z:1.9,t:['Une boutique en ligne, c’est un tuyau. Des visites entrent, de l’argent sort.','الحانوت في الأنترنت كي التيّو: الزيارات تدخل، والدراهم تخرج.']},
    {x:48,y:63,z:2.9,t:['Entre les deux, il y a des trous : ceux qui n’ajoutent rien au panier, ceux qui ne commandent pas, les colis refusés.','بيناتهم كاين ثقاب: ناس ما تزيد والو للسلة، ناس ما تكومونديش، وكوليات مرفوضة.']},
    {x:58,y:82,z:2.5,t:['Le plus gros trou n’est pas toujours le premier à boucher. Regarde ce que rapporte un seul point gagné.','ماشي ديما تسقّم الثقب الكبير الأول. شوف واش تجيبلك نقطة وحدة زايدة.']}],
  consigne:['Tu as deux points à gagner, pas un de plus. Dépasse 280 000 DA.','عندك زوج نقاط برك. فوت 280 000 دج.'],
  retiens:['Un point gagné sur un petit pourcentage vaut bien plus qu’un point gagné sur un grand.','نقطة زايدة على نسبة صغيرة تسوى كثر من نقطة على نسبة كبيرة.'],
  question:'Passer de 6 à 8 % d’ajouts au panier, ou de 60 à 62 % de colis livrés : que choisir ?',reponse:'Le panier : un tiers de ventes en plus, contre 3 % pour la livraison.',
  faire(z,ok){const B=[6,50,60],P=[0,0,0],N=['Ajoutent au panier','Passent commande','Colis acceptés'];
    const v=el(`<div class="exo tuyau"><p class="total"><span>Ce mois-ci, il reste</span><strong></strong></p><ol></ol><p class="reste" aria-live="polite"></p></div>`);z.append(v);
    const calc=()=>B.reduce((a,b,i)=>a*(b+P[i])/100,10000)*1200;
    const dess=()=>{const t=calc(),r=2-P[0]-P[1]-P[2];$('strong',v).textContent=da(t);v.style.setProperty('--n',Math.min(1,t/290000));
      $('ol',v).innerHTML=`<li><span>Visites</span><i style="--w:100%"></i><b>10 000</b></li>`+N.map((n,i)=>`<li><span>${n}</span><i style="--w:${B[i]+P[i]}%"></i><b>${B[i]+P[i]} %</b><span class="pas"><button type="button" data-i="${i}" data-d="-1" aria-label="Retirer un point : ${n}" ${P[i]?'':'disabled'}>−</button><button type="button" data-i="${i}" data-d="1" aria-label="Ajouter un point : ${n}" ${r?'':'disabled'}>+</button></span></li>`).join('');
      $('.reste',v).textContent=t>280000?'Voilà. Deux points au bon endroit : un tiers d’argent en plus.':r?`Il te reste ${r} point${r>1?'s':''} à placer.`:'Tes deux points sont placés, mais le total bouge à peine. Retire-les et essaie ailleurs.';if(t>280000)ok()};
    v.onclick=e=>{const b=e.target.closest('[data-i]');if(!b)return;P[b.dataset.i]+=+b.dataset.d;dess()};dess()}},
agents:{
  cartes:[{x:50,y:72,z:2,t:['Ces robots font exactement ce qu’on leur écrit. Rien de plus.','هاد الروبوات يديرو بالضبط واش تكتبلهم. ما يزيدو والو.']},
    {x:50,y:58,z:2.9,t:['« Réponds au client. » Lequel ? Sur quel ton ? En combien de lignes ? Quand tu ne le dis pas, le robot invente.','«جاوب الزبون». شكون؟ كيفاش؟ شحال من سطر؟ كي ما تقولهاش، الروبو يخترع.']},
    {x:50,y:34,z:2.2,t:['Un bon brief tient en quatre cartes : le contexte, un exemple, la forme, la limite.','بريف مليح فيه ربعة كوارط: السياق، مثال، الشكل، والحد.']}],
  consigne:['Compose le brief. Deux cartes ne servent à rien : laisse-les.','ركّب البريف. كاين زوج كوارط ما يصلحو لوالو: خلّيهم.'],
  retiens:['Contexte, exemple, forme, limite. Sans limite, l’IA promet à ta place.','السياق، المثال، الشكل، الحد. بلا حد، الـIA توعد في بلاصتك.'],
  question:'Quelles sont les quatre cartes d’un bon brief ?',reponse:'Le contexte, un exemple, la forme, la limite.',
  faire(z,ok){const C=[['ctx','Contexte','Colis de Nadia bloqué à Blida, livré jeudi.'],['wow','Sois génial','Réponds comme le meilleur expert du monde.'],['ex','Exemple','« Bonjour Karim, ton colis arrive demain. »'],['fo','Forme','Trois phrases courtes.'],['urg','C’est urgent','VITE, TRÈS IMPORTANT !!!'],['li','Limite','Ne promets aucune remise.']],on={};
    const v=el(`<div class="exo brief"><div class="cartes">${C.map(([k,n,t])=>`<button type="button" data-k="${k}" aria-pressed="false"><b>${n}</b><span>${t}</span></button>`).join('')}</div><figure><figcaption>Ce que l’IA répond (réponses écrites d’avance)</figcaption><blockquote></blockquote><p class="reste" aria-live="polite"></p></figure></div>`);z.append(v);
    const dess=()=>{const l=[];l.push(on.ex?`Bonjour${on.ctx?' Nadia':''},`:'Cher client, chère cliente,');
      if(!on.fo)l.push('Nous vous remercions pour votre message et tenons à vous assurer que votre satisfaction est notre priorité absolue.');
      l.push(on.ctx?(on.ex?'ton colis est resté bloqué à Blida. Il arrive jeudi.':'votre colis est resté bloqué à Blida. Il sera livré jeudi.'):(on.ex?'ton colis a du retard. On regarde ce qui se passe.':'votre colis a pris du retard pour des raisons indépendantes de notre volonté.'));
      if(!on.li)l.push('<mark>Pour nous excuser, nous vous offrons 50 % sur votre prochaine commande.</mark>');
      if(!on.fo)l.push('N’hésitez pas à revenir vers nous pour toute question. Nous restons à votre entière disposition.');else l.push(on.ex?'Désolé pour l’attente.':'Veuillez nous excuser pour l’attente.');
      if(!on.fo)l[2]=l[2][0].toUpperCase()+l[2].slice(1);$('blockquote',v).innerHTML=l[0]+(on.fo?' ':'<br>')+l.slice(1).join(' ');const bons=['ctx','ex','fo','li'].filter(k=>on[k]).length,mauvais=on.wow||on.urg;
      $('.reste',v).textContent=bons===4&&!mauvais?'Clair, court, vrai. Tu peux l’envoyer.':mauvais?'« Sois génial » et « c’est urgent » ne changent pas un mot. Retire-les.':!on.li?'L’IA vient d’offrir 50 % à ta place. Tu avais dit oui ?':`Encore ${4-bons} carte${4-bons>1?'s':''} utile${4-bons>1?'s':''}.`;
      if(bons===4&&!mauvais)ok()};
    v.onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;on[k]=!on[k];b.setAttribute('aria-pressed',!!on[k]);dess()};dess()}},
psy:{
  cartes:[{x:27,y:33,z:2.8,t:['Dans ta tête, les faits et les histoires arrivent emmêlés.','في راسك، الصح والحكايات يجيو مخلّطين.']},
    {x:50,y:74,z:1.8,t:['Un fait, une caméra aurait pu le filmer.','الصح: كاميرا كانت تقدر تصوّرو.']},
    {x:58,y:38,z:2.2,t:['Le reste, c’est ta tête qui complète. Elle essaie de t’aider. Tu peux juste la regarder faire.','الباقي، راسك هو اللي يكمّلو. راهو يحاوس يعاونك. تقدر غير تشوفو كي يخدم.']}],
  consigne:['Une caméra l’aurait filmé, ou c’est ta tête qui l’ajoute ?','كاميرا كانت تصوّرها، ولا راسك زادها؟'],
  retiens:['Demande-toi : est-ce qu’une caméra l’aurait filmé ?','سقسي روحك: كاميرا كانت تقدر تصوّر هاد الشي؟'],
  question:'Comment reconnaître un fait d’une histoire que ta tête ajoute ?',reponse:'Une caméra aurait pu filmer le fait. L’histoire, non.',
  faire(z,ok){const Q=[['Mon message est resté sans réponse depuis hier.',1,'Oui. On le voit sur l’écran.'],['Elle m’en veut.',0,'Personne ne l’a dit. C’est une histoire possible parmi d’autres.'],['J’ai eu 9 à l’examen.',1,'Oui. C’est écrit sur la copie.'],['Je suis nul.',0,'Une note parle d’une copie, pas de toi.'],['Mon chef a dit : « On en reparle lundi. »',1,'Oui. Ce sont ses mots exacts.'],['Il va me virer.',0,'Ça, c’est lundi vu depuis la peur. On n’y est pas.']];let i=0;
    const v=el('<div class="exo tri"><div class="paquet"></div><div class="deux"><button type="button" data-r="1">La caméra l’a filmé</button><button type="button" data-r="0">Ma tête l’ajoute</button></div><p class="reste" aria-live="polite"></p></div>');z.append(v);
    const dess=()=>{$('.paquet',v).innerHTML=Q.slice(i,i+3).map((q,j)=>`<p style="--j:${j}" ${j?'aria-hidden="true"':''}>${j?'':q[0]}</p>`).reverse().join('')||'<p class="fini">Six phrases, six fils séparés.</p>'};
    v.onclick=e=>{const b=e.target.closest('[data-r]');if(!b||i>=Q.length)return;const juste=+b.dataset.r===Q[i][1];$('.reste',v).textContent=juste?Q[i][2]:Q[i][1]?Q[i][2].replace('Oui.','Si.'):'Regarde encore. '+Q[i][2];if(juste){const c=$('.paquet p:last-child',v);c.classList.add(+b.dataset.r?'gauche':'droite');i++;setTimeout(()=>{dess();if(i>=Q.length){$$('button',v).forEach(x=>x.disabled=true);ok()}},260)}else{const c=$('.paquet p:last-child',v);c.classList.remove('non');void c.offsetWidth;c.classList.add('non')}};dess()}},
patisserie:{
  cartes:[{x:39,y:63,z:3,t:['Oublie la recette. Retiens trois chiffres : un, deux, trois.','انسى الروسيتة. احفظ ثلاث أرقام: واحد، زوج، ثلاثة.']},
    {x:50,y:69,z:2.6,t:['Un de sucre, deux de beurre, trois de farine. En poids, sur une balance.','واحد سكر، زوج زبدة، ثلاثة فرينة. بالميزان.']},
    {x:63,y:69,z:3.3,t:['Trop de beurre, ça s’étale. Trop de farine, ça casse. Trop de sucre, ça brunit avant de cuire.','بزاف زبدة، يتوسّع. بزاف فرينة، يتكسّر. بزاف سكر، يحمار قبل ما يطيب.']}],
  consigne:['Le sucre est pesé : 100 g. Trouve le beurre et la farine.','السكر موزون: 100 غ. لقا الزبدة والفرينة.'],
  retiens:['Un de sucre, deux de beurre, trois de farine.','واحد سكر، زوج زبدة، ثلاثة فرينة.'],
  question:'Pour 80 g de sucre, combien de beurre et de farine dans un sablé ?',reponse:'160 g de beurre et 240 g de farine : un, deux, trois.',
  faire(z,ok){const v=el('<div class="exo sable"><div class="plaque-four"><svg viewBox="0 0 400 220" aria-hidden="true"><defs><radialGradient id="cuit" cx=".42" cy=".36"><stop offset="0" stop-color="#f7dca4"/><stop offset=".7" stop-color="#e9bd74"/><stop offset="1" stop-color="var(--bord,#c98a3c)"/></radialGradient></defs><g></g></svg></div><p class="reste" aria-live="polite"></p><label>Beurre <input type="range" min="60" max="340" step="10" value="300"><b></b></label><label>Farine <input type="range" min="120" max="480" step="10" value="180"><b></b></label></div>');z.append(v);const[b,f]=$$('input',v),[lb,lf]=$$('label b',v);
    const dess=()=>{const B=+b.value,F=+f.value;lb.textContent=B+' g';lf.textContent=F+' g';const r=F/B,s=Math.max(.72,Math.min(1.75,1+(1.5-r)*.62)),casse=r>1.75||F>345&&B<190,H=Math.max(5,17-(s-1)*17);
      $('g',v).innerHTML=[[85,68],[200,62],[315,68],[85,155],[200,158],[315,155]].map(([x,y],i)=>{const R=34*s;return`<g transform="translate(${x} ${y})"><ellipse cy="${H*.6}" rx="${R}" ry="${R*.62}" fill="#7a4316" opacity=".55"/><ellipse rx="${R}" ry="${R*.62}" fill="url(#cuit)" stroke="#b9772c" stroke-width="1.500"/>${s<1.2?`<path d="M${-R*.6} 0H${R*.6}M${-R*.45} ${-R*.26}H${R*.45}M${-R*.45} ${R*.26}H${R*.45}" stroke="#c98f45" stroke-width="2" opacity=".7"/>`:''}${casse?`<path d="M${-R*.9} ${-4+i%3*3}l${R*.5} 6 ${R*.3} -9 ${R*.5} 8 ${R*.5} -5" fill="none" stroke="#6b3a12" stroke-width="3"/>`:''}</g>`}).join('');
      v.style.setProperty('--bord',B+F<360?'#8a4a17':'#c98a3c');
      const bon=Math.abs(B-200)<=10&&Math.abs(F-300)<=20;$('.reste',v).textContent=bon?'100, 200, 300. Il tient, il fond, il est prêt.':B+F<360?'Trop de sucre pour si peu de pâte : ça brunit trop vite.':r<1.38?'Trop de beurre : les biscuits s’étalent.':r>1.68?'Trop de farine : la pâte craque.':B<190?'La proportion beurre et farine est bonne. Il en manque, par rapport au sucre.':'La proportion beurre et farine est bonne. Mais il n’y a plus assez de sucre.';if(bon)ok()};
    b.oninput=f.oninput=dess;dess()}},
solaire:{
  cartes:[{x:73,y:66,z:2.3,t:['Ton frigo consomme à peu près 1 000 wattheures par jour.','الثلاجة تاعك تاكل تقريبا 1000 واط ساعة في النهار.']},
    {x:44,y:66,z:3,t:['Un panneau de 400 watts ne donne 400 watts qu’en plein soleil : à Alger, environ cinq heures par jour en moyenne sur l’année.','بانو تاع 400 واط ما يعطي 400 غير في عز الشمس: في الجزائر العاصمة، تقريبا خمس سوايع في النهار.']},
    {x:35,y:62,z:2.8,t:['Et il en perd en route : la chaleur, les câbles, la batterie. Garde les trois quarts.','ويضيع شوية في الطريق: السخانة، الخيوط، الباتري. احسب ثلاث ارباع برك.']}],
  consigne:['Choisis ce que tu veux alimenter, puis pose juste assez de panneaux.','خيّر واش تحب تشعل، ومن بعد حط العدد اللي يكفي.'],
  retiens:['Puissance × heures de plein soleil × trois quarts. Puis tu divises ton besoin par ce chiffre.','القوة × سوايع الشمس × ثلاث ارباع. ومن بعد قسّم واش تحتاج على هاد الرقم.'],
  question:'Que produit un panneau de 400 W avec cinq heures de plein soleil ?',reponse:'Environ 1 500 Wh : 400 × 5 × ¾.',
  faire(z,ok){const A=[['Frigo',1000,1],['Six ampoules LED, 5 h',270,1],['Box internet, 24 h',240,1],['Télé, 4 h',320,1],['Ventilateur, 8 h',400],['Climatiseur, 6 h',6000]],on=A.map(a=>!!a[2]);let n=0,h=5;
    const v=el(`<div class="exo soleil"><div class="ville"><button type="button" data-h="5" aria-pressed="true">Alger, 5 h</button><button type="button" data-h="6" aria-pressed="false">Ghardaïa, 6 h</button></div><div class="appareils">${A.map((a,i)=>`<button type="button" data-a="${i}" aria-pressed="${on[i]}">${a[0]}<b>${nb(a[1])} Wh</b></button>`).join('')}</div><div class="toits"><div class="panneaux"></div><span class="pas"><button type="button" data-p="-1" aria-label="Retirer un panneau">−</button><button type="button" data-p="1" aria-label="Ajouter un panneau">+</button></span></div><div class="jauges"><p><span>Besoin</span><i class="b"></i><b></b></p><p><span>Soleil</span><i class="s"></i><b></b></p></div><p class="reste" aria-live="polite"></p></div>`);z.append(v);
    const dess=()=>{const B=A.reduce((s,a,i)=>s+(on[i]?a[1]:0),0),u=400*h*.75,S=n*u,m=Math.max(B,S,1);$('.panneaux',v).innerHTML=Array(n).fill('<i></i>').join('')||'<em>Aucun panneau</em>';
      $('.b',v).style.width=B/m*100+'%';$('.s',v).style.width=S/m*100+'%';const[bb,bs]=$$('.jauges b',v);bb.textContent=nb(B)+' Wh';bs.textContent=nb(S)+' Wh';
      const juste=B>0&&n===Math.ceil(B/u);$('.reste',v).textContent=!B?'Choisis au moins un appareil.':juste&&n?(on[5]?'Ça tient. Et tu vois ce que coûte un climatiseur.':`Ça tient jusqu’au matin avec ${n} panneau${n>1?'x':''}.`):S<B?`Il manque ${nb(B-S)} Wh : ${n?'la lumière s’éteint avant le matin':'pose un premier panneau'}.`:'C’est trop : tu paies des panneaux pour rien. Enlève-en un.';if(juste&&n)ok()};
    v.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.h){h=+b.dataset.h;$$('[data-h]',v).forEach(x=>x.setAttribute('aria-pressed',x===b))}else if(b.dataset.a){const i=+b.dataset.a;on[i]=!on[i];b.setAttribute('aria-pressed',on[i])}else n=Math.max(0,Math.min(8,n+ +b.dataset.p));dess()};dess()}},
};
/* Leçon Photo : narration sur la scène 3D, puis lampe libre */
export function monterOeuf(boite,{surPhrase,surFin,surOk,surConseil}){
  boite.innerHTML='<canvas role="img" aria-label="Un œuf sur une table, éclairé par une lampe que tu déplaces"></canvas><span class="lampe" aria-hidden="true"></span>';
  const c=$('canvas',boite),l=$('.lampe',boite);let film,libre=false,ok=false,vivant=true;
  const o=new Oeuf(c,{surChange:(a,e,main)=>{l.style.left=50+a/96*50+'%';l.style.top=100-e/88*100+'%';if(!libre)return;if(main){surConseil(conseil(a,e),a,e);if(!ok&&bonneLumiere(a,e)){ok=true;surOk()}}}});
  o.regle(4,16);if(o.mort)boite.style.background='url(../img/photo.webp) center/cover';
  return{scene:o,jouer(){film=new Audio('../voix/oeuf.mp3');let i=-1;const deb=performance.now();const pas=()=>{if(!vivant||libre)return;const t=film.error||film.paused&&!film.ended&&film.currentTime===0?(performance.now()-deb)/1000:film.currentTime;const j=NARRATION.findLastIndex(n=>t>=n.t);if(j!==i&&j>=0){i=j;const n=NARRATION[j];surPhrase(n.txt,j);o.vers(n.az,n.el,1500)}if(film.ended||t>31){surFin();return}requestAnimationFrame(pas)};film.play().catch(()=>{});pas()},
    liberer(){libre=true;film?.pause();o.vers(-8,12,700)},fermer(){vivant=false;film?.pause()}};
}

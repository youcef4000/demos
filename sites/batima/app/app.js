import{LOGO,ETAGES,PORTES,ORDRE,OUVERTES,CLES,REGLES,ENVIES,ieme,recu,nb,da}from'../js/immeuble.js';
import{LECONS,monterOeuf}from'../js/lecons.js';
import{Verre}from'../js/verre.js';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const calme=matchMedia('(prefers-reduced-motion:reduce)').matches,E=$('#ecran'),J=864e5;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
history.scrollRestoration='manual';
$$('[data-logo]').forEach(e=>e.outerHTML=LOGO);

/* ——— mémoire du téléphone : rien ne sort de l'appareil ——— */
const lis=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},ecris=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
let temoin=lis('batima-temoin',false),S;
const VIDE=()=>({nom:'',envie:'',soirs:3,temps:5,cle:null,vus:{},mem:{},log:[],lang:'fr',...lis('batima',{})});
function exemple(){const n=Date.now(),t0=new Date();t0.setHours(0,0,0,0);const a=(j,h,m=0)=>+t0-j*J+h*36e5+m*6e4;
  const L=[[33,21,'photo',4,1],[31,22,'photo',5,1],[29,21,'patisserie',4,0],[26,20,'patisserie',6,1],[24,22,'psy',3,1],[23,8,'analyse',4,0],[20,21,'photo',4,1],[19,22,'photo',2,1],[17,21,'analyse',5,1],[15,13,'patisserie',4,0],[13,21,'photo',5,1],[12,22,'patisserie',2,1],[10,21,'psy',3,1],[9,8,'analyse',2,0],[6,21,'photo',4,1],[6,21,'analyse',2,1],[5,22,'patisserie',4,1],[4,20,'photo',2,1],[3,21,'psy',2,1],[2,21,'photo',5,1],[2,22,'patisserie',3,1],[1,21,'analyse',4,1]];
  return{nom:'Samia',envie:'vendre',soirs:3,temps:15,lang:'fr',cle:{id:'an',t:a(40,18),eur:false},vus:Object.fromEntries(['photo-0','photo-1','photo-2','photo-3','patisserie-0','patisserie-1','patisserie-2','analyse-0','analyse-1','psy-0'].map(k=>[k,1])),
    mem:{photo:{r:3,t:a(4,20)},patisserie:{r:2,t:a(5,22)},analyse:{r:1,t:a(6,21)},psy:{r:1,t:a(3,21)}},log:L.map(([j,h,k,min,ok],i)=>({t:Math.min(n,a(j,h,(i*17)%50)),k,min,ok}))}}
const charge=()=>S=temoin?exemple():VIDE();charge();
const garde=()=>{if(!temoin)ecris('batima',S)};
if(!temoin&&S.essai?.photo&&!S.vus['photo-0']){S.vus['photo-0']=1;S.mem.photo={r:0,t:Date.now()};S.log.push({t:Date.now(),k:'photo',min:4,ok:1});garde()}

/* ——— ampoules : estimation de ce qu'il reste en mémoire (espacement croissant) ——— */
const PAS=[1,3,7,16,35,90],eclat=k=>{const m=S.mem[k];return m?Math.pow(.6,(Date.now()-m.t)/J/PAS[Math.min(m.r,5)]):0},
 echeance=k=>Math.ceil(PAS[Math.min(S.mem[k].r,5)]-(Date.now()-S.mem[k].t)/J),pales=()=>Object.keys(S.mem).filter(k=>eclat(k)<=.6).sort((a,b)=>eclat(a)-eclat(b));
const prochaine=()=>{const l=[...(ENVIES[S.envie]||[]),...ORDRE];return l.find(k=>PORTES[k].ouverte&&!S.vus[k+'-0'])};
const moment=()=>{const h=new Date().getHours();return h<5?['Cette nuit','Bonsoir']:h<12?['Ce matin','Bonjour']:h<18?['Aujourd’hui','Bonjour']:['Ce soir','Bonsoir']};
const lundi=(d=new Date())=>{const x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-(x.getDay()+6)%7);return+x};

/* ——— décor ——— */
const verre=new Verre,fond=$('#fond');
function decor(nom,{pos=50,classe=''}={}){const src=`../img/${nom}.webp`,v=$('img:last-child',fond);fond.className='fond '+classe;
  if(v.getAttribute('src')!==src){const im=new Image;im.alt='';im.style.objectPosition=pos+'% 50%';im.src=src;im.className='entre';fond.append(im);im.decode().catch(()=>{}).then(()=>{im.classList.remove('entre');setTimeout(()=>$$('img',fond).slice(0,-1).forEach(x=>x.remove()),500)});verre.fond(im,fond,pos)}
  else verre.fond(v,fond,pos)}
const angle=n=>-78+n/6*156;
$('#chiffres').innerHTML=['R',1,2,3,4,5,6].map((t,i)=>{const a=(angle(i)-90)*Math.PI/180;return`<text x="${100+70*Math.cos(a)}" y="${112+70*Math.sin(a)}">${t}</text>`}).join('');
const etage=n=>$('#aiguille').style.transform=`rotate(${angle(n)}deg)`;
let voix;const dire=f=>{voix?.pause();voix=new Audio(`../voix/${f}.mp3`);voix.play().catch(()=>{})};
/* les portes de l'ascenseur : seulement quand on monte vraiment */
function monter(n,suite){if(calme){suite();return}const b=$('#battants');b.hidden=false;$('b',b).textContent=n||'R';b.className='battants';void b.offsetWidth;b.classList.add('ferme');setTimeout(()=>{suite();etage(n);b.classList.add('ouvre')},620);setTimeout(()=>{b.hidden=true},1350)}

const bouton=(t,h,c='sonne')=>`<a class="${c}" href="${h}">${t}</a>`;
const carreau=(cl,h)=>`<section class="carreau ${cl}">${h}</section>`;
const AMP=(k,i,l)=>`<button class="ampoule" type="button" data-raviver="${k}" style="--l:${l.toFixed(2)};--c:${[46,92,28,70,54,84][i%6]}px"><svg viewBox="0 0 60 84" aria-hidden="true"><circle class="halo" cx="30" cy="52" r="30"/><path class="culot" d="M23 0h14v24H23z"/><path class="verre" d="M22 24h16c0 9 12 12 12 27a20 20 0 0 1-40 0c0-15 12-18 12-27z"/><path class="fil" d="M24 30v14l4 8 2-8 2 8 4-8V30"/></svg><span>${PORTES[k].nom}</span><small>${l<=.6?'à raviver':echeance(k)<=1?'tient jusqu’à demain':`tient ${echeance(k)} jours`}</small></button>`;

/* ——— CE SOIR ——— */
let duree;$('#navsoir').textContent=moment()[0];
function soir(){const k=prochaine(),p=pales(),ref=k||p[0]||'photo',P=PORTES[ref],[quand,salut]=moment();decor(ref,{pos:58});etage(P.etage);duree??=S.temps;
  const mem=Object.keys(S.mem),d0=lundi(),sem=Array.from({length:7},(_,i)=>S.log.filter(e=>e.t>=d0+i*J&&e.t<d0+(i+1)*J).length),soirs=sem.filter(Boolean).length,auj=(new Date().getDay()+6)%7;
  E.className='verriere';
  E.innerHTML=carreau('clair',`<img src="../img/${ref}.webp" alt=""><h1>${salut}${S.nom?' '+esc(S.nom):''}. ${k?`On t’attend au ${ieme(P.etage)}.`:'Tu as ouvert les six portes.'}</h1>
      ${k?`<div class="reprendre"><p><strong>${P.lecons[0]}</strong><span>${P.nom}, ${P.min} minutes. ${P.geste}</span></p><button class="sonne" type="button" data-monter="${k}">Monter au ${ieme(P.etage)} étage</button></div>`:`<div class="reprendre"><p><strong>Garde-les allumées</strong><span>Une ampoule pâlit quand la mémoire s’efface.</span></p>${p.length?`<button class="sonne" type="button" data-raviver="${p[0]}">Raviver ${PORTES[p[0]].nom}</button>`:''}</div>`}`)
   +carreau('concierge cannelures',`<h2>Le concierge</h2><fieldset><legend>Tu as combien de temps&nbsp;?</legend><div class="temps">${[5,15,30].map(t=>`<label><input type="radio" name="t" value="${t}" ${duree==t?'checked':''}><span>${t} min</span></label>`).join('')}</div></fieldset><ol id="trajet"></ol><p class="petit">Il mélange exprès les sujets : la mémoire préfère ça.</p>`)
   +carreau('memoire cannelures',`<h2>Tes ampoules</h2>${mem.length?`<div class="cordes">${mem.map((m,i)=>AMP(m,i,eclat(m))).join('')}</div><p class="petit">Une ampoule pâlit à mesure que le geste s’oublie. C’est une estimation : une question suffit à la raviver.</p>`:`<div class="cordes vides"><i></i><i></i><i></i></div><p class="petit">Chaque geste réussi accroche une ampoule ici. Elle pâlit avec l’oubli, et une question la ravive.</p>`}`)
   +carreau('semaine cannelures',`<h2>${soirs} soir${soirs>1?'s':''} sur ${S.soirs}</h2><div class="jours" role="img" aria-label="Leçons et révisions de la semaine : ${sem.map((n,i)=>['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'][i]+' '+n).join(', ')}">${sem.map((n,i)=>`<div class="${i===auj?'auj':''}">${Array.from({length:4},(_,j)=>`<i class="${3-j<n?'on':''}"></i>`).join('')}<b>${'LMMJVSD'[i]}</b></div>`).join('')}</div><p class="petit">${soirs>=S.soirs?'Ta semaine est tenue. Le reste, c’est du plaisir.':`Une fenêtre, c’est une leçon ou une révision. Encore ${S.soirs-soirs} soir${S.soirs-soirs>1?'s':''} et ta semaine est tenue.`}</p>`)
   +carreau('papier cannelures',ticket())
   +carreau('heure cannelures',heure())
   +carreau('linges cannelures',`<h2>Tes gestes</h2>${mem.length?`<ul class="gestes">${mem.map(m=>`<li>${PORTES[m].geste.replace(/\.$/,'')}</li>`).join('')}</ul>`:'<p class="petit">Rien d’accroché pour l’instant. Ton premier geste prend quatre minutes.</p>'}<a class="lien" href="#facade">Voir toute la façade</a>`);
  trajet();$$('.cannelures',E).forEach(c=>verre.pose(c))}
function trajet(){const n={5:1,15:3,30:6}[duree],p=pales(),l=[...new Set([...(ENVIES[S.envie]||[]),...OUVERTES])].filter(k=>PORTES[k].ouverte&&!S.vus[k+'-0']);
  /* une révision d'abord, puis du neuf : on mélange exprès les sujets */
  const e=[...p.slice(0,duree>5?2:l.length?0:1).map(k=>({k,r:1})),...l.map(k=>({k}))].slice(0,n);
  $('#trajet').innerHTML=e.map(({k,r})=>`<li><button type="button" data-${r?'raviver':'monter'}="${k}"><span class="plaque">${PORTES[k].etage}</span><span><b>${r?'Raviver : '+PORTES[k].nom:PORTES[k].lecons[0]}</b><small>${r?'Une question, 1 min':PORTES[k].nom+', '+PORTES[k].min+' min'}</small></span></button></li>`).join('')||'<li class="petit">Tout est allumé. Repose-toi, ou refais un geste pour le plaisir depuis les étages.</li>'}
function heure(){const h=Array(24).fill(0),ok=Array(24).fill(0),c=Array(24).fill(0);S.log.forEach(e=>{const x=new Date(e.t).getHours();h[x]+=e.min;c[x]++;ok[x]+=e.ok?1:0});const m=Math.max(1,...h);
  const T=[['le matin',5,12],['l’après-midi',12,18],['le soir',18,24]].map(([n,a,b])=>({n,c:c.slice(a,b).reduce((x,y)=>x+y,0),ok:ok.slice(a,b).reduce((x,y)=>x+y,0)})).filter(x=>x.c>1).sort((a,b)=>b.ok/b.c-a.ok/a.c);
  const t=S.log.length<6?`Encore ${6-S.log.length} geste${6-S.log.length>1?'s':''} et je te dirai à quelle heure tu apprends le mieux.`:T.length>1?`Tu réussis du premier coup ${T[0].ok} fois sur ${T[0].c} ${T[0].n}, contre ${T.at(-1).ok} sur ${T.at(-1).c} ${T.at(-1).n}.`:`Tu apprends surtout ${T[0]?.n||'le soir'}.`;
  return`<h2>Ton heure</h2><div class="barres" role="img" aria-label="Minutes d’apprentissage selon l’heure">${h.slice(6).map((v,i)=>`<i style="--v:${v/m}" ${v?`data-bulle="${i+6} h : ${v} min"`:''}></i>`).join('')}</div><p class="axe"><span>6 h</span><span>12 h</span><span>18 h</span><span>minuit</span></p><p class="petit">${t}</p>`}
/* ticket du mois : la part des formateurs suit les minutes, plus cinq par geste réussi */
function ticket(grand){const d=new Date,deb=+new Date(d.getFullYear(),d.getMonth(),1),mois=d.toLocaleDateString('fr-FR',{month:'long'}),P={};S.log.filter(e=>e.t>=deb).forEach(e=>P[e.k]=(P[e.k]||0)+e.min+(e.ok?REGLES.gesteMin:0));const tot=Object.values(P).reduce((a,b)=>a+b,0),c=S.cle&&CLES.find(x=>x.id===S.cle.id);
  if(!c)return`<div class="ticket"><h2>Ton ticket</h2><p>Pas de clé, pas de ticket. Les six premières leçons sont ouvertes.</p><p>Avec une clé, tu verras ici à qui va ton argent.</p><a class="lien" href="#cle">Voir les clés</a></div>`;
  const eur=S.cle.eur,f=x=>eur?nb(x,2)+'\u00a0€':da(x),r=recu((eur?c.eur:c.da)/c.duree),l=Object.entries(P).sort((a,b)=>b[1]-a[1]);
  return`<div class="ticket"><h2>Ticket de ${mois}</h2><dl><div class="gros"><dt>Ta clé, ce mois-ci</dt><dd>${f(r.prix)}</dd></div>${grand?`<div><dt>TVA</dt><dd>−${f(r.tva)}</dd></div><div><dt>Frais de carte</dt><dd>−${f(r.frais)}</dd></div>`:''}<div class="gros"><dt>À tes formateurs</dt><dd>${f(r.formateurs)}</dd></div>${l.length?l.map(([k,v])=>`<div><dt>${PORTES[k].nom}</dt><dd>${f(r.formateurs*v/tot)}</dd></div>`).join(''):'<div><dt>Rien regardé pour l’instant : ta part ira au tournage de nouvelles portes.</dt></div>'}${grand?`<div class="gros"><dt>À la maison</dt><dd>${f(r.maison)}</dd></div>`:''}</dl></div>`}

/* ——— ÉTAGES ——— */
const sansAcc=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function etages(){decor('hall',{classe:'sombre'});etage(0);E.className='etages';
  E.innerHTML=`<header><h1>Les étages</h1><label class="cherche"><span class="vh">Chercher un métier ou un geste</span><input type="search" placeholder="Un métier, un geste…" autocomplete="off" enterkeyhint="search"></label></header><p class="petit" id="trouve" aria-live="polite">Allumé : la porte est ouverte. Éteint : elle cherche son formateur.</p>
  <div class="tour">${[...ETAGES].reverse().map(e=>`<section><h2><span class="plaque">${e.n}</span>${e.nom}</h2><div>${e.portes.map(k=>{const p=PORTES[k],n=p.lecons.filter((_,i)=>S.vus[k+'-'+i]).length;return`<a class="piece ${p.ouverte?'allumee':''}" href="#porte/${k}" data-k="${k}"><img src="../img/${k}.webp" alt="" loading="lazy" width="1360" height="1020"><span><strong>${p.nom}</strong><small>${n?`${n} leçon${n>1?'s':''} sur 6`:p.geste}</small></span></a>`}).join('')}</div></section>`).join('')}</div>`;
  $('input',E).oninput=e=>{const q=sansAcc(e.target.value.trim());let n=0;$$('.piece',E).forEach(x=>{const p=PORTES[x.dataset.k],o=!q||sansAcc([p.nom,p.titre,p.geste,...p.lecons,ETAGES[p.etage-1].nom].join(' ')).includes(q);if(o)n++;x.classList.toggle('allumee',q?o:!!p.ouverte);x.classList.toggle('hors',!o)});
    $('#trouve').textContent=!q?'Allumé : la porte est ouverte. Éteint : elle cherche son formateur.':n?`${n} porte${n>1?'s':''} pour « ${e.target.value.trim()} »`:`Aucune porte pour « ${e.target.value.trim()} ». Ce serait une bonne porte à ouvrir.`}}

/* ——— PORTE ——— */
function porte(k){const p=PORTES[k];if(!p)return aller('etages');decor(k,{pos:50,classe:p.ouverte?'':'eteint'});etage(p.etage);E.className='porte';const fait=S.vus[k+'-0'];
  E.innerHTML=`<a class="retour" href="#etages">Les étages</a><section class="carreau cannelures fiche"><p class="ou"><span class="plaque">${p.etage}</span>${p.nom}, porte de ${p.cote}</p><h1>${p.titre}</h1><p class="geste">${p.geste}</p>
   ${p.ouverte?`<button class="sonne" type="button" data-lecon="${k}">${fait?'Refaire la leçon':'Commencer, '+p.min+' minutes'}</button>`:bouton('Cette porte cherche son formateur','../createurs/')}
   <ol class="prog">${p.lecons.map((l,i)=>`<li class="${S.vus[k+'-'+i]?'on':''}"><i></i><span>${l}</span>${i===0&&p.ouverte?'<small>ouverte</small>':''}</li>`).join('')}</ol>
   <p class="petit">${p.ouverte?`Dans cette démonstration, seule la première leçon se joue. Les cinq autres se tourneront avec le formateur.`:'Programme proposé. Il sera réécrit avec la personne qui tiendra cette porte.'}</p>
   ${p.verifie?`<dl class="dates"><div><dt>Contenu relu en</dt><dd>${p.verifie}</dd></div><div><dt>À revoir avant</dt><dd>${p.perime}</dd></div></dl>`:''}${p.mention?`<p class="petit">${p.mention}</p>`:''}</section>`;
  $$('.cannelures',E).forEach(c=>verre.pose(c))}

/* ——— LEÇON : regarde, fais, retiens ——— */
let fin=()=>{};
function lecon(k){const L=LECONS[k],p=PORTES[k];if(!L)return aller('etages');decor(k);etage(p.etage);document.body.classList.add('plein');E.className='lecon';let premier=true,t0=Date.now(),reussi=false,oeuf;const ar=()=>S.lang==='ar',tx=a=>ar()?a[1]:a[0];
  E.innerHTML=`<div class="scene"><div class="camera"><img src="../img/${k}.webp" alt=""></div><div class="oeuf" hidden></div></div><header><a class="retour" href="#porte/${k}">Quitter</a><ol class="phases" aria-label="Étapes"><li>Regarde</li><li>Fais</li><li>Retiens</li></ol><button type="button" class="langue" aria-pressed="${ar()}"><span class="${ar()?'':'on'}">Français</span><span lang="ar" class="${ar()?'on':''}">الدارجة</span></button></header><div class="table" aria-live="polite"></div>`;
  const cam=$('.camera',E),T=$('.table',E),ph=i=>{E.dataset.phase=i;$$('.phases li',E).forEach((l,j)=>{l.classList.toggle('on',j<=i);j===i?l.setAttribute('aria-current','step'):l.removeAttribute('aria-current')})};
  /* la caméra vise un point de la maquette sans jamais montrer les bords */
  const vise=c=>{const sc=cam.parentElement,W=cam.offsetWidth,H=cam.offsetHeight,z=c?c.z*Math.min(1,sc.offsetWidth/W*1.35):1,dx=50*sc.offsetWidth/W/z,dy=50*sc.offsetHeight/H/z,b=(v,d)=>Math.max(d,Math.min(100-d,v));cam.style.transform=`translate(-50%,-50%) scale(${z}) translate(${50-b(c?c.x:50,dx)}%,${50-b(c?c.y:50,dy)}%)`};
  let i=0,rendu;const phrase=s=>`<p class="dit" ${ar()?'lang="ar" dir="rtl"':''}>${s}</p>`;
  function regarde(){ph(0);rendu=regarde;
    if(L.oeuf){$('.oeuf',E).hidden=false;T.innerHTML=`<div class="carte"><div id="dit"></div><div class="suite"><button class="sonne" type="button" id="jouer">Écouter la leçon</button><button class="lien" type="button" id="passer">Passer au geste</button></div></div>`;
      let cour=-1;oeuf??=monterOeuf($('.oeuf',E),{surPhrase:(s,j)=>{cour=j;lignes=[s,L.ar[j]||s];$('#dit')&&($('#dit').innerHTML=phrase(tx(lignes)))},surFin:()=>{if(E.dataset.phase==='0')fais()},surConseil:s=>{const c=$('#conseil');if(c)c.textContent=s;premier&&=reussi||!/Trop/.test(s)},surOk:gagne});
      $('#dit').innerHTML=phrase(tx(lignes));$('#jouer').onclick=e=>{e.target.closest('button').hidden=true;oeuf.jouer()};$('#passer').onclick=fais;return}
    const c=L.cartes[i];vise(c);T.innerHTML=`<div class="carte">${phrase(tx(c.t))}<div class="suite"><button class="sonne" type="button">${i<L.cartes.length-1?'Continuer':'À moi'}</button>${i?'<button class="lien" type="button">Revenir</button>':''}<span class="points">${L.cartes.map((_,j)=>`<i class="${j<=i?'on':''}"></i>`).join('')}</span></div></div>`;
    $('.sonne',T).onclick=()=>{if(i<L.cartes.length-1){i++;regarde()}else fais()};const r=$('.lien',T);if(r)r.onclick=()=>{i--;regarde()}}
  let lignes=['Un œuf, une table, une lampe. Quatre minutes suffisent.',L.ar?.[0]||''];
  function fais(){ph(1);vise(null);rendu=()=>{const c=$('.consigne',T);c.textContent=tx(L.consigne);c.lang=ar()?'ar':'fr';c.dir=ar()?'rtl':'ltr'};
    if(L.oeuf){T.innerHTML='<div class="carte"><h1 class="consigne"></h1><p id="conseil" class="petit">Fais glisser la lampe sur l’image.</p></div>';oeuf.liberer()}
    else{T.innerHTML='<div class="etabli"><h1 class="consigne"></h1><div class="zone"></div></div>';L.faire($('.zone',T),gagne);$('.zone',T).addEventListener('click',()=>{const s=$('.reste',T)?.textContent||'';if(/bouge à peine|Retire-les|C’est trop|Regarde encore/.test(s))premier=false},true)}rendu()}
  function gagne(){if(reussi)return;reussi=true;const min=Math.max(1,Math.min(12,Math.round((Date.now()-t0)/6e4)||1));S.vus[k+'-0']=1;S.mem[k]??={r:0,t:0};S.mem[k].t=Date.now();S.log.push({t:Date.now(),k,min,ok:premier?1:0});garde();
    const z=$('.etabli',T)||$('.carte',T),b=document.createElement('button');b.type='button';b.className='sonne';b.id='ok';b.textContent='C’est réussi. Continuer';b.onclick=retiens;z.append(b);b.scrollIntoView({block:'nearest',behavior:calme?'auto':'smooth'})}
  function retiens(){ph(2);rendu=retiens;const s=prochaine();T.innerHTML=`<div class="carte retiens"><div class="cordes">${AMP(k,0,1).replace('<button','<div').replace('</button>','</div>').replace(/ type="button" data-raviver="\w+"/,'')}</div><p class="gros" ${ar()?'lang="ar" dir="rtl"':''}>${tx(L.retiens)}</p><p class="petit">Une ampoule de plus chez toi. Elle pâlira : je te poserai la question ${S.mem[k].r?'dans '+PAS[Math.min(S.mem[k].r,5)]+' jours':'demain'}.</p><div class="suite"><a class="sonne" href="#soir">Rentrer chez moi</a>${s?`<button class="lien" type="button" data-monter="${s}">Encore une : ${PORTES[s].nom}</button>`:''}</div></div>`}
  $('.langue',E).onclick=e=>{S.lang=ar()?'fr':'ar';garde();const b=e.currentTarget;b.setAttribute('aria-pressed',ar());$$('span',b).forEach((s,j)=>s.classList.toggle('on',(j===1)===ar()));rendu()};
  fin=()=>{oeuf?.fermer();document.body.classList.remove('plein');fin=()=>{}};regarde()}

/* ——— FAÇADE ——— */
function facade(){decor('terrasse',{pos:50,classe:'sombre'});etage(6);E.className='facade';const n=Object.keys(S.vus).length,min=S.log.reduce((a,e)=>a+e.min,0),g=Object.keys(S.mem).length,d0=lundi()-11*7*J,js={};S.log.forEach(e=>{const j=Math.floor((e.t-d0)/J);js[j]=(js[j]||0)+e.min});const auj=Math.floor((Date.now()-d0)/J);
  E.innerHTML=`<header><h1>${n?`${n} fenêtre${n>1?'s':''} allumée${n>1?'s':''} sur 72`:'72 fenêtres à allumer'}</h1><p>${n?`${nb(min)} minutes, ${g} geste${g>1?'s':''} acquis.`:'Chaque leçon terminée en allume une.'}</p></header>
  <div class="bat"><div class="corde">${Object.keys(S.mem).map((k,i)=>`<i style="--c:${ETAGES[PORTES[k].etage-1].teinte}" data-bulle="${PORTES[k].geste}"></i>`).join('')}</div>${[...ETAGES].reverse().map(e=>`<div class="niv"><span class="plaque">${e.n}</span>${e.portes.map(k=>`<a href="#porte/${k}" aria-label="${PORTES[k].nom}, ${PORTES[k].lecons.filter((_,i)=>S.vus[k+'-'+i]).length} leçons sur 6"><b>${PORTES[k].nom}</b><span>${PORTES[k].lecons.map((l,i)=>`<i class="${S.vus[k+'-'+i]?'on':''}" data-bulle="${l}"></i>`).join('')}</span></a>`).join('')}</div>`).join('')}<div class="trottoir"></div></div>
  <section class="carreau cannelures saison"><h2>Douze semaines</h2><div class="cal" role="img" aria-label="Minutes par jour sur douze semaines">${Array.from({length:84},(_,j)=>`<i class="${j>auj?'futur':''}" style="--v:${Math.min(1,(js[j]||0)/8)}" ${js[j]?`data-bulle="${new Date(d0+j*J+432e5).toLocaleDateString('fr-FR',{day:'numeric',month:'long'})} : ${js[j]} min"`:''}></i>`).join('')}</div><p class="petit">Une colonne par semaine, une fenêtre par jour. Plus elle brille, plus tu as appris. Une nuit éteinte n’efface rien.</p></section>`;
  $$('.cannelures',E).forEach(c=>verre.pose(c))}

/* ——— CLÉ ——— */
let eur=false;
const CLE='<svg viewBox="0 0 74 150" aria-hidden="true"><circle cx="37" cy="26" r="19" fill="none" stroke="#d9b45a" stroke-width="6"/><path d="M37 44v98M37 104h18v11H37M37 124h13v11H37" fill="none" stroke="#d9b45a" stroke-width="8"/></svg>';
function cle(id){decor('hall',{classe:'sombre'});etage(0);E.className='cle';const c=S.cle&&CLES.find(x=>x.id===S.cle.id);
  if(c&&!id){const f=new Date(S.cle.t);f.setMonth(f.getMonth()+c.duree);const reste=Math.max(0,Math.ceil((f-Date.now())/J));
    E.innerHTML=`<header><h1>${c.nom}</h1><p>Ouvre toutes les portes jusqu’au ${f.toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'})}. ${nb(reste)} jours devant toi.</p></header><div class="deux"><div class="mienne">${CLE}<p>Elle ne se renouvelle pas toute seule. Une semaine avant la fin, je te demande si tu restes.</p></div><div class="carreau cannelures papier">${ticket(1)}</div></div>${reglages()}`}
  else{const ch=CLES.find(x=>x.id===id)||CLES[2],pr=x=>eur?nb(x.eur)+'\u00a0€':da(x.da);
    E.innerHTML=`<header><h1>Choisis ta clé</h1><p>Elle ouvre tout l’immeuble. Payée une fois, elle ne se renouvelle pas toute seule. Sept jours pour la rendre.</p><div class="temps monnaie"><label><input type="radio" name="m" value="da" ${eur?'':'checked'}><span>Dinars</span></label><label><input type="radio" name="m" value="eur" ${eur?'checked':''}><span>Euros</span></label></div></header>
    <form class="comptoir"><fieldset class="cles"><legend class="vh">Durée</legend>${CLES.map(x=>`<label><input type="radio" name="c" value="${x.id}" ${x===ch?'checked':''}><span>${CLE}<strong>${x.nom}</strong><b>${pr(x)}</b><small>${x.duree>1?`${eur?nb(x.eur/x.duree)+'\u00a0€':da(x.da/x.duree)} par mois`:'pour un mois'}</small></span></label>`).join('')}</fieldset>
    <fieldset class="moyens"><legend>Tu paies avec</legend>${(eur?['Visa ou Mastercard']:['Edahabia','CIB']).map((m,i)=>`<label><input type="radio" name="p" ${i?'':'checked'}><span>${m}</span></label>`).join('')}</fieldset><button class="sonne" type="submit">Recevoir la clé</button><p class="petit">Démonstration : aucun paiement n’est fait et aucun numéro de carte n’est demandé.</p></form>${S.nom?reglages():''}`;
    $('.monnaie',E).onchange=e=>{eur=e.target.value==='eur';cle($('[name=c]:checked',E).value)};
    $('form',E).onsubmit=e=>{e.preventDefault();S.cle={id:$('[name=c]:checked',E).value,t:Date.now(),eur};garde();if(id)history.replaceState(null,'','#cle');cle();$('.mienne',E).classList.add('neuve')}}
  $$('.cannelures',E).forEach(c=>verre.pose(c));
  const r=$('#regl',E);if(r)r.onsubmit=e=>e.preventDefault();if(r)r.onchange=()=>{const f=new FormData(r);S.nom=f.get('nom').trim().slice(0,24)||S.nom;S.soirs=+f.get('soirs');S.envie=f.get('envie');garde();boite()};
  const v=$('#vider',E);if(v)v.onclick=()=>demande(`<h2>Rendre l’appartement&nbsp;?</h2><p>Tes fenêtres, tes ampoules et ton nom seront effacés de ce téléphone. On ne peut pas revenir en arrière.</p>`,[['Tout effacer',()=>{localStorage.removeItem('batima');charge();location.hash='';routeur()}],['Garder',()=>{}]])}
const VEUX={vendre:'Vendre et gagner ma vie',mains:'Fabriquer de mes mains',ia:'Comprendre l’IA',tete:'Être mieux dans ma tête'};
const reglages=()=>`<details class="reglages"><summary>Réglages</summary><form id="regl"><label>Ton nom<input name="nom" value="${esc(S.nom)}" maxlength="24" autocomplete="given-name"></label><label>Soirs par semaine<select name="soirs">${[2,3,5].map(n=>`<option ${S.soirs===n?'selected':''}>${n}</option>`).join('')}</select></label><label>Tu viens pour<select name="envie">${Object.entries(VEUX).map(([k,v])=>`<option value="${k}" ${S.envie===k?'selected':''}>${v}</option>`).join('')}</select></label></form><p class="petit">Tout est rangé dans ce téléphone. Rien n’est envoyé.</p>${temoin?'':'<button type="button" class="lien" id="vider">Rendre l’appartement et tout effacer</button>'}</details>`;

/* ——— EMMÉNAGER ——— */
function hall(pas=0){decor('hall',{pos:50});$('#cabine').hidden=true;E.className='hall';const N={...S};
  const vue=[()=>`<div class="lettre"><span id="etiq">${esc(N.nom)||'Ton nom'}</span></div><h1>Quel nom on met sur ta boîte&nbsp;?</h1><form><label class="vh" for="nom">Ton prénom</label><input id="nom" value="${esc(N.nom)}" maxlength="24" autocomplete="given-name" placeholder="Ton prénom" required><button class="sonne">C’est moi</button></form><p class="aussi"><button type="button" class="lien" id="temoin">Visiter plutôt l’appartement témoin</button><small>Un tableau de bord déjà rempli, avec des données d’exemple.</small></p>`,
    ()=>`<h1>Tu viens pour quoi, ${esc(N.nom)}&nbsp;?</h1><div class="choix">${Object.entries(VEUX).map(([k,v])=>`<button type="button" data-v="${k}"><img src="../img/p/${ENVIES[k][0]}.webp" alt=""><span>${v}</span></button>`).join('')}</div>`,
    ()=>`<h1>Combien de soirs par semaine&nbsp;?</h1><p>Quatre minutes suffisent pour qu’un soir compte.</p><div class="choix soirs">${[2,3,5].map(n=>`<button type="button" data-n="${n}"><b>${n}</b><span>${{2:'Tranquille',3:'Régulier',5:'Décidé'}[n]}</span></button>`).join('')}</div>`];
  const mon=()=>{E.innerHTML=`<a class="logo" href="../" aria-label="Batima, retour au site">${LOGO}batima</a><div class="accueil"><div class="carreau cannelures">${vue[pas]()}</div></div>`;$$('.cannelures',E).forEach(c=>verre.pose(c));
    if(pas===0){$('#nom').oninput=e=>$('#etiq').textContent=e.target.value||'Ton nom';$('form',E).onsubmit=e=>{e.preventDefault();N.nom=$('#nom').value.trim();if(N.nom){pas=1;mon()}};$('#temoin').onclick=()=>basculer(true)}
    if(pas===1)$$('[data-v]',E).forEach(b=>b.onclick=()=>{N.envie=b.dataset.v;pas=2;mon()});
    if(pas===2)$$('[data-n]',E).forEach(b=>b.onclick=()=>{N.soirs=+b.dataset.n;S=N;garde();const k=prochaine();monter(k?PORTES[k].etage:0,()=>{const v=attente;attente='';location.hash=v||'soir';routeur()})})};mon()}
function basculer(v){temoin=v;ecris('batima-temoin',v);charge();duree=undefined;if(location.hash&&location.hash!=='#soir')location.hash='soir';else routeur()}
function boite(){$('#boite').innerHTML=temoin?`<span>Appartement témoin</span><small>Données d’exemple</small><button type="button" id="sortir">Emménager<em> pour de vrai</em></button>`:`<span>${esc(S.nom)}</span>`}

/* ——— raviver une ampoule : se souvenir avant de lire la réponse ——— */
const D=$('#dialogue');
function demande(h,b){D.innerHTML=h+`<div class="suite">${b.map(([t],i)=>`<button type="button" class="${i?'lien':'sonne'}">${t}</button>`).join('')}</div>`;$$('.suite button',D).forEach((x,i)=>x.onclick=()=>{D.close();b[i][1]()});if(!D.open)D.showModal()}
D.addEventListener('click',e=>{if(e.target===D)D.close()});
function raviver(k){const L=LECONS[k],fini=ok=>{const m=S.mem[k];m.t=Date.now();m.r=ok?m.r+1:0;S.log.push({t:Date.now(),k,min:1,ok:ok?1:0});garde();routeur()};
  demande(`<p class="ou"><span class="plaque">${PORTES[k].etage}</span>${PORTES[k].nom}</p><h2>${L.question}</h2><p class="petit">Réponds dans ta tête, ou à voix haute. Ensuite seulement, regarde.</p>`,[['Voir la réponse',()=>demande(`<p class="ou"><span class="plaque">${PORTES[k].etage}</span>${PORTES[k].nom}</p><h2>${L.reponse}</h2>`,[['Je savais',()=>fini(1)],['Pas tout à fait',()=>fini(0)]])]])}

/* ——— aiguillage ——— */
let attente='';const aller=h=>{location.replace('#'+h)};
function routeur(){const[r,x]=location.hash.slice(1).split('/');fin();verre.vide();D.open&&D.close();bulle.hidden=true;
  if(!S.nom&&!temoin&&!['porte','lecon','cle','etages'].includes(r)){return hall()}
  $('#cabine').hidden=false;boite();const R={soir,etages,porte,lecon,facade,cle}[r]||soir;$$('#cabine li a').forEach(a=>{const h=a.hash.slice(1),on=h===(R===soir?'soir':R===porte||R===lecon?'etages':r);on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current')});
  scrollTo({top:0,behavior:'instant'});R(x);if(routeur.fait)E.focus({preventScroll:true});routeur.fait=1}
addEventListener('hashchange',routeur);
document.addEventListener('click',e=>{const b=e.target.closest('[data-monter],[data-lecon],[data-raviver],#sortir');if(!b)return;const d=b.dataset;if(b.id==='sortir')basculer(false);else if(d.raviver){if(S.mem[d.raviver])raviver(d.raviver)}else{const k=d.monter||d.lecon;D.open&&D.close();monter(PORTES[k].etage,()=>location.hash==='#lecon/'+k?routeur():location.hash='lecon/'+k)}});
document.addEventListener('change',e=>{if(e.target.name==='t'){duree=+e.target.value;trajet()}});
/* bulle d'aide des graphiques */
const bulle=document.createElement('div');bulle.className='bulle';bulle.hidden=true;document.body.append(bulle);
document.addEventListener('pointerover',e=>{const b=e.target.closest?.('[data-bulle]');bulle.hidden=!b;if(!b)return;bulle.textContent=b.dataset.bulle;const r=b.getBoundingClientRect(),w=bulle.offsetWidth;bulle.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';bulle.style.top=Math.max(8,r.top-bulle.offsetHeight-8)+'px'});
routeur();
if('serviceWorker'in navigator&&location.protocol==='https:')navigator.serviceWorker.register('sw.js').catch(()=>{});

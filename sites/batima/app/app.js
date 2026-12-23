import{LOGO,ETAGES,PORTES,ORDRE,TENUE,teinte,CLES,REGLES,ENVIES,ieme,recu,nb,da}from'../js/immeuble.js';
import{lecons,monterOeuf,avecCle,adresse}from'../js/lecons.js';
import{EXOS}from'../js/exos.js';
import{Verre}from'../js/verre.js';
import{EN_LIGNE,appel,venuDe}from'../js/compte.js';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const calme=matchMedia('(prefers-reduced-motion:reduce)').matches,E=$('#ecran'),J=864e5;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const s_=(n,m)=>`${nb(n)} ${m}${n>1?'s':''}`;
history.scrollRestoration='manual';
$$('[data-logo]').forEach(e=>e.outerHTML=LOGO);

/* ——— mémoire du téléphone. Sans compte, rien n'en sort ——— */
const lis=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},ecris=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
let temoin=lis('batima-temoin',false),S;
const VIDE=()=>{const s={nom:'',envie:'',soirs:3,temps:5,cle:null,vus:{},mem:{},log:[],lang:'fr',lu:false,compte:null,pas:{},questions:[],...lis('batima',{})};
  /* anciennes sauvegardes : la mémoire se comptait par porte, elle se compte maintenant par leçon */
  for(const k of Object.keys(s.mem))if(!k.includes('-')){s.mem[k+'-0']??=s.mem[k];delete s.mem[k]}s.log.forEach(e=>e.i??=0);return s};
function exemple(){const n=Date.now(),t0=new Date();t0.setHours(0,0,0,0);const a=(j,h,m=0)=>+t0-j*J+h*36e5+m*6e4;
  const L=[[33,21,'photo',0,4,1],[31,22,'photo',1,5,1],[29,21,'patisserie',0,4,0],[26,20,'patisserie',1,6,1],[24,22,'psy',0,3,1],[23,8,'analyse',0,4,0],[20,21,'photo',2,4,1],[19,22,'photo',0,1,1],[17,21,'analyse',1,5,1],[15,13,'patisserie',2,4,0],[13,21,'photo',3,5,1],[12,22,'patisserie',0,1,1],[11,20,'couture',0,4,1],[10,21,'psy',1,3,1],[9,8,'analyse',0,1,0],[6,21,'photo',4,4,1],[6,21,'analyse',1,1,1],[5,22,'patisserie',3,4,1],[4,20,'photo',1,1,1],[3,21,'psy',0,1,1],[2,21,'couture',1,5,1],[2,22,'patisserie',1,1,1],[1,21,'analyse',2,4,1]];
  const vus={},mem={};Object.entries({photo:[[3,5],[2,6],[1,5],[2,4],[1,2]],patisserie:[[3,8],[2,2],[1,4],[1,1]],analyse:[[1,3],[2,3],[1,1]],psy:[[3,3],[2,5]],couture:[[2,6],[1,2]]}).forEach(([k,l])=>l.forEach(([r,j],i)=>{vus[k+'-'+i]=1;mem[k+'-'+i]={r,t:Math.min(n,a(j,21))}}));
  return{nom:'Samia',envie:'vendre',soirs:3,temps:15,lang:'fr',cle:{id:'an',t:a(40,18),eur:false},vus,mem,pas:{},questions:[],log:L.map(([j,h,k,i,min,ok],x)=>({t:Math.min(n,a(j,h,(x*17)%50)),k,i,min,ok,g:min>1?1:0}))}}
const charge=()=>S=temoin?exemple():VIDE();charge();
let env;const garde=()=>{if(temoin)return;ecris('batima',S);clearTimeout(env);env=setTimeout(synchro,1500)};
if(!temoin&&S.essai?.photo&&!S.vus['photo-0']){S.vus['photo-0']=1;S.mem['photo-0']={r:0,t:Date.now()};S.log.push({t:Date.now(),k:'photo',i:0,min:4,ok:1,g:1});garde()}

/* ——— compte : seulement si un serveur est branché ——— */
async function synchro(){if(!EN_LIGNE||temoin||!S.compte)return;const neuf=S.log.filter(e=>!e.s),pas={...S.pas};
  try{const d=await appel('/etat',{nom:S.nom,envie:S.envie,soirs:S.soirs,temps:S.temps,lang:S.lang,vus:Object.keys(S.vus),mem:S.mem,log:neuf,pas});for(const c in pas)if(S.pas[c]===pas[c])delete S.pas[c];recoit(d,neuf)}
  catch(e){if(e.code===401){S.compte=null;ecris('batima',S)}}}
function recoit(d,envoyes=[]){const attend=S.log.filter(e=>!e.s&&!envoyes.includes(e));S.nom=d.nom||S.nom;for(const k of['envie','soirs','temps','lang'])if(d[k])S[k]=d[k];
  S.vus={...S.vus,...Object.fromEntries(d.vus.map(k=>[k,1]))};for(const[k,m]of Object.entries(d.mem))if(!S.mem[k]||S.mem[k].t<=m.t)S.mem[k]=m;S.log=[...d.log.map(e=>({...e,s:1})),...attend];S.cle=d.cle;S.compte=d.mail;S.questions=d.questions||[];S.mes=d.mes||[];S.achats=d.achats||[];ecris('batima',S);boite();reserve()}
/* les leçons ouvertes par la clé descendent dans le téléphone, une fois, pour marcher sans connexion */
let range=0;
function reserve(){const f=S.cle?.fin||0;avecCle(f||S.mes?.length||0);if(!f||lis('batima-reserve',0)===f||range)return;
  /* noté « rangé » seulement quand les douze portes sont vraiment arrivées ; sinon on recommence à la prochaine ouverture */
  range=setTimeout(async()=>{const ok=navigator.serviceWorker?.controller&&await Promise.all(ORDRE.map(k=>fetch('../js/'+adresse(k).slice(2)).then(r=>r.ok))).then(l=>l.every(Boolean),()=>false);if(ok)ecris('batima-reserve',f);range=0},1200)}

/* ——— la clé ——— */
const finCle=()=>{if(!S.cle)return 0;if(S.cle.fin)return S.cle.fin;const f=new Date(S.cle.t);f.setMonth(f.getMonth()+CLES.find(x=>x.id===S.cle.id).duree);return+f};
const ouvre=()=>finCle()>Date.now(),libre=(k,i)=>+i===0||ouvre()||!!S.mes?.includes(k); /* un formateur relit toujours sa porte */

/* ——— lampes : estimation de ce qu'il reste en mémoire (espacement croissant) ——— */
const PAS=[1,3,7,16,35,90],eclat=c=>{const m=S.mem[c];return m?Math.pow(.6,(Date.now()-m.t)/J/PAS[Math.min(m.r,5)]):0},
 echeance=c=>Math.ceil(PAS[Math.min(S.mem[c].r,5)]-(Date.now()-S.mem[c].t)/J),pales=()=>Object.keys(S.mem).filter(c=>eclat(c)<=.6).sort((a,b)=>eclat(a)-eclat(b));
const coupe=c=>{const j=c.lastIndexOf('-');return[c.slice(0,j),+c.slice(j+1)]},titre=c=>{const[k,i]=coupe(c);return PORTES[k].lecons[i]};
const suite=k=>PORTES[k].lecons.findIndex((_,i)=>!S.vus[k+'-'+i]);
/* ce qu'il y a de neuf, dans l'ordre : la porte en cours, puis ce que tu es venu chercher, puis le reste */
function neuf(){const der=S.log.filter(e=>e.min>1||e.i).at(-1)?.k,vus=new Set;return[der,...(ENVIES[S.envie]||[]),...ORDRE].filter(k=>k&&!vus.has(k)&&vus.add(k)).map(k=>({k,i:suite(k)})).filter(x=>x.i>=0&&libre(x.k,x.i))}
const moment=()=>{const h=new Date().getHours();return h<5?['Cette nuit','Bonsoir']:h<12?['Ce matin','Bonjour']:h<18?['Aujourd’hui','Bonjour']:['Ce soir','Bonsoir']};
const lundi=(d=new Date())=>{const x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-(x.getDay()+6)%7);return+x};

/* ——— décor ——— */
const verre=new Verre,fond=$('#fond');
function decor(nom,{pos=50,classe=''}={}){const src=`../img/${nom}.webp`,v=$('img:last-child',fond),p=PORTES[nom]||{c:'#f58fac',e:'#0d0d12'};fond.className='fond '+classe;
  document.body.style.setProperty('--c',p.c);document.body.style.setProperty('--e',p.e);
  if(v.getAttribute('src')!==src){const im=new Image;im.alt='';im.style.objectPosition=pos+'% 50%';im.src=src;im.className='entre';fond.append(im);im.decode().catch(()=>{}).then(()=>{im.classList.remove('entre');setTimeout(()=>$$('img',fond).slice(0,-1).forEach(x=>x.remove()),500)});verre.fond(im,fond,pos)}
  else verre.fond(v,fond,pos)}
let ici=0;const etage=n=>{const b=$('#etage');b.dataset.sens=n>ici?'haut':n<ici?'bas':'';$('b',b).textContent=n||'R';$('span',b).textContent=n?ETAGES[n-1].nom:'Hall';b.style.setProperty('--n',n);ici=n};
let voix;const dire=f=>{voix?.pause();voix=new Audio(`../voix/${f}.mp3`);voix.play().catch(()=>{});return voix};
/* les portes de l'ascenseur : seulement quand on monte vraiment */
function monter(k,suite){if(calme){suite();return}const b=$('#battants'),p=PORTES[k];b.style.cssText=p?teinte(k):'';b.hidden=false;$('b',b).textContent=p?.etage||'R';b.className='battants';void b.offsetWidth;b.classList.add('ferme');setTimeout(()=>{suite();b.classList.add('ouvre')},560);setTimeout(()=>{b.hidden=true},1300)}

const carreau=(cl,h)=>`<section class="carreau ${cl}">${h}</section>`,vitres=()=>$$('.cannelures',E).forEach(c=>verre.pose(c));
const LAMPE=(c,l,seul)=>{const[k]=coupe(c),j=echeance(c);return`<${seul?'div':`button type="button" data-raviver="${c}"`} class="lampe-m" style="${teinte(k)};--l:${l.toFixed(2)};--r:${Math.min(S.mem[c].r,5)}"><i></i><span>${titre(c)}</span>${seul?'':`<small>${l<=.6?'à raviver':j<=1?'tient jusqu’à demain':`tient ${j} jours`}</small>`}</${seul?'div':'button'}>`};

/* ——— CE SOIR ——— */
let duree;$('#navsoir').textContent=moment()[0];
function soir(){const n=neuf()[0],p=pales(),[k,i]=n?[n.k,n.i]:p.length?coupe(p[0]):['photo',0],P=PORTES[k],salut=moment()[1];decor(k,{pos:58});etage(P.etage);duree??=S.temps;
  const mem=Object.keys(S.mem).sort((a,b)=>eclat(a)-eclat(b)),d0=lundi(),sem=Array.from({length:7},(_,i)=>S.log.filter(e=>e.t>=d0+i*J&&e.t<d0+(i+1)*J).length),soirs=sem.filter(Boolean).length,auj=(new Date().getDay()+6)%7,ferme=!n&&!ouvre();
  E.className='verriere';
  E.innerHTML=`<section class="carreau clair"><img src="../img/${k}.webp" alt=""><h1>${salut}${S.nom?' '+esc(S.nom):''}. ${n?`On t’attend au ${ieme(P.etage)}.`:ferme?'Tu as poussé les douze portes.':'Tout l’immeuble est allumé.'}</h1>
      <div class="reprendre">${n?`<p><strong>${P.lecons[i]}</strong><span>${P.nom}, leçon ${i+1} sur 6. ${s_(P.min||4,'minute')}.</span></p><button class="sonne" type="button" data-lecon="${k}/${i}">Monter au ${ieme(P.etage)} étage</button>`:ferme?`<p><strong>Soixante leçons t’attendent derrière</strong><span>Une clé ouvre la suite de toutes les portes.</span></p><a class="sonne" href="#cle">Choisir ma clé</a>`:`<p><strong>Garde-le allumé</strong><span>Une lampe perd sa couleur quand la mémoire s’efface.</span></p>${p.length?`<button class="sonne" type="button" data-raviver="${p[0]}">Raviver une lampe</button>`:''}`}</div></section>`
   +carreau('concierge cannelures',`<h2>Le concierge</h2><fieldset><legend>Tu as combien de temps&nbsp;?</legend><div class="temps">${[5,15,30].map(t=>`<label><input type="radio" name="t" value="${t}" ${duree==t?'checked':''}><span>${t} min</span></label>`).join('')}</div></fieldset><ol id="trajet"></ol><p class="petit">Il mélange exprès les sujets : la mémoire préfère ça.</p>`)
   +carreau('memoire cannelures',`<h2>Tes lampes</h2>${mem.length?`<div class="lampes">${(mem.length>8?[...mem.slice(-5).reverse(),...mem.slice(0,3)]:mem).map(c=>LAMPE(c,eclat(c))).join('')}</div><p class="petit">Une lampe perd sa couleur à mesure que le geste s’oublie. C’est une estimation : une question suffit à la raviver.${mem.length>8?` <a href="#facade">Voir tes ${mem.length} lampes</a>`:''}</p>`:`<div class="lampes vides"><i></i><i></i><i></i><i></i></div><p class="petit">Chaque geste réussi allume une lampe ici. Elle perd sa couleur avec l’oubli, et une question la ravive.</p>`}`)
   +carreau('semaine cannelures',`<h2>${s_(soirs,'soir')} sur ${S.soirs}</h2><div class="jours" role="img" aria-label="Leçons et révisions de la semaine : ${sem.map((n,i)=>['lundi','mardi','mercredi','jeudi','vendredi','samedi','dimanche'][i]+' '+n).join(', ')}">${sem.map((n,i)=>`<div class="${i===auj?'auj':''}">${Array.from({length:4},(_,j)=>`<i class="${3-j<n?'on':''}"></i>`).join('')}<b>${'LMMJVSD'[i]}</b></div>`).join('')}</div><p class="petit">${soirs>=S.soirs?'Ta semaine est tenue. Le reste, c’est du plaisir.':`Une fenêtre, c’est une leçon ou une révision. Encore ${s_(S.soirs-soirs,'soir')} et ta semaine est tenue.`}</p>`)
   +carreau('papier cannelures',ticket())+carreau('heure cannelures',heure())
   +carreau('linges cannelures',portesEnCours());
  trajet();vitres()}
function portesEnCours(){const l=ORDRE.map(k=>({k,n:PORTES[k].lecons.filter((_,i)=>S.vus[k+'-'+i]).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n).slice(0,5);
  return`<h2>Tes portes</h2>${l.length?`<ul class="encours">${l.map(({k,n})=>`<li><a href="#porte/${k}" style="${teinte(k)}"><b>${PORTES[k].nom}</b><span aria-hidden="true">${Array.from({length:6},(_,i)=>`<i class="${S.vus[k+'-'+i]?'on':''}"></i>`).join('')}</span><small>${n} sur 6</small></a></li>`).join('')}</ul>`:'<p class="petit">Aucune porte poussée pour l’instant. La première leçon de chaque porte est ouverte.</p>'}<a class="lien" href="#etages">Voir les douze portes</a>`}
function trajet(){const n={5:1,15:3,30:6}[duree],p=pales(),l=neuf();
  /* une révision d'abord, puis du neuf : on mélange exprès les sujets */
  const e=[...p.slice(0,duree>5?2:l.length?0:1).map(c=>({c,r:1})),...l.map(x=>({c:x.k+'-'+x.i}))].slice(0,n);
  $('#trajet').innerHTML=e.map(({c,r})=>{const[k,i]=coupe(c),P=PORTES[k];return`<li><button type="button" ${r?`data-raviver="${c}"`:`data-lecon="${k}/${i}"`} style="${teinte(k)}"><span class="plaque">${P.etage}</span><span><b>${P.lecons[i]}</b><small>${r?'À raviver, une question':`${P.nom}, ${P.min||4} min`}</small></span></button></li>`}).join('')||'<li class="petit">Tout est allumé. Repose-toi, ou refais un geste pour le plaisir depuis les étages.</li>'}
function heure(){const h=Array(24).fill(0),ok=Array(24).fill(0),c=Array(24).fill(0);S.log.forEach(e=>{const x=new Date(e.t).getHours();h[x]+=e.min;c[x]++;ok[x]+=e.ok?1:0});const m=Math.max(1,...h);
  const T=[['le matin',5,12],['l’après-midi',12,18],['le soir',18,24]].map(([n,a,b])=>({n,c:c.slice(a,b).reduce((x,y)=>x+y,0),ok:ok.slice(a,b).reduce((x,y)=>x+y,0)})).filter(x=>x.c>1).sort((a,b)=>b.ok/b.c-a.ok/a.c);
  const t=S.log.length<6?`Encore ${s_(6-S.log.length,'geste')} et je te dirai à quelle heure tu apprends le mieux.`:T.length>1?`Tu réussis du premier coup ${T[0].ok} fois sur ${T[0].c} ${T[0].n}, contre ${T.at(-1).ok} sur ${T.at(-1).c} ${T.at(-1).n}.`:`Tu apprends surtout ${T[0]?.n||'le soir'}.`;
  return`<h2>Ton heure</h2><div class="barres" role="img" aria-label="Minutes d’apprentissage selon l’heure">${h.slice(6).map((v,i)=>`<i style="--v:${v/m}" ${v?`data-bulle="${i+6} h : ${v} min"`:''}></i>`).join('')}</div><p class="axe"><span>6 h</span><span>12 h</span><span>18 h</span><span>minuit</span></p><p class="petit">${t}</p>`}
/* ticket du mois : la part des formateurs suit les minutes, plus cinq par geste réussi */
function ticket(grand){const d=new Date,deb=+new Date(d.getFullYear(),d.getMonth(),1),mois=d.toLocaleDateString('fr-FR',{month:'long'}),P={};S.log.filter(e=>e.t>=deb).forEach(e=>P[e.k]=(P[e.k]||0)+e.min+(e.g||e.ok?REGLES.gesteMin:0));const tot=Object.values(P).reduce((a,b)=>a+b,0),c=ouvre()&&CLES.find(x=>x.id===S.cle.id);
  if(!c)return`<div class="ticket"><h2>Ton ticket</h2><p>Pas de clé, pas de ticket. La première leçon de chaque porte est ouverte.</p><p>Avec une clé, tu verras ici à qui va ton argent.</p><a class="lien" href="#cle">Voir les clés</a></div>`;
  const eur=S.cle.eur,f=x=>eur?nb(x,2)+'\u00a0€':da(x),r=recu((eur?c.eur:c.da)/c.duree),l=Object.entries(P).sort((a,b)=>b[1]-a[1]);
  return`<div class="ticket"><h2>Ticket ${/^[ao]/.test(mois)?'d’':'de '}${mois}</h2><dl><div class="gros"><dt>Ta clé, ce mois-ci</dt><dd>${f(r.prix)}</dd></div>${grand?`<div><dt>TVA</dt><dd>−${f(r.tva)}</dd></div><div><dt>Frais de carte</dt><dd>−${f(r.frais)}</dd></div>`:''}<div class="gros"><dt>Aux portes que tu regardes</dt><dd>${f(r.formateurs)}</dd></div>${l.length?l.slice(0,grand?12:4).map(([k,v])=>`<div><dt>${PORTES[k].nom}</dt><dd>${f(r.formateurs*v/tot)}</dd></div>`).join(''):'<div><dt>Rien regardé pour l’instant : ta part ira au tournage de nouvelles leçons.</dt></div>'}${grand?`<div class="gros"><dt>À la maison</dt><dd>${f(r.maison)}</dd></div>`:''}</dl>${grand?'<p class="petit">Quand une porte n’a pas encore de formateur, sa part est mise de côté pour tourner ses leçons avec la personne qui la prendra.</p>':''}</div>`}

/* ——— ÉTAGES ——— */
const sansAcc=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();let oeil;
function etages(){decor('hall',{classe:'voile'});etage(0);E.className='etages';const vues=k=>PORTES[k].lecons.filter((_,i)=>S.vus[k+'-'+i]).length,tout=ORDRE.filter(vues).length;
  const dit=tout?`Une pièce prend sa couleur quand tu y as appris quelque chose. ${tout<12?`Encore ${12-tout} à allumer.`:'Elles sont toutes allumées.'}`:'Une pièce prend sa couleur quand tu y as appris quelque chose. Choisis la première.';
  E.innerHTML=`<header><h1>Les étages</h1><label class="cherche"><span class="vh">Chercher un métier ou un geste</span><input type="search" placeholder="Un métier, un geste…" autocomplete="off" enterkeyhint="search"></label></header><p class="petit" id="trouve" aria-live="polite">${dit}</p>
  <div class="tour">${[...ETAGES].reverse().map(e=>`<section><h2><b>${e.n}</b>${e.nom}</h2><div>${e.portes.map(k=>{const p=PORTES[k],n=vues(k);return`<a class="piece ${n?'allumee acquise':''}" href="#porte/${k}" data-k="${k}" style="${teinte(k)}"><img src="../img/${k}.webp" alt="" loading="lazy" width="1440" height="1080"><span class="etiq"><strong>${p.nom}</strong><small>${n?`${n} leçon${n>1?'s':''} sur 6`:p.titre}</small></span></a>`}).join('')}</div></section>`).join('')}</div><p class="petit" id="trouvees" hidden></p>`;
  oeil?.disconnect();if(matchMedia('(hover:none)').matches){oeil=new IntersectionObserver(l=>l.forEach(x=>x.target.classList.toggle('allumee',x.isIntersecting||x.target.classList.contains('acquise'))),{rootMargin:'-34% 0px -34% 0px'});$$('.piece',E).forEach(x=>oeil.observe(x))}
  $('input',E).oninput=e=>{const q=sansAcc(e.target.value.trim()),R=$('#trouvees');let n=0;const l=[];$$('.piece',E).forEach(x=>{const k=x.dataset.k,p=PORTES[k],m=q&&p.lecons.map((t,i)=>[t,i]).filter(([t])=>sansAcc(t).includes(q)),o=!q||m.length||sansAcc([p.nom,p.titre,p.geste,ETAGES[p.etage-1].nom].join(' ')).includes(q);if(o)n++;if(q)m.forEach(([t,i])=>l.push(`<a href="#lecon/${k}/${i}" style="${teinte(k)}"><i class="plaque">${p.etage}</i>${t}</a>`));x.classList.toggle('allumee',q?!!o:x.classList.contains('acquise'));x.classList.toggle('hors',!o)});
    $$('.tour section',E).forEach(s=>s.classList.toggle('hors',!$('.piece:not(.hors)',s)));R.hidden=!l.length;R.className='trouvees';R.innerHTML=l.slice(0,6).join('');if(l.length)$('#trouve').after(R);
    const v=esc(e.target.value.trim());$('#trouve').innerHTML=!q?dit:n?`${s_(n,'porte')} pour « ${v} »`:`Aucune porte pour « ${v} ». Ce serait une bonne porte à ouvrir : <a href="../createurs/">tu connais quelqu’un ?</a>`}}

/* ——— PORTE ——— */
function porte(k){const p=PORTES[k];if(!p)return aller('etages');decor(k,{pos:50});etage(p.etage);E.className='porte';const n=suite(k),i=n<0?0:n,qui=TENUE(k);
  E.innerHTML=`<a class="retour" href="#etages">Les étages</a><section class="carreau cannelures fiche"><p class="ou"><span class="plaque">${p.etage}</span>${p.nom}, porte de ${p.cote}</p><h1>${p.titre}</h1><p class="geste">${p.geste}</p>
   <div class="suite">${libre(k,i)?`<button class="sonne" type="button" data-lecon="${k}/${i}">${n<0?'Refaire la première leçon':i?`Leçon ${i+1}, ${p.min||4} minutes`:`Commencer, ${p.min||4} minutes`}</button>`:'<a class="sonne" href="#cle">Ouvrir la suite avec une clé</a>'}<button class="lien" type="button" id="interphone">Écouter l’interphone</button></div>
   <ol class="prog">${p.lecons.map((l,i)=>{const vu=S.vus[k+'-'+i],o=libre(k,i);return`<li class="${vu?'on':''}"><a href="${o?`#lecon/${k}/${i}`:'#cle'}"><i>${i+1}</i><span>${l}</span><small>${vu?'apprise':o?i?'':'ouverte à tous':'avec une clé'}</small></a></li>`}).join('')}</ol>
   ${p.mention?`<p class="mention">${p.mention}</p>`:''}
   ${(S.questions||[]).filter(q=>q.k===k).map(q=>`<div class="echange"><b>${esc(q.texte)}</b><p>${q.reponse?esc(q.reponse):'<span class="petit">Pas encore de réponse.</span>'}</p></div>`).join('')}
   <dl class="dates"><div><dt>Écrit par</dt><dd>${qui||'la maison'}</dd></div><div><dt>Relu en</dt><dd>${p.verifie}</dd></div><div><dt>À revoir avant</dt><dd>${p.perime}</dd></div></dl>
   ${qui?'':'<p class="petit">Cette porte cherche son formateur : quelqu’un du métier qui reprendra ces leçons, et qui sera payé à la minute regardée. <a href="../createurs/">Ouvrir une porte</a></p>'}</section>`;
  $('#interphone').onclick=e=>{const b=e.currentTarget;b.textContent=`« ${p.voix} »`;b.classList.add('parle');dire(k)};vitres()}

/* ——— LEÇON : regarde, fais, retiens ——— */
let fin=()=>{};const arabe=()=>window.speechSynthesis?.getVoices().find(v=>v.lang.startsWith('ar'));window.speechSynthesis?.getVoices();
function lire(txt,ar){const p=window.speechSynthesis;if(!p)return;p.cancel();const u=new SpeechSynthesisUtterance(txt.replace(/<[^>]+>/g,'').replace(/[«»]/g,''));u.lang=ar?'ar':'fr-FR';const v=ar?arabe():p.getVoices().find(v=>v.lang==='fr-FR'&&v.localService)||p.getVoices().find(v=>v.lang.startsWith('fr'));if(v)u.voice=v;u.rate=.98;p.speak(u)}
async function lecon(k,n){n=+n||0;const p=PORTES[k];if(!p||!p.lecons[n])return aller('etages');if(!libre(k,n))return aller('cle');
  const cle=k+'-'+n,ici=location.hash;decor(k);etage(p.etage);document.body.classList.add('plein');E.className='lecon';fin=()=>{document.body.classList.remove('plein');fin=()=>{}};
  const ar=()=>S.lang==='ar',tx=a=>ar()?a[1]:a[0],sait='speechSynthesis'in window;
  E.innerHTML=`<div class="scene"><div class="camera"><img src="../img/${k}.webp" alt=""></div><div class="oeuf" hidden></div></div><header><a class="retour" href="#porte/${k}">Quitter</a><ol class="phases" aria-label="Étapes"><li>Regarde</li><li>Fais</li><li>Retiens</li></ol><button type="button" class="langue" aria-pressed="${ar()}"><span class="${ar()?'':'on'}">Français</span><span lang="ar" class="${ar()?'on':''}">الدارجة</span></button></header><div class="table" aria-live="polite"><div class="carte"><p class="petit">La porte s’ouvre…</p></div></div>`;
  let L;try{L=(await lecons(k))[n]}catch{if(location.hash===ici)$('.table',E).innerHTML='<div class="carte"><p class="dit">Cette leçon n’a pas pu être chargée.</p><p class="petit">Vérifie ta connexion, puis réessaie.</p><div class="suite"><button type="button" class="sonne" id="encore">Réessayer</button></div></div>',$('#encore')&&($('#encore').onclick=()=>routeur());return}
  if(location.hash!==ici)return;
  if(!L)return aller('cle');
  let premier=true,t0=Date.now(),cache=0,reussi=false,oeuf,menage;const veille=()=>{document.hidden?cache-=Date.now():cache+=Date.now()};document.addEventListener('visibilitychange',veille);
  const franchit=x=>{if(S.compte&&!temoin&&(S.pas[cle]??-1)<x)S.pas[cle]=x};franchit(0);
  const cam=$('.camera',E),T=$('.table',E),ph=i=>{E.dataset.phase=i;$$('.phases li',E).forEach((l,j)=>{l.classList.toggle('on',j<=i);j===i?l.setAttribute('aria-current','step'):l.removeAttribute('aria-current')})};
  /* la caméra vise un point de la maquette sans jamais montrer les bords */
  let viseur=null;const vise=c=>{viseur=c;const sc=cam.parentElement,W=cam.offsetWidth,H=cam.offsetHeight,z=c?c[2]*Math.min(1,sc.offsetWidth/W*1.35):1,dx=50*sc.offsetWidth/W/z,dy=50*sc.offsetHeight/H/z,b=(v,d)=>d>=50?50:Math.max(d,Math.min(100-d,v));cam.style.transform=`translate(-50%,-50%) scale(${Math.max(1,z)}) translate(${50-b(c?c[0]:50,dx)}%,${50-b(c?c[1]:50,dy)}%)`};
  const taille=()=>vise(viseur);addEventListener('resize',taille);
  let i=0,rendu;const phrase=s=>`<p class="dit" ${ar()?'lang="ar" dir="rtl"':''}>${s}</p>`,HP=()=>sait&&(!ar()||arabe())?`<button type="button" class="hp" aria-pressed="${!!S.lu}" aria-label="Lire à voix haute"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9.5v5h3.500L12 19V5L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11"/></svg></button>`:'';
  const ecoute=t=>{const b=$('.hp',T);if(b)b.onclick=()=>{S.lu=!S.lu;garde();b.setAttribute('aria-pressed',S.lu);S.lu?lire(t,ar()):speechSynthesis.cancel()};if(sait){speechSynthesis.cancel();if(S.lu&&b)lire(t,ar())}};
  function regarde(){ph(0);rendu=regarde;
    if(L.oeuf){$('.oeuf',E).hidden=false;T.innerHTML=`<div class="carte"><div id="dit"></div><div class="suite"><button class="sonne" type="button" id="jouer">Écouter la leçon</button><button class="lien" type="button" id="passer">Passer au geste</button></div></div>`;
      oeuf??=monterOeuf($('.oeuf',E),{surPhrase:(s,j)=>{lignes=[s,L.ar[j]||s];$('#dit')&&($('#dit').innerHTML=phrase(tx(lignes)))},surFin:()=>{if(E.dataset.phase==='0')fais()},surConseil:s=>{const c=$('#conseil');if(c)c.textContent=s;premier&&=reussi||!/Trop/.test(s)},surOk:gagne});
      $('#dit').innerHTML=phrase(tx(lignes));$('#jouer').onclick=e=>{e.target.closest('button').hidden=true;oeuf.jouer()};$('#passer').onclick=fais;return}
    franchit(i);const c=L.c[i],d=ar()?c[4]:c[3];vise(c);T.innerHTML=`<div class="carte"><p class="nieme">${p.lecons[n]}</p>${phrase(d)}<div class="suite"><button class="sonne" type="button">${i<L.c.length-1?'Continuer':'À moi'}</button>${i?'<button class="lien" type="button">Revenir</button>':''}<span class="points">${L.c.map((_,j)=>`<i class="${j<=i?'on':''}"></i>`).join('')}</span>${HP()}</div></div>`;ecoute(d);
    $('.sonne',T).onclick=()=>{if(i<L.c.length-1){i++;regarde()}else fais()};const r=$('.lien',T);if(r)r.onclick=()=>{i--;regarde()}}
  let lignes=['Un œuf, une table, une lampe. Quatre minutes suffisent.',L.ar?.[0]||''];
  function fais(){ph(1);franchit(3);vise(null);window.speechSynthesis?.cancel();rendu=()=>{const c=$('.consigne',T);c.textContent=tx(L.k);c.lang=ar()?'ar':'fr';c.dir=ar()?'rtl':'ltr'};
    if(L.oeuf){T.innerHTML='<div class="carte"><h1 class="consigne"></h1><p id="conseil" class="petit">Fais glisser la lampe sur l’image.</p></div>';oeuf.liberer()}
    else{T.innerHTML='<div class="etabli"><h1 class="consigne"></h1><div class="zone"></div></div>';const rate=()=>{premier=false};menage=L.e.t==='libre'?L.e.faire($('.zone',T),gagne,rate):EXOS[L.e.t](L.e,$('.zone',T),gagne,rate);T.scrollTop=0}rendu()}
  function gagne(){if(reussi)return;reussi=true;const min=Math.max(1,Math.min(15,Math.round((Date.now()-t0-Math.max(0,cache))/6e4)||1));S.vus[cle]=1;S.mem[cle]??={r:0,t:0};S.mem[cle].t=Date.now();S.log.push({t:Date.now(),k,i:n,min,ok:premier?1:0,g:1});franchit(4);garde();
    const z=$('.etabli',T)||$('.carte',T),b=document.createElement('button');b.type='button';b.className='sonne';b.id='ok';b.textContent='C’est réussi. Continuer';b.onclick=retiens;z.append(b);b.scrollIntoView({block:'nearest',behavior:calme?'auto':'smooth'})}
  function retiens(){ph(2);menage?.();menage=null;rendu=retiens;const m=n<5&&!S.vus[k+'-'+(n+1)]?{k,i:n+1}:neuf()[0],o=m&&libre(m.k,m.i);
    T.innerHTML=`<div class="carte retiens">${LAMPE(cle,1,true)}<p class="gros" ${ar()?'lang="ar" dir="rtl"':''}>${tx(L.r)}</p><p class="petit">Une lampe de plus chez toi. Elle perdra sa couleur : je te poserai la question ${S.mem[cle].r?'dans '+PAS[Math.min(S.mem[cle].r,5)]+' jours':'demain'}.</p><div class="suite">${m?o?`<button class="sonne" type="button" data-lecon="${m.k}/${m.i}">Encore une : ${PORTES[m.k].lecons[m.i]}</button>`:'<a class="sonne" href="#cle">Ouvrir la suite avec une clé</a>':''}<a class="${m?'lien':'sonne'}" href="#soir">Rentrer chez moi</a>${S.compte&&!temoin?'<button type="button" class="lien" id="sonner">Poser une question</button>':''}</div></div>`;const q=$('#sonner',T);if(q)q.onclick=()=>sonner(k,n);if(S.lu)lire(tx(L.r),ar())}
  $('.langue',E).onclick=e=>{S.lang=ar()?'fr':'ar';garde();const b=e.currentTarget;b.setAttribute('aria-pressed',ar());$$('span',b).forEach((s,j)=>s.classList.toggle('on',(j===1)===ar()));rendu()};
  fin=()=>{oeuf?.fermer();menage?.();window.speechSynthesis?.cancel();removeEventListener('resize',taille);document.removeEventListener('visibilitychange',veille);document.body.classList.remove('plein');if(Object.keys(S.pas).length)garde();fin=()=>{}};regarde()}

/* ——— FAÇADE ——— */
function facade(){decor('terrasse',{pos:50,classe:'voile'});etage(6);E.className='facade';const n=Object.keys(S.vus).length,min=S.log.reduce((a,e)=>a+e.min,0),mem=Object.keys(S.mem).sort((a,b)=>eclat(a)-eclat(b)),d0=lundi()-11*7*J,js={};S.log.forEach(e=>{const j=Math.floor((e.t-d0)/J);js[j]=(js[j]||0)+e.min});const auj=Math.floor((Date.now()-d0)/J);
  E.innerHTML=`<header><h1>${n?`${s_(n,'fenêtre')} allumée${n>1?'s':''} sur 72`:'72 fenêtres à allumer'}</h1><p>${n?`${s_(min,'minute')} passée${min>1?'s':''} dans l’immeuble.`:'Chaque leçon terminée en allume une.'}</p></header>
  <div class="bat">${[...ETAGES].reverse().map(e=>`<div class="niv"><b>${e.n}</b>${e.portes.map(k=>`<a href="#porte/${k}" style="${teinte(k)}" aria-label="${PORTES[k].nom}, ${PORTES[k].lecons.filter((_,i)=>S.vus[k+'-'+i]).length} leçons sur 6"><strong>${PORTES[k].nom}</strong><span>${PORTES[k].lecons.map((l,i)=>`<i class="${S.vus[k+'-'+i]?'on':''}" data-bulle="${l}"></i>`).join('')}</span></a>`).join('')}</div>`).join('')}<div class="niv rdc" aria-hidden="true"><i class="porche"></i></div></div>
  <div class="cote"><section class="carreau cannelures saison"><h2>Douze semaines</h2><div class="cal" role="img" aria-label="Minutes par jour sur douze semaines">${Array.from({length:84},(_,j)=>`<i class="${j>auj?'futur':js[j]?'on':''}" style="--v:${Math.min(1,(js[j]||0)/8).toFixed(2)}" ${js[j]?`data-bulle="${new Date(d0+j*J+432e5).toLocaleDateString('fr-FR',{day:'numeric',month:'long'})} : ${js[j]} min"`:''}></i>`).join('')}</div><p class="petit">Une colonne par semaine, une case par jour. Un jour vide n’efface rien.</p></section>
  <section class="carreau cannelures toutes"><h2>${mem.length?s_(mem.length,'lampe'):'Tes lampes'}</h2>${mem.length?`<div class="lampes">${mem.map(c=>LAMPE(c,eclat(c))).join('')}</div>`:'<p class="petit">Un geste réussi, une lampe. Touche-la quand elle perd sa couleur : je te poserai une question.</p>'}</section></div>`;vitres()}

/* ——— CLÉ ——— */
let eur=false;
const CLE='<svg viewBox="0 0 74 150" aria-hidden="true"><circle cx="37" cy="26" r="19" fill="none" stroke="currentColor" stroke-width="7"/><path d="M37 44v98M37 104h18v11H37M37 124h13v11H37" fill="none" stroke="currentColor" stroke-width="8"/></svg>';
const jour=t=>new Date(t).toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
function cle(id){decor('hall',{classe:'voile'});etage(0);E.className='cle';const c=S.cle&&CLES.find(x=>x.id===S.cle.id);
  if(id==='merci'){if(EN_LIGNE)return merci();id=''}
  if(c&&ouvre()&&!id){const reste=Math.max(0,Math.ceil((finCle()-Date.now())/J)),age=(Date.now()-S.cle.t)/J;
    E.innerHTML=`<header><h1>${c.nom}</h1><p>Elle ouvre toutes les portes jusqu’au ${jour(finCle())}. Encore ${s_(reste,'jour')} devant toi.</p></header><div class="deux"><div class="mienne">${CLE}<p>Elle ne se renouvelle pas toute seule. Une semaine avant la fin, je te demande si tu restes.</p>${age<7&&!temoin?'<button type="button" class="lien" id="rendre">Rendre la clé et être remboursé</button>':''}<a class="lien" href="#cle/an">Prolonger</a></div><div class="carreau cannelures papier">${ticket(1)}</div></div>`;
    const r=$('#rendre');if(r)r.onclick=()=>demande('<h2>Rendre la clé&nbsp;?</h2><p>Tu as sept jours pour changer d’avis. La clé s’arrête tout de suite, et tu es remboursé sur ton moyen de paiement. Tes lampes et tes fenêtres restent.</p>',[['Rendre la clé',async()=>{if(EN_LIGNE){try{const d=await appel('/rembourser',{});S.cle=null;garde();demande(`<h2>C’est fait</h2><p>${esc(d.message)}</p>`,[['Fermer',routeur]])}catch(e){demande(`<h2>Pas encore</h2><p>${esc(e.message)}</p>`,[['Fermer',()=>{}]])}}else{S.cle=null;garde();routeur()}}],['La garder',()=>{}]])}
  else{const ch=CLES.find(x=>x.id===id)||CLES[2],pr=x=>eur?nb(x.eur)+'\u00a0€':da(x.da);
    E.innerHTML=`<header><h1>${c&&ouvre()?'Prolonge ta clé':c?'Ta clé est arrivée au bout':'Choisis ta clé'}</h1><p>${c&&ouvre()?`Le temps s’ajoute après le ${jour(finCle())}.`:'Elle ouvre les soixante-douze leçons.'} Payée une fois, elle ne se renouvelle pas toute seule. Sept jours pour la rendre.</p><div class="temps monnaie"><label><input type="radio" name="m" value="da" ${eur?'':'checked'}><span>Dinars</span></label><label><input type="radio" name="m" value="eur" ${eur?'checked':''}><span>Euros</span></label></div></header>
    <form class="comptoir"><fieldset class="cles"><legend class="vh">Durée</legend>${CLES.map(x=>`<label><input type="radio" name="c" value="${x.id}" ${x===ch?'checked':''}><span>${CLE}<strong>${x.nom}</strong><b>${pr(x)}</b><small>${x.duree>1?`${eur?nb(x.eur/x.duree)+'\u00a0€':da(x.da/x.duree)} par mois`:'pour un mois'}</small></span></label>`).join('')}</fieldset>
    <div class="payer"><fieldset class="moyens"><legend>Tu paies avec</legend>${(eur?['Visa ou Mastercard']:['Edahabia','CIB']).map((m,i)=>`<label><input type="radio" name="p" value="${['edahabia','cib'][i]}" ${i?'':'checked'}><span>${m}</span></label>`).join('')}</fieldset><button class="sonne" type="submit">${EN_LIGNE?'Payer et recevoir la clé':'Recevoir la clé'}</button><p class="petit" id="etat" aria-live="polite">${EN_LIGNE?'En payant, tu acceptes les <a href="../legal/#conditions">conditions</a>. Le numéro de ta carte ne passe jamais par Batima.':'Démonstration : aucun paiement n’est fait et aucun numéro de carte n’est demandé.'}</p></div></form>`;
    $('.monnaie',E).onchange=e=>{eur=e.target.value==='eur';cle($('[name=c]:checked',E).value)};
    $('form',E).onsubmit=async e=>{e.preventDefault();const id=$('[name=c]:checked',E).value;
      if(EN_LIGNE){if(!S.compte){suiteEntrer='cle/'+id;return aller('entrer')}const b=$('button[type=submit]',E);b.disabled=true;$('#etat').textContent='Ouverture du paiement…';
        try{const d=await appel('/payer',{cle:id,monnaie:eur?'eur':'da',moyen:$('[name=p]:checked',E).value,de:venuDe()});location.href=d.url}catch(x){b.disabled=false;$('#etat').textContent=x.message}return}
      const t=c&&ouvre()?finCle():Date.now(),f=new Date(t);f.setMonth(f.getMonth()+CLES.find(x=>x.id===id).duree);S.cle={id,t:Date.now(),fin:+f,eur};garde();history.replaceState(null,'','#cle');cle();$('.mienne',E).classList.add('neuve')}}
  vitres()}
/* retour du paiement : la banque confirme au serveur, on attend sa réponse */
async function merci(){E.innerHTML='<header><h1>On prépare ta clé</h1><p id="etat" aria-live="polite">La banque confirme ton paiement. Quelques secondes suffisent en général.</p></header>';
  for(let i=0;i<12&&location.hash==='#cle/merci';i++){try{const d=await appel('/etat');recoit(d);if(ouvre()&&(!d.attente)){history.replaceState(null,'','#cle');cle();$('.mienne',E)?.classList.add('neuve');return}}catch{}await new Promise(r=>setTimeout(r,2500))}
  if(location.hash==='#cle/merci')$('#etat').innerHTML='La banque met plus de temps que prévu. Ta clé arrivera toute seule, et un message partira à ton adresse. Si rien ne vient, <a href="../aide/">écris-nous</a>.'}

/* ——— ENTRER : une adresse, un code, pas de mot de passe ——— */
let suiteEntrer='';
function entrer(vers){if(!EN_LIGNE)return aller('moi');if(vers)suiteEntrer='>'+vers;decor('hall');etage(0);$('#cabine').hidden=true;E.className='hall';let mail='';
  const cadre=h=>{E.innerHTML=`<a class="logo" href="../" aria-label="Batima, retour au site">${LOGO}batima</a><div class="accueil"><div class="carreau cannelures">${h}</div></div>`;vitres()};
  const un=()=>{cadre(`<h1>Où t’envoyer ton code&nbsp;?</h1><p>Pas de mot de passe. Un code à six chiffres arrive dans ta boîte, et tu entres.</p><form><label class="vh" for="mail">Ton adresse e-mail</label><input id="mail" type="email" autocomplete="email" inputmode="email" placeholder="ton adresse e-mail" value="${esc(mail)}" required><button class="sonne">Recevoir le code</button></form><p class="petit" id="etat" aria-live="polite"></p><p class="aussi"><a class="lien" href="#soir">Pas maintenant</a></p>`);
    $('form',E).onsubmit=async e=>{e.preventDefault();mail=$('#mail').value.trim();const b=$('.sonne',E);b.disabled=true;try{await appel('/code',{mail});deux()}catch(x){b.disabled=false;$('#etat').textContent=x.message}}};
  const deux=()=>{cadre(`<h1>Le code est parti</h1><p>Regarde dans ${esc(mail)}, et dans les indésirables. Il est valable dix minutes.</p><form><label class="vh" for="code">Code à six chiffres</label><input id="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]{6,7}" maxlength="7" placeholder="000 000" required><button class="sonne">Entrer</button></form><p class="petit" id="etat" aria-live="polite"></p><p class="aussi"><button type="button" class="lien" id="autre">Changer d’adresse</button></p>`);$('#code').focus();$('#autre').onclick=un;
    $('form',E).onsubmit=async e=>{e.preventDefault();const b=$('.sonne',E);b.disabled=true;try{const d=await appel('/entrer',{mail,code:$('#code').value.replace(/\D/g,''),nom:S.nom});recoit(d);await synchro();const s=suiteEntrer||'soir';suiteEntrer='';if(!S.nom)S.nom=mail.split('@')[0].slice(0,24);ecris('batima',S);if(s[0]==='>'&&['>studio','>loge'].includes(s))location.href='../'+s.slice(1)+'/';else location.hash=s}catch(x){b.disabled=false;$('#etat').textContent=x.message}}};un()}

/* ——— MOI ——— */
const VEUX={vendre:'Vendre et gagner ma vie',mains:'Fabriquer de mes mains',ia:'Comprendre l’IA',tete:'Être mieux dans ma tête'};
let invite;addEventListener('beforeinstallprompt',e=>{e.preventDefault();invite=e;if(E.className==='moi')moi()});
const pose=()=>matchMedia('(display-mode:standalone)').matches||navigator.standalone,pomme=()=>/iPhone|iPad/.test(navigator.userAgent);
function moi(){decor('hall',{classe:'voile'});etage(0);E.className='moi';
  const inst=pose()?'':invite?'<button type="button" class="sonne" id="installer">Installer Batima</button><p class="petit">Une icône sur ton téléphone, et les leçons déjà ouvertes marchent sans connexion.</p>':pomme()?'<p>Dans Safari, touche le bouton Partager, puis « Sur l’écran d’accueil ». Batima s’ouvrira comme une application.</p>':'<p>Dans le menu de ton navigateur, choisis « Installer l’application » ou « Ajouter à l’écran d’accueil ».</p>';
  E.innerHTML=`<header><h1>${temoin?'L’appartement témoin':`Chez ${esc(S.nom)||'toi'}`}</h1>${temoin?'<p>Un exemple rempli, pour voir à quoi ressemble un tableau de bord après un mois.</p>':''}</header>
  ${temoin?'<button type="button" class="sonne" data-sortir>Emménager pour de vrai</button>':`<form id="regl" class="carreau cannelures"><h2>Réglages</h2><label>Ton prénom<input name="nom" value="${esc(S.nom)}" maxlength="24" autocomplete="given-name"></label><label>Soirs par semaine<select name="soirs">${[2,3,5].map(n=>`<option ${S.soirs===n?'selected':''}>${n}</option>`).join('')}</select></label><label>Tu viens pour<select name="envie">${Object.entries(VEUX).map(([k,v])=>`<option value="${k}" ${S.envie===k?'selected':''}>${v}</option>`).join('')}</select></label><label>Langue des leçons<select name="lang"><option value="fr" ${S.lang==='fr'?'selected':''}>Français</option><option value="ar" ${S.lang==='ar'?'selected':''}>Darija</option></select></label><label class="coche"><input type="checkbox" name="lu" ${S.lu?'checked':''}>Lire les leçons à voix haute</label></form>`}
  <section class="carreau cannelures"><h2>Ne pas oublier</h2><p>Ajoute tes soirs à ton agenda : il te préviendra tout seul, sans que Batima t’envoie quoi que ce soit.</p><label class="ligne">À quelle heure&nbsp;?<input type="time" id="hh" value="20:30"></label><button type="button" class="sonne" id="agenda">Ajouter à mon agenda</button></section>
  ${inst?`<section class="carreau cannelures"><h2>Sur ton téléphone</h2>${inst}</section>`:''}
  ${temoin?'':`<section class="carreau cannelures"><h2>Tes données</h2><p>${S.compte?`Ton compte : ${esc(S.compte)}. Tes leçons te suivent sur tous tes appareils.`:EN_LIGNE?'Sans compte, tout reste dans ce téléphone. Avec une adresse, tes leçons te suivent.':'Tout est rangé dans ce téléphone. Rien n’est envoyé.'}</p><div class="actes">${EN_LIGNE?S.compte?'<button type="button" class="lien" id="sortirc">Me déconnecter</button>':'<a class="lien" href="#entrer">Retrouver ou créer mon compte</a>':''}<button type="button" class="lien" id="export">Télécharger mes données</button><button type="button" class="lien" id="vider">Tout effacer</button></div></section>`}
  <nav class="bas"><a href="../aide/">Aide</a><a href="../legal/#conditions">Conditions</a><a href="../legal/#donnees">Tes données</a><a href="../createurs/">Ouvrir une porte</a><a href="../">Le site</a></nav>`;
  vitres();const r=$('#regl');if(r){r.onsubmit=e=>e.preventDefault();r.onchange=()=>{const f=new FormData(r);S.nom=f.get('nom').trim().slice(0,24)||S.nom;S.soirs=+f.get('soirs');S.envie=f.get('envie');S.lang=f.get('lang');S.lu=!!f.get('lu');garde();boite()}}
  const i=$('#installer');if(i)i.onclick=async()=>{invite.prompt();await invite.userChoice;invite=null;moi()};
  $('#agenda').onclick=()=>{const[h,m]=($('#hh').value||'20:30').split(':'),jrs={2:'MO,TH',3:'MO,WE,SA',5:'SU,MO,TU,WE,TH'}[S.soirs]||'MO,WE,SA',d=new Date();d.setDate(d.getDate()+1);const J8=`${d.getFullYear()}${String(d.getMonth()+1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`;
    telecharge('batima.ics','text/calendar',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Batima//FR','BEGIN:VEVENT',`UID:soir-${Date.now()}@batima`,`DTSTAMP:${new Date().toISOString().replace(/[-:]|\.\d+/g,'')}`,`DTSTART:${J8}T${h}${m}00`,'DURATION:PT15M',`RRULE:FREQ=WEEKLY;BYDAY=${jrs}`,'SUMMARY:Batima\\, une leçon',`DESCRIPTION:${location.origin+location.pathname}`,'BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Quatre minutes suffisent','TRIGGER:PT0S','END:VALARM','END:VEVENT','END:VCALENDAR'].join('\r\n'))};
  const x=$('#export');if(x)x.onclick=()=>telecharge('batima-mes-donnees.json','application/json',JSON.stringify(S,null,2));
  const o=$('#sortirc');if(o)o.onclick=async()=>{await appel('/sortir',{}).catch(()=>{});localStorage.removeItem('batima');charge();location.hash='';routeur()};
  const v=$('#vider');if(v)v.onclick=()=>demande(`<h2>Tout effacer&nbsp;?</h2><p>Tes fenêtres, tes lampes et ton nom seront effacés${S.compte?' du téléphone et du serveur. Une clé en cours sera perdue':' de ce téléphone'}. On ne peut pas revenir en arrière.</p>`,[['Tout effacer',async()=>{if(S.compte){try{await appel('/compte',undefined,'DELETE')}catch(e){return demande(`<h2>Rien n’a été effacé</h2><p>${esc(e.message)}</p>`,[['Fermer',()=>{}]])}}localStorage.removeItem('batima');charge();location.hash='';routeur()}],['Garder',()=>{}]])}
function telecharge(nom,type,txt){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([txt],{type}));a.download=nom;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)}

/* ——— EMMÉNAGER ——— */
function hall(pas=0){decor('hall',{pos:50});$('#cabine').hidden=true;E.className='hall';const N={...S};
  const vue=[()=>`<div class="lettre"><span id="etiq">${esc(N.nom)||'Ton nom'}</span></div><h1>Quel nom on met sur ta boîte&nbsp;?</h1><form><label class="vh" for="nom">Ton prénom</label><input id="nom" value="${esc(N.nom)}" maxlength="24" autocomplete="given-name" placeholder="Ton prénom" required><button class="sonne">C’est moi</button></form><p class="aussi">${EN_LIGNE?'<a class="lien" href="#entrer">J’ai déjà un appartement</a>':''}<button type="button" class="lien" id="temoin">Visiter l’appartement témoin</button><small>Un tableau de bord déjà rempli, avec des données d’exemple.</small></p>`,
    ()=>`<h1>Tu viens pour quoi, ${esc(N.nom)}&nbsp;?</h1><div class="choix">${Object.entries(VEUX).map(([k,v])=>`<button type="button" data-v="${k}" style="${teinte(ENVIES[k][0])}"><img src="../img/p/${ENVIES[k][0]}.webp" alt=""><span>${v}</span></button>`).join('')}</div>`,
    ()=>`<h1>Combien de soirs par semaine&nbsp;?</h1><p>Quatre minutes suffisent pour qu’un soir compte.</p><div class="choix soirs">${[2,3,5].map(n=>`<button type="button" data-n="${n}"><b>${n}</b><span>${{2:'Tranquille',3:'Régulier',5:'Décidé'}[n]}</span></button>`).join('')}</div>`];
  const mon=()=>{E.innerHTML=`<a class="logo" href="../" aria-label="Batima, retour au site">${LOGO}batima</a><div class="accueil"><div class="carreau cannelures">${vue[pas]()}</div></div>`;vitres();
    if(pas===0){$('#nom').oninput=e=>$('#etiq').textContent=e.target.value||'Ton nom';$('form',E).onsubmit=e=>{e.preventDefault();N.nom=$('#nom').value.trim();if(N.nom){pas=1;mon()}};$('#temoin').onclick=()=>basculer(true)}
    if(pas===1)$$('[data-v]',E).forEach(b=>b.onclick=()=>{N.envie=b.dataset.v;pas=2;mon()});
    if(pas===2)$$('[data-n]',E).forEach(b=>b.onclick=()=>{N.soirs=+b.dataset.n;S=N;garde();monter(neuf()[0]?.k,()=>{location.hash='soir';routeur()})})};mon()}
function basculer(v){temoin=v;ecris('batima-temoin',v);charge();duree=undefined;if(location.hash&&location.hash!=='#soir')location.hash='soir';else routeur()}
function boite(){$('#boite').innerHTML=temoin?`<span>Appartement témoin</span><small>Données d’exemple</small><button type="button" data-sortir>Emménager pour de vrai</button>`:'';$('#temoinb').hidden=!temoin}

/* ——— raviver une lampe : se souvenir avant de lire la réponse ——— */
const D=$('#dialogue');
function demande(h,b){D.innerHTML=h+`<div class="suite">${b.map(([t],i)=>`<button type="button" class="${i?'lien':'sonne'}">${t}</button>`).join('')}</div>`;$$('.suite button',D).forEach((x,i)=>x.onclick=()=>{D.close();b[i][1]()});if(!D.open)D.showModal()}
D.addEventListener('click',e=>{if(e.target===D)D.close()});
async function raviver(c){const[k,i]=coupe(c);let L;try{L=(await lecons(k))[i]}catch{return demande('<h2>Pas de connexion</h2><p>Cette question n’est pas encore dans ton téléphone. Réessaie tout à l’heure.</p>',[['Fermer',()=>{}]])}
  const fini=ok=>{const m=S.mem[c];m.t=Date.now();m.r=ok?m.r+1:0;S.log.push({t:Date.now(),k,i,min:1,ok:ok?1:0});garde();routeur()},ou=`<p class="ou"><span class="plaque">${PORTES[k].etage}</span>${PORTES[k].nom}, ${PORTES[k].lecons[i]}</p>`;D.style.cssText=teinte(k);
  demande(`${ou}<h2>${L.q}</h2><p class="petit">Réponds dans ta tête, ou à voix haute. Ensuite seulement, regarde.</p>`,[['Voir la réponse',()=>demande(`${ou}<h2>${L.a}</h2>`,[['Je savais',()=>fini(1)],['Pas tout à fait',()=>fini(0)]])],['Refaire la leçon',()=>location.hash=`lecon/${k}/${i}`]])}

/* ——— sonner chez le formateur : une question, une réponse, rien de public ——— */
function sonner(k,i){D.style.cssText=teinte(k);demande(`<p class="ou"><span class="plaque">${PORTES[k].etage}</span>${PORTES[k].lecons[i]}</p><h2>Ta question</h2><label class="vh" for="quest">Ta question</label><textarea id="quest" rows="4" maxlength="600" placeholder="Ce que tu as essayé, et ce qui bloque"></textarea><p class="petit">${TENUE(k)?esc(TENUE(k))+' la lira':'La maison la lira'}. La réponse arrive ici, sur la porte.</p>`,[['Sonner',async()=>{const t=$('#quest').value.trim();if(!t)return;try{await appel('/question',{k,i:+i,texte:t});demande('<h2>C’est envoyé</h2><p>Tu trouveras la réponse sur la porte, sous les leçons.</p>',[['Fermer',()=>{}]]);synchro()}catch(e){demande(`<h2>Pas envoyée</h2><p>${esc(e.message)}</p>`,[['Fermer',()=>{}]])}}],['Annuler',()=>{}]])}

/* ——— aiguillage ——— */
const aller=h=>{location.replace('#'+h)};
function routeur(){const[r,x,y]=location.hash.slice(1).split('/');fin();oeil?.disconnect();verre.vide();D.open&&D.close();bulle.hidden=true;
  if(!S.nom&&!temoin&&!['porte','lecon','cle','etages','entrer'].includes(r)){return hall()}
  $('#cabine').hidden=false;boite();const R={soir,etages,porte,lecon,facade,cle,moi,entrer}[r]||soir,on=R===porte||R===lecon?'etages':R===soir?'soir':r;$$('#cabine li a').forEach(a=>a.hash.slice(1)===on?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  scrollTo({top:0,behavior:'instant'});R(x,y);if(routeur.fait)E.focus({preventScroll:true});routeur.fait=1}
addEventListener('hashchange',routeur);
document.addEventListener('click',e=>{const b=e.target.closest('[data-lecon],[data-raviver],[data-sortir]');if(!b)return;const d=b.dataset;if('sortir'in d)basculer(false);else if(d.raviver){if(S.mem[d.raviver])raviver(d.raviver)}else{const h='#lecon/'+d.lecon;D.open&&D.close();monter(d.lecon.split('/')[0],()=>location.hash===h?routeur():location.hash=h)}});
document.addEventListener('change',e=>{if(e.target.name==='t'){duree=+e.target.value;if(!temoin){S.temps=duree;garde()}trajet()}});
/* bulle d'aide des graphiques */
const bulle=document.createElement('div');bulle.className='bulle';bulle.hidden=true;document.body.append(bulle);
document.addEventListener('pointerover',e=>{const b=e.target.closest?.('[data-bulle]');bulle.hidden=!b;if(!b)return;bulle.textContent=b.dataset.bulle;const r=b.getBoundingClientRect(),w=bulle.offsetWidth;bulle.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left+r.width/2-w/2))+'px';bulle.style.top=Math.max(8,r.top-bulle.offsetHeight-8)+'px'});
avecCle(S.cle?.fin||S.mes?.length||0);routeur();synchro();addEventListener('online',synchro);
if('serviceWorker'in navigator&&isSecureContext)navigator.serviceWorker.register('sw.js').catch(()=>{});

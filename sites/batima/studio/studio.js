import{LOGO,PORTES,teinte,nb,da}from'../js/immeuble.js';
import{gain}from'../js/modele.js';
import{Verre}from'../js/verre.js';
import{EN_LIGNE as SERVEUR,appel}from'../js/compte.js';
const EN_LIGNE=SERVEUR&&location.hash!=='#exemple';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)],s_=(n,m)=>`${nb(n)} ${m}${n>1?'s':''}`;
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
$$('[data-logo]').forEach(e=>e.outerHTML=LOGO);
/* chiffres d'exemple, dans la forme exacte de ce que renvoie le serveur (projets/batima, GET /api/studio) */
function exemple(){const jours=[182,164,171,210,238,305,322,196,188,204,226,251,331,348,215,201,219,240,262,352,371,228,236,241,259,288,389,402,247,263],minutes=jours.reduce((a,b)=>a+b,0),gestes=1240,g=gain({abonnes:1200,temps:9,amenes:11}),pm=minutes/(minutes+gestes*5);
  return{portes:['photo'],porte:'photo',semaine:{gens:214,reviennent:109},jours,
    etapes:[[640,618,602,588,551],[512,494,481,466,410],[430,408,392,365,219],[371,358,349,338,296],[318,300,289,277,229],[262,257,252,246,229]],direct:[78,71,41,69,66,74],
    questions:[{id:1,nom:'Nassim',i:0,texte:'Ça marche aussi avec la lampe de mon téléphone ?'},{id:2,nom:'Lina',i:2,texte:'Mon visage reste noir même quand je tourne. Je fais quoi ?'}],
    paie:{mois:new Date().toISOString().slice(0,7),da:g.temps+g.parrain,eur:0,minutes,gestes,amenes:11,tempsDa:g.temps*pm,gestesDa:g.temps*(1-pm),parrainDa:g.parrain},relu:{}}}
const NOMS=['Ouvre','2e écran','3e écran','Essaie','Réussit'],MOIS=m=>new Date(m+'-15').toLocaleDateString('fr-FR',{month:'long'});
const verre=new Verre,bulle=$('#bulle');let D;
const envoie=async(chemin,corps,b,suite)=>{if(!EN_LIGNE)return suite();b.disabled=true;try{await appel(chemin,corps);suite()}catch(e){b.disabled=false;b.textContent=e.message}};

function dessine(){const k=D.porte,P=PORTES[k],L=P.lecons;document.body.style.cssText=teinte(k);
  for(const i of[$('#piece'),$('#fond img')])if(!i.src.endsWith(`/${k}.webp`))i.src=`../img/${k}.webp`;verre.fond($('#fond img'),$('#fond'),50);
  $('#ou').innerHTML=`<span class="plaque">${P.etage}</span>${D.portes.length>1?`<select aria-label="Changer de porte">${D.portes.map(x=>`<option value="${x}" ${x===k?'selected':''}>${PORTES[x].nom}</option>`).join('')}</select>`:`Porte ${P.nom}`}`;
  const sel=$('#ou select');if(sel)sel.onchange=()=>charge(sel.value);
  /* l'endroit où l'on perd le plus de monde, en part de ceux qui étaient encore là */
  let pire={d:0};D.etapes.forEach((l,a)=>l.forEach((v,i)=>{if(!i||l[i-1]<10)return;const d=1-v/l[i-1];if(d>pire.d)pire={d,a,i}}));const alerte=pire.d>.2;
  const g=D.semaine.gens,r=D.semaine.reviennent;
  $('#titre').textContent=g?`${g>1?nb(g)+' personnes sont montées':'Une personne est montée'} chez toi cette semaine.`:'Personne n’est encore monté cette semaine.';
  $('#soustitre').textContent=g?`${g===1?r?'Elle a suivi plusieurs leçons.':'Elle a suivi une leçon.':`${r>1?`${nb(r)} sont revenues`:r?'Une est revenue':'Aucune n’est revenue'} pour une autre leçon.`}${alerte?` La leçon ${pire.a+1} en perd plus que les autres : regarde juste en dessous.`:''}`:'Partage ton lien : les gens que tu amènes comptent dans ta paie.';
  $('#fuite').innerHTML=pire.a===undefined?'<span class="rien">Il faut au moins dix visiteurs par leçon pour que ces chiffres disent quelque chose.</span>':`${pire.i>2?`Au moment ${pire.i===3?'d’essayer':'de réussir'}`:`Au ${NOMS[pire.i]}`} « ${L[pire.a]} », <b>${Math.round(pire.d*100)} personnes sur 100 abandonnent</b>.${alerte?' Ailleurs, elles partent une par une.':' Rien d’anormal.'}`;
  $('#fenetres').innerHTML=`<div class="rang tetes" aria-hidden="true"><span></span><div>${NOMS.map(n=>`<span>${n}</span>`).join('')}</div></div>`+D.etapes.map((l,a)=>`<div class="rang"><span>${L[a]}</span><div role="img" aria-label="${L[a]} : ${l.map((v,i)=>`${NOMS[i]} ${v}`).join(', ')}">${l.map((v,i)=>{const p=l[0]?v/l[0]:0;return`<i class="${alerte&&a===pire.a&&i===pire.i?'fuite':''} ${p>.78?'fort':''}" style="--v:${p.toFixed(2)}" data-bulle="${NOMS[i]} : ${nb(v)} sur ${nb(l[0])}">${l[0]?Math.round(p*100):'–'}</i>`}).join('')}</div></div>`).join('')+'<p class="rien">Pour 100 personnes qui ouvrent la leçon.</p>';
  $('#tot').textContent=`${s_(D.jours.reduce((a,b)=>a+b,0),'minute')} en trente jours`;trace();
  const p=D.paie,ap=/^[ao]/.test(MOIS(p.mois))?'d’':'de ';
  $('#paye').innerHTML=`<h2>Ta paie ${ap}${MOIS(p.mois)}</h2><div><strong>${da(p.da)}</strong>${p.eur?`<strong>${nb(p.eur,2)}\u00a0€</strong>`:''}<small>${EN_LIGNE?'Provisoire jusqu’à la fin du mois. ':''}Virement le 10 du mois prochain</small></div><dl><div><dt>Minutes regardées<small>${nb(p.minutes)} min</small></dt><dd>${da(p.tempsDa)}</dd></div><div><dt>Gestes réussis<small>${s_(p.gestes,'geste')}, 5 min chacun</small></dt><dd>${da(p.gestesDa)}</dd></div><div><dt>Gens que tu as amenés<small>${p.amenes} première${p.amenes>1?'s':''} clé${p.amenes>1?'s':''}, 20 %</small></dt><dd>${da(p.parrainDa)}</dd></div></dl><p>${D.lien?`Ton lien : <b>${esc(D.lien)}</b>`:'Exemple pour 1\u00a0200 abonnés dans l’immeuble, qui passent 9\u00a0% de leur temps chez toi.'}</p>`;
  const bas=D.direct.reduce((m,v,i)=>v!=null&&(m<0||v<D.direct[m])?i:m,-1);
  $('#gestes').innerHTML=D.direct.map((v,i)=>`<div class="barre"><span>${L[i]}</span><i style="--w:${v||0}%"></i><b>${v==null?'–':v+'\u00a0%'}</b></div>`).join('')+(bas>=0&&D.direct[bas]<55?`<p>Pour « ${L[bas]} », ${100-D.direct[bas]} personnes sur 100 ratent la première fois. Essaie de montrer ce geste en deux temps.</p>`:'');
  $('#questions').innerHTML=D.questions.map(q=>`<li><b>${esc(q.nom||'Quelqu’un')}, leçon ${q.i+1}</b><p>${esc(q.texte)}</p>${q.reponse?`<p class="repondu">${esc(q.reponse)}</p>`:`<form data-id="${q.id}"><input aria-label="Répondre à ${esc(q.nom||'cette question')}" placeholder="Ta réponse" required maxlength="600"><button class="petitb">Répondre</button></form>`}</li>`).join('')||'<li class="rien">Pas de question en attente.</li>';
  const ordre=[...Array(6).keys()].sort((a,b)=>(b===pire.a&&alerte)-(a===pire.a&&alerte)).slice(0,EN_LIGNE?6:3);
  $('#dates').innerHTML=ordre.map(i=>{const x=alerte&&i===pire.a,f=D.relu[i];return`<li><span><b>${L[i]}</b>${x?'À retourner : trop de gens abandonnent':'À relire avant '+P.perime}</span>${f?`<span class="ok">${f}</span>`:`<button type="button" class="petitb" data-i="${i}" data-quoi="${x?'retourner':'vrai'}">${x?'Planifier':'Toujours vrai'}</button>`}</li>`}).join('');
  $$('.cannelures').forEach(c=>verre.pose(c))}

function trace(){const B=$('#trace'),J=D.jours,n=J.length-1,W=Math.max(300,B.clientWidth),H=W<520?190:230,g=48,b=28,brut=Math.max(20,...J),e=10**Math.floor(Math.log10(brut/3)),pas=[1,2,5,10].map(k=>k*e).find(v=>v*3>=brut),m=pas*3,x=i=>g+i*(W-g-8)/n,y=v=>8+(H-b-8)*(1-v/m),jour=i=>new Date(Date.now()-(n-i)*864e5).toLocaleDateString('fr-FR',{day:'numeric',month:'short'}),d=J.map((v,i)=>`${i?'L':'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join('');
  B.innerHTML=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Minutes regardées par jour, sur trente jours : ${J[0]} au début, ${J[n]} aujourd’hui">${[0,1,2,3].map(i=>`<path d="M${g} ${y(i*pas)}H${W}" stroke="#0d0d12" stroke-opacity="${i?.12:.6}"/><text x="${g-10}" y="${y(i*pas)+5}" text-anchor="end">${nb(i*pas)}</text>`).join('')}<path d="${d}L${x(n)} ${y(0)}L${x(0)} ${y(0)}Z" fill="var(--c)" fill-opacity=".22"/><path d="${d}" fill="none" stroke="#0d0d12" stroke-width="2.500" stroke-linejoin="round"/>${[0,10,20,n].map(i=>`<text x="${x(i)}" y="${H-6}" text-anchor="${i?i===n?'end':'middle':'start'}">${jour(i)}</text>`).join('')}<g id="rep" visibility="hidden"><path d="M0 8V${H-b}" stroke="#0d0d12"/><circle r="7" fill="var(--c)" stroke="#0d0d12" stroke-width="2.500"/></g></svg>`;
  const s=$('svg',B),r=$('#rep');s.onpointermove=e=>{const R=s.getBoundingClientRect(),i=Math.max(0,Math.min(n,Math.round(((e.clientX-R.left)*W/R.width-g)/((W-g-8)/n))));r.setAttribute('visibility','visible');r.setAttribute('transform',`translate(${x(i)} 0)`);$('circle',r).setAttribute('cy',y(J[i]));montre(`${jour(i)} : ${J[i]} min`,R.left+x(i)*R.width/W,R.top+y(J[i])*R.height/H)};s.onpointerleave=()=>{r.setAttribute('visibility','hidden');bulle.hidden=true}}
function montre(t,X,Y){bulle.hidden=false;bulle.textContent=t;bulle.style.left=Math.max(8,Math.min(innerWidth-bulle.offsetWidth-8,X-bulle.offsetWidth/2))+'px';bulle.style.top=Math.max(8,Y-bulle.offsetHeight-14)+'px'}
document.addEventListener('pointerover',e=>{const b=e.target.closest?.('[data-bulle]');if(b){const r=b.getBoundingClientRect();montre(b.dataset.bulle,r.left+r.width/2,r.top)}else if(!e.target.closest?.('#trace'))bulle.hidden=true});
let tt;addEventListener('resize',()=>{clearTimeout(tt);tt=setTimeout(()=>D&&$('#trace')&&trace(),150)});
$('#questions').onsubmit=e=>{e.preventDefault();const f=e.target,texte=$('input',f).value.trim();if(!texte)return;envoie('/studio/repondre',{id:+f.dataset.id,texte},$('button',f),()=>{const p=document.createElement('p');p.className='repondu';p.textContent=texte;f.replaceWith(p)})};
$('#dates').onclick=e=>{const b=e.target.closest('button');if(!b)return;const quoi=b.dataset.quoi;envoie('/studio/relu',{porte:D.porte,i:+b.dataset.i,quoi},b,()=>{const s=document.createElement('span');s.className='ok';s.textContent=quoi==='vrai'?'Relu aujourd’hui':'Demandé';b.replaceWith(s)})};

async function charge(porte){
  if(!EN_LIGNE){D=exemple();return dessine()}
  try{D=await appel('/studio'+(porte?'?porte='+porte:''));$('#exemple').hidden=true;$('#avoir').textContent='Voir ma porte';$('#avoir').href='../app/#porte/'+D.porte;dessine()}
  catch(e){const non=e.code===401?['Entre d’abord.','Ton studio s’ouvre avec l’adresse e-mail de ta porte.','../app/#entrer/studio','Entrer']:e.code===403?['Tu n’as pas encore de porte.','Le studio s’ouvre quand une porte est à ton nom.','../createurs/','Proposer ma porte']:['Le studio ne répond pas.',e.message,'','Réessayer'];
    $('#exemple').hidden=true;$('#contenu').innerHTML=`<section class="carreau cannelures porte-fermee"><h1>${non[0]}</h1><p>${esc(non[1])}</p><p><a class="sonne" href="${non[2]}">${non[3]}</a></p></section>`;verre.fond($('#fond img'),$('#fond'),50);verre.pose($('.porte-fermee'))}}
charge();

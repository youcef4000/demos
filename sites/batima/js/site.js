import{LOGO,ETAGES,PORTES,ORDRE,OUVERTES,CLES,ENVIES,ieme,recu,nb,da}from'./immeuble.js';
import{Oeuf,bonneLumiere,conseil,NARRATION}from'./oeuf.js';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const calme=matchMedia('(prefers-reduced-motion:reduce)').matches;
$$('[data-logo]').forEach(e=>e.outerHTML=LOGO);
const img=(k,p)=>`<img src="img/${p?'p/':''}${k}.webp" alt="" loading="lazy" width="${p?600:1360}" height="${p?450:1020}">`;
gsap.registerPlugin(ScrollTrigger);

/* ——— façade : les six portes ouvertes s'allument une à une ——— */
const ESC='<svg viewBox="0 0 62 200" preserveAspectRatio="none"><path fill="#f4f6ee" d="M0 0h62v200H0z"/><path fill="#9fc083" d="M0 96L62 34v166H0z"/><path stroke="#4a0d1d" stroke-width="2.500" d="M0 95L62 33" fill="none"/><path fill="#cfcfc2" stroke="#4a0d1d" stroke-width="1" d="M0 200v-62h10v-11h10v-11h10v-11h11v-11h10V83h11v26L10 160v40z"/><path fill="#4a0d1d" opacity=".5" d="M10 160l52-51v91H10z"/></svg>';
const facade=$('#facade');
facade.innerHTML=[...ETAGES].reverse().map(e=>`<div class="etage"><div class="piece" data-p="${e.portes[0]}">${img(e.portes[0],1).replace('loading="lazy"','')}</div><div class="escalier">${ESC}</div><div class="piece" data-p="${e.portes[1]}">${img(e.portes[1],1).replace('loading="lazy"','')}</div></div>`).join('');
const pf=Object.fromEntries($$('.piece',facade).map(p=>[p.dataset.p,p]));
[...OUVERTES,'couture','apps'].sort((a,b)=>'solaire,psy,patisserie,agents,couture,photo,apps,analyse'.indexOf(a)-'solaire,psy,patisserie,agents,couture,photo,apps,analyse'.indexOf(b)).forEach((k,i)=>setTimeout(()=>pf[k].classList.add('allumee'),calme?0:500+i*330));
$$('.piece',facade).forEach(p=>{p.addEventListener('pointerenter',()=>p.classList.add('allumee'));p.addEventListener('click',()=>{$('#interphone').scrollIntoView();setTimeout(()=>sonner(p.dataset.p),700)})});
if(!calme)gsap.to('.immeuble',{yPercent:-9,ease:'none',scrollTrigger:{trigger:'.hero',start:'top top',end:'bottom top',scrub:true}});

/* ——— interphone ——— */
let son=true,ctx,voix;
const bip=(f,d,t=0,v=.09)=>{if(!son)return;ctx??=new(window.AudioContext||window.webkitAudioContext)();const o=ctx.createOscillator(),g=ctx.createGain(),q=ctx.currentTime+t;o.type='square';o.frequency.value=f;g.gain.setValueAtTime(v*.4,q);g.gain.setTargetAtTime(0,q+d*.8,.02);o.connect(g).connect(ctx.destination);o.start(q);o.stop(q+d+.1)};
const dire=(f)=>{voix?.pause();if(!son)return null;voix=new Audio('voix/'+f+'.mp3');voix.play().catch(()=>{});return voix};
$('#noms').innerHTML=[...ETAGES].reverse().flatMap(e=>e.portes).map(k=>`<button class="nom ${PORTES[k].ouverte?'':'vide'}" type="button" data-k="${k}" aria-pressed="false"><span>${PORTES[k].nom}</span><b></b></button>`).join('');
let frappe;
function ecrire(t){clearInterval(frappe);const r=$('#reponse');if(calme){r.textContent=t;return}let i=0;r.textContent='';frappe=setInterval(()=>{r.textContent=t.slice(0,++i);if(i>=t.length)clearInterval(frappe)},34)}
function sonner(k){const p=PORTES[k],e=$('#ecran'),l=$('#led');$$('.nom').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k));
  $('#monter').innerHTML='';l.className='led';e.classList.remove('allumee');$('img',e).src=`img/${k}.webp`;$('#reponse').textContent='…';
  bip(620,.13);bip(480,.24,.17);
  setTimeout(()=>{if(p.ouverte){e.classList.add('allumee');l.classList.add('on');dire(k);ecrire(p.voix);$('#monter').innerHTML=`<a class="sonne" href="app/#porte/${k}">Monter au ${ieme(p.etage)} étage</a>`}
    else{l.classList.add('non');bip(210,.4);ecrire('Personne ne répond. Cette porte cherche encore son formateur.');$('#monter').innerHTML='<a class="lien" href="createurs/">C’est peut-être toi</a>'}},calme?150:720)}
$('#noms').addEventListener('click',ev=>{const b=ev.target.closest('.nom');if(b)sonner(b.dataset.k)});
$('#muet').onclick=e=>{son=!son;e.currentTarget.setAttribute('aria-pressed',!son);e.currentTarget.textContent=son?'Son activé':'Son coupé';if(!son)voix?.pause()};
$('#ecran').classList.add('allumee');

/* ——— la montée : la page descend, l'ascenseur monte ——— */
$('#tour').innerHTML=[...ETAGES].reverse().map(e=>`<div class="palier" data-n="${e.n}"><div class="dalle granito"><span class="plaque">${e.n}</span><h2>${e.nom}</h2></div><div class="duo">${e.portes.map(k=>`<div class="piece">${img(k)}<div class="carte-porte"><h4>${PORTES[k].nom}</h4><p>${PORTES[k].geste}</p>${PORTES[k].ouverte?`<a href="app/#porte/${k}">Ouvrir la porte</a>`:''}</div></div>`).join('')}</div></div>`).join('');
const angle=n=>-78+(n/6)*156; /* 0 = rez-de-chaussée … 6 */
$('#chiffres').innerHTML=['R',1,2,3,4,5,6].map((t,i)=>{const a=(angle(i)-90)*Math.PI/180;return`<text x="${100+74*Math.cos(a)}" y="${113+74*Math.sin(a)}">${t}</text>`}).join('');
const paliers=$$('.palier').reverse(),tour=$('#tour'),aig=$('#aiguille');
const monte=p=>{const h=innerHeight,H=tour.offsetHeight,v=$('.cage').offsetHeight;gsap.set(tour,{y:p*(H-v)});const f=1+p*5;aig.setAttribute('transform',`rotate(${angle(f).toFixed(1)} 100 106)`);
  paliers.forEach((el,i)=>{const pres=Math.abs(f-1-i);$$('.piece',el).forEach((q,j)=>q.classList.toggle('allumee',pres<(j?.52:.6)))})};
/* chaque étage marque un arrêt, comme un ascenseur */
const arret=p=>{const x=p*5,i=Math.min(4,Math.floor(x)),r=x-i,s=r<.22?0:r>.78?1:(r-.22)/.56;return(i+s*s*(3-2*s))/5};
ScrollTrigger.create({trigger:'.montee',start:'top top',end:'bottom bottom',scrub:true,onUpdate:s=>monte(arret(s.progress)),onRefresh:s=>monte(arret(s.progress))});

/* ——— l'œuf ——— */
const lampe=$('#lampe'),scene=$('.scene'),az=$('#az'),el=$('#el');let trouve=false,narre=false;
function place(a,e,main){lampe.style.left=50+a/96*50+'%';lampe.style.top=100-e/88*100+'%';az.value=a;el.value=e;
  if(main){arreter();const ok=bonneLumiere(a,e);$('#conseil').textContent=conseil(a,e);if(ok&&!trouve){trouve=true;$('#bravo').hidden=false;try{const s=JSON.parse(localStorage.getItem('batima')||'{}');(s.essai??={}).photo=1;localStorage.setItem('batima',JSON.stringify(s))}catch{}bip(660,.1,0,.05);bip(880,.16,.12,.05)}}}
const oeuf=new Oeuf($('#oeuf'),{surChange:place});place(4,16);
if(oeuf.mort)scene.style.background='url(img/photo.webp) center/cover';
const regle=()=>{oeuf.but=null;oeuf.regle(+az.value,+el.value,true)};az.oninput=el.oninput=regle;
let film;
function arreter(){if(!narre)return;narre=false;film?.pause();$('#soustitre').textContent='';$('#ecouter').textContent='Écouter la leçon'}
$('#ecouter').onclick=()=>{if(narre){arreter();return}voix?.pause();film=voix=new Audio('voix/oeuf.mp3');narre=true;$('#ecouter').textContent='Arrêter';let i=-1;const deb=performance.now();
  const pas=()=>{if(!narre)return;const t=film.currentTime||(film.error?(performance.now()-deb)/1000:0);let j=NARRATION.findLastIndex(n=>t>=n.t);if(j!==i&&j>=0){i=j;const n=NARRATION[j];$('#soustitre').textContent=n.txt;oeuf.vers(n.az,n.el,1500)}requestAnimationFrame(pas)};
  film.onended=()=>{narre=false;$('#ecouter').textContent='Réécouter';setTimeout(()=>{if(!narre)$('#soustitre').textContent=''},1200)};film.play().catch(()=>{});pas()};

/* ——— concierge : un trajet selon le temps et l'envie ——— */
const plan=$('#plan');plan.innerHTML=[...ETAGES].reverse().map(e=>`<div class="piece" data-p="${e.portes[0]}">${img(e.portes[0],1)}</div><i></i><div class="piece" data-p="${e.portes[1]}">${img(e.portes[1],1)}</div>`).join('')+'<svg><path/></svg>';
function trajet(){const t=+$('[name=t]:checked').value,l=ENVIES[$('[name=e]:checked').value],n={5:1,15:3,30:l.length>3?6:5}[t];
  const pas=Array.from({length:n},(_,i)=>({k:l[i%l.length],i:Math.floor(i/l.length)})).sort((a,b)=>PORTES[a.k].etage-PORTES[b.k].etage||a.i-b.i);
  $$('.piece',plan).forEach(p=>p.classList.toggle('allumee',pas.some(x=>x.k===p.dataset.p)));
  $('#etapes').innerHTML=pas.map(x=>`<li><span class="plaque">${PORTES[x.k].etage}</span><span><b>${PORTES[x.k].lecons[x.i]}</b><span class="min">${PORTES[x.k].nom}, ${PORTES[x.k].min||4} min</span></span></li>`).join('');
  const R=plan.getBoundingClientRect(),X=$('i',plan).getBoundingClientRect(),cx=X.left-R.left+X.width/2;let d=`M${cx} ${R.height+4}`;
  [...new Set(pas.map(x=>x.k))].forEach(k=>{const r=$(`[data-p=${k}]`,plan).getBoundingClientRect(),y=r.top-R.top+r.height*.72,x=r.left-R.left+r.width/2;d+=`L${cx} ${y}L${x} ${y}M${cx} ${y}`});
  const c=$('path',plan);c.setAttribute('d',d);if(!calme){const L=c.getTotalLength();gsap.fromTo(c,{strokeDasharray:L,strokeDashoffset:L},{strokeDashoffset:0,duration:1.3,ease:'power2.inOut'})}}
$('#concierge').addEventListener('change',trajet);$('#voixconcierge').onclick=()=>{son||$('#muet').click();dire('concierge')};
ScrollTrigger.create({trigger:'#concierge',start:'top 65%',once:true,onEnter:trajet});addEventListener('resize',()=>{clearTimeout(trajet.t);trajet.t=setTimeout(trajet,250)});

/* ——— ticket ——— */
{const r=recu(700),vu=[['Photo',96],['Analyse de données',54],['Pâtisserie',30]],tot=180;
$('#ticket').innerHTML=`<h3>Ton ticket</h3><p class="sous">Exemple de calcul, clé de l’année, un mois</p><dl><div class="gros"><dt>Tu as payé</dt><dd>${da(r.prix)}</dd></div><div><dt>TVA 19 %</dt><dd>−${da(r.tva)}</dd></div><div><dt>Frais de carte 1,5 %</dt><dd>−${da(r.frais)}</dd></div></dl><dl><div class="gros"><dt>À tes formateurs</dt><dd>${da(r.formateurs)}</dd></div>${vu.map(([n,m])=>`<div><dt>${n}<small>${m} min regardées</small></dt><dd>${da(r.formateurs*m/tot)}</dd></div>`).join('')}</dl><dl><div class="gros"><dt>À la maison</dt><dd>${da(r.maison)}</dd></div><div><dt><small>Tournage, serveurs, concierge, équipe</small></dt></div></dl>`;
if(!calme)gsap.fromTo('#ticket',{yPercent:-94},{yPercent:0,ease:'steps(26)',scrollTrigger:{trigger:'.argent',start:'top 62%',end:'top -8%',scrub:.3}});
$('.caisse').style.clipPath='inset(0 -60px -200px -60px)'}

/* ——— clés ——— */
const CLE='<svg viewBox="0 0 74 104"><circle cx="37" cy="22" r="17" fill="none" stroke="#d9b45a" stroke-width="5"/><path d="M37 38v62M37 74h14v9H37M37 88h10v9H37" fill="none" stroke="#d9b45a" stroke-width="7"/></svg>';
function cles(){const eur=$('[name=m]:checked').value==='eur';$('#tableau').innerHTML=CLES.map((c,i)=>{const p=eur?c.eur:c.da,u=eur?'\u00a0€':'\u00a0DA';return`<a class="cle" href="app/#cle/${c.id}" style="--fond:${['var(--chaux)','var(--pistache)','var(--ampoule)'][i]}">${CLE}<span class="fob"><strong>${c.nom}</strong><span class="prix">${nb(p)+u}</span><span class="soit">${c.duree>1?`soit ${nb(p/c.duree)+u} par mois`:'pour un mois'}</span><span>${c.pour}</span><span class="prendre">Prendre cette clé</span></span></a>`}).join('')}
cles();$('.monnaie').addEventListener('change',()=>{cles();balance(1)});
function balance(f){if(calme)return;gsap.fromTo('.cle',{rotation:i=>(i%2?-1:1)*7*f},{rotation:0,duration:2.4,ease:'elastic.out(1.1,.22)',stagger:.07})}
ScrollTrigger.create({trigger:'#tableau',start:'top 78%',onEnter:()=>balance(1.3)});
$('#tableau').addEventListener('pointerover',e=>{const c=e.target.closest('.cle');if(c&&!calme&&!c.contains(e.relatedTarget)&&!gsap.isTweening(c))gsap.fromTo(c,{rotation:3.5},{rotation:0,duration:1.8,ease:'elastic.out(1.2,.2)'})});

/* ——— ton nom sur la porte ——— */
$('#nom').oninput=e=>{const v=e.target.value.trim();$('#surporte').textContent=v||'Ton nom ici';$('#battant').classList.toggle('allumee',v.length>1);$('#versporte').href='createurs/'+(v?'#'+encodeURIComponent(v):'')};

/* ——— la corde à linge ——— */
$('#corde').innerHTML=[['Un portrait à une seule lampe','#f4f6ee'],['Une boîte de sablés','#ffc52e'],['Un dégradé en trois lignes','#1d3c9c','#fff'],['Ton agent du matin','#c4321c','#fff'],['Un pantalon repris','#f4f6ee'],['Le devis solaire, vérifié','#7c1c31','#fff']].map(([t,c,e])=>`<div class="linge" style="--c:${c};${e?'--e:'+e:''}">${t}</div>`).join('');
if(!calme){const l=$$('.linge');gsap.to(l,{rotation:i=>i%2?2.2:-1.8,skewX:i=>i%2?-2:2.5,duration:i=>2+i*.23,repeat:-1,yoyo:true,ease:'sine.inOut'});
  ScrollTrigger.create({trigger:'.terrasse',start:'top bottom',end:'bottom top',onUpdate:s=>{const v=gsap.utils.clamp(-14,14,s.getVelocity()/-160);gsap.to('.corde',{skewX:v*.5,duration:.3,overwrite:true,onComplete:()=>gsap.to('.corde',{skewX:0,duration:1.6,ease:'elastic.out(1.1,.3)'})})}});}
document.fonts.ready.then(()=>ScrollTrigger.refresh());

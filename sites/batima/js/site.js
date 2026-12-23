import{LOGO,ETAGES,PORTES,ORDRE,teinte,CLES,ENVIES,ieme,recu,nb,da}from'./immeuble.js';
import'./compte.js';
import{Oeuf,bonneLumiere,conseil,NARRATION}from'./oeuf.js';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const calme=matchMedia('(prefers-reduced-motion:reduce)').matches;
$$('[data-logo]').forEach(e=>e.outerHTML=LOGO);
const img=(k,p)=>`<img src="img/${p?'p/':''}${k}.webp" alt="" loading="lazy" width="${p?600:1440}" height="${p?450:1080}">`;
gsap.registerPlugin(ScrollTrigger);

/* ——— la façade : la cabine monte, chaque étage prend ses couleurs ——— */
const facade=$('#facade');
facade.innerHTML='<div class="gaine"><div class="cabine">1</div></div>'+[...ETAGES].reverse().map((e,i)=>e.portes.map((k,j)=>`<div class="piece" data-p="${k}" style="${teinte(k)};grid-row:${i+1};grid-column:${j?3:1}">${img(k,1).replace('loading="lazy"','')}<span class="nom-porte">${PORTES[k].nom}</span></div>`).join('')).join('');
const pf=Object.fromEntries($$('.piece',facade).map(p=>[p.dataset.p,p])),cab=$('.cabine');
const cabineA=n=>{cab.style.transform=`translateY(calc(${6-n} * (100% + 8px)))`;cab.textContent=n};
cab.style.transition='none';cabineA(1);cab.offsetWidth;cab.style.transition='';
ETAGES.forEach((e,i)=>setTimeout(()=>{cabineA(e.n);e.portes.forEach((k,j)=>setTimeout(()=>pf[k].classList.add('allumee'),calme?0:180+j*140))},calme?0:450+i*430));
$$('.piece',facade).forEach(p=>{const n=PORTES[p.dataset.p].etage;p.addEventListener('pointerenter',()=>cabineA(n));p.addEventListener('click',()=>{$('#interphone').scrollIntoView();setTimeout(()=>sonner(p.dataset.p),700)})});

/* ——— interphone ——— */
let son=true,ctx,voix;
const bip=(f,d,t=0,v=.09)=>{if(!son)return;ctx??=new(window.AudioContext||window.webkitAudioContext)();const o=ctx.createOscillator(),g=ctx.createGain(),q=ctx.currentTime+t;o.type='square';o.frequency.value=f;g.gain.setValueAtTime(v*.4,q);g.gain.setTargetAtTime(0,q+d*.8,.02);o.connect(g).connect(ctx.destination);o.start(q);o.stop(q+d+.1)};
const dire=(f)=>{voix?.pause();if(!son)return null;voix=new Audio('voix/'+f+'.mp3');voix.play().catch(()=>{});return voix};
$('#noms').innerHTML=[...ETAGES].reverse().flatMap(e=>e.portes).map(k=>`<button class="nom" type="button" data-k="${k}" style="${teinte(k)}" aria-pressed="false"><b></b><span>${PORTES[k].nom}</span></button>`).join('');
let frappe;
function ecrire(t){clearInterval(frappe);const r=$('#reponse');if(calme){r.textContent=t;return}let i=0;r.textContent='';frappe=setInterval(()=>{r.textContent=t.slice(0,++i);if(i>=t.length)clearInterval(frappe)},34)}
function sonner(k){const p=PORTES[k],e=$('#ecran');$$('.nom').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===k));
  $('#monter').innerHTML='';e.classList.remove('allumee');$('img',e).src=`img/${k}.webp`;$('#reponse').textContent='…';bip(620,.13);bip(480,.24,.17);
  setTimeout(()=>{$('#interphone').style.cssText=teinte(k);e.classList.add('allumee');dire(k);ecrire(p.voix);$('#monter').innerHTML=`<a class="sonne" href="app/#porte/${k}">Monter au ${ieme(p.etage)} étage</a>`},calme?150:720)}
$('#noms').addEventListener('click',ev=>{const b=ev.target.closest('.nom');if(b)sonner(b.dataset.k)});
$('#muet').onclick=e=>{son=!son;e.currentTarget.setAttribute('aria-pressed',!son);e.currentTarget.textContent=son?'Son activé':'Son coupé';if(!son)voix?.pause()};

/* ——— la montée : la page descend, l'ascenseur monte ——— */
$('#tour').innerHTML=[...ETAGES].reverse().map(e=>`<div class="palier" data-n="${e.n}"><h2 class="vh">${ieme(e.n)} étage : ${e.nom}</h2><div class="duo">${e.portes.map(k=>`<div class="piece" style="${teinte(k)}">${img(k)}<div class="carte-porte"><h3>${PORTES[k].nom}</h3><p>${PORTES[k].geste}</p><a class="sonne clair" href="app/#porte/${k}">Ouvrir la porte</a></div></div>`).join('')}</div></div>`).join('');
const paliers=$$('.palier').reverse(),tour=$('#tour'),cabine=$('#cabine');let ici=0;
const monte=p=>{gsap.set(tour,{y:p*(tour.offsetHeight-$('.cage').offsetHeight)});const f=1+p*5,n=Math.round(f);
  if(n!==ici){ici=n;const e=ETAGES[n-1];$('b',cabine).textContent=n;$('span',cabine).textContent=e.nom;cabine.style.setProperty('--c1',PORTES[e.portes[0]].c);cabine.style.setProperty('--c2',PORTES[e.portes[1]].c)}
  paliers.forEach((el,i)=>{const pres=Math.abs(f-1-i);$$('.piece',el).forEach((q,j)=>q.classList.toggle('allumee',pres<(j?.46:.54)))})};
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
  $('#etapes').innerHTML=pas.map(x=>`<li style="${teinte(x.k)}"><span class="plaque">${PORTES[x.k].etage}</span><span><b>${PORTES[x.k].lecons[x.i]}</b><span class="min">${PORTES[x.k].nom}, ${PORTES[x.k].min||4} min</span></span></li>`).join('');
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
const CLE='<svg viewBox="0 0 90 200" aria-hidden="true"><path fill="currentColor" fill-rule="evenodd" d="M45 0a45 45 0 0 1 14 87.800V108h23v20H59v14h15v20H59v24a14 14 0 0 1-28 0V87.800A45 45 0 0 1 45 0zm0 25a20 20 0 1 0 0 40 20 20 0 0 0 0-40z"/></svg>';
function cles(){const eur=$('[name=m]:checked').value==='eur';$('#tableau').innerHTML=CLES.map((c,i)=>{const p=eur?c.eur:c.da,u=eur?'\u00a0€':'\u00a0DA';return`<a class="cle" href="app/#cle/${c.id}" style="${teinte(['psy','couture','solaire'][i])}"><span class="corps">${CLE}<strong>${c.nom}</strong><span class="prix">${nb(p)+u}</span><span class="soit">${c.duree>1?`soit ${nb(p/c.duree)+u} par mois`:'pour un mois'}</span><span>${c.pour}</span><span class="prendre">Prendre cette clé</span></span></a>`}).join('')}
cles();$('.monnaie').addEventListener('change',()=>{cles();balance(1)});
function balance(f){if(calme)return;gsap.fromTo('.cle',{rotation:i=>(i%2?-1:1)*4*f},{rotation:0,duration:2.4,ease:'elastic.out(1.1,.22)',stagger:.07})}
ScrollTrigger.create({trigger:'#tableau',start:'top 78%',onEnter:()=>balance(1.3)});
$('#tableau').addEventListener('pointerover',e=>{const c=e.target.closest('.cle');if(c&&!calme&&!c.contains(e.relatedTarget)&&!gsap.isTweening(c))gsap.fromTo(c,{rotation:2},{rotation:0,duration:1.8,ease:'elastic.out(1.2,.2)'})});

/* ——— ton nom sur la porte ——— */
$('#nom').oninput=e=>{const v=e.target.value.trim();$('#surporte').textContent=v||'Ton nom ici';$('#battant').classList.toggle('allumee',v.length>1);$('#versporte').href='createurs/'+(v?'#'+encodeURIComponent(v):'')};

/* ——— la corde à linge ——— */
$('#corde').innerHTML=[['Un portrait à une seule lampe','photo'],['Une boîte de sablés','patisserie'],['Un dégradé en trois lignes','barbier'],['Ton agent du matin','agents'],['Un pantalon repris','couture'],['Un épisode de trois minutes','son'],['Le devis solaire, vérifié','solaire']].map(([t,k])=>`<div class="linge" style="${teinte(k)}">${t}</div>`).join('');
if(!calme){const l=$$('.linge');gsap.to(l,{rotation:i=>i%2?2.2:-1.8,skewX:i=>i%2?-2:2.5,duration:i=>2+i*.23,repeat:-1,yoyo:true,ease:'sine.inOut'});
  ScrollTrigger.create({trigger:'.terrasse',start:'top bottom',end:'bottom top',onUpdate:s=>{const v=gsap.utils.clamp(-14,14,s.getVelocity()/-160);gsap.to('.corde',{skewX:v*.5,duration:.3,overwrite:true,onComplete:()=>gsap.to('.corde',{skewX:0,duration:1.6,ease:'elastic.out(1.1,.3)'})})}});}
document.fonts.ready.then(()=>ScrollTrigger.refresh());

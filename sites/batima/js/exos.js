/* Les exercices : douze gestes possibles, décrits par des données (voir js/lecons/*.js).
   Chaque exercice reçoit (données, zone, ok, rate) : ok() quand c'est réussi, rate() à la première erreur.
   Il peut rendre une fonction de nettoyage, appelée quand on quitte la leçon. */
import{nb}from'./immeuble.js';
const el=h=>{const d=document.createElement('div');d.innerHTML=h.trim();return d.firstElementChild};
const $=(s,r)=>r.querySelector(s),$$=(s,r)=>[...r.querySelectorAll(s)];
const melange=a=>{const l=[...a];for(let i=l.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[l[i],l[j]]=[l[j],l[i]]}return l};
/* jamais dans le bon ordre dès le départ */
const brouille=a=>{let l,n=0;do l=melange(a);while(a.length>1&&l.every((x,i)=>x===a[i])&&n++<9);return l};
const dit=(v,t,e='')=>{const r=$('.reste',v);r.textContent=t;r.dataset.e=e;if(e&&t)r.scrollIntoView?.({block:'nearest'})};
const secoue=b=>{b.classList.remove('non');void b.offsetWidth;b.classList.add('non')};
const RESTE='<p class="reste" aria-live="polite"></p>';
const mmss=s=>`${s/60|0}:${String(s%60|0).padStart(2,'0')}`;

export const EXOS={
/* trier : {g:[camp0,camp1], q:[[phrase,camp,explication]], fin} */
tri({g,q,fin},z,ok,rate){let i=0;const v=el(`<div class="exo tri"><div class="paquet"></div><div class="deux">${g.map((n,j)=>`<button type="button" data-r="${j}">${n}</button>`).join('')}</div>${RESTE}</div>`);z.append(v);
  const dess=()=>$('.paquet',v).innerHTML=q.slice(i,i+3).map((x,j)=>`<p style="--j:${j}" ${j?'aria-hidden="true"':''}>${j?'':x[0]}</p>`).reverse().join('')||`<p class="fini">${fin}</p>`;
  v.onclick=e=>{const b=e.target.closest('[data-r]');if(!b||i>=q.length||v.dataset.att)return;const x=q[i],j=+b.dataset.r===x[1],c=$('.paquet p:last-child',v);dit(v,j?x[2]:'Regarde encore. '+x[2],j?'oui':'non');
    if(!j){rate();return secoue(c)}v.dataset.att=1;c.classList.add(+b.dataset.r?'droite':'gauche');i++;setTimeout(()=>{delete v.dataset.att;dess();if(i>=q.length){$$('button',v).forEach(x=>x.disabled=true);ok()}},280)};dess()},

/* remettre dans l'ordre : {l:[[étape,pourquoi]], fin} */
ordre({l,fin,aide='Il y a quelque chose à faire avant.'},z,ok,rate){let n=0;const v=el(`<div class="exo ordre"><ol>${brouille(l).map(x=>`<li><button type="button" data-i="${l.indexOf(x)}"><i></i><span>${x[0]}</span></button></li>`).join('')}</ol>${RESTE}</div>`);z.append(v);dit(v,'Touche les étapes dans l’ordre.');
  v.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;const i=+b.dataset.i;if(i!==n){rate();secoue(b);return dit(v,aide,'non')}
    n++;b.disabled=true;b.classList.add('mis');$('i',b).textContent=n;b.parentElement.style.order=n-99;dit(v,n===l.length?fin||l[i][1]:l[i][1]||'Oui. Et après ?','oui');if(n===l.length)ok()}},

/* régler : {c:[[nom,min,max,pas,départ,unité]], vue(valeurs)→svg, dit(valeurs)→[réussi,message]} */
curseurs({c,vue,dit:juge,plat},z,ok){const v=el(`<div class="exo curseurs">${vue?`<div class="fig ${plat?'plat':''}"></div>`:''}${RESTE}<div class="regles">${c.map(([n,a,b,p,d],i)=>`<label><span>${n}</span><input type="range" min="${a}" max="${b}" step="${p}" value="${d}" data-i="${i}"><b></b></label>`).join('')}</div></div>`);z.append(v);const I=$$('input',v),B=$$('label b',v);let gagne=false;
  const dess=()=>{const x=I.map(i=>+i.value);c.forEach((k,i)=>B[i].textContent=String(k[6]?k[6][x[i]]??x[i]:nb(x[i],String(k[3]).split('.')[1]?.length||0)+(k[5]||'')).replace('-','−'));if(vue)$('.fig',v).innerHTML=vue(x);const[o,m]=juge(x);dit(v,m,o?'oui':'');if(o&&!gagne){gagne=true;ok()}};
  v.oninput=dess;dess()},

/* choisir dans une situation : {q:[{s,r:[[réponse,juste,retour]]}]} */
choix({q},z,ok,rate){let i=0;const v=el(`<div class="exo choisir"><p class="tour"></p><div class="situ"></div><div class="reponses"></div>${RESTE}</div>`);z.append(v);
  const dess=()=>{const x=q[i];$('.tour',v).textContent=q.length>1?`${i+1} sur ${q.length}`:'';$('.situ',v).innerHTML=x.s;$('.reponses',v).innerHTML=melange(x.r).map(r=>`<button type="button" data-i="${x.r.indexOf(r)}">${r[0]}</button>`).join('');dit(v,'')};
  v.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.suite){i++;return dess()}const r=q[i].r[b.dataset.i];dit(v,r[2],r[1]?'oui':'non');if(!r[1]){rate();secoue(b);b.disabled=true;return}
    $$('.reponses button',v).forEach(x=>{x.disabled=true;x.classList.toggle('bon',x===b)});if(i<q.length-1){const s=el('<button type="button" class="suivant" data-suite="1">Suivant</button>');$('.reponses',v).append(s)}else ok()};dess()},

/* trouver ce qui cloche dans un texte : {x:[morceau | [morceau,explication]], verbe, fin, bon} */
trouve({x,fin,bon='Ça, tu peux le laisser.',quoi='à trouver',code},z,ok,rate){const n=x.filter(Array.isArray).length;let t=0;const v=el(`<div class="exo trouver"><div class="texte ${code?'code':''}">${x.map((m,i)=>`<button type="button" data-i="${i}">${Array.isArray(m)?m[0]:m}</button>`).join(code?'':' ')}</div>${RESTE}</div>`);z.append(v);dit(v,`${n} ${quoi}. Touche le texte.`);
  v.onclick=e=>{const b=e.target.closest('[data-i]');if(!b||b.disabled)return;const m=x[b.dataset.i];if(!Array.isArray(m)){rate();secoue(b);return dit(v,bon,'non')}b.disabled=true;b.classList.add('pris');t++;dit(v,t===n?fin:`${m[1]} Encore ${n-t}.`,'oui');if(t===n)ok()}},

/* associer : {p:[[gauche,droite,explication]]} */
paires({p,fin},z,ok,rate){let g=null,n=0;const v=el(`<div class="exo paires"><div class="colonnes"><div>${melange(p).map(x=>`<button type="button" data-g="${p.indexOf(x)}" aria-pressed="false">${x[0]}</button>`).join('')}</div><div>${brouille(p).map(x=>`<button type="button" data-d="${p.indexOf(x)}">${x[1]}</button>`).join('')}</div></div>${RESTE}</div>`);z.append(v);dit(v,'Touche une carte à gauche, puis sa réponse à droite.');
  const choisis=b=>{g=b;$$('[data-g]',v).forEach(x=>x.setAttribute('aria-pressed',x===b))};
  v.onclick=e=>{const b=e.target.closest('button');if(!b||b.disabled)return;if(b.dataset.g)return choisis(b);if(!g)return dit(v,'Commence par la gauche.');
    if(b.dataset.d!==g.dataset.g){rate();secoue(b);return dit(v,'Pas celle-là. Relis la carte de gauche.','non')}n++;[g,b].forEach(x=>{x.disabled=true;x.dataset.n=n});const x=p[b.dataset.d];choisis(null);dit(v,n===p.length?fin||x[2]:x[2]||'Oui.','oui');if(n===p.length)ok()}},

/* montrer du doigt sur un dessin : {svg, q:[[question,x,y,rayon,explication]], l,h} */
zone({svg,q,l=400,h=260},z,ok,rate){let i=0;const v=el(`<div class="exo zone"><h3></h3><div class="fig"><svg viewBox="0 0 ${l} ${h}">${svg}${q.map(([n,x,y,r],j)=>`<circle class="cible" cx="${x}" cy="${y}" r="${r}" tabindex="0" role="button" aria-label="Endroit ${j+1}" data-j="${j}"/>`).join('')}<g class="poses"></g></svg></div>${RESTE}</div>`);z.append(v);const s=$('svg',v);
  const dess=()=>$('h3',v).textContent=i<q.length?q[i][0]:'Tout est là.';
  const touche=(x,y)=>{if(i>=q.length)return;const[,a0,b,r,m,L]=q[i],a=a0+(L>0?56:0);if(!(L?.call?L(x,y):L?Math.abs(x-a0)<=L&&Math.abs(y-b)<=r:Math.hypot(x-a0,y-b)<=r)){rate();return dit(v,'Pas là. Regarde encore le dessin.','non')}$('.poses',v).insertAdjacentHTML('beforeend',`<g class="pose"><circle cx="${a}" cy="${b}" r="13"/><text x="${a}" y="${b+5}">${i+1}</text></g>`);i++;dit(v,m,'oui');dess();if(i>=q.length)ok()};
  s.onclick=e=>{const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(s.getScreenCTM().inverse());touche(p.x,p.y)};
  s.onkeydown=e=>{const j=e.target.dataset?.j;if(j&&(e.key==='Enter'||e.key===' ')){e.preventDefault();touche(q[j][1],q[j][2])}};dess()},

/* calculer : {q:[{s,r,tol,u,aide,oui}]} */
calcul({q},z,ok,rate){let i=0,n=0;const v=el(`<div class="exo calcul"><p class="tour"></p><div class="situ"></div><form><input inputmode="decimal" autocomplete="off" aria-label="Ta réponse"><span></span><button type="submit">Vérifier</button></form>${RESTE}</div>`);z.append(v);const I=$('input',v);
  const dess=()=>{const x=q[i];n=0;$('.tour',v).textContent=q.length>1?`${i+1} sur ${q.length}`:'';$('.situ',v).innerHTML=x.s;$('form span',v).textContent=x.u||'';I.value='';I.disabled=false;$('form button',v).textContent='Vérifier';dit(v,'')};
  $('form',v).onsubmit=e=>{e.preventDefault();if(I.disabled){i++;dess();I.focus({preventScroll:true});return}const x=q[i],r=parseFloat(I.value.replace(/[\s\u00a0\u202f]/g,'').replace(',','.'));if(isNaN(r))return dit(v,'Écris un nombre.');
    if(Math.abs(r-x.r)<=(x.tol||0)){I.disabled=true;dit(v,x.oui,'oui');if(i<q.length-1)$('form button',v).textContent='Suivant';else{$('form button',v).disabled=true;ok()}}else{rate();n++;secoue(I);dit(v,n>1?`${x.aide} Réponse : ${nb(x.r,x.r%1?1:0)}${x.u||''}.`:x.aide,'non')}};dess()},

/* écrire : {ph, r:[[règle,test(texte)]], m:modèle, note} — rien n'est enregistré */
texte({ph,r,m,note='Ce que tu écris reste sur cet écran. Rien n’est enregistré.',lignes=4},z,ok){const v=el(`<div class="exo ecrire"><textarea rows="${lignes}" maxlength="700" placeholder="${ph}" aria-label="Ton texte"></textarea><ul>${r.map(x=>`<li>${x[0]}</li>`).join('')}</ul>${RESTE}<p class="petit">${note}</p></div>`);z.append(v);const T=$('textarea',v),L=$$('li',v);let g=false;
  T.oninput=()=>{const t=T.value.trim(),k=r.map(x=>!!t&&!!x[1](t));L.forEach((l,i)=>l.classList.toggle('oui',k[i]));if(k.every(Boolean)&&!g){g=true;dit(v,m?`C’est bon. Un exemple, pour comparer : ${m}`:'C’est bon. Garde-le.','oui');ok()}}},

/* faire pour de vrai, avec un minuteur : {s, e:[[seconde,texte]], v:[à vérifier], souffle} */
chrono({s,e,v:verif,souffle,avant},z,ok){let id,t0;const v=el(`<div class="exo chrono"><div class="cercle ${souffle?'souffle':''}"><b>${mmss(s)}</b><span></span></div><ol>${e.map(x=>`<li>${x[1]}</li>`).join('')}</ol>${RESTE}<div class="suite"><button type="button" class="lancer">Lancer le minuteur</button><button type="button" class="lien fini" hidden>J’ai fini</button></div><div class="verif" hidden><p>Vérifie, honnêtement :</p>${verif.map(x=>`<label><input type="checkbox"><span>${x}</span></label>`).join('')}</div></div>`);z.append(v);if(avant)dit(v,avant);const C=$('.cercle',v),L=$$('li',v);
  const fin=()=>{clearInterval(id);C.style.setProperty('--p',1);C.classList.remove('va');$('.suite',v).hidden=true;$('.verif',v).hidden=false;dit(v,'');$('.verif',v).scrollIntoView?.({block:'nearest'})};
  $('.lancer',v).onclick=()=>{t0=performance.now();C.classList.add('va');$('.lancer',v).hidden=true;$('.fini',v).hidden=false;dit(v,'');const pas=()=>{const t=(performance.now()-t0)/1000;$('b',C).textContent=mmss(Math.max(0,Math.ceil(s-t)));C.style.setProperty('--p',Math.min(1,t/s));const k=e.findLastIndex(x=>t>=x[0]);L.forEach((l,i)=>{l.classList.toggle('on',i===k);l.classList.toggle('fait',i<k)});if(souffle)$('span',C).textContent=t%10<4?'Inspire':'Expire';if(t>=s)fin()};pas();id=setInterval(pas,200)};
  $('.fini',v).onclick=fin;$('.verif',v).onchange=()=>{if($$('.verif input',v).every(i=>i.checked))ok()};return()=>clearInterval(id)},

/* parler dans le téléphone : {s, texte, dit(mesures)→[réussi,message]} — analysé sur place, jamais envoyé */
micro({s,texte,dit:juge,repli},z,ok,rate){let flux,rec,ctx,id,url,n=0,mort=false;const v=el(`<div class="exo micro"><blockquote>${texte}</blockquote><div class="onde"><svg viewBox="0 0 600 90" preserveAspectRatio="none"><path/></svg><button type="button" class="parle" aria-label="Enregistrer"><i></i></button><b>${mmss(s)}</b></div>${RESTE}<div class="suite"><button type="button" class="lien moi">Le faire sans micro</button><audio controls hidden></audio></div><p class="petit">Ta voix reste dans ton téléphone. Elle n’est pas envoyée.</p></div>`);z.append(v);dit(v,'Appuie sur le rond, puis parle.');
  const B=$('.parle',v),coupe=()=>{clearInterval(id);flux?.getTracks().forEach(t=>t.stop());flux=null;ctx?.close().catch(()=>{});ctx=null;B.classList.remove('va')};
  const trace=R=>{const m=.22;$('path',v).setAttribute('d',R.map((r,i)=>{const x=i/(s*20)*600,h=Math.max(1.5,Math.min(42,r/m*42));return`M${x.toFixed(1)} ${45-h}V${45+h}`}).join(''))};
  const mesure=(R,pic)=>{const t=[...R].sort((a,b)=>a-b),fond=t[t.length*.12|0]||0,seuil=Math.max(.011,fond*2.4),p=R.map(r=>r>seuil),a=p.indexOf(true),b=p.lastIndexOf(true),sil=[];let c=0;for(let i=a;i<=b&&a>=0;i++){if(p[i]){if(c)sil.push(c/20);c=0}else c++}
    const voix=R.filter((_,i)=>p[i]);return{parle:voix.length/20,debut:a<0?s:a/20,silences:sil,plusLong:Math.max(0,...sil),moyen:voix.reduce((x,y)=>x+y,0)/(voix.length||1),pic,duree:R.length/20}};
  const sans=()=>{coupe();v.replaceChildren();EXOS.chrono({s,e:[[0,texte]],v:repli||['Je l’ai dit à voix haute, en entier.']},v,ok)};$('.moi',v).onclick=sans;
  B.onclick=async()=>{if(rec?.state==='recording'){rec.stop();return}
    try{flux=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:false,noiseSuppression:false,autoGainControl:false}})}catch{return dit(v,'Le micro n’est pas disponible ici. Fais le geste sans lui, avec le minuteur.')}
    if(mort)return coupe();ctx=new(window.AudioContext||window.webkitAudioContext)();const an=ctx.createAnalyser();an.fftSize=2048;ctx.createMediaStreamSource(flux).connect(an);const D=new Float32Array(2048),R=[];let pic=0;const T=[];rec=new MediaRecorder(flux);rec.ondataavailable=e=>T.push(e.data);
    rec.onstop=()=>{coupe();if(mort)return;const m=mesure(R,pic);url&&URL.revokeObjectURL(url);url=URL.createObjectURL(new Blob(T,{type:rec.mimeType}));const A=$('audio',v);A.src=url;A.hidden=false;n++;const[o,t]=m.parle<.6?[false,'Je n’ai presque rien entendu. Rapproche-toi et recommence.']:juge(m);dit(v,t,o?'oui':'non');if(o)ok();else{rate();if(n>1)$('.moi',v).textContent='Continuer quand même'}};
    if(n>1)$('.moi',v).onclick=()=>ok();rec.start();B.classList.add('va');dit(v,'Ça enregistre. Appuie encore pour arrêter.');const t0=performance.now();
    id=setInterval(()=>{an.getFloatTimeDomainData(D);let q=0;for(const x of D){q+=x*x;const y=Math.abs(x);if(y>pic)pic=y}const r=Math.sqrt(q/D.length);R.push(r);B.style.setProperty('--n',Math.min(1,r*6));trace(R);const t=(performance.now()-t0)/1000;$('.onde b',v).textContent=mmss(Math.max(0,Math.ceil(s-t)));if(t>=s&&rec.state==='recording')rec.stop()},50)};
  return()=>{mort=true;rec?.state==='recording'&&rec.stop();coupe();url&&URL.revokeObjectURL(url)}},

/* prendre une photo : {dit(mesures)→[réussi,message], v:[à vérifier]} — analysée sur place, jamais envoyée */
photo({dit:juge,v:verif,face},z,ok,rate){let url,n=0;const v=el(`<div class="exo prise"><div class="cadre-photo"><p>Ta photo s’affichera ici.</p></div>${RESTE}<div class="suite"><label class="prendre"><input type="file" accept="image/*" capture="${face?'user':'environment'}"><span>Prendre la photo</span></label><button type="button" class="lien sans">Je l’ai faite avec mon appareil</button></div><div class="verif" hidden><p>Vérifie, honnêtement :</p>${verif.map(x=>`<label><input type="checkbox"><span>${x}</span></label>`).join('')}</div><p class="petit">La photo est regardée dans ton téléphone. Elle n’est pas envoyée.</p></div>`);z.append(v);
  $('.sans',v).onclick=()=>{$('.verif',v).hidden=false;$('.suite',v).hidden=true};$('.verif',v).onchange=()=>{if($$('.verif input',v).every(i=>i.checked))ok()};
  $('input[type=file]',v).onchange=async e=>{const f=e.target.files[0];if(!f)return;url&&URL.revokeObjectURL(url);url=URL.createObjectURL(f);const im=new Image;im.alt='Ta photo';im.src=url;try{await im.decode()}catch{return dit(v,'Je n’arrive pas à lire cette image. Essaie une photo JPEG.')}$('.cadre-photo',v).replaceChildren(im);
    const W=96,H=Math.max(24,Math.round(W*im.naturalHeight/im.naturalWidth)),c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d',{willReadFrequently:true});g.drawImage(im,0,0,W,H);const d=g.getImageData(0,0,W,H).data;
    const moy=(x0,x1,y0,y1)=>{let s=0,k=0;for(let y=Math.floor(y0*H);y<y1*H;y++)for(let x=Math.floor(x0*W);x<x1*W;x++){const i=(y*W+x)*4;s+=.2126*d[i]+.7152*d[i+1]+.0722*d[i+2];k++}return s/k/255};
    const m={tout:moy(0,1,0,1),gauche:moy(.24,.48,.2,.75),droite:moy(.52,.76,.2,.75),centre:moy(.3,.7,.28,.72),bord:(moy(0,1,0,.12)+moy(0,.1,0,1)+moy(.9,1,0,1))/3};m.rapport=Math.max(m.gauche,m.droite)/Math.max(.02,Math.min(m.gauche,m.droite));
    n++;const[o,t]=juge(m);dit(v,t,o?'oui':'non');$('.prendre span',v).textContent='Refaire la photo';if(o)ok();else{rate();if(n>1)$('.sans',v).textContent='Elle me va, je continue'}};
  return()=>url&&URL.revokeObjectURL(url)},
};

export{el,$,$$};

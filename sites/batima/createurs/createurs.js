import{LOGO,PORTES,ORDRE,ieme,nb,da}from'../js/immeuble.js';
import{gain}from'../js/modele.js';
import{EN_LIGNE,appel}from'../js/compte.js';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
$$('[data-logo]').forEach(e=>e.outerHTML=LOGO);
/* la pièce prend sa couleur quand on choisit un métier */
const F=$('#porte').elements,nom=$('#nom');
$('#metiers').innerHTML=ORDRE.map(k=>`<label><input type="radio" name="m" value="${k}"><span>${PORTES[k].nom}</span></label>`).join('')+'<label><input type="radio" name="m" value="hall"><span>Autre chose</span></label>';
let choisi='';
function etat(){const n=nom.value.trim(),p=PORTES[choisi];$('#etat').textContent=!choisi?(n?`${n}, choisis un métier : la pièce prend sa couleur.`:'Choisis un métier : la pièce prend sa couleur.'):p?`${n||'Ton nom'}, ${p.nom.toLowerCase()}, ${ieme(p.etage)} étage, porte de ${p.cote}.`:`${n||'Toi'}, une porte qu’on n’avait pas prévue. Raconte.`;
  $('#surporte').textContent=n||'Ton nom ici';if(n)F.nom.value=n}
nom.oninput=etat;
$('#metiers').onchange=e=>{choisi=e.target.value;const P=$('#piece'),im=new Image;im.src=`../img/${choisi}.webp`;im.alt='';im.decode().catch(()=>{}).then(()=>{P.classList.remove('allumee');P.replaceChildren(im);for(const[a,b]of p2(choisi))document.body.style.setProperty(a,b);void P.offsetWidth;P.classList.add('allumee')});if(PORTES[choisi])F.metier.value=PORTES[choisi].nom;etat()};
function p2(k){const p=PORTES[k];return p?[['--c',p.c],['--e',p.e]]:[['--c','#f58fac'],['--e','#0d0d12']]}
$('#essai').onsubmit=e=>e.preventDefault();
try{const h=decodeURIComponent(location.hash.slice(1));if(h&&!document.getElementById(h)){nom.value=h.split(',')[0].slice(0,22);etat()}}catch{}
/* calculateur */
const C=$('#calcul');
function calc(){const v=Object.fromEntries(new FormData(C)),o=$$('output',C);for(const k in v)v[k]=+v[k];o[0].value=nb(v.abonnes);o[1].value=v.temps+'\u00a0%';o[2].value=nb(v.amenes);const g=gain(v);
  $('#recu').innerHTML=`<p>Avec ces hypothèses, ce mois-ci</p><strong>${da(g.temps+g.parrain)}</strong><dl><div><dt>Les minutes regardées chez toi</dt><dd>${da(g.temps)}</dd></div><div><dt>Les clés des gens que tu amènes</dt><dd>${da(g.parrain)}</dd></div><div><dt>Ce que tu nous paies</dt><dd>0\u00a0DA</dd></div></dl>`}
C.oninput=calc;C.onsubmit=e=>e.preventDefault();calc();
/* candidature : un message WhatsApp prérempli, envoyé par la personne elle-même */
$('#porte').onsubmit=async e=>{e.preventDefault();const v=k=>F[k].value.trim();
  if(EN_LIGNE){const b=$('#porte button');b.disabled=true;try{await appel('/candidature',Object.fromEntries(['nom','metier','ville','lien','contact','geste'].map(k=>[k,v(k)])));$('#porte').innerHTML='<p class="large recue">C’est reçu. On te répond sous une semaine.</p>'}catch(x){b.disabled=false;$('#apres').textContent=x.message}return}
  const t=[`Bonjour Batima, je m’appelle ${v('nom')}.`,`Mon métier : ${v('metier')}${v('ville')?', à '+v('ville'):''}.`,`En quatre minutes, je t’apprendrais à ${v('geste')}`,v('lien')&&`Mon travail : ${v('lien')}`].filter(Boolean).join('\n');
  const u='https://wa.me/213558678038?text='+encodeURIComponent(t);const w=window.open(u,'_blank','noopener');$('#apres').innerHTML='WhatsApp ne s’est pas ouvert ? <a class="lien" target="_blank" rel="noopener">Ouvre-le ici</a>.';$('#apres a').href=u};

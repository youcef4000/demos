import{LOGO}from'./immeuble.js';
import'./compte.js';
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
$$('[data-logo]').forEach(e=>e.outerHTML=LOGO);
const i=$('#imprimer');if(i)i.onclick=()=>print();
const net=s=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase(),c=$('#cherche');
/* on cherche dans les questions et dans les réponses, mot par mot */
if(c)c.oninput=()=>{const m=net(c.value).split(/\s+/).filter(x=>x.length>1);let n=0;
  $$('.aide details').forEach(d=>{const t=net(d.textContent),o=m.every(x=>t.includes(x));d.classList.toggle('hors',!o);d.open=o&&m.length>0&&n<3;if(o)n++});$$('.aide').forEach(s=>s.classList.toggle('hors',!$('details:not(.hors)',s)));
  $('#trouve').innerHTML=!m.length?'':n?`${n} réponse${n>1?'s':''}`:'Rien là-dessus. <a class="lien" href="#ecrire">Demande à quelqu’un</a>'};

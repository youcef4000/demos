/* Les 72 leçons, chargées porte par porte (js/lecons/<porte>.js), et la mise en scène de l'œuf. */
import{Oeuf,bonneLumiere,conseil,NARRATION}from'./oeuf.js';
const $=(s,r)=>r.querySelector(s),caisse={};
/* avec un serveur, l'adresse change avec la clé : sans clé valide, il ne donne que la première leçon de la porte */
let cle='';export const avecCle=fin=>{const c=fin?'?c='+fin:'';if(c!==cle){cle=c;for(const k in caisse)delete caisse[k]}};
export const adresse=k=>`./lecons/${k}.js${cle}`;
export const lecons=k=>caisse[k]??=import(adresse(k)).then(m=>m.default).catch(e=>{delete caisse[k];throw e});

export function monterOeuf(boite,{surPhrase,surFin,surOk,surConseil}){
  boite.innerHTML='<canvas role="img" aria-label="Un œuf sur une table, éclairé par une lampe que tu déplaces"></canvas><span class="lampe" aria-hidden="true"></span>';
  const c=$('canvas',boite),l=$('.lampe',boite);let film,libre=false,ok=false,vivant=true;
  const o=new Oeuf(c,{surChange:(a,e,main)=>{l.style.left=50+a/96*50+'%';l.style.top=100-e/88*100+'%';if(!libre)return;if(main){surConseil(conseil(a,e),a,e);if(!ok&&bonneLumiere(a,e)){ok=true;surOk()}}}});
  o.regle(4,16);if(o.mort)boite.style.background='url(../img/photo.webp) center/cover';
  return{scene:o,jouer(){film=new Audio('../voix/oeuf.mp3');let i=-1;const deb=performance.now();const pas=()=>{if(!vivant||libre)return;const t=film.error||film.paused&&!film.ended&&film.currentTime===0?(performance.now()-deb)/1000:film.currentTime;const j=NARRATION.findLastIndex(n=>t>=n.t);if(j!==i&&j>=0){i=j;const n=NARRATION[j];surPhrase(n.txt,j);o.vers(n.az,n.el,1500)}if(film.ended||t>31){surFin();return}requestAnimationFrame(pas)};film.play().catch(()=>{});pas()},
    liberer(){libre=true;film?.pause();o.vers(-8,12,700)},fermer(){vivant=false;film?.pause()}};
}

/* Le lien avec le serveur. Sans adresse (démonstration), rien n'est appelé. */
import{API}from'./config.js';
export const EN_LIGNE=!!API;
export async function appel(chemin,corps,methode=corps?'POST':'GET'){
  let r;try{r=await fetch(API+chemin,{method:methode,credentials:'same-origin',headers:corps?{'Content-Type':'application/json'}:{},body:corps?JSON.stringify(corps):undefined})}
  catch{throw Object.assign(new Error('Pas de connexion. Réessaie dans un instant.'),{code:0})}
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw Object.assign(new Error(d.message||'Le serveur a un problème. Réessaie dans un instant.'),{code:r.status});
  return d}
/* lien d'un formateur (?de=code) : gardé jusqu'à la première clé */
const de=new URLSearchParams(location.search).get('de');
try{if(de&&/^[a-z0-9-]{2,40}$/.test(de))localStorage.setItem('batima-de',de)}catch{}
export const venuDe=()=>{try{return localStorage.getItem('batima-de')||undefined}catch{}};

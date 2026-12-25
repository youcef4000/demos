/* Le modèle économique, au même endroit pour la page formateurs et le pilotage. Toutes les valeurs par défaut sont des hypothèses. */
import{ABOS as CLES,REGLES,recu}from'./regles.js';
export const DEFAUT={nouv:150,crois:10,renouv:45,an:40,part:50,fixe:650000,cac:900,portes:0,porte:60000,amenes:30,variable:80};
export const melange=an=>({mois:(100-an)/200,semestre:(100-an)/200,an:an/100});
export const mensuel=an=>{const m=melange(an);return CLES.reduce((s,c)=>s+m[c.id]*c.da/c.duree,0)};
export const premiereCle=an=>{const m=melange(an);return CLES.reduce((s,c)=>s+m[c.id]*c.da,0)};
/* ce que la maison garde sur un abonné et un mois, après formateurs, vidéos et serveurs */
export const marge=h=>{const r=recu(mensuel(h.an));return r.net*(1-h.part/100)-h.variable};
export const seuil=h=>Math.ceil((h.fixe+h.portes*h.porte)/marge(h));
/* gain mensuel d'un formateur : sa part du temps regardé, plus 20 % de la première clé des gens qu'il amène */
export const gain=({abonnes,temps,amenes,an=40})=>{const r=recu(mensuel(an));return{temps:abonnes*r.formateurs*temps/100,parrain:amenes*recu(premiereCle(an)).net*REGLES.parrain}};
export function projette(h,N=24){const m=melange(h.an),A=Object.fromEntries(CLES.map(c=>[c.id,[]])),S=[];let caisse=0;
  for(let t=0;t<N;t++){const neufs=h.nouv*Math.pow(1+h.crois/100,t);let actifs=0,produit=0,encaisse=0;
    for(const c of CLES){const re=t>=c.duree?A[c.id][t-c.duree]*h.renouv/100:0;A[c.id][t]=neufs*m[c.id]+re;const on=A[c.id].slice(Math.max(0,t-c.duree+1)).reduce((a,b)=>a+b,0);actifs+=on;produit+=on*c.da/c.duree;encaisse+=A[c.id][t]*c.da}
    const net=recu(produit).net,formateurs=net*h.part/100,parrain=neufs*h.amenes/100*recu(premiereCle(h.an)).net*REGLES.parrain,
      variables=actifs*h.variable,pub=neufs*(1-h.amenes/100)*h.cac,charges=h.fixe+h.portes*h.porte+pub+parrain+variables,garde=net-formateurs,resultat=garde-charges;
    caisse+=recu(encaisse).net-formateurs-charges;S.push({mois:t+1,actifs,net,garde,charges,formateurs:formateurs+parrain,resultat,caisse})}
  return S}

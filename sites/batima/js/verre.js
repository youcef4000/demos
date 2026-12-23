/* Verre cannelé : chaque cannelure est une petite lentille qui comprime et retourne ce qu'il y a derrière.
   On redessine la pièce, cannelure par cannelure, dans un canvas posé au fond de chaque carreau. */
const COTE=13,LOUPE=3.4;
export class Verre{
  constructor(){this.carreaux=new Set();this.src=document.createElement('canvas');this.vus=new WeakSet();
    this.ro=new ResizeObserver(()=>this.demande());
    this.io=new IntersectionObserver(l=>{l.forEach(e=>e.isIntersecting?this.vus.add(e.target):this.vus.delete(e.target));this.demande()});
    addEventListener('scroll',()=>this.demande(),{passive:true,capture:true});addEventListener('resize',()=>{this.prepare();this.demande()})}
  /* image de fond (cadrée comme object-fit:cover, posX en %) */
  fond(im,boite,posX=50){this.im=im;this.boite=boite;this.posX=posX;const f=()=>{if(this.im===im){this.prepare();this.demande()}};im.complete&&im.naturalWidth?f():im.addEventListener('load',f,{once:true})}
  prepare(){const im=this.im;if(!im?.naturalWidth)return;const b=this.b=this.boite.getBoundingClientRect(),W=Math.max(1,b.width),H=Math.max(1,b.height),e=Math.max(W/im.naturalWidth,H/im.naturalHeight),w=im.naturalWidth*e,h=im.naturalHeight*e,x=(W-w)*this.posX/100,y=(H-h)/2;
    const p=document.createElement('canvas'),k=1/9;p.width=Math.ceil(W*k);p.height=Math.ceil(H*k);const c=p.getContext('2d');c.imageSmoothingQuality='high';c.drawImage(im,x*k,y*k,w*k,h*k);
    const s=this.src;s.width=Math.ceil(W/3);s.height=Math.ceil(H/3);const d=s.getContext('2d');d.imageSmoothingQuality='high';d.drawImage(p,0,0,s.width,s.height);d.globalCompositeOperation='lighter';d.globalAlpha=.38;d.drawImage(p,0,0,s.width,s.height)}
  pose(el){if(el.querySelector(':scope>.cannele'))return;const c=document.createElement('canvas');c.className='cannele';c.setAttribute('aria-hidden','true');el.prepend(c);this.carreaux.add(el);this.ro.observe(el);this.io.observe(el)}
  vide(){this.carreaux.forEach(e=>{this.ro.unobserve(e);this.io.unobserve(e)});this.carreaux.clear()}
  demande(){this.raf??=requestAnimationFrame(()=>{this.raf=null;this.dessine()})}
  dessine(){if(!this.src.width||!this.im)return;const b=this.boite.getBoundingClientRect();
    for(const el of this.carreaux){if(!this.vus.has(el))continue;const c=el.firstElementChild,r=el.getBoundingClientRect(),w=Math.ceil(r.width),h=Math.ceil(r.height/3);if(!w||!h)continue;if(c.width!==w)c.width=w;if(c.height!==h)c.height=h;
      const g=c.getContext('2d'),S=this.src,sy=(r.top-b.top)/3,X=r.left-b.left;g.fillStyle='#ffffff';g.fillRect(0,0,w,h);
      for(let x=0;x<w;x+=COTE){const L=COTE*LOUPE,sx=(X+x+COTE/2-L/2)/3;g.save();g.translate(x+COTE,0);g.scale(-1,1);
        const y0=Math.max(0,sy),y1=Math.min(S.height,sy+h);if(y1>y0)g.drawImage(S,Math.max(0,Math.min(S.width-L/3,sx)),y0,L/3,y1-y0,0,y0-sy,COTE+.6,y1-y0);g.restore()}}}
}

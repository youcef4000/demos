/* L'œuf : une vraie scène 3D (lancer de rayons en WebGL) qu'on éclaire en déplaçant la lampe.
   az : 0 = lampe à côté de l'appareil photo, 90 = pile sur le côté. el : hauteur en degrés. */
const VS='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const FS=`precision highp float;uniform vec2 R;uniform vec3 L;uniform float A;uniform float Q;
float oeuf(vec3 p){p.y-=.62;float k=p.y>0.?1.42:1.02;vec3 q=vec3(p.x,p.y/k,p.z);float r=length(q);return (r-.6)*(r<.001?1.:.72);}
float bois(vec3 p){vec3 q=abs(p-vec3(0.,-.08,.1))-vec3(1.9,.06,1.15);return length(max(q,0.))+min(max(q.x,max(q.y,q.z)),0.)-.02;}
float map(vec3 p){return min(oeuf(p),min(bois(p),p.z+2.7));}
vec3 N(vec3 p){vec2 e=vec2(.0015,0.);return normalize(vec3(map(p+e.xyy)-map(p-e.xyy),map(p+e.yxy)-map(p-e.yxy),map(p+e.yyx)-map(p-e.yyx)));}
float ombre(vec3 o,vec3 d,float m){float t=.03,k=1.;for(int i=0;i<34;i++){float h=map(o+d*t);if(h<.001)return 0.;k=min(k,9.*h/t);t+=clamp(h,.03,.22);if(t>m)break;}return clamp(k,0.,1.);}
float h1(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}
float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
vec3 rendu(vec2 fc){vec2 u=(fc*2.-R)/R.y;if(R.x<R.y)u*=1.25;
vec3 ro=vec3(0.,1.25,5.1),ta=vec3(0.,.62,0.),f=normalize(ta-ro),r=normalize(cross(f,vec3(0,1,0))),v=cross(r,f);
vec3 rd=normalize(f*2.75+u.x*r+u.y*v);float t=1.;for(int i=0;i<90;i++){float h=map(ro+rd*t);if(h<.0008*t||t>12.)break;t+=h;}
vec3 c=vec3(.02,.006,.01);
if(t<12.){vec3 p=ro+rd*t,n=N(p),l=L-p;float dl=length(l);l/=dl;vec3 a;float s=0.;
 if(oeuf(p)<.004){a=vec3(.93,.89,.82)+.02*(bruit(p.xy*42.)-.5);s=.22;}
 else if(p.z<-2.6){float y=p.y;a=y>1.02?vec3(.83,.81,.72):y>.965?vec3(.06,.03,.04):vec3(.03,.1,.42);a*=.93+.09*bruit(p.xy*7.)+.05*bruit(p.xy*31.);s=y<.965?.12:0.;}
 else if(p.y<.02&&p.y>-.2){float g=bruit(vec2(p.x*3.2,p.z*34.));a=mix(vec3(.34,.17,.08),vec3(.52,.29,.14),g);s=.05;}else a=vec3(.2);
 float d=max(dot(n,l),0.)*ombre(p+n*.006,l,dl);float att=15./(1.+dl*dl);
 vec3 chaud=vec3(1.,.8,.52);
 c=a*chaud*d*att+a*vec3(.10,.075,.085)*(.55+.45*n.y)+chaud*s*pow(max(dot(reflect(rd,n),l),0.),26.)*d*att*.6;
 if(oeuf(p)<.004)c+=a*vec3(.05,.03,.015)*max(-n.y,0.)*d;}
c=c/(c+.62)*1.32;c=pow(c,vec3(.4545));c*=1.-.24*dot(u*.52,u*.52);return c;}
void main(){vec3 c=vec3(0.);float n=0.;for(int i=0;i<4;i++){if(float(i)>=Q)break;vec2 o=Q<2.?vec2(0.):(i==0?vec2(-.375,-.125):i==1?vec2(.125,-.375):i==2?vec2(.375,.125):vec2(-.125,.375));c+=rendu(gl_FragCoord.xy+o);n+=1.;}
c=c/n+(h1(gl_FragCoord.xy)-.5)*.02;gl_FragColor=vec4(mix(c*vec3(.35,.2,.24),c,A),1.);}`;

export class Oeuf{
  constructor(canvas,{surChange}={}){
    this.c=canvas;this.surChange=surChange;this.az=4;this.el=16;this.but=null;this.allume=1;this.sale=true;
    const gl=this.gl=canvas.getContext('webgl',{antialias:false,alpha:false,powerPreference:'low-power'});
    if(!gl){this.mort=true;return}
    const sh=(t,s)=>{const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(o));return o};
    const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,VS));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,FS));gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);gl.useProgram(p);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
    this.u={R:gl.getUniformLocation(p,'R'),L:gl.getUniformLocation(p,'L'),A:gl.getUniformLocation(p,'A'),Q:gl.getUniformLocation(p,'Q')};
    new ResizeObserver(()=>this.taille()).observe(canvas);this.taille();
    new IntersectionObserver(e=>{this.vu=e[0].isIntersecting;if(this.vu)this.boucle()}).observe(canvas);
    canvas.addEventListener('pointerdown',e=>{this.tire=true;canvas.setPointerCapture(e.pointerId);this.pointe(e)});
    canvas.addEventListener('pointermove',e=>{if(this.tire)this.pointe(e)});
    for(const n of['pointerup','pointercancel'])canvas.addEventListener(n,()=>this.tire=false);
  }
  taille(){const r=this.c.getBoundingClientRect(),q=Math.min(devicePixelRatio||1,1.5),k=Math.min(1,(innerWidth<900?620:980)/(r.width*q||1));
    this.c.width=Math.max(2,r.width*q*k|0);this.c.height=Math.max(2,r.height*q*k|0);this.sale=true;this.boucle()}
  pointe(e){const r=this.c.getBoundingClientRect(),x=(e.clientX-r.left)/r.width*2-1,y=1-(e.clientY-r.top)/r.height;
    this.but=null;this.regle(Math.max(-88,Math.min(88,x*96)),Math.max(6,Math.min(82,y*88)),true)}
  regle(az,el,main){this.az=az;this.el=el;this.sale=true;this.surChange?.(az,el,!!main);this.boucle()}
  vers(az,el,ms=1400){this.but={a0:this.az,e0:this.el,az,el,t0:performance.now(),ms};this.boucle()}
  boucle(){if(this.mort||this.raf||!this.vu)return;this.raf=requestAnimationFrame(t=>{this.raf=0;
    if(this.but){const b=this.but,k=Math.min(1,(t-b.t0)/b.ms),s=k<.5?4*k*k*k:1-Math.pow(-2*k+2,3)/2;this.az=b.a0+(b.az-b.a0)*s;this.el=b.e0+(b.el-b.e0)*s;this.sale=true;this.surChange?.(this.az,this.el,false);if(k>=1)this.but=null}
    if(this.sale)this.dessine(1);clearTimeout(this.net);if(this.but)this.boucle();else this.net=setTimeout(()=>this.dessine(4),110)})}
  lampe(){const a=this.az*Math.PI/180,e=this.el*Math.PI/180,d=3.3;return[Math.sin(a)*Math.cos(e)*d,.5+Math.sin(e)*d,Math.cos(a)*Math.cos(e)*d]}
  dessine(q=1){const g=this.gl;g.viewport(0,0,this.c.width,this.c.height);g.uniform2f(this.u.R,this.c.width,this.c.height);g.uniform3fv(this.u.L,this.lampe());g.uniform1f(this.u.A,this.allume);g.uniform1f(this.u.Q,q);g.drawArrays(g.TRIANGLES,0,3);this.sale=false}
}
export const bonneLumiere=(az,el)=>Math.abs(az)>=36&&Math.abs(az)<=56&&el>=34&&el<=56;
export function conseil(az,el){const a=Math.abs(az);
  if(bonneLumiere(az,el))return'Voilà. Sur le côté, un peu en hauteur : l’œuf est rond.';
  if(a<20)return'La lampe est presque en face : l’œuf paraît plat.';
  if(a>66)return'Trop sur le côté : la moitié de l’œuf disparaît.';
  if(el>62)return'Trop haut : sur un visage, les yeux seraient dans le noir.';
  if(el<28)return'Trop bas : l’ombre file loin sur le mur. Monte la lampe.';
  return'Tu y es presque. Cherche le milieu entre la face et le côté.'}
/* Narration (30 s) : à chaque repère, la caméra garde l'œuf et la lampe bouge toute seule */
export const NARRATION=[
  {t:0,   txt:'Un œuf, une table, une lampe. C’est tout ce qu’il te faut pour comprendre la lumière.',az:4,el:16},
  {t:5.95,txt:'La lampe en face : l’œuf est plat. Tu vois sa forme, pas son volume.',az:2,el:14},
  {t:10.98,txt:'Déplace-la sur le côté : l’ombre arrive, et l’œuf devient rond.',az:72,el:18},
  {t:15.4,txt:'Maintenant, monte la lampe : l’ombre descend sur la table, et elle raccourcit.',az:66,el:70},
  {t:20.4,txt:'Sur le côté, un peu en hauteur, à 45 degrés : c’est la lumière des portraitistes.',az:45,el:45},
  {t:25.9,txt:'Un visage, au fond, c’est un œuf avec un nez.',az:45,el:45},
  {t:29.4,txt:'À toi. Trouve-la.',az:-8,el:12},
];

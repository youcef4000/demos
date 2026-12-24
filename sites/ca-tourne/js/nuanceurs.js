// Nuanceurs GLSL du plateau de tournage. Unités : le produit fait 1 de haut, sa base est à y = 0.
export const SOMMET_PLEIN = `#version 300 es
out vec2 vUv; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); vUv=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;

const COMMUN = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D;
uniform float uT, uTemps, uPulse;
uniform vec3 uOeil, uDr, uHt, uAv; uniform vec2 uTan, uDecal;
uniform vec3 uFond, uSol, uAccent, uLum, uL; uniform float uCle, uAmb, uBrill, uDoux, uGoboF, uGoboE;
uniform int uNb; uniform vec4 uPos[5]; uniform vec2 uEch[5];
uniform vec2 uDim, uBase; uniform float uY0, uRond, uProf;
uniform sampler2D uOmbre, uReflet, uGobo;
float h11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float h21(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.103,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float bruit(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){float s=0.,a=.5;for(int i=0;i<4;i++){s+=a*bruit(p);p=mat2(1.6,1.2,-1.2,1.6)*p;a*=.5;}return s;}
float lum(vec3 c){return dot(c,vec3(.2126,.7152,.0722));}
// Lumière découpée (feuilles, persienne, lanterne) projetée le long du rayon de lumière.
float gobo(vec3 p){ if(uGoboF<=0.) return 1.; vec2 g=p.xy-p.z*uL.xy/max(uL.z,.25); g=g*uGoboE+vec2(.5,.35)+.012*vec2(sin(uTemps*.7+g.y*2.),cos(uTemps*.53+g.x*2.)); return mix(1.,texture(uGobo,g).r,uGoboF); }
vec4 pile(vec4 b,float e,out float v){ v=e<1.?mix(b.r,b.g,e):e<2.?mix(b.g,b.b,e-1.):mix(b.b,b.a,min(e-2.,1.)); return b; }
float ombre(vec3 P,vec3 L){ float o=1.; for(int i=0;i<uNb;i++){ vec3 q=(P-uPos[i].xyz)/uEch[i].x; float y=mix(uPos[i].w,atan(L.x,L.z),uRond),c=cos(y),s=sin(y);
  vec3 a=vec3(c*q.x-s*q.z,q.y,s*q.x+c*q.z),l=vec3(c*L.x-s*L.z,L.y,s*L.x+c*L.z); if(abs(l.z)<.05) continue; float k=-a.z/l.z; if(k<=0.) continue; vec3 m=a+k*l; vec2 uv=.25+.5*vec2(m.x/uDim.x+.5,(m.y+uY0)/uDim.y);
  if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.) continue; float v; pile(texture(uOmbre,uv),clamp(k*uDoux,0.,3.),v); o*=1.-v*uEch[i].y; } return o; }
float contact(vec3 P){ float o=1.; for(int i=0;i<uNb;i++){ vec3 q=(P-uPos[i].xyz)/uEch[i].x; float c=cos(uPos[i].w),s=sin(uPos[i].w); vec2 a=vec2(c*q.x-s*q.z-uBase.x,s*q.x+c*q.z); vec2 r=vec2(uBase.y,mix(max(uProf,.05),uBase.y,uRond)); float d=max(length(a/r)-1.,0.)*min(r.x,r.y*2.),h=max(-q.y,0.); o*=1.-uEch[i].y*(.62*exp(-d*9.)+.3*exp(-d*2.6))*exp(-h*5.); } return o; }
vec4 reflet(vec3 P,vec3 R,float rug){ vec4 t=vec4(0); for(int i=0;i<uNb;i++){ vec3 q=(P-uPos[i].xyz)/uEch[i].x; float y=mix(uPos[i].w,atan(-R.x,-R.z),uRond),c=cos(y),s=sin(y);
  vec3 a=vec3(c*q.x-s*q.z,q.y,s*q.x+c*q.z),l=vec3(c*R.x-s*R.z,R.y,s*R.x+c*R.z); if(abs(l.z)<.05) continue; float k=-a.z/l.z; if(k<=0.) continue; vec3 m=a+k*l; vec2 uv=.25+.5*vec2(m.x/uDim.x+.5,(m.y+uY0)/uDim.y);
  if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.) continue; float lod=log2(1.+rug*k*90.),e=.0014*exp2(lod); vec4 g=textureLod(uReflet,uv,lod)*.34; g+=(textureLod(uReflet,uv+vec2(e,e*.4),lod)+textureLod(uReflet,uv-vec2(e,e*.4),lod)+textureLod(uReflet,uv+vec2(-e*.4,e),lod)+textureLod(uReflet,uv+vec2(e*.4,-e),lod))*.165; g*=uEch[i].y; t=g+t*(1.-g.a);} return t; }
`;

/* ————————————————— DÉCORS ————————————————— */
const DECORS = {
studio: `
vec3 mur(vec3 p){ vec2 q=p.xy-uHalo.xy; float r=dot(q*vec2(.8,1.),q*vec2(.8,1.)); return uFond*(.42+.78*exp(-r*.2))+uLum*.05*exp(-r*.7); }
vec3 matiere(vec3 P,inout vec3 n,inout float g,inout float ru){ return uSol; }
#define CYCLO 1
`,
luxe: `
vec3 mur(vec3 p){ vec2 q=p.xy-vec2(0.,1.); float f=fbm(vec2(q.x*.7-uTemps*.05,q.y*.55+uTemps*.03)+fbm(q*.8+uTemps*.04)*1.4);
 float a=exp(-pow(abs(q.x+1.55)/.32,2.))+.8*exp(-pow(abs(q.x-1.7)/.24,2.)); a*=smoothstep(-1.4,.2,q.y); float b=exp(-dot(q,q)*.35);
 vec3 ch=mix(uAccent,uLum,.35); return uFond*(.55+1.9*b)+ch*(a*.15+a*f*.14)+ch*b*f*f*.07; }
vec3 matiere(vec3 P,inout vec3 n,inout float g,inout float ru){ vec2 p=P.xz*.8; float w=fbm(p*1.3+4.); float v=1.-abs(2.*fbm(p*.9+w*1.7)-1.),v2=1.-abs(2.*fbm(p*2.3-w*1.2+9.)-1.); float t=pow(v,70.)*smoothstep(.35,.7,fbm(p*1.7+20.))+.25*pow(v2,90.); ru=.05; g*=1.-.5*min(t,1.); return uSol*(.55+.6*w)+uAccent*min(t,1.)*.42; }
#define CYCLO 0
#define SANS_OMBRE_MUR 1
`,
pop: `
vec3 mur(vec3 p){ vec2 q=p.xy-uHalo.xy; float r=length(q),aa=fwidth(r)*1.2+.001; vec3 c=uFond;
 if(uMotif==1){ float a=atan(q.y,q.x)+uTemps*.12,w=sin(a*11.); float e=fwidth(w)+.001; c=mix(uFond,mix(uFond,uAccent,.42),smoothstep(-e,e,w)*smoothstep(.05,.4,r)); }
 else if(uMotif==2){ float d=max(abs(q.x)-uHalo.z,-(q.y+4.)); d=q.y>0.?r-uHalo.z:d; float e=fwidth(d)+.001; for(int i=2;i>=0;i--){ float k=d-float(i)*.32*uHalo.z; vec3 z=i==0?uAccent:i==1?mix(uFond,uAccent,.5):mix(uFond,uAccent,.22); c=mix(z,c,smoothstep(-e,e,k)); } }
 else if(uMotif==3){ float w=q.y+.16*sin(q.x*1.7+uTemps*.8)+.1*sin(q.x*3.1-uTemps*.5),e=fwidth(w)+.001; c=mix(uAccent,uFond,smoothstep(-e,e,w)); c=mix(mix(uAccent,uSol,.5),c,smoothstep(-e,e,w+.7)); }
 else if(uMotif==4) c=uFond;
 else { c=mix(uAccent,uFond,smoothstep(-aa,aa,r-uHalo.z*(1.+.035*uPulse))); }
 return c*(.97+.05*smoothstep(-1.,2.5,p.y)); }
vec3 matiere(vec3 P,inout vec3 n,inout float g,inout float ru){ ru=.3; return uSol; }
#define CYCLO 0
`,
nature: `
vec3 mur(vec3 p){ float g=gobo(p); float t=fbm(p.xy*2.4)*.6+fbm(p.xy*13.)*.4; vec3 c=uFond*(.88+.24*(t-.5)); float e=(fbm(p.xy*9.+.04)-fbm(p.xy*9.))*.9; c*=1.+e; float r=dot(p.xy-uHalo.xy,p.xy-uHalo.xy); return c*(uAmb*.86+uCle*.95*g*(.55+.5*exp(-r*.12)))*mix(vec3(1.),uLum,.5*g); }
vec3 matiere(vec3 P,inout vec3 n,inout float g,inout float ru){ float s=fbm(vec2(P.x*1.1,P.z*7.)+fbm(P.xz*2.)*.8),t=bruit(P.xz*70.); ru=.35; g*=.6; return uSol*(.84+.3*s)*(.96+.06*t); }
#define CYCLO 0
`,
neon: `
float tube(vec2 q,out float d2){ float a=atan(q.x,q.y); float d; if(uMotif==1){ vec2 k=abs(q)-vec2(uHalo.z*.82,uHalo.z*1.05); d=abs(length(max(k,0.))+min(max(k.x,k.y),0.)-.12); } else if(uMotif==2){ d=1e3; for(int i=0;i<4;i++){ float x=(float(i)-1.5)*uHalo.z*.62; vec2 k=vec2(abs(q.x-x),abs(q.y)-uHalo.z*(.75+.35*h11(float(i)+3.))); d=min(d,length(vec2(k.x,max(k.y,0.)))); } } else d=abs(length(q)-uHalo.z);
 d2=abs(length(q-vec2(.0,-.05))-uHalo.z*1.32); if(a>-1.9&&a<.7) d2=max(d2,min(length(q-vec2(0.,-.05)-uHalo.z*1.32*vec2(sin(.7),cos(.7))),length(q-vec2(0.,-.05)-uHalo.z*1.32*vec2(sin(-1.9),cos(-1.9))))); return d; }
vec3 mur(vec3 p){ vec2 q=p.xy-uHalo.xy; float d2,d=tube(q,d2); float v=.86+.14*uPulse; float cote=fract(p.x*4.)-.5; float rel=.55+.45*cos(cote*6.283); vec3 c=uFond*(.25+.35*rel);
 vec3 h=uAccent*(.020/(d*d+.012)*.16+.20*exp(-d*1.7))+uLum*(.012/(d2*d2+.012)*.13+.13*exp(-d2*1.9)); c+=h*(.35+.65*rel)*v; c+=(uAccent*1.6+.9)*smoothstep(.030,.016,d)*2.2*v+(uLum*1.6+.7)*smoothstep(.022,.011,d2)*1.7*v; return c; }
vec3 matiere(vec3 P,inout vec3 n,inout float g,inout float ru){ float f=smoothstep(.42,.62,fbm(P.xz*1.1+3.)); vec2 e=vec2(bruit(P.xz*26.)-.5,bruit(P.xz*26.+17.)-.5); n=normalize(vec3(e.x*.10*(1.-f)+.006*sin(P.x*9.+uTemps),1.,e.y*.10*(1.-f)+.006*sin(P.z*11.-uTemps))); g*=mix(.62,1.,f); ru=mix(.16,.015,f); return uSol*(.6+.5*bruit(P.xz*40.)); }
#define CYCLO 0
`,
zellige: `
vec3 mur(vec3 p){ vec2 h=p.xy-uHalo.xy; float R=uHalo.z; float da=h.y>-.12*R?length(h)-R:max(abs(h.x)-R*.985,-(h.y+9.)); float g=gobo(p);
 vec2 q=p.xy*uHalo.w; vec2 c=fract(q)-.5,id=floor(q); float d=min(max(abs(c.x),abs(c.y)),(abs(c.x)+abs(c.y))*.70711)-.3535; float w=fwidth(q.x)*.8+.004; bool et=d<0.; if(!et) id=floor(q+.5)+.37;
 float v=h21(id),v2=h21(id+7.7); vec3 col=et?mix(uAccent,mix(uAccent,vec3(.95,.93,.88),.8),step(.72,v)):mix(uFond,uFond*.55+uSol*.2,step(.6,v)); col*=.72+.5*v2; vec2 nn=(vec2(h21(id+1.3),h21(id+5.1))-.5)*.32+(vec2(bruit(q*9.),bruit(q*9.+30.))-.5)*.14;
 vec3 n=normalize(vec3(nn,1.)); float dif=max(dot(n,uL),0.); vec3 V=normalize(uOeil-p),H=normalize(V+uL); float sp=pow(max(dot(n,H),0.),70.); float j=smoothstep(w*.4,w*1.7,abs(d)-.006); vec3 z=mix(vec3(.80,.76,.68)*.42,col*(uAmb*.8+uCle*dif*1.05*g)+uLum*sp*1.3*g,j);
 float r=dot(h,h); vec3 niche=uSol*(.42+.75*exp(-r*.9))*(uAmb+uCle*.8*g)*(.93+.14*fbm(p.xy*5.)); float e=fwidth(da)+.002; vec3 bord=mix(uAccent,uLum,.45)*(.55+.5*smoothstep(.06,.0,abs(da-.045)))*(uAmb+uCle*g); vec3 o=mix(niche,bord,smoothstep(-e,e,da)); o=mix(o,z,smoothstep(-e,e,da-.085)); o*=1.-.55*exp(-max(da,0.)*9.)*step(.085,da); o*=1.-.5*smoothstep(-.28*R,0.,da)*step(da,0.); return o*(.6+.5*exp(-r*.14)); }
vec3 matiere(vec3 P,inout vec3 n,inout float g,inout float ru){ ru=.14; return uSol*(.7+.5*fbm(P.xz*3.)); }
#define CYCLO 0
`,
sable: `
float dune(float x,float k){ return .30*sin(x*.9+k)+.16*sin(x*2.1+k*2.3)+.05*sin(x*4.7+k); }
vec3 ciel(vec3 d){ float e=d.y/max(length(d.xz),.001),a=atan(d.x,-d.z); vec3 c=mix(mix(uLum,uFond,.35),uFond,smoothstep(0.,.62,e)); vec2 s=vec2(a-uHalo.x,e-uHalo.y); float r=length(s); c+=uAccent*.30*exp(-r*5.); c=mix(c,uAccent*1.15+.25,smoothstep(uHalo.z+.004,uHalo.z-.004,r)); 
 float h1=.075+.09*dune(a*2.2,1.7),h2=.03+.07*dune(a*2.9,4.2); vec3 s1=mix(uSol,c,.62),s2=mix(uSol*.86,c,.32); c=mix(c,s1,smoothstep(.004,-.004,e-h1)); c=mix(c,s2*(.8+.3*smoothstep(-.05,.1,dune(a*2.9,4.2))),smoothstep(.004,-.004,e-h2)); return c; }
vec3 mur(vec3 p){ return ciel(p-uOeil); }
vec3 matiere(vec3 P,inout vec3 n,inout float g,inout float ru){ vec2 p=P.xz; float w=fbm(p*1.1)*2.6; float ph=p.y*15.+p.x*3.5+w*3.2; float l=length(P-uOeil); float am=.34*smoothstep(9.,2.,l); float gr=(bruit(p*160.)-.5)*.35*smoothstep(4.,1.,l); vec2 dd=vec2(cos(p.x*1.2+1.)*.12,cos(p.y*1.5)*.10); n=normalize(vec3(-cos(ph)*am*.3+dd.x+gr*.4,1.,-cos(ph)*am+dd.y+gr)); g=0.; ru=1.; return uSol*(.88+.24*fbm(p*2.))*(1.+gr*.35); }
#define CYCLO 2
`,
eau: `
vec3 ciel(vec3 d){ float e=d.y/max(length(d.xz),.001); vec3 c=mix(mix(uFond,vec3(1.),.55),uFond,smoothstep(-.05,.7,e)); vec2 q=vec2(atan(d.x,-d.z)*2.2,e*3.); c=mix(c,mix(uLum,vec3(1.),.5),.42*smoothstep(.45,.8,fbm(q*1.3+vec2(uTemps*.03,0.)))); return c+uLum*.35*exp(-length(vec2(d.x/-d.z-uHalo.x,e-uHalo.y))*3.2); }
vec3 mur(vec3 p){ return ciel(p-uOeil); }
float onde(vec2 p){ float r=length(p-uPos[0].xz); float o=.012*sin(r*22.-uTemps*5.)*exp(-r*1.1)*smoothstep(.0,.35,r); return o+.030*bruit(p*2.2+uTemps*vec2(.35,.2))+.014*bruit(p*5.3-uTemps*vec2(.3,.5)); }
vec3 matiere(vec3 P,inout vec3 n,inout float g,inout float ru){ vec2 p=P.xz; float l=length(P-uOeil),e=.02; float o=onde(p); float fa=smoothstep(14.,1.5,l); n=normalize(vec3((o-onde(p+vec2(e,0.)))/e*fa,1.,(o-onde(p+vec2(0.,e)))/e*fa)); vec2 q=p*3.2+n.xz*1.5; float c=pow(1.-abs(2.*fbm(q+fbm(q+uTemps*.4)*.9)-1.),9.); ru=.012; return uSol*(.62+.2*o)+uLum*c*.22*smoothstep(7.,1.,l); }
#define CYCLO 2
`,
soie: `
float pli(vec2 p){ vec2 q=p; q.x+=.32*sin(p.y*.9+uTemps*.35)+.12*sin(p.y*2.3-uTemps*.27); float a=sin(q.x*2.3+1.4*sin(p.y*.55+uTemps*.22)+.9*bruit(p*.8+uTemps*.1)); float b=sin(q.x*5.1-p.y*1.1+uTemps*.31); return .16*a+.05*b+.018*sin(q.x*11.+p.y*2.); }
vec3 tissu(vec2 p,vec3 c){ float e=.012,o=pli(p); vec3 n=normalize(vec3((o-pli(p+vec2(e,0.)))/e,(o-pli(p+vec2(0.,e)))/e,.75)); vec3 l=normalize(vec3(uL.x,.55,.8)); float d=max(dot(n,l),0.),s=pow(max(dot(n,normalize(l+vec3(0.,0.,1.))),0.),16.); return c*(.16+1.02*d)*(.72+1.6*(o+.21))+mix(c,uLum,.45)*s*.6; }
vec3 mur(vec3 p){ return tissu(p.xy+vec2(0.,.0),uFond); }
vec3 matiere(vec3 P,inout vec3 n,inout float g,inout float ru){ g=0.; return tissu(vec2(P.x,-(P.z+uD)*.55),uFond)*1.05; }
#define CYCLO 1
`
};
export const NOMS_DECORS = Object.keys(DECORS);
export const nuanceurDecor = nom => COMMUN + `
uniform vec4 uHalo; uniform float uD, uGloss, uRug; uniform vec2 uSocle; uniform vec3 uPierre; uniform int uMotif; uniform float uEclair;
in vec2 vUv; out vec4 col;
` + DECORS[nom] + `
vec3 fond(vec3 o,vec3 d){
#if CYCLO==2
 vec3 p=uOeil+d*8.; return mur(p);
#else
 if(d.z>-.02) return mur(vec3(clamp(d.x*4.,-6.,6.),1.,-uD))*.6; float k=(-uD-o.z)/d.z; return mur(o+d*k);
#endif
}
float ombreSocle(vec3 P){ if(uSocle.x<=0.) return 1.; float k=(0.-P.y)/max(uL.y,.05); vec2 a=P.xz,b=uL.xz*k; float t=clamp(-dot(a,b)/max(dot(b,b),1e-4),0.,1.); float d=length(a+b*t)-uSocle.x; return smoothstep(-.05,.05+.12*t,d); }
vec3 surface(vec3 P,vec3 d,vec3 alb,vec3 n,float g,float ru,float sol){
 float o=ombre(P,uL),c=contact(P),gb=gobo(P); o*=mix(1.,ombreSocle(P),sol); if(uSocle.x>0.&&sol>.5){ float r=length(P.xz)-uSocle.x; c*=1.-.6*exp(-max(r,0.)*5.); }
 float nl=max(dot(n,uL),0.)/max(uL.y,.35); float pool=.72+.42*exp(-dot(P.xz,P.xz)*.16);
 vec3 r=alb*(uAmb*mix(.55,1.,c)+uCle*nl*o*pool*gb*mix(vec3(1.),uLum,.35))*mix(.45,1.,c);
 if(g>0.){ vec3 R=reflect(d,n); R.y=abs(R.y); vec3 e=fond(P,R); vec4 q=reflet(P,R,ru); e=e*(1.-q.a)+q.rgb; float f=g*mix(.28,1.,pow(1.-clamp(dot(n,-d),0.,1.),2.2)); r=mix(r,e,clamp(f,0.,1.)); }
 return r; }
vec3 peint(vec2 u){
 vec2 n=(u*2.-1.-uDecal)*uTan; vec3 d=normalize(uAv+uDr*n.x+uHt*n.y),o=uOeil; float ys=uSocle.x>0.?-uSocle.y:0.; vec3 c; bool fait=false;
 if(uSocle.x>0.){ // socle : dessus puis côté du cylindre
  if(d.y<0.&&o.y>0.){ vec3 P=o-d*(o.y/d.y); float r=length(P.xz); if(r<uSocle.x){ vec3 m=uPierre*(.86+.28*fbm(P.xz*4.)); m*=.97+.05*bruit(P.xz*90.); c=surface(P,d,m,vec3(0.,1.,0.),uGloss*.5,.25,0.)*(1.+.25*smoothstep(uSocle.x-.02,uSocle.x,r)); fait=true; } }
  if(!fait){ float A=dot(d.xz,d.xz),B=dot(o.xz,d.xz),C=dot(o.xz,o.xz)-uSocle.x*uSocle.x,D=B*B-A*C; if(D>0.){ float k=(-B-sqrt(D))/A; vec3 P=o+d*k; if(k>0.&&P.y<0.&&P.y>ys){ vec3 N=vec3(P.x,0.,P.z)/uSocle.x; float a=atan(N.x,N.z); vec3 m=uPierre*(.84+.3*fbm(vec2(a*3.,P.y*5.)))*(.97+.05*bruit(vec2(a*60.,P.y*90.))); float df=max(dot(N,normalize(uL+vec3(0.,0.,.2))),0.); float h=(P.y-ys)/uSocle.y; c=m*(uAmb*.8+uCle*df*gobo(P)*mix(vec3(1.),uLum,.35))*mix(.5,1.,smoothstep(0.,.5,h)); fait=true; } } }
 }
 if(!fait){ float ks=d.y<-1e-4?(ys-o.y)/d.y:1e9; 
#if CYCLO==2
  if(ks<60.){ vec3 P=o+d*ks,N=vec3(0.,1.,0.); float g=uGloss,ru=uRug; vec3 m=matiere(P,N,g,ru); c=surface(P,d,m,N,g,ru,1.); c=mix(c,ciel(normalize(vec3(d.x,.012,d.z))),smoothstep(6.,34.,ks)); } else c=ciel(d);
#else
  float km=d.z<-1e-4?(-uD-o.z)/d.z:1e9;
  if(ks<km&&ks<1e8){ vec3 P=o+d*ks,N=vec3(0.,1.,0.); float g=uGloss,ru=uRug; vec3 m=matiere(P,N,g,ru);
#if CYCLO==1
   float k=smoothstep(-uD+2.4,-uD+.02,P.z); c=surface(P,d,m,N,g*(1.-k),ru,1.); c=mix(c,mur(vec3(P.x,ys,-uD)),k);
#else
   c=surface(P,d,m,N,g,ru,1.); c*=1.-.35*exp(-(P.z+uD)*3.);
#endif
  } else { vec3 P=o+d*km; c=mur(P);
#if CYCLO==0
   c*=1.-.3*exp(-(P.y-ys)*3.5);
#ifndef SANS_OMBRE_MUR
   c*=mix(1.,ombre(P,uL),.75);
#endif
#endif
  }
#endif
 }
 return max(c,0.); }
// Bord du socle : 0 fond, 1 dessus, 2 côté. Là où deux coins du pixel diffèrent, on peint quatre fois et on moyenne.
int touche(vec2 u){ vec2 n=(u*2.-1.-uDecal)*uTan; vec3 d=normalize(uAv+uDr*n.x+uHt*n.y),o=uOeil; if(d.y<0.&&o.y>0.){ vec3 P=o-d*(o.y/d.y); if(length(P.xz)<uSocle.x) return 1; } float A=dot(d.xz,d.xz),B=dot(o.xz,d.xz),D=B*B-A*(dot(o.xz,o.xz)-uSocle.x*uSocle.x); if(D>0.){ float k=(-B-sqrt(D))/A,y=o.y+d.y*k; if(k>0.&&y<0.&&y>-uSocle.y) return 2; } return 0; }
void main(){ vec3 c; vec2 e=vec2(dFdx(vUv.x),dFdy(vUv.y))*.5; bool bord=false; if(uSocle.x>0.){ int t=touche(vUv-e); bord=touche(vUv+e)!=t||touche(vUv+vec2(e.x,-e.y))!=t||touche(vUv+vec2(-e.x,e.y))!=t; }
 if(bord){ e*=.5; c=(peint(vUv+e)+peint(vUv-e)+peint(vUv+vec2(e.x,-e.y))+peint(vUv+vec2(-e.x,e.y)))*.25; } else c=peint(vUv);
 col=vec4(c*uEclair,1.); }`;

/* ————————————————— PRODUIT ————————————————— */
export const SOMMET_PRODUIT = COMMUN + `
uniform mat4 uVP; uniform sampler2D uRelief; uniform vec4 uP; uniform vec4 uQ; uniform float uFace;
in vec2 aUv; out vec2 vUv; out vec3 vP; flat out mat3 vM;
void main(){ vUv=aUv; float z=textureLod(uRelief,aUv,0.).b*uProf*uFace; vec3 p=vec3((aUv.x-.5)*uDim.x,aUv.y*uDim.y-uY0,z);
 float c=cos(uP.w),s=sin(uP.w),a=cos(uQ.y),b=sin(uQ.y),e=cos(uQ.z),f=sin(uQ.z); mat3 Ry=mat3(c,0.,-s,0.,1.,0.,s,0.,c),Rx=mat3(1.,0.,0.,0.,a,b,0.,-b,a),Rz=mat3(e,f,0.,-f,e,0.,0.,0.,1.); vM=Rz*Rx*Ry;
 vec3 piv=vec3(0.,.5*uDim.y-uY0,0.)*step(.001,abs(uQ.y)+abs(uQ.z)); p=(vM*(p-piv)+piv)*vec3(uQ.x*uQ.w,uQ.x/uQ.w,uQ.x*uQ.w)+uP.xyz; vP=p; gl_Position=uVP*vec4(p,1.); }`;
export const NUANCEUR_PRODUIT = COMMUN + `
uniform sampler2D uProd,uRelief; uniform vec4 uP,uQ; uniform float uFace,uNuit,uBalai,uBalaiF,uContour,uExpo,uGouttes,uDetail,uOpa,uTeinteL; uniform vec2 uTaille; uniform vec3 uC1,uC2;
in vec2 vUv; in vec3 vP; flat in mat3 vM; out vec4 col;
float boite(vec3 r,vec3 d,vec2 t,float f){ vec3 u=normalize(cross(vec3(0.,1.,0.),d)),v=cross(d,u); float k=dot(r,d); if(k<=0.05) return 0.; vec2 p=abs(vec2(dot(r,u),dot(r,v))/k)-t; return smoothstep(f,-f,p.x)*smoothstep(f,-f,p.y); }
vec3 env(vec3 r,float ru){ float f=.05+ru*.6; vec3 c=mix(uSol*.22,uFond*.30,smoothstep(-.4,.4,r.y)); c+=uLum*(3.4*boite(r,normalize(vec3(uL.x*1.3,.28,.62)),vec2(.20,1.0),f)+1.7*boite(r,normalize(vec3(0.,1.,.30)),vec2(1.,.32),f)); c+=mix(uC2,vec3(1.),.35)*2.1*boite(r,normalize(vec3(-uL.x*1.3-.2*sign(uL.x),.12,.35)),vec2(.10,1.2),f); if(uBalaiF>0.) c+=vec3(1.)*7.*uBalaiF*boite(r,normalize(vec3(sin(uBalai),.22,cos(uBalai))),vec2(.10,2.2),f*.7); return c; }
void main(){
 vec2 uv=vUv; float a=texture(uProd,uv).a; if(uFace<0.&&uRond>.5) uv.x=1.-uv.x; vec4 b=texture(uProd,uv); a*=uOpa; if(a<.012) discard; vec3 alb=pow(b.rgb,vec3(2.2));
 vec3 g=texture(uRelief,vUv).xyz; vec2 m=(g.xy-.5)*2.; float mz=sqrt(max(1.-dot(m,m),.02));
 vec2 e=1.6/uTaille; float lx=lum(texture(uProd,uv+vec2(e.x,0.)).rgb)-lum(texture(uProd,uv-vec2(e.x,0.)).rgb),ly=lum(texture(uProd,uv+vec2(0.,e.y)).rgb)-lum(texture(uProd,uv-vec2(0.,e.y)).rgb); m-=uDetail*vec2(lx,ly);
 float goutte=0.,bord=0.; if(uGouttes>0.){ for(int k=0;k<2;k++){ float s=k==0?17.:38.; vec2 q=vUv*uDim*s+float(k)*7.3,id=floor(q),f=fract(q)-.5; vec2 h=h22(id); float pr=step(1.-uGouttes*(k==0?.42:.7),h21(id+3.1)); float r=(.16+.26*h.x)*pr; vec2 c=f-(h-.5)*.45; c.y*=.86; float d=length(c)/max(r,.001); if(d<1.){ goutte=1.; m+=c/max(r,.001)*.72*sqrt(1.-d*d*.6); bord=smoothstep(.55,1.,d)*smoothstep(-.3,1.,c.y/max(r,.001)); } } }
 vec3 N=normalize(vM*vec3(m,mz*uFace)); vec3 V=normalize(uOeil-vP); float nv=clamp(dot(N,V),0.,1.); if(dot(N,V)<0.) N=normalize(N+V*(-dot(N,V)+.02));
 float gb=gobo(vP); float dif=max(0.,(dot(N,uL)+.42)/1.42),ref=max(0.,(uL.z+.42)/1.42); float amb=uAmb+.12; float ra=(amb+uCle*dif*gb)/(amb+uCle*ref*.96); ra=mix(1.,ra,.92);
 vec3 c=alb*ra*uExpo*mix(vec3(1.),uLum/max(lum(uLum),.05),uTeinteL*dif); c+=alb*uSol*.10*(.5-.5*N.y); 
 float ao=mix(.66,1.,smoothstep(0.,.10,vUv.y)); c*=mix(1.,ao,step(uP.y,.02));
 vec3 R=reflect(-V,N); float ru=mix(.42,.10,uBrill); float F=.035+.55*pow(1.-nv,4.); vec3 sp=env(R,ru)*F*(.35+1.05*uBrill)*mix(1.,gb,.6); if(goutte>0.) { c*=1.-.30*bord; sp+=env(R,.06)*.13; }
 c*=1.-.965*uNuit; sp*=mix(1.,.55,uNuit); c+=sp; if(uBalaiF>0.) c+=alb*boite(R,normalize(vec3(sin(uBalai),.22,cos(uBalai))),vec2(.16,2.2),.16)*.75*uBalaiF;
 float ri=pow(1.-nv,2.6); c+=(N.x<0.?uC1:uC2)*ri*uContour*(.45+.55*abs(N.x))*(1.+1.4*uNuit);
 col=vec4(max(c,0.)*a,a); }`;

/* ————————————————— PLAN DE TEXTE ou PHOTO dans le décor ————————————————— */
export const SOMMET_CARTE = COMMUN + `
uniform mat4 uVP; uniform vec3 uCp; uniform vec4 uCt; // centre ; largeur, hauteur, lacet, tangage
in vec2 aUv; out vec2 vUv; out vec3 vP; out vec3 vN;
void main(){ vUv=aUv; float c=cos(uCt.z),s=sin(uCt.z),a=cos(uCt.w),b=sin(uCt.w); vec3 p=vec3((aUv.x-.5)*uCt.x,(aUv.y-.5)*uCt.y,0.); p=vec3(p.x,a*p.y,b*p.y); p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z); vN=normalize(vec3(s*a,-b,c*a)); vP=p+uCp; gl_Position=uVP*vec4(vP,1.); }`;
export const NUANCEUR_CARTE = COMMUN + `
uniform sampler2D uImg; uniform vec4 uCt; uniform vec4 uCadre; uniform int uGenre; uniform vec3 uEncre; uniform float uLueur,uOpa,uRayon,uGlace,uRevele;
in vec2 vUv; in vec3 vP; in vec3 vN; out vec4 col;
void main(){ vec2 uv=vUv;
 if(uGenre==0){ float a=texture(uImg,uv).a*uOpa; a*=smoothstep(uRevele-.06,uRevele-.12,abs(uv.x-.5)*2.-.0+(.0)); if(a<.004) discard; vec3 c=uEncre; if(uLueur<=0.) c*=mix(.62,1.,ombre(vP,uL)); else c=c*(1.+uLueur)+uLueur*.35*a; col=vec4(c*a,a); return; }
 vec2 p=(uv-.5)*uCt.xy,h=uCt.xy*.5-uRayon; vec2 q=abs(p)-h; float d=length(max(q,0.))+min(max(q.x,q.y),0.)-uRayon; float a=smoothstep(fwidth(d),-fwidth(d),d)*uOpa; if(a<.004) discard;
 vec3 c=pow(texture(uImg,uCadre.xy+uv*uCadre.zw).rgb,vec3(2.2)); vec3 V=normalize(uOeil-vP),R=reflect(-V,vN); float g=smoothstep(.12,.0,abs((uv.x+uv.y*.35)-uGlace)); c=c*(.86+.2*ombre(vP,uL))+vec3(1.)*g*.35; col=vec4(c*a,a); }`;

/* ————————————————— PARTICULES ————————————————— */
export const SOMMET_GRAINS = COMMUN + `
uniform mat4 uVP; uniform int uGrain; uniform float uVie; uniform vec3 uCentre; out vec2 vUv; flat out vec4 vI; flat out float vO;
void main(){ float i=float(gl_InstanceID); vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.; vec4 r=vec4(h11(i*1.7+.3),h11(i*2.3+7.1),h11(i*3.1+13.7),h11(i*4.9+23.)); vec3 p; float t=uTemps,s=.012,o=1.,an=r.w*6.28;
 if(uGrain==0){ p=vec3((r.x-.5)*4.4+.25*sin(t*.3+r.w*6.),mod(r.y*2.6+t*(.03+.05*r.z),2.6)-.3,mix(-2.2,1.7,r.z)); s=mix(.004,.013,r.w); o=.6*(.4+.6*sin(t*(1.+r.x)+r.y*6.)); if(r.w>.86){ s=.05; o=.10; } }
 else if(uGrain==1){ float k=mod(r.y*3.4+t*(.32+.22*r.x),3.4); p=vec3((r.x-.5)*3.6+.35*sin(k*2.1+r.z*6.),2.5-k,mix(-1.4,1.4,r.z)); s=mix(.038,.085,r.w*r.w); an+=t*(.5+r.x*1.3); }
 else if(uGrain==2){ float v=uVie*(.8+.5*r.w); vec3 d=normalize(vec3(r.x-.5,.35+r.y*.9,r.z-.5)); p=uCentre+d*(2.2*(1.-exp(-v*2.6)))*(.5+r.w)-vec3(0.,.75*v*v,0.); s=mix(.016,.034,r.x); an+=v*9.*(r.y-.5); o=smoothstep(2.6,1.8,uVie); }
 else if(uGrain==3){ float v=uVie; float a=r.x*6.28; vec3 d=vec3(cos(a),1.1+1.7*r.y,sin(a))*(.35+.75*r.z); p=uCentre+d*v*1.5-vec3(0.,2.4*v*v,0.); s=mix(.006,.022,r.w*r.w); o=step(-.02,p.y)*step(v,1.6); }
 else if(uGrain==4){ float k=fract(r.y+t*(.08+.12*r.x)); p=vec3((r.x-.5)*3.2+.05*sin(t*2.+r.w*9.),-.1+k*2.4,mix(-1.2,1.1,r.z)); s=mix(.006,.026,r.w*r.w); o=smoothstep(0.,.1,k)*smoothstep(1.,.8,k); }
 else if(uGrain==5){ float k=fract(r.y+t*(.16+.2*r.x)); p=vec3(-3.+6.*k,.02+.5*r.z*r.z+.06*sin(k*9.+r.w*6.),mix(-2.,1.6,r.w)); s=mix(.003,.008,r.x); o=.5*smoothstep(0.,.2,k)*smoothstep(1.,.8,k); }
 else { float v=uVie; float a=r.x*6.28; p=uCentre+vec3(cos(a),.12+.25*r.z,sin(a))*(.3+1.1*(1.-exp(-v*3.))*r.y); s=.05+.16*v*r.w; o=.16*exp(-v*2.4)*step(0.,v); }
 float c=cos(an),n=sin(an); vec2 z=q; if(uGrain==2) z*=vec2(1.,.55*abs(cos(t*7.+r.z*9.))+.08); if(uGrain==1) z*=vec2(.22+.78*abs(sin(t*1.7+r.x*7.)),1.); z=vec2(c*z.x-n*z.y,n*z.x+c*z.y); p+=(uDr*z.x+uHt*z.y)*s; vUv=q; vI=r; vO=o; gl_Position=uVP*vec4(p,1.); }`;
export const NUANCEUR_GRAINS = COMMUN + `
uniform int uGrain; uniform vec3 uG1,uG2,uG3; in vec2 vUv; flat in vec4 vI; flat in float vO; out vec4 col;
void main(){ float r=length(vUv),a; vec3 c=uLum; if(vO<=0.) discard;
 if(uGrain==0){ a=smoothstep(1.,.2,r); if(vI.w>.86) a=smoothstep(1.,.9,r); col=vec4(c*a*vO,0.); return; }
 if(uGrain==1){ vec2 q=vUv; float u=clamp((q.y+1.)*.5+.07*exp(-q.x*q.x*40.),0.,1.), w=1.28*pow(u,.8)*pow(1.-u,.4); a=smoothstep(.05,-.05,abs(q.x)-w); float k=clamp(q.x/max(w,.01),-1.,1.), l=.5+.42*k*(vI.y>.5?1.:-1.)-.22*exp(-q.x*q.x*260.)*(1.-u); c=mix(uG1,uG2,vI.x)*mix(vec3(.80,.62,.50),vec3(1.06),clamp(l+.35*u,0.,1.)); }
 else if(uGrain==2){ a=1.; c=vI.y<.34?uG1:vI.y<.67?uG2:uG3; }
 else if(uGrain==3||uGrain==4){ a=smoothstep(1.,.86,r); float f=smoothstep(.45,1.,r); float h=smoothstep(.34,.1,length(vUv-vec2(-.34,.4))); c=vec3(1.)*(f*.35+h*1.3)+uLum*.10; a*=.18+.6*f+h; a=min(a,1.); }
 else if(uGrain==5){ a=smoothstep(1.,0.,r); c=mix(uSol,uLum,.4); }
 else { a=smoothstep(1.,0.,r); a*=a; c=mix(uSol,vec3(1.),.35); }
 a*=vO; col=vec4(c*a,a); }`;

/* ————————————————— POSTPRODUCTION ————————————————— */
export const NUANCEUR_COPIE = `#version 300 es
precision highp float; uniform sampler2D uA; uniform float uP; in vec2 vUv; out vec4 col; void main(){ col=texture(uA,vUv)*uP; }`;
export const NUANCEUR_REDUIT = `#version 300 es
precision highp float; uniform sampler2D uA; uniform vec2 uPx; in vec2 vUv; out vec4 col;
void main(){ vec4 s=texture(uA,vUv)*4.; s+=texture(uA,vUv+uPx)+texture(uA,vUv-uPx)+texture(uA,vUv+vec2(uPx.x,-uPx.y))+texture(uA,vUv+vec2(-uPx.x,uPx.y)); col=min(s/8.,vec4(24.)); }`;
export const NUANCEUR_REMONTE = `#version 300 es
precision highp float; uniform sampler2D uA,uB; uniform vec2 uPx; uniform float uK; in vec2 vUv; out vec4 col;
void main(){ vec4 s=texture(uA,vUv)*.25; s+=(texture(uA,vUv+vec2(uPx.x,0.))+texture(uA,vUv-vec2(uPx.x,0.))+texture(uA,vUv+vec2(0.,uPx.y))+texture(uA,vUv-vec2(0.,uPx.y)))*.125; s+=(texture(uA,vUv+uPx)+texture(uA,vUv-uPx)+texture(uA,vUv+vec2(uPx.x,-uPx.y))+texture(uA,vUv+vec2(-uPx.x,uPx.y)))*.0625; col=mix(texture(uB,vUv),s,uK); }`;
// Mélange des deux plans pendant une transition, en lumière linéaire.
export const NUANCEUR_RACCORD = `#version 300 es
precision highp float; uniform sampler2D uA,uB; uniform int uTr; uniform float uK,uR,uPoids; uniform vec2 uSens; uniform vec3 uCoul,uCoul2; in vec2 vUv; out vec4 col;
vec3 file(sampler2D s,vec2 uv,vec2 v){ vec3 c=vec3(0.); for(int i=0;i<9;i++){ vec2 p=uv+v*(float(i)/8.-.5); p=abs(mod(p+1.,2.)-1.); c+=texture(s,p).rgb; } return c/9.; }
vec3 zoom(sampler2D s,vec2 uv,float z,float f){ vec3 c=vec3(0.); for(int i=0;i<9;i++){ vec2 p=.5+(uv-.5)/(z*(1.+f*(float(i)/8.))); p=abs(mod(p+1.,2.)-1.); c+=texture(s,p).rgb; } return c/9.; }
void main(){ vec2 u=vUv; float k=uK; vec3 c;
 if(uTr==0) c=texture(uA,u).rgb;
 else if(uTr==1){ float e=k*k*(3.-2.*k); e=mix(k,e,.6); vec2 v=uSens*(1.-abs(2.*k-1.))*.38; vec2 o=uSens*e; vec2 p=u+o; bool b=abs(p.x-.5)>.5||abs(p.y-.5)>.5; c=b?file(uB,u+o-uSens,v):file(uA,u+o,v); }
 else if(uTr==2){ c=k<.5?zoom(uA,u,1.+k*k*3.2,k*.55):zoom(uB,u,1.+(1.-k)*(1.-k)*-1.1,(1.-k)*.4); }
 else if(uTr==3){ float p=dot(u-.5,normalize(vec2(1.,.28)))+.5; float e=k*k*(3.-2.*k)*1.5-.25,w=.16*sin(3.1416*k)+.001; c=p<e-w?texture(uB,u+vec2((1.-k)*.12,0.)).rgb:p<e?uCoul:p<e+w*.45?uCoul2:texture(uA,u-vec2(k*.10,0.)).rgb; }
 else if(uTr==4){ vec3 a=texture(uA,u).rgb,b=texture(uB,u).rgb; float s=sin(3.1416*k),x=u.x*uR; float f=exp(-pow((x-(k*2.2-.6)*uR)/(.42*uR),2.))*(.7+.3*sin(u.y*5.+k*4.)); c=mix(a,b,smoothstep(.3,.7,k))+mix(uCoul,vec3(1.,.55,.25),.5)*f*s*1.5; }
 else if(uTr==5){ c=mix(texture(uA,u).rgb,texture(uB,u).rgb,smoothstep(0.,1.,k)); }
 else if(uTr==6){ vec2 q=(u-.5)*vec2(uR,1.); float r=length(q),e=k*k*(3.-2.*k)*.62*sqrt(1.+uR*uR)*1.15; float w=.05*sin(3.1416*k); float a=atan(q.x,q.y); c=r<e-w?texture(uB,.5+(u-.5)*(1.+.25*(1.-k))).rgb:r<e?mix(uCoul,uCoul2,step(0.,sin(a*1.+k*6.))):texture(uA,.5+(u-.5)/(1.+.12*k)).rgb; }
 else if(uTr==7){ float f=pow(1.-abs(2.*k-1.),2.); c=(k<.5?texture(uA,u):texture(uB,u)).rgb; c=mix(c,vec3(1.35),f*.95); }
 else { float n=6.,i=floor(u.x*n),d=clamp(k*1.7-i/n*.7,0.,1.); d=d*d*(3.-2.*d); c=u.y<d?texture(uB,u+vec2(0.,(1.-d)*.3)).rgb:texture(uA,u-vec2(0.,d*.12)).rgb; }
 col=vec4(c*uPoids,uPoids); }`;
export const NUANCEUR_FINAL = `#version 300 es
precision highp float; uniform sampler2D uA,uLueurs,uFlou,uTexte; uniform vec2 uRes; uniform float uHalo,uBords,uVig,uGrain,uSat,uContr,uChaud,uAber,uSeed,uNoirs,uVoile,uAvecTexte,uFonduN; uniform vec3 uTeinteB,uTeinteH; in vec2 vUv; out vec4 col;
float h(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec3 epaule(vec3 x){ vec3 a=min(x,.72),b=max(x-.72,0.); return a+.28*(1.-exp(-b/.28)); }
void main(){ vec2 u=vUv,q=u-.5; float R=uRes.x/uRes.y; vec3 c; if(uAber>0.){ vec2 d=q*uAber*dot(q,q); c=vec3(texture(uA,u+d).r,texture(uA,u).g,texture(uA,u-d).b); } else c=texture(uA,u).rgb;
 if(uBords>0.){ vec3 f=texture(uFlou,u).rgb; float m=smoothstep(.16,.52,length(q*vec2(min(R,1.),min(1./R,1.))*vec2(1.,.92))); c=mix(c,f,m*uBords); }
 vec3 l=texture(uLueurs,u).rgb; c+=max(l-.55,0.)*uHalo; c=mix(c,l,uVoile);
 c*=1.-uVig*smoothstep(.25,.95,length(q*vec2(mix(R,1.,.5),mix(1./R,1.,.5))*1.05)); c*=vec3(1.+uChaud,1.,1.-uChaud);
 c=epaule(max(c,0.)); c=mix(12.92*c,1.055*pow(max(c,.0031),vec3(1./2.4))-.055,step(.0031308,c));
 float L=dot(c,vec3(.2126,.7152,.0722)); c=mix(vec3(L),c,uSat); c=mix(c,c*c*(3.-2.*c),uContr); c+=uTeinteB*(1.-smoothstep(0.,.55,L))+uTeinteH*smoothstep(.45,1.,L); c=uNoirs+c*(1.-uNoirs); c*=1.-uFonduN;
 if(uAvecTexte>.5){ vec4 t=texture(uTexte,u); c=c*(1.-t.a)+t.rgb; }
 c+=(h(gl_FragCoord.xy+uSeed)-.5)*uGrain+(h(gl_FragCoord.xy+71.)-.5)/255.; col=vec4(clamp(c,0.,1.),1.); }`;

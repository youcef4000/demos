// Le fond : une matière lisse, au choix, dans les trois couleurs du site (--clair, --fonce, --rare de css/style.css).
// Une section marquée data-fonce="1" passe en foncé, "0" reste claire. L'élément marqué data-lueur porte la lumière : elle se place derrière lui.
// Sans WebGL, ou si l'appareil est trop lent, les dégradés de css/style.css prennent le relais.
const VUE = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;v.y=1.-v.y;gl_Position=vec4(a,0.,1.);}';
const COMMUN = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;uniform vec2 r,p;uniform float T,k;uniform vec3 z[6],o,A,B,C;uniform vec4 l;
vec3 mur(vec2 u,float b){float n=.5+.26*sin(u.x*2.1+T*.11+u.y*1.3)+.2*sin(u.x*1.3-T*.08-u.y*2.2);float q=(u.x*.42+u.y-.78+.10*sin(T*.07))/.34;vec3 j=mix(mix(A,C,.42),mix(A,vec3(1.),.56),clamp(smoothstep(.1,.95,n)*.60+.55*exp(-q*q*1.3),0.,1.)),s=mix(B*.58,B*1.22+.006,smoothstep(.05,.95,n));return mix(j,s,b);}
`;
const FIN = `
void main(){float a=r.x/r.y,b=0.;vec2 u=vec2(v.x*a,v.y),d=u-vec2(o.x*a,o.y);float e=length(d)+.0001,w=sin(e*15.-o.z*7.)*exp(-abs(e-o.z*.85)*4.5)*exp(-o.z*1.35)*step(0.,o.z);u+=d/e*w*.03;
 for(int j=0;j<6;j++)b=max(b,z[j].z*smoothstep(-1.4/r.y,1.4/r.y,min(v.y-z[j].x,z[j].y-v.y)));
 vec3 c=scene(u,vec2(l.x*a,l.y),a,b);gl_FragColor=vec4(c+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.008,1.);}`;
/** Les matières possibles : attribut data-matiere de la page. */
const MATIERES = {
  // Un ruban de métal en fusion, bombé et parfaitement lisse, qui reflète une pièce claire.
  or: `
float axe(float x,float t,float k0){return mix((r.x<r.y*.9?.33:.46)-.92*smoothstep(-.42,1.45,x)+.045*sin(x*3.6+t),(r.x<r.y*.9?-.12:.06)+.85*x+.35*x*x+.02*sin(x*5.+t),k0);}
vec3 goutte(vec2 q,vec2 e,float R){vec2 w=q-e;float x=.98*exp(-dot(w,w)/R);return vec3(-2.*w/R*x,x);}
vec3 champ(vec2 q,float t,float k0){float x=q.x,c=axe(x,t,k0),s=(axe(x+.02,t,k0)-c)/.02,R=mix(.100+.102*smoothstep(-.55,.95,x)+.014*sin(x*3.4-t*.8),.098+.014*sin(x*5.-t),k0),n=1./sqrt(1.+s*s),d=(q.y-c)*n,f=exp(-d*d/(R*R));
 return vec3(-2.*d/(R*R)*f*n*vec2(-s,1.),f)+step(k0,.5)*(goutte(q,vec2(.80+.012*sin(t),.16+.02*cos(t*.8)),.0040)+goutte(q,vec2(.61+.01*cos(t),-.385+.015*sin(t*.9)),.0016));}
vec3 reflet(vec3 n){vec3 q=2.*n.z*n-vec3(0.,0.,1.);float y=q.y*.5+.5,x=q.x*.5+.5;vec3 s=mix(C*C*.92,B,.10),w=mix(A,vec3(1.),.52),h=mix(C,A,.62);
 vec3 c=mix(s,C,smoothstep(.0,.30,y));c=mix(c,h,smoothstep(.26,.56,y));c=mix(c,mix(s,C,.35),.62*exp(-pow((y-.40-.10*(x-.5))/.085,2.)));c=mix(c,w,smoothstep(.58,.80,y));return mix(c,h,smoothstep(.88,1.,y)*.55);}
vec3 scene(vec2 u,vec2 m,float a,float b){vec3 c=mur(u,b);float s=l.z/.5,k0=smoothstep(.85,.45,l.w),t=T*.22;vec2 q=(u-m)/s-(p-.5)*vec2(.05,.03);
 float g=exp(-dot(q,q)*8.);c=mix(c,mix(mix(A,vec3(1.),.70),B*1.55+.015,b),g*.85*l.w);
 vec3 K=champ(q,t,k0);vec2 G=K.xy;float F=K.z,I=.62;
 float D=(I-F)/(length(G)+1e-3);c*=1.-mix(.15,.30,b)*(1.-B*.4)*exp(-max(D,0.)*13.);
 float H=sqrt(max(F-I,1e-4));vec3 n=normalize(vec3(-G.x,G.y,0.)/(2.*H)*.062+vec3(0.,0.,1.));
 n.xy+=.13*vec2(sin(q.x*3.1+q.y*2.+t*1.2),cos(q.y*3.4-q.x*1.6-t));n=normalize(n);
 vec3 M=reflet(n);M=mix(M,M*.90,b);
 return mix(c,M,smoothstep(1.4/r.y/s,-1.4/r.y/s,D)*min(1.,l.w*3.));}`,
  // De grandes billes de verre soufflé : la lumière y entre à l'envers et ressort par le bas.
  verre: `
vec3 fondu(vec2 u,vec2 m,float s,float b){vec2 q=(u-m)/s;float g=exp(-dot(q,q)*5.5);vec3 c=mur(u,b);return mix(c,mix(mix(C,A,.38),mix(B,C,.86),b),g*.85*l.w);}
vec3 scene(vec2 u,vec2 m,float a,float b){float s=l.z/.5;vec3 c=fondu(u,m,s,b);
 for(int i=0;i<5;i++){float f=float(i),t=T*.19+f*2.1;vec2 e=i==0?mix(vec2(.50,-.19),vec2(.16,-.12),smoothstep(.85,.45,l.w)):i==1?vec2(a>1.?-.80:mix(-.47,-.80,smoothstep(.85,.45,l.w)),a>1.?-.20:.16):i==2?vec2(.30,.33):i==3?vec2(-.33,-.33):vec2(.74,.17);float R=(i==0?.205:i==1?(a>1.?.10:.15):i==2?.075:i==3?.06:.10)*s;e=m+e*s+vec2(.018*sin(t),.022*cos(t*.8))-(p-.5)*(.03+.012*f);
  vec2 w=u-e;float L=length(w)/R;c*=1.-.13*exp(-pow(max(0.,length(w-vec2(.02,.05)*s)/R-.92)*3.4,2.))*step(1.,L);if(L<1.03){float n=sqrt(max(0.,1.-L*L)),F=pow(1.-n,3.);vec2 y=e-w*(1.25-.75*n);vec3 x=fondu(y,m,s,b);
   x=mix(x,mix(A,vec3(1.),.8),mix(.30,.10,b));x=mix(x,mix(C,B,.25*b),F*.62);
   x+=mix(A,vec3(1.),.6)*(.85*smoothstep(.30,.0,length((w/R-vec2(-.36,-.50))*vec2(1.,1.7)))*.8+.55*smoothstep(.16,.0,abs(L-.90))*smoothstep(.15,.95,dot(w/R,vec2(.55,.83)))+.28*smoothstep(.10,.0,abs(L-.95))*smoothstep(.2,1.,dot(w/R,vec2(-.6,-.8))));
   c=mix(c,x,smoothstep(1.,1.-3./r.y/R,L));}}
 return c;}`,
  // Un disque de lumière, net d'un côté et fondu de l'autre. Rien d'autre.
  halo: `
vec3 scene(vec2 u,vec2 m,float a,float b){float s=l.z/.5,R=.43*s*(1.+.012*sin(T*.4));vec2 q=u-m+vec2(0.,.02*s)-(p-.5)*vec2(.03,.02);float L=length(q),f=.5+.5*sin(atan(q.y,q.x)+.9+T*.05);
 vec3 c=mur(u,b),x=mix(mix(vec3(1.),A,.35),C,smoothstep(-.55,1.05,q.y/R+.18*sin(T*.13)));x=mix(x,mix(C,vec3(1.),.35),.35*smoothstep(.9,.0,L/R));x=mix(x,mix(B,x,.80),b);
 c=mix(c,mix(C,A,.25),exp(-max(0.,L-R)*mix(7.,5.,b)/s)*mix(.34,.55,b)*l.w);
 float g=mix(.005,.16*s,f*f);return mix(c,x,smoothstep(R+g*.35,R-g,L)*min(1.,l.w*1.15));}`,
};
const racine = document.documentElement, fixe = matchMedia('(prefers-reduced-motion:reduce)').matches, doigt = matchMedia('(pointer:coarse)').matches;
let gl, U, toile, onde = [0, 0, -1], temps = 12, vie = 1, dernier = 0, actif = false, geste = 0, regard = [.5, .5], vers = [.5, .5], lueur = null, teintes = null, buts = null, k = 1;
const valeurs = new WeakMap(); let finesse = 1, palier = 0, moyenne = 16, comptees = 0, tresLent = 0;
const rvb = (nom) => { const c = getComputedStyle(racine).getPropertyValue(nom).trim(); return [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255); };
let programmes = {}, matiere = null;
const lit = () => { buts = ['--clair', '--fonce', '--rare'].flatMap(rvb); if (buts.some(Number.isNaN)) buts = null; teintes ||= buts && [...buts]; };

function monte() {
  try { if (sessionStorage.getItem('devolu.leger') && !window.fondForce) return; } catch { /* mémoire indisponible */ }
  lit(); if (!buts) return; toile = document.createElement('canvas'); toile.className = 'fond'; toile.setAttribute('aria-hidden', 'true');
  gl = toile.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: !window.fondForce });
  if (!gl) return;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  programmes = {}; if (!prend()) { gl = null; return; }
  toile.addEventListener('webglcontextlost', () => { gl = null; toile.remove(); racine.classList.remove('fond-vif'); });
  document.body.prepend(toile); taille(); addEventListener('resize', taille, { passive: true }); addEventListener('scroll', reveille, { passive: true });
  if (!doigt) addEventListener('pointermove', (e) => { vers = [e.clientX / innerWidth, e.clientY / innerHeight]; reveille(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) reveille(); });
  racine.addEventListener('couleurs', () => { prend(); lit(); reveille(); });
  new MutationObserver(reveille).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-fonce'] });
  reveille(); dessine(performance.now()); racine.classList.add('fond-vif');
}
/** Prépare la matière choisie, une seule fois chacune. */
function prend() {
  if (!gl) return false; const nom = MATIERES[racine.dataset.matiere] ? racine.dataset.matiere : 'or'; if (nom === matiere && programmes[nom]) return true;
  if (!programmes[nom]) {
    const fait = (genre, code) => { const x = gl.createShader(genre); gl.shaderSource(x, code); gl.compileShader(x); if (window.fondForce && !gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
    const p = gl.createProgram(); gl.attachShader(p, fait(gl.VERTEX_SHADER, VUE)); gl.attachShader(p, fait(gl.FRAGMENT_SHADER, COMMUN + MATIERES[nom] + FIN)); gl.bindAttribLocation(p, 0, 'a'); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return false;
    programmes[nom] = { p, U: Object.fromEntries(['r', 'p', 'T', 'k', 'z', 'o', 'A', 'B', 'C', 'l'].map((n) => [n, gl.getUniformLocation(p, n)])) };
  }
  matiere = nom; gl.useProgram(programmes[nom].p); U = programmes[nom].U; gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0); return true;
}
function taille() { if (!gl) return; k = Math.min(1.25, devicePixelRatio || 1, 1500 / innerWidth) * finesse; toile.width = Math.round(innerWidth * k); toile.height = Math.round(toile.clientHeight * k) || 1; gl?.viewport(0, 0, toile.width, toile.height); reveille(); }
/** L'appareil peine : on allège d'abord le fond, puis le verre, puis on garde le dégradé fixe. */
function surveille(ms) {
  if (window.fondForce === true) return;
  if (ms > 250) { if (ms < 4000 && ++tresLent > 3) range(); return; } tresLent = 0; moyenne += (ms - moyenne) * .06; if (++comptees < 45 || moyenne < [27, 27, 42][palier]) return;
  comptees = 0; moyenne = 16; palier++; if (palier === 1) { finesse = .6; taille(); } if (palier === 2) racine.classList.add('sobre'); if (palier === 3) range();
}
/** Le fond animé s'en va, le dégradé fixe prend sa place, aussi pour les pages suivantes de la visite. */
function range() { try { if (!window.fondForce) sessionStorage.setItem('devolu.leger', 1); } catch { /* mémoire indisponible */ } gl = null; toile.remove(); racine.classList.remove('fond-vif'); }
function reveille() { geste = performance.now(); if (!actif && gl && !document.hidden) { actif = true; dernier = geste; requestAnimationFrame(dessine); } }

function dessine(t) {
  if (!gl) return; const dt = Math.min(.05, Math.max(0, (t - dernier) / 1000)); if (t > dernier) surveille(t - dernier); dernier = t; if (!gl) return; let bouge = false;
  // Le fond vit tant que la personne est là, puis se repose : aucun calcul quand rien ne bouge.
  const but = !fixe && t - geste < (doigt ? 3500 : 16000) ? 1 : 0; vie += (but - vie) * Math.min(1, dt * 1.4); temps += dt * vie;
  if (onde[2] >= 0) { onde[2] += dt; if (onde[2] > 3) onde[2] = -1; bouge = true; }
  const doux = (a, b, v) => a.map((x, i) => { const e = b[i] - x; if (Math.abs(e) > .002) bouge = true; return fixe || Math.abs(e) < .002 ? b[i] : x + e * Math.min(1, dt * v); });
  regard = doux(regard, vers, 3); teintes = doux(teintes, buts, 5);
  const h = toile.clientHeight, z = new Float32Array(18); let n = 0, jour = 1;
  for (const s of document.querySelectorAll('[data-fonce]')) {
    const c = Number(s.dataset.fonce), a = valeurs.has(s) ? valeurs.get(s) : c, x = fixe || Math.abs(c - a) < .002 ? c : a + (c - a) * Math.min(1, dt * 4); valeurs.set(s, x); if (x !== c) bouge = true;
    const b = s.getBoundingClientRect(); if (n < 6 && b.bottom > -60 && b.top < h + 60 && x > .002) { const plein = s.hasAttribute('data-plein'), y0 = b.top < 90 && plein ? -1 : b.top / h, y1 = b.bottom >= racine.scrollHeight - scrollY - 2 ? 2 : b.bottom / h; if (plein) jour = 0;
      if (n && Math.abs(z[n * 3 - 2] - y0) < .01 && z[n * 3 - 1] === x) z[n * 3 - 2] = y1; else { z.set([y0, y1, x], n * 3); n++; } } // deux sections foncées qui se touchent n'en font qu'une
  }
  // La lumière : derrière l'objet montré s'il est à l'écran, sinon discrète, en haut à droite de la page ; elle part avec le défilement, pour ne jamais passer sous un texte.
  let but2 = [.90, Math.max(-3, .04 - scrollY / h), .62, jour ? .30 : .55]; for (const s of document.querySelectorAll('[data-lueur]')) { const b = s.getBoundingClientRect(); if (b.width && b.bottom > 40 && b.top < h - 40) { but2 = [(b.left + b.width * .5) / innerWidth, (b.top + b.height * .5) / h, Math.max(.34, Math.min(1.1, Number(s.dataset.lueur) || .6)) * Math.min(1, innerWidth / h * .9), 1]; break; } }
  if (lueur) { lueur[1] += but2[1] - (lueur.y ?? but2[1]); const y = but2[1]; lueur = doux(lueur, but2, 5); lueur.y = y; } else { lueur = [...but2]; lueur.y = but2[1]; } // au défilement, elle colle à l'objet
  gl.uniform2f(U.r, toile.width, toile.height); gl.uniform2f(U.p, ...regard); gl.uniform1f(U.T, temps); gl.uniform1f(U.k, k); gl.uniform3fv(U.z, z); gl.uniform3f(U.o, ...onde); gl.uniform3f(U.A, ...teintes.slice(0, 3)); gl.uniform3f(U.B, ...teintes.slice(3, 6)); gl.uniform3f(U.C, ...teintes.slice(6, 9)); gl.uniform4f(U.l, ...lueur); gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (document.hidden || (!bouge && (fixe ? t - geste > 300 : vie < .01))) { actif = false; return; }
  requestAnimationFrame(dessine);
}
/** Une onde part de ce point de l'écran et traverse le verre. */
export function ondule(x = innerWidth / 2, y = innerHeight / 2) { if (!gl || fixe) return; onde = [x / innerWidth, y / toile.clientHeight, 0]; reveille(); }

setTimeout(monte); // après les scripts de la page, qui disent si elle s'ouvre claire ou foncée

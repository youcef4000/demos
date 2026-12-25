// Le fond : une lumière vue à travers un verre cannelé. Elle prend les couleurs du mariage choisi (variables --clair, --fonce, --rare de css/style.css).
// Une section marquée data-fonce="1" passe en foncé, "0" reste claire. L'élément marqué data-lueur porte la lumière : elle se place derrière lui.
// Sans WebGL, ou si l'appareil est trop lent, les dégradés de css/style.css prennent le relais.
const VUE = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;v.y=1.-v.y;gl_Position=vec4(a,0.,1.);}';
const VERRE = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;uniform vec2 r,p;uniform float T,k;uniform vec3 z[6],o,A,B,C;uniform vec4 l;
float onde(vec2 u){return .5+.26*sin(u.x*2.1+T*.11+u.y*1.3)+.18*sin(u.x*4.3-T*.09-u.y*2.2);}
vec3 clair(vec2 u,float g,float n){vec3 c=mix(A,vec3(1.),.55*smoothstep(.42,.98,n));c=mix(c,mix(A,mix(B,C,.5),.13),smoothstep(.46,.04,n)*.7);float m=.5+.5*sin(u.x*7.+2.2*sin(u.y*2.6+T*.17)+T*.13);vec3 h=mix(mix(C,A,.22),vec3(1.,.93,.89),m*m*.62);return mix(c,h,smoothstep(.02,.72,g)*l.w*.94);}
vec3 fonce(vec2 u,float g,float n){vec3 c=mix(B*.78,mix(B,A,.10),smoothstep(.2,1.,n));vec3 h=mix(B,C*.94,smoothstep(.12,.84,g));h=mix(h,mix(C,vec3(1.,.92,.84),.30),smoothstep(.84,1.,g)*.5);return mix(c,h,smoothstep(0.,.42,g)*l.w);}
void main(){
 float a=r.x/r.y,x=v.x*r.x/(38.*k),i=floor(x),f=fract(x)-.5;
 vec2 u=vec2((i+.5+f*2.6)*38.*k/r.x*a,v.y+f*f*.07);
 vec2 d=u-vec2(o.x*a,o.y);float e=length(d)+.0001,w=sin(e*15.-o.z*7.)*exp(-abs(e-o.z*.85)*4.5)*exp(-o.z*1.35)*step(0.,o.z);u+=d/e*w*.05;
 vec2 q=u-vec2(l.x*a,l.y)-(p-.5)*vec2(.05,.04);q.y*=.86+.10*sin(T*.21);q.x+=.05*sin(q.y*4.+T*.33);
 float g=exp(-dot(q,q)/(l.z*l.z)*2.3)*(1.+.05*sin(T*.4)),n=clamp(onde(u),0.,1.),b=0.;
 for(int j=0;j<6;j++)b=max(b,z[j].z*smoothstep(-1.4/r.y,1.4/r.y,min(v.y-z[j].x,z[j].y-v.y)));
 vec3 c=mix(clair(u,g,n),fonce(u,g,n),b);
 float s=f+.5,j=(.075*pow(1.-s,3.)-.10*pow(s,7.));c+=j*mix(.22+.5*g*l.w,.30+1.15*g*l.w,b);
 gl_FragColor=vec4(c+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.008,1.);
}`;
const racine = document.documentElement, fixe = matchMedia('(prefers-reduced-motion:reduce)').matches, doigt = matchMedia('(pointer:coarse)').matches;
let gl, U, toile, onde = [0, 0, -1], temps = 12, vie = 1, dernier = 0, actif = false, geste = 0, regard = [.5, .5], vers = [.5, .5], lueur = null, teintes = null, buts = null, k = 1;
const valeurs = new WeakMap(); let finesse = 1, palier = 0, moyenne = 16, comptees = 0;
const rvb = (nom) => { const c = getComputedStyle(racine).getPropertyValue(nom).trim(); return [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255); };
const lit = () => { buts = ['--clair', '--fonce', '--rare'].flatMap(rvb); if (buts.some(Number.isNaN)) buts = null; teintes ||= buts && [...buts]; };

function monte() {
  lit(); if (!buts) return; toile = document.createElement('canvas'); toile.className = 'fond'; toile.setAttribute('aria-hidden', 'true');
  gl = toile.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: !window.fondForce });
  if (!gl) return;
  const fait = (genre, code) => { const x = gl.createShader(genre); gl.shaderSource(x, code); gl.compileShader(x); return x; };
  const p = gl.createProgram(); gl.attachShader(p, fait(gl.VERTEX_SHADER, VUE)); gl.attachShader(p, fait(gl.FRAGMENT_SHADER, VERRE)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { gl = null; return; }
  gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
  U = Object.fromEntries(['r', 'p', 'T', 'k', 'z', 'o', 'A', 'B', 'C', 'l'].map((n) => [n, gl.getUniformLocation(p, n)]));
  toile.addEventListener('webglcontextlost', () => { gl = null; toile.remove(); racine.classList.remove('fond-vif'); });
  document.body.prepend(toile); taille(); addEventListener('resize', taille, { passive: true }); addEventListener('scroll', reveille, { passive: true });
  if (!doigt) addEventListener('pointermove', (e) => { vers = [e.clientX / innerWidth, e.clientY / innerHeight]; reveille(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) reveille(); });
  racine.addEventListener('mariage', () => { lit(); reveille(); });
  new MutationObserver(reveille).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-fonce'] });
  reveille(); dessine(performance.now()); racine.classList.add('fond-vif');
}
function taille() { if (!gl) return; k = Math.min(1.25, devicePixelRatio || 1, 1500 / innerWidth) * finesse; toile.width = Math.round(innerWidth * k); toile.height = Math.round(toile.clientHeight * k) || 1; gl?.viewport(0, 0, toile.width, toile.height); reveille(); }
/** L'appareil peine : on allège d'abord le fond, puis le verre, puis on garde le dégradé fixe. */
function surveille(ms) {
  if (window.fondForce === true || ms > 250) return; moyenne += (ms - moyenne) * .06; if (++comptees < 45 || moyenne < [27, 27, 42][palier]) return;
  comptees = 0; moyenne = 16; palier++; if (palier === 1) { finesse = .6; taille(); } if (palier === 2) racine.classList.add('sobre'); if (palier === 3) { gl = null; toile.remove(); racine.classList.remove('fond-vif'); }
}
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
  // La lumière : derrière l'objet montré s'il est à l'écran, sinon discrète, en haut à droite.
  let but2 = [.90, .04, .62, jour ? .30 : .55]; for (const s of document.querySelectorAll('[data-lueur]')) { const b = s.getBoundingClientRect(); if (b.width && b.bottom > 40 && b.top < h - 40) { but2 = [(b.left + b.width * .5) / innerWidth, (b.top + b.height * .5) / h, Math.max(.34, Math.min(1.1, Number(s.dataset.lueur) || .6)) * Math.min(1, innerWidth / h * .9), 1]; break; } }
  if (lueur) { lueur[1] += but2[1] - (lueur.y ?? but2[1]); const y = but2[1]; lueur = doux(lueur, but2, 5); lueur.y = y; } else { lueur = [...but2]; lueur.y = but2[1]; } // au défilement, elle colle à l'objet
  gl.uniform2f(U.r, toile.width, toile.height); gl.uniform2f(U.p, ...regard); gl.uniform1f(U.T, temps); gl.uniform1f(U.k, k); gl.uniform3fv(U.z, z); gl.uniform3f(U.o, ...onde); gl.uniform3f(U.A, ...teintes.slice(0, 3)); gl.uniform3f(U.B, ...teintes.slice(3, 6)); gl.uniform3f(U.C, ...teintes.slice(6, 9)); gl.uniform4f(U.l, ...lueur); gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (document.hidden || (!bouge && (fixe ? t - geste > 300 : vie < .01))) { actif = false; return; }
  requestAnimationFrame(dessine);
}
/** Une onde part de ce point de l'écran et traverse le verre. */
export function ondule(x = innerWidth / 2, y = innerHeight / 2) { if (!gl || fixe) return; onde = [x / innerWidth, y / toile.clientHeight, 0]; reveille(); }

setTimeout(monte); // après les scripts de la page, qui disent si elle s'ouvre claire ou foncée

// Le satin : une vraie photo de tissu en gris (img/satin.webp), teintée en champagne ou en bordeaux et doucement mise en mouvement.
// Une section marquée data-satin="1" passe en bordeaux, "0" reste champagne : la couleur coule d'une section à l'autre le long des plis.
// Sans WebGL, ou si l'appareil est trop lent, les images satin-champagne et satin-bordeaux prennent le relais (css/style.css).
const VUE = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;v.y=1.-v.y;gl_Position=vec4(a,0.,1.);}';
const TISSU = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;uniform sampler2D t;uniform vec2 r,p;uniform float T,s;uniform vec3 z[6],o;
vec2 m(vec2 u){return 1.-abs(1.-mod(u,2.));}
float L(vec2 u){return texture2D(t,m(u)).r;}
vec3 champagne(float l){vec3 c=mix(vec3(.765,.655,.561),vec3(.863,.780,.702),smoothstep(0.,.35,l));c=mix(c,vec3(.922,.863,.800),smoothstep(.35,.65,l));c=mix(c,vec3(.965,.925,.875),smoothstep(.65,.88,l));return mix(c,vec3(1.,.980,.945),smoothstep(.88,1.05,l));}
vec3 bordeaux(float l){vec3 c=mix(vec3(.102,.016,.039),vec3(.220,.035,.102),smoothstep(0.,.35,l));c=mix(c,vec3(.337,.059,.141),smoothstep(.35,.65,l));c=mix(c,vec3(.490,.141,.224),smoothstep(.65,.88,l));return mix(c,vec3(.580,.251,.314),smoothstep(.88,1.05,l));}
void main(){
 float a=r.x/r.y;vec2 q=vec2(v.x*a,v.y);
 vec2 u=a>1.5?vec2(v.x,(v.y-.5)*1.5/a+.5):vec2((v.x-.5)*a/1.5+.5,v.y);
 u=(u-.5)*.86+.5;u.y+=s*.045;
 u+=vec2(sin(u.y*5.+T*.34)+.5*sin(u.y*9.-T*.26+u.x*4.),cos(u.x*4.2+T*.3)+.5*sin(u.x*7.5+T*.21))*.0125;
 vec2 d=q-vec2(o.x*a,o.y);float e=length(d)+.0001,w=sin(e*17.-o.z*7.5)*exp(-abs(e-o.z*.85)*4.5)*exp(-o.z*1.35)*step(0.,o.z);
 u+=d/e*w*.028;
 float l=L(u);vec2 g=vec2(L(u+vec2(.007,0.))-l,L(u+vec2(0.,.007))-l);
 vec2 k=vec2(p.x*a,p.y)-q;l+=clamp(dot(g,k/(length(k)+.35))*1.5,-.16,.16)+w*.1;
 // Le satin bordeaux est posé sur le champagne : un bord net et souple, un passepoil doré, une ombre dessous.
 float b=0.,f=0.,m=0.,x=1.4/r.y,y=v.y+(sin(v.x*3.4+.7+T*.12)*.55+sin(v.x*7.3+2.+T*.17)*.2)*.016;
 for(int i=0;i<6;i++){float c=clamp(z[i].z*1.6-l*.6,0.,1.),h=min(y-z[i].x,z[i].y-y);b=max(b,c*smoothstep(-x,x,h));f=max(f,c*(1.-smoothstep(x*1.1,x*2.6,abs(h))));m=max(m,c*step(h,0.)*exp(h*26.));}
 l-=m*.42*(1.-b);
 vec3 n=mix(champagne(l),bordeaux(l),b);n=mix(n,mix(vec3(.58,.42,.2),vec3(.98,.88,.66),smoothstep(.2,.9,l+.25*sin(v.x*9.+T*.3))),f*.95);
 gl_FragColor=vec4(n+(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.006,1.);
}`;
const fixe = matchMedia('(prefers-reduced-motion:reduce)').matches, doigt = matchMedia('(pointer:coarse)').matches;
let gl, U, toile, onde = [0, 0, -1], temps = 12, vie = 1, dernier = 0, actif = false, geste = 0, lumiere = [.62, .1], vers = [.62, .1], glisse = 0;
const valeurs = new WeakMap(); let finesse = 1, palier = 0, moyenne = 16, comptees = 0;

function monte(img) {
  toile = document.createElement('canvas'); toile.className = 'satin'; toile.setAttribute('aria-hidden', 'true');
  gl = toile.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: !window.satinForce });
  if (!gl) return;
  const fait = (genre, code) => { const x = gl.createShader(genre); gl.shaderSource(x, code); gl.compileShader(x); return x; };
  const p = gl.createProgram(); gl.attachShader(p, fait(gl.VERTEX_SHADER, VUE)); gl.attachShader(p, fait(gl.FRAGMENT_SHADER, TISSU)); gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { gl = null; return; }
  gl.useProgram(p); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, img);
  for (const [k, x] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, x);
  U = Object.fromEntries(['r', 'p', 'T', 's', 'z', 'o'].map((n) => [n, gl.getUniformLocation(p, n)]));
  toile.addEventListener('webglcontextlost', () => { gl = null; toile.remove(); document.documentElement.classList.remove('satin-vif'); });
  document.body.prepend(toile); taille(); addEventListener('resize', taille, { passive: true }); addEventListener('scroll', reveille, { passive: true });
  if (!doigt) addEventListener('pointermove', (e) => { vers = [e.clientX / innerWidth, e.clientY / innerHeight]; reveille(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) reveille(); });
  new MutationObserver(reveille).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-satin'] });
  reveille(); dessine(performance.now()); document.documentElement.classList.add('satin-vif');
}
function taille() { if (!gl) return; const k = Math.min(1, 1100 / innerWidth) * finesse; toile.width = Math.round(innerWidth * k); toile.height = Math.round(toile.clientHeight * k) || 1; gl?.viewport(0, 0, toile.width, toile.height); reveille(); }
/** L'appareil peine : on allège d'abord le tissu, puis le verre, puis on garde l'image fixe. */
function surveille(ms) {
  if (window.satinForce === true || ms > 250) return; moyenne += (ms - moyenne) * .06; if (++comptees < 45 || moyenne < [27, 27, 42][palier]) return;
  comptees = 0; moyenne = 16; palier++; if (palier === 1) { finesse = .6; taille(); } if (palier === 2) document.documentElement.classList.add('sobre'); if (palier === 3) { gl = null; toile.remove(); document.documentElement.classList.remove('satin-vif'); }
}
function reveille() { geste = performance.now(); if (!actif && gl && !document.hidden) { actif = true; dernier = geste; requestAnimationFrame(dessine); } }

function dessine(t) {
  if (!gl) return; const dt = Math.min(.05, Math.max(0, (t - dernier) / 1000)); if (t > dernier) surveille(t - dernier); dernier = t; if (!gl) return; let bouge = false;
  // Le tissu vit tant que la personne est là, puis se repose : aucun calcul quand rien ne bouge.
  const but = !fixe && t - geste < (doigt ? 3500 : 16000) ? 1 : 0; vie += (but - vie) * Math.min(1, dt * 1.4); temps += dt * vie;
  if (onde[2] >= 0) { onde[2] += dt; if (onde[2] > 3) onde[2] = -1; bouge = true; }
  lumiere = lumiere.map((x, i) => x + (vers[i] - x) * Math.min(1, dt * 3));
  const h = toile.clientHeight, dy = scrollY / h - glisse; glisse += fixe ? dy : dy * Math.min(1, dt * 9); if (Math.abs(dy) > .0005) bouge = true;
  const z = new Float32Array(18); let n = 0;
  for (const s of document.querySelectorAll('[data-satin]')) {
    const c = Number(s.dataset.satin), a = valeurs.has(s) ? valeurs.get(s) : c, x = fixe ? c : a + (c - a) * Math.min(1, dt * 3.2); valeurs.set(s, Math.abs(c - x) < .002 ? c : x); if (x !== c && Math.abs(c - x) >= .002) bouge = true;
    const b = s.getBoundingClientRect(); if (n < 6 && b.bottom > -60 && b.top < h + 60 && x > .002) { const y0 = b.top < 70 && s.hasAttribute('data-plein') ? -1 : b.top / h, y1 = b.bottom >= document.documentElement.scrollHeight - scrollY - 2 ? 2 : b.bottom / h;
      if (n && Math.abs(z[n * 3 - 2] - y0) < .01 && z[n * 3 - 1] === x) z[n * 3 - 2] = y1; else { z.set([y0, y1, x], n * 3); n++; } } // deux sections bordeaux qui se touchent n'en font qu'une
  }
  gl.uniform2f(U.r, toile.width, toile.height); gl.uniform2f(U.p, ...lumiere); gl.uniform1f(U.T, temps); gl.uniform1f(U.s, glisse); gl.uniform3fv(U.z, z); gl.uniform3f(U.o, ...onde); gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (document.hidden || (!bouge && (fixe ? t - geste > 300 : vie < .01))) { actif = false; return; }
  requestAnimationFrame(dessine);
}
/** Une onde part de ce point de l'écran et traverse le tissu. */
export function ondule(x = innerWidth / 2, y = innerHeight / 2) { if (!gl || fixe) return; onde = [x / innerWidth, y / toile.clientHeight, 0]; reveille(); }

const img = new Image(); img.src = new URL('../img/satin.webp', import.meta.url).href;
img.decode().then(() => monte(img)).catch(() => { /* les images fixes restent en place */ });

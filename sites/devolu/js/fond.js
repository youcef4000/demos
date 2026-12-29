// Le fond des pages publiques : un noir profond, deux nappes de lumière dorée, et une poussière d'or qui monte et s'allume autour de la pièce montrée.
// L'élément marqué data-lueur porte la lumière : elle se place derrière lui. L'espace membre et le bureau (classe « membre ») gardent un fond fixe.
// Sans WebGL, ou si l'appareil est trop lent, les dégradés de css/style.css prennent le relais.
const VUE = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;v.y=1.-v.y;gl_Position=vec4(a,0.,1.);}';
const NUIT = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;uniform vec2 r,p;uniform float T,k,S;uniform vec3 o,A,B,C,E;uniform vec4 l;
float hs(vec2 q){vec3 a=fract(vec3(q.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
// Des paillettes : une par case, posée au hasard, qui ne s'allume que lorsque la lumière tombe juste sur elle.
float paillettes(vec2 g,float t,float n,float dur){vec2 i=floor(g)+n*17.,f=fract(g)-.5;float a=hs(i),b=hs(i+41.3),c=hs(i+87.1);vec2 d=f-(vec2(a,b)-.5)*.56;float e=pow(.5+.5*cos(c*6.283+t*(.7+a*1.5)),dur),s=.13+.20*b*b;return e*smoothstep(s,s*.25,length(d))*(.35+.65*c);}
// Quelques grains plus gros, ronds, avec un léger halo.
float grain(vec2 g,float t,float n){vec2 i=floor(g)+n*31.,f=fract(g)-.5;float a=hs(i),b=hs(i+13.7),c=hs(i+57.9);if(c>.5)return 0.;vec2 d=f-(vec2(a,b)-.5)*.62;float e=pow(.5+.5*cos(b*6.283+t*(.45+a*.5)),14.),q=dot(d,d);return e*(exp(-q*(2600.+3000.*a))+.16*exp(-q*170.));}
void main(){float a=r.x/r.y;vec2 u=vec2(v.x*a,v.y),d=u-vec2(o.x*a,o.y);float e=length(d)+.0001,w=exp(-abs(e-o.z*.95)*5.)*exp(-o.z*1.1)*step(0.,o.z);
 vec2 x=gl_FragCoord.xy/k;x.y=r.y/k-x.y;x+=vec2(sin(T*.13)*6.,T*7.+S*r.y/k*.35);
 float t=T*.9+S*2.+(p.x-p.y)*1.8;
 vec2 q=u-vec2(l.x*a,l.y);float s=max(l.z,.05),z=dot(q,q)/(s*s),coeur=exp(-z*3.4)*l.w,large=exp(-z*.85)*l.w;
 vec2 g=u-vec2(.02*a+.08*sin(T*.11),-.16+.05*cos(T*.09)),h=u-vec2(a*.98+.07*cos(T*.08),1.08+.05*sin(T*.1));
 // Le noir, les deux nappes, puis la lumière derrière la pièce
 vec3 L=mix(A,vec3(.86,.56,.20),.62),c=B+L*exp(-dot(g,g)*3.4)*.062+E*exp(-dot(h,h)*2.8)*.075;
 c+=mix(E,L,.62)*exp(-z*1.25)*l.w*.15+L*coeur*.31+C*exp(-z*11.)*l.w*.09;
 // Une traînée de poussière qui traverse la page en biais
 float y=v.y-.54+.40*(v.x-.5)+.11*sin(u.x*2.2+T*.10),K=exp(-y*y*15.)*max(.34,1.-S*.8);
 float f=.035+.34*K+.62*large+.62*coeur+1.5*w,P=paillettes(x/5.5,t,1.,18.),F=paillettes(x/11.,t*.8,2.,22.),G=grain(x/96.,t*.9,3.);
 c+=L*K*.012+mix(A,C,.55)*clamp(P*f*.80+F*f*1.05+G*min(1.,.16+1.5*f),0.,1.);
 gl_FragColor=vec4(c+(hs(gl_FragCoord.xy+fract(T))-.5)*.013,1.);}`;
const racine = document.documentElement, fixe = matchMedia('(prefers-reduced-motion:reduce)').matches, doigt = matchMedia('(pointer:coarse)').matches;
let gl, U, toile, onde = [0, 0, -1], temps = 12, vie = 1, dernier = 0, actif = false, geste = 0, regard = [.5, .5], vers = [.5, .5], lueur = null, teintes = null, buts = null, k = 1;
let finesse = 1, palier = 0, moyenne = 16, comptees = 0, tresLent = 0;
const rvb = (nom) => { const c = getComputedStyle(racine).getPropertyValue(nom).trim(); return [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255); };
const lit = () => { buts = ['--or-clair', '--onyx', '--champagne', '--cuivre'].flatMap(rvb); if (buts.some(Number.isNaN)) buts = null; teintes ||= buts && [...buts]; };

function monte() {
  if (racine.classList.contains('membre')) return;
  try { if (sessionStorage.getItem('devolu.leger') && !window.fondForce) return; } catch { /* mémoire indisponible */ }
  lit(); if (!buts) return; toile = document.createElement('canvas'); toile.className = 'fond'; toile.setAttribute('aria-hidden', 'true');
  gl = toile.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: !window.fondForce });
  if (!gl) return;
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  if (!prepare()) { gl = null; return; }
  toile.addEventListener('webglcontextlost', () => { gl = null; toile.remove(); racine.classList.remove('fond-vif'); });
  document.body.prepend(toile); taille(); addEventListener('resize', taille, { passive: true }); addEventListener('scroll', reveille, { passive: true });
  if (!doigt) addEventListener('pointermove', (e) => { vers = [e.clientX / innerWidth, e.clientY / innerHeight]; reveille(); }, { passive: true });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) reveille(); });
  new MutationObserver(reveille).observe(document.body, { childList: true, subtree: true });
  reveille(); dessine(performance.now()); racine.classList.add('fond-vif');
}
/** Compile le dessin. */
function prepare() {
  const fait = (genre, code) => { const x = gl.createShader(genre); gl.shaderSource(x, code); gl.compileShader(x); if (window.fondForce && !gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
  const p = gl.createProgram(); gl.attachShader(p, fait(gl.VERTEX_SHADER, VUE)); gl.attachShader(p, fait(gl.FRAGMENT_SHADER, NUIT)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return false;
  gl.useProgram(p); U = Object.fromEntries(['r', 'p', 'T', 'k', 'S', 'o', 'A', 'B', 'C', 'E', 'l'].map((n) => [n, gl.getUniformLocation(p, n)])); const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); return true;
}
function taille() { if (!gl) return; k = Math.min(1.6, devicePixelRatio || 1, 2100 / innerWidth) * finesse; toile.width = Math.round(innerWidth * k); toile.height = Math.round(toile.clientHeight * k) || 1; gl?.viewport(0, 0, toile.width, toile.height); reveille(); }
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
  const but = !fixe && t - geste < (doigt ? 12000 : 45000) ? 1 : 0; vie += (but - vie) * Math.min(1, dt * 1.4); temps += dt * vie;
  if (onde[2] >= 0) { onde[2] += dt; if (onde[2] > 3) onde[2] = -1; bouge = true; }
  const doux = (a, b, v) => a.map((x, i) => { const e = b[i] - x; if (Math.abs(e) > .002) bouge = true; return fixe || Math.abs(e) < .002 ? b[i] : x + e * Math.min(1, dt * v); });
  regard = doux(regard, vers, 3); teintes = doux(teintes, buts, 5);
  const h = toile.clientHeight;
  // La lumière : derrière l'objet montré s'il est à l'écran, sinon discrète, en haut à droite de la page ; elle part avec le défilement, pour ne jamais passer sous un texte.
  let but2 = [.90, Math.max(-3, .04 - scrollY / h), .62, .5]; for (const s of document.querySelectorAll('[data-lueur]')) { const b = s.getBoundingClientRect(); if (b.width && b.bottom > 40 && b.top < h - 40) { but2 = [(b.left + b.width * .5) / innerWidth, (b.top + b.height * .5) / h, Math.max(.34, Math.min(1.1, Number(s.dataset.lueur) || .6)) * Math.min(1, innerWidth / h * .9), 1]; break; } }
  if (lueur) { lueur[1] += but2[1] - (lueur.y ?? but2[1]); const y = but2[1]; lueur = doux(lueur, but2, 5); lueur.y = y; } else { lueur = [...but2]; lueur.y = but2[1]; } // au défilement, elle colle à l'objet
  gl.uniform2f(U.r, toile.width, toile.height); gl.uniform2f(U.p, ...regard); gl.uniform1f(U.T, temps); gl.uniform1f(U.k, k); gl.uniform1f(U.S, scrollY / h); gl.uniform3f(U.o, ...onde); gl.uniform3f(U.A, ...teintes.slice(0, 3)); gl.uniform3f(U.B, ...teintes.slice(3, 6)); gl.uniform3f(U.C, ...teintes.slice(6, 9)); gl.uniform3f(U.E, ...teintes.slice(9, 12)); gl.uniform4f(U.l, ...lueur); gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (document.hidden || (!bouge && (fixe ? t - geste > 300 : vie < .01))) { actif = false; return; }
  requestAnimationFrame(dessine);
}
/** Une onde de lumière part de ce point de l'écran et allume les paillettes. */
export function ondule(x = innerWidth / 2, y = innerHeight / 2) { if (!gl || fixe) return; onde = [x / innerWidth, y / toile.clientHeight, 0]; reveille(); }

setTimeout(monte);

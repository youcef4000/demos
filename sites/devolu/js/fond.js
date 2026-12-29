// Le fond : un mur d'or qui scintille, dans le dégradé du site (--bronze en haut, --laiton au milieu, --metal en bas), et le bleu roi (--fonce) poudré d'or dans les sections foncées.
// Une section marquée data-fonce="1" passe en foncé, "0" reste en or. L'élément marqué data-lueur porte la lumière : elle se place derrière lui.
// Sans WebGL, ou si l'appareil est trop lent, les dégradés de css/style.css prennent le relais.
const VUE = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;v.y=1.-v.y;gl_Position=vec4(a,0.,1.);}';
const MUR = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
varying vec2 v;uniform vec2 r,p;uniform float T,k,S;uniform vec3 z[6],o,A,B,C,E,M;uniform vec4 l;
float hs(vec2 q){vec3 a=fract(vec3(q.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
// Des paillettes : une par case, posée au hasard, qui ne s'allume que lorsque la lumière tombe juste sur elle.
float paillettes(vec2 g,float t,float n,float dur){vec2 i=floor(g)+n*17.,f=fract(g)-.5;float a=hs(i),b=hs(i+41.3),c=hs(i+87.1);vec2 d=f-(vec2(a,b)-.5)*.56;float e=pow(.5+.5*cos(c*6.283+t*(.7+a*1.5)),dur),s=.13+.20*b*b;return e*smoothstep(s,s*.25,length(d))*(.35+.65*c);}
// Quelques éclats plus forts, avec quatre branches très fines.
float eclat(vec2 g,float t,float n){vec2 i=floor(g)+n*31.,f=fract(g)-.5;float a=hs(i),b=hs(i+13.7),c=hs(i+57.9);if(c>.42)return 0.;vec2 d=f-(vec2(a,b)-.5)*.62;float e=pow(.5+.5*cos(b*6.283+t*(.45+a*.5)),46.),q=length(d);return e*(exp(-q*q*2600.)+.55*exp(-abs(d.x)*190.)*exp(-abs(d.y)*24.)+.55*exp(-abs(d.y)*190.)*exp(-abs(d.x)*24.)+.10*exp(-q*q*120.));}
void main(){float a=r.x/r.y,b=0.;vec2 u=vec2(v.x*a,v.y),d=u-vec2(o.x*a,o.y);float e=length(d)+.0001,w=exp(-abs(e-o.z*.95)*5.)*exp(-o.z*1.1)*step(0.,o.z);
 for(int j=0;j<6;j++)b=max(b,z[j].z*smoothstep(-1.4/r.y,1.4/r.y,min(v.y-z[j].x,z[j].y-v.y)));
 vec2 x=gl_FragCoord.xy/k;x.y=r.y/k-x.y;
 float t=T*.9+S*2.6+(p.x-p.y)*2.2,g=u.x*.80-u.y*.60;
 // La lumière entre en biais, par bandes douces, comme à travers une fenêtre
 float R=.5+.5*sin(g*3.3+.9+T*.05),Q=.5+.5*sin(g*7.9-1.6-T*.035),jour=smoothstep(.28,1.,R*.72+Q*.38),m=mod(T*.16,3.4)-.9,pas=exp(-pow((g-m)*3.4,2.));
 vec2 q=u-vec2(l.x*a,l.y);float s=max(l.z,.05),halo=exp(-dot(q,q)/(s*s)*2.4)*l.w;
 vec3 c=vec3(0.);float P=paillettes(x/5.5,t,1.,20.),F=paillettes(x/11.,t*.8,2.,26.),G=eclat(x/128.,t*.8,3.),grain=hs(floor(x/1.6))-.5;
 if(b<.999){ // le mur d'or
  float y=clamp(v.y*1.02-.01+(v.x-.5)*.05,0.,1.);vec3 n=y<.46?mix(E,M,y/.46):mix(M,A,(y-.46)/.54);
  n=mix(n,mix(A,C,.08),clamp(jour*.44*(1.-y*.35)+halo*.62+pas*.20,0.,.92)*smoothstep(.01,.14,v.y));n*=1.-.13*(1.-smoothstep(.02,.075,v.y));
  n*=1.+grain*.058+(hs(floor(x/3.2)+floor(t*.7))-.5)*.04;
  float f=.34+.9*jour+.9*pas+.7*halo+1.6*w;c=n+(C-n*.55)*clamp(P*f*.62+F*f*.9+G*(.75+w),0.,1.);
 }
 if(b>.001){ // le bleu roi, traversé par une traînée de poussière d'or
  float y=.5+.26*sin(u.x*2.1+T*.10+u.y*1.3)+.2*sin(u.x*1.3-T*.07-u.y*2.2);vec3 n=mix(B*.52,B*1.30+.008,smoothstep(.05,.95,y));n=mix(n,M*vec3(.92,.90,.86),clamp(halo*.66,0.,.7));
  float h=(v.y-.52+.44*(v.x-.5)+.10*sin(u.x*2.4+T*.12)),K=exp(-h*h*14.),f=.03+.50*K+.3*pas+1.4*w+.35*halo;
  n+=A*K*.045;n+=mix(A,C,.4)*clamp(P*f*.85+F*f*1.05+G*(.34+.4*K),0.,1.);c=mix(c,n,b);
 }
 gl_FragColor=vec4(c+(hs(gl_FragCoord.xy)-.5)*.008,1.);}`;
const racine = document.documentElement, fixe = matchMedia('(prefers-reduced-motion:reduce)').matches, doigt = matchMedia('(pointer:coarse)').matches;
let gl, U, toile, onde = [0, 0, -1], temps = 12, vie = 1, dernier = 0, actif = false, geste = 0, regard = [.5, .5], vers = [.5, .5], lueur = null, teintes = null, buts = null, k = 1;
const valeurs = new WeakMap(); let finesse = 1, palier = 0, moyenne = 16, comptees = 0, tresLent = 0;
const rvb = (nom) => { const c = getComputedStyle(racine).getPropertyValue(nom).trim(); return [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255); };
const lit = () => { buts = ['--metal', '--fonce', '--eclat', '--bronze', '--laiton'].flatMap(rvb); if (buts.some(Number.isNaN)) buts = null; teintes ||= buts && [...buts]; };

function monte() {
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
  new MutationObserver(reveille).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-fonce'] });
  reveille(); dessine(performance.now()); racine.classList.add('fond-vif');
}
/** Compile le dessin du mur. */
function prepare() {
  const fait = (genre, code) => { const x = gl.createShader(genre); gl.shaderSource(x, code); gl.compileShader(x); if (window.fondForce && !gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
  const p = gl.createProgram(); gl.attachShader(p, fait(gl.VERTEX_SHADER, VUE)); gl.attachShader(p, fait(gl.FRAGMENT_SHADER, MUR)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return false;
  gl.useProgram(p); U = Object.fromEntries(['r', 'p', 'T', 'k', 'S', 'z', 'o', 'A', 'B', 'C', 'E', 'M', 'l'].map((n) => [n, gl.getUniformLocation(p, n)])); const a = gl.getAttribLocation(p, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0); return true;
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
  const h = toile.clientHeight, z = new Float32Array(18); let n = 0, jour = 1;
  for (const s of document.querySelectorAll('[data-fonce]')) {
    const c = Number(s.dataset.fonce), a = valeurs.has(s) ? valeurs.get(s) : c, x = fixe || Math.abs(c - a) < .002 ? c : a + (c - a) * Math.min(1, dt * 4); valeurs.set(s, x); if (x !== c) bouge = true;
    const b = s.getBoundingClientRect(); if (n < 6 && b.bottom > -60 && b.top < h + 60 && x > .002) { const plein = s.hasAttribute('data-plein'), y0 = b.top < 90 && plein ? -1 : b.top / h, y1 = b.bottom >= racine.scrollHeight - scrollY - 2 ? 2 : b.bottom / h; if (plein) jour = 0;
      if (n && Math.abs(z[n * 3 - 2] - y0) < .01 && z[n * 3 - 1] === x) z[n * 3 - 2] = y1; else { z.set([y0, y1, x], n * 3); n++; } } // deux sections foncées qui se touchent n'en font qu'une
  }
  // La lumière : derrière l'objet montré s'il est à l'écran, sinon discrète, en haut à droite de la page ; elle part avec le défilement, pour ne jamais passer sous un texte.
  let but2 = [.90, Math.max(-3, .04 - scrollY / h), .62, jour ? .30 : .55]; for (const s of document.querySelectorAll('[data-lueur]')) { const b = s.getBoundingClientRect(); if (b.width && b.bottom > 40 && b.top < h - 40) { but2 = [(b.left + b.width * .5) / innerWidth, (b.top + b.height * .5) / h, Math.max(.34, Math.min(1.1, Number(s.dataset.lueur) || .6)) * Math.min(1, innerWidth / h * .9), 1]; break; } }
  if (lueur) { lueur[1] += but2[1] - (lueur.y ?? but2[1]); const y = but2[1]; lueur = doux(lueur, but2, 5); lueur.y = y; } else { lueur = [...but2]; lueur.y = but2[1]; } // au défilement, elle colle à l'objet
  gl.uniform2f(U.r, toile.width, toile.height); gl.uniform2f(U.p, ...regard); gl.uniform1f(U.T, temps); gl.uniform1f(U.k, k); gl.uniform1f(U.S, scrollY / h); gl.uniform3fv(U.z, z); gl.uniform3f(U.o, ...onde); gl.uniform3f(U.A, ...teintes.slice(0, 3)); gl.uniform3f(U.B, ...teintes.slice(3, 6)); gl.uniform3f(U.C, ...teintes.slice(6, 9)); gl.uniform3f(U.E, ...teintes.slice(9, 12)); gl.uniform3f(U.M, ...teintes.slice(12, 15)); gl.uniform4f(U.l, ...lueur); gl.drawArrays(gl.TRIANGLES, 0, 3);
  if (document.hidden || (!bouge && (fixe ? t - geste > 300 : vie < .01))) { actif = false; return; }
  requestAnimationFrame(dessine);
}
/** Une onde de lumière part de ce point de l'écran et allume les paillettes. */
export function ondule(x = innerWidth / 2, y = innerHeight / 2) { if (!gl || fixe) return; onde = [x / innerWidth, y / toile.clientHeight, 0]; reveille(); }

setTimeout(monte); // après les scripts de la page, qui disent si elle s'ouvre claire ou foncée

// La lumière de Dawi, calculée en direct par la carte graphique (WebGL). Deux dessins :
//  - balayer() : une image devient des lignes de lumière, dont le relief suit les valeurs ;
//  - Rayon     : l'ouverture. Un rayon blanc traverse le produit et ressort en spectre, découpé en images.
const SOMMET = 'attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}';
const COMMUN = `precision highp float;
uniform sampler2D tex;uniform vec2 res;uniform float t,dpr;
vec3 spectre(float x){x=clamp(x,0.,1.)*5.;vec3 c=mix(vec3(1.,.13,.1),vec3(1.,.46,.04),clamp(x,0.,1.));c=mix(c,vec3(1.,.87,.16),clamp(x-1.,0.,1.));c=mix(c,vec3(.16,.95,.5),clamp(x-2.,0.,1.));c=mix(c,vec3(.05,.78,1.),clamp(x-3.,0.,1.));return mix(c,vec3(.26,.46,1.),clamp(x-4.,0.,1.));}
float bruit(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
float lum(vec2 u){vec2 b=step(vec2(0.),u)*step(u,vec2(1.));return texture2D(tex,u).g*b.x*b.y;}
float rel(vec2 u){vec2 b=step(vec2(0.),u)*step(u,vec2(1.));return texture2D(tex,u).r*b.x*b.y;}
`;
const CARTE = COMMUN + `uniform float teinte,pas,scan;uniform vec2 cadre;uniform sampler2D avant;
vec2 vh(vec2 u,float x){vec2 b=step(vec2(0.),u)*step(u,vec2(1.));return (x<scan?texture2D(tex,u).rg:texture2D(avant,u).rg)*b.x*b.y;}
vec2 uv(vec2 p){return (p/res-.5)*cadre+.5;}
float lignes(vec2 p,float dec){float s=0.,j=floor(p.y/pas),h=pas*2.1;
 for(int k=0;k<4;k++){float y=(j+float(k)+.5)*pas,X=p.x/res.x;vec2 q=vh(uv(vec2(p.x+dec,y)),X);float L=q.y,D=(vh(uv(vec2(p.x+dec+dpr,y)),X).x-q.x)*h/dpr,d=abs(p.y-(y-q.x*h))/sqrt(1.+D*D),w=dpr*(.34+.62*L);
  s+=(.07+1.05*L)*(smoothstep(w+dpr*.7,w-dpr*.3,d)+.16*exp(-d/(dpr*2.4)));}
 return s;}
void main(){vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);float x=p.x/res.x,front=exp(-pow((x-scan)*9.,2.)),e=dpr*(1.1+7.*front);
 float g=lignes(p,0.);vec3 c=vec3(lignes(p,-e),g,lignes(p,e));
 if(teinte>=0.){vec3 k=spectre(teinte);float m=dot(c,vec3(.33));c=mix(k*m*1.35,vec3(m),smoothstep(.75,1.6,m))+(c-m)*.35;}
 c+=(teinte>=0.?spectre(teinte):vec3(1.))*front*.10*(.4+g);
 gl_FragColor=vec4(c+(bruit(p)-.5)*.02,1.);}`;
const OUVERTURE = COMMUN + `uniform vec2 centre,taille,vise;uniform float pas,entree,ouvre,film,large;
vec2 uvp(vec2 p){return (p-centre)/taille+.5;}
float lignes(vec2 p,float dec){float s=0.,j=floor(p.y/pas),h=pas*2.3;
 for(int k=0;k<4;k++){float y=(j+float(k)+.5)*pas,L=lum(uvp(vec2(p.x+dec,y))),R=rel(uvp(vec2(p.x+dec,y))),D=(rel(uvp(vec2(p.x+dec+dpr,y)))-R)*h/dpr,d=abs(p.y-(y-R*h))/sqrt(1.+D*D),w=dpr*(.4+.7*L);
  s+=smoothstep(.015,.09,max(L,R*.6))*(.2+1.15*L)*(smoothstep(w+dpr*.7,w-dpr*.3,d)+.2*exp(-d/(dpr*3.)));}
 return s;}
void main(){vec2 p=vec2(gl_FragCoord.x,res.y-gl_FragCoord.y);vec3 c=vec3(0.);
 vec2 A=vec2(-10.,vise.x),B=vec2(centre.x-taille.x*.08,vise.y),d=normalize(B-A);
 // le rayon blanc : la photo
 float l=dot(p-A,d),q=abs(dot(p-A,vec2(-d.y,d.x))),fin=length(B-A)*entree,ici=step(l,fin)*smoothstep(0.,res.x*.05,l+res.x*.04);
 c+=vec3(1.)*ici*(smoothstep(dpr*1.7,dpr*.5,q)+.42*exp(-q/(dpr*7.))+.10*exp(-q/(dpr*46.)));
 // le film : le spectre s'ouvre à la sortie du produit
 vec2 O=vec2(centre.x+taille.x*.02,vise.y),v=p-O;float r=length(v),a=atan(v.y,v.x)-(vise.y-vise.x)/res.x*.35,ang=large*ouvre;
 float T=a/(2.*max(ang,.001))+.5,dehors=smoothstep(taille.x*.17,taille.x*.34,v.x);
 if(v.x>0.&&T>-.02&&T<1.02&&ouvre>.01){
  float N=58.,K=2.15,u=log(max(r,1.)/taille.x)*K-t*.11-film,n=floor(u),f=fract(u),zz=.82+.5*bruit(vec2(n,3.)),jr=floor(T*N);
  float joint=smoothstep(0.,.02,f)*smoothstep(1.,.98,f),s=0.;
  for(int k=0;k<3;k++){float tr=(jr+float(k)+.5)/N;vec2 w=vec2((f-.5)*1.12/zz+.5+.12*(bruit(vec2(n,7.))-.5),(tr-.5)/zz+.5);float L=lum(w)*joint,at=tr-rel(w)*joint*1.7/N,e=abs(T-at)*2.*ang*r;
   float g=(.16+1.25*L)*(smoothstep(dpr*(1.15+.7*L),dpr*.25,e)+.20*exp(-e/(dpr*3.2)));s+=g*step(0.,tr)*step(tr,1.);}
  float loin=mix(1.,.62,smoothstep(0.,res.x*.55,r));vec3 k=spectre(T);
  c+=dehors*step(r,res.x*1.4*ouvre)*loin*(mix(k*s*1.18,vec3(s),smoothstep(1.05,2.2,s))+k*.055*joint);
  c+=dehors*k*.55*exp(-(r-taille.x*.2)/(taille.x*.22))*smoothstep(-.02,.06,T)*smoothstep(1.02,.94,T);
 }
 // le produit, relu ligne à ligne ; la lumière y entre par la gauche
 vec2 w=uvp(p);if(w.x>-.1&&w.x<1.1&&w.y>-.1&&w.y<1.1){float fr=exp(-pow((w.x-fract(t*.16)*1.6+.3)*7.,2.)),e=dpr*(1.+6.*fr),g=lignes(p,0.);vec3 m=vec3(lignes(p,-e),g,lignes(p,e));float cache=smoothstep(.03,.16,lum(w));c=c*(1.-cache*.86)+m*(.72+.6*fr);}
 c+=vec3(1.)*.5*exp(-length(p-B)/(dpr*16.))*step(.98,entree);
 gl_FragColor=vec4(c+(bruit(p+t)-.5)*.022,1.);}`;

function atelier(toile, source, noms) {
  const gl = toile.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: false, powerPreference: 'high-performance' }); if (!gl) return null;
  const pr = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, SOMMET], [gl.FRAGMENT_SHADER, source]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) { console.error(gl.getShaderInfoLog(o)); return null; } gl.attachShader(pr, o); }
  gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return null; gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(pr, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(pr, 'a'), 2, gl.FLOAT, false, 0, 0);
  const u = Object.fromEntries(noms.map((n) => [n, gl.getUniformLocation(pr, n)]));
  const texture = (image) => { const x = gl.createTexture(); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, x); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); return x; };
  return { gl, u, texture };
}
const charger = (src) => new Promise((ok, non) => { const i = new Image(); i.onload = () => ok(i); i.onerror = non; i.src = src; });
/** Un dessin ou une photo, ramené à une petite toile de valeurs (un léger flou évite les cassures de lignes). */
export async function valeurs(source, { cote = 640, detache = false } = {}) {
  const i = await charger(source.startsWith('<svg') ? `data:image/svg+xml,${encodeURIComponent(source)}` : source), k = cote / Math.max(i.naturalWidth, i.naturalHeight), c = document.createElement('canvas'); c.width = Math.round(i.naturalWidth * k); c.height = Math.round(i.naturalHeight * k);
  const x = c.getContext('2d', { willReadFrequently: detache }); x.filter = 'blur(.6px)'; x.drawImage(i, 0, 0, c.width, c.height); if (detache) detacher(x, c.width, c.height);
  // rouge : le relief, très doux ; vert : la valeur, nette. Les lettres d'une étiquette restent lisibles.
  const b = document.createElement('canvas'); b.width = c.width; b.height = c.height; const y = b.getContext('2d'); y.filter = `blur(${(cote / 110).toFixed(1)}px)`; y.drawImage(c, 0, 0); const n = x.getImageData(0, 0, c.width, c.height), f = y.getImageData(0, 0, c.width, c.height).data, d = n.data; for (let k = 0; k < d.length; k += 4) { d[k + 1] = 0.3 * d[k] + 0.59 * d[k + 1] + 0.11 * d[k + 2]; d[k] = 0.3 * f[k] + 0.59 * f[k + 1] + 0.11 * f[k + 2]; d[k + 3] = 255; } x.putImageData(n, 0, 0); return c;
}
// Une photo prise sur un fond uni : on éteint ce qui ressemble aux bords, pour que la lumière dessine le produit et pas la table.
function detacher(x, l, h) {
  const im = x.getImageData(0, 0, l, h), d = im.data, b = []; for (let i = 0; i < l; i += 4) for (const y of [2, h - 3]) b.push((y * l + i) * 4); for (let j = 0; j < h; j += 4) for (const c of [2, l - 3]) b.push((j * l + c) * 4);
  const med = [0, 1, 2].map((c) => b.map((k) => d[k + c]).sort((p, q) => p - q)[b.length >> 1]);
  let garde = 0; for (let k = 0; k < d.length; k += 64) garde += Math.hypot(d[k] - med[0], d[k + 1] - med[1], d[k + 2] - med[2]) > 60; const plein = garde / (d.length / 64) < 0.04 || garde / (d.length / 64) > 0.72; // fond trop chargé : on garde la photo entière
  const bord = (k) => { const x = ((k / 4) % l) / l * 2 - 1, y = Math.floor(k / 4 / l) / h * 2 - 1, r = Math.hypot(x, y); return Math.max(0, Math.min(1, (1.02 - r) / 0.42)); };
  for (let k = 0; k < d.length; k += 4) { const e = Math.hypot(d[k] - med[0], d[k + 1] - med[1], d[k + 2] - med[2]), v = 0.3 * d[k] + 0.59 * d[k + 1] + 0.11 * d[k + 2], m = plein ? bord(k) : Math.min(1, Math.max(0, (e - 26) / 46)), i = (k / 4) % l, j = (k / 4 / l) | 0, f = Math.min(1, Math.min(i, l - i, j, h - j) / (l * 0.06)); d[k] = d[k + 1] = d[k + 2] = (24 + v * 0.9) * m * f; }
  x.putImageData(im, 0, 0);
}

/* ── Les cartes : une seule carte graphique pour toutes, copiée dans chaque toile ── */
let commun; const suivies = new Map(); let tourne = 0;
function moteur() { if (commun === undefined) { const c = document.createElement('canvas'); commun = atelier(c, CARTE, ['res', 't', 'dpr', 'teinte', 'pas', 'scan', 'cadre', 'avant']); if (commun) { commun.toile = c; commun.gl.uniform1i(commun.u.avant, 1); } } return commun; }
function peindre(e, t) {
  const m = moteur(), r = e.toile.getBoundingClientRect(); if (!m || !r.width) return; const { gl, u } = m, dpr = Math.min(2, devicePixelRatio || 1), l = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
  if (e.toile.width !== l || e.toile.height !== h) { e.toile.width = l; e.toile.height = h; } if (m.toile.width < l || m.toile.height < h) { m.toile.width = Math.max(l, m.toile.width); m.toile.height = Math.max(h, m.toile.height); }
  gl.viewport(0, 0, l, h); gl.enable(gl.SCISSOR_TEST); gl.scissor(0, 0, l, h); gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, e.avant || e.tex); gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, e.tex); const f = (l / h) / (e.w / e.h);
  gl.uniform2f(u.res, l, h); gl.uniform1f(u.t, t); gl.uniform1f(u.dpr, dpr); gl.uniform1f(u.teinte, e.teinte); gl.uniform1f(u.pas, e.pas * dpr); gl.uniform1f(u.scan, e.scan); gl.uniform2f(u.cadre, f > 1 ? 1 : f, f > 1 ? 1 / f : 1);
  gl.drawArrays(gl.TRIANGLES, 0, 3); e.x.drawImage(m.toile, 0, m.toile.height - h, l, h, 0, 0, l, h);
}
function boucle(ms) { tourne = 0; for (const e of suivies.values()) if (e.vu && (e.vif || e.scan < 1.3)) { e.scan += e.vif ? 0.012 : 0.026; if (e.scan > 1.3) e.scan = e.vif ? -0.3 : 1.31; peindre(e, ms / 1000); } if ([...suivies.values()].some((e) => e.vu && (e.vif || e.scan < 1.3))) tourne = requestAnimationFrame(boucle); }
const relancer = () => { if (!tourne) tourne = requestAnimationFrame(boucle); };
const oeil = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((l) => { for (const x of l) { const e = suivies.get(x.target); if (e) { e.vu = x.isIntersecting; if (e.vu) { peindre(e, 0); relancer(); } } } }, { rootMargin: '80px' });
/** Dessine une scène en lignes de lumière dans un élément. teinte : 0 (rouge) à 1 (bleu), -1 pour la lumière blanche. */
export async function balayer(hote, source, { teinte = -1, pas = 4, calme = false, detache = false } = {}) {
  const m = moteur(); if (!m) { hote.innerHTML = source.startsWith('<svg') ? source : ''; return null; }
  const v = await valeurs(source, { detache }), toile = document.createElement('canvas'); toile.className = 'lumiere'; toile.setAttribute('aria-hidden', 'true'); hote.replaceChildren(toile);
  const e = { toile, x: toile.getContext('2d'), tex: m.texture(v), w: v.width, h: v.height, teinte, pas, scan: calme ? 1.31 : -0.3, vif: false, vu: false }; suivies.set(toile, e); oeil?.observe(toile); return { vif(b) { if (calme) return; e.vif = b; if (b && e.scan > 1.3) e.scan = -0.3; relancer(); }, repeindre: () => peindre(e, 0),
    /** un autre dessin prend la place, au passage de la lumière */
    async montrer(s, cle = s) { e.cle = cle; let x = e.pile?.get(cle); if (!x) { x = m.texture(await valeurs(s)); (e.pile ||= new Map()).set(cle, x); } if (e.cle !== cle) return; e.avant = e.tex; e.tex = x; e.scan = calme ? 1.31 : -0.3; if (e.vu) { peindre(e, 0); relancer(); } }, oter() { oeil?.unobserve(toile); suivies.delete(toile); for (const x of new Set([e.tex, e.avant, ...(e.pile?.values() || [])])) if (x) m.gl.deleteTexture(x); toile.remove(); } };
}
addEventListener('resize', () => { for (const e of suivies.values()) if (e.vu) peindre(e, 0); }, { passive: true });

/* ── L'ouverture ── */
export class Rayon {
  constructor(toile, { calme = false } = {}) { this.toile = toile; this.calme = calme; this.a = atelier(toile, OUVERTURE, ['res', 't', 'dpr', 'centre', 'taille', 'vise', 'pas', 'entree', 'ouvre', 'film', 'large']); this.ok = !!this.a; this.etat = { entree: calme ? 1 : 0, ouvre: calme ? 1 : 0, film: 0, zoom: 1, plus: 0 }; this.sy = 0; this.vy = 0; this.vu = true; this.k = 1; }
  async montre(source, o = {}) { const v = await valeurs(source, { cote: 900, ...o }), { gl } = this.a; if (this.tex) gl.deleteTexture(this.tex); this.tex = this.a.texture(v); this.f = v.width / v.height; if (this.calme) this.image(0); }
  /** place(l, h) rend { cx, cy, haut, large } en pixels de page */
  cadrer(place) { this.place = place; }
  image(ms) {
    if (!this.tex) return; const { gl, u } = this.a, dpr = Math.min(1.75, devicePixelRatio || 1) * this.k, r = this.toile.getBoundingClientRect(), l = Math.round(r.width * dpr), h = Math.round(r.height * dpr); if (!l || !h) return;
    if (this.toile.width !== l || this.toile.height !== h) { this.toile.width = l; this.toile.height = h; } const p = this.place(r.width, r.height), H = Math.min(p.haut, (p.max || 1e4) / this.f) * this.etat.zoom, W = H * this.f; this.vy += (this.sy - this.vy) * 0.06;
    gl.viewport(0, 0, l, h); gl.uniform2f(u.res, l, h); gl.uniform1f(u.t, ms / 1000); gl.uniform1f(u.dpr, dpr); gl.uniform2f(u.centre, p.cx * dpr, p.cy * dpr); gl.uniform2f(u.taille, W * dpr, H * dpr);
    gl.uniform2f(u.vise, (p.cy + this.vy * r.height * 0.34) * dpr, (p.cy + H * 0.06) * dpr); gl.uniform1f(u.pas, (p.pas || 5) * dpr); gl.uniform1f(u.entree, this.etat.entree); gl.uniform1f(u.ouvre, this.etat.ouvre); gl.uniform1f(u.film, this.etat.film); gl.uniform1f(u.large, p.large + this.etat.plus); gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  lancer() { if (this.calme || !this.ok) return; let avant = 0, lents = 0; const tour = (ms) => { this.id = requestAnimationFrame(tour); if (!this.vu || document.hidden) { avant = 0; return; } if (avant && ms - avant > 34) { if (++lents > 24 && this.k > 0.5) { this.k *= 0.75; lents = 0; } } else if (lents > 0) lents -= 0.5; avant = ms; this.image(ms); }; this.id = requestAnimationFrame(tour); new IntersectionObserver(([e]) => { this.vu = e.isIntersecting; }).observe(this.toile); }
}

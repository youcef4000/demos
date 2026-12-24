// Le fond : cinq couleurs qui se mélangent lentement. Elles viennent de la section à l'écran, ou de la photo du produit.
const vers = (h, L, C) => { const r = (h * Math.PI) / 180, f = (c) => { const a = c * Math.cos(r), b = c * Math.sin(r), l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3, m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3, s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3; return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s, -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s]; }; let x = f(C); while (C > 0 && x.some((v) => v < 0 || v > 1)) x = f((C -= 0.005)); return x.map((v) => Math.min(1, Math.max(0, v))); };
const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), srgb = (v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
// chaque teinte garde sa clarté naturelle, et jamais trop sombre : le texte noir reste lisible partout
const ton = (h) => vers(h, 0.765 + 0.135 * Math.max(0, Math.cos(((h - 118) * Math.PI) / 180)), 0.18);
export const DEPART = [52, 8, 92, 188, 236];

const V = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
const F = `precision mediump float;uniform vec2 r;uniform float t;uniform vec3 c[5];
void main(){float a=r.x/r.y;vec2 q=gl_FragCoord.xy/r;q.x*=a;
for(int i=0;i<3;i++){float k=float(i);q.x+=.21*sin(q.y*2.3+t*.17+k*1.9);q.y+=.17*cos(q.x*2.1-t*.13+k*2.4);}
vec3 s=vec3(0.);float w=0.;
for(int i=0;i<5;i++){float k=float(i);vec2 o=vec2(a*(.5+.52*sin(k*2.51+t*.07+.6)),.5+.5*cos(k*1.73+t*.05*(1.+k*.13)));float d=1./pow(distance(q,o)+.1,3.4);s+=c[i]*d;w+=d;}
vec3 x=s/w;float l=sin((q.x*1.1+q.y*2.4)*3.4+t*.12);x+=(1.-x)*.26*smoothstep(.62,1.,l);x*=1.-.1*smoothstep(.6,1.,-l);gl_FragColor=vec4(pow(x,vec3(1./2.2)),1.);}`;

const calme = matchMedia('(prefers-reduced-motion: reduce)').matches; let vu = DEPART.map(ton), but = vu, peindre = null, force = null;
function css() { const s = document.documentElement.style; but.forEach((c, i) => s.setProperty(`--t${i + 1}`, `rgb(${c.map(srgb).join(' ')})`)); }
export function teindre(h, { garder = false } = {}) { if (force && !garder) return; if (garder) force = h; if (!h && garder) return; const l = Array.isArray(h) ? h : DEPART; but = l.map(ton); css(); if (calme) { vu = but; peindre?.(3); } }

// Les couleurs d'une photo, en teintes. Une photo grise ou blanche ne donne rien : on garde le fond du site.
export async function couleurs(src) {
  const i = new Image(); i.src = src; await i.decode(); const n = 44, k = document.createElement('canvas'); k.width = k.height = n; const x = k.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, n, n); const d = x.getImageData(0, 0, n, n).data, b = new Float32Array(36);
  for (let p = 0; p < d.length; p += 4) { const [r, g, u] = [lin(d[p] / 255), lin(d[p + 1] / 255), lin(d[p + 2] / 255)], l = Math.cbrt(0.4122 * r + 0.5363 * g + 0.0515 * u), m = Math.cbrt(0.2119 * r + 0.6807 * g + 0.1074 * u), s = Math.cbrt(0.0883 * r + 0.2817 * g + 0.63 * u), A = 1.978 * l - 2.4286 * m + 0.4506 * s, B = 0.026 * l + 0.7828 * m - 0.8087 * s, C = Math.hypot(A, B); if (C > 0.035) b[Math.floor((((Math.atan2(B, A) * 180) / Math.PI + 360) % 360) / 10)] += C; }
  const f = b.map((_, j) => b[j] + 0.6 * (b[(j + 1) % 36] + b[(j + 35) % 36])), somme = b.reduce((s, v) => s + v, 0); if (somme < n * n * 0.006) return null;
  const tri = [...f.keys()].sort((p, q) => f[q] - f[p]), un = tri[0], loin = (p, q) => Math.min(Math.abs(p - q), 36 - Math.abs(p - q)), deux = tri.find((j) => loin(j, un) > 4 && f[j] > f[un] * 0.1), h = un * 10 + 5, g = deux === undefined ? h + 48 : deux * 10 + 5;
  return [h, h + 24, g, h - 30, g + (loin(un, Math.round(g / 10)) > 10 ? 26 : 150)].map((v) => (v + 720) % 360);
}

css();
const toile = document.createElement('canvas'); toile.className = 'ciel'; toile.setAttribute('aria-hidden', 'true'); document.body.prepend(toile);
const gl = toile.getContext('webgl', { alpha: false, antialias: false, powerPreference: 'low-power' });
if (gl) {
  const s = (t, c) => { const o = gl.createShader(t); gl.shaderSource(o, c); gl.compileShader(o); return o; }, g = gl.createProgram(); gl.attachShader(g, s(gl.VERTEX_SHADER, V)); gl.attachShader(g, s(gl.FRAGMENT_SHADER, F)); gl.linkProgram(g);
  if (gl.getProgramParameter(g, gl.LINK_STATUS)) {
    gl.useProgram(g); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(g, 0, 'p'); gl.linkProgram(g); gl.useProgram(g); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const u = (n) => gl.getUniformLocation(g, n), ur = u('r'), ut = u('t'), uc = u('c'), taille = () => { const k = innerWidth / innerHeight; toile.width = Math.round(150 * Math.max(1, k)); toile.height = Math.round(toile.width / k); gl.viewport(0, 0, toile.width, toile.height); gl.uniform2f(ur, toile.width, toile.height); if (calme) peindre?.(3); };
    // petite image agrandie par le navigateur : un dégradé n'a pas besoin de plus, et le téléphone reste froid
    peindre = (t) => { vu = vu.map((c, i) => c.map((v, j) => v + (but[i][j] - v) * (calme ? 1 : 0.055))); gl.uniform1f(ut, t); gl.uniform3fv(uc, vu.flat()); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    taille(); let large = innerWidth; addEventListener('resize', () => { if (innerWidth !== large || innerWidth > 820) { large = innerWidth; taille(); } }); let avant = 0; const tour = (n) => { requestAnimationFrame(tour); if (n - avant < 32) return; avant = n; peindre(3 + n / 1000); }; if (!calme) requestAnimationFrame(tour); peindre(3); toile.classList.add('la');
  }
}
// une section donne sa couleur en arrivant au milieu de l'écran
const l = document.querySelectorAll('[data-ton]'); if (l.length) { const o = new IntersectionObserver((e) => e.forEach((x) => { if (x.isIntersecting) teindre(x.target.dataset.ton.split(',').map(Number)); }), { rootMargin: '-48% 0px -48% 0px' }); l.forEach((x) => o.observe(x)); }

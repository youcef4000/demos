// Moteur du ciel : positions réelles des étoiles, de la Lune et des planètes pour une date et un lieu.
// Projection stéréographique de l'hémisphère visible : zénith au centre, horizon sur le cercle, nord en haut, est à gauche.
/* global Astronomy */
const R = Math.PI / 180;
let D = null, chargement = null;

function octets(b64) {
  const s = atob(b64), u = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i);
  return new DataView(u.buffer);
}

export function charger(url) {
  if (D) return Promise.resolve(D);
  if (chargement) return chargement;
  chargement = fetch(url).then(r => { if (!r.ok) throw new Error('ciel ' + r.status); return r.json(); }).then(j => {
    const e = octets(j.e), n = j.n, et = new Float32Array(n * 5);
    for (let i = 0; i < n; i++) {
      const ra = e.getUint16(i * 6, true) / 65535 * 360 * R, de = e.getInt16(i * 6 + 2, true) / 32767 * 90 * R;
      et[i * 5] = Math.cos(de) * Math.cos(ra); et[i * 5 + 1] = Math.cos(de) * Math.sin(ra); et[i * 5 + 2] = Math.sin(de);
      et[i * 5 + 3] = e.getUint8(i * 6 + 4) / 30 - 2; et[i * 5 + 4] = e.getUint8(i * 6 + 5) / 100 - .5;
    }
    const v = octets(j.v), m = v.byteLength / 4, vo = new Float32Array(m * 3);
    for (let i = 0; i < m; i++) {
      const ra = v.getUint16(i * 4, true) / 65535 * 360 * R, de = v.getInt16(i * 4 + 2, true) / 32767 * 90 * R;
      vo[i * 3] = Math.cos(de) * Math.cos(ra); vo[i * 3 + 1] = Math.cos(de) * Math.sin(ra); vo[i * 3 + 2] = Math.sin(de);
    }
    const vec = (ra, de) => [Math.cos(de * R) * Math.cos(ra * R), Math.cos(de * R) * Math.sin(ra * R), Math.sin(de * R)];
    const cons = j.cons.map(c => ({
      id: c.id, rang: c.r, fr: c.fr, en: c.en, centre: vec(c.c[0], c.c[1]),
      lignes: c.l.map(l => { const o = []; for (let i = 0; i < l.length; i += 2) o.push(vec(l[i], l[i + 1])); return o; })
    }));
    D = { n, et, m, vo, cons, noms: new Map(j.noms) };
    return D;
  });
  return chargement;
}

// Heure locale (fuseau IANA) → instant UTC, changements d'heure historiques compris.
export function instant(date, heure, fuseau) {
  const [a, m, j] = date.split('-').map(Number), [h, mi] = (heure || '22:00').split(':').map(Number);
  const vise = Date.UTC(a, m - 1, j, h, mi);
  if (!fuseau) return new Date(vise);
  let f;
  try { f = new Intl.DateTimeFormat('en-US', { timeZone: fuseau, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' }); }
  catch (e) { return new Date(vise); }
  const lu = t => { const p = {}; f.formatToParts(new Date(t)).forEach(x => { p[x.type] = +x.value; }); return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute); };
  let t = vise;
  for (let i = 0; i < 3; i++) t += vise - lu(t);
  return new Date(t);
}

const PLANETES = ['Venus', 'Jupiter', 'Mars', 'Saturn', 'Mercury'];

// Matrice J2000 → horizon local (x nord, y ouest, z zénith).
function matrice(t, lat, lon) {
  const r = Astronomy.Rotation_EQJ_HOR(Astronomy.MakeTime(t), new Astronomy.Observer(lat, lon, 0)).rot;
  // astronomy-engine range les colonnes : v'[j] = Σ rot[i][j]·v[i]
  return [r[0][0], r[1][0], r[2][0], r[0][1], r[1][1], r[2][1], r[0][2], r[1][2], r[2][2]];
}
const app = (M, v) => [M[0] * v[0] + M[1] * v[1] + M[2] * v[2], M[3] * v[0] + M[4] * v[1] + M[5] * v[2], M[6] * v[0] + M[7] * v[1] + M[8] * v[2]];
const proj = h => { const k = 1 / (1 + Math.max(h[2], -.96)); return [h[1] * k, -h[0] * k]; };
const horizon = h => ({ alt: Math.asin(Math.max(-1, Math.min(1, h[2]))) / R, az: (Math.atan2(-h[1], h[0]) / R + 360) % 360 });

export function calculer(t, lat, lon, leger) {
  const M = matrice(t, lat, lon), { n, et, m, vo } = D;
  const s = new Float32Array(n * 6); let k = 0;
  for (let i = 0; i < n; i++) {
    const a = et[i * 5], b = et[i * 5 + 1], c = et[i * 5 + 2], z = M[6] * a + M[7] * b + M[8] * c;
    if (z < -.02) continue;
    const x = M[0] * a + M[1] * b + M[2] * c, y = M[3] * a + M[4] * b + M[5] * c, q = 1 / (1 + z);
    s[k] = y * q; s[k + 1] = -x * q; s[k + 2] = et[i * 5 + 3]; s[k + 3] = et[i * 5 + 4]; s[k + 4] = i; s[k + 5] = z; k += 6;
  }
  const v = new Float32Array(m * 2); let kv = 0; const pas = leger ? 2 : 1;
  for (let i = 0; i < m; i += pas) {
    const a = vo[i * 3], b = vo[i * 3 + 1], c = vo[i * 3 + 2], z = M[6] * a + M[7] * b + M[8] * c;
    if (z < 0) continue;
    const q = 1 / (1 + z);
    v[kv++] = (M[3] * a + M[4] * b + M[5] * c) * q; v[kv++] = -(M[0] * a + M[1] * b + M[2] * c) * q;
  }
  const cons = [];
  for (const c of D.cons) {
    const ce = app(M, c.centre); if (ce[2] < -.55) continue;
    const l = [];
    for (const li of c.lignes) {
      let prec = null;
      for (const p of li) { const h = app(M, p); if (prec && (h[2] > 0 || prec[2] > 0) && h[2] > -.6 && prec[2] > -.6) { const A = proj(prec), B = proj(h); l.push(A[0], A[1], B[0], B[1]); } prec = h; }
    }
    if (l.length) { const p = proj(ce); cons.push({ id: c.id, rang: c.rang, fr: c.fr, en: c.en, x: p[0], y: p[1], z: ce[2], az: horizon(ce).az, l }); }
  }
  return { t, lat, lon, M, s: s.subarray(0, k), v: v.subarray(0, kv), cons };
}

// Astres mobiles et repères du moment (appelé une fois par ciel, pas à chaque image).
export function astres(ciel) {
  const at = Astronomy.MakeTime(ciel.t), obs = new Astronomy.Observer(ciel.lat, ciel.lon, 0);
  const place = corps => {
    const e = Astronomy.Equator(corps, at, obs, false, true).vec, d = Math.hypot(e.x, e.y, e.z);
    const h = app(ciel.M, [e.x / d, e.y / d, e.z / d]), p = proj(h);
    return { corps, h, x: p[0], y: p[1], ...horizon(h) };
  };
  const soleil = place('Sun'), lune = place('Moon');
  lune.phase = Astronomy.MoonPhase(at); lune.fraction = Astronomy.Illumination('Moon', at).phase_fraction;
  const u = lune.h, w = soleil.h, dot = u[0] * w[0] + u[1] * w[1] + u[2] * w[2];
  const dir = [u[0] + (w[0] - u[0] * dot) * .02, u[1] + (w[1] - u[1] * dot) * .02, u[2] + (w[2] - u[2] * dot) * .02], q = proj(dir);
  lune.angle = Math.atan2(q[1] - lune.y, q[0] - lune.x);
  const planetes = PLANETES.map(p => { const o = place(p); o.mag = Astronomy.Illumination(p, at).mag; return o; });
  const zen = ciel.cons.filter(c => c.rang < 3).sort((a, b) => b.z - a.z)[0];
  const etoiles = [];
  for (let i = 0; i < ciel.s.length && etoiles.length < 60; i += 6) {
    const z = ciel.s[i + 5]; if (z < .1) continue;
    const x = ciel.s[i], y = ciel.s[i + 1];
    etoiles.push({ x, y, mag: ciel.s[i + 2], nom: D.noms.get(ciel.s[i + 4]) || '', alt: Math.asin(z) / R, az: (Math.atan2(-x, -y) / R + 360) % 360 });
  }
  ciel.soleil = soleil; ciel.lune = lune; ciel.planetes = planetes; ciel.zenith = zen; ciel.brillantes = etoiles;
  return ciel;
}

export const THEMES = {
  cyano:   { fond: '#123f6e', disque: '#0d325b', encre: '#f1f5ef', astre: '#f1f5ef', accent: '#ff6a3d', fr: 'Cyanotype', en: 'Cyanotype' },
  nuit:    { fond: '#0c0f14', disque: '#07090d', encre: '#f3f3ee', astre: '#f3f3ee', accent: '#ff6a3d', fr: 'Nuit noire', en: 'Black night' },
  papier:  { fond: '#eef0ea', disque: '#16283a', encre: '#16283a', astre: '#f4f6f0', accent: '#ff6a3d', fr: 'Papier', en: 'Paper' },
  braise:  { fond: '#c23b22', disque: '#a42c16', encre: '#fff1e6', astre: '#fff1e6', accent: '#ffd9a8', fr: 'Braise', en: 'Ember' },
  olivier: { fond: '#2c3a2e', disque: '#222e24', encre: '#eef0dc', astre: '#eef0dc', accent: '#ff8a4c', fr: 'Olivier', en: 'Olive tree' },
  poudre:  { fond: '#ecd0c6', disque: '#e3c0b4', encre: '#4a1f2b', astre: '#4a1f2b', accent: '#c22f2a', fr: 'Poudre', en: 'Powder' }
};

function rgba(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${n >> 8 & 255},${n & 255},${a})`; }
export { rgba };

export function cheminCoeur(g, cx, cy, r) {
  const k = r * 1.06, y = cy - r * .06;
  g.beginPath(); g.moveTo(cx, y + k * .98);
  g.bezierCurveTo(cx - k * .42, y + k * .62, cx - k * 1.08, y + k * .22, cx - k * 1.08, y - k * .32);
  g.bezierCurveTo(cx - k * 1.08, y - k * .74, cx - k * .78, y - k * .92, cx - k * .53, y - k * .92);
  g.bezierCurveTo(cx - k * .28, y - k * .92, cx - k * .08, y - k * .76, cx, y - k * .55);
  g.bezierCurveTo(cx + k * .08, y - k * .76, cx + k * .28, y - k * .92, cx + k * .53, y - k * .92);
  g.bezierCurveTo(cx + k * .78, y - k * .92, cx + k * 1.08, y - k * .74, cx + k * 1.08, y - k * .32);
  g.bezierCurveTo(cx + k * 1.08, y + k * .22, cx + k * .42, y + k * .62, cx, y + k * .98);
  g.closePath();
}

export function dessinerLune(g, x, y, r, lune, clair, sombre) {
  // Disque sombre puis partie éclairée : demi-cercle côté Soleil + terminateur elliptique.
  g.save(); g.translate(x, y); g.rotate(lune.angle);
  g.beginPath(); g.arc(0, 0, r, 0, 6.2832); g.fillStyle = sombre; g.fill();
  const f = lune.fraction, e = 1 - 2 * f;
  g.beginPath(); g.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
  g.ellipse(0, 0, Math.abs(e) * r, r, 0, Math.PI / 2, -Math.PI / 2, e > 0);
  g.fillStyle = clair; g.fill();
  g.beginPath(); g.arc(0, 0, r, 0, 6.2832); g.lineWidth = r * .06; g.strokeStyle = clair; g.stroke();
  g.restore();
}

// o : cx, cy, r, th (thème), forme ('rond' | 'coeur' | 'plein'), lignes 0-1, noms, langue, apparition 0-1,
//     balayage (0-1 : lignes révélées par le passage de l'aiguille), rot (rad)
export function dessiner(g, c, o) {
  const { cx, cy, r, th } = o, ech = o.zoom || 1, rr = r * ech, ap = o.apparition == null ? 1 : o.apparition;
  g.save();
  if (o.forme === 'coeur') { cheminCoeur(g, cx, cy, r); }
  else if (o.forme === 'plein') { g.beginPath(); g.rect(o.x0, o.y0, o.w0, o.h0); }
  else { g.beginPath(); g.arc(cx, cy, r, 0, 6.2832); }
  if (!o.sansFond) { g.fillStyle = th.disque; g.fill(); }
  g.clip();
  if (o.voie !== 0) {
    g.fillStyle = rgba(th.astre, .34 * ap * (o.voie || 1)); const u = Math.max(.5, rr * .0016);
    for (let i = 0; i < c.v.length; i += 2) g.fillRect(cx + c.v[i] * rr, cy + c.v[i + 1] * rr, u, u);
  }
  const al = (o.lignes == null ? 1 : o.lignes) * .5 * ap;
  if (al > .01) {
    g.lineWidth = Math.max(.6, rr * .0021); g.strokeStyle = rgba(th.astre, al); g.lineCap = 'round'; g.beginPath();
    for (const k of c.cons) {
      if (o.balayage != null && k.az / 360 > o.balayage) continue;
      for (let i = 0; i < k.l.length; i += 4) {
        const x1 = k.l[i], y1 = k.l[i + 1], x2 = k.l[i + 2], y2 = k.l[i + 3], d = Math.hypot(x2 - x1, y2 - y1), e = Math.min(.016, d * .22) / (d || 1);
        g.moveTo(cx + (x1 + (x2 - x1) * e) * rr, cy + (y1 + (y2 - y1) * e) * rr); g.lineTo(cx + (x2 - (x2 - x1) * e) * rr, cy + (y2 - (y2 - y1) * e) * rr);
      }
    }
    g.stroke();
  }
  g.fillStyle = th.astre;
  const s = c.s, lim = o.limite || 6.6;
  for (let i = 0; i < s.length; i += 6) {
    const m = s[i + 2]; if (m > lim) break;
    const seuil = (m + 1.5) / 8; if (ap < 1 && ap < seuil * .8) continue;
    const q = rr * (.0013 + .0152 * Math.pow(10, -.165 * (m + 1.46)));
    const X = cx + s[i] * rr, Y = cy + s[i + 1] * rr;
    if (q < .75) { g.globalAlpha = Math.min(1, .35 + q * .8); g.fillRect(X - q, Y - q, Math.max(1, q * 2), Math.max(1, q * 2)); g.globalAlpha = 1; }
    else { g.beginPath(); g.arc(X, Y, q, 0, 6.2832); g.fill(); }
  }
  if (c.lune && o.astres !== 0) {
    for (const p of c.planetes) if (p.h[2] > 0 && p.mag < 2.2) {
      const X = cx + p.x * rr, Y = cy + p.y * rr, q = rr * .0085;
      g.beginPath(); g.arc(X, Y, q, 0, 6.2832); g.fill(); g.beginPath(); g.arc(X, Y, q * 2.1, 0, 6.2832); g.lineWidth = Math.max(.6, rr * .0022); g.strokeStyle = rgba(th.astre, .75 * ap); g.stroke();
    }
    if (c.lune.h[2] > 0) { g.globalAlpha = ap; dessinerLune(g, cx + c.lune.x * rr, cy + c.lune.y * rr, rr * .036, c.lune, th.astre, th.disque); g.globalAlpha = 1; }
  }
  if (o.noms) {
    const px = Math.max(o.nomMin || 7, rr * .024); g.font = `italic ${px}px "Fell Pica", Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = rgba(th.astre, .78 * ap);
    const pris = []; for (const k of [...c.cons].sort((a, b) => a.rang - b.rang)) { // un nom n'en recouvre jamais un autre
      if (k.rang > 2 || k.z < .2) continue; const n = k[o.langue === 'en' ? 'en' : 'fr'], X = cx + k.x * rr, Y = cy + k.y * rr + px * 1.1, w = g.measureText(n).width / 2 + px * .4;
      if (pris.some(q => Math.abs(q[0] - X) < q[2] + w && Math.abs(q[1] - Y) < px * 1.25)) continue; pris.push([X, Y, w]); g.fillText(n, X, Y);
    }
  }
  g.restore();
}

// Une phrase par fait réel : sert au cadeau, à l'éditeur et à la page d'accueil.
export function faits(c, lang, maintenant) {
  const fr = lang !== 'en', o = [], l = c.lune, pc = Math.round(l.fraction * 100), ph = l.phase, ecart = (maintenant || Date.now()) - c.t;
  const T = ecart > 18 * 36e5 ? 0 : ecart > -18 * 36e5 ? 1 : 2, v = (...x) => x[T]; // passé, ce soir, à venir
  const dirs = fr ? ['au nord', 'au nord-est', 'à l’est', 'au sud-est', 'au sud', 'au sud-ouest', 'à l’ouest', 'au nord-ouest'] : ['in the north', 'in the northeast', 'in the east', 'in the southeast', 'in the south', 'in the southwest', 'in the west', 'in the northwest'];
  const dir = a => dirs[Math.round(a / 45) % 8];
  const nomPhase = fr
    ? (pc < 3 ? 'nouvelle' : pc > 97 ? 'pleine' : ph < 180 ? 'croissante' : 'décroissante')
    : (pc < 3 ? 'new' : pc > 97 ? 'full' : ph < 180 ? 'waxing' : 'waning');
  const e = fr ? v('était', 'est', 'sera') : v('was', 'is', 'will be'), br = fr ? v('brillait', 'brille', 'brillera') : v('was shining', 'is shining', 'will be shining');
  if (l.alt > 0) o.push({ k: 'lune', x: fr ? (pc > 97 ? `La Lune ${e} pleine, ${dir(l.az)}.` : `La Lune ${e} ${nomPhase}, éclairée à ${pc} %, ${dir(l.az)}.`) : (pc > 97 ? `The Moon ${e} full, ${dir(l.az)}.` : `The Moon ${e} ${nomPhase}, ${pc}% lit, ${dir(l.az)}.`) });
  else o.push({ k: 'lune', x: fr ? `La Lune ${e} sous l’horizon : il ne ${v('restait', 'reste', 'restera')} que les étoiles.` : `The Moon ${e} below the horizon: only the stars ${v('were', 'are', 'will be')} left.` });
  const NP = { Venus: fr ? 'Vénus' : 'Venus', Jupiter: 'Jupiter', Mars: 'Mars', Saturn: fr ? 'Saturne' : 'Saturn', Mercury: fr ? 'Mercure' : 'Mercury' };
  const vis = c.planetes.filter(p => p.alt > 5 && p.mag < 1.8).sort((a, b) => a.mag - b.mag).slice(0, 2);
  if (vis.length === 1) o.push({ k: 'planete', x: fr ? `${NP[vis[0].corps]} ${br} ${dir(vis[0].az)}.` : `${NP[vis[0].corps]} ${br} ${dir(vis[0].az)}.` });
  if (vis.length === 2) o.push({ k: 'planete', x: fr ? `${NP[vis[0].corps]} ${br} ${dir(vis[0].az)}, ${NP[vis[1].corps]} ${dir(vis[1].az)}.` : `${NP[vis[0].corps]} ${br} ${dir(vis[0].az)}, ${NP[vis[1].corps]} ${dir(vis[1].az)}.` });
  if (c.zenith) o.push({ k: 'zenith', x: fr ? `Juste au-dessus : ${c.zenith.fr}.` : `Right overhead: ${c.zenith.en}.` });
  if (c.soleil.alt > -4) o.push({ k: 'jour', x: fr ? v('Il faisait jour, mais ces étoiles étaient bien là, derrière la lumière.', 'Il fait jour, mais ces étoiles sont bien là, derrière la lumière.', 'Il fera jour, mais ces étoiles seront bien là, derrière la lumière.') : `It ${e} daytime, but these stars ${v('were', 'are', 'will be')} there, behind the light.` });
  const nuits = Math.round(ecart / 864e5);
  if (nuits > 0) o.push({ k: 'nuits', n: nuits, x: fr ? `Il y a ${nuits.toLocaleString('fr-FR')} nuit${nuits > 1 ? 's' : ''}.` : `${nuits.toLocaleString('en-GB')} night${nuits > 1 ? 's' : ''} ago.` });
  return o;
}

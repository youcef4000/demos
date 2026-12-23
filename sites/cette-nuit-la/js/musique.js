// La boîte à musique : une aiguille fait le tour de l'horizon en 16 secondes et fait sonner les étoiles les plus brillantes.
// Place dans la mesure = direction de l'étoile ; hauteur de la note = hauteur dans le ciel ; force = éclat.
// Tonalité = jour de l'année ; majeur si la Lune croît, mineur si elle décroît. Aucun son enregistré : tout est calculé.
export const DUREE = 16, PAS = 32;
const PENTA = { maj: [0, 2, 4, 7, 9], min: [0, 3, 5, 7, 10] };
const ACC = { maj: [[0, 7, 16], [9, 16, 24], [5, 12, 21], [7, 14, 23]], min: [[0, 7, 15], [8, 15, 24], [3, 10, 19], [10, 17, 26]] };
const NOTES_FR = ['do', 'do dièse', 'ré', 'mi bémol', 'mi', 'fa', 'fa dièse', 'sol', 'la bémol', 'la', 'si bémol', 'si'];
const NOTES_EN = ['C', 'C sharp', 'D', 'E flat', 'E', 'F', 'F sharp', 'G', 'A flat', 'A', 'B flat', 'B'];

export function partition(ciel) {
  const t = ciel.t, jour = Math.floor((Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate()) - Date.UTC(t.getUTCFullYear(), 0, 0)) / 864e5);
  const ton = (jour * 7) % 12, mode = ciel.lune.phase < 180 ? 'maj' : 'min', base = 48 + ton > 56 ? 36 + ton : 48 + ton;
  const pris = new Map(), notes = [];
  const ajoute = (az, alt, mag, nom, x, y, planete) => {
    let p = Math.round(az / 360 * PAS) % PAS;
    if ((pris.get(p) || 0) >= 2) { p = (p + 1) % PAS; if ((pris.get(p) || 0) >= 2) return; }
    const g = PENTA[mode], rang = Math.max(0, Math.min(12, Math.round(alt / 90 * 14) - 1)) + (planete ? 0 : 3);
    let midi = base + 12 + g[rang % 5] + 12 * Math.floor(rang / 5) - (planete ? 12 : 0);
    while (midi > 90) midi -= 12;
    if (notes.some(n => n.p === p && n.midi === midi)) return;
    pris.set(p, (pris.get(p) || 0) + 1);
    notes.push({ p, a: p / PAS, midi, f: 440 * Math.pow(2, (midi - 69) / 12), v: Math.max(.28, Math.min(1, .82 - mag * .16)), nom, x, y, az, planete: !!planete });
  };
  ciel.planetes.filter(p => p.alt > 4 && p.mag < 1.8).forEach(p => ajoute(p.az, p.alt, p.mag, p.corps, p.x, p.y, true));
  ciel.brillantes.slice(0, 26).forEach(e => ajoute(e.az, e.alt, e.mag, e.nom, e.x, e.y));
  notes.sort((a, b) => a.p - b.p);
  return { notes, base, mode, ton, nomFr: `${NOTES_FR[ton]} ${mode === 'maj' ? 'majeur' : 'mineur'}`, nomEn: `${NOTES_EN[ton]} ${mode === 'maj' ? 'major' : 'minor'}` };
}

function salle(ac, sortie) {
  const n = Math.floor(ac.sampleRate * 3), b = ac.createBuffer(2, n, ac.sampleRate); let g = 12345;
  const h = () => { g = (g * 1103515245 + 12345) & 0x7fffffff; return g / 0x3fffffff - 1; };
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let l = 0; for (let i = 0; i < n; i++) { l += (h() - l) * .32; d[i] = l * Math.pow(1 - i / n, 2.6) * (i < 200 ? i / 200 : 1); } }
  const cv = ac.createConvolver(); cv.buffer = b; const w = ac.createGain(); w.gain.value = .95; cv.connect(w); w.connect(sortie); return cv;
}

function lame(ac, sec, humide, t, f, v, pan) {
  const o = ac.createGain(), p = ac.createStereoPanner ? ac.createStereoPanner() : null;
  if (p) { p.pan.value = pan; o.connect(p); p.connect(sec); p.connect(humide); } else { o.connect(sec); o.connect(humide); }
  o.gain.value = v * .17;
  [[1, 1, 2.6], [2.001, .26, 1.5], [4.07, .16, .5], [6.7, .07, .16]].forEach(([k, a, d]) => {
    if (f * k > 15000) return;
    const s = ac.createOscillator(), e = ac.createGain(); s.frequency.value = f * k;
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(a, t + .004); e.gain.exponentialRampToValueAtTime(.0006, t + d);
    s.connect(e); e.connect(o); s.start(t); s.stop(t + d + .02);
  });
}

function nappe(ac, sec, humide, t, d, midis) {
  midis.forEach((m, i) => {
    const f = 440 * Math.pow(2, (m - 69) / 12), g = ac.createGain(), lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(i ? .026 : .05, t + d * .45); g.gain.linearRampToValueAtTime(0, t + d * 1.25);
    [-4, 4].forEach(c => { const s = ac.createOscillator(); s.type = i ? 'triangle' : 'sine'; s.frequency.value = f; s.detune.value = c; s.connect(lp); s.start(t); s.stop(t + d * 1.3); });
    lp.connect(g); g.connect(sec); g.connect(humide);
  });
}

function tour(ac, sec, humide, pa, t0) {
  const q = DUREE / 4;
  ACC[pa.mode].forEach((a, i) => nappe(ac, sec, humide, t0 + i * q, q, [pa.base - 12 + a[0] % 12, pa.base + a[1] % 24, pa.base + a[2] % 24]));
  pa.notes.forEach(n => lame(ac, sec, humide, t0 + n.a * DUREE, n.f, n.v, Math.max(-.7, Math.min(.7, n.x * .8))));
}

function chaine(ac) {
  const m = ac.createGain(); m.gain.value = .95; const c = ac.createDynamicsCompressor(); c.threshold.value = -12; c.ratio.value = 4; m.connect(c); c.connect(ac.destination);
  return { m, humide: salle(ac, m) };
}

let AC = null;
// À appeler pendant un appui. Sur iPhone, « playback » fait sonner même quand le bouton silencieux est actif.
export function debloquer() {
  AC = AC || new (window.AudioContext || window.webkitAudioContext)(); try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* ancien iOS */ }
  return AC.state === 'running' ? Promise.resolve() : Promise.race([AC.resume(), new Promise(ok => setTimeout(ok, 900))]);
}
export class Boite {
  constructor(pa) { this.pa = pa; this.joue = false; }
  async jouer() {
    if (this.joue) return;
    await debloquer(); if (this.joue) return;
    this.ch = chaine(AC); this.ch.m.gain.setValueAtTime(0, AC.currentTime); this.ch.m.gain.linearRampToValueAtTime(this.silence ? 0 : .95, AC.currentTime + .15);
    this.t0 = AC.currentTime + .12; this.prochain = this.t0; this.joue = true; this.remplir(); this.minuteur = setInterval(() => this.remplir(), 1000);
  }
  remplir() { while (this.prochain < AC.currentTime + 3) { tour(AC, this.ch.m, this.ch.humide, this.pa, this.prochain); this.prochain += DUREE; } }
  position() { return this.joue ? Math.max(0, (AC.currentTime - this.t0) / DUREE) : 0; }
  muet(o) { this.silence = o; if (!this.joue) return; const g = this.ch.m.gain, t = AC.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(o ? 0 : .95, t + .3); }
  arreter() {
    if (!this.joue) return; this.joue = false; clearInterval(this.minuteur);
    const { m } = this.ch, t = AC.currentTime; m.gain.cancelScheduledValues(t); m.gain.setValueAtTime(m.gain.value, t); m.gain.linearRampToValueAtTime(0, t + .5); setTimeout(() => m.disconnect(), 700);
  }
}

// Mélodie en fichier WAV (deux tours + résonance).
export async function enWav(pa, tours = 2) {
  const sr = 44100, d = DUREE * tours + 3, ac = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, sr * d, sr), ch = chaine(ac);
  for (let i = 0; i < tours; i++) tour(ac, ch.m, ch.humide, pa, .05 + i * DUREE);
  const b = await ac.startRendering(), n = b.length, L = b.getChannelData(0), Rr = b.getChannelData(1);
  let max = .001; for (let i = 0; i < n; i++) max = Math.max(max, Math.abs(L[i]), Math.abs(Rr[i])); const k = Math.min(3, .92 / max) * 32767;
  const o = new DataView(new ArrayBuffer(44 + n * 4)), w = (p, s) => { for (let i = 0; i < s.length; i++) o.setUint8(p + i, s.charCodeAt(i)); };
  w(0, 'RIFF'); o.setUint32(4, 36 + n * 4, true); w(8, 'WAVEfmt '); o.setUint32(16, 16, true); o.setUint16(20, 1, true); o.setUint16(22, 2, true); o.setUint32(24, sr, true); o.setUint32(28, sr * 4, true); o.setUint16(32, 4, true); o.setUint16(34, 16, true); w(36, 'data'); o.setUint32(40, n * 4, true);
  for (let i = 0; i < n; i++) { o.setInt16(44 + i * 4, L[i] * k, true); o.setInt16(46 + i * 4, Rr[i] * k, true); }
  return new Blob([o.buffer], { type: 'audio/wav' });
}

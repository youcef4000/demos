// Le son du cadeau : un ou deux enregistrements réels, au choix (liste dans sons.js). Aucune musique, aucun instrument.
// L'aiguille, elle, fait le tour de l'horizon en 16 secondes et allume les étoiles les plus brillantes, sans bruit.
import { normaliser } from './sons.js';
export const DUREE = 16, PAS = 32;
const RACCORD = 3; // secondes de fondu entre deux passages de l'enregistrement

// Repères autour du disque : direction de l'étoile, longueur selon son éclat, deux au plus par direction.
export function reperes(ciel) {
  const pris = new Map(), traits = [];
  const ajoute = (az, mag, nom, x, y) => {
    let p = Math.round(az / 360 * PAS) % PAS;
    if ((pris.get(p) || 0) >= 2) { p = (p + 1) % PAS; if ((pris.get(p) || 0) >= 2) return; }
    pris.set(p, (pris.get(p) || 0) + 1);
    traits.push({ p, a: p / PAS, v: Math.max(.28, Math.min(1, .82 - mag * .16)), nom, x, y, az });
  };
  ciel.planetes.filter(p => p.alt > 4 && p.mag < 1.8).forEach(p => ajoute(p.az, p.mag, p.corps, p.x, p.y));
  ciel.brillantes.slice(0, 26).forEach(e => ajoute(e.az, e.mag, e.nom, e.x, e.y));
  return { traits: traits.sort((a, b) => a.p - b.p) };
}

// Deux sons ensemble gardent la même force qu'un seul.
const parts = r => r.son2 ? { [r.son]: Math.cos(r.dose / 100 * Math.PI / 2), [r.son2]: Math.sin(r.dose / 100 * Math.PI / 2) } : { [r.son]: 1 };
let AC = null; const octets = new Map(), tampons = new Map();
const lire = k => { if (!octets.has(k)) octets.set(k, fetch(new URL(`../sons/${k}.mp3`, import.meta.url)).then(r => { if (!r.ok) throw new Error('son ' + r.status); return r.arrayBuffer(); }).catch(e => { octets.delete(k); throw e; })); return octets.get(k); };
const enTampon = (ac, k) => lire(k).then(b => new Promise((ok, ko) => ac.decodeAudioData(b.slice(0), ok, ko)));
// Un son décodé pèse une vingtaine de Mo : on ne garde que les quatre derniers.
const decoder = k => { const p = tampons.get(k) || enTampon(AC, k).catch(e => { tampons.delete(k); throw e; }); tampons.delete(k); tampons.set(k, p); while (tampons.size > 4) tampons.delete(tampons.keys().next().value); return p; };
export function precharger(d) { return Promise.all(Object.keys(parts(normaliser(d))).map(lire)); }
// À appeler pendant un appui. Sur iPhone, « playback » fait sonner même quand le bouton silencieux est actif.
export function debloquer() {
  AC = AC || new (window.AudioContext || window.webkitAudioContext)(); try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* ancien iOS */ }
  return AC.state === 'running' ? Promise.resolve() : Promise.race([AC.resume(), new Promise(ok => setTimeout(ok, 900))]);
}
const COURBE = monte => Float32Array.from({ length: 33 }, (_, i) => Math.sin((monte ? i : 32 - i) / 32 * Math.PI / 2));
const glisser = (p, v, d) => { const t = AC.currentTime; p.cancelScheduledValues(t); p.setValueAtTime(p.value, t); p.linearRampToValueAtTime(v, t + d); };

class Voix { // un enregistrement qui tourne en boucle, sans trou ni couture
  constructor(k, sortie, part) {
    this.part = part; this.s = new Set(); const g = this.g = AC.createGain(); g.gain.value = 0; g.connect(sortie);
    this.prete = decoder(k).then(b => {
      if (this.finie) return; let t = AC.currentTime + .05, premier = true; this.la = true; this.t1 = t; this.d = b.duration; glisser(g.gain, this.part, 1.2);
      const suite = () => { while (t < AC.currentTime + 30) {
        const x = AC.createBufferSource(), e = AC.createGain(), d = b.duration; x.buffer = b; x.connect(e); e.connect(g); if (!premier) e.gain.setValueCurveAtTime(COURBE(true), t, RACCORD); e.gain.setValueCurveAtTime(COURBE(false), t + d - RACCORD, RACCORD - .01);
        x.start(t); this.s.add(x); x.onended = () => { this.s.delete(x); e.disconnect(); }; t += d - RACCORD; premier = false;
      } };
      suite(); this.minuteur = setInterval(suite, 1000);
    });
  }
  avance() { return this.la ? Math.max(0, (AC.currentTime - this.t1) % (this.d - RACCORD)) / (this.d - RACCORD) : -1; } // de 0 à 1 ; -1 pendant le chargement
  doser(part) { this.part = part; if (this.la) glisser(this.g.gain, part, .25); }
  finir(d) { this.finie = true; clearInterval(this.minuteur); glisser(this.g.gain, 0, d); setTimeout(() => { this.s.forEach(x => x.stop()); this.g.disconnect(); }, d * 1000 + 120); }
}

export class Ambiance {
  constructor(d) { this.r = normaliser(d); this.joue = false; this.silence = false; this.voix = new Map(); }
  regler(d) { this.r = normaliser(d); return this.joue ? this.accorder() : Promise.resolve(); } // un son en remplace un autre en fondu
  accorder() {
    const p = parts(this.r); for (const [k, v] of this.voix) if (!(k in p)) { v.finir(.9); this.voix.delete(k); }
    for (const k in p) { const v = this.voix.get(k); if (v) v.doser(p[k]); else this.voix.set(k, new Voix(k, this.m, p[k])); }
    const enCours = [...this.voix]; return Promise.all(enCours.map(([k, v]) => v.prete.catch(e => { console.error(e); if (this.voix.get(k) === v) { this.voix.delete(k); if (this.echec) this.echec(k); } })));
  }
  async jouer() {
    if (this.joue) return;
    await debloquer(); if (this.joue) return;
    this.joue = true; this.recommencer(); this.m = AC.createGain(); this.m.gain.value = this.silence ? 0 : 1; this.m.connect(AC.destination);
    this.prete = this.accorder(); // l'aiguille part tout de suite, le son la rejoint dès qu'il est chargé
  }
  avance(k) { const v = this.voix.get(k); return v ? v.avance() : -2; }
  recommencer() { this.t0 = AC.currentTime; }
  position() { return this.joue ? Math.max(0, (AC.currentTime - this.t0) / DUREE) : 0; }
  muet(o) { this.silence = o; if (this.joue) glisser(this.m.gain, o ? 0 : 1, .5); }
  arreter() { if (!this.joue) return; this.joue = false; const m = this.m; this.voix.forEach(v => v.finir(.8)); this.voix.clear(); setTimeout(() => m.disconnect(), 1100); }
}
// Cinq minutes du son choisi, à garder : mélangées puis encodées en MP3 sur l'appareil, dans un fil à part.
export async function fichierSon(d, suivi) {
  const p = parts(normaliser(d)), ac = new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(2, 1, 44100), voix = [];
  for (const k in p) { const b = await enTampon(ac, k); voix.push({ part: p[k], G: b.getChannelData(0).slice(), D: b.getChannelData(b.numberOfChannels > 1 ? 1 : 0).slice() }); }
  const w = new Worker(new URL('./encodeur.js', import.meta.url));
  try { return await new Promise((ok, ko) => { w.onmessage = e => { if (e.data.blob) ok(e.data.blob); else if (suivi) suivi(e.data.part); }; w.onerror = e => ko(new Error(e.message || 'encodeur')); w.postMessage({ voix, duree: 300, raccord: RACCORD, hz: 44100 }, voix.flatMap(v => [v.G.buffer, v.D.buffer])); }); } finally { w.terminate(); }
}

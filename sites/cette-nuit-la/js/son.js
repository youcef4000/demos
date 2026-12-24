// Le son du cadeau : de vraies vagues enregistrées de nuit (sons/mer.mp3). Aucune musique, aucun instrument.
// L'aiguille, elle, fait le tour de l'horizon en 16 secondes et allume les étoiles les plus brillantes, sans bruit.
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

let AC = null, octets = null, vagues = null;
const lire = async f => { const r = await fetch(new URL('../sons/' + f, import.meta.url)); if (!r.ok) throw new Error('son ' + r.status); return r; };
export function precharger() { return octets = octets || lire('mer.mp3').then(r => r.arrayBuffer()).catch(e => { octets = null; throw e; }); }
const decoder = () => vagues = vagues || precharger().then(b => new Promise((ok, ko) => AC.decodeAudioData(b.slice(0), ok, ko))).catch(e => { vagues = null; throw e; });
// À appeler pendant un appui. Sur iPhone, « playback » fait sonner même quand le bouton silencieux est actif.
export function debloquer() {
  AC = AC || new (window.AudioContext || window.webkitAudioContext)(); try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch (e) { /* ancien iOS */ }
  return AC.state === 'running' ? Promise.resolve() : Promise.race([AC.resume(), new Promise(ok => setTimeout(ok, 900))]);
}
const COURBE = monte => Float32Array.from({ length: 33 }, (_, i) => Math.sin((monte ? i : 32 - i) / 32 * Math.PI / 2));

export class Mer {
  constructor() { this.joue = false; this.silence = false; }
  async jouer() {
    if (this.joue) return;
    await debloquer(); if (this.joue) return;
    this.joue = true; this.recommencer(); const m = this.m = AC.createGain(), s = this.s = new Set(); m.gain.value = 0; m.connect(AC.destination);
    decoder().then(b => { // l'aiguille part tout de suite, la mer la rejoint dès qu'elle est chargée
      if (this.m !== m) return; let t = AC.currentTime + .05, premier = true; this.volume(1.4);
      const suite = () => { while (t < AC.currentTime + 30) {
        const x = AC.createBufferSource(), g = AC.createGain(), d = b.duration; x.buffer = b; x.connect(g); g.connect(m); if (!premier) g.gain.setValueCurveAtTime(COURBE(true), t, RACCORD); g.gain.setValueCurveAtTime(COURBE(false), t + d - RACCORD, RACCORD - .01);
        x.start(t); s.add(x); x.onended = () => { s.delete(x); g.disconnect(); }; t += d - RACCORD; premier = false;
      } };
      suite(); this.minuteur = setInterval(suite, 1000);
    }).catch(e => console.error(e));
  }
  recommencer() { this.t0 = AC.currentTime; }
  position() { return this.joue ? Math.max(0, (AC.currentTime - this.t0) / DUREE) : 0; }
  volume(d) { const g = this.m.gain, t = AC.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(this.silence ? 0 : 1, t + d); }
  muet(o) { this.silence = o; if (this.joue) this.volume(.5); }
  arreter() {
    if (!this.joue) return; this.joue = false; clearInterval(this.minuteur); const { m, s } = this, g = m.gain, t = AC.currentTime; this.m = null;
    g.cancelScheduledValues(t); g.setValueAtTime(g.value, t); g.linearRampToValueAtTime(0, t + .8); setTimeout(() => { s.forEach(x => x.stop()); m.disconnect(); }, 900);
  }
}
// Cinq minutes de vagues, à garder.
export async function fichierMer() { return (await lire('mer-5-minutes.mp3')).blob(); }

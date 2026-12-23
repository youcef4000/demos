// Le disque vivant : le ciel, l'aiguille qui tourne et les étoiles qui sonnent. Utilisé par l'accueil et par le cadeau.
import { calculer, astres, dessiner, rgba, THEMES } from './ciel.js';
import { partition, Boite, DUREE, debloquer } from './musique.js';
import { couronne, toile } from './affiche.js';
import { doux } from './commun.js';

export class Vivant {
  constructor(canvas, o = {}) { this.c = canvas; this.g = canvas.getContext('2d'); this.th = THEMES[o.theme || 'cyano']; this.lang = o.langue || 'fr'; this.o = { accent: '#ff6a3d', marge: 1.24, ...o }; this.revele = o.revele == null ? 1 : o.revele; this.aiguille = o.aiguille !== false; this.base = performance.now(); this.taille(); new ResizeObserver(() => { this.taille(); if (this.ciel) this.couches(); }).observe(canvas); this.visible = true; new IntersectionObserver(e => { this.visible = e[0].isIntersecting; }).observe(canvas); const b = () => { this.trame(); requestAnimationFrame(b); }; requestAnimationFrame(b); }
  taille() { const b = this.c.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1); this.k = k; this.W = Math.max(2, Math.round(b.width * k)); this.H = Math.max(2, Math.round(b.height * k)); this.c.width = this.W; this.c.height = this.H; this.r = Math.min(this.W, this.H) / 2 / this.o.marge; this.sale = true; }
  poser(ciel) { this.ciel = ciel; this.pa = partition(ciel); this.boite && this.boite.arreter(); this.boite = new Boite(this.pa); this.boite.silence = this.silence; this.couches(); }
  aller(t, lat, lon) { this.poser(astres(calculer(t, lat, lon))); }
  couches() {
    const { W, H, r, th } = this, cx = W / 2, cy = H / 2; const f = l => { const c = toile(W, H); dessiner(c.getContext('2d'), this.ciel, { cx, cy, r, th, lignes: l, noms: l && this.o.noms, langue: this.lang, nomMin: 9 * this.k }); return c; };
    this.A = f(0); this.B = f(1); this.C = toile(W, H); couronne(this.C.getContext('2d'), cx, cy, r, th, this.pa, this.lang); this.sale = true;
  }
  // Voyage dans le temps : le ciel tourne pour de vrai entre deux instants.
  voyage(t0, t1, lat, lon, ms = 1700, suivi) {
    if (doux) { this.aller(t1, lat, lon); suivi && suivi(t1); return Promise.resolve(); }
    this.arreter(); const d = performance.now(), jeton = this.jeton = {}; const { th } = this; const T = 86164e3, tours = 1.35, dep = +t1 - tours * T; // on tourne sur les dernières rotations, la date défile à part
    return new Promise(ok => { const pas = () => { if (this.jeton !== jeton) return ok(); const x = Math.min(1, (performance.now() - d) / ms), e = 1 - Math.pow(1 - x, 3); this.enVoyage = true; const g = this.g, cx = this.W / 2, cy = this.H / 2; g.clearRect(0, 0, this.W, this.H); dessiner(g, calculer(new Date(dep + (+t1 - dep) * e), lat, lon, true), { cx, cy, r: this.r, th, lignes: .6 + .4 * e }); couronne(g, cx, cy, this.r, th, null, this.lang); suivi && suivi(new Date(+t0 + (+t1 - +t0) * e)); if (x < 1) requestAnimationFrame(pas); else { this.enVoyage = false; this.aller(t1, lat, lon); ok(); } }; pas(); });
  }
  preparer() { this.fige = true; return debloquer(); } // avant une ouverture : le son est débloqué, l'aiguille attend
  muet(o) { this.silence = o; if (this.boite) this.boite.muet(o); }
  async jouer() { if (!this.boite) return; await this.boite.jouer(); this.fige = false; }
  arreter() { if (this.boite && this.boite.joue) { this.base = performance.now() - this.boite.position() * DUREE * 1000; this.boite.arreter(); } }
  get joue() { return !!(this.boite && this.boite.joue); }
  position() { return this.joue ? this.boite.position() : doux || this.fige ? 0 : (performance.now() - this.base) / 1000 / DUREE; }
  trame() {
    if (!this.ciel || this.enVoyage || !this.visible || !this.A) return; const fige = doux && !this.joue; if (fige && !this.sale) return; this.sale = false;
    const { g, W, H, r, th } = this, cx = W / 2, cy = H / 2, p = this.position(), f = p % 1; g.clearRect(0, 0, W, H); g.drawImage(this.A, 0, 0);
    const rv = this.o.balayage ? Math.min(1, p) : 1; if (this.o.apparition != null) g.globalAlpha = 1;
    if (rv >= 1) g.drawImage(this.B, 0, 0); else { g.save(); g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, r * 1.02, -Math.PI / 2, -Math.PI / 2 - rv * 6.2832, true); g.closePath(); g.clip(); g.drawImage(this.B, 0, 0); g.restore(); }
    g.drawImage(this.C, 0, 0); if (!this.aiguille || fige || this.fige) return;
    const a = -f * 6.2832, sx = Math.sin(a), sy = -Math.cos(a), ac = this.o.accent; // sillage puis aiguille
    if (g.createConicGradient) { const q = g.createConicGradient(a - Math.PI / 2, cx, cy); q.addColorStop(0, rgba(ac, .2)); q.addColorStop(.09, rgba(ac, 0)); q.addColorStop(1, rgba(ac, 0)); g.fillStyle = q; g.beginPath(); g.arc(cx, cy, r, 0, 6.2832); g.fill(); }
    g.lineWidth = Math.max(1.5, r * .006); g.strokeStyle = ac; g.lineCap = 'round'; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + sx * r * 1.04, cy + sy * r * 1.04); g.stroke(); g.fillStyle = ac; g.beginPath(); g.arc(cx, cy, r * .014, 0, 6.2832); g.fill();
    for (const n of this.pa.notes) { let d = (f - n.a) * DUREE; if (d < 0) d += DUREE; if (d > 1.5 || p < n.a) continue; const e = d / 1.5, X = cx + n.x * r, Y = cy + n.y * r; g.lineWidth = Math.max(1, r * .005 * (1 - e)); g.strokeStyle = rgba(ac, (1 - e) * .95); g.beginPath(); g.arc(X, Y, r * (.014 + .075 * Math.sqrt(e) * n.v), 0, 6.2832); g.stroke(); g.fillStyle = rgba(ac, 1 - e); g.beginPath(); g.arc(X, Y, r * .013 * (1 - e * .6), 0, 6.2832); g.fill(); const b = -n.a * 6.2832, k = r * 1.052, L = r * (.022 + .062 * n.v) * (1 + .25 * (1 - e)); g.lineWidth = r * .0105; g.beginPath(); g.moveTo(cx + Math.sin(b) * k, cy - Math.cos(b) * k); g.lineTo(cx + Math.sin(b) * (k + L), cy - Math.cos(b) * (k + L)); g.stroke(); }
  }
}

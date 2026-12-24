// Le tournage : relie le produit, le scénario, le plateau, les lettres et la musique. Sert à l'aperçu comme à l'export.
import { Plateau } from './rendu.js';
import { Lettres, toileMot, chargePolices, estArabe } from './texte.js';
import { STYLES } from './styles.js';
import { monte, etat } from './film.js';
import { cadre, pointsForts, etudeBord, masqueUni, nettoie, affine, applique, masqueIA, recolle, flou } from './detourage.js';
import { palette, dominante, rvbVersOklab } from './couleurs.js';

export const nouvelleToile = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
export async function lisImage(src) { // fichier, blob ou adresse → toile de 2048 px au plus, bien orientée
  let im; if (src instanceof Blob) { try { im = await createImageBitmap(src, { imageOrientation: 'from-image' }); } catch { const u = URL.createObjectURL(src); im = new Image(); im.src = u; await im.decode(); URL.revokeObjectURL(u); } } else { im = new Image(); im.src = src; await im.decode(); }
  const k = Math.min(1, 2048 / Math.max(im.width, im.height)), c = nouvelleToile(im.width * k, im.height * k), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); im.close?.(); return c;
}

/* ——— Photo → produit détouré. mode : auto | simple | ia | entiere ——— */
export async function detoure(photo, { mode = 'auto', base, dit } = {}) {
  const W = photo.width, H = photo.height, px = photo.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data, b = etudeBord(px, W, H); let m, w = W, h = H, methode;
  if (mode === 'entiere') return { toile: photo, methode: 'entiere', entiere: true };
  if (b.type === 'transparent' && mode !== 'ia') { methode = 'transparent'; const k = cadre(px, W, H); return { ...recadre(photo, k), methode, masque: null }; }
  // Masque calculé en taille de travail, puis agrandi et recollé aux contours.
  const T = 900, k = Math.min(1, T / Math.max(W, H)); w = Math.round(W * k); h = Math.round(H * k); const p = nouvelleToile(w, h), x = p.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(photo, 0, 0, w, h); const q = x.getImageData(0, 0, w, h).data;
  const couvre = z => { let s = 0; for (let i = 0; i < z.length; i++) s += z[i]; return s / z.length; };
  if (mode === 'simple' || (mode === 'auto' && b.type === 'uni')) { m = nettoie(masqueUni(q, w, h, b.ecart || 8), w, h); const c = couvre(m); methode = 'uni'; if (mode === 'auto' && (c < .015 || c > .93)) m = null; }
  if (!m) { const r = await masqueIA(photo, w, h, base, dit); m = recolle(nettoie(r.masque, w, h, .12), q, w, h); methode = 'ia'; const c = couvre(m); if (c < .01) { if (mode === 'ia') throw new Error('rien'); return { toile: photo, methode: 'entiere', entiere: true, echec: true }; } }
  const a = affine(q, w, h, m, { rayon: methode === 'ia' ? 7 : 2, eps: methode === 'ia' ? 4e-4 : 1e-3 }); if (methode === 'ia') { const l = flou(a, w, h, 1.7); for (let i = 0; i < a.length; i++) { const t = Math.min(1, Math.max(0, (l[i] - .3) / .42)); a[i] = t * t * (3 - 2 * t); } } /* le contour du réseau tremble : on le lisse */ return compose(photo, a, w, h, methode);
}
export function compose(photo, a, w, h, methode) {
  const W = photo.width, H = photo.height, mc = nouvelleToile(w, h), im = new ImageData(w, h); for (let i = 0; i < a.length; i++) { im.data[4 * i + 3] = Math.round(a[i] * 255); } mc.getContext('2d').putImageData(im, 0, 0);
  const g = nouvelleToile(W, H), gx = g.getContext('2d', { willReadFrequently: true }); gx.imageSmoothingQuality = 'high'; gx.drawImage(mc, 0, 0, W, H); const ga = gx.getImageData(0, 0, W, H).data, A = new Float32Array(W * H); for (let i = 0; i < A.length; i++) A[i] = ga[4 * i + 3] / 255;
  const px = photo.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, W, H).data, o = applique(px, W, H, A), k = cadre(o, W, H, 40); if (!k) throw new Error('vide'); gx.clearRect(0, 0, W, H); gx.putImageData(new ImageData(o, W, H), 0, 0); return { ...recadre(g, k), methode, masque: { a, w, h } };
}
function recadre(c, k) { const o = nouvelleToile(k.w, k.h); o.getContext('2d', { willReadFrequently: true }).drawImage(c, -k.x, -k.y); return { toile: o, cadre: k }; }

export function analyseProduit(toile) {
  const k = Math.min(1, 480 / Math.max(toile.width, toile.height)), c = nouvelleToile(toile.width * k, toile.height * k), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(toile, 0, 0, c.width, c.height); const d = x.getImageData(0, 0, c.width, c.height).data, pal = palette(d, 5); let L = 0, n = 0; for (let i = 0; i < d.length; i += 16) if (d[i + 3] > 200) { L += rvbVersOklab([d[i], d[i + 1], d[i + 2]])[0]; n++; }
  return { palette: pal, dominante: dominante(pal), clarte: n ? L / n : .6, points: pointsForts(d, c.width, c.height, 4) };
}

export class Tournage {
  constructor(toile, base) { this.toile = toile; this.base = base; this.lettres = new Lettres(); this.plateau = new Plateau(toile, { w: 270, h: 480 }); this.film = null; this.photos = []; }
  prends(toile, { forme = 'auto' } = {}) { const pr = this.plateau.produit(toile, { forme }); this.infos = { ...analyseProduit(toile), forme: pr.forme, Hp: pr.Hp, Wp: pr.Wp, large: pr.Wp > 1 }; return this.infos; }
  prendsPhotos(l) { this.photos = l; l.forEach((c, i) => this.plateau.image('photo:' + i, c)); }
  async prepare(sc, w, h) {
    const S = STYLES[sc.style]; this.taille(w, h); await chargePolices(S.titre, S.sous, S.motMonde, { police: 'Archivo', poids: 700, arabe: 'Alexandria' }, { police: 'Archivo', poids: 600, arabe: 'Alexandria' });
    const film = monte(sc, { asp: this.w / this.h, produit: this.infos || { Hp: 1, Wp: .6, forme: 'rond' }, points: this.infos?.points }); if (!this.photos.length) for (const p of film.plans) if (p.type === 'photo') p.type = 'orbite';
    this.plateau.videMots(); for (const m of film.mots) { m.cle = 'mot:' + m.texte + sc.style; m.ar = estArabe(m.texte); m.im = this.plateau.mot(m.cle, () => { const c = toileMot(this.lettres, m.texte, S.motMonde || S.titre); m.lignes = c.lignes; return c; }); }
    this.lettres.cache.clear(); this.lettres.sig = null; this.film = film; return film;
  }
  taille(w, h) { this.w = w; this.h = h; this.plateau.taille(w, h); this.lettres.taille(this.plateau.w, this.plateau.h); }
  dessine(t, { flou = 1 } = {}) { const e = etat(this.film, t, { flou }), T = this.lettres.dessine(this.film.textes, t); this.plateau.rend(e.vues, e.post, T); return e; }
}

// Huit ambiances de tournage. Chacune : couleurs accordées au produit, décors, lumière, lettres, raccords, musique.
import { lch, ecartTeinte, lisible, hexVersLch } from './couleurs.js';

const A = 'Archivo', AL = 'Archivo Large', AS = 'Archivo Serre', AR = 'Alexandria';
const P = (police, poids, o = {}) => ({ police, poids, casse: '', approche: 0, interligne: 1.02, arabe: AR, ...o });
const neutre = d => d.C < .035;

export const STYLES = {
  studio: {
    nom: 'Studio', gel: '#9fb7c9', dit: 'Fond de studio sans couture, lumière douce, reflet au sol.', bpm: 116, energie: .55, musique: 'studio',
    couleurs(d, m, g) { const h = neutre(d) ? [235, 85, 160, 20][g % 4] : (d.H + (g % 3 === 1 ? 180 : 0)) % 360, clair = m > .74; const fond = clair ? lch(.60, .07, h) : lch(.86, .035, h); return { fond, sol: clair ? lch(.55, .07, h) : lch(.83, .035, h), accent: neutre(d) ? lch(.55, .17, 35) : lch(Math.min(.58, d.L), Math.max(.11, d.C), d.H), lum: '#fff6ea' }; },
    decors: [{ decor: 'studio', gloss: .28, rug: .1 }, { decor: 'studio', gloss: .1, rug: .2, socle: [.5, .2] }],
    lum: { dir: [-.7, .9, .8], cle: .74, amb: .42, brill: .5, doux: 1.1 }, contour: .25,
    titre: P(AL, 800, { approche: -.02, interligne: .96 }), sous: P(A, 500), entree: 'masque', raccords: ['cut', 'cut', 'glisse', 'volet'], grain: 0, post: { halo: .3, vig: .18, contr: .12, grain: .025 }, legende: 0
  },
  luxe: {
    nom: 'Luxe', gel: '#c79a4a', dit: 'Pierre noire, filets d’or, contre-jour et mouvements lents.', bpm: 84, energie: .3, musique: 'luxe',
    couleurs(d, m, g) { const froid = !neutre(d) && d.H > 150 && d.H < 330 && g % 2; return { fond: lch(.155, .014, neutre(d) ? 70 : d.H), sol: lch(.15, .01, 70), accent: froid ? lch(.80, .035, 260) : lch(.76, .105, 80), lum: froid ? '#e8eefc' : '#ffe6b8', pierre: lch(.24, .012, 60) }; },
    decors: [{ decor: 'luxe', gloss: .72, rug: .04 }, { decor: 'luxe', gloss: .6, rug: .05, socle: [.42, .15] }, { decor: 'soie', sombre: 1, gloss: 0 }],
    lum: { dir: [-.85, .8, .5], cle: .85, amb: .22, brill: .85, doux: 1 }, contour: .75,
    titre: P('Bodoni Moda', 500, { approche: .01, interligne: 1.02, arabe: 'Reem Kufi' }), sous: P(AL, 400, { approche: .22, casse: 'haut' }), entree: 'espace', raccords: ['fondu', 'fondu', 'fuite', 'cut'], grain: 0, post: { halo: .55, vig: .38, contr: .2, grain: .04, chaud: .015 }, legende: 0
  },
  pop: {
    nom: 'Pop', gel: '#ff7d9c', dit: 'Couleurs franches, formes géantes, coupes sur les temps forts.', bpm: 122, energie: .9, musique: 'pop',
    couleurs(d, m, g) { const c = [160, 215, 125, 180, 60].map(x => (d.H + x) % 360), h = neutre(d) ? [12, 350, 200, 145, 300][g % 5] : c[g % 5]; const fonce = m > .72, L = fonce ? .62 : .80; const ha = ecartTeinte(h, 95) > 45 ? 95 : ecartTeinte(h, 15) > 45 ? 15 : 220; return { fond: lch(L, .15, h), sol: lch(L - .09, .17, h), accent: lch(.88, .17, ha), lum: '#ffffff', pierre: lch(L - .04, .165, h) }; },
    decors: [{ decor: 'pop', motif: 0, socle: [.44, .26], gloss: .1, rug: .25 }, { decor: 'pop', motif: 1, gloss: .12, rug: .25 }, { decor: 'pop', motif: 2, gloss: .1, rug: .25, socle: [.5, .14] }, { decor: 'pop', motif: 3, gloss: .1, rug: .2 }],
    lum: { dir: [-.8, 1, .8], cle: .7, amb: .45, brill: .5, doux: .4 }, contour: .15,
    titre: P('Bagel Fat One', 400, { interligne: .92, approche: -.01 }), sous: P(A, 700), entree: 'frappe', raccords: ['volet', 'fouette', 'zoom', 'cut', 'rideau'], grain: 2, post: { halo: .12, vig: .06, contr: .06, sat: 1.08, grain: .015 }, legende: 0
  },
  nature: {
    nom: 'Nature', gel: '#9db36a', dit: 'Mur clair, ombres de feuillage, pierre et soleil du matin.', bpm: 96, energie: .42, musique: 'nature',
    couleurs(d, m, g) { const h = [82, 70, 110, 55][g % 4], b = m > .8; return { fond: lch(b ? .74 : .88, .03, h), sol: lch(b ? .70 : .84, .04, h - 4), accent: neutre(d) ? lch(.45, .09, 135) : lch(Math.min(.5, d.L), Math.max(.09, Math.min(.16, d.C)), d.H), lum: '#fff0d4', pierre: lch(.9, .02, h) }; },
    decors: [{ decor: 'nature', gobo: 'feuilles', socle: [.5, .16], gloss: .12, rug: .3 }, { decor: 'nature', gobo: 'fenetre', goboE: .36, gloss: .1, rug: .3 }, { decor: 'nature', gobo: 'feuilles', gloss: .1, rug: .3, goboE: .55 }],
    lum: { dir: [-.75, .75, .8], cle: .86, amb: .33, brill: .42, goboF: .85, doux: .8 }, contour: .2,
    titre: P('Young Serif', 400, { approche: -.015, interligne: 1 }), sous: P(A, 500), entree: 'masque', raccords: ['fondu', 'cut', 'glisse', 'fuite'], grain: 0, post: { halo: .3, vig: .16, contr: .08, grain: .03, chaud: .01 }, legende: 0
  },
  neon: {
    nom: 'Néon', gel: '#ff2e88', dit: 'Nuit, tubes lumineux, sol mouillé et synthés.', bpm: 104, energie: .75, musique: 'neon',
    couleurs(d, m, g) { const p = [[350, 215], [215, 330], [45, 300], [150, 265], [20, 200]], [a, b] = p[neutre(d) ? g % 5 : (Math.round(d.H / 72) + g) % 5]; return { fond: lch(.19, .045, 285), sol: lch(.15, .03, 285), accent: lch(.66, .25, a), lum: lch(.80, .15, b), pierre: lch(.2, .03, 285), c1: lch(.80, .15, b), c2: lch(.66, .25, a) }; },
    decors: [{ decor: 'neon', motif: 0, gloss: .9, rug: .03 }, { decor: 'neon', motif: 1, gloss: .9, rug: .03 }, { decor: 'neon', motif: 2, gloss: .9, rug: .03 }],
    lum: { dir: [-.5, .7, .8], cle: .45, amb: .3, brill: .85, teinte: .1 }, contour: 1.35,
    titre: P('Unbounded', 700, { approche: -.02, interligne: 1.02 }), sous: P(AL, 500), motMonde: P('Tilt Neon', 400), entree: 'neon', raccords: ['fouette', 'zoom', 'flash', 'cut'], grain: 0, post: { halo: .5, vig: .3, contr: .14, sat: 1.08, grain: .045, aber: .012 }, legende: 0
  },
  zellige: {
    nom: 'Zellige', gel: '#2fa5a3', dit: 'Arche, mosaïque émaillée, lumière dorée, derbouka et cordes.', bpm: 100, energie: .6, musique: 'zellige',
    couleurs(d, m, g) { const h = [198, 258, 158, 32][(g + (ecartTeinte(d.H, 198) < 40 ? 1 : 0)) % 4]; return { fond: lch(h === 32 ? .45 : .43, h === 258 ? .15 : .085, h), sol: lch(.80, .06, 72), accent: lch(.76, .14, 78), lum: '#ffe0ac', pierre: lch(.85, .045, 75) }; },
    decors: [{ decor: 'zellige', ech: 3.1, rayon: .82, gloss: .3, rug: .1 }, { decor: 'zellige', ech: 2.5, rayon: .82, gobo: 'lanterne', goboE: .8, gloss: .25, rug: .12, socle: [.46, .15] }],
    lum: { dir: [-.7, .8, .8], cle: .85, amb: .34, brill: .55, goboF: .6, doux: .9 }, contour: .45,
    titre: P('Reem Kufi', 600, { interligne: 1.05, arabe: 'Reem Kufi' }), sous: P(A, 500), entree: 'masque', raccords: ['iris', 'cut', 'fouette', 'fondu'], grain: 0, post: { halo: .34, vig: .26, contr: .14, sat: 1.05, grain: .03, chaud: .012 }, legende: 1
  },
  dunes: {
    nom: 'Dunes', gel: '#e59a55', dit: 'Sable ondulé, soleil bas, grands espaces.', bpm: 92, energie: .4, musique: 'dunes',
    couleurs(d, m, g) { const h = [58, 35, 20, 250][g % 4]; return { fond: h === 250 ? lch(.68, .07, 255) : lch(.80, .09, h), sol: lch(.75, .10, 66), accent: '#fff1d2', lum: lch(.90, .08, 72), pierre: lch(.8, .06, 66) }; },
    decors: [{ decor: 'sable', soleil: [-.17, .27, .075] }, { decor: 'sable', soleil: [.2, .16, .11] }],
    lum: { dir: [.8, .52, .5], cle: .95, amb: .34, brill: .42, doux: .6, teinte: .35 }, contour: .55,
    titre: P('Marcellus', 400, { approche: .02, interligne: 1.04, arabe: 'Reem Kufi' }), sous: P(AL, 500, { approche: .06 }), entree: 'espace', raccords: ['fondu', 'fuite', 'cut', 'fondu'], grain: 5, post: { halo: .42, vig: .2, contr: .12, grain: .035, chaud: .02 }, legende: 0
  },
  fraicheur: {
    nom: 'Fraîcheur', gel: '#58b9d6', dit: 'Eau, ondes et gouttelettes sur le produit.', bpm: 110, energie: .65, musique: 'fraicheur',
    couleurs(d, m, g) { const h = neutre(d) || g % 3 !== 2 ? 222 : d.H; return { fond: lch(.83, .075, h), sol: lch(.62, .11, h === 222 ? 212 : h), accent: neutre(d) ? lch(.5, .15, 245) : lch(Math.min(.55, d.L), Math.max(.13, d.C), d.H), lum: '#fff4de', pierre: lch(.8, .05, h) }; },
    decors: [{ decor: 'eau', gloss: .95, rug: .01 }, { decor: 'soie', gloss: 0 }],
    lum: { dir: [-.5, .85, .75], cle: .68, amb: .46, brill: .7, doux: 1 }, contour: .4, gouttes: .85,
    titre: P(AL, 900, { approche: -.025, interligne: .94 }), sous: P(A, 600), entree: 'masque', raccords: ['zoom', 'cut', 'glisse', 'flash'], grain: 4, post: { halo: .34, vig: .12, contr: .1, sat: 1.06, grain: .02 }, legende: 0
  },
  promo: {
    nom: 'Promo', gel: '#ff5a1f', dit: 'Grand format, prix en vedette, énergie maximale.', bpm: 128, energie: 1, musique: 'promo',
    couleurs(d, m, g) { const h = [28, 145, 262, 350][(g + (!neutre(d) && ecartTeinte(d.H, 28) < 35 ? 1 : 0)) % 4]; return { fond: lch(.60, .22, h), sol: lch(.53, .20, h), accent: lch(.90, .17, 98), lum: '#ffffff', pierre: lch(.90, .17, 98) }; },
    decors: [{ decor: 'pop', motif: 1, gloss: .15, rug: .2, socle: [.46, .2] }, { decor: 'pop', motif: 0, gloss: .15, rug: .2 }, { decor: 'pop', motif: 3, gloss: .12, rug: .2 }],
    lum: { dir: [-.6, 1, .9], cle: .72, amb: .46, brill: .55, doux: .4 }, contour: .2,
    titre: P(AS, 900, { casse: 'haut', approche: -.01, interligne: .88 }), sous: P(A, 700), entree: 'frappe', raccords: ['zoom', 'fouette', 'volet', 'flash', 'rideau'], grain: 2, post: { halo: .14, vig: .08, contr: .08, sat: 1.1, grain: .012 }, legende: 0
  }
};
export const CLES = Object.keys(STYLES);

/* Palette finale : couleurs du style, puis celles demandées (idée écrite ou vidéo modèle), puis lisibilité et séparation du produit. */
export function paletteFilm(style, dom, clarte, graine = 0, voulues = []) {
  const S = STYLES[style], p = { ...S.couleurs(dom, clarte, graine) };
  if (voulues.length) {
    const sombre = hexVersLch(p.fond)[0] < .3, [L, C, H] = hexVersLch(voulues[0]);
    const f = sombre ? lch(Math.min(L, .24), Math.min(C, .07), H) : lch(L, C, H); p.fond = f; const l = hexVersLch(f)[0]; p.sol = lch(l > .5 ? l - .06 : l + .02, hexVersLch(f)[1] * 1.05, H); if (!['luxe', 'neon'].includes(style)) p.pierre = lch(Math.max(.12, l - .03), C, H);
    if (style === 'neon') { p.accent = lch(Math.max(.62, L), Math.max(.2, C), H); p.c2 = p.accent; }
    if (voulues[1]) { const [L2, C2, H2] = hexVersLch(voulues[1]); p.accent = sombre ? lch(Math.max(.66, L2), C2, H2) : voulues[1]; if (style === 'neon') { p.lum = lch(.8, Math.max(.12, C2), H2); p.c1 = p.lum; } }
  }
  // Le produit ne doit pas se fondre dans le fond.
  if (!voulues.length && !['luxe', 'neon', 'zellige', 'dunes'].includes(style)) { const [L, C, H] = hexVersLch(p.fond); if (Math.abs(L - clarte) < .13 && (ecartTeinte(H, dom.H) < 45 || dom.C < .04)) { const n = clarte > .6 ? L - .2 : L + .1; p.fond = lch(n, C, H); p.sol = lch(n - .05, C, H); p.pierre = p.pierre && lch(n - .02, C, H); } }
  p.encre = lisible(p.fond, style === 'pop' || style === 'promo' ? undefined : p.accent, 4.5); p.encre2 = lisible(p.fond, undefined, 4.5);
  if (style === 'neon') { const h = hexVersLch(p.accent)[2]; p.encre = lch(.95, .045, h); p.encre2 = lch(.93, .02, h); }
  p.surAccent = lisible(p.accent, p.fond, 4.5); { const [a, b, c] = hexVersLch(p.accent), [d, e, f] = hexVersLch(p.fond), k = Math.PI / 180, dist = Math.hypot(a - d, b * Math.cos(c * k) - e * Math.cos(f * k), b * Math.sin(c * k) - e * Math.sin(f * k)); if (dist < .13) { p.accent = lch(d > .55 ? d - .34 : d + .34, Math.max(.06, b), c); p.surAccent = lisible(p.accent, p.fond, 4.5); } }
  return p;
}

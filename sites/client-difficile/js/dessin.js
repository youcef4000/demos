// Les clients sont des bulles : la forme dit l'humeur, la couleur dit la famille. Tout est dessiné ici, sans image.
import { parId } from './scenarios.js';

export const COULEURS = { verite: ['#FFCB2E', '#12382C'], promesses: ['#C3E05A', '#12382C'], secrets: ['#12382C', '#FFE9EC'], manipulation: ['#E4371F', '#FFE9EC'], cadre: ['#B9A5F4', '#12382C'], relais: ['#86BDF0', '#12382C'] };
const f = (n) => Math.round(n * 10) / 10;
// Un contour fermé et lisse qui passe par les points donnés
const lisse = (p) => { const n = p.length, m = p.map((a, i) => { const b = p[(i + 1) % n]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; }); return `M${f(m[n - 1][0])} ${f(m[n - 1][1])}${p.map((a, i) => `Q${f(a[0])} ${f(a[1])} ${f(m[i][0])} ${f(m[i][1])}`).join('')}Z`; };
const tour = (n, r, cx = 60, cy = 54) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * Math.PI - Math.PI / 2, k = r(i, a); return [cx + Math.cos(a) * k * 1.08, cy + Math.sin(a) * k]; });
const droit = (p) => `M${p.map((a) => a.map(f).join(' ')).join('L')}Z`;
const boite = (x, y, l, h, r) => `M${x + r} ${y}h${l - 2 * r}a${r} ${r} 0 0 1 ${r} ${r}v${h - 2 * r}a${r} ${r} 0 0 1 ${-r} ${r}h${-(l - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${-r}v${-(h - 2 * r)}a${r} ${r} 0 0 1 ${r} ${-r}Z`;
const queue = 'M34 82 24 110 58 90Z';

// corps : tracés pleins ; yeux : [x, y, rayon x, rayon y, regard x, regard y] ; paupière : ce qui coupe l'œil
const FORMES = {
  polie: { corps: [boite(14, 16, 92, 76, 34), queue], yeux: [[44, 52, 9, 11, 1, 1], [76, 52, 9, 11, 1, 1]] },
  presse: { corps: ['M34 20h72q9 0 6 9L98 82q-3 9-12 9H16q-9 0-6-9L22 29q3-9 12-9Z', 'M58 86 70 112 84 86Z'], yeux: [[56, 52, 9, 11, 4, 0], [84, 52, 9, 11, 4, 0]], traits: ['M0 40h12', 'M-6 56h14', 'M-4 72h9'] },
  insistant: { corps: [boite(22, 24, 84, 68, 20), 'M42 84 36 112 66 90Z'], echo: [boite(14, 16, 84, 68, 20), boite(6, 8, 84, 68, 20)], yeux: [[50, 58, 11, 13, 0, 0], [80, 58, 11, 13, 0, 0]] },
  ruse: { corps: [lisse([[10, 50], [18, 22], [50, 18], [84, 14], [110, 34], [112, 66], [88, 88], [52, 86], [20, 84]]), 'M84 78Q104 92 92 114Q80 104 62 86Z'], yeux: [[44, 52, 11, 11, 5, 1], [78, 50, 11, 11, 5, 1]], paupieres: [0.52, 0, 0] },
  mefiant: { corps: [boite(24, 6, 74, 88, 26), 'M40 86 30 112 62 92Z'], yeux: [[47, 48, 10, 12, -3, 0], [77, 48, 10, 12, -3, 0]], paupieres: [0.62, 0, 0, 0.18] },
  agressif: { corps: [droit([[12, 34], [26, 14], [38, 30], [52, 10], [64, 28], [80, 8], [90, 28], [108, 18], [108, 86], [12, 86]]), 'M70 80 88 112 96 80Z'], yeux: [[44, 56, 11, 12, 1, 2], [78, 56, 11, 12, -1, 2]], paupieres: [0.4, 14, -14] },
  colere: { corps: [droit(tour(26, (i) => (i % 2 ? 37 : 53)))], yeux: [[44, 56, 11, 12, 2, 1], [76, 56, 11, 12, -2, 1]], paupieres: [0.46, 20, -20] },
  joueur: { corps: [`${tour(9, () => 34).map(([x, y]) => `M${f(x - 17)} ${f(y)}a17 17 0 1 0 34 0a17 17 0 1 0 -34 0Z`).join('')}M24 54a36 34 0 1 0 72 0a36 34 0 1 0 -72 0Z`, 'M34 84 20 110 54 94Z'], yeux: [[46, 52, 9, 11, 1, 0]], clin: [66, 53] },
  inquiet: { corps: [lisse(tour(32, (i) => 39 + (i % 2 ? 6 : -4))), 'M46 86 42 110 66 88Z'], yeux: [[48, 54, 7, 8, 0, -2], [74, 54, 7, 8, 0, -2]], sourcils: ['M38 42 50 36', 'M84 42 72 36'] },
  perdue: { corps: [lisse([[14, 40], [26, 12], [62, 20], [96, 10], [108, 46], [100, 82], [66, 78], [34, 92], [10, 70]]), 'M31 100a7 7 0 1 0 14 0a7 7 0 1 0 -14 0Z', 'M22 114a4 4 0 1 0 8 0a4 4 0 1 0 -8 0Z'], yeux: [[44, 48, 12, 13, -4, -3], [78, 46, 7, 8, 2, 3]] },
  triste: { corps: ['M60 8C78 22 104 44 104 68C104 88 84 96 60 96C36 96 16 88 16 68C16 44 42 22 60 8Z', 'M44 90 40 114 66 92Z'], yeux: [[45, 64, 9, 10, 0, 3], [75, 64, 9, 10, 0, 3]], paupieres: [0.5, -16, 16] },
};
let numero = 0;
// Un client, en SVG. « titre » : à donner seulement quand l'image porte un sens que le texte voisin ne dit pas.
export function dessiner(id, { titre = '', classe = '' } = {}) {
  const s = parId(id), d = FORMES[s.humeur], [fond, encre] = COULEURS[s.famille], k = `c${(numero += 1)}`;
  const oeil = ([x, y, a, b, u, v], i) => {
    const [part = 0, gauche = 0, droite = 0, autre] = d.paupieres || [], coupe = i && autre !== undefined ? autre : part, angle = i ? droite : gauche;
    const bas = f(y - b + 2 * b * coupe), tourne = `transform="rotate(${angle} ${x} ${y})"`;
    // La paupière ne se peint pas : on découpe l'œil, et la couleur du corps passe derrière.
    return `<clipPath id="${k}${i}"><ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}"/></clipPath>${coupe ? `<clipPath id="${k}p${i}"><rect x="${x - 26}" y="${bas}" width="52" height="60" ${tourne}/></clipPath>` : ''}<g class="oeil" style="transform-origin:${x}px ${y}px"><g${coupe ? ` clip-path="url(#${k}p${i})"` : ''}><ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="#fff"/><g clip-path="url(#${k}${i})"><circle class="pupille" cx="${x + u}" cy="${y + v}" r="${f(Math.min(a, b) * 0.52)}" fill="#12382C"/></g></g></g>`;
  };
  return `<svg class="client ${s.humeur} ${classe}" viewBox="-8 -2 130 122" ${titre ? `role="img" aria-label="${titre}"` : 'aria-hidden="true"'}><g class="corps">${(d.echo || []).map((p, i) => `<path d="${p}" fill="none" stroke="${encre === '#12382C' && fond !== '#12382C' ? '#12382C' : fond}" stroke-width="2.5" opacity="${0.75 - i * 0.35}"/>`).reverse().join('')}${(d.traits || []).map((p) => `<path d="${p}" stroke="#12382C" stroke-width="4" stroke-linecap="round"/>`).join('')}${d.corps.map((p) => `<path d="${p}" fill="${fond}"/>`).join('')}</g><g class="yeux">${d.yeux.map(oeil).join('')}${d.clin ? `<path d="M${d.clin[0]} ${d.clin[1]}q9 -9 18 0" fill="none" stroke="${encre}" stroke-width="4.5" stroke-linecap="round"/>` : ''}${(d.sourcils || []).map((p) => `<path d="${p}" stroke="${encre}" stroke-width="4" stroke-linecap="round"/>`).join('')}</g></svg>`;
}

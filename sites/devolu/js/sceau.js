// Le sceau de Dévolu : deux D dos à dos (celui qui cède, celui qui reçoit), séparés par un V de lumière,
// et l'accent du É taillé comme une pierre. Les gravures sont des guillochis calculés, comme sur un cadran de montre.
// Le même calcul donne à chaque pièce et à chaque membre un cachet qui n'appartient qu'à lui.

const n1 = (v) => (Math.round(v * 10) / 10).toString();

/** Une courbe fermée r(θ), lissée par ses milieux. */
function courbe(r, pas = 180) {
  const p = [];
  for (let i = 0; i < pas; i++) {
    const t = (i / pas) * Math.PI * 2;
    const q = r(t);
    p.push([q * Math.sin(t), -q * Math.cos(t)]);
  }
  const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let s = m(p[pas - 1], p[0]);
  let d = `M${n1(s[0])} ${n1(s[1])}`;
  for (let i = 0; i < pas; i++) {
    const e = m(p[i], p[(i + 1) % pas]);
    d += `Q${n1(p[i][0])} ${n1(p[i][1])} ${n1(e[0])} ${n1(e[1])}`;
  }
  return d + 'Z';
}

/** Une bande de guillochis : `brins` courbes ondulées et décalées, qui se croisent en dentelle. */
export function bande({ rayon, relief, lobes, brins, second = 0 }) {
  let d = '';
  for (let k = 0; k < brins; k++) {
    const f = (k / brins) * Math.PI * 2;
    d += courbe((t) => rayon + relief * Math.sin(lobes * t + f) * (1 + second * Math.cos(lobes * t * 2 - f)), Math.max(96, lobes * 12));
  }
  return d;
}

const BANDES = [
  { rayon: 60, relief: 15, lobes: 12, brins: 14 },
  { rayon: 34, relief: 11, lobes: 8, brins: 10, second: 0.25 },
  { rayon: 12, relief: 9, lobes: 6, brins: 6 },
];

const perles = (rayon, nombre, taille) =>
  Array.from({ length: nombre }, (_, i) => {
    const t = (i / nombre) * Math.PI * 2;
    return `<circle cx="${n1(rayon * Math.sin(t))}" cy="${n1(-rayon * Math.cos(t))}" r="${taille}"/>`;
  }).join('');

// Contours des deux battants : un disque de rayon R, ouvert en V vers le haut.
function battant(R, haut, bas, sens) {
  const yh = -Math.sqrt(R * R - haut * haut);
  const yb = Math.sqrt(R * R - bas * bas);
  return `M${n1(sens * haut)} ${n1(yh)}A${R} ${R} 0 0 ${sens > 0 ? 1 : 0} ${n1(sens * bas)} ${n1(yb)}Z`;
}

/** L'accent du É, taillé en pierre : table, couronne, pavillon. */
export function pierre(x, y, s = 1, angle = 32) {
  return `<g class="pierre" transform="translate(${x} ${y}) rotate(${angle}) scale(${s})">
<path class="pierre-f" d="M0-13L5-5L4 6L0 13L-4 6L-5-5Z"/>
<path class="pierre-t" d="M0-13V-6M5-5L0-6L-5-5M0-6L2.4 3L0 13L-2.4 3ZM4 6L2.4 3H-2.4L-4 6" fill="none"/></g>`;
}

let compteur = 0;

/**
 * Le sceau. `grave` : version gravée (à partir de 72 px), sinon version pleine pour les petites tailles.
 * `anneau` : grènetis autour. Les deux battants portent les classes `battant-g` et `battant-d`, pour s'ouvrir.
 */
export function sceau({ grave = true, anneau = grave, classe = '', titre = 'Dévolu' } = {}) {
  const u = `s${++compteur}`;
  const R = anneau ? 78 : 96;
  const [haut, bas] = grave ? [0.235, 0.03] : [0.3, 0.05];
  const g = battant(R, R * haut, R * bas, -1);
  const d = battant(R, R * haut, R * bas, 1);
  const trait = grave ? 7 : R * 0.2;
  const motif = grave ? BANDES.map((b) => `<path d="${bande({ ...b, rayon: b.rayon * R / 78, relief: b.relief * R / 78 })}"/>`).join('') : '';
  const moitie = (id, contour, nom) => `<g class="${nom}"><clipPath id="${u}${id}"><path d="${contour}"/></clipPath><g clip-path="url(#${u}${id})">
<path class="sceau-fond" d="${contour}"/>${grave ? `<g class="gravure" fill="none" stroke="currentColor" stroke-width=".42">${motif}</g>` : ''}
<path d="${contour}" fill="none" stroke="currentColor" stroke-width="${trait * 2}"/>${grave ? `<path d="${contour}" fill="none" stroke="var(--sceau-creux,#1b1015)" stroke-width="${trait * 2 - 9}" opacity=".55"/><path d="${contour}" fill="none" stroke="currentColor" stroke-width="3"/>` : ''}</g></g>`;
  return `<svg class="sceau ${classe}" viewBox="-100 -100 200 200" role="img" aria-label="${titre}">
${anneau ? `<g class="anneau" fill="none" stroke="currentColor"><circle r="98" stroke-width="1.6"/><circle r="85" stroke-width=".7"/></g><g class="perles" fill="currentColor">${perles(91.4, 84, 1.7)}</g>` : ''}
${moitie('g', g, 'battant-g')}${moitie('d', d, 'battant-d')}
${pierre(0, anneau ? -61 : -66, anneau ? 1.02 : 1.9)}</svg>`;
}

// Lettres du nom, retaillées à partir d'Antic Didone (licence OFL) ; l'accent est la pierre du sceau.
const LETTRES = [
  ['M0 -685 1 -700H245Q380 -700 462 -622Q543 -543 543 -366Q543 -191 486 -104Q436 -28 330 -8Q283 0 220 0H201L0 1L1 -13L53 -20Q63 -21 65 -33V-665Q63 -678 53 -679ZM240 -685H133V-15H215Q263 -15 296 -20Q330 -26 366 -46Q403 -67 424 -103Q475 -188 475 -361Q475 -541 404 -616Q339 -685 240 -685Z', 0],
  ['M0 -685 1 -700H429L428 -697L441 -556L421 -548L405 -680H133V-357H372Q377 -356 381 -360Q385 -363 385 -369L389 -438L405 -440V-269Q404 -269 390 -268L386 -337H133V-20H432L451 -180L470 -175L455 0H201L0 1L1 -13L53 -20Q63 -21 65 -33V-666Q63 -678 53 -679Z', 780],
  ['M637 -700Q637 -699 638 -685L575 -679L355 0H289L61 -674Q58 -678 53 -679L1 -684Q0 -690 0 -699L200 -700Q200 -699 201 -685L127 -678L348 -19L542 -654L543 -663Q543 -675 534 -676L443 -684Q442 -690 442 -699Z', 1430],
  ['M0 -348Q0 -513 84 -611Q169 -709 295 -709Q590 -709 590 -348Q590 -182 506 -86Q422 9 295 9Q0 9 0 -348ZM68 -350Q68 -11 295 -11Q393 -11 458 -101Q522 -191 522 -350Q522 -689 295 -689Q198 -689 133 -598Q68 -507 68 -350Z', 2210],
  ['M201 -700Q201 -699 202 -685L133 -679V-20H409L429 -180L448 -175L433 0H201L0 1L1 -13L53 -20Q63 -21 65 -33V-666Q63 -678 53 -679L1 -684L0 -699Z', 3040],
  ['M200 -700Q200 -699 201 -685L133 -679V-301Q133 -127 194 -70Q223 -42 253 -32Q283 -21 324 -21Q364 -21 397 -32Q430 -43 461 -72Q527 -132 527 -301V-663Q525 -676 515 -677L443 -684Q442 -690 442 -699L632 -700Q632 -699 633 -685L550 -676V-300Q550 4 323 4Q268 4 226 -8Q185 -19 146 -50Q65 -113 65 -300V-666Q61 -678 53 -679L1 -684Q0 -690 0 -699Z', 3690],
];

export function mot({ classe = '' } = {}) {
  return `<svg class="mot ${classe}" viewBox="0 -1010 4323 1030" role="img" aria-label="Dévolu">${LETTRES.map(([d, x], i) => `<path class="lettre" d="${d}" transform="translate(${x} 0)" fill="currentColor" data-l="${i}"/>`).join('')}${pierre(1036, -868, 10.4, 38)}</svg>`;
}

/** Nombre pseudo-aléatoire stable à partir d'un texte. */
export function graine(texte) {
  let h = 2166136261;
  for (const c of String(texte)) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

/** Le cachet d'une pièce ou d'un membre : un guillochis unique, tiré de son numéro. */
export function cachet(texte, { classe = '' } = {}) {
  const a = graine(texte);
  const e = (min, max) => min + Math.floor(a() * (max - min + 1));
  const bandes = [
    { rayon: e(68, 74), relief: e(12, 18), lobes: e(9, 22), brins: e(8, 13) },
    { rayon: e(38, 46), relief: e(9, 15), lobes: e(5, 14), brins: e(6, 10), second: a() * 0.4 },
    { rayon: e(12, 18), relief: e(6, 10), lobes: e(3, 8), brins: e(4, 6) },
  ];
  return `<svg class="cachet ${classe}" viewBox="-100 -100 200 200" aria-hidden="true"><g fill="none" stroke="currentColor"><circle r="97" stroke-width="1.6"/><g stroke-width=".7">${bandes.map((b) => `<path d="${bande(b)}"/>`).join('')}</g></g></svg>`;
}

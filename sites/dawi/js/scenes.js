// Les natures mortes de Dawi : du papier découpé, dessiné ici. Ce sont des illustrations, pas des créations de l'IA.
// Une seule lumière, à gauche. Elle bouge avec --l (de -1 à 1) : les ombres au sol la suivent.
let n = 0;
const T = (x, y, s, t, c = '#4A0C1C', w = 700) => `<text x="${x}" y="${y}" text-anchor="middle" font-size="${s}" font-weight="${w}" fill="${c}" letter-spacing=".5">${t}</text>`;
const OBJETS = {
  flacon: { s: '<path d="M-34 0H34Q50 0 50-16V-128Q50-150 28-152V-166H24V-190H13V-222Q13-240 0-240T-13-222V-190H-24V-166H-28V-152Q-50-150-50-128V-16Q-50 0-34 0Z"/>', c: '#C24A63', d: '<path d="M-24-190H24V-166H-24Z" fill="#26090F"/><path d="M-13-190V-222Q-13-240 0-240T13-222V-190Z" fill="#3B141C"/><path d="M-36-112H36V-34H-36Z" fill="#FFF6F2"/>' + T(0, -76, 13, 'NOUARA') + '<path d="M-18-62H18M-12-52H12" stroke="#C24A63" stroke-width="2.500"/>' },
  miel: { s: '<path d="M-60 0-74-20V-104L-60-126V-152Q-60-158-54-158H54Q60-158 60-152V-126L74-104V-20L60 0Z"/>', c: '#E8A21B', d: '<path d="M-60-126V-152Q-60-158-54-158H54Q60-158 60-152V-126Z" fill="#FFF6F2"/><path d="M-60-134H60" stroke="#E3C9C4" stroke-width="2"/><path d="M0-108 34-88V-46L0-26-34-46V-88Z" fill="#FFF6F2"/>' + T(0, -68, 14, 'TAZLA') + T(0, -52, 9, '250 G', '#9A6A0B', 600) },
  lampe: { s: '<path d="M-44 0C-72-26-68-92-22-108H-6V-130H-94L-58-236H58L94-130H6V-108H22C68-92 72-26 44 0Z"/>', c: '#6F7B3F', d: '<path d="M-58-236H58L94-130H-94Z" fill="#FFF1BF"/><path d="M-40-236-64-130M-20-236-32-130M0-236V-130M20-236 32-130M40-236 64-130" stroke="#EBCF78" stroke-width="2.500"/><path d="M-6-130H6V-108H-6Z" fill="#26090F"/>' },
  coffret: { s: '<path d="M-96 0V-92H96V0Z"/>', c: '#F5D5DA', d: '<path d="M-96-92H96V-80H-96Z" fill="#E6B4BD"/><path d="M-13-92H13V0H-13Z" fill="#F8E78F"/>', a: '<path d="M-84-92-70-130-46-108-26-146-2-112 22-150 40-110 66-134 84-92Z" fill="#fff"/><path d="M-60-92-44-116-20-96 4-124 26-96 52-116 66-92Z" fill="#F3E4E4"/><path d="M104-6 150-128 176-118 130 4Z" fill="#E6B4BD"/>' },
  theiere: { s: '<path d="M-66 0C-104-36-88-110-40-130C-38-156-18-164-8-166L0-196 8-166C18-164 38-156 40-130C70-118 88-86 90-56C112-66 104-122 138-146L150-132C130-112 134-34 80-18Q74-8 66 0Z"/><path d="M-62-108C-150-128-146-18-78-30" fill="none" stroke-width="13" stroke-linecap="round"/>', c: '#D9DEDC', d: '<path d="M-42-130H42" stroke="#9FAEAA" stroke-width="4"/><path d="M-84-66Q0-46 86-66M-82-52Q0-32 84-52" fill="none" stroke="#9FAEAA" stroke-width="2.500"/><path d="M0-100 14-84 0-68-14-84Z" fill="none" stroke="#9FAEAA" stroke-width="2.500"/>' },
  sac: { s: '<path d="M-86 0Q-102 0-99-18L-84-112Q-82-126-68-126H68Q82-126 84-112L99-18Q102 0 86 0Z"/><path d="M-46-124C-46-214 46-214 46-124" fill="none" stroke-width="11"/>', c: '#1E5A50', d: '<path d="M-80-126H80L72-66Q66-46 0-46T-72-66Z" fill="#2A7467"/><path d="M-11-60H11V-32H-11Z" fill="#F8E78F"/>' },
  bougie: { s: '<path d="M-46-8V-96H46V-8Q46 0 38 0H-38Q-46 0-46-8Z"/>', c: '#FFF6F2', d: '<path d="M-46-96H46V-84H-46Z" fill="#EAD3D0"/><path d="M-26-62H26V-26H-26Z" fill="#6A1228"/>' + T(0, -40, 11, 'DAR', '#FFF6F2'), a: '<path d="M0-96V-108" stroke="#26090F" stroke-width="3"/><path d="M0-146C14-126 12-108 0-106C-12-108-14-126 0-146Z" fill="#F2B51D"/><path d="M0-128C6-118 5-110 0-109C-5-110-6-118 0-128Z" fill="#FFF6D8"/>' },
};
export const objet = (nom, x, y, k = 1, ombre = '#26090F') => {
  const o = OBJETS[nom], id = `s${++n}`;
  return `<g transform="translate(${x} ${y}) scale(${k})"><g class="ombre" fill="${ombre}" stroke="${ombre}" stroke-width="0">${o.s}</g>${o.a || ''}<clipPath id="${id}">${o.s}</clipPath><g fill="${o.c}" stroke="${o.c}" stroke-width="0">${o.s}</g><g clip-path="url(#${id})">${o.d}<path d="M22-260H190V10H22Q34-120 22-260Z" fill="#4A0C1C" opacity=".17"/><path d="M-200-260H-38Q-46-120-40 10H-200Z" fill="#fff" opacity=".2"/></g></g>`;
};
const socle = (x, y, w, h, c) => `<path d="M${x - w / 2} ${y}H${x + w / 2}V${y + h}H${x - w / 2}Z" fill="${c}"/><path d="M${x + w * 0.16} ${y}H${x + w / 2}V${y + h}H${x + w * 0.16}Z" fill="#4A0C1C" opacity=".13"/>`;
const vitre = (x, y, c, k = 1) => `<g class="vitre" transform="translate(${x} ${y}) scale(${k})" fill="${c}"><path d="M0 0H92L142 150H50ZM106 0H198L248 150H156ZM55 164H147L197 314H105ZM161 164H253L303 314H211Z"/></g>`;
export const svg = (vb, corps, plus = '') => `<svg viewBox="${vb}" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false" ${plus}>${corps}</svg>`;

/* ── La grande table de l'accueil ── */
export const TABLE = svg('0 0 1600 640', `<path d="M0 0H1600V640H0Z" fill="#6A1228"/>${vitre(150, 34, '#7E1D36', 1.25)}${vitre(960, 20, '#7E1D36', 1.35)}<path d="M0 456H1600V640H0Z" fill="#560D1F"/>
${socle(236, 436, 270, 130, '#F8E78F')}${objet('coffret', 226, 436, 1.12)}${objet('theiere', 478, 540, 1.06)}${socle(742, 356, 190, 210, '#F5D5DA')}${objet('flacon', 742, 356, 1.2)}${objet('bougie', 912, 556, 0.98)}${socle(1100, 446, 220, 120, '#C24A63')}${objet('miel', 1100, 446, 1.2)}${objet('sac', 1292, 566, 1.02)}${socle(1486, 400, 170, 166, '#F8E78F')}${objet('lampe', 1486, 400, 1)}`);

/* ── La fin de page ── */
export const FIN = svg('0 0 1600 760', `<path d="M0 0H1600V760H0Z" fill="#F5D5DA"/>${vitre(930, 10, '#F9E3E6', 1.7)}<path d="M0 640H1600V760H0Z" fill="#EDBFC7"/>${socle(1290, 560, 320, 130, '#F8E78F')}${objet('coffret', 1280, 560, 1.36)}${objet('flacon', 1280, 436, 1.02)}${objet('sac', 960, 702, 1.24)}${objet('bougie', 1524, 712, 1.1)}`, 'class="decor"').replace('xMidYMax', 'xMaxYMax');

/* ── Une scène par recette : le même produit, un autre regard ── */
const F = (mur, sol, h, corps, vb = '0 0 300 400') => svg(vb, `<path d="M-200-200H500V600H-200Z" fill="${mur}"/><path d="M-200 ${h}H500V600H-200Z" fill="${sol}"/>${corps}`);
const main = (x, y, r = 0, c = '#E8B79A') => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-30 190V60Q-34 34-22 8L-14-34Q-10-48 0-44T8-28L4 4 14-52Q18-64 28-60T35-46L28 6 40-38Q45-49 54-45T59-31L48 14 58-14Q64-24 72-19T75-6L60 52Q52 76 44 90V190Z" fill="${c}"/><path d="M-34 110H48V200H-34Z" fill="#26090F"/></g>`;
const SCENES = {
  'video-deballage': () => F('#F5D5DA', '#EDBFC7', 270, objet('coffret', 140, 322, 1.05) + objet('flacon', 140, 226, 0.62) + main(34, 306, 38) + `<g transform="translate(300 0) scale(-1 1)">${main(46, 316, 36)}</g>`),
  'video-main': () => F('#F8E78F', '#F1DA6B', 330, `<g transform="translate(150 268) rotate(-7)">${objet('flacon', 0, 0, 1.02)}</g>` + main(140, 262, -4)),
  'video-ugc': () => F('#CFE0DA', '#B4CDC5', 262, vitre(20, 10, '#E3EEEA', 0.8) + objet('bougie', 96, 322, 0.9) + objet('theiere', 206, 352, 0.78)),
  'video-demo': () => F('#560D1F', '#3E0815', 292, `<path d="M60 128H240L330 420H-30Z" fill="#F8E78F" opacity=".22"/>` + objet('lampe', 150, 332, 1)),
  'video-explication': () => F('#fff', '#F4E9EA', 288, objet('miel', 150, 330, 1.25) + '<path d="M224 190H262M236 258H270M66 224H30" stroke="#6A1228" stroke-width="3"/><circle cx="268" cy="190" r="7" fill="#6A1228"/><circle cx="276" cy="258" r="7" fill="#6A1228"/><circle cx="24" cy="224" r="7" fill="#6A1228"/>'),
  'video-matiere': () => F('#E8A21B', '#D18E10', 420, objet('miel', 128, 470, 3.1)),
  'video-studio': () => F('#C24A63', '#A83A52', 280, socle(150, 280, 150, 120, '#F8E78F') + objet('flacon', 150, 280, 0.98)),
  'video-ambiance': () => F('#EBDCCB', '#D8C2AA', 272, vitre(-10, 20, '#F6ECE0', 0.95) + objet('lampe', 210, 322, 0.86) + objet('theiere', 92, 356, 0.74)),
  'video-avantapres': () => svg('0 0 300 400', '<path d="M0 0H150V400H0Z" fill="#D9D3D3"/><path d="M150 0H300V400H150Z" fill="#F8E78F"/><path d="M0 300H150V400H0Z" fill="#C6BEBE"/><path d="M150 300H300V400H150Z" fill="#F1DA6B"/>' + `<g style="filter:grayscale(1)">${objet('sac', 74, 334, 0.6)}</g>` + objet('sac', 226, 334, 0.6) + '<path d="M150 0V400" stroke="#fff" stroke-width="5"/>'),
  'video-cinema': () => F('#26090F', '#16040A', 300, `<path d="M150-60 330 400H-30Z" fill="#6A1228" opacity=".6"/>` + objet('flacon', 150, 334, 1.12, '#000')),
  'video-stopmotion': () => F('#F5D5DA', '#EDBFC7', 420, [[62, 130, -14], [152, 218, 9], [240, 306, -6]].map(([x, y, r]) => `<g transform="translate(${x} ${y}) rotate(${r})">${objet('bougie', 0, 0, 0.78)}</g>`).join('')),
  'video-ramadan': () => F('#1E4A43', '#163832', 286, '<path d="M222 62A44 44 0 1 0 252 128A36 36 0 1 1 222 62Z" fill="#F8E78F"/>' + objet('theiere', 146, 336, 0.95, '#0C211D') + objet('bougie', 254, 364, 0.6, '#0C211D')),
  'image-blanc': () => F('#fff', '#fff', 330, objet('flacon', 150, 322, 1.1)),
  'image-studio': () => F('#F8E78F', '#F3DE74', 300, objet('sac', 150, 330, 1.1)),
  'image-situation': () => F('#CFE0DA', '#B4CDC5', 256, vitre(30, 0, '#E3EEEA', 0.86) + objet('flacon', 110, 322, 0.82) + objet('bougie', 214, 346, 0.8)),
  'image-dessus': () => svg('0 0 300 400', '<path d="M0 0H300V400H0Z" fill="#F5D5DA"/><circle cx="98" cy="126" r="62" fill="#4A0C1C" opacity=".16" transform="translate(12 12)"/><circle cx="98" cy="126" r="62" fill="#FFF6F2"/><circle cx="98" cy="126" r="46" fill="#E8A21B"/><g transform="rotate(24 200 260)"><path d="M168 176H250V356H168Z" fill="#4A0C1C" opacity=".16" transform="translate(12 10)"/><path d="M160 170H240V350H160Z" fill="#C24A63"/><path d="M172 214H228V306H172Z" fill="#FFF6F2"/><path d="M182 128H218V170H182Z" fill="#26090F"/></g><path d="M40 330Q80 250 60 220M52 292Q20 280 16 250M58 266Q88 262 100 236" stroke="#6F7B3F" stroke-width="7" fill="none" stroke-linecap="round"/>'),
  'image-main': () => F('#EBDCCB', '#EBDCCB', 420, objet('miel', 158, 262, 0.95) + main(136, 268, 0)),
  'image-macro': () => F('#C24A63', '#A83A52', 420, objet('flacon', 120, 470, 3.5)),
  'image-luxe': () => F('#26090F', '#16040A', 292, socle(150, 292, 170, 130, '#3B141C') + objet('flacon', 150, 292, 1, '#000')),
  'image-ingredients': () => F('#fff', '#F4E9EA', 276, objet('miel', 160, 322, 1.05) + '<circle cx="44" cy="330" r="19" fill="#8A4B2A"/><circle cx="74" cy="352" r="16" fill="#A25F38"/><circle cx="256" cy="350" r="18" fill="#8A4B2A"/><path d="M20 300Q40 260 74 268Q58 300 20 300Z" fill="#6F7B3F"/><path d="M280 316Q262 282 232 294Q246 318 280 316Z" fill="#6F7B3F"/>'),
  'image-mer': () => F('#BFE0E6', '#F3DDB3', 296, '<path d="M-20 214H320V296H-20Z" fill="#3E9AA8"/><path d="M-20 240H120M170 258H320" stroke="#BFE0E6" stroke-width="4"/><circle cx="232" cy="92" r="38" fill="#FFF6D8"/>' + objet('sac', 146, 350, 0.95)),
  'image-affiche': () => F('#6A1228', '#560D1F', 326, `<text x="24" y="78" font-size="46" font-weight="700" fill="#F8E78F" letter-spacing="-2">La lumière</text><text x="24" y="122" font-size="46" font-weight="700" fill="#F8E78F" letter-spacing="-2">du soir</text>` + objet('lampe', 178, 366, 0.92) + '<circle cx="66" cy="200" r="39" fill="#F8E78F"/>' + T(66, 198, 19, '4 000') + T(66, 217, 14, 'DA')),
  'image-ramadan': () => F('#1E4A43', '#163832', 290, '<path d="M92 56A40 40 0 1 0 120 116A33 33 0 1 1 92 56Z" fill="#F8E78F"/>' + objet('coffret', 142, 340, 0.88, '#0C211D') + objet('bougie', 262, 366, 0.6, '#0C211D')),
  'image-colis': () => F('#F8E78F', '#F1DA6B', 270, objet('coffret', 138, 336, 1) + objet('bougie', 138, 246, 0.74)),
};
export const scene = (type, id) => (SCENES[`${type}-${id}`] || SCENES[`${type}-studio`])();
export const aScene = (type, id) => `${type}-${id}` in SCENES;

// Ce que la lumière balaie : des produits réduits à leurs valeurs, du noir au blanc. Aucune image d'IA ici, le dessin est fait à la main.
// lumiere.js transforme ces valeurs en lignes de lumière.
let n = 0;
const T = (x, y, s, t, c = '#111', w = 700) => `<text x="${x}" y="${y}" text-anchor="middle" font-family="Zalando,Arial,sans-serif" font-size="${s}" font-weight="${w}" fill="${c}">${t}</text>`;
const DEFS = `<defs>
<linearGradient id="verre"><stop offset="0" stop-color="#8c8c8c"/><stop offset=".05" stop-color="#2c2c2c"/><stop offset=".13" stop-color="#565656"/><stop offset=".19" stop-color="#f4f4f4"/><stop offset=".25" stop-color="#8e8e8e"/><stop offset=".5" stop-color="#3c3c3c"/><stop offset=".84" stop-color="#1e1e1e"/><stop offset=".93" stop-color="#9a9a9a"/><stop offset="1" stop-color="#3a3a3a"/></linearGradient>
<linearGradient id="mat"><stop offset="0" stop-color="#6a6a6a"/><stop offset=".22" stop-color="#cfcfcf"/><stop offset=".48" stop-color="#8a8a8a"/><stop offset=".85" stop-color="#3a3a3a"/><stop offset="1" stop-color="#626262"/></linearGradient>
<linearGradient id="noir"><stop offset="0" stop-color="#3c3c3c"/><stop offset=".2" stop-color="#9c9c9c"/><stop offset=".34" stop-color="#262626"/><stop offset=".84" stop-color="#121212"/><stop offset=".94" stop-color="#5a5a5a"/><stop offset="1" stop-color="#222"/></linearGradient>
<linearGradient id="papier"><stop offset="0" stop-color="#d8d8d8"/><stop offset=".3" stop-color="#fff"/><stop offset="1" stop-color="#8f8f8f"/></linearGradient>
<linearGradient id="face" x2="0" y2="1"><stop offset="0" stop-color="#b8b8b8"/><stop offset="1" stop-color="#4a4a4a"/></linearGradient>
<linearGradient id="chute" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#777"/></linearGradient>
<radialGradient id="halo"><stop offset="0" stop-color="#fff" stop-opacity=".62"/><stop offset=".4" stop-color="#fff" stop-opacity=".2"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<linearGradient id="sol" x2="0" y2="1"><stop offset="0" stop-color="#3a3a3a"/><stop offset="1" stop-color="#080808"/></linearGradient></defs>`;
const OBJETS = {
  flacon: '<path fill="url(#verre)" d="M-34 0H34Q50 0 50-16V-128Q50-150 28-152V-166H-28V-152Q-50-150-50-128V-16Q-50 0-34 0Z"/><path fill="url(#noir)" d="M-24-190H24V-164H-24Z"/><path fill="url(#noir)" d="M-13-188V-222Q-13-240 0-240T13-222V-188Z"/><path fill="url(#papier)" d="M-38-114H38V-32H-38Z"/>' + T(0, -70, 16.5, 'NOUARA') + '<path d="M-20-54H20" stroke="#222" stroke-width="4"/>',
  miel: '<path fill="url(#verre)" d="M-60 0-74-20V-104L-60-126H60L74-104V-20L60 0Z"/><path fill="url(#mat)" d="M-60-126V-152Q-60-158-54-158H54Q60-158 60-152V-126Z"/><path fill="url(#papier)" d="M0-110 36-89V-45L0-24-36-45V-89Z"/>' + T(0, -66, 16, 'TAZLA') + T(0, -50, 9, '250 G', '#444'),
  lampe: '<ellipse cx="0" cy="-150" rx="190" ry="170" fill="url(#halo)"/><path fill="url(#verre)" d="M-44 0C-72-26-68-92-22-108H22C68-92 72-26 44 0Z"/><path fill="#222" d="M-6-132H6V-106H-6Z"/><path fill="url(#chute)" d="M-58-236H58L94-130H-94Z"/><path d="M-40-236-64-130M-20-236-32-130M0-236V-130M20-236 32-130M40-236 64-130" stroke="#8a8a8a" stroke-width="2.500"/>',
  coffret: '<path fill="#fff" d="M-84-92-70-130-46-108-26-146-2-112 22-150 40-110 66-134 84-92Z"/><path fill="#a8a8a8" d="M-60-92-44-116-20-96 4-124 26-96 52-116 66-92Z"/><path fill="url(#mat)" d="M-96 0V-92H96V0Z"/><path fill="#d8d8d8" d="M-98-94H98V-80H-98Z"/><path fill="#1c1c1c" d="M-13-94H13V0H-13Z"/><path fill="url(#mat)" d="M104-6 150-128 176-118 130 4Z"/>',
  theiere: '<path d="M-62-108C-150-128-146-18-78-30" fill="none" stroke="#9a9a9a" stroke-width="13" stroke-linecap="round"/><path d="M-62-111C-146-129-143-20-78-33" fill="none" stroke="#eee" stroke-width="3" stroke-linecap="round"/><path fill="url(#verre)" d="M-66 0C-104-36-88-110-40-130C-38-156-18-164-8-166L0-196 8-166C18-164 38-156 40-130C70-118 88-86 90-56C112-66 104-122 138-146L150-132C130-112 134-34 80-18Q74-8 66 0Z"/><path d="M-42-130H42" stroke="#eee" stroke-width="3"/><path d="M-84-66Q0-46 86-66M-82-52Q0-32 84-52" fill="none" stroke="#e8e8e8" stroke-width="2.500"/><path d="M0-102 15-84 0-66-15-84Z" fill="none" stroke="#fff" stroke-width="3"/>',
  sac: '<path d="M-46-124C-46-214 46-214 46-124" fill="none" stroke="#7c7c7c" stroke-width="12"/><path d="M-49-124C-49-218 40-216 44-140" fill="none" stroke="#f0f0f0" stroke-width="3"/><path fill="url(#mat)" d="M-86 0Q-102 0-99-18L-84-112Q-82-126-68-126H68Q82-126 84-112L99-18Q102 0 86 0Z"/><path fill="url(#verre)" d="M-80-126H80L72-66Q66-46 0-46T-72-66Z"/><path fill="#fff" d="M-12-62H12V-32H-12Z"/>',
  bougie: '<circle cx="0" cy="-120" r="110" fill="url(#halo)"/><path fill="url(#verre)" d="M-46-8V-96H46V-8Q46 0 38 0H-38Q-46 0-46-8Z"/><path fill="url(#papier)" d="M-28-66H28V-24H-28Z"/>' + T(0, -39, 15, 'DAR') + '<path d="M0-96V-108" stroke="#666" stroke-width="3"/><path fill="#fff" d="M0-146C14-126 12-108 0-106C-12-108-14-126 0-146Z"/>',
};
export const objet = (nom, x, y, k = 1, r = 0) => `<g transform="translate(${x} ${y})${r ? ` rotate(${r})` : ''} scale(${k})">${OBJETS[nom]}</g>`;
const reflet = (nom, x, y, k = 1) => `<g transform="translate(${x} ${y}) scale(${k} ${-k * 0.5})" opacity=".22">${OBJETS[nom]}</g>`;
const pose = (nom, x, y, k = 1) => reflet(nom, x, y + 1, k) + objet(nom, x, y, k);
const vitre = (x, y, k = 1, o = 0.16) => `<g transform="translate(${x} ${y}) scale(${k})" fill="#fff" opacity="${o}"><path d="M0 0H92L142 150H50ZM106 0H198L248 150H156ZM55 164H147L197 314H105ZM161 164H253L303 314H211Z"/></g>`;
const socle = (x, y, w, h) => `<path fill="url(#mat)" d="M${x - w / 2} ${y}h${w}v${h}h${-w}Z"/><path fill="#fff" d="M${x - w / 2} ${y}h${w}v3h${-w}Z"/>`;
const main = (x, y, r = 0) => `<g transform="translate(${x} ${y}) rotate(${r})"><path d="M-30 190V60Q-34 34-22 8L-14-34Q-10-48 0-44T8-28L4 4 14-52Q18-64 28-60T35-46L28 6 40-38Q45-49 54-45T59-31L48 14 58-14Q64-24 72-19T75-6L60 52Q52 76 44 90V190Z" fill="url(#mat)"/><path d="M-34 110H48V200H-34Z" fill="#161616"/></g>`;
const svg = (vb, corps) => { const [, , l, h] = vb.split(' ').map(Number); n++; return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vb}" width="${Math.round(l * 768 / Math.max(l, h))}" height="${Math.round(h * 768 / Math.max(l, h))}">${DEFS}<path d="M-400-400H2000V2000H-400Z" fill="#000"/>${corps}</svg>`; };
const F = (corps, h = 322, mur = 0) => svg('0 0 300 400', `${mur ? `<path d="M0 0H300V${h}H0Z" fill="#fff" opacity="${mur}"/>` : ''}<path d="M0 ${h}H300V400H0Z" fill="url(#sol)"/><path d="M0 ${h}H300" stroke="#777" stroke-width="1.500"/>${corps}`);

/* ── Le produit seul, pour l'ouverture ── */
export const produit = (nom = 'flacon') => svg('-120 -256 240 272', objet(nom, 0, 0, 1));

const SCENES = {
  'video-deballage': () => F(pose('coffret', 140, 330, 1.02) + objet('flacon', 140, 232, 0.66) + main(34, 306, 38) + `<g transform="translate(300 0) scale(-1 1)">${main(46, 316, 36)}</g>`, 330),
  'video-main': () => F(objet('flacon', 150, 268, 1.06, -7) + main(140, 262, -4), 400),
  'video-ugc': () => F(vitre(20, 10, 0.8) + pose('bougie', 96, 330, 0.9) + pose('theiere', 206, 352, 0.78), 300, 0.05),
  'video-demo': () => F(pose('lampe', 150, 330, 1.08), 330),
  'video-explication': () => F(pose('miel', 150, 326, 1.2) + '<path d="M224 190H262M236 258H270M66 224H30" stroke="#fff" stroke-width="3"/><circle cx="268" cy="190" r="6" fill="#fff"/><circle cx="276" cy="258" r="6" fill="#fff"/><circle cx="24" cy="224" r="6" fill="#fff"/>', 326),
  'video-matiere': () => F(objet('miel', 128, 470, 3.1), 400),
  'video-studio': () => F(socle(150, 288, 150, 120) + objet('flacon', 150, 288, 1.02), 400),
  'video-ambiance': () => F(vitre(-10, 20, 0.95) + pose('lampe', 210, 322, 0.86) + pose('theiere', 92, 356, 0.74), 300, 0.05),
  'video-avantapres': () => svg('0 0 300 400', `<path d="M150 0H300V400H150Z" fill="#fff" opacity=".12"/><g opacity=".38">${objet('sac', 74, 290, 0.66)}</g>${objet('sac', 226, 290, 0.66)}<path d="M150 0V400" stroke="#fff" stroke-width="3"/>`),
  'video-cinema': () => F('<path d="M150-60 330 334H-30Z" fill="#fff" opacity=".1"/><path d="M150-60 250 334H50Z" fill="#fff" opacity=".12"/>' + pose('flacon', 150, 334, 1.12), 334),
  'video-stopmotion': () => svg('0 0 300 400', [[62, 130, -14], [152, 232, 9], [240, 334, -6]].map(([x, y, r], i) => `<g opacity="${[0.4, 0.7, 1][i]}">${objet('bougie', x, y, 0.84, r)}</g>`).join('')),
  'video-ramadan': () => F('<path d="M222 62A44 44 0 1 0 252 128A36 36 0 1 1 222 62Z" fill="#fff"/>' + pose('theiere', 146, 330, 0.95) + pose('bougie', 254, 348, 0.6), 326),
  'image-blanc': () => svg('0 0 300 400', `<ellipse cx="150" cy="210" rx="240" ry="260" fill="url(#halo)"/>${reflet('flacon', 150, 325, 1.16)}${objet('flacon', 150, 324, 1.16)}`),
  'image-studio': () => F(pose('sac', 150, 318, 1.16), 318, 0.08),
  'image-situation': () => F(vitre(30, 0, 0.86, 0.2) + pose('flacon', 110, 326, 0.86) + pose('bougie', 214, 346, 0.8), 290, 0.05),
  'image-dessus': () => svg('0 0 300 400', `<path d="M0 0H300V400H0Z" fill="#fff" opacity=".07"/><circle cx="98" cy="126" r="62" fill="url(#mat)"/><circle cx="98" cy="126" r="47" fill="#333"/><circle cx="98" cy="126" r="40" fill="url(#papier)"/><g transform="translate(204 372) rotate(24)">${objet('flacon', 0, 0, 0.98)}</g><path d="M40 330Q80 250 60 220M52 292Q20 280 16 250M58 266Q88 262 100 236" stroke="#bbb" stroke-width="7" fill="none" stroke-linecap="round"/>`),
  'image-main': () => F(objet('miel', 158, 262, 1) + main(136, 268, 0), 400),
  'image-macro': () => F(objet('flacon', 130, 500, 3.6), 400),
  'image-luxe': () => F(socle(150, 296, 170, 130) + objet('flacon', 150, 296, 1.02) + '<path d="M-20 60 320 210" stroke="#fff" stroke-width="16" opacity=".14"/>', 400),
  'image-ingredients': () => F(pose('miel', 160, 322, 1.1) + '<circle cx="44" cy="330" r="19" fill="url(#verre)"/><circle cx="74" cy="352" r="16" fill="url(#verre)"/><circle cx="262" cy="350" r="18" fill="url(#verre)"/><path d="M20 300Q40 260 74 268Q58 300 20 300Z" fill="#aaa"/><path d="M284 316Q266 282 236 294Q250 318 284 316Z" fill="#aaa"/>', 322),
  'image-mer': () => svg('0 0 300 400', '<circle cx="222" cy="96" r="110" fill="url(#halo)"/><circle cx="222" cy="96" r="36" fill="#fff"/><path d="M0 236H300M0 250H190M60 264H300M0 280H140M190 292H300" stroke="#999" stroke-width="3"/>' + pose('sac', 140, 356, 1)),
  'image-affiche': () => svg('0 0 300 400', `<text x="22" y="76" font-family="Zalando,Arial" font-size="42" font-weight="700" fill="#fff">Lumière</text><text x="22" y="118" font-family="Zalando,Arial" font-size="42" font-weight="700" fill="#fff">du soir</text>${objet('lampe', 178, 374, 0.98)}<circle cx="62" cy="206" r="40" fill="#fff"/>${T(62, 205, 21, '4 000')}${T(62, 225, 15, 'DA')}`),
  'image-ramadan': () => F('<path d="M92 56A40 40 0 1 0 120 116A33 33 0 1 1 92 56Z" fill="#fff"/>' + pose('coffret', 136, 336, 0.92) + pose('bougie', 262, 352, 0.6), 330),
  'image-colis': () => F(pose('coffret', 138, 336, 1.04) + objet('bougie', 138, 242, 0.84), 336),
};
export const scene = (type, id) => (SCENES[`${type}-${id}`] || SCENES[`${type}-studio`])();
export const aScene = (type, id) => `${type}-${id}` in SCENES;

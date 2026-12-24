// Les recettes de Filmini : ce que le studio sait tourner, et comment il le demande aux modèles.
// Le même fichier sert au navigateur (générateur de prompts, prix affichés) et au serveur (génération).
// Règle de la maison : le vrai produit, jamais d'avatar, jamais de visage.

export const FORMATS = { image: { '1:1': 'Boutique, catalogue', '4:5': 'Fil Instagram', '9:16': 'Stories, TikTok', '16:9': 'Site web' }, video: { '9:16': 'Reels, TikTok, Stories', '1:1': 'Fil, boutique', '16:9': 'YouTube, site web' } };
export const DUREES = [5, 8, 10, 15, 20, 30];

// Crédits demandés. Le coût réel de chaque modèle est dans projets/filmini/modeles.mjs ; un test vérifie la marge.
export const NIVEAUX = {
  image: {
    eclair: { nom: 'Éclair', dit: 'Pour essayer des idées', credits: 4 },
    pro: { nom: 'Pro', dit: 'Haute définition, étiquettes nettes', credits: 14 },
  },
  video: {
    rapide: { nom: 'Rapide', dit: 'Le meilleur prix, pour tester', parSeconde: 10, max: 15 },
    pro: { nom: 'Pro', dit: 'Mouvements naturels et son', parSeconde: 16, max: 30 },
    cinema: { nom: 'Cinéma', dit: 'Plusieurs plans, fidélité maximale', parSeconde: 40, max: 30 },
  },
};
export const prix = (type, niveau, { duree = 5, nombre = 1 } = {}) => { const n = NIVEAUX[type]?.[niveau]; return !n ? 0 : type === 'image' ? n.credits * nombre : n.parSeconde * duree; };

export const SONS = {
  ambiance: { nom: 'Sons réels', en: 'Natural synchronous sound only: the real sounds of the product, the packaging and the room. No music, no voice.' },
  musique: { nom: 'Musique', en: 'A modern instrumental track that fits the mood, with the real sounds of the product mixed under it. No voice, no lyrics.' },
  voix: { nom: 'Voix off', en: '' },
  muet: { nom: 'Muet', en: 'Silent.' },
};
export const LANGUES = { fr: { nom: 'Français', en: 'French' }, dz: { nom: 'Darija', en: 'Algerian Arabic (Darija), with a natural Algiers accent' }, ar: { nom: 'Arabe', en: 'Modern Standard Arabic' } };

/* ═══ Vidéos ═══  plans : [part de la durée, ce qu'on voit] ; mains : ce que des mains font si on les accepte, sinon la version sans mains */
export const VIDEOS = [
  { id: 'deballage', fr: ["Le colis fermé, on coupe le ruban", "Le papier de soie s’écarte", "Le produit sort et se tourne vers toi", "Il reste seul devant la boîte"], nom: 'Unboxing', dit: 'Le colis s’ouvre, le produit apparaît', pour: 'Montrer ce que le client reçoit', son: 'ambiance', duree: 10, mains: true, image: 'phone camera on a small tripod, slight top-down angle, soft window light on a pale wooden table',
    plans: [[.22, 'a plain kraft parcel sits centred on the table, {main:two hands enter from the bottom of the frame and cut the tape with a small cutter|the tape lifts and the flaps open by themselves in crisp stop-motion}'], [.28, '{main:the hands fold back the flaps and part white tissue paper|the flaps fold back and the white tissue paper parts}, revealing the top of {P}'], [.3, '{main:the hands lift {P} out of the box, slowly, and turn it towards the lens so its front is fully readable|{P} rises out of the box and turns towards the lens so its front is fully readable}'], [.2, '{P} stands alone in front of the open box, the camera pushes in slightly and stops, sharp and still']] },
  { id: 'main', fr: ["Une main le présente à la caméra", "Il tourne, la lumière glisse dessus", "On s’approche d’un détail"], nom: 'Produit en main', dit: 'Tenu, tourné, montré de près', pour: 'Donner la taille réelle et la matière', son: 'ambiance', duree: 8, mains: true, sansMains: false, image: 'handheld phone footage, natural daylight near a window, shallow depth of field, tiny natural hand shake',
    plans: [[.35, 'one hand holds {P} in front of the lens, at arm’s length, the background is a softly blurred real room'], [.35, 'the hand rotates {P} a quarter turn and back, light glides over its surface, the label stays readable'], [.3, 'the hand brings {P} closer to the lens for a detail, holds still and in focus']] },
  { id: 'ugc', fr: ["On le trouve sur une vraie table", "On s’en sert, tout simplement", "Deux gros plans, puis un plan stable"], nom: 'UGC sans visage', dit: 'Filmé au téléphone, comme un client', pour: 'Une pub qui ne ressemble pas à une pub', son: 'ambiance', duree: 10, mains: true, image: 'authentic first-person phone video, POV from above, everyday home, real available light, imperfect framing, no colour grading',
    plans: [[.25, 'POV: {main:a hand reaches for|the camera walks up to} {P} sitting among everyday objects on a real table'], [.4, 'POV: {main:the hand uses {P} exactly as it is meant to be used, simply and naturally|{P} is seen working exactly as it is meant to, on the table}'], [.35, 'POV: quick handheld close-ups of {P} from two angles, then a last steady shot where the front is readable']] },
  { id: 'demo', fr: ["Tout est prêt sur la table", "Étape 1 : on prépare", "Étape 2 : il fait son travail", "Le résultat, produit à côté"], nom: 'Démonstration', dit: 'Le produit en action, étape par étape', pour: 'Expliquer comment ça marche', son: 'ambiance', duree: 15, mains: true, image: 'clean tabletop demonstration, locked camera and gentle push-ins, soft even daylight, uncluttered set',
    plans: [[.18, '{P} stands ready on a clean surface, everything needed for the demonstration is neatly placed beside it'], [.27, 'step one: {main:hands prepare|we see being prepared} {P} for use'], [.33, 'step two: {P} doing its job, seen close, the result clearly visible'], [.22, 'the finished result next to {P}, camera settles, front of {P} readable']] },
  { id: 'explication', fr: ["Le produit, on s’approche", "Premier avantage, de près", "Deuxième avantage, en vrai", "Troisième avantage, puis le produit seul"], nom: 'Explication', dit: 'Trois avantages, trois plans, une voix', pour: 'Convaincre quelqu’un qui hésite', son: 'voix', duree: 15, mains: true, image: 'premium explainer look, tabletop macro and medium shots, soft directional light, calm camera moves',
    plans: [[.2, 'hero shot of {P} on a simple set, slow push-in'], [.25, 'a close shot that shows the first advantage of {P} in a concrete way'], [.25, 'a different angle that shows the second advantage of {P} in real use'], [.3, 'the third advantage, then {P} alone, front readable, camera still']] },
  { id: 'matiere', fr: ["La matière, de très près", "La netteté passe d’un détail à l’autre", "On recule, il apparaît entier"], nom: 'Gros plans', dit: 'Textures, reflets, finitions', pour: 'Bijoux, cosmétique, cuir, électronique', son: 'musique', duree: 8, mains: false, image: 'macro lens, very shallow depth of field, controlled studio light with slow moving highlights, dark neutral background',
    plans: [[.35, 'extreme macro gliding along the surface of {P}, revealing its real texture'], [.35, 'rack focus from one detail of {P} to another, a soft highlight travels across the material'], [.3, 'slow pull back until {P} is seen whole, sharp, front readable']] },
  { id: 'studio', fr: ["Une lumière dessine son contour", "Pleine lumière, la caméra tourne autour", "De face, on avance et on s’arrête"], nom: 'Pub studio', dit: 'Fond net, lumière qui balaie', pour: 'Lancement, page produit', son: 'musique', duree: 8, mains: false, image: 'high-end commercial studio shoot, seamless backdrop in a colour that flatters the product, softbox key light and crisp rim light, precise motion-control camera',
    plans: [[.3, '{P} in near darkness, a soft light sweeps across it and reveals its outline'], [.4, 'full light, slow motion-control arc around {P}, clean reflections on the surface below'], [.3, 'front view of {P}, perfectly centred, slow push-in, hold']] },
  { id: 'ambiance', fr: ["La pièce, le soleil qui bouge", "On glisse vers le produit", "Il est là, dans la lumière"], nom: 'Chez vous', dit: 'À sa place, dans une vraie maison', pour: 'Déco, cuisine, maison', son: 'ambiance', duree: 10, mains: false, image: 'lifestyle interior film, warm late afternoon sun through curtains, contemporary Algerian home with subtle local touches, slow slider moves',
    plans: [[.3, 'wide view of the room, {P} naturally in its place, sunlight moving gently'], [.4, 'slider move closer to {P}, everyday life around it: steam, fabric moving, a plant, no one in the room'], [.3, 'close view of {P} in the warm light, hold']] },
  { id: 'avantapres', fr: ["Le problème de tous les jours", "On utilise le produit", "Même cadre, résultat propre"], nom: 'Avant, après', dit: 'Le problème, puis le résultat', pour: 'Nettoyage, rangement, réparation, soin', son: 'ambiance', duree: 10, mains: true, image: 'phone camera locked on a tripod, same framing before and after, realistic home light',
    plans: [[.3, 'the everyday problem that {P} solves, seen plainly, no exaggeration'], [.4, '{main:hands use {P} on it, in real time|{P} is used on it, seen close}, the change happens in front of the lens'], [.3, 'same framing, the clean believable result, {P} standing next to it, front readable']] },
  { id: 'cinema', fr: ["Un grand décor, le produit au loin", "La caméra s’approche au ras du sol", "Un détail dans la lumière", "Le plan que l’on retient"], nom: 'Film de marque', dit: 'Lumière de cinéma, plans larges', pour: 'Image haut de gamme', son: 'musique', duree: 15, mains: false, image: 'anamorphic cinema look, dramatic natural light, fine film grain, slow confident camera, rich but realistic colour',
    plans: [[.25, 'a wide striking landscape or set that evokes the world of {P}, {P} small in the frame'], [.25, 'low tracking shot approaching {P}, light flaring softly at the edge'], [.25, 'macro detail of {P} with particles in the light'], [.25, 'iconic final frame: {P} centred, front readable, light settling, hold']] },
  { id: 'stopmotion', fr: ["Le décor se construit en papier", "Le produit entre par petits bonds", "Tout s’aligne autour de lui"], nom: 'Stop motion', dit: 'Image par image, ludique', pour: 'Accrocher dans le fil', son: 'musique', duree: 8, mains: false, image: 'real tabletop stop-motion animation at 12 frames per second, coloured paper sets, soft even light, top view and front view',
    plans: [[.35, 'coloured paper shapes slide in and build a small set, piece by piece'], [.35, '{P} hops into the frame in small steps and the props dance around it'], [.3, 'everything snaps into a neat composition around {P}, front readable, hold']] },
  { id: 'ramadan', fr: ["La table du soir, les lanternes", "La caméra trouve le produit", "De face, lumières floues derrière"], nom: 'Ramadan, Aïd', dit: 'Lanternes, table du soir, cadeaux', pour: 'Les offres de saison', son: 'musique', duree: 10, mains: false, image: 'warm evening interior, brass lanterns, candle glow, patterned fabric, dates and mint tea on a low table, soft bokeh, elegant and respectful',
    plans: [[.3, 'lantern light flickers on a set table at dusk, the camera glides over it'], [.4, 'the glide reaches {P}, placed like a gift among the lanterns, warm highlights on its surface'], [.3, 'close view of {P}, front readable, bokeh behind, hold']] },
];

/* ═══ Images ═══ */
export const IMAGES = [
  { id: 'blanc', nom: 'Fond blanc', dit: 'Propre, prêt pour la boutique', pour: 'Shopify, YouCan, Ouedkniss', en: 'Clean e-commerce packshot on a pure white seamless background, soft even studio light, gentle natural contact shadow, {P} centred, front view, filling about 80 percent of the frame.' },
  { id: 'studio', nom: 'Studio couleur', dit: 'Fond uni accordé au produit', pour: 'Pub, réseaux sociaux', en: 'Professional studio photograph of {P} on a seamless coloured backdrop chosen to flatter its colours, softbox key light, crisp rim light, subtle reflection below, plenty of clean space above.' },
  { id: 'situation', nom: 'En situation', dit: 'Dans une vraie pièce, à sa place', pour: 'Donner envie de l’avoir chez soi', en: 'Editorial lifestyle photograph of {P} in the real place where it is used, contemporary Algerian home, late afternoon window light, believable props, shallow depth of field, {P} is the clear subject.' },
  { id: 'dessus', nom: 'Vue de dessus', dit: 'Flat lay, objets bien rangés', pour: 'Fil Instagram, kits et lots', en: 'Overhead flat lay photograph, {P} in the centre of a tidy arrangement of a few objects that belong to its use, textured surface, soft daylight, balanced negative space.' },
  { id: 'main', nom: 'En main', dit: 'Une main, pas de visage', pour: 'Montrer la vraie taille', mains: true, en: 'Natural photograph of one hand holding {P} towards the camera, only the hand and part of the forearm in frame, realistic skin and correct fingers, softly blurred real background, daylight.' },
  { id: 'macro', nom: 'Détail', dit: 'La matière en gros plan', pour: 'Prouver la qualité', en: 'Macro photograph of the most beautiful detail of {P}, real texture and finish clearly visible, controlled highlights, very shallow depth of field.' },
  { id: 'luxe', nom: 'Luxe', dit: 'Pierre sombre, lumière rasante', pour: 'Parfum, bijoux, montres', en: 'Luxury advertising photograph of {P} on dark polished stone, low raking light, deep shadows, precise golden rim light, quiet and expensive mood.' },
  { id: 'ingredients', nom: 'Ingrédients', dit: 'Ce qu’il y a dedans, autour', pour: 'Cosmétique, alimentation', en: 'Advertising still life of {P} surrounded only by the real ingredients or components named by the client, fresh and detailed, clean surface, bright natural light.' },
  { id: 'mer', nom: 'Dehors', dit: 'Soleil, pierre et Méditerranée', pour: 'Été, voyage, sport', en: 'Outdoor product photograph of {P} on sun-warmed stone, Mediterranean sea softly out of focus behind, hard late-day sun, long natural shadow.' },
  { id: 'affiche', nom: 'Affiche promo', dit: 'Produit, titre et prix lisibles', pour: 'Sponsoriser une offre', texte: true, en: 'Finished advertising poster with {P} large and photographed professionally, strong simple layout, generous margins, high contrast.' },
  { id: 'ramadan', nom: 'Ramadan, Aïd', dit: 'Lanternes et lueur du soir', pour: 'Les offres de saison', en: 'Seasonal still life: {P} among brass lanterns, dates and patterned fabric, warm candle glow, evening bokeh, elegant and respectful.' },
  { id: 'colis', nom: 'Colis ouvert', dit: 'Ce que le client reçoit', pour: 'Rassurer avant la commande', en: 'Photograph of an open kraft parcel on a pale wooden table, white tissue paper parted, {P} lying inside, soft window light, slightly overhead angle, no hands.' },
];
// Le pack : cinq images d'un coup, celles dont une fiche produit a besoin.
export const PACK = ['blanc', 'studio', 'situation', 'macro', 'colis'];
export const recette = (type, id) => (type === 'video' ? VIDEOS : IMAGES).find(r => r.id === id);

/* ═══ La garde : on refuse qu'on nous demande une personne. « crème pour femme » reste permis. ═══ */
const GENS = 'femmes?|filles?|hommes?|garçons?|garcons?|enfants?|bébés?|bebes?|mannequins?|influenceu(?:r|se)s?|présentat(?:eur|rice)s?|presentat(?:eur|rice)s?|personnes?|actrices?|acteurs?|woman|women|girls?|man|men|boys?|child|children|person|people|models?|influencers?|presenters?|actors?|actress';
const DEMANDE = [
  /\b(avatars?|deepfakes?|selfies?|talking heads?|face ?cam|lip ?sync)\b/i, /\b(influenceu(r|se)s?|présentat(eur|rice)s?|presentat(eur|rice)s?|influencers?|presenters?)\b/i, /\b(visages?|faces?) (d['’ ]|de |d'une? |of |souriants?|humains?)/i,
  new RegExp(`(?:^|[\\s,.;:(])(?:une?|des|deux|jolies?|belles?|jeunes?|a|an|the|young|beautiful)\\s+(?:(?:jolies?|belles?|jeunes?|petite?s?|young|beautiful|happy)\\s+)*(?:${GENS})\\s+(?:algérienne?s?\\s+|algerienne?s?\\s+)?(?:qui|tien|port|parl|présent|present|utilis|montr|sour|dans|avec|devant|en train|mang|boi|appliqu|met|hold|wear|talk|speak|show|us(?:es|ing)|smil|in |with |who )`, 'i'),
  /(مؤثرة|افاتار|أفاتار|بنت|فتاة|امرأة|راجل|رجل|طفلة?)\s+(تحمل|يحمل|تتكلم|يتكلم|تهدر|يهدر|تلبس|يلبس|لابسة|رافدة|رافد)/,
];
export const demandeUnePersonne = t => DEMANDE.some(r => r.test(String(t || '')));

// Quand l'élève colle son propre prompt : aucune recette, mais les mêmes gardes autour.
const LIBRE = { image: { en: '', mains: true }, video: { image: '', mains: true, son: 'ambiance', duree: 10, plans: [] } };

/* ═══ Le prompt ═══ */
const net = (v, max = 600) => String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const mains = (t, oui) => { // {main:avec|sans}, avec {P} permis à l'intérieur
  let s = ''; for (let i = 0; i < t.length;) { if (t.startsWith('{main:', i)) { let p = 1, j = i + 6; while (p) { if (t[j] === '{') p++; if (t[j] === '}') p--; j++; } const [a, b] = (() => { const x = t.slice(i + 6, j - 1); let q = 0; for (let k = 0; k < x.length; k++) { if (x[k] === '{') q++; if (x[k] === '}') q--; if (x[k] === '|' && !q) return [x.slice(0, k), x.slice(k + 1)]; } return [x, '']; })(); s += oui ? a : b; i = j; } else s += t[i++]; } return s; };
const CADRES = { '9:16': 'vertical 9:16', '4:5': 'vertical 4:5', '1:1': 'square 1:1', '16:9': 'horizontal 16:9' };

const fiche = d => { const l = []; if (net(d.nom)) l.push(`Name: ${net(d.nom, 80)}.`); if (net(d.fiche)) l.push(`Exact description: ${net(d.fiche, 900)}`); if (net(d.avantages)) l.push(`What it does, in the client's words: ${net(d.avantages, 400)}`); return l.join(' '); };
const FIDELE = 'The product is the exact item shown in {ref}. Keep its real shape, proportions, colours, materials, closures, logo and every printed letter identical in every frame, at its true size. It is one rigid real object: it never bends, melts, duplicates, changes model or gains parts. Do not redesign it, do not translate or rewrite its label.';
const REGLE = m => `Absolute rule: no person is visible. No face, no head, no body, no reflection or silhouette of a person, no avatar, no portrait on a screen or a poster. ${m ? 'Only hands and forearms may appear, with natural skin and five correct fingers, long plain sleeves.' : 'No hands either.'}`;

// d : { recette, idee, nom, fiche, avantages, prix, titre, format, duree, mains, son, langue, voix, photos (nombre), ref (comment nommer la photo n) }
export function compose(type, d) {
  const r = recette(type, d.recette) || (d.libre && LIBRE[type]); if (!r) throw new Error('recette'); const nom = d.ref || (n => `reference photo ${n}`), n = Math.max(1, d.photos || 1), P = `the product from ${nom(1)}`, avec = r.sansMains === false || (type === 'video' ? (d.mains ?? r.mains) : !!r.mains), idee = net(d.idee, 1500), libre = net(d.libre, 6000);
  const refs = n > 1 ? ` The other photos (${Array.from({ length: n - 1 }, (_, i) => nom(i + 2)).join(', ')}) show the same product from other sides: use them only to get it right.` : '', fid = FIDELE.replace('{ref}', nom(1)) + refs, demande = idee ? `Client's direction, to follow first whenever it differs from the plan below, except for the absolute rule: « ${idee} »` : '';
  if (type === 'image') {
    const texte = r.texte ? `Text to print on the poster, spelled exactly, and no other text: ${[d.titre && `headline « ${net(d.titre, 70)} »`, d.prix && `price « ${net(d.prix, 24)} »`, d.cta && `button « ${net(d.cta, 30)} »`].filter(Boolean).join(', ') || 'none, leave clean space for it'}.` : 'No added text, no watermark, no logo other than what is printed on the product.';
    return [`Photorealistic professional product photograph, ${CADRES[d.format] || 'square 1:1'}. A real camera and a real set, not a 3D render, not an illustration.`, libre || r.en.replaceAll('{P}', P), fid, fiche(d), libre ? '' : demande, texte, REGLE(avec)].filter(Boolean).join('\n');
  }
  const T = Math.max(4, d.duree || r.duree); let t = 0; const plans = r.plans.map(([k, x], i) => { const a = t; t = i === r.plans.length - 1 ? T : Math.min(T, Math.round((t + k * T) * 2) / 2); return `[${a}s to ${t}s] ${mains(x, avec).replaceAll('{P}', i ? 'the product' : P)}.`; });
  const L = LANGUES[d.langue] || LANGUES.fr, voix = net(d.voix, 700), son = d.son || r.son, audio = son === 'voix' ? `One off-screen narrator speaks ${L.en}, warm and natural, never seen on screen.${voix ? ` The narrator says exactly: « ${voix} »` : ' The narrator calmly describes only what is visible, with no price and no promise.'} Soft room tone underneath.` : SONS[son]?.en || SONS.ambiance.en;
  return [`Photorealistic live-action product video, ${CADRES[d.format] || 'vertical 9:16'}, ${T} seconds. Real camera, real set, real physics, not a 3D render, not an animation.`, libre ? '' : `Look: ${r.image}.`, fid, fiche(d), libre ? '' : demande, libre || `Shots:\n${plans.join('\n')}`, `Sound: ${audio}`, 'No on-screen text, captions, subtitles or watermark other than what is printed on the product. Motion is slow enough to read the product. Clean cuts only.', REGLE(avec)].filter(Boolean).join('\n');
}

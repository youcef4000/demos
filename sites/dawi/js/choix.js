// Les réglettes du générateur : chaque choix a son nom pour l'élève et sa phrase pour le modèle.
export const LIEUX = [
  { id: 'marbre', nom: 'Salle de bain, marbre', en: 'on a pale marble bathroom shelf, a folded linen towel nearby, morning light' }, { id: 'cuisine', nom: 'Cuisine', en: 'on the worktop of a lived-in contemporary kitchen, a few fresh ingredients around' },
  { id: 'bois', nom: 'Table en bois', en: 'on a pale oak table with visible grain, nothing else but one soft shadow' }, { id: 'salon', nom: 'Salon algérien', en: 'in a contemporary Algerian living room, low table, brass tray, woven cushions, tasteful and uncluttered' },
  { id: 'balcon', nom: 'Balcon, Alger', en: 'on the railing of an Algiers balcony, white facades and the bay softly out of focus behind' }, { id: 'desert', nom: 'Sable, Sahara', en: 'half resting in fine orange Sahara sand with wind ripples, clear sky' },
  { id: 'pierre', nom: 'Pierre et mer', en: 'on sun-warmed limestone by the Mediterranean, waves out of focus behind' }, { id: 'bureau', nom: 'Bureau', en: 'on a tidy desk, laptop edge and notebook softly blurred' },
  { id: 'beton', nom: 'Béton brut', en: 'on a raw concrete block in an empty studio' }, { id: 'papier', nom: 'Papier coloré', en: 'on seamless coloured paper, two tones that match the product label' },
  { id: 'eau', nom: 'Eau et gouttes', en: 'on a thin sheet of still water, droplets and gentle ripples, clean reflection' }, { id: 'soie', nom: 'Tissu, drapé', en: 'on softly draped satin with deep folds' },
  { id: 'voiture', nom: 'Voiture', en: 'inside a clean modern car, on the centre console, daylight through the windscreen' }, { id: 'rue', nom: 'Rue, marché', en: 'on a wooden stall in a sunlit market street, colours blurred behind, no one in view' },
];
export const LUMIERES = [
  { id: 'fenetre', nom: 'Fenêtre, matin', en: 'soft side light from a window, early morning' }, { id: 'dore', nom: 'Soleil de fin de journée', en: 'low golden sun with long shadows' }, { id: 'studio', nom: 'Studio doux', en: 'large softbox from the left, gentle fill, clean rim light' }, { id: 'rasante', nom: 'Rasante, contrastée', en: 'single hard raking light, deep shadows' },
  { id: 'persienne', nom: 'Persiennes', en: 'sunlight through shutters drawing stripes across the scene' }, { id: 'neon', nom: 'Néon indigo', en: 'indigo and warm orange practical lights, night mood' }, { id: 'bougie', nom: 'Bougies, lanternes', en: 'warm candle and lantern glow, dark surroundings' }, { id: 'eau', nom: 'Reflets d’eau', en: 'moving caustic light reflected from water' },
];
export const CAMERAS = {
  video: [
    { id: 'avance', nom: 'Avancée lente', en: 'slow push-in' }, { id: 'arc', nom: 'Demi-tour autour', en: 'smooth half-circle around the product at its own height' }, { id: 'telephone', nom: 'Téléphone à la main', en: 'handheld phone, small natural shake, quick reframing' }, { id: 'dessus', nom: 'Vue de dessus', en: 'locked top-down camera' }, { id: 'glisse', nom: 'Glissement latéral', en: 'low slider move from left to right with foreground blur' },
    { id: 'macro', nom: 'Macro, mise au point', en: 'macro lens, rack focus from detail to detail' }, { id: 'recul', nom: 'Recul qui révèle', en: 'starts on a detail, pulls back to reveal the whole product' }, { id: 'fixe', nom: 'Trépied, fixe', en: 'locked tripod shot, all movement comes from the scene' }, { id: 'ralenti', nom: 'Ralenti', en: 'high-speed camera, slow motion on splashes, powder or fabric' },
  ],
  image: [
    { id: 'face', nom: 'De face', en: 'straight front view at product height' }, { id: 'trois', nom: 'Trois quarts', en: 'three-quarter view, 50 mm lens' }, { id: 'dessus', nom: 'Du dessus', en: 'overhead view' }, { id: 'bas', nom: 'Contre-plongée', en: 'low angle that gives presence' }, { id: 'macro', nom: 'Très près', en: 'macro close-up, 100 mm lens' }, { id: 'large', nom: 'Plan large', en: 'wide shot with generous negative space for text' },
  ],
};
export const HUMEURS = [
  { id: 'calme', nom: 'Calme, soin', en: 'calm, clean, slow' }, { id: 'luxe', nom: 'Haut de gamme', en: 'quiet, expensive, precise' }, { id: 'frais', nom: 'Frais, gai', en: 'fresh, bright, playful' }, { id: 'vrai', nom: 'Vrai, sans retouche', en: 'honest, unpolished, like a customer filmed it' }, { id: 'fort', nom: 'Énergique', en: 'fast, punchy, energetic cuts' }, { id: 'chaleur', nom: 'Chaleureux', en: 'warm, familial, generous' }, { id: 'nuit', nom: 'Nocturne', en: 'night, mysterious, glossy' },
];
export const phrase = (type, c) => { const de = (l, id) => l.find((x) => x.id === id)?.en, m = [de(LIEUX, c.lieu) && `Setting: the product ${de(LIEUX, c.lieu)}.`, de(LUMIERES, c.lumiere) && `Light: ${de(LUMIERES, c.lumiere)}.`, de(CAMERAS[type], c.camera) && `Camera: ${de(CAMERAS[type], c.camera)}.`, de(HUMEURS, c.humeur) && `Mood: ${de(HUMEURS, c.humeur)}.`]; return m.filter(Boolean).join(' '); };

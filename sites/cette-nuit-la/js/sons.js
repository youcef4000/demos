// Les sons au choix : de vraies prises de son, du domaine public. Entre crochets, du JSON strict : les pages d'accueil et de mentions le relisent.
export const SONS = [
{"k": "mer", "g": "eau", "fr": "la mer", "en": "the sea", "lfr": "de nuit, sur une plage de Thaïlande", "len": "at night, on a beach in Thailand", "par": "Felix Blume", "src": ["aporee_47896_54429"]},
{"k": "galets", "g": "eau", "fr": "la mer sur les galets", "en": "the sea on pebbles", "lfr": "à Altea, en Espagne", "len": "in Altea, Spain", "par": "Jean-François Cavro", "src": ["aporee_57620_65956"]},
{"k": "lac", "g": "eau", "fr": "le bord d’un lac", "en": "a lake shore", "lfr": "à Zarasai, en Lituanie", "len": "in Zarasai, Lithuania", "par": "alas23/sala", "src": ["aporee_68492_79317"]},
{"k": "ruisseau", "g": "eau", "fr": "un ruisseau", "en": "a stream", "lfr": "à Holsvik, en Norvège", "len": "in Holsvik, Norway", "par": "Frank Schulte", "src": ["aporee_14767_17225"]},
{"k": "cascade", "g": "eau", "fr": "une cascade", "en": "a waterfall", "lfr": "à Selce, en Slovénie", "len": "in Selce, Slovenia", "par": "Bojan Marusic", "src": ["aporee_47314_53761"]},
{"k": "pluie", "g": "ciel", "fr": "la pluie sur les feuilles", "en": "rain on leaves", "lfr": "sous des bananiers, au Mexique", "len": "under banana trees, in Mexico", "par": "Felix Blume", "src": ["aporee_48133_54753"]},
{"k": "tente", "g": "ciel", "fr": "la pluie sur une tente", "en": "rain on a tent", "lfr": "dans un parc de l’Ouest canadien", "len": "in a park in western Canada", "par": "speltier", "src": ["aporee_57881_66293"]},
{"k": "orage", "g": "ciel", "fr": "un orage d’été", "en": "a summer storm", "lfr": "à Azillanet, dans l’Hérault", "len": "in Azillanet, in the south of France", "par": "Felix Blume", "src": ["aporee_41035_46829"]},
{"k": "vent", "g": "ciel", "fr": "le vent dans les arbres", "en": "wind in the trees", "lfr": "dans une forêt de Pologne", "len": "in a forest in Poland", "par": "Piotrek Zyla", "src": ["aporee_55629_63589"]},
{"k": "desert", "g": "ciel", "fr": "le vent du désert", "en": "the desert wind", "lfr": "à Tissardmine, au Maroc", "len": "in Tissardmine, Morocco", "par": "andrea", "src": ["aporee_44293_50371"]},
{"k": "feu", "g": "chaud", "fr": "un feu de bois", "en": "a wood fire", "lfr": "autour de deux feux, en Australie et en Angleterre", "len": "by two fires, in Australia and England", "par": "Jeremy Hegge et TonyW", "src": ["aporee_40321_46050", "aporee_27776_32009"]},
{"k": "ronron", "g": "chaud", "fr": "un chat qui ronronne", "en": "a purring cat", "lfr": "à Blanca, en Espagne", "len": "in Blanca, Spain", "par": "The LFTT Library", "src": ["aporee_66401_76770"]},
{"k": "grillons", "g": "nuit", "fr": "les grillons", "en": "crickets", "lfr": "de nuit, à Killeen, au Texas", "len": "at night, in Killeen, Texas", "par": "henry.yohann", "src": ["aporee_65622_75786"]},
{"k": "grenouilles", "g": "nuit", "fr": "les grenouilles", "en": "frogs", "lfr": "entre deux étangs, en Allemagne", "len": "between two ponds, in Germany", "par": "Peter Stets", "src": ["aporee_68070_78823"]},
{"k": "hiboux", "g": "nuit", "fr": "deux hiboux", "en": "two owls", "lfr": "de nuit, sur la côte de Floride", "len": "at night, on the Florida coast", "par": "Felix Blume", "src": ["aporee_55185_63075"]},
{"k": "rossignol", "g": "oiseaux", "fr": "un rossignol", "en": "a nightingale", "lfr": "au bord de la Loire, près d’Orléans", "len": "by the Loire, near Orléans", "par": "Coline de Valence", "src": ["aporee_67568_78218"]},
{"k": "merle", "g": "oiseaux", "fr": "un merle", "en": "a blackbird", "lfr": "un début de soirée, en Bretagne", "len": "early one evening, in Brittany", "par": "Yponomeutaneko", "src": ["aporee_45002_51132"]},
{"k": "aube", "g": "oiseaux", "fr": "les oiseaux à l’aube", "en": "birds at dawn", "lfr": "dans un parc de Berlin", "len": "in a park in Berlin", "par": "Peter Cusack", "src": ["aporee_63516_73088"]}
];
export const FAMILLES = { eau: ['Au bord de l’eau', 'By the water'], chaud: ['Au chaud', 'Keeping warm'], ciel: ['Pluie, vent, orage', 'Rain, wind, storm'], nuit: ['Dehors, la nuit', 'Outside, at night'], oiseaux: ['Les oiseaux', 'Birds'] };
// Mélanges tout prêts : premier son, deuxième son, part du deuxième en %.
export const MELANGES = [
  ['Soir de pluie', 'Rainy evening', 'pluie', 'feu', 55], ['Nuit d’été', 'Summer night', 'mer', 'grillons', 45], ['Sous la tente', 'In the tent', 'tente', 'orage', 50],
  ['Le chat près du feu', 'Cat by the fire', 'feu', 'ronron', 45], ['Bivouac au désert', 'Desert camp', 'desert', 'feu', 50], ['Le jardin', 'The garden', 'ruisseau', 'rossignol', 55]
];
const PAR = new Map(SONS.map(s => [s.k, s]));
// Un ancien cadeau n'a pas de réglage : il garde la mer, comme au premier jour.
export function normaliser(d) { const son = PAR.has(d && d.son) ? d.son : 'mer', son2 = PAR.has(d && d.son2) && d.son2 !== son ? d.son2 : '', n = +(d && d.dose); return { son, son2, dose: son2 && n >= 10 && n <= 90 ? Math.round(n) : 50 }; }
export function nomSon(k, lang) { const s = PAR.get(k); return s ? s[lang === 'en' ? 'en' : 'fr'] : ''; }
export function nomSons(d, lang) { const r = normaliser(d); return [r.son, r.son2].filter(Boolean).map(k => nomSon(k, lang)).join(lang === 'en' ? ' and ' : ' et '); }
export function lieuSon(k, lang) { const s = PAR.get(k); return lang === 'en' ? `Recorded ${s.len}.` : `Son enregistré ${s.lfr}.`; }
export const maj = t => t.charAt(0).toUpperCase() + t.slice(1);

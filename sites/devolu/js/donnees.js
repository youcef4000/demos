// Données d'exemple. Maisons, membres, pièces et prix sont inventés ; les photos sont décrites dans projets/devolu/PHOTOS.md.
const il = (jours) => new Date(Date.now() - jours * 864e5).toISOString();

export const MOI = { numero: '0147', prenom: 'Louise', ville: 'Genève', depuis: il(420), reglages: { ville: true, discrete: false, courriel: false } };
export const CONSEIL = { prenom: 'Camille', role: 'votre conseiller', heures: 'Du lundi au samedi, 9 h à 19 h' };

const V = { 31: { numero: '0031', ville: 'Paris', ventes: 4 }, 9: { numero: '0009', ville: 'Genève', ventes: 7 }, 58: { numero: '0058', ville: 'Dubaï', ventes: 1 }, 112: { numero: '0112', ville: 'Bruxelles', ventes: 2 }, 76: { numero: '0076', ville: 'Londres', ventes: 3 }, 21: { numero: '0021', ville: 'Lyon', ventes: 6 }, 98: { numero: '0098', ville: 'Vienne', ventes: 0 }, 147: { numero: '0147', ville: 'Genève', ventes: 1 } };

// id, fond, catégorie, maison, titre, matière, couleur, famille de couleur, année, mesures, état, papiers, prix, vendeur, jours en ligne, défauts, histoire, options
const L = [
  ['sac-regente', 1, 'sacs', 'Hestrange', 'Sac Régente 28', 'Veau box, fermoir doré', 'Bordeaux', 'rouge', '2021', '28 × 21 × 12 cm', 'parfait', 'ticket carte serie boite housse cadenas entretien', 6200, 31, 1, 'Une micro-rayure sur le fermoir, visible à la lumière rasante.', 'Porté deux fois. Vendu parce que je préfère un format plus grand.'],
  ['montre-meridienne', 1, 'montres', 'Tavelle & Fils', 'Montre Méridienne 38', 'Or rose, bracelet alligator', 'Cadran argenté', 'or', '2019', '38 mm, remontage manuel', 'tresbon', 'ticket garantie serie boite livret revision', 14800, 9, 5, 'Deux marques légères sur la boucle. Bracelet changé en 2024.', 'Révisée en mars 2026, facture jointe.'],
  ['bague-emeraude', 1, 'joaillerie', 'Orsenne', 'Bague émeraude coussin', 'Or jaune, émeraude, deux diamants baguette', 'Vert', 'vert', '2018', 'Tour de doigt 52', 'parfait', 'ticket gemmo serie boite estimation', 18500, 58, 4, 'Aucun défaut relevé par l’expert.', 'Achetée en 2018, jamais remise à taille.', { negociable: false }],
  ['escarpins-noeud', 1, 'chaussures', 'Vauclair-Ney', 'Escarpins à nœud', 'Satin de soie, semelle cuir', 'Fuchsia', 'rose', '2024', 'Pointure 38, talon 90 mm', 'tresbon', 'ticket boite housse etiquetteBoutique', 690, 112, 12, 'Semelles marquées. Le satin est intact.', 'Portés une fois, pour un mariage.'],
  ['lampe-libellules', 2, 'art', 'Travail américain', 'Lampe aux libellules', 'Verre assemblé au plomb, pied en bronze et mosaïque', 'Vert et violet', 'vert', 'Vers 1905', '86 cm de haut, 56 cm de diamètre', 'patine', 'origine estimation serie entretien', 96000, 21, 7, 'Quatre verres fêlés, stables. Électricité refaite en 2015.', 'Dans la même famille depuis 1974, facture du marchand jointe.'],
  ['sac-coralie', 1, 'sacs', 'Hestrange', 'Sac Coralie à chaîne', 'Veau grainé, chaîne dorée', 'Rouge vif', 'rouge', '2023', '20 × 15 × 6 cm', 'parfait', 'ticket carte serie boite housse', 2450, 112, 9, 'Aucun défaut.', 'Cadeau reçu en double.'],
  ['boucles-perles', 2, 'joaillerie', 'Travail indien', 'Boucles d’oreilles émaillées', 'Or, diamants taillés en rose, émail, perles', 'Bleu et blanc', 'bleu', 'XIXe siècle', '9 cm de haut', 'patine', 'ticket estimation serie', 7800, 58, 3, 'Une perle remplacée. Émail usé sur un bord.', 'Achetées en vente publique à Londres en 1998, catalogue joint.'],
  ['fauteuil-dore', 2, 'art', 'Travail français', 'Fauteuil à la reine', 'Hêtre sculpté et doré, soie', 'Mauve et or', 'violet', 'Vers 1755', '98 × 70 × 62 cm', 'patine', 'origine estimation entretien', 12400, 21, 15, 'Dorure reprise sur un accotoir. Soie refaite en 1989.', 'Vient d’un appartement parisien vidé en 2025.'],
  ['montre-gousset', 2, 'montres', 'Travail suisse', 'Montre de poche à émaux', 'Or, émail bleu, perles', 'Or et bleu', 'or', 'Vers 1813', '58 mm', 'tresbon', 'ticket serie boite revision', 21500, 9, 2, 'Un petit manque d’émail près de la couronne.', 'Le mécanisme fonctionne. Contrôlé par un horloger de Genève en 2025.'],
  ['carafe-argent', 2, 'table', 'Travail autrichien', 'Carafe à monture d’argent', 'Verre soufflé vert, argent', 'Vert d’eau', 'vert', '1901', '27 cm de haut', 'tresbon', 'origine serie estimation', 3600, 98, 11, 'Micro-rayures au fond, sans éclat.', 'Une paire à l’origine, l’autre reste chez moi.'],
  ['sac-besace', 2, 'sacs', 'Brisecourt', 'Besace Aurore', 'Nubuck, anneau doré', 'Rose poudré', 'rose', '2022', '23 × 19 × 9 cm', 'tresbon', 'ticket serie housse', 1180, 76, 14, 'Rabat légèrement patiné au centre.', 'Je ne la porte plus depuis un an.'],
  ['collier', 2, 'joaillerie', 'Travail européen', 'Collier à nœud', 'Argent, pierres facettées', 'Blanc', 'argent', 'Vers 1785', '38 cm, pendentif 12 cm', 'patine', 'ticket estimation serie boite', 9200, 58, 10, 'Deux pierres remplacées au XXe siècle.', 'Écrin moderne sur mesure fourni.'],
  ['escarpins-satin', 1, 'chaussures', 'Vauclair-Ney', 'Escarpins Colonne', 'Satin de soie, talon laiton', 'Bordeaux', 'rouge', '2025', 'Pointure 38,5, talon 65 mm', 'tresbon', 'ticket boite housse etiquetteBoutique', 620, 112, 8, 'Semelles marquées, satin sans accroc.', 'Portés une soirée.'],
  ['veste-marine', 1, 'vetements', 'Brisecourt', 'Veste droite sur mesure', 'Laine peignée', 'Bleu marine', 'bleu', '2023', 'Taille 50, mesures à plat au dossier', 'parfait', 'ticket etiquettes housse entretien', 1450, 76, 13, 'Aucun défaut.', 'Portée trois fois. Le pantalon est vendu avec.'],
  ['pendule', 2, 'art', 'Travail français', 'Pendule aux lions', 'Bronze doré, cadran émaillé', 'Or', 'or', 'Vers 1785', '48 cm de haut', 'tresbon', 'origine estimation entretien serie', 16800, 21, 6, 'Une fêlure fine sur le cadran, à 4 heures.', 'Mouvement révisé en 2024.'],
  ['vase-camee', 1, 'art', 'Travail anglais', 'Vase aux roses', 'Verre doublé, décor gravé', 'Rouge et blanc', 'rouge', 'Vers 1888', '31 cm de haut', 'parfait', 'origine estimation', 8900, 98, 16, 'Aucun éclat.', 'Acheté à Londres en 2003, facture jointe.'],
  ['broche-noeud', 2, 'joaillerie', 'Travail européen', 'Broche fleur à la perle', 'Argent, émail, émeraudes, perle', 'Blanc et vert', 'argent', 'XIXe siècle', '6 cm', 'patine', 'ticket estimation serie', 2900, 21, 18, 'Émail usé, une petite émeraude remplacée.', ''],
  ['etui-email', 1, 'ecriture', 'Travail russe', 'Étui émaillé bleu', 'Argent, émail guilloché, pierre de lune', 'Bleu roi', 'bleu', 'Vers 1900', '9,5 × 5,5 cm', 'tresbon', 'ticket serie boite entretien', 5400, 98, 17, 'Une rayure au dos.', ''],
  ['secretaire-laque', 1, 'art', 'Travail français', 'Secrétaire en pente laqué', 'Laque noire et or, bronzes', 'Noir et or', 'noir', 'Vers 1748', '90 × 77 × 45 cm', 'patine', 'origine estimation entretien', 38500, 21, 20, 'Laque restaurée sur l’abattant, rapport joint.', ''],
  ['vase-ambre', 2, 'art', 'Travail français', 'Vase aux clématites', 'Verre soufflé-moulé, plusieurs couches', 'Ambre', 'or', 'Vers 1920', '27 cm de haut', 'parfait', 'origine estimation serie', 7300, 98, 19, 'Aucun éclat.', ''],
  ['chaise-palmette', 1, 'art', 'Travail viennois', 'Chaise à palmette', 'Noyer, crin vert', 'Vert', 'vert', 'Vers 1818', '92 × 46 × 42 cm', 'tresbon', 'origine estimation', 4200, 98, 21, 'Assise refaite à l’identique.', ''],
  ['theiere', 2, 'table', 'Travail américain', 'Théière gravée', 'Argent massif, anse en bois', 'Argent', 'argent', 'Vers 1793', '18 cm de haut, 640 g', 'tresbon', 'serie origine estimation', 6100, 31, 22, 'Chiffre d’un ancien propriétaire gravé sur la panse.', ''],
  ['flacon-email', 1, 'accessoires', 'Travail français', 'Flacon à parfum de sac', 'Émail vert, or, diamants, rubis', 'Vert', 'vert', 'Vers 1890', '5,2 cm', 'parfait', 'serie boite carte', 3300, 58, 24, 'Aucun défaut.', ''],
  ['bracelet-emeraudes', 2, 'joaillerie', 'Travail européen', 'Bracelet aux émeraudes', 'Or, émeraudes gravées, cristaux', 'Vert et or', 'vert', 'XVIIIe siècle', '17,5 cm', 'patine', 'ticket gemmo serie estimation boite', 24000, 58, 23, 'Fermoir remplacé vers 1950.', '', { discrete: true, negociable: false }],
  ['carafe-bleue', 1, 'table', 'Travail français', 'Carafe bleue moulée', 'Cristal moulé', 'Bleu', 'bleu', 'Vers 1835', '29 cm de haut', 'tresbon', 'origine serie', 980, 31, 25, 'Traces au col.', ''],
  ['chale', 1, 'accessoires', 'Travail écossais', 'Châle carré à rosace', 'Laine et soie', 'Rouge', 'rouge', 'Vers 1860', '168 × 168 cm', 'patine', 'serie carte etiquettes', 1650, 112, 28, 'Deux reprises anciennes, franges complètes.', ''],
  ['coupe-argent', 2, 'table', 'Travail américain', 'Grande coupe sur pied', 'Argent, intérieur vermeil', 'Argent', 'argent', '1873', '34 cm de large, 2,9 kg', 'tresbon', 'serie origine estimation boite', 11900, 31, 26, 'Une bosse légère sous le pied.', '', { discrete: true }],
  ['peigne-muguet', 2, 'accessoires', 'Travail français', 'Peigne au muguet', 'Corne, perles, émail', 'Blond', 'blanc', 'Vers 1900', '15 cm', 'tresbon', 'serie carte boite', 4700, 58, 27, 'Une dent consolidée.', ''],
  // Pièces de la personne connectée
  ['escarpins-velours', 1, 'chaussures', 'Hestrange', 'Escarpins en daim', 'Daim, semelle cuir', 'Rouge', 'rouge', '2024', 'Pointure 39, talon 100 mm', 'parfait', 'ticket boite housse', 540, 147, 8, 'Aucun défaut.', 'Essayés chez moi, jamais portés dehors.'],
  ['camee', 1, 'joaillerie', 'Travail italien', 'Pendentif camée', 'Or, agate gravée', 'Rouge et noir', 'rouge', 'Vers 1868', '5,4 cm', 'tresbon', 'estimation serie carte boite', 3900, 147, 12, 'Bélière ressoudée.', 'Hérité de ma grand-mère.'],
  ['cafetiere', 2, 'table', 'Travail américain', 'Cafetière japonisante', 'Argent martelé', 'Argent', 'argent', 'Vers 1879', '24 cm de haut', 'patine', 'serie origine carte', 7400, 147, 30, 'Une réparation ancienne à l’anse.', '', { statut: 'vendue' }],
  ['appareil', 1, 'ecriture', 'Fabrication allemande', 'Appareil photo télémétrique', 'Métal chromé, cuir', 'Argent et noir', 'argent', 'Vers 1957', 'Boîtier et objectif 50 mm', 'tresbon', 'ticket serie boite', 890, 98, 33, 'Cuir intact, vitesse lente à réviser.', '', { statut: 'vendue' }],
];

export const PIECES = L.map(([id, fond, categorie, maison, titre, matiere, couleur, teinte, annee, mesures, etat, docs, prix, v, j, defauts, mot, o = {}]) => ({
  id, fond, categorie, maison, titre, matiere, couleur, teinte, annee, mesures, etat, docs: docs.split(' '), prix, vendeur: V[v], publie: il(j), expertise: il(j + 2), defauts, mot,
  photos: [id, `${id}-2`, `${id}-3`], negociable: true, discrete: false, statut: 'vente', ...o,
}));
PIECES.push({ id: 'a-verifier', fond: 1, categorie: 'sacs', maison: 'Hestrange', titre: 'Sac Régente 25', matiere: 'Veau box', couleur: 'Bordeaux', teinte: 'rouge', annee: '2020', mesures: '25 × 19 × 11 cm', etat: 'tresbon', docs: ['ticket', 'boite', 'serie'], prix: 4900, vendeur: V[76], soumis: il(1), defauts: 'Angles légèrement frottés.', mot: '', photos: ['sac-regente', 'sac-regente-2', 'sac-regente-3'], negociable: true, discrete: false, statut: 'verification' });

// Les pièces montrées hors du catalogue : la vitrine de l'accueil, les arrivées, et celles dont la fiche est publique.
export const VITRINE = ['sac-regente', 'montre-gousset', 'bague-emeraude', 'lampe-libellules', 'escarpins-satin'];
export const ARRIVEES = ['montre-meridienne', 'collier', 'sac-coralie', 'carafe-argent', 'pendule', 'escarpins-noeud', 'fauteuil-dore', 'camee'];
export const PUBLIQUES = [...VITRINE, ...ARRIVEES, 'boucles-perles'];

export const OFFRES = [
  { id: 'o1', piece: 'camee', de: '0063', ville: 'Milan', montant: 3500, mot: 'Je peux la régler aujourd’hui.', sens: 'recue', statut: 'attente', date: il(0.4) },
  { id: 'o2', piece: 'montre-meridienne', de: '0147', ville: 'Genève', montant: 13600, mot: '', sens: 'envoyee', statut: 'attente', date: il(1.2) },
];

export const VENTES = [
  { id: 'v1', piece: 'cafetiere', role: 'vendeur', prix: 7100, avec: { numero: '0040', ville: 'Bruxelles' }, etape: 1, dates: [il(2), il(1.6)] },
  { id: 'v2', piece: 'appareil', role: 'acheteur', prix: 890, avec: { numero: '0098', ville: 'Vienne' }, etape: 4, dates: [il(8), il(8), il(6), il(4), il(0.6)] },
];

// Les liens envoyés par les membres. Le propriétaire les voit tous et peut les bloquer.
export const INVITATIONS = [{ code: 'DV-7K2M', pour: 'Une amie de Milan', par: '0147', statut: 'membre', date: il(70) }, { code: 'DV-M4RS', pour: 'Nadia', par: '0058', statut: 'envoyee', date: il(2) }];
// Les comptes préparés par le propriétaire, chacun avec son code personnel.
export const ADMISSIONS = [{ code: 'DV-ADAM', numero: '0148', prenom: 'Adam', nom: 'Exemple', tel: '+33 6 00 00 00 24', courriel: 'adam@exemple.fr', ville: '', date: il(1) }];

export const MESSAGES = [{ de: 'conseil', texte: 'Bonjour Louise, le coursier peut passer prendre votre cafetière jeudi entre 10\u00a0h et 12\u00a0h. Cela vous convient-il\u00a0?', date: il(0.8) }];

export const CANDIDATURES = [
  { id: 'k1', prenom: 'Inès', nom: 'V.', ville: 'Lausanne', pays: 'Suisse', date: il(0.7), souhait: 'Vendre', motif: 'Je vide l’appartement de ma mère. Une quinzaine de pièces à vendre, sacs et bijoux.', parrains: [{ nom: 'Membre 0009', confirme: true }, { nom: 'Membre 0021', confirme: true }], piece: { categorie: 'sacs', maison: 'Hestrange', titre: 'Sac Coralie', docs: ['ticket', 'carte', 'serie', 'boite', 'housse'], photos: ['sac-coralie'], fond: 1 }, portes: { majeur: true, identite: true, preuve: true, charte: true }, grille: { entretien: [5, 4, 4, 4, 4], intention: [5, 4, 4] }, statut: 'attente' },
  { id: 'k2', prenom: 'Karim', nom: 'B.', ville: 'Alger', pays: 'Algérie', date: il(1.5), souhait: 'Acheter et vendre', motif: 'Je collectionne les montres. J’en vends deux pour en acheter une troisième.', parrains: [{ nom: 'Membre 0058', confirme: true }], piece: { categorie: 'montres', maison: 'Tavelle & Fils', titre: 'Montre Méridienne', docs: ['ticket', 'garantie', 'serie', 'boite', 'livret'], photos: ['montre-meridienne'], fond: 1 }, portes: { majeur: true, identite: false, preuve: true, charte: true }, grille: { entretien: [4, 4, 4, 4, 3], intention: [4, 4, 4] }, statut: 'attente' },
  { id: 'k3', prenom: 'Hélène', nom: 'M.', ville: 'Lyon', pays: 'France', date: il(2.2), souhait: 'Acheter', motif: 'Je cherche surtout des chaussures et des vêtements du soir.', parrains: [{ nom: 'Membre 0033', confirme: false }], piece: { categorie: 'chaussures', maison: 'Vauclair-Ney', titre: 'Escarpins Colonne', docs: ['ticket', 'boite', 'housse', 'serie', 'entretien', 'etiquetteBoutique'], photos: ['escarpins-satin'], fond: 4 }, portes: { majeur: true, identite: true, preuve: true, charte: true }, grille: { entretien: [3, 3, 3, 3, 2], intention: [3, 3, 3] }, statut: 'attente' },
  { id: 'k4', prenom: 'Théo', nom: 'R.', ville: 'Paris', pays: 'France', date: il(3.1), souhait: 'Vendre', motif: 'J’ai un stock de vingt sacs à vendre vite.', parrains: [{ nom: 'Membre 0072', confirme: false }], piece: { categorie: 'sacs', maison: 'Brisecourt', titre: 'Besace', docs: ['housse'], photos: ['sac-besace'], fond: 3 }, portes: { majeur: true, identite: false, preuve: false, charte: true }, grille: {}, statut: 'attente' },
];

// Aide à la saisie : maisons réelles, citées pour décrire les pièces des membres (aucun lien avec elles)
export const MAISONS = ['Alaïa', 'Audemars Piguet', 'Balenciaga', 'Boucheron', 'Bottega Veneta', 'Breguet', 'Brunello Cucinelli', 'Bulgari', 'Burberry', 'Cartier', 'Celine', 'Chanel', 'Chaumet', 'Chloé', 'Chopard', 'Christian Louboutin', 'Christofle', 'Dior', 'Dolce & Gabbana', 'Fendi', 'Givenchy', 'Goyard', 'Graff', 'Gucci', 'Hermès', 'Jaeger-LeCoultre', 'Jimmy Choo', 'John Lobb', 'Lanvin', 'Loewe', 'Loro Piana', 'Louis Vuitton', 'Manolo Blahnik', 'Messika', 'Miu Miu', 'Moncler', 'Montblanc', 'Moynat', 'Omega', 'Patek Philippe', 'Piaget', 'Prada', 'Rimowa', 'Roger Dubuis', 'Rolex', 'Saint Laurent', 'S.T. Dupont', 'Tiffany & Co.', 'Tom Ford', 'Tudor', 'Vacheron Constantin', 'Valentino', 'Van Cleef & Arpels', 'Zenith'];

// Données d'exemple. Maisons, membres, pièces et prix sont inventés ; les photos sont décrites dans projets/devolu/PHOTOS.md.
const il = (jours) => new Date(Date.now() - jours * 864e5).toISOString();

export const MOI = { numero: '0147', prenom: 'Louise', ville: 'Genève', depuis: il(420), reglages: { ville: true, discrete: false, courriel: false } };
export const CONSEIL = { prenom: 'Camille', role: 'votre conseiller', heures: 'Du lundi au samedi, 9 h à 19 h' };

const V = { 31: { numero: '0031', ville: 'Paris', ventes: 4 }, 9: { numero: '0009', ville: 'Genève', ventes: 7 }, 58: { numero: '0058', ville: 'Dubaï', ventes: 1 }, 112: { numero: '0112', ville: 'Bruxelles', ventes: 2 }, 76: { numero: '0076', ville: 'Londres', ventes: 3 }, 21: { numero: '0021', ville: 'Lyon', ventes: 6 }, 98: { numero: '0098', ville: 'Vienne', ventes: 0 }, 147: { numero: '0147', ville: 'Genève', ventes: 1 } };

// id, fond, catégorie, maison, titre, matière, couleur, famille de couleur, année, mesures, état, papiers, prix, vendeur, jours en ligne, défauts, histoire, options
const L = [
  ['sac-regente', 1, 'sacs', 'Hestrange', 'Sac Régente 28', 'Veau box, fermoir doré', 'Noir', 'noir', '2021', '28 × 21 × 12 cm', 'parfait', 'ticket carte serie boite housse cadenas entretien', 6200, 31, 1, 'Une micro-rayure sur le fermoir, visible à la lumière rasante.', 'Porté deux fois. Vendu parce que je préfère un format plus grand.'],
  ['montre-meridienne', 1, 'montres', 'Tavelle & Fils', 'Montre Méridienne 38', 'Or rose, bracelet alligator', 'Cadran argenté', 'or', '2019', '38 mm, remontage manuel', 'tresbon', 'ticket garantie serie boite livret revision', 14800, 9, 5, 'Deux marques légères sur la boucle. Bracelet changé en 2024.', 'Révisée en mars 2026, facture jointe.'],
  ['solitaire', 1, 'joaillerie', 'Orsenne', 'Bague solitaire', 'Or rose 18 carats, diamant rond de 1,20 carat', 'Or rose', 'or', '2022', 'Tour de doigt 52', 'parfait', 'ticket gemmo serie boite carte estimation', 11900, 58, 2, 'Aucun défaut relevé par l’expert.', 'Le certificat du diamant et la facture sont joints.', { negociable: false }],
  ['sac-cognac', 1, 'sacs', 'Hestrange', 'Sac Boucle', 'Veau lisse', 'Cognac', 'orange', '2024', '24 × 18 × 9 cm', 'tresbon', 'ticket carte serie boite housse', 3400, 112, 3, 'Une marque légère sous le rabat.', 'Porté un été. Je l’ai aussi en noir.'],
  ['fauteuil', 2, 'art', 'Ostrel', 'Fauteuil Voile', 'Cuir pleine fleur, acier laqué noir', 'Ivoire', 'blanc', '2020', '82 × 78 × 74 cm', 'tresbon', 'ticket serie origine entretien', 4900, 21, 7, 'Deux traces claires au dos de l’assise.', 'Vendu parce que je déménage.'],
  ['escarpins-noirs', 1, 'chaussures', 'Vauclair-Ney', 'Escarpins Minuit', 'Veau lisse, semelle cuir', 'Noir', 'noir', '2025', 'Pointure 38, talon 95 mm', 'tresbon', 'ticket boite housse etiquetteBoutique', 690, 112, 6, 'Semelles marquées. Le cuir est intact.', 'Portés une fois, pour un dîner.'],
  ['montre-fine', 1, 'montres', 'Tavelle & Fils', 'Montre Ligne 40', 'Or rose, bracelet en veau', 'Cadran blanc', 'blanc', '2023', '40 mm, 6 mm d’épaisseur', 'parfait', 'ticket garantie serie boite livret', 9800, 9, 4, 'Aucun défaut.', 'Reçue en cadeau, portée trois fois.'],
  ['sac-coralie', 1, 'sacs', 'Hestrange', 'Sac Coralie à chaîne', 'Veau grainé, chaîne dorée', 'Rouge vif', 'rouge', '2023', '20 × 15 × 6 cm', 'parfait', 'ticket carte serie boite housse', 2450, 112, 9, 'Aucun défaut.', 'Cadeau reçu en double.'],
  ['bague-ovale', 2, 'joaillerie', 'Orsenne', 'Bague diamant ovale', 'Or jaune, diamant ovale, anneau pavé de diamants', 'Or jaune', 'or', '2021', 'Tour de doigt 54', 'parfait', 'ticket gemmo serie boite estimation', 28500, 58, 5, 'Aucun défaut relevé par l’expert.', 'Certificat de laboratoire joint.', { negociable: false }],
  ['sac-week-end', 1, 'bagages', 'Brisecourt', 'Sac de voyage 48 heures', 'Veau lisse', 'Brun', 'marron', '2022', '42 × 30 × 18 cm', 'tresbon', 'ticket serie housse entretien', 2900, 76, 8, 'Angles légèrement marqués.', 'A fait trois voyages en cabine.'],
  ['lunettes-ecaille', 1, 'accessoires', 'Malvoise', 'Lunettes Olympe', 'Acétate écaille, verres teintés', 'Écaille', 'marron', '2024', 'Largeur 142 mm', 'parfait', 'ticket boite carte', 420, 98, 10, 'Aucun défaut.', 'Étui et chiffon d’origine.'],
  ['bottines', 1, 'chaussures', 'Vauclair-Ney', 'Bottines Alba', 'Veau lisse et façon crocodile', 'Brun foncé', 'marron', '2024', 'Pointure 38,5, talon 95 mm', 'parfait', 'ticket boite housse', 880, 112, 12, 'Aucun défaut.', 'Jamais portées dehors.'],
  ['vase-lune', 2, 'art', 'Corvenne', 'Vase Lune', 'Grès, pièce faite à la main', 'Sable', 'beige', '2023', '38 cm de haut', 'parfait', 'origine serie estimation', 1650, 21, 13, 'Aucun éclat.', 'Signé et numéroté sous la base.'],
  ['trench', 1, 'vetements', 'Brisecourt', 'Trench long', 'Coton et lin, boutons en corne', 'Beige', 'beige', '2023', 'Taille 40, longueur 122 cm', 'tresbon', 'ticket etiquettes housse entretien', 1350, 76, 14, 'Un bouton recousu.', 'Nettoyé en teinturerie, reçu joint.'],
  ['cabas', 1, 'sacs', 'Hestrange', 'Cabas Gris 34', 'Veau façon crocodile', 'Gris', 'gris', '2022', '34 × 29 × 14 cm', 'tresbon', 'ticket carte serie housse', 2100, 31, 15, 'Anses légèrement patinées.', 'Assez grand pour un ordinateur.'],
  ['sac-structure', 1, 'sacs', 'Brisecourt', 'Sac Architecte', 'Veau lisse, fermoir doré', 'Rose poudré', 'rose', '2024', '26 × 24 × 12 cm', 'parfait', 'ticket serie boite housse', 2250, 76, 17, 'Aucun défaut.', 'Acheté à Milan, facture jointe.'],
  ['escarpins-satin', 1, 'chaussures', 'Vauclair-Ney', 'Escarpins Colonne', 'Satin de soie, talon laiton', 'Bronze', 'marron', '2025', 'Pointure 38,5, talon 65 mm', 'tresbon', 'ticket boite housse etiquetteBoutique', 620, 112, 18, 'Semelles marquées, satin sans accroc.', 'Portés une soirée.'],
  ['lampe-bras', 1, 'art', 'Ostrel', 'Lampe Facette', 'Acier laqué noir, laiton', 'Noir et laiton', 'noir', '2021', '62 cm de haut, deux articulations', 'tresbon', 'ticket origine serie', 780, 21, 19, 'Une rayure sur le socle.', ''],
  ['veste-marine', 1, 'vetements', 'Brisecourt', 'Veste droite sur mesure', 'Laine peignée', 'Bleu marine', 'bleu', '2023', 'Taille 50, mesures à plat au dossier', 'parfait', 'ticket etiquettes housse entretien', 1450, 76, 20, 'Aucun défaut.', 'Portée trois fois. Le pantalon est vendu avec.'],
  ['sac-reporter', 1, 'sacs', 'Brisecourt', 'Sac Reporter', 'Veau grainé, bandoulière réglable', 'Bleu nuit', 'bleu', '2023', '23 × 16 × 8 cm', 'tresbon', 'ticket serie housse', 1290, 76, 21, 'Légères traces sur la boucle.', ''],
  ['lunettes-noires', 1, 'accessoires', 'Malvoise', 'Lunettes Diva', 'Acétate noir, verres foncés', 'Noir', 'noir', '2025', 'Largeur 145 mm', 'parfait', 'ticket boite carte', 390, 98, 22, 'Aucun défaut.', ''],
  ['sac-besace', 1, 'sacs', 'Brisecourt', 'Besace Aurore', 'Nubuck, anneau doré', 'Rose poudré', 'rose', '2022', '23 × 19 × 9 cm', 'tresbon', 'ticket serie housse', 1180, 76, 24, 'Rabat légèrement patiné au centre.', 'Je ne la porte plus depuis un an.', { discrete: true }],
  // Pièces de la personne connectée
  ['escarpins-velours', 1, 'chaussures', 'Hestrange', 'Escarpins en daim', 'Daim, semelle cuir', 'Rouge', 'rouge', '2024', 'Pointure 39, talon 100 mm', 'parfait', 'ticket boite housse', 540, 147, 8, 'Aucun défaut.', 'Essayés chez moi, jamais portés dehors.'],
  ['jonc', 2, 'joaillerie', 'Orsenne', 'Bracelet jonc', 'Or jaune 18 carats, bord perlé', 'Or jaune', 'or', '2020', '17 cm, 22 g', 'tresbon', 'ticket estimation serie carte boite', 3900, 147, 12, 'Micro-rayures d’usage.', 'Un cadeau que je ne porte plus.'],
  ['vase-ocre', 1, 'art', 'Corvenne', 'Vase Ocre', 'Grès émaillé mat', 'Ocre', 'orange', '2022', '44 cm de haut', 'parfait', 'origine serie carte', 1900, 147, 30, 'Aucun éclat.', '', { statut: 'vendue' }],
  ['lunettes-claires', 1, 'accessoires', 'Malvoise', 'Lunettes Olympe, série claire', 'Acétate écaille, verres teintés', 'Écaille', 'marron', '2023', 'Largeur 142 mm', 'tresbon', 'ticket boite', 360, 98, 33, 'Micro-rayures sur une branche.', '', { statut: 'vendue', photos: ['lunettes-ecaille', 'lunettes-ecaille-2', 'lunettes-ecaille-3'] }],
];

export const PIECES = L.map(([id, fond, categorie, maison, titre, matiere, couleur, teinte, annee, mesures, etat, docs, prix, v, j, defauts, mot, o = {}]) => ({
  id, fond, categorie, maison, titre, matiere, couleur, teinte, annee, mesures, etat, docs: docs.split(' '), prix, vendeur: V[v], publie: il(j), expertise: il(j + 2), defauts, mot,
  photos: [id, `${id}-2`, `${id}-3`], negociable: true, discrete: false, statut: 'vente', ...o,
}));
PIECES.push({ id: 'a-verifier', fond: 1, categorie: 'sacs', maison: 'Hestrange', titre: 'Sac Régente 25', matiere: 'Veau box', couleur: 'Noir', teinte: 'noir', annee: '2020', mesures: '25 × 19 × 11 cm', etat: 'tresbon', docs: ['ticket', 'boite', 'serie'], prix: 4900, vendeur: V[76], soumis: il(1), defauts: 'Angles légèrement frottés.', mot: '', photos: ['sac-regente', 'sac-regente-2', 'sac-regente-3'], negociable: true, discrete: false, statut: 'verification' });

// Les pièces montrées hors du catalogue : la vitrine de l'accueil (avec le grand mot écrit derrière), les arrivées, et celles dont la fiche est publique.
export const MOTS = { 'montre-fine': 'Montre', 'sac-cognac': 'Sac', 'lunettes-noires': 'Lunettes', solitaire: 'Bague', fauteuil: 'Fauteuil' };
export const VITRINE = Object.keys(MOTS);
export const ARRIVEES = ['sac-reporter', 'bague-ovale', 'veste-marine', 'lunettes-ecaille', 'trench', 'vase-lune', 'escarpins-noirs', 'sac-regente'];
export const PUBLIQUES = [...VITRINE, ...ARRIVEES, 'montre-meridienne'];

export const OFFRES = [
  { id: 'o1', piece: 'jonc', de: '0063', ville: 'Milan', montant: 3500, mot: 'Je peux la régler aujourd’hui.', sens: 'recue', statut: 'attente', date: il(0.4) },
  { id: 'o2', piece: 'montre-meridienne', de: '0147', ville: 'Genève', montant: 13600, mot: '', sens: 'envoyee', statut: 'attente', date: il(1.2) },
];

export const VENTES = [
  { id: 'v1', piece: 'vase-ocre', role: 'vendeur', prix: 1850, avec: { numero: '0040', ville: 'Bruxelles' }, etape: 1, dates: [il(2), il(1.6)] },
  { id: 'v2', piece: 'lunettes-claires', role: 'acheteur', prix: 360, avec: { numero: '0098', ville: 'Vienne' }, etape: 4, dates: [il(8), il(8), il(6), il(4), il(0.6)] },
];

// Les liens envoyés par les membres. Le propriétaire les voit tous et peut les bloquer.
export const INVITATIONS = [{ code: 'DV-7K2M', pour: 'Une amie de Milan', par: '0147', statut: 'membre', date: il(70) }, { code: 'DV-M4RS', pour: 'Nadia', par: '0058', statut: 'envoyee', date: il(2) }];
// Les comptes préparés par le propriétaire, chacun avec son code personnel.
export const ADMISSIONS = [{ code: 'DV-ADAM', numero: '0148', prenom: 'Adam', nom: 'Exemple', tel: '+33 6 00 00 00 24', courriel: 'adam@exemple.fr', ville: '', date: il(1) }];

export const MESSAGES = [{ de: 'conseil', texte: 'Bonjour Louise, le coursier peut passer prendre votre vase jeudi entre 10\u00a0h et 12\u00a0h. Cela vous convient-il\u00a0?', date: il(0.8) }];

export const CANDIDATURES = [
  { id: 'k1', prenom: 'Inès', nom: 'V.', ville: 'Lausanne', pays: 'Suisse', date: il(0.7), souhait: 'Vendre', motif: 'Je vide l’appartement de ma mère. Une quinzaine de pièces à vendre, sacs et bijoux.', parrains: [{ nom: 'Membre 0009', confirme: true }, { nom: 'Membre 0021', confirme: true }], piece: { categorie: 'sacs', maison: 'Hestrange', titre: 'Sac Coralie', docs: ['ticket', 'carte', 'serie', 'boite', 'housse'], photos: ['sac-coralie'], fond: 1 }, portes: { majeur: true, identite: true, preuve: true, charte: true }, grille: { entretien: [5, 4, 4, 4, 4], intention: [5, 4, 4] }, statut: 'attente' },
  { id: 'k2', prenom: 'Karim', nom: 'B.', ville: 'Alger', pays: 'Algérie', date: il(1.5), souhait: 'Acheter et vendre', motif: 'Je collectionne les montres. J’en vends deux pour en acheter une troisième.', parrains: [{ nom: 'Membre 0058', confirme: true }], piece: { categorie: 'montres', maison: 'Tavelle & Fils', titre: 'Montre Méridienne', docs: ['ticket', 'garantie', 'serie', 'boite', 'livret'], photos: ['montre-meridienne'], fond: 1 }, portes: { majeur: true, identite: false, preuve: true, charte: true }, grille: { entretien: [4, 4, 4, 4, 3], intention: [4, 4, 4] }, statut: 'attente' },
  { id: 'k3', prenom: 'Hélène', nom: 'M.', ville: 'Lyon', pays: 'France', date: il(2.2), souhait: 'Acheter', motif: 'Je cherche surtout des chaussures et des vêtements du soir.', parrains: [{ nom: 'Membre 0033', confirme: false }], piece: { categorie: 'chaussures', maison: 'Vauclair-Ney', titre: 'Escarpins Colonne', docs: ['ticket', 'boite', 'housse', 'serie', 'entretien', 'etiquetteBoutique'], photos: ['escarpins-satin'], fond: 4 }, portes: { majeur: true, identite: true, preuve: true, charte: true }, grille: { entretien: [3, 3, 3, 3, 2], intention: [3, 3, 3] }, statut: 'attente' },
  { id: 'k4', prenom: 'Théo', nom: 'R.', ville: 'Paris', pays: 'France', date: il(3.1), souhait: 'Vendre', motif: 'J’ai un stock de vingt sacs à vendre vite.', parrains: [{ nom: 'Membre 0072', confirme: false }], piece: { categorie: 'sacs', maison: 'Brisecourt', titre: 'Besace', docs: ['housse'], photos: ['sac-besace'], fond: 3 }, portes: { majeur: true, identite: false, preuve: false, charte: true }, grille: {}, statut: 'attente' },
];

// Aide à la saisie : maisons réelles, citées pour décrire les pièces des membres (aucun lien avec elles)
export const MAISONS = ['Alaïa', 'Audemars Piguet', 'Balenciaga', 'Boucheron', 'Bottega Veneta', 'Breguet', 'Brunello Cucinelli', 'Bulgari', 'Burberry', 'Cartier', 'Celine', 'Chanel', 'Chaumet', 'Chloé', 'Chopard', 'Christian Louboutin', 'Christofle', 'Dior', 'Dolce & Gabbana', 'Fendi', 'Givenchy', 'Goyard', 'Graff', 'Gucci', 'Hermès', 'Jaeger-LeCoultre', 'Jimmy Choo', 'John Lobb', 'Lanvin', 'Loewe', 'Loro Piana', 'Louis Vuitton', 'Manolo Blahnik', 'Messika', 'Miu Miu', 'Moncler', 'Montblanc', 'Moynat', 'Omega', 'Patek Philippe', 'Piaget', 'Prada', 'Rimowa', 'Roger Dubuis', 'Rolex', 'Saint Laurent', 'S.T. Dupont', 'Tiffany & Co.', 'Tom Ford', 'Tudor', 'Vacheron Constantin', 'Valentino', 'Van Cleef & Arpels', 'Zenith'];

// Tout ce qu'un acheteur change pour mettre la plateforme à son nom. Le serveur lit le même fichier.
// Les couleurs sont dans css/theme.css, le logo dans img/logo.svg et img/icone.svg.
export const MARQUE = {
  nom: 'Filmini',
  arabe: 'فيلميني',
  promesse: 'Une photo du produit. Une vidéo qui le vend.',
  whatsapp: '',            // ex. 213550000000 : affiche « Payer par BaridiMob ou CCP » avec un code de recharge
  mail: '',                // adresse de contact affichée dans les conditions
  bienvenue: 20,           // crédits offerts à la première connexion
  garde: 60,               // jours pendant lesquels les créations restent en ligne
};
// Dinars pour un dollar au marché parallèle, celui que paie vraiment le propriétaire. À mettre à jour : les tests et la gestion s'en servent.
export const TAUX = 253;
// Un crédit coûte environ 0,005 $ au fournisseur. projets/filmini/test/marge.test.mjs refuse un pack vendu trop bas.
export const PACKS = [
  { id: 'essai', nom: 'Essai', credits: 400, da: 1000, eur: 5, dit: 'Pour un premier produit' },
  { id: 'boutique', nom: 'Boutique', credits: 1300, da: 3000, eur: 14, dit: 'Pour un catalogue qui tourne', phare: true },
  { id: 'atelier', nom: 'Atelier', credits: 4500, da: 9900, eur: 45, dit: 'Pour les agences et les classes' },
];

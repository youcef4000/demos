// Formation Sites & Apps : pas encore ouverte (décembre 2026 : leçons et voix off en cours).
// Tant que DEV_OPEN vaut false, elle est présentée partout comme « bientôt disponible » :
// - pages publiques (landing et /ia/) : panneau et section marqués « Bientôt disponible », sans prix ;
//   le formulaire propose Créative, IA et le Pack complet (Créative + IA), Sites & Apps grisée « Bientôt » ;
//   le pack à trois formations n'est plus proposé ; les nombres de leçons ne comptent que les formations ouvertes ;
// - espace étudiant : la formation reste visible, mais ses leçons sont fermées (« Bientôt disponible »),
//   sauf pour l'équipe et le formateur.
// Rien n'est supprimé (programme, leçons, textes, prix dans les réglages). Pour l'ouvrir : DEV_OPEN = true,
// puis node tools/hooked-academy/compteurs.mjs (nombres écrits dans le HTML).

export const DEV_OPEN = false;

/** Formations ouvertes à l'inscription. */
export const OPEN_TRACKS = DEV_OPEN ? ['creative', 'ia', 'dev'] : ['creative', 'ia'];
/** La formation est-elle ouverte ? */
export const trackOpen = (track) => track !== 'dev' || DEV_OPEN;

// Formules : prix de base (en dinars) et noms envoyés à Meta. Une seule source pour la page (data/offres.js,
// assets/js/suivi.js : pixel du navigateur) et pour le serveur (server/index.mjs → server/plateforme.js : API Conversions).
// L'équipe peut changer les prix dans l'espace équipe (Réglages) : ces valeurs-là passent avant celles d'ici.
// « both » = Créative + IA ; « dev » = Formation Sites & Apps ; « all » = les trois formations.
import { DEV_OPEN } from './sites-apps.js';

export const PRIX = { creative: 20000, ia: 25000, both: 35000, dev: 30000, all: 50000 };

// Nom de la formule dans les événements Meta : toujours en français, pour des rapports lisibles quelle que soit la langue
export const NOMS_META = { creative: 'Formation Créative', ia: 'Formation IA', dev: 'Formation Sites & Apps', both: DEV_OPEN ? 'Pack Créative + IA' : 'Pack complet (Créative + IA)', all: 'Pack complet' };

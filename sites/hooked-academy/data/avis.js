// Avis des élèves montrés sur les deux landings (/ et /ia/), dans la section « Avis » (assets/js/avis.js).
// Liste vide : la section ne s'affiche pas. Seulement de vrais avis, publiés avec l'accord de la personne :
// un prénom et une ville, jamais de nom de famille ni de numéro de téléphone (à flouter sur les captures).
//
// Fichiers et entrées préparés par tools/hooked-academy/avis.py (son en .m4a, forme d'onde, image en .webp) :
//   { type: 'audio', src: 'assets/avis/01.m4a', dur: 42, pics: [12, 40, 88, …], nom: 'Prénom', ville: 'Ville',
//     formation: 'creative' | 'ia' | 'both', texte: { fr: '…', en: '…', ar: '…' } }          (texte : facultatif)
//   { type: 'image', src: 'assets/avis/02.webp', w: 1080, h: 1440, nom: 'Prénom', ville: 'Ville', formation: 'ia',
//     texte: { fr: 'ce que dit le message' } }                                       (texte : lu par les lecteurs d'écran)
// Les avis de la formation de la page passent en premier.
export const AVIS = [];

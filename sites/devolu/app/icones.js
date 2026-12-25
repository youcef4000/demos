// Pictogrammes au trait, dessinés pour Dévolu (grille de 24).
const T = {
  accueil: 'M4 20V10.5L12 4l8 6.5V20M9.5 20v-6h5v6',
  cabinet: 'M4 3.5h16v17H4zM12 3.5v17M9.6 11v2.4M14.4 11v2.4M6.5 20.5V22M17.5 20.5V22',
  deposer: 'M12 5v14M5 12h14',
  pieces: 'M3.5 8.5h17v11h-17zM8 8.5C8 4 16 4 16 8.5M12 12.5v2.6',
  offres: 'M4 5h16v11.5H11L6.5 20v-3.5H4zM8 9h8M8 12.3h5',
  ventes: 'M3 12h3m12 0h3M12 5.5l6.5 6.5-6.5 6.5L5.5 12zM12 9.4l2.6 2.6-2.6 2.6L9.4 12z',
  coffre: 'M3.5 4.5h17v14h-17zM12 8.2a3.3 3.3 0 100 6.6 3.3 3.3 0 000-6.6M12 8.2V6.6M12 16.4v-1.6M8.7 11.5H7.1M16.9 11.5h-1.6M6.5 18.5V20M17.5 18.5V20',
  invitations: 'M3.5 6h17v12.5h-17zM3.5 6l8.5 7 8.5-7M12 13v0',
  messages: 'M12 4.2v1.6M4.5 17.5h15M6 17.5c0-7 2.4-11.2 6-11.2s6 4.2 6 11.2M10.4 20h3.2',
  profil: 'M12 4a4 4 0 100 8 4 4 0 000-8M4.5 20.5c.6-4 3.4-6 7.5-6s6.9 2 7.5 6',
  plus: 'M4 7h16M4 12h16M4 17h16',
  oeil: 'M2.5 12S6 5.8 12 5.8 21.5 12 21.5 12 18 18.2 12 18.2 2.5 12 2.5 12zM12 9.4a2.6 2.6 0 100 5.2 2.6 2.6 0 000-5.2',
  voile: 'M5 4h14c-1 5 1 9 0 16-2-1.5-3.2 1-5 0s-3 1-4.7 0S6.5 21 5 20C6 14 4 9 5 4z',
  retour: 'M14.5 5l-7 7 7 7',
};
export const icone = (n) => `<svg class="ico" viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="${T[n]}" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"/></svg>`;

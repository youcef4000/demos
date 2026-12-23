// Palette et apparence, appliquées avant le premier affichage pour que la page ne clignote pas.
// Script classique (pas un module) : chargé en tête de index.html, repris ensuite par app.js.
(() => {
  // [accent, herbe, zeste] : les trois couleurs montrées dans les réglages. Les palettes complètes sont dans style.css.
  const PALETTES = {
    tomate: ['#d9341f', '#1f7a3d', '#ffc928'],
    citron: ['#0b7d62', '#4b7410', '#ffde2e'],
    safran: ['#c9480a', '#5a6e12', '#fbb913'],
    fraise: ['#d11f55', '#4a761c', '#ffd166'],
    figue: ['#7a2a8c', '#4c7426', '#ffb81f'],
    faience: ['#1d57c7', '#0c7681', '#ffd52e'],
  };
  // « Au fil des saisons » : hiver, printemps, été, automne.
  const SAISONS = ['safran', 'fraise', 'tomate', 'figue'];
  const saison = (d = new Date()) => SAISONS[Math.floor(((d.getMonth() + 1) % 12) / 3)];

  function appliquer(etat) {
    const html = document.documentElement;
    const choix = etat.palette === 'saison' ? saison() : etat.palette;
    const palette = Object.hasOwn(PALETTES, choix) ? choix : 'tomate';
    const sombre = etat.theme === 'sombre' || (etat.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    html.dataset.palette = palette;
    html.dataset.theme = sombre ? 'sombre' : 'clair';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', sombre ? '#1c2320' : PALETTES[palette][0]);
  }

  let retenu = {};
  try {
    retenu = JSON.parse(localStorage.getItem('benna.v1') || '{}') || {};
  } catch {
    /* stockage indisponible : palette par défaut */
  }
  // Avant la version 3, « automatique » était le réglage d'origine et assombrissait l'application à l'insu de l'utilisateur.
  if (!(retenu.v >= 3)) retenu.theme = 'clair';
  window.BennaTheme = { PALETTES, saison, appliquer };
  appliquer(retenu);
  if (['fr', 'ar', 'en'].includes(retenu.lang)) {
    document.documentElement.lang = retenu.lang;
    document.documentElement.dir = retenu.lang === 'ar' ? 'rtl' : 'ltr';
  }
})();

// Palette et apparence, appliquées avant le premier affichage pour que la page ne clignote pas.
// Script classique (pas un module) : chargé en tête de index.html, repris ensuite par app.js.
(() => {
  // [accent, herbe, zeste] : les trois couleurs montrées dans les réglages. Les palettes complètes sont dans style.css.
  const PALETTES = {
    sale: {
      tomate: ['#d9341f', '#1f7a3d', '#ffc928'],
      citron: ['#0b7d62', '#4b7410', '#ffde2e'],
      safran: ['#c9480a', '#5a6e12', '#fbb913'],
      faience: ['#1d57c7', '#0c7681', '#ffd52e'],
    },
    sucre: {
      fraise: ['#cf2261', '#4a761c', '#ffd166'],
      pistache: ['#4d7a1f', '#c02a5c', '#ffd98a'],
      caramel: ['#a1500f', '#8c2f52', '#ffcf7d'],
      figue: ['#7a2a8c', '#4c7426', '#ffb81f'],
    },
  };
  // « Au fil des saisons » : hiver, printemps, été, automne.
  const SAISONS = { sale: ['faience', 'citron', 'tomate', 'safran'], sucre: ['caramel', 'fraise', 'pistache', 'figue'] };
  const saison = (monde = 'sale', d = new Date()) => SAISONS[monde][Math.floor(((d.getMonth() + 1) % 12) / 3)];

  // Chaque univers a ses couleurs, ses formes et ses titres : `data-monde` et `data-palette` pilotent style.css.
  function appliquer(etat, univers = etat.monde) {
    const html = document.documentElement;
    const monde = univers === 'sucre' ? 'sucre' : 'sale';
    const voulue = monde === 'sucre' ? etat.paletteSucre : etat.palette;
    const choix = voulue === 'saison' ? saison(monde) : voulue;
    const palette = Object.hasOwn(PALETTES[monde], choix) ? choix : Object.keys(PALETTES[monde])[0];
    const sombre = etat.theme === 'sombre' || (etat.theme === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
    html.dataset.monde = monde;
    html.dataset.palette = palette;
    html.dataset.theme = sombre ? 'sombre' : 'clair';
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', sombre ? '#1c2320' : PALETTES[monde][palette][0]);
  }

  let retenu = {};
  try {
    retenu = JSON.parse(localStorage.getItem('benna.v1') || '{}') || {};
  } catch {
    /* stockage indisponible : palette par défaut */
  }
  // Avant la version 3, « automatique » était le réglage d'origine et assombrissait l'application à l'insu de l'utilisateur.
  if (!(retenu.v >= 3)) retenu.theme = 'clair';
  // Avant la version 4, il n'y avait qu'une palette : celles de pâtisserie passent côté sucré.
  if (!(retenu.v >= 4) && Object.hasOwn(PALETTES.sucre, retenu.palette)) retenu.paletteSucre = retenu.palette;
  window.BennaTheme = { PALETTES, saison, appliquer };
  appliquer(retenu);
  if (['fr', 'ar', 'en'].includes(retenu.lang)) {
    document.documentElement.lang = retenu.lang;
    document.documentElement.dir = retenu.lang === 'ar' ? 'rtl' : 'ltr';
  }
})();

import { PAYS, RAYONS } from './data/index.js';
import { esc } from './ui.js';
import { LANGUES, TITRES_ACCUEIL, UNITES, GROUPES, MATERIEL } from './admin-contenu.js';

const LIBELLES = { fr: 'Français', ar: 'Arabe', en: 'Anglais' };
const choix = (valeurs) => Object.entries(valeurs);
const options = (valeurs, actif) => valeurs.map(([valeur, nom]) => `<option value="${esc(valeur)}" ${String(actif ?? '') === String(valeur) ? 'selected' : ''}>${esc(nom)}</option>`).join('');
const attrs = (id) => id ? ` data-champ="${esc(id)}"` : '';
const label = (titre, html, classe = '') => `<label class="admin-champ ${classe}"><span>${esc(titre)}</span>${html}</label>`;
const bouton = (action, texte, data = '', style = 'secondaire') => `<button type="button" class="admin-${style}" data-action="${esc(action)}"${data}>${esc(texte)}</button>`;
const ident = (id) => ` data-id="${esc(id)}"`;
const select = (id, titre, valeurs, actif, extra = '') => label(titre, `<select${attrs(id)}${extra}>${options(valeurs, actif)}</select>`);
const texte = (id, titre, valeur, extra = '') => label(titre, `<input type="text"${attrs(id)} value="${esc(valeur)}"${extra}>`);
const entier = (id, titre, valeur, min, max, step = 1) => label(titre, `<input type="number"${attrs(id)} value="${esc(valeur)}" min="${min}" max="${max}" step="${step}">`);
const caseACocher = (id, titre, valeur) => `<label class="admin-case"><input type="checkbox"${attrs(id)}${valeur ? ' checked' : ''}>${esc(titre)}</label>`;

function langues(chemin, titre, contenu, long = false) {
  return `<div class="admin-variable"><p><strong>${esc(titre)}</strong></p><div class="admin-triple admin-groupe">
    ${LANGUES.map((l) => {
      const dir = l === 'ar' ? 'rtl' : 'ltr';
      return long
        ? label(LIBELLES[l], `<textarea rows="3"${attrs(chemin + '.' + l)} lang="${l}" dir="${dir}">${esc(contenu?.[l])}</textarea>`)
        : texte(chemin + '.' + l, LIBELLES[l], contenu?.[l], ` lang="${l}" dir="${dir}"`);
    }).join('')}
  </div></div>`;
}

const carte = (titre, contenu, actions = '') => `<section class="admin-carte"><div class="admin-carte-entete"><h2>${esc(titre)}</h2>${actions}</div>${contenu}</section>`;
const choisir = (nom, liste, index, ajout) => `<div class="admin-carte admin-selecteur">${select(null, nom, liste, index, ' data-selection')}${ajout}</div>`;

function ranger(chemin, position, max) {
  const data = ` data-chemin="${esc(chemin)}"${ident(position)}`;
  return `<div class="admin-actions">
    ${bouton('monter', '↑', data + ' aria-label="Monter"' + (position === 0 ? ' disabled' : ''))}
    ${bouton('descendre', '↓', data + ' aria-label="Descendre"' + (position === max - 1 ? ' disabled' : ''))}
    ${bouton('retirerLigne', '×', data + ' aria-label="Retirer la ligne"', 'danger')}
  </div>`;
}

const selectMulti = (id, titre, liste, courant) => label(titre, `<select${attrs(id)} multiple size="5">${liste.map(([val, nom]) => `<option value="${esc(val)}"${courant.includes(val) ? ' selected' : ''}>${esc(nom)}</option>`).join('')}</select>`);

function media(chemin, titre, type, actuel, c, apercu, origine = '') {
  const source = apercu(actuel || origine);
  const html = source
    ? type === 'photo'
      ? `<img src="${esc(source)}" alt="">`
      : `<video src="${esc(source)}" controls preload="metadata" playsinline></video>`
    : '<p class="admin-indice">Aucun fichier associé.</p>';
  const liste = c.medias.filter((m) => m.type === type).map((m) => [m.chemin, m.nom]);
  const libelle = `Choisir dans la bibliothèque · ${titre.toLowerCase()}`;
  const accept = type === 'photo' ? 'image/jpeg,image/png,image/webp' : 'video/mp4,video/webm,.mp4,.webm';
  return `<div class="admin-media"><div>${html}</div><div>
    ${select(chemin, libelle, [['', '—'], ...liste], actuel, ' data-recharger')}
    ${label(`Importer ${titre.toLowerCase()}`, `<input type="file" data-upload="${type}" data-cible="${esc(chemin)}" accept="${accept}">`, 'admin-groupe')}
    ${origine || actuel ? bouton('retirerMedia', 'Retirer ou rétablir l’original', ident(chemin)) : ''}
  </div></div>`;
}

function recette(c, index, apercu) {
  const r = c.recettes[index];
  const liste = c.recettes.map((x, i) => [i, `${x.t.fr || x.id || 'Nouvelle recette'}${x.archive ? ' · archivée' : ''}`]);
  const selection = choisir('Sélectionner une recette', liste, index, bouton('nouvelleRecette', '+ Nouvelle recette', '', 'primaire'));
  if (!r) return selection;
  const p = `recettes.${index}`;
  const categories = Object.entries(c.categories).map(([id, n]) => [id, n.fr || id]);
  const ingredients = Object.values(c.ingredients).map((i) => [i.id, i.n.fr || i.id]).sort((a, b) => a[1].localeCompare(b[1], 'fr'));
  const tags = [...new Set(c.recettes.flatMap((x) => x.tags))].sort().map((tag) => [tag, tag.replaceAll('-', ' ')]);
  const archive = bouton('archiver', r.archive ? 'Restaurer au catalogue' : 'Archiver', ident(index), r.archive ? 'secondaire' : 'danger');
  const fiche = carte('Fiche de la recette', `
    <div class="admin-triple">
      ${texte(p + '.id', 'Identifiant du lien', r.id, r.idVerrouille ? ' readonly' : ' placeholder="ex. tarte-aux-pommes"')}
      ${select(p + '.c', 'Pays d’origine', Object.entries(PAYS).map(([id, pays]) => [id, pays.fr]), r.c)}
      ${select(p + '.cat', 'Catégorie', categories, r.cat)}
    </div>
    <div class="admin-groupe">${langues(p + '.t', 'Titre', r.t)}${langues(p + '.d', 'Description', r.d, true)}</div>
    <div class="admin-quatre">
      ${select(p + '.kind', 'Type', [['sale', 'Salé'], ['sucre', 'Sucré']], r.kind)}
      ${entier(p + '.serves', 'Quantité de départ', r.serves, 1, 60)}
      ${select(p + '.per', 'Rendement', [['', 'Personnes'], ['pcs', 'Pièces']], r.per)}
      ${select(p + '.diff', 'Difficulté', [['1', 'Facile'], ['2', 'Moyenne'], ['3', 'Avancée']], r.diff, ' data-nombre')}
      ${entier(p + '.prep', 'Préparation (min)', r.prep, 0, 2880)}
      ${entier(p + '.cook', 'Cuisson (min)', r.cook, 0, 2880)}
      ${entier(p + '.rest', 'Repos (min)', r.rest, 0, 2880)}
      ${entier(p + '.moule', 'Diamètre du moule (cm)', r.moule, 8, 60)}
    </div>
    <div class="admin-paire admin-groupe">${selectMulti(p + '.tags', 'Filtres', tags, r.tags)}${selectMulti(p + '.eq', 'Matériel', choix(MATERIEL), r.eq)}</div>`, archive);
  const visuels = carte('Photo principale et vidéo', `
    ${media(p + '.photo', 'Photo principale', 'photo', r.photo, c, apercu, !r.sansPhotoOriginale ? `img/r/${r.id}.webp` : '')}
    ${media(p + '.video', 'Vidéo de la recette', 'video', r.video, c, apercu)}`);
  const ing = r.ing.map(([id, q, u], i) => {
    const champ = `${p}.ing.${i}`;
    const controls = ranger(p + '.ing', i, r.ing.length);
    if (id === '#') return `<div class="admin-ingredient"><div class="admin-groupe-ing">${select(champ + '.1', 'Groupe', choix(GROUPES), q)}</div>${controls}</div>`;
    return `<div class="admin-ingredient">${select(champ + '.0', 'Ingrédient', [['', 'Choisir'], ...ingredients], id)}
      ${entier(champ + '.1', 'Dose', q, .01, 100000, .01)}
      ${select(champ + '.2', 'Unité', [['', 'Au goût'], ['pc', 'Pièce'], ...choix(UNITES).filter(([cle]) => cle !== 'pc')], u)}
      ${controls}</div>`;
  }).join('');
  const etapes = r.steps.map((s, i) => {
    const champ = `${p}.steps.${i}`;
    return `<details class="admin-etape" ${i === 0 ? 'open' : ''}><summary>Étape ${i + 1}${s.fr ? ` · ${esc(s.fr.slice(0, 76))}` : ''}</summary>
      <div class="admin-groupe">${langues(champ, 'Instructions', s, true)}
      <div class="admin-paire">${entier(champ + '.m', 'Minuteur (min)', s.m, 0, 2880)}
      ${select(champ + '.g', 'Démonstration', [['', 'Aucune'], ...c.gestes.map((g) => [g.id, g.t.fr || g.id])], s.g)}</div>
      ${langues(champ + '.vu', 'Bon repère facultatif : ce qu’on doit voir quand l’étape est réussie', s.vu, true)}
      ${langues(champ + '.tip', 'Conseil facultatif', s.tip, true)}
      ${media(champ + '.photo', 'Photo de l’étape', 'photo', s.photo, c, apercu, s.img ? `img/etapes/${s.img}.webp` : '')}
      ${media(champ + '.video', 'Vidéo de l’étape', 'video', s.video, c, apercu)}
      ${ranger(p + '.steps', i, r.steps.length)}</div></details>`;
  }).join('');
  return selection + fiche + visuels +
    carte('Ingrédients et dosages', `<p class="admin-indice">Laissez la dose vide pour un ingrédient à ajouter au goût.</p>${ing}`, `<div class="admin-actions">${bouton('nouvelIngredientRecette', '+ Ingrédient')}${bouton('nouveauGroupe', '+ Groupe')}</div>`) +
    carte('Préparation pas à pas', etapes, bouton('nouvelleEtape', '+ Étape'));
}

function bibliotheque(c, apercu) {
  return carte('Importer des médias', `<p class="admin-indice">Photos JPEG, PNG ou WebP. Vidéos MP4 ou WebM, jusqu’à 20 Mo par fichier. Vous pouvez réutiliser un fichier dans plusieurs fiches.</p>
    <div class="admin-paire">
      ${label('Importer une photo', '<input type="file" data-upload="photo" accept="image/jpeg,image/png,image/webp">')}
      ${label('Importer une vidéo', '<input type="file" data-upload="video" accept="video/mp4,video/webm,.mp4,.webm">')}
    </div>`) + carte('Bibliothèque', c.medias.length ? `<div class="admin-triple">${c.medias.map((m, i) => `<article class="admin-asset">
      ${m.type === 'photo' ? `<img src="${esc(apercu(m.chemin))}" alt="" loading="lazy">` : `<video src="${esc(apercu(m.chemin))}" controls preload="none" playsinline></video>`}
      ${texte(`medias.${i}.nom`, 'Nom du fichier', m.nom)}
      <div class="admin-actions admin-groupe">${bouton('supprimerFichier', 'Retirer', ident(i), 'danger')}</div>
    </article>`).join('')}</div>` : '<p class="admin-indice">Les médias importés ici ou dans une recette apparaîtront dans cette bibliothèque.</p>');
}

function gestes(c, index, apercu) {
  const g = c.gestes[index];
  const selection = choisir('Sélectionner un geste', c.gestes.map((x, i) => [i, x.t.fr || x.id || 'Nouveau geste']), index, bouton('nouveauGeste', '+ Nouveau geste', '', 'primaire'));
  if (!g) return selection;
  const p = `gestes.${index}`;
  return selection + carte('Fiche du geste', `
    ${texte(p + '.id', 'Identifiant', g.id, g.idVerrouille ? ' readonly' : '')}
    <div class="admin-groupe">${langues(p + '.t', 'Nom du geste', g.t)}</div>
    ${media(p + '.photo', 'Photo de couverture', 'photo', g.photo, c, apercu, !g.sansPhotoOriginale ? `img/g/${g.id}.webp` : '')}
    ${media(p + '.video', 'Vidéo du geste', 'video', g.video, c, apercu, g.v ? `video/${g.id}.mp4` : '')}
    ${g.pts.map((t, i) => `<div class="admin-traduction">${langues(`${p}.pts.${i}`, `Repère ${i + 1}`, t, true)}${ranger(p + '.pts', i, g.pts.length)}</div>`).join('')}
    ${bouton('nouveauRepere', '+ Repère')}`, bouton('supprimerGeste', 'Supprimer le geste', ident(index), 'danger'));
}

function ingredients(c, id) {
  const liste = Object.values(c.ingredients).map((i) => [i.id, i.n.fr || i.id]).sort((a, b) => a[1].localeCompare(b[1], 'fr'));
  const i = c.ingredients[id];
  const selection = choisir('Sélectionner un ingrédient', liste, id, bouton('nouvelIngredient', '+ Nouvel ingrédient', '', 'primaire'));
  if (!i) return selection;
  const p = 'ingredients.' + id;
  return selection + carte('Fiche de l’ingrédient', `
    ${langues(p + '.n', 'Nom (singulier|pluriel si nécessaire)', i.n)}
    <div class="admin-quatre">
      ${select(p + '.rayon', 'Rayon', RAYONS.map((r) => [r, r]), i.rayon)}
      ${select(p + '.per', 'Unité des prix', [['kg', 'kg'], ['l', 'litre'], ['pc', 'pièce']], i.per)}
      ${entier(p + '.d', 'Densité (g/ml)', i.d, 0, 100, .01)}
      ${entier(p + '.w', 'Poids par pièce (g)', i.w, 0, 10000, .01)}
      ${entier(p + '.p.DZD', 'Prix de référence (DZD)', i.p.DZD, 0, 100000, .01)}
      ${entier(p + '.p.EUR', 'Prix de référence (EUR)', i.p.EUR, 0, 100000, .01)}
    </div><div class="admin-groupe">${langues('remplacements.' + id, 'Substitution facultative', c.remplacements[id], true)}</div>`, bouton('supprimerIngredient', 'Supprimer l’ingrédient', ident(id), 'danger'));
}

function ressources(c, sous, index) {
  const types = [['astuces', 'Astuces'], ['sos', 'SOS cuisine'], ['parcours', 'Parcours']];
  const t = c[sous][index];
  const p = `${sous}.${index}`;
  const selection = `<div class="admin-carte admin-selecteur">
    ${select(null, 'Type de contenu', types, sous, ' data-sous')}
    ${select(null, 'Sélectionner', c[sous].map((x, i) => [i, x.t?.fr || x.fr?.slice(0, 65) || x.id || 'Nouveau']), index, ' data-selection')}
    ${bouton('nouvelleRessource', '+ Ajouter', '', 'primaire')}</div>`;
  if (!t) return selection;
  let contenu = sous === 'astuces'
    ? langues(p, 'Astuce', t, true)
    : texte(p + '.id', 'Identifiant', t.id, t.idVerrouille ? ' readonly' : '') + langues(p + '.t', 'Titre', t.t);
  if (sous === 'sos') {
    contenu += select(p + '.cat', 'Type de problème', [['gateaux', 'Gâteaux'], ['viennoiseries', 'Viennoiseries et tartes'], ['cremes', 'Crèmes et caramel'], ['pates', 'Pâtes'], ['sale', 'Cuisine salée']], t.cat);
    contenu += [['why', 'Cause'], ['now', 'Rattraper'], ['next', 'Réussir la prochaine fois']].map(([cle, nom]) => langues(p + '.' + cle, nom, t[cle], true)).join('');
  }
  if (sous === 'parcours') {
    const elements = (k) => (k === 'r' ? c.recettes : c.gestes).map((x) => [x.id, x.t.fr || x.id]);
    contenu += langues(p + '.d', 'Description', t.d, true) + select(p + '.niveau', 'Niveau', [['1', 'Débutant'], ['2', 'Intermédiaire'], ['3', 'Avancé']], t.niveau, ' data-nombre');
    contenu += t.etapes.map(([k, id], i) => `<div class="admin-ingredient">
      ${select(p + `.etapes.${i}.0`, 'Type', [['r', 'Recette'], ['g', 'Geste']], k, ' data-recharger data-parcours-type')}
      ${select(p + `.etapes.${i}.1`, 'Contenu', [['', 'Choisir'], ...elements(k)], id)}
      ${ranger(p + '.etapes', i, t.etapes.length)}
    </div>`).join('') + bouton('nouvelleEtapeParcours', '+ Étape de parcours');
  }
  return selection + carte(types.find(([id]) => id === sous)[1], contenu, bouton('supprimerRessource', 'Supprimer', ident(index), 'danger'));
}

function accueil(c) {
  const liste = c.recettes.filter((r) => !r.archive).map((r) => [r.id, r.t.fr || r.id]);
  return carte('Recettes mises en avant', `
    ${select('accueil.vedette', 'À la une', liste, c.accueil.vedette)}
    <div class="admin-paire admin-groupe">${Array.from({ length: 4 }, (_, i) => select(`accueil.selection.${i}`, `Sélection ${i + 1}`, [['', 'Automatique'], ...liste], c.accueil.selection[i])).join('')}</div>`) +
    carte('Textes de l’accueil', Object.entries(TITRES_ACCUEIL).map(([cle, nom]) => langues('accueil.' + cle, nom, c.accueil[cle], cle === 'intro')).join('')) +
    carte('Catégories', Object.entries(c.categories).map(([id, n]) => `<div class="admin-traduction">
      ${langues('categories.' + id, id, n)}
      ${bouton('supprimerCategorie', 'Retirer', ident(id), 'danger')}</div>`).join(''), bouton('nouvelleCategorie', '+ Catégorie'));
}

function partenariat(c) {
  const p = c.partenariat;
  const campagne = p.campagne;
  return carte('Contact partenaires', `${texte('partenariat.whatsapp', 'Numéro WhatsApp (indicatif et numéro)', p.whatsapp, ' inputmode="numeric"')}`) +
    carte('Bloc sponsorisé sur l’accueil', `<p class="admin-indice">L’encart public porte la mention « Contenu sponsorisé ».</p>
    ${caseACocher('partenariat.active', 'Afficher le bloc sponsorisé', Boolean(campagne && campagne.active !== false))}
    ${campagne ? langues('partenariat.campagne.titre', 'Titre', campagne.titre) + langues('partenariat.campagne.texte', 'Présentation', campagne.texte, true)
      + texte('partenariat.campagne.url', 'Adresse du partenaire (HTTPS)', campagne.url, ' inputmode="url"') : ''}`);
}

export function formulaire(c, onglet, index, sous, apercu) {
  switch (onglet) {
    case 'recettes': return recette(c, index, apercu);
    case 'medias': return bibliotheque(c, apercu);
    case 'gestes': return gestes(c, index, apercu);
    case 'ingredients': return ingredients(c, index);
    case 'ressources': return ressources(c, sous, index);
    case 'accueil': return accueil(c);
    case 'partenariat': return partenariat(c);
    default: return '';
  }
}

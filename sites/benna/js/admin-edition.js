import { github, DEPOT, RACINE, CONTENU, ecrireContenu } from './admin-github.js';
import { chargerContenu, validerContenu, vide3, identifiant, referencesMedias } from './admin-contenu.js';
import { formulaire } from './admin-formulaires.js';
import { pageRecette } from './pages-recettes.js';

const connexion = document.getElementById('connexion');
const espace = document.getElementById('espace');
const zone = document.getElementById('edition');
const dialogue = document.getElementById('confirmer-publication');
const publication = document.getElementById('bouton-publier');
const deconnexion = document.getElementById('deconnexion');
const titres = {
  recettes: 'Recettes', medias: 'Photos et vidéos', gestes: 'Gestes filmés', ingredients: 'Ingrédients',
  ressources: 'Astuces et parcours', accueil: 'Accueil et catégories', partenariat: 'Partenariats',
};

let client;
let base;
let origine;
let c;
let onglet = 'recettes';
let selection = 0;
let sous = 'astuces';
let modifie = false;
let occupe = false;
const fichiers = new Map();
const urls = new Map();
const apercu = (chemin) => urls.get(chemin) || chemin || '';

function statut(texte, erreur = false, lien = '') {
  const el = document.getElementById('etat-admin');
  el.hidden = !texte;
  el.classList.toggle('erreur', erreur);
  el.textContent = texte;
  if (lien) {
    const a = document.createElement('a');
    a.href = lien;
    a.target = '_blank';
    a.rel = 'noopener noreferrer';
    a.textContent = 'Voir la publication GitHub';
    el.append(' ', a);
  }
}

function mettreAJourBoutons() {
  publication.disabled = !modifie || occupe;
  zone.inert = occupe;
  deconnexion.disabled = occupe;
}

function changer() {
  modifie = true;
  mettreAJourBoutons();
}

function dansOriginal(contenu) {
  c = structuredClone(contenu);
  for (const liste of [c.recettes, c.gestes, c.sos, c.parcours]) {
    liste.forEach((x) => { x.idVerrouille = true; });
  }
}

function afficher() {
  document.getElementById('titre-espace').textContent = titres[onglet];
  for (const bouton of espace.querySelectorAll('[data-action="onglet"]')) {
    if (bouton.dataset.id === onglet) bouton.setAttribute('aria-current', 'page');
    else bouton.removeAttribute('aria-current');
  }
  zone.innerHTML = formulaire(c, onglet, selection, sous, apercu);
}

function valeur(objet, chemin) {
  return chemin.split('.').reduce((parent, cle) => parent?.[cle], objet);
}

function ecrire(chemin, val) {
  const cles = chemin.split('.');
  const cle = cles.pop();
  let parent = c;
  for (const k of cles) parent = parent[k] ??= {};
  parent[cle] = val;
}

function choisirOnglet(id) {
  if (!Object.hasOwn(titres, id)) return;
  onglet = id;
  selection = id === 'ingredients' ? Object.keys(c.ingredients)[0] : 0;
  afficher();
  document.getElementById('titre-espace').focus({ preventScroll: true });
}

function libereMedia(chemin) {
  const url = urls.get(chemin);
  if (url) URL.revokeObjectURL(url);
  urls.delete(chemin);
  fichiers.delete(chemin);
}

function preparer() {
  const contenu = structuredClone(c);
  for (const liste of [contenu.recettes, contenu.gestes, contenu.sos, contenu.parcours]) {
    liste.forEach((x) => { delete x.idVerrouille; });
  }
  contenu.recettes.forEach((r) => {
    r.steps.forEach((s) => {
      if (s.tip && Object.values(s.tip).every((val) => !val.trim())) delete s.tip;
      if (s.vu && Object.values(s.vu).every((val) => !val.trim())) delete s.vu;
    });
    if (!r.rest) delete r.rest;
    if (!r.moule) delete r.moule;
  });
  for (const [id, nom] of Object.entries(contenu.remplacements)) {
    if (Object.values(nom).every((val) => !val.trim())) delete contenu.remplacements[id];
  }
  contenu.accueil.selection = contenu.accueil.selection.filter(Boolean);
  return contenu;
}

document.getElementById('form-connexion').addEventListener('submit', async (e) => {
  e.preventDefault();
  const bouton = document.getElementById('valider-connexion');
  const champ = e.target.elements.jeton;
  const jeton = champ.value.trim();
  champ.value = '';
  bouton.disabled = true;
  statut('Vérification des droits sur GitHub…');
  try {
    const api = github(jeton);
    const ouvert = await api.ouvrir();
    origine = chargerContenu(ouvert.contenu);
    dansOriginal(origine);
    client = api;
    base = ouvert.base;
    connexion.hidden = true;
    espace.hidden = false;
    deconnexion.hidden = false;
    document.getElementById('compte-admin').textContent = `Édition · @${ouvert.login}`;
    choisirOnglet('recettes');
    statut('');
  } catch (erreur) {
    statut(erreur.message, true);
    champ.focus();
  } finally {
    bouton.disabled = false;
  }
});

deconnexion.addEventListener('click', () => {
  if (modifie && !confirm('Quitter et abandonner le brouillon de cette session ?')) return;
  for (const chemin of fichiers.keys()) libereMedia(chemin);
  client = base = c = origine = null;
  modifie = false;
  mettreAJourBoutons();
  deconnexion.hidden = espace.hidden = true;
  zone.replaceChildren();
  connexion.hidden = false;
  statut('');
  document.querySelector('[name="jeton"]').focus();
});

window.addEventListener('beforeunload', (e) => {
  if (!modifie) return;
  e.preventDefault();
  e.returnValue = '';
});

zone.addEventListener('input', (e) => {
  const el = e.target;
  const id = el.dataset.champ;
  if (!id || el.matches('select, [type="checkbox"]')) return;
  ecrire(id, el.type === 'number' ? (el.value === '' ? null : el.valueAsNumber) : el.value);
  changer();
});

zone.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.upload) {
    importerMedia(el);
    return;
  }
  if (el.hasAttribute('data-selection')) {
    selection = onglet === 'ingredients' ? el.value : Number(el.value);
    afficher();
    zone.querySelector('[data-selection]')?.focus({ preventScroll: true });
    return;
  }
  if (el.hasAttribute('data-sous')) {
    sous = el.value;
    selection = 0;
    afficher();
    return;
  }
  if (el.dataset.champ === 'partenariat.active') {
    c.partenariat.campagne ??= { titre: vide3(), texte: vide3(), url: '' };
    c.partenariat.campagne.active = el.checked;
    changer();
    afficher();
    return;
  }
  if (!el.dataset.champ || !el.matches('select')) return;
  const val = el.multiple ? [...el.selectedOptions].map((o) => o.value) : el.hasAttribute('data-nombre') ? Number(el.value) : el.value;
  ecrire(el.dataset.champ, val);
  if (el.hasAttribute('data-parcours-type')) ecrire(el.dataset.champ.replace(/\.0$/, '.1'), '');
  changer();
  if (el.hasAttribute('data-recharger')) afficher();
});

function nouveauCode(message, existants) {
  const id = prompt(message)?.trim().toLowerCase();
  if (id == null) return '';
  if (!identifiant(id) || Object.hasOwn(existants, id)) {
    statut('Utilisez un identifiant unique, composé de lettres minuscules, de chiffres et de tirets.', true);
    return '';
  }
  return id;
}

function reecrireListe(el) {
  const liste = valeur(c, el.dataset.chemin);
  const i = Number(el.dataset.id);
  if (!Array.isArray(liste) || !Object.hasOwn(liste, i)) return;
  if (el.dataset.action === 'retirerLigne') liste.splice(i, 1);
  else {
    const autre = i + (el.dataset.action === 'monter' ? -1 : 1);
    if (!Object.hasOwn(liste, autre)) return;
    [liste[i], liste[autre]] = [liste[autre], liste[i]];
  }
}

function archiver(el) {
  const r = c.recettes[Number(el.dataset.id)];
  if (!r.archive && !confirm('Retirer cette recette du catalogue ? Les liens directs existants resteront valides.')) return false;
  r.archive = !r.archive;
  if (r.archive) {
    const pub = c.recettes.filter((x) => !x.archive);
    c.accueil.selection = c.accueil.selection.filter((id) => id !== r.id);
    if (c.accueil.vedette === r.id) c.accueil.vedette = pub[0]?.id || '';
  }
}

function fichierSupprimer(el) {
  const i = Number(el.dataset.id);
  const m = c.medias[i];
  if (referencesMedias(c).has(m.chemin)) {
    statut('Ce fichier est utilisé. Retirez d’abord son association dans les recettes ou les gestes.', true);
    return false;
  }
  if (!confirm(`Retirer « ${m.nom} » de la bibliothèque ?`)) return false;
  libereMedia(m.chemin);
  c.medias.splice(i, 1);
}

function supprimer(el) {
  const id = el.dataset.id;
  if (el.dataset.action === 'supprimerCategorie') {
    if (c.recettes.some((r) => r.cat === id)) return erreurUtilise();
    if (!confirm('Retirer cette catégorie ?')) return false;
    delete c.categories[id];
  } else if (el.dataset.action === 'supprimerIngredient') {
    if (['sel', 'eau', 'poivre-noir', 'huile'].includes(id) || c.recettes.some((r) => r.ing.some(([ing]) => ing === id))) return erreurUtilise();
    if (!confirm('Retirer cet ingrédient ?')) return false;
    delete c.ingredients[id];
    delete c.remplacements[id];
    selection = Object.keys(c.ingredients)[0];
  } else if (el.dataset.action === 'supprimerGeste') {
    const geste = c.gestes[id];
    if (c.recettes.some((r) => r.steps.some((s) => s.g === geste.id)) || c.parcours.some((p) => p.etapes.some(([k, x]) => k === 'g' && x === geste.id))) return erreurUtilise();
    if (!confirm('Retirer ce geste ?')) return false;
    c.gestes.splice(Number(id), 1);
    selection = 0;
  } else {
    if (!confirm('Retirer cet élément ?')) return false;
    c[sous].splice(Number(id), 1);
    selection = 0;
  }
}

function erreurUtilise() {
  statut('Ce contenu est utilisé par une recette ou un parcours.', true);
  return false;
}

const actions = {
  nouvelleRecette() {
    c.recettes.push({
      id: '', sansPhotoOriginale: true, c: 'dz', cat: Object.keys(c.categories)[0], kind: 'sale',
      serves: 4, prep: 15, cook: 25, diff: 1, tags: [], eq: [], t: vide3(), d: vide3(), ing: [], steps: [],
    });
    selection = c.recettes.length - 1;
  },
  nouvelIngredientRecette: () => { c.recettes[selection].ing.push(['', null, '']); },
  nouveauGroupe: () => { c.recettes[selection].ing.push(['#', '']); },
  nouvelleEtape: () => { c.recettes[selection].steps.push(vide3()); },
  archiver,
  supprimerFichier: fichierSupprimer,
  nouveauGeste() {
    c.gestes.push({ id: '', sansPhotoOriginale: true, t: vide3(), pts: [vide3()] });
    selection = c.gestes.length - 1;
  },
  nouveauRepere: () => { c.gestes[selection].pts.push(vide3()); },
  nouvelIngredient() {
    const id = nouveauCode('Identifiant de l’ingrédient (ex. paprika-fume)', c.ingredients);
    if (!id) return false;
    c.ingredients[id] = { id, n: vide3(), rayon: 'epicerie', d: 0, w: 0, p: { DZD: 0, EUR: 0 }, per: 'kg' };
    selection = id;
  },
  nouvelleRessource() {
    const nouveau = sous === 'astuces' ? vide3() : sous === 'sos'
      ? { id: '', cat: 'sale', t: vide3(), why: vide3(), now: vide3(), next: vide3() }
      : { id: '', niveau: 1, t: vide3(), d: vide3(), etapes: [] };
    c[sous].push(nouveau);
    selection = c[sous].length - 1;
  },
  nouvelleEtapeParcours: () => { c.parcours[selection].etapes.push(['r', '']); },
  nouvelleCategorie() {
    const id = nouveauCode('Identifiant de la catégorie (ex. boissons)', c.categories);
    if (!id) return false;
    c.categories[id] = vide3();
  },
  retirerMedia(el) {
    const id = el.dataset.id;
    ecrire(id, '');
    const parent = id.slice(0, id.lastIndexOf('.'));
    if (id.startsWith('gestes.') && id.endsWith('.video')) ecrire(parent + '.v', false);
    if (id.includes('.steps.') && id.endsWith('.photo')) ecrire(parent + '.img', '');
  },
  retirerLigne: reecrireListe, monter: reecrireListe, descendre: reecrireListe,
  supprimerCategorie: supprimer, supprimerGeste: supprimer, supprimerIngredient: supprimer, supprimerRessource: supprimer,
};

espace.addEventListener('click', (e) => {
  const el = e.target.closest('[data-action]');
  if (!el || occupe) return;
  const { action, id } = el.dataset;
  if (action === 'onglet') choisirOnglet(id);
  else if (action === 'exporter') exporter();
  else if (action === 'publier') ouvrirPublication();
  else if (Object.hasOwn(actions, action)) {
    if (actions[action](el) === false) return;
    changer();
    afficher();
  }
});

async function photoWebp(fichier) {
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(fichier.type)) throw new Error('Sélectionnez une photo JPEG, PNG ou WebP.');
  const image = await createImageBitmap(fichier);
  try {
    const facteur = Math.min(1, 1600 / Math.max(image.width, image.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(image.width * facteur));
    canvas.height = Math.max(1, Math.round(image.height * facteur));
    canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
    return await new Promise((resolve, reject) => {
      canvas.toBlob((b) => b?.type === 'image/webp' ? resolve(b) : reject(new Error('La conversion de la photo a échoué.')), 'image/webp', .87);
    });
  } finally {
    image.close();
  }
}

async function formatVideo(fichier) {
  const debut = new Uint8Array(await fichier.slice(0, 12).arrayBuffer());
  if (String.fromCharCode(...debut.slice(4, 8)) === 'ftyp' && /\.mp4$/i.test(fichier.name)) return 'mp4';
  if ([26, 69, 223, 163].every((b, i) => debut[i] === b) && /\.webm$/i.test(fichier.name)) return 'webm';
  throw new Error('Sélectionnez une vidéo MP4 ou WebM valide.');
}

async function importerMedia(el) {
  const fichier = el.files[0];
  if (!fichier || occupe) return;
  if (fichier.size > 20 * 1024 * 1024) {
    statut('Ce fichier dépasse la limite de 20 Mo.', true);
    return;
  }
  occupe = true;
  mettreAJourBoutons();
  try {
    const { upload: type, cible } = el.dataset;
    const photo = type === 'photo';
    const extension = photo ? 'webp' : await formatVideo(fichier);
    const chemin = `media-admin/${photo ? 'photos' : 'videos'}/${crypto.randomUUID()}.${extension}`;
    const contenu = photo ? await photoWebp(fichier) : fichier;
    fichiers.set(chemin, contenu);
    urls.set(chemin, URL.createObjectURL(contenu));
    c.medias.push({ chemin, type, nom: fichier.name.replace(/\.[^.]+$/, '').slice(0, 120) || extension });
    if (cible) ecrire(cible, chemin);
    changer();
    afficher();
    statut('Média ajouté au brouillon.');
  } catch (erreur) {
    statut(erreur.message || 'Ce fichier ne peut pas être lu.', true);
  } finally {
    occupe = false;
    mettreAJourBoutons();
  }
}

function exporter() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(preparer(), null, 2)], { type: 'application/json' }));
  const a = document.createElement('a');
  a.href = url;
  a.download = 'benna-brouillon.json';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  statut('Brouillon exporté. Les fichiers médias restent dans cette session.');
}

function ouvrirPublication() {
  try {
    validerContenu(preparer(), origine, fichiers);
    document.getElementById('note-publication').value = '';
    dialogue.returnValue = '';
    dialogue.showModal();
  } catch (erreur) {
    statut(erreur.message, true);
  }
}

dialogue.addEventListener('close', async () => {
  if (dialogue.returnValue !== 'publier' || occupe || !client) return;
  occupe = true;
  mettreAJourBoutons();
  try {
    const contenu = preparer();
    const textes = { [CONTENU]: ecrireContenu(contenu) };
    const existantes = new Map(origine.recettes.map((r) => [r.id, r]));
    for (const r of contenu.recettes) {
      const page = pageRecette(r);
      const ancienne = existantes.get(r.id);
      if (!ancienne || pageRecette(ancienne) !== page) textes[`${RACINE}recettes/${r.id}/index.html`] = page;
    }
    const mediaActifs = new Set(contenu.medias.map((m) => m.chemin));
    const supprimes = origine.medias.filter((m) => !mediaActifs.has(m.chemin)).map((m) => m.chemin);
    const note = document.getElementById('note-publication').value.trim();
    statut('Vérification de la version sur GitHub…');
    const resultat = await client.publier({ base, textes, medias: fichiers, supprimes, message: 'Benna · ' + (note || 'Mettre à jour le contenu'), statut });
    base = resultat.sha;
    origine = contenu;
    dansOriginal(origine);
    for (const chemin of fichiers.keys()) libereMedia(chemin);
    modifie = false;
    afficher();
    const annonce = resultat.synchro ? 'Publication envoyée. GitHub Pages met à jour le site.' : 'Publication envoyée sur main. La branche demo a divergé et doit être resynchronisée.';
    statut(annonce, false, `https://github.com/${DEPOT}/commit/${base}`);
  } catch (erreur) {
    statut(erreur.message, true);
  } finally {
    occupe = false;
    mettreAJourBoutons();
  }
});

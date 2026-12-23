// Mon cahier (progrès, étiquettes), réglages, offres et activation, page des marques, à propos, carnet de prix.

import { t, tl, lang } from '../i18n.js';
import { etat, sauver, stats, droits, calculerDroits, lireJeton, toutEffacer, restaurer, appliquerRegion, aujourdhui } from '../etat.js';
import { INGREDIENTS, RAYONS, RECETTES, ALLERGENES, POIDS_ETAPES_MO } from '../data/index.js';
import { photoRecette } from '../data/editorial.js';
import { ico, esc, entete, toast, nomIngredient, whatsapp, date, prix, feuille, fermerFeuille, telecharger } from '../ui.js';
import { ecrirePrix, prixDe } from '../core.js';
import { CONFIG } from '../config.js';
import { dessin } from '../dessins.js';
import { etiquettes, tirelire, passeport, PAYS_CATALOGUE } from '../progres.js';
import { VILLES, villeParDefaut } from '../villes.js';
import { agenda } from '../agenda.js';
import { effacerToutesLesVoix } from '../memoire.js';
import { carteDefi } from './accueil.js';
import { photoEtape } from './recette.js';
import { monde } from '../monde.js';

const segment = (action, valeurs, actuel, libelle) => `<div class="segment" role="group">
  ${valeurs.map((v) => `<button data-a="${action}" data-v="${v}" data-m="${v}" data-l="${v}" class="${actuel === v ? 'actif' : ''}" aria-pressed="${actuel === v}">${esc(libelle(v))}</button>`).join('')}
</div>`;

function etatOffre() {
  if (droits.source === 'licence') return t('offreActive', { plan: droits.plan === 'pro' ? 'Benna Pro' : 'Benna+', date: date(droits.fin) });
  if (droits.source === 'essai') return t('offreEssai', { n: droits.essaiReste });
  return t('offreGratuit');
}

export function moi() {
  const s = stats();
  const poche = tirelire();
  const autocollants = etiquettes();
  const gagnees = autocollants.filter((b) => b.gagnee).length;
  const lien = (href, icone, cle, n = 0) => `<a href="${href}">${ico(icone)}<span>${esc(t(cle))}</span>${n ? `<b>${n}</b>` : ''}${ico('suivant', 'dir')}</a>`;
  return `<div class="page moi">
    ${entete(t('nav.moi'), { retour: false, droite: `<a class="rond" href="#/reglages" aria-label="${esc(t('reglages'))}">${ico('reglages')}</a>` })}
    <section class="profil">
      ${dessin('toque')}
      <div><small>${esc(t('niveauN', { n: s.niveau }))}</small><h2>${esc(t(`rang.${s.niveau}`))}</h2>
      ${s.niveau < 6 ? `<div class="jauge"><i style="width:${s.versSuivant}%"></i></div><small>${esc(t('xpVers', { n: 100 - s.versSuivant }))}</small>` : ''}</div>
    </section>
    <ul class="chiffres">
      <li><b>${s.cuisinees}</b><small>${esc(t(s.cuisinees === 1 ? 'stat.cuisinees1' : 'stat.cuisinees'))}</small></li>
      <li><b>${s.serie}</b><small>${esc(t(s.serie === 1 ? 'stat.serie1' : 'stat.serie'))}</small></li>
      <li class="or"><b>${prix(poche.total)}</b><small>${esc(t('stat.tirelire'))}</small></li>
    </ul>
    <p class="note">${esc(t('tirelire.note', { prix: prix(poche.dehors) }))} <a href="#/reglages">${esc(t('tirelire.changer'))}</a></p>
    <section class="bloc">${carteDefi()}</section>
    <section class="bloc"><div class="bloc-tete"><h2>${esc(t('badges.titre'))}</h2><b>${gagnees}/${autocollants.length}</b></div>
      <div class="stickers">${autocollants.map((b) => `<div class="sticker ${b.gagnee ? '' : 'absent'}"><span>${dessin(b.dessin)}</span>${esc(t(`badge.${b.id}`))}${b.gagnee ? '' : `<small>${b.fait}/${b.but}</small>`}</div>`).join('')}</div></section>
    <nav class="menu">
      ${lien('#/passeport', 'passeport', 'passeport.titre', passeport().pays.size)}
      ${lien('#/mes-recettes', 'crayon', 'mesRecettes', etat.perso.length)}
      ${lien('#/carnet', 'livre', 'monCarnet', etat.journal.length)}
      ${lien('#/favoris', 'coeur', 'mesFavoris', etat.favoris.length)}
    </nav>
    <nav class="menu">
      ${lien('#/outils', 'outils', 'boite.titre')}
      ${lien('#/plan/semaine', 'calendrier', 'outilPlan')}
      ${lien('#/prix', 'prix', 'carnetPrix')}
      ${lien('#/pro', 'pro', 'atelierPro')}
      ${lien('#/reglages', 'reglages', 'reglages')}
    </nav>
    <nav class="menu">
      ${lien('#/offres', 'etoile', 'offres')}
      ${lien('#/partenaires', 'message', 'pourMarques')}
      ${lien('#/apropos', 'info', 'aPropos')}
    </nav>
  </div>`;
}

/* ---------- Réglages ---------- */

const REGIONS_CUISINE = ['dz', 'fr', 'ca'];
// Chaque univers garde ses propres couleurs.
const choixPalettes = (m) => {
  const palettes = window.BennaTheme.PALETTES[m];
  const actuelle = m === 'sucre' ? etat.paletteSucre : etat.palette;
  const bouton = (id, contenu, classe = '') => `<button class="palette ${classe} ${actuelle === id ? 'actif' : ''}" data-a="palette" data-m="${m}" data-v="${id}" aria-pressed="${actuelle === id}">${contenu}${esc(t(`palette.${id}`))}${actuelle === id ? ico('ok') : ''}</button>`;
  return `<div class="palettes" role="group" aria-label="${esc(t(`monde.${m}`))}">${Object.entries(palettes).map(([id, [a, b, c]]) => bouton(id, `<i style="--a:${a};--b:${b};--c:${c}"></i>`)).join('')}${bouton('saison', `<i class="${m}"></i>`, 'quatre')}</div>`;
};
const choixPalette = () => `<p class="label">${esc(t('monde.sale'))}</p>${choixPalettes('sale')}<p class="label">${esc(t('monde.sucre'))}</p>${choixPalettes('sucre')}`;
const pasFoyer = () => `<div class="plan-reglage"><span>${ico('parts')}${esc(t('foyer.nous'))}</span><div class="pas petit"><button class="rond" data-a="foyer" data-d="-1" aria-label="${esc(t('moins'))}">${ico('moins')}</button><output><b>${etat.foyer.n || 4}</b></output><button class="rond" data-a="foyer" data-d="1" aria-label="${esc(t('plus'))}">${ico('plus')}</button></div></div>`;
const pucesEvite = () => `<div class="puces fixes">${Object.keys(ALLERGENES).map((a) => `<button class="puce ${etat.foyer.evite.includes(a) ? 'actif' : ''}" data-a="eviter" data-id="${a}" aria-pressed="${etat.foyer.evite.includes(a)}">${esc(t(`al.${a}`))}</button>`).join('')}</div>`;
const segmentRegion = () => segment('regionBouton', REGIONS_CUISINE, etat.region, (v) => t(`edition.region.${v}`));
const segmentDevise = () => segment('devise', ['DZD', 'EUR', 'CAD'], etat.devise, (v) => t(`devise.${v}`));
const segmentMesure = () => segment('mesure', ['metric', 'maison', 'cups'], etat.mesure, (v) => t(`mesure.${v}`));

// Quatre réglages au premier lancement : le reste de l'application s'y adapte.
const feuilleCuisine = () => `<h2>${esc(t('regler.titre'))}</h2><div id="ma-cuisine">
  ${pasFoyer()}
  <p class="label">${esc(t('edition.region'))}</p>${segmentRegion()}
  <p class="label">${esc(t('devise'))}</p>${segmentDevise()}
  <p class="label">${esc(t('mesures'))}</p>${segmentMesure()}
  <p class="label">${esc(t('eviter.titre'))}</p>${pucesEvite()}
  <p class="label">${esc(t('palette'))}</p>${choixPalettes(monde())}
  <button class="bouton large" data-a="cuisinePrete">${ico('ok')}${esc(t('regler.pret'))}</button></div>`;

export function reglages() {
  const ville = Object.hasOwn(VILLES, etat.ville) ? etat.ville : villeParDefaut(etat.region);
  return `<div class="page">
    ${entete(t('reglages'))}
    <section class="bloc"><h2>${esc(t('palette'))}</h2><p class="intro">${esc(t('palette.texte'))}</p>${choixPalette()}
      <p class="label">${esc(t('theme'))}</p>${segment('theme', ['clair', 'sombre', 'auto'], etat.theme, (v) => t(`theme.${v}`))}
      <p class="label">${esc(t('langue'))}</p>${segment('langue', ['fr', 'ar', 'en'], lang(), (v) => ({ fr: 'Français', ar: 'العربية', en: 'English' })[v])}</section>
    <section class="bloc"><h2>${esc(t('foyer.titre'))}</h2>${pasFoyer()}
      <p class="label">${esc(t('eviter.titre'))}</p>${pucesEvite()}<p class="note">${esc(t('eviter.note'))}</p>
      <p class="label">${esc(t('edition.region'))}</p>${segmentRegion()}<p class="note">${esc(t('edition.regionNote'))}</p>
      <p class="label">${esc(t('mesures'))}</p>${segmentMesure()}
      <p class="label">${esc(t('devise'))}</p>${segmentDevise()}
      <div class="champs" style="margin-top:18px"><label class="champ"><span>${esc(t('ville'))}</span><select data-c="ville">${Object.entries(VILLES).map(([id, [nom]]) => `<option value="${id}" ${ville === id ? 'selected' : ''}>${esc(tl(nom))}</option>`).join('')}</select></label>
      <label class="champ"><span>${esc(t('tirelire.repas'))}</span><input type="number" min="0" inputmode="decimal" value="${etat.repasDehors[etat.devise]}" data-c="repasDehors"></label></div></section>
    <section class="bloc"><h2>${esc(t('rappel.titre'))}</h2><p class="intro">${esc(t('rappel.texte'))}</p>
      <div class="ajout"><input type="time" id="heure-rappel" value="17:00" aria-label="${esc(t('rappel.heure'))}"><button class="bouton contour" data-a="rappel">${ico('calendrier')}${esc(t('rappel.bouton'))}</button></div></section>
    <section class="bloc"><h2>${esc(t('installer'))}</h2>
      <p>${esc(t('installerTexte'))}</p>
      <button class="bouton contour large" data-a="installer" id="bouton-installer" hidden>${ico('installer')}${esc(t('installer'))}</button>
      <p class="note">${esc(t('installerIos'))}</p>
      ${'caches' in window ? `<button class="bouton contour large" data-a="toutTelecharger">${ico('sauvegarde')}<span id="telechargement">${esc(t('hors.bouton'))}</span></button><p class="note">${esc(t('hors.texte', { mo: 9 + POIDS_ETAPES_MO }))}</p>` : ''}</section>
    <section class="bloc"><h2>${esc(t('sauve.titre'))}</h2><p>${esc(t('sauve.texte'))}</p>
      <button class="bouton contour large" data-a="sauvegarder">${ico('sauvegarde')}${esc(t('sauve.exporter'))}</button>
      <label class="bouton contour large">${ico('relancer')}${esc(t('sauve.importer'))}<input type="file" accept="application/json,.json" data-c="restaurer" hidden></label></section>
    <button class="lien danger" data-a="effacer">${esc(t('effacer'))}</button>
  </div>`;
}

/* ---------- Offres ---------- */

const tarif = (plan) => {
  const p = CONFIG.prix[plan][etat.devise];
  return `<p class="tarif"><b>${ecrirePrix(p.mois, etat.devise, lang())}</b> ${esc(t('parMois'))}<small>${esc(t('ouAn', { prix: ecrirePrix(p.an, etat.devise, lang()) }))}</small></p>`;
};

const carteOffre = (plan, n) => {
  const nom = plan === 'pro' ? 'Benna Pro' : 'Benna+';
  return `<article class="offre ${plan}">
    <h2>${nom}</h2><p>${esc(t(`${plan}Texte`))}</p>
    ${tarif(plan)}
    <ul>${Array.from({ length: n }, (_, i) => `<li>${ico('ok')}${esc(t(`${plan}.${i + 1}`))}</li>`).join('')}</ul>
    <a class="bouton large" href="${whatsapp(t('demandeTexte', { plan: nom }), CONFIG.whatsapp)}" target="_blank" rel="noopener noreferrer">${ico('message')}${esc(t('demander', { plan: nom }))}</a>
  </article>`;
};

export function offres() {
  return `<div class="page">
    ${entete(t('offres'))}
    <h2>${esc(t('edition.gratuit'))}</h2>
    <p class="intro">${esc(t('edition.gratuitDetail'))}</p>
    ${droits.source === 'licence' ? `<p class="note">${esc(etatOffre())}</p>` : ''}
    ${CONFIG.proDemo ? `<section class="bloc"><h2>${esc(t('atelierPro'))}</h2><p>${esc(t('edition.proDemo'))}</p><a class="bouton large" href="#/pro">${esc(t('atelierPro'))}</a></section>` : carteOffre('pro', 4)}
    <section class="bloc"><h2>${esc(t('jaiUnCode'))}</h2>
      <div class="ajout"><input type="text" id="code" placeholder="${esc(t('collerCode'))}" aria-label="${esc(t('collerCode'))}" autocomplete="off" autocapitalize="off" spellcheck="false" data-entree="activerCode"><button class="bouton" data-a="activerCode">${esc(t('activer'))}</button></div>
    </section>
  </div>`;
}

// Active un jeton reçu par lien (#/activer/<jeton>) ou collé dans le champ.
export async function activer(jeton, app) {
  const propre = String(jeton || '').trim().split('#/activer/').pop();
  const contenu = await lireJeton(propre);
  if (!contenu || contenu.x < aujourdhui()) {
    toast(t('codeFaux'));
    return false;
  }
  etat.licence = propre;
  sauver();
  await calculerDroits();
  toast(t('codeBon'));
  app.aller('#/offres');
  return true;
}

/* ---------- Pour les marques ---------- */

export function partenaires() {
  return `<div class="page">
    ${entete(t('pourMarques'))}
    <p class="intro">${esc(t('pmIntro'))}</p>
    <div class="formats">${[1, 2, 3, 4].map((i) => `<article><span class="num">${i}</span><h3>${esc(t(`pm.${i}.t`))}</h3><p>${esc(t(`pm.${i}.x`))}</p></article>`).join('')}</div>
    <section class="bloc"><h2>${esc(t('pmRegles'))}</h2><ul class="regles">${[1, 2, 3].map((i) => `<li>${ico('ok')}${esc(t(`pmRegle.${i}`))}</li>`).join('')}</ul></section>
    <a class="bouton large" href="${whatsapp(t('pmMessage'), CONFIG.whatsapp)}" target="_blank" rel="noopener noreferrer">${ico('message')}${esc(t('pmBouton'))}</a>
  </div>`;
}

export function apropos() {
  return `<div class="page">
    ${entete(t('aPropos'))}
    <div class="texte">${[1, 2, 3, 4, 5].map((i) => `<p>${esc(t(`ap.${i}`))}</p>`).join('')}
    <p class="note">${esc(CONFIG.nom)} ${esc(CONFIG.version)} · <a href="https://bornzstudio.com" target="_blank" rel="noopener noreferrer">Bornz Studio</a></p></div>
  </div>`;
}

/* ---------- Carnet de prix ---------- */

export function carnetPrix() {
  const perso = etat.prix[etat.devise] || {};
  return `<div class="page">
    ${entete(t('carnetPrix'))}
    <p class="intro">${esc(t(etat.devise === 'CAD' ? 'edition.prixCanada' : 'edition.paysDemo'))}</p>
    ${segmentDevise()}
    ${RAYONS.map(
      (rayon) => `<section class="rayon"><h3>${esc(t(`rayon.${rayon}`))}</h3><ul class="prix-liste">${Object.values(INGREDIENTS)
        .filter((i) => i.rayon === rayon && i.id !== 'eau')
        .map(
          (i) => `<li class="${perso[i.id] != null ? 'modifie' : ''}"><label for="p-${i.id}">${esc(nomIngredient(i.id))}<small>${esc(t(`per.${i.per}`))}</small></label>
          <input id="p-${i.id}" type="number" inputmode="decimal" min="0" step="${etat.devise === 'DZD' ? 5 : 0.05}" value="${prixDe(i.id, etat.devise, etat.prix)}" data-c="prixIngredient" data-id="${i.id}"></li>`,
        )
        .join('')}</ul></section>`,
    ).join('')}
    <button class="bouton contour large" data-a="prixDefaut">${ico('relancer')}${esc(t('reinitialiser'))}</button>
  </div>`;
}

/* ---------- Actions ---------- */

function apresReglage(app) {
  sauver();
  app.theme();
  // La feuille « Ma cuisine » reste ouverte pendant qu'on choisit.
  const ouverte = document.getElementById('ma-cuisine') && document.querySelector('.feuille-corps').scrollTop;
  app.rafraichir();
  if (typeof ouverte === 'number') {
    feuille(feuilleCuisine());
    document.querySelector('.feuille-corps').scrollTop = ouverte;
  }
}

export const actions = {
  maCuisine() {
    feuille(feuilleCuisine());
  },
  cuisinePrete(el, e, app) {
    etat.foyer.fait = true;
    etat.foyer.n ||= 4;
    fermerFeuille();
    apresReglage(app);
    toast(t('regler.fini'));
  },
  palette(el, e, app) {
    etat[el.dataset.m === 'sucre' ? 'paletteSucre' : 'palette'] = el.dataset.v;
    apresReglage(app);
  },
  foyer(el, e, app) {
    etat.foyer.n = Math.min(20, Math.max(1, (etat.foyer.n || 4) + Number(el.dataset.d)));
    apresReglage(app);
  },
  eviter(el, e, app) {
    const { id } = el.dataset;
    etat.foyer.evite = etat.foyer.evite.includes(id) ? etat.foyer.evite.filter((x) => x !== id) : [...etat.foyer.evite, id];
    etat.cloche.id = null; // le plat du jour doit suivre
    apresReglage(app);
  },
  regionBouton(el, e, app) {
    appliquerRegion(el.dataset.v);
    apresReglage(app);
    app.nav();
  },
  mesure(el, e, app) {
    etat.mesure = el.dataset.v || el.dataset.m;
    apresReglage(app);
  },
  rappel() {
    const [h, m] = (document.getElementById('heure-rappel').value || '17:00').split(':').map(Number);
    const debut = new Date();
    debut.setHours(h, m, 0, 0);
    const url = new URL('./', document.baseURI).href;
    telecharger(agenda({ titre: t('rappel.evenement'), detail: `${t('rappel.detail')} ${url}`, debut, fin: new Date(debut.getTime() + 600000), chaqueJour: true, url }), 'benna-rappel.ics', 'text/calendar');
    toast(t('rappel.fait'));
  },
  async toutTelecharger(el) {
    const libelle = document.getElementById('telechargement');
    el.disabled = true;
    const adresses = [...new Set(RECETTES.flatMap((r) => [r.photo ? '' : `img/v/${r.id}.webp`, photoRecette(r), ...r.steps.map((s) => photoEtape(r, s))]).filter(Boolean))];
    try {
      const cache = await caches.open('benna-photos');
      let faits = 0;
      // Par petits groupes, pour ne pas saturer une connexion lente.
      for (let i = 0; i < adresses.length; i += 6) {
        await Promise.all(adresses.slice(i, i + 6).map(async (a) => { if (!(await cache.match(a))) await cache.add(a); }));
        faits = Math.min(adresses.length, i + 6);
        libelle.textContent = t('hors.encours', { n: Math.round((faits / adresses.length) * 100) });
      }
      libelle.textContent = t('hors.fini');
    } catch {
      libelle.textContent = t('hors.erreur');
      el.disabled = false;
    }
  },
  sauvegarder() {
    const { licence, essai, minuteurs, ...reste } = etat;
    telecharger(JSON.stringify({ application: 'benna', date: new Date().toISOString(), etat: reste }), `benna-sauvegarde-${aujourdhui()}.json`, 'application/json');
  },
  theme(el, e, app) {
    etat.theme = el.dataset.v;
    apresReglage(app);
  },
  devise(el, e, app) {
    etat.devise = el.dataset.v;
    apresReglage(app);
    app.nav();
    toast(t(`devise.fait.${etat.devise}`));
  },
  async essai(el, e, app) {
    if (!etat.essai) {
      etat.essai = new Date().toISOString();
      sauver();
      await calculerDroits();
      toast(t('essaiLance', { n: CONFIG.essaiJours }));
    }
    app.rafraichir();
  },
  activerCode(el, e, app) {
    activer(document.getElementById('code')?.value, app);
  },
  installer(el, e, app) {
    app.installer();
  },
  async effacer(el, e, app) {
    if (!window.confirm(t('effacerConfirm'))) return;
    const l = etat.lang;
    toutEffacer();
    effacerToutesLesVoix().catch(() => {});
    etat.lang = l;
    sauver();
    await calculerDroits();
    toast(t('efface'));
    app.theme();
    app.langue();
  },
  prixDefaut(el, e, app) {
    etat.prix[etat.devise] = {};
    sauver();
    app.rafraichir();
  },
};

export const changements = {
  repasDehors(el) {
    etat.repasDehors[etat.devise] = Math.max(0, Number(el.value) || 0);
    sauver();
  },
  async restaurer(el, e, app) {
    try {
      const lu = JSON.parse(await el.files[0].text());
      if (lu?.application !== 'benna' || !lu.etat) throw new Error('format');
      if (!window.confirm(t('sauve.confirmer'))) return;
      toast(t(restaurer(lu.etat) ? 'sauve.fait' : 'photoTropLourde'));
      app.theme();
      app.langue();
    } catch {
      toast(t('sauve.erreur'));
    }
  },
  prixIngredient(el) {
    const id = el.dataset.id;
    const v = parseFloat(el.value);
    etat.prix[etat.devise] ||= {};
    if (!Number.isFinite(v) || v < 0 || v === prixDe(id, etat.devise)) delete etat.prix[etat.devise][id];
    else etat.prix[etat.devise][id] = v;
    sauver();
    el.closest('li').classList.toggle('modifie', etat.prix[etat.devise][id] != null);
  },
};

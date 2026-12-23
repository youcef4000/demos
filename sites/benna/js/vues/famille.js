// Le cahier de famille : recettes personnelles, secret de la maison (écrit ou dit), partage par lien, vote du repas.

import { t, tl } from '../i18n.js';
import { etat, sauver, acces } from '../etat.js';
import { PAR_ID } from '../data/index.js';
import { ico, esc, entete, vide, toast, feuille, fermerFeuille, partager, reduirePhoto, carte, whatsapp } from '../ui.js';
import { dessin } from '../dessins.js';
import { rangerVoix, lireVoix, effacerVoix } from '../memoire.js';
import { celebrer } from '../progres.js';
import { CONFIG } from '../config.js';
import { trouver } from './recette.js';

/* ---------- Trier un texte collé ---------- */

// Les intertitres explicites priment sur les heuristiques de détection.
const ENTETE_INGREDIENTS = /^(?:ingr[ée]dients?|المكوّنات|المكونات|المقادير)\s*[:：]?$/i;
const ENTETE_ETAPES = /^(?:pr[ée]paration|[ée]tapes?|method|steps?|instructions?|directions?|طريقة التحضير|التحضير|الطريقة)\s*[:：]?$/i;
const NUMERO_ETAPE = /^[٠-٩\d]+[.)\]:-]\s*/;

export function decouper(texte) {
  const ingredients = [];
  const etapes = [];
  let section = null;
  for (const brute of String(texte || '').split(/\r?\n/)) {
    const ligne = brute.replace(/^[\s•*\-–—·✓✔▪◦]+/, '').trim();
    if (!ligne || /^(?:https?:\/\/|#)/i.test(ligne)) continue;
    if (ENTETE_INGREDIENTS.test(ligne)) {
      section = ingredients;
      continue;
    }
    if (ENTETE_ETAPES.test(ligne)) {
      section = etapes;
      continue;
    }
    if (section) {
      section.push(section === etapes ? ligne.replace(NUMERO_ETAPE, '') : ligne);
      continue;
    }
    const numerotee = NUMERO_ETAPE.test(ligne) && !/^\d+[.,]\d/.test(ligne);
    const quantite = /^(?:[٠-٩\d]+(?:[.,/][٠-٩\d]+)?|[½¼¾⅓⅔]|un|une|deux|trois|a|an|one|two)(?:\s|$)/i.test(ligne);
    if (!numerotee && (quantite || (brute.trim() !== ligne && ligne.length <= 50))) ingredients.push(ligne);
    else etapes.push(numerotee ? ligne.replace(NUMERO_ETAPE, '') : ligne);
  }
  return { ingredients, etapes };
}

/* ---------- Cahier : liste et formulaire ---------- */

let photo = null; // photo choisie dans le formulaire ouvert

function formulaire(p) {
  photo = p?.photo || null;
  const v = (x) => esc(x || '');
  return `<div class="page">
    ${entete(t(p ? 'famille.modifier' : 'nouvelleRecette'))}
    <p class="intro">${esc(t('persoIntro'))}</p>
    ${p ? '' : `<label class="champ large"><span>${esc(t('edition.importTexte'))}</span><textarea id="perso-source" rows="4" placeholder="${esc(t('edition.importExemple'))}"></textarea></label>
    <button class="bouton contour large" data-a="persoColler">${ico('liste')}${esc(t('edition.importOrganiser'))}</button>
    <hr class="trait">`}
    <label class="champ large"><span>${esc(t('persoTitre'))}</span><input type="text" id="perso-titre" maxlength="80" value="${v(p?.titre)}"></label>
    <div class="champs">
      <label class="champ"><span>${esc(t('famille.de'))}</span><input type="text" id="perso-de" maxlength="40" placeholder="${esc(t('famille.deExemple'))}" value="${v(p?.de)}"></label>
      <label class="champ"><span>${esc(t('persoParts'))}</span><input type="number" id="perso-parts" min="1" max="60" value="${p?.serves || etat.foyer.n || 4}" inputmode="numeric"></label>
    </div>
    <label class="champ large"><span>${esc(t('ingredients'))}</span><small>${esc(t('persoUneParLigne'))}</small><textarea id="perso-ingredients" rows="6">${v(p?.ingredients.join('\n'))}</textarea></label>
    <label class="champ large"><span>${esc(t('preparation'))}</span><small>${esc(t('persoUneParLigne'))}</small><textarea id="perso-etapes" rows="7">${v(p?.etapes.join('\n'))}</textarea></label>
    <label class="champ large"><span>${esc(t('persoLien'))}</span><input type="url" id="perso-lien" inputmode="url" placeholder="https://" value="${v(p?.lien)}"></label>
    <label class="bouton contour photo-bouton">${ico('photo')}<span>${esc(t(photo ? 'photoAjoutee' : 'ajouterPhoto'))}</span><input type="file" accept="image/*" data-c="photoPerso" hidden></label>
    <button class="bouton large" data-a="persoEnregistrer" data-id="${v(p?.id)}">${ico('ok')}${esc(t('enregistrer'))}</button>
    ${p ? `<button class="lien danger" data-a="persoSupprimer" data-id="${esc(p.id)}">${esc(t('supprimer'))}</button>` : ''}
  </div>`;
}

export function mesRecettes(sous) {
  const p = etat.perso.find((x) => x.id === sous);
  if (p) return formulaire(p);
  if (sous === 'nouvelle') {
    if (!acces('plus') && etat.perso.length >= CONFIG.persoGratuites) {
      return `<div class="page">${entete(t('nouvelleRecette'))}<div class="verrou">${ico('cadenas')}<h2>${esc(t('reserveA'))}</h2><p>${esc(t('persoLimite', { n: CONFIG.persoGratuites }))}</p><a class="bouton large" href="#/offres">${esc(t('voirOffres'))}</a></div></div>`;
    }
    return formulaire(null);
  }
  const secrets = Object.keys(etat.secrets).map((id) => Object.hasOwn(PAR_ID, id) && PAR_ID[id]).filter(Boolean);
  return `<div class="page">
    ${entete(t('mesRecettes'), { droite: `<a class="rond plein" href="#/mes-recettes/nouvelle" aria-label="${esc(t('nouvelleRecette'))}">${ico('plus')}</a>` })}
    <p class="intro">${esc(t('famille.intro'))}</p>
    ${etat.perso.length
      ? `<div class="grille">${etat.perso.map((x) => carte(trouver(x.id))).join('')}</div>
         <a class="bouton large" href="#/mes-recettes/nouvelle">${ico('plus')}${esc(t('nouvelleRecette'))}</a>`
      : vide('carnet', t('persoVide'), t('persoVideTexte'), `<a class="bouton" href="#/mes-recettes/nouvelle">${esc(t('nouvelleRecette'))}</a>`)}
    ${secrets.length ? `<section class="bloc"><h2>${esc(t('famille.secrets'))}</h2><div class="grille">${secrets.map((r) => carte(r)).join('')}</div></section>` : ''}
  </div>`;
}

/* ---------- Le secret de la maison ---------- */

export function blocSecret(r) {
  const s = etat.secrets[r.id];
  return `<section class="bloc"><div class="secret">
    <h2>${dessin('carnet')}${esc(t('secret.titre'))}</h2>
    ${s ? `${s.texte ? `<p class="secret-mots">${esc(s.texte)}</p>` : ''}${s.de ? `<p class="note">${esc(t('deQui', { nom: s.de }))}</p>` : ''}
      ${s.voix ? `<div id="voix"><button class="bouton" data-a="ecouterVoix" data-id="${r.id}">${ico('son')}${esc(t('secret.ecouter'))}</button></div>` : ''}
      <button class="lien" data-a="secretOuvrir" data-id="${r.id}">${esc(t('modifier'))}</button>`
      : `<p>${esc(t('secret.texte'))}</p><p><button class="bouton contour" data-a="secretOuvrir" data-id="${r.id}">${ico('crayon')}${esc(t('secret.ajouter'))}</button></p>`}
  </div></section>`;
}

const DUREE_MAX = 90; // secondes
const prise = { son: null, retirer: false, magneto: null, minuterie: null };

const peutEnregistrer = () => !!(navigator.mediaDevices?.getUserMedia && window.MediaRecorder);

function arreterPrise() {
  clearInterval(prise.minuterie);
  if (prise.magneto?.state === 'recording') prise.magneto.stop();
}

function zoneVoix(garde) {
  if (prise.magneto?.state === 'recording') return `<p class="enregistre"><i></i><span id="chrono">0:00</span></p><button class="bouton large" data-a="voixStop">${ico('pause')}${esc(t('arreter'))}</button>`;
  if (prise.son || garde) {
    return `<p class="etiquette">${ico('ok')}${esc(t('secret.voixPrete'))}</p>
      <div class="fiche-actions"><button class="bouton contour" data-a="voixDepart">${ico('relancer')}${esc(t('secret.refaire'))}</button><button class="bouton contour" data-a="voixRetirer">${ico('corbeille')}${esc(t('retirer'))}</button></div>`;
  }
  return `<button class="bouton contour large" data-a="voixDepart">${ico('micro')}${esc(t('secret.enregistrer'))}</button>`;
}

const majVoix = (garde) => {
  const zone = document.getElementById('zone-voix');
  if (zone) zone.innerHTML = zoneVoix(garde);
};

/* ---------- Partage d'une recette de famille par lien ---------- */

const versLien = (o) => btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const depuisLien = (s) => JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0))));
const TAILLE_MAX = 7000;

// La photo, la voix et le secret ne partent jamais dans le lien. Renvoie '' si la recette est trop longue.
export function lienRecette(id) {
  const p = etat.perso.find((x) => x.id === id);
  if (!p) return '';
  const code = versLien({ t: p.titre, d: p.de || '', n: p.serves, i: p.ingredients, e: p.etapes, l: p.lien || '' });
  return code.length > TAILLE_MAX ? '' : `${new URL('./', document.baseURI).href}#/recevoir/${code}`;
}

// Contenu venu d'ailleurs : on ne garde que ce qui a la forme attendue.
export function lireRecetteRecue(code) {
  try {
    if (!code || code.length > TAILLE_MAX) return null;
    const o = depuisLien(code);
    const mot = (x, n) => (typeof x === 'string' ? x.replace(/\s+/g, ' ').trim().slice(0, n) : '');
    const liste = (x) => (Array.isArray(x) ? x.slice(0, 60).map((l) => mot(l, 600)).filter(Boolean) : []);
    const p = { titre: mot(o.t, 80), de: mot(o.d, 40), serves: Math.min(60, Math.max(1, Math.round(Number(o.n)) || 4)), ingredients: liste(o.i), etapes: liste(o.e), lien: /^https?:\/\//i.test(o.l) ? mot(o.l, 300) : '' };
    return p.titre && p.etapes.length ? p : null;
  } catch {
    return null;
  }
}

export function recevoir(code) {
  const p = lireRecetteRecue(code);
  if (!p) return `<div class="page">${entete(t('famille.recue'))}${vide('carnet', t('famille.lienCasse'), t('famille.lienCasseTexte'), `<a class="bouton" href="#/">${esc(t('nav.accueil'))}</a>`)}</div>`;
  return `<div class="page">
    ${entete(t('famille.recue'))}
    <p class="intro">${esc(t('famille.recueTexte'))}</p>
    <section class="secret"><h2>${dessin('carnet')}${esc(p.titre)}</h2>
      <p class="note">${p.de ? `${esc(t('deQui', { nom: p.de }))} · ` : ''}${p.serves} ${esc(t('personnes'))}</p></section>
    <section class="bloc"><h2>${esc(t('ingredients'))}</h2><ul class="ingredients">${p.ingredients.map((l) => `<li><span>${esc(l)}</span></li>`).join('')}</ul></section>
    <section class="bloc"><h2>${esc(t('preparation'))}</h2><ol class="etapes">${p.etapes.map((l, i) => `<li><span class="num">${i + 1}</span><p>${esc(l)}</p></li>`).join('')}</ol></section>
    <button class="bouton large" data-a="recevoirGarder" data-code="${esc(code)}">${ico('ok')}${esc(t('famille.garder'))}</button>
    <a class="bouton contour large" href="#/">${esc(t('famille.nonMerci'))}</a>
  </div>`;
}

/* ---------- Vote du repas ---------- */

export const lienVote = (ids) => `${new URL('./', document.baseURI).href}#/vote/${ids.join(',')}`;

export function vote(arg) {
  const liste = String(arg || '').split(',').slice(0, 4).filter((id) => Object.hasOwn(PAR_ID, id)).map((id) => PAR_ID[id]);
  if (liste.length < 2) return `<div class="page">${entete(t('vote.titre'))}${vide('cloche', t('introuvable'), t('introuvableTexte'), `<a class="bouton" href="#/cesoir">${esc(t('nav.cesoir'))}</a>`)}</div>`;
  return `<div class="page">
    ${entete(t('vote.titre'))}
    <p class="intro">${esc(t('vote.intro'))}</p>
    <div class="grille">${liste.map((r) => `<div class="bulletin">${carte(r)}<a class="bouton large" href="${whatsapp(t('vote.message', { titre: tl(r.t) }))}" target="_blank" rel="noopener noreferrer">${ico('vote')}${esc(t('vote.pour'))}</a></div>`).join('')}</div>
  </div>`;
}

/* ---------- Actions ---------- */

const lignesDe = (id) => (document.getElementById(id)?.value || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
const valeur = (id) => document.getElementById(id)?.value.trim() || '';

export const actions = {
  async persoColler() {
    let texte = document.getElementById('perso-source').value;
    if (!texte.trim()) {
      try {
        texte = await navigator.clipboard.readText();
      } catch {
        texte = '';
      }
    }
    if (!texte.trim()) {
      toast(t('persoPressePapier'));
      return;
    }
    const d = decouper(texte);
    document.getElementById('perso-ingredients').value = d.ingredients.join('\n');
    document.getElementById('perso-etapes').value = d.etapes.join('\n');
    toast(t('persoTrie'));
  },
  persoEnregistrer(el, e, app) {
    const titre = valeur('perso-titre');
    const etapes = lignesDe('perso-etapes');
    if (!titre || !etapes.length) {
      toast(t('persoIncomplet'));
      return;
    }
    const lien = valeur('perso-lien');
    const id = el.dataset.id || `p${Date.now()}`;
    const p = {
      id, titre, de: valeur('perso-de'), lien: /^https?:\/\//i.test(lien) ? lien : '',
      serves: Math.min(60, Math.max(1, Math.round(Number(valeur('perso-parts')) || 4))),
      ingredients: lignesDe('perso-ingredients'), etapes, photo,
    };
    const i = etat.perso.findIndex((x) => x.id === id);
    if (i >= 0) etat.perso[i] = p;
    else etat.perso.push(p);
    if (!sauver()) {
      p.photo = null;
      sauver();
      toast(t('photoTropLourde'));
    } else toast(t('enregistre'));
    celebrer();
    app.aller(`#/r/${id}`);
  },
  persoSupprimer(el, e, app) {
    if (!window.confirm(t('famille.supprimerConfirm'))) return;
    const { id } = el.dataset;
    etat.perso = etat.perso.filter((p) => p.id !== id);
    etat.favoris = etat.favoris.filter((x) => x !== id);
    if (etat.secrets[id]?.voix) effacerVoix(id).catch(() => {});
    delete etat.secrets[id];
    sauver();
    app.aller('#/mes-recettes');
  },
  secretOuvrir(el) {
    const { id } = el.dataset;
    const s = etat.secrets[id] || {};
    Object.assign(prise, { son: null, retirer: false });
    feuille(`<h2>${esc(t('secret.titre'))}</h2><div id="secret-form" data-id="${id}">
      <label class="champ large"><span>${esc(t('secret.mots'))}</span><textarea id="secret-texte" rows="4" maxlength="1200" placeholder="${esc(t('secret.exemple'))}">${esc(s.texte || '')}</textarea></label>
      <label class="champ large"><span>${esc(t('famille.de'))}</span><input type="text" id="secret-de" maxlength="40" placeholder="${esc(t('famille.deExemple'))}" value="${esc(s.de || '')}"></label>
      ${peutEnregistrer() ? `<p class="label">${esc(t('secret.voix'))}</p><p class="note">${esc(t('secret.voixTexte'))}</p><div id="zone-voix" aria-live="polite">${zoneVoix(s.voix)}</div>` : ''}
      <button class="bouton large" data-a="secretGarder" data-id="${id}">${ico('ok')}${esc(t('enregistrer'))}</button></div>`);
  },
  async secretGarder(el, e, app) {
    const { id } = el.dataset;
    const texte = valeur('secret-texte');
    const de = valeur('secret-de');
    if (prise.magneto?.state === 'recording') {
      const fini = new Promise((ok) => prise.magneto.addEventListener('stop', ok, { once: true }));
      arreterPrise();
      await fini;
    }
    let voix = !!etat.secrets[id]?.voix && !prise.retirer;
    try {
      if (prise.son) {
        await rangerVoix(id, prise.son);
        voix = true;
      } else if (prise.retirer) await effacerVoix(id);
    } catch {
      toast(t('secret.voixImpossible'));
    }
    if (texte || voix) etat.secrets[id] = { texte, de, voix };
    else delete etat.secrets[id];
    prise.son = null;
    sauver();
    celebrer();
    fermerFeuille();
    toast(t('enregistre'));
    app.rafraichir();
  },
  async voixDepart() {
    let flux;
    try {
      flux = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      toast(t('secret.microRefuse'));
      return;
    }
    const morceaux = [];
    const magneto = new MediaRecorder(flux);
    Object.assign(prise, { magneto, son: null, retirer: false });
    magneto.ondataavailable = (x) => { if (x.data.size) morceaux.push(x.data); };
    magneto.onstop = () => {
      flux.getTracks().forEach((piste) => piste.stop());
      // La feuille a été fermée sans enregistrer : on ne garde rien.
      if (document.getElementById('secret-form') && morceaux.length) prise.son = new Blob(morceaux, { type: magneto.mimeType });
      majVoix();
    };
    magneto.start();
    const depart = Date.now();
    prise.minuterie = setInterval(() => {
      const s = Math.floor((Date.now() - depart) / 1000);
      const chrono = document.getElementById('chrono');
      if (chrono) chrono.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      if (!chrono || s >= DUREE_MAX) arreterPrise();
    }, 250);
    majVoix();
  },
  voixStop() {
    arreterPrise();
  },
  voixRetirer() {
    Object.assign(prise, { son: null, retirer: true });
    majVoix(false);
  },
  async ecouterVoix(el) {
    const zone = document.getElementById('voix');
    try {
      const son = await lireVoix(el.dataset.id);
      if (!son) throw new Error('absent');
      const lecteur = document.createElement('audio');
      lecteur.controls = true;
      lecteur.src = URL.createObjectURL(son);
      zone.replaceChildren(lecteur);
      await lecteur.play();
    } catch (err) {
      if (err.message === 'absent') zone.textContent = t('secret.voixAbsente');
    }
  },
  envoyerFamille(el) {
    const p = etat.perso.find((x) => x.id === el.dataset.id);
    const lien = lienRecette(el.dataset.id);
    if (p && lien) partager(p.titre, t('famille.message', { titre: p.titre }), lien);
  },
  envoyerTexte(el) {
    const p = etat.perso.find((x) => x.id === el.dataset.id);
    if (!p) return;
    const texte = [`*${p.titre}*`, p.de ? t('deQui', { nom: p.de }) : '', '', `*${t('ingredients')}*`, ...p.ingredients.map((x) => `• ${x}`), '', `*${t('preparation')}*`, ...p.etapes.map((x, i) => `${i + 1}. ${x}`)].filter((x, i) => x || i > 1).join('\n');
    window.open(whatsapp(texte), '_blank', 'noopener');
  },
  recevoirGarder(el, e, app) {
    const p = lireRecetteRecue(el.dataset.code);
    if (!p) return;
    const id = `p${Date.now()}`;
    etat.perso.push({ id, photo: null, ...p });
    sauver();
    celebrer();
    toast(t('famille.gardee'));
    app.aller(`#/r/${id}`);
  },
  voter(el) {
    const ids = el.dataset.ids.split(',');
    partager(t('vote.titre'), t('vote.invitation'), lienVote(ids));
  },
};

export const changements = {
  async photoPerso(el) {
    const f = el.files?.[0];
    if (!f) return;
    photo = await reduirePhoto(f, 800);
    const libelle = el.parentElement.querySelector('span');
    if (libelle) libelle.textContent = t(photo ? 'photoAjoutee' : 'ajouterPhoto');
  },
};

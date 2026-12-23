// Chef d'orchestre : plusieurs plats prêts à la même heure. Benna calcule à rebours quand commencer chaque geste.

import { t, tl, lang } from '../i18n.js';
import { etat, sauver, jourLocal } from '../etat.js';
import { RECETTES, PAR_ID } from '../data/index.js';
import { ico, esc, entete, toast, feuille, fermerFeuille, vignette, duree, telecharger } from '../ui.js';
import { orchestrer, coucherSoleil, tempsTotal } from '../core.js';
import { dessin } from '../dessins.js';
import { VILLES, villeParDefaut } from '../villes.js';
import { agenda } from '../agenda.js';
import { sonner, blocMinuteur, minuteur } from '../minuteurs.js';
import { celebrer } from '../progres.js';
import { aEviter } from '../criteres.js';
import { texteEtape } from './recette.js';

const MAX = 4;
const o = () => etat.orchestre;
const plats = () => o().ids.filter((id) => Object.hasOwn(PAR_ID, id)).map((id) => PAR_ID[id]);
const heure = (ms) => new Date(ms).toLocaleTimeString(lang() === 'ar' ? 'ar-DZ-u-nu-latn' : lang(), { hour: '2-digit', minute: '2-digit', hour12: false });
const pourChamp = (d) => `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
const ville = () => (Object.hasOwn(VILLES, etat.ville) ? etat.ville : villeParDefaut(etat.region));
const cleTache = (x) => `${x.recette}:${x.etape}`;

// Prochaine fois qu'il sera cette heure-là, aujourd'hui ou demain.
function prochaine(hhmm) {
  const [h, m] = (hhmm || '20:00').split(':').map(Number);
  const d = new Date();
  d.setHours(h, m, 0, 0);
  if (d <= Date.now()) d.setDate(d.getDate() + 1);
  return d.getTime();
}

function coucher() {
  const [, lat, lon] = VILLES[ville()];
  const jour = new Date();
  let d = coucherSoleil(jour, lat, lon);
  if (d <= Date.now()) {
    jour.setDate(jour.getDate() + 1);
    d = coucherSoleil(jour, lat, lon);
  }
  d.setSeconds(0, 0);
  return d;
}

const heureVoulue = () => o().heure || '20:00';

function choix() {
  const liste = plats();
  const fin = prochaine(heureVoulue());
  const plan = liste.length ? orchestrer(liste, fin) : null;
  const retard = plan ? Date.now() - plan.debut : 0;
  return `<div class="page">
    ${entete(t('orch.titre'))}
    <p class="intro">${esc(t('orch.intro'))}</p>
    <section class="bloc"><h2>${esc(t('orch.plats'))}</h2>
      ${liste.length ? `<ul class="pupitre">${liste.map((r) => `<li>${vignette(r)}<span><strong>${esc(tl(r.t))}</strong><small class="note">${duree(tempsTotal(r))}</small></span><button class="rond" data-a="orchRetirer" data-id="${r.id}" aria-label="${esc(t('retirer'))}">${ico('fermer')}</button></li>`).join('')}</ul>` : ''}
      ${liste.length < MAX ? `<button class="bouton contour large" data-a="orchChoisir">${ico('plus')}${esc(t('orch.ajouter'))}</button>` : ''}
      ${liste.length ? '' : `<button class="bouton contour large" data-a="orchExemple">${ico('idee')}${esc(t('orch.exemple'))}</button>`}
    </section>
    <section class="bloc"><h2>${esc(t('orch.heure'))}</h2>
      <div class="heures"><label class="champ"><span>${esc(t('orch.service'))}</span><input type="time" value="${heureVoulue()}" data-c="orchHeure"></label>
      <label class="champ"><span>${esc(t('ville'))}</span><select data-c="ville">${Object.entries(VILLES).map(([id, [nom]]) => `<option value="${id}" ${ville() === id ? 'selected' : ''}>${esc(tl(nom))}</option>`).join('')}</select></label></div>
      <button class="bouton contour large" data-a="orchCoucher">${esc(t('orch.coucher', { h: heure(coucher()) }))}</button>
      <p class="note">${esc(t('orch.coucherNote'))}</p>
    </section>
    ${plan ? `<div class="compte-rebours"><small>${esc(t('orch.commencer'))}</small><b>${quand(plan.debut)}</b><small>${esc(t('orch.duree', { d: duree(Math.round((fin - plan.debut) / 60000)) }))}</small></div>
      ${retard > 0 ? `<p class="alerte">${ico('info')}<span>${esc(t('orch.retard', { h: heure(fin + retard + 300000) }))}</span></p><button class="bouton contour large" data-a="orchDecaler" data-ms="${fin + retard + 300000}">${esc(t('orch.decaler', { h: heure(fin + retard + 300000) }))}</button>` : ''}
      ${plan.fours ? `<p class="conseil">${ico('info')}${esc(t('orch.fours'))}</p>` : ''}
      <button class="bouton large" data-a="orchLancer">${ico('lecture', 'dir')}${esc(t('orch.lancer'))}</button>` : ''}
  </div>`;
}

// L'heure, avec le jour quand ce n'est pas aujourd'hui.
function quand(ms) {
  const jour = jourLocal(ms);
  if (jour === jourLocal()) return heure(ms);
  return `${new Date(ms).toLocaleDateString(lang() === 'ar' ? 'ar-DZ-u-nu-latn' : lang(), { weekday: 'short' })} ${heure(ms)}`;
}

function partition() {
  const liste = plats();
  const plan = orchestrer(liste, o().fin);
  const couleur = (id) => `c${liste.findIndex((r) => r.id === id)}`;
  const reste = plan.taches.filter((x) => !o().faits[cleTache(x)]);
  const courante = reste[0];
  const finie = !reste.length;
  return `<div class="page">
    ${entete(t('orch.titre'))}
    ${finie
      ? `<div class="compte-rebours">${dessin('cloche')}<b>${esc(t('orch.pret'))}</b><small>${esc(t('orch.pretTexte'))}</small></div><button class="bouton large" data-a="orchArreter">${esc(t('terminer'))}</button>`
      : `<div class="compte-rebours"><small>${esc(t('orch.aTable', { h: quand(o().fin) }))}</small><b>${esc(t(courante.debut > Date.now() ? 'orch.prochain' : 'orch.maintenant', { h: quand(courante.debut) }))}</b><small>${liste.map((r) => esc(tl(r.t))).join(' · ')}</small></div>`}
    <ol class="partition">${plan.taches.map((x) => {
      const r = PAR_ID[x.recette];
      const s = r.steps[x.etape];
      const fait = !!o().faits[cleTache(x)];
      const cle = cleTache(x);
      return `<li class="${x.actif ? '' : 'seul'} ${fait ? 'fait' : ''} ${x === courante ? 'maintenant' : ''}">
        <time>${quand(x.debut)}</time>
        <div><small><i class="${couleur(x.recette)}"></i>${esc(tl(r.t))} · ${duree(x.min)}${x.actif ? '' : ` · ${esc(t('orch.seul'))}`}</small><p>${esc(texteEtape(s))}</p>
          ${s.m && !fait && (x === courante || minuteur(cle)) ? `<div class="etape-plus">${blocMinuteur(cle, tl(r.t), s.m)}</div>` : ''}</div>
        <input type="checkbox" data-c="orchFait" data-cle="${cle}" ${fait ? 'checked' : ''} aria-label="${esc(t('orch.fait'))}">
      </li>`;
    }).join('')}</ol>
    <button class="bouton contour large" data-a="orchAgenda">${ico('calendrier')}${esc(t('orch.agenda'))}</button>
    ${finie ? '' : `<button class="lien danger" data-a="orchArreter">${esc(t('orch.arreter'))}</button>`}
  </div>`;
}

export function orchestre() {
  // Un repas commencé puis oublié : on le range six heures après l'heure prévue.
  if (o().fin && o().fin < Date.now() - 6 * 3600000) Object.assign(o(), { fin: null, faits: {} });
  return o().fin && plats().length ? partition() : choix();
}

/* ---------- Alerte quand un geste doit commencer ---------- */

let derniereVerification = Date.now();

export function surveiller(app) {
  const avant = derniereVerification;
  derniereVerification = Date.now();
  if (!o().fin || o().fin < Date.now()) return;
  const du = orchestrer(plats(), o().fin).taches.filter((x) => x.debut > avant && x.debut <= derniereVerification && !o().faits[cleTache(x)]);
  if (!du.length) return;
  sonner();
  toast(t('orch.alerte', { titre: tl(PAR_ID[du[0].recette].t) }));
  if (location.hash.startsWith('#/orchestre')) app.rafraichir();
}

/* ---------- Actions ---------- */

const ajouter = (ids) => {
  o().ids = [...new Set([...o().ids, ...ids])].filter((id) => Object.hasOwn(PAR_ID, id)).slice(0, MAX);
  sauver();
};

export const actions = {
  orchChoisir() {
    const cats = ['soupe', 'entree', 'plat', 'street', 'accompagnement', 'pain', 'dessert', 'oriental', 'gateau', 'tarte', 'patisserie', 'biscuit'];
    feuille(`<h2>${esc(t('orch.ajouter'))}</h2>${cats.map((c) => {
      const liste = RECETTES.filter((r) => r.cat === c && !o().ids.includes(r.id) && !aEviter(r).length);
      return liste.length ? `<h3>${esc(t(`cat.${c}`))}</h3><div class="choix-liste">${liste.map((r) => `<button data-a="orchPrendre" data-id="${r.id}">${vignette(r)}<span>${esc(tl(r.t))}</span><small class="note">${duree(tempsTotal(r))}</small></button>`).join('')}</div>` : '';
    }).join('')}`);
  },
  orchPrendre(el, e, app) {
    ajouter([el.dataset.id]);
    fermerFeuille();
    app.rafraichir();
  },
  orchExemple(el, e, app) {
    ajouter(['chorba-frik', 'bourek-viande', 'tajine-zitoune', 'mhalbi']);
    app.rafraichir();
  },
  orchestrerAvec(el, e, app) {
    Object.assign(o(), { ids: [], fin: null, faits: {} });
    ajouter(el.dataset.ids.split(','));
    app.aller('#/orchestre');
  },
  orchRetirer(el, e, app) {
    o().ids = o().ids.filter((id) => id !== el.dataset.id);
    sauver();
    app.rafraichir();
  },
  orchCoucher(el, e, app) {
    o().heure = pourChamp(coucher());
    sauver();
    app.rafraichir();
  },
  orchDecaler(el, e, app) {
    o().heure = pourChamp(new Date(Number(el.dataset.ms)));
    sauver();
    app.rafraichir();
  },
  orchLancer(el, e, app) {
    Object.assign(o(), { fin: prochaine(heureVoulue()), faits: {} });
    sauver();
    app.aller('#/orchestre');
  },
  orchArreter(el, e, app) {
    Object.assign(o(), { fin: null, faits: {}, ids: [] });
    sauver();
    app.aller('#/orchestre');
  },
  orchAgenda() {
    const plan = orchestrer(plats(), o().fin);
    const detail = plan.taches.map((x) => `${heure(x.debut)} · ${tl(PAR_ID[x.recette].t)} : ${texteEtape(PAR_ID[x.recette].steps[x.etape])}`).join('\n');
    telecharger(agenda({ titre: t('orch.agendaTitre', { h: heure(o().fin) }), detail, debut: new Date(plan.debut), fin: new Date(o().fin), avance: 10 }), 'benna-repas.ics', 'text/calendar');
  },
};

export const changements = {
  orchHeure(el, e, app) {
    if (!el.value) return;
    o().heure = el.value;
    sauver();
    app.rafraichir();
  },
  ville(el, e, app) {
    etat.ville = el.value;
    sauver();
    app.rafraichir();
  },
  orchFait(el, e, app) {
    const { cle } = el.dataset;
    if (el.checked) o().faits[cle] = true;
    else delete o().faits[cle];
    const total = plats().reduce((n, r) => n + r.steps.length, 0);
    if (Object.keys(o().faits).length >= total && plats().length > 1) o().reussi = true;
    sauver();
    celebrer();
    app.rafraichir();
  },
};

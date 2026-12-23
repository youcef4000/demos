// Atelier Pro : prix de revient, fiches produit, devis, commandes.

import { t, tl, lang } from '../i18n.js';
import { etat, sauver, acces } from '../etat.js';
import { RECETTES } from '../data/index.js';
import { ico, esc, entete, vide, toast, whatsapp, feuille, fermerFeuille, date } from '../ui.js';
import { coutRecette, prixDeRevient } from '../core.js';
import { trouver } from './recette.js';
import { CONFIG } from '../config.js';

/* ---------- Atelier Pro ---------- */

// Valeurs de départ, à corriger : emballage par pièce, frais du lot, heure de travail.
const DEPART = { DZD: [10, 200, 400], EUR: [0.15, 2, 12], CAD: [0.25, 3, 17] };
const nouvelleFiche = () => {
  const [emballage, frais, taux] = DEPART[etat.devise] || DEPART.DZD;
  return { id: `f${Date.now()}`, devise: etat.devise, nom: '', recette: 'makrout', pieces: 30, matieres: 0, emballage, frais, heures: 2, taux, marge: 40 };
};
let fiche = null; // fiche en cours d'édition

const matieresDe = (f) => {
  const r = f.recette && trouver(f.recette);
  if (!r || r.perso) return Number(f.matieres) || 0;
  return coutRecette(r, f.pieces, f.devise, etat.prix);
};

// Même écriture que le reste de l'application : « DA » (ou دج), avec les centimes pour que pièce × quantité tombe juste.
const prixPro = (n, devise) =>
  devise === 'DZD'
    ? `${new Intl.NumberFormat('fr', { minimumFractionDigits: Math.round(n * 100) % 100 ? 2 : 0, maximumFractionDigits: 2 }).format(n)}\u00a0${lang() === 'ar' ? 'دج' : 'DA'}`
    : new Intl.NumberFormat(lang(), { style: 'currency', currency: devise }).format(n);

const calcul = (f) => prixDeRevient({ matieres: matieresDe(f), pieces: Number(f.pieces) || 1, emballage: Number(f.emballage) || 0, frais: Number(f.frais) || 0, heures: Number(f.heures) || 0, taux: Number(f.taux) || 0, marge: Number(f.marge) || 0 });

function resultat(f) {
  const c = calcul(f);
  const parts = [['matieres', c.parPiece.matieres], ['emballage', c.parPiece.emballage], ['frais', c.parPiece.frais], ['travail', c.parPiece.travail]];
  const somme = c.revient || 1;
  return `<div class="pro-resultat">
    <div class="pro-chiffres">
      <p><small>${esc(t('proRevient'))}</small><b>${prixPro(c.revient, f.devise)}</b></p>
      <p class="fort"><small>${esc(t('proVente'))}</small><b>${prixPro(c.vente, f.devise)}</b></p>
      <p><small>${esc(t('proBenefice'))}</small><b>${prixPro(c.benefice, f.devise)}</b></p>
    </div>
    <div class="barre-parts" role="img" aria-label="${esc(t('proDetail'))}">${parts.map(([k, v]) => `<i class="p-${k}" style="width:${(v / somme) * 100}%"></i>`).join('')}</div>
    <ul class="legende">${parts.map(([k, v]) => `<li><i class="p-${k}"></i>${esc(t(`pro.c.${k}`))}<b>${prixPro(v, f.devise)}</b></li>`).join('')}</ul>
    ${c.travail === 0 ? `<p class="conseil">${ico('idee')}${esc(t('proOubli'))}</p>` : ''}
  </div>`;
}

const champ = (cle, f, { pas = 1, suffixe = '' } = {}) =>
  `<label class="champ"><span>${esc(t(`pro.f.${cle}`))}</span><span class="saisie"><input type="number" inputmode="decimal" min="0" step="${pas}" value="${f[cle]}" data-s="proChamp" data-k="${cle}">${suffixe ? `<small>${esc(suffixe)}</small>` : ''}</span></label>`;

function editeur(f) {
  const r = f.recette && trouver(f.recette);
  const monnaie = f.devise === 'DZD' ? (lang() === 'ar' ? 'دج' : 'DA') : f.devise === 'CAD' ? 'CAD' : '€';
  const options = [...RECETTES.filter((x) => x.per === 'pcs' || x.kind === 'sucre'), ...RECETTES.filter((x) => x.per !== 'pcs' && x.kind !== 'sucre')];
  return `<div class="page">
    ${entete(t('proFiche'))}
    <label class="champ large"><span>${esc(t('pro.f.nom'))}</span><input type="text" value="${esc(f.nom)}" data-s="proChamp" data-k="nom" maxlength="60" placeholder="${esc(t('proNomEx'))}"></label>
    <label class="champ large"><span>${esc(t('pro.f.recette'))}</span>
      <select data-c="proRecette"><option value="">${esc(t('proSansRecette'))}</option>${options.map((x) => `<option value="${x.id}" ${x.id === f.recette ? 'selected' : ''}>${esc(tl(x.t))}</option>`).join('')}</select></label>
    <div class="champs">
      ${champ('pieces', f)}
      ${r ? `<p class="champ"><span>${esc(t('pro.f.matieres'))}</span><b id="pro-matieres">${prixPro(matieresDe(f), f.devise)}</b></p>` : champ('matieres', f, { pas: 10, suffixe: monnaie })}
      ${champ('emballage', f, { pas: 5, suffixe: monnaie })}
      ${champ('frais', f, { pas: 10, suffixe: monnaie })}
      ${champ('heures', f, { pas: 0.5, suffixe: t('h') })}
      ${champ('taux', f, { pas: 10, suffixe: monnaie })}
    </div>
    <label class="champ large"><span>${esc(t('pro.f.marge'))} : <b id="pro-marge">${f.marge} %</b></span><input type="range" min="0" max="150" step="5" value="${f.marge}" data-s="proChamp" data-k="marge"></label>
    <div id="pro-resultat">${resultat(f)}</div>
    <button class="bouton large" data-a="proEnregistrer">${ico('ok')}${esc(t('enregistrer'))}</button>
    <button class="bouton contour large" data-a="proDevis">${ico('message')}${esc(t('proDevis'))}</button>
    ${etat.pro.fiches.some((x) => x.id === f.id) ? `<button class="lien danger" data-a="proSupprimer">${esc(t('supprimer'))}</button>` : ''}
  </div>`;
}

const STATUTS = ['afaire', 'prete', 'livree'];

export function pro(sous) {
  if (!acces('pro')) {
    return `<div class="page">${entete(t('atelierPro'))}
      <div class="verrou">${ico('pro')}<h2>${esc(t('proAccroche'))}</h2><p>${esc(t('proTexte'))}</p>
      <ul class="regles">${[1, 2, 3, 4].map((i) => `<li>${ico('ok')}${esc(t(`pro.${i}`))}</li>`).join('')}</ul>
      ${etat.essai ? '' : `<button class="bouton large" data-a="essai">${esc(t('essayer', { n: CONFIG.essaiJours }))}</button>`}
      <a class="bouton contour large" href="#/offres">${esc(t('voirOffres'))}</a></div></div>`;
  }
  if (sous === 'fiche') {
    fiche ||= nouvelleFiche();
    return editeur(fiche);
  }
  const commandes = etat.pro.commandes.map((c, i) => ({ ...c, i })).filter((c) => c.devise === etat.devise);
  const reste = commandes.filter((c) => c.statut !== 'livree').reduce((s, c) => s + Math.max(0, c.total - c.acompte), 0);
  return `<div class="page">
    ${entete(t('atelierPro'))}
    ${CONFIG.proDemo ? `<p class="intro">${esc(t('edition.proDemo'))}</p>` : ''}
    <p class="note">${esc(t('devise'))} · ${esc(t(`devise.${etat.devise}`))} · <a href="#/reglages">${esc(t('reglages'))}</a></p>
    <section class="bloc">
      <div class="bloc-tete"><h2>${esc(t('proFiches'))}</h2><button class="bouton petit" data-a="proNouvelle">${ico('plus')}${esc(t('nouvelle'))}</button></div>
      ${
        etat.pro.fiches.length
          ? `<ul class="fiches">${etat.pro.fiches
              .map((f) => {
                const c = calcul(f);
                return `<li><button data-a="proOuvrir" data-id="${f.id}"><strong>${esc(f.nom || t('sansNom'))}</strong><small>${esc(t('proLot', { n: f.pieces }))} · ${esc(t('proRevient'))} ${prixPro(c.revient, f.devise)}</small></button><b>${prixPro(c.vente, f.devise)}</b></li>`;
              })
              .join('')}</ul>`
          : `<p class="note">${esc(t('proAucuneFiche'))}</p>`
      }
    </section>
    <section class="bloc">
      <div class="bloc-tete"><h2>${esc(t('proCommandes'))}</h2><button class="bouton petit" data-a="proCommande">${ico('plus')}${esc(t('nouvelle'))}</button></div>
      ${
        commandes.length
          ? `<ul class="commandes">${commandes
              .map(
                (c) => `<li class="s-${c.statut}"><div><strong>${esc(c.client)}</strong><small>${esc(c.quoi)}${c.pour ? ` · ${esc(date(c.pour))}` : ''}</small>
                <small>${prixPro(c.total, c.devise)}${c.acompte ? ` · ${esc(t('proAcompte'))} ${prixPro(c.acompte, c.devise)}` : ''}</small></div>
                <button class="pastille bouton-pastille" data-a="proStatut" data-i="${c.i}">${esc(t(`statut.${c.statut}`))}</button>
                <button class="rond" data-a="proCommandeRetirer" data-i="${c.i}" aria-label="${esc(t('retirer'))}">${ico('corbeille')}</button></li>`,
              )
              .join('')}</ul><p class="total"><span>${esc(t('proAEncaisser'))}</span><b>${prixPro(reste, etat.devise)}</b></p>`
          : `<p class="note">${esc(t('proAucuneCommande'))}</p>`
      }
    </section>
  </div>`;
}

/* ---------- Actions ---------- */

export const actions = {
  proNouvelle(el, e, app) {
    fiche = nouvelleFiche();
    app.aller('#/pro/fiche');
  },
  proOuvrir(el, e, app) {
    fiche = { ...etat.pro.fiches.find((f) => f.id === el.dataset.id) };
    app.aller('#/pro/fiche');
  },
  proEnregistrer(el, e, app) {
    const i = etat.pro.fiches.findIndex((f) => f.id === fiche.id);
    if (i >= 0) etat.pro.fiches[i] = { ...fiche };
    else etat.pro.fiches.push({ ...fiche });
    sauver();
    toast(t('enregistre'));
    app.aller('#/pro');
  },
  proSupprimer(el, e, app) {
    etat.pro.fiches = etat.pro.fiches.filter((f) => f.id !== fiche.id);
    sauver();
    app.aller('#/pro');
  },
  proDevis() {
    const c = calcul(fiche);
    const nom = fiche.nom || (fiche.recette && tl(trouver(fiche.recette).t)) || t('sansNom');
    const texte = t('proDevisTexte', { nom, n: fiche.pieces, piece: prixPro(c.vente, fiche.devise), total: prixPro(c.vente * fiche.pieces, fiche.devise) });
    window.open(whatsapp(texte), '_blank', 'noopener');
  },
  proCommande() {
    feuille(`<h2>${esc(t('proCommandes'))}</h2>
      <label class="champ large"><span>${esc(t('cmd.client'))}</span><input type="text" id="cmd-client" maxlength="60"></label>
      <label class="champ large"><span>${esc(t('cmd.quoi'))}</span><input type="text" id="cmd-quoi" maxlength="80"></label>
      <label class="champ large"><span>${esc(t('cmd.pour'))}</span><input type="date" id="cmd-pour"></label>
      <div class="champs"><label class="champ"><span>${esc(t('cmd.total'))}</span><input type="number" id="cmd-total" min="0" inputmode="decimal"></label>
      <label class="champ"><span>${esc(t('proAcompte'))}</span><input type="number" id="cmd-acompte" min="0" inputmode="decimal"></label></div>
      <button class="bouton large" data-a="proCommandeAjouter">${esc(t('enregistrer'))}</button>`);
  },
  proCommandeAjouter(el, e, app) {
    const v = (id) => document.getElementById(id)?.value.trim() || '';
    if (!v('cmd-client')) return;
    etat.pro.commandes.unshift({ devise: etat.devise, client: v('cmd-client'), quoi: v('cmd-quoi'), pour: v('cmd-pour'), total: Number(v('cmd-total')) || 0, acompte: Number(v('cmd-acompte')) || 0, statut: 'afaire' });
    sauver();
    fermerFeuille();
    app.rafraichir();
  },
  proStatut(el, e, app) {
    const c = etat.pro.commandes[Number(el.dataset.i)];
    c.statut = STATUTS[(STATUTS.indexOf(c.statut) + 1) % STATUTS.length];
    sauver();
    app.rafraichir();
  },
  proCommandeRetirer(el, e, app) {
    etat.pro.commandes.splice(Number(el.dataset.i), 1);
    sauver();
    app.rafraichir();
  },
};

export const saisies = {
  proChamp(el) {
    const k = el.dataset.k;
    fiche[k] = k === 'nom' ? el.value : Number(el.value) || 0;
    if (k === 'marge') document.getElementById('pro-marge').textContent = `${fiche.marge} %`;
    const m = document.getElementById('pro-matieres');
    if (m) m.textContent = prixPro(matieresDe(fiche), fiche.devise);
    document.getElementById('pro-resultat').innerHTML = resultat(fiche);
  },
};

export const changements = {
  proRecette(el, e, app) {
    fiche.recette = el.value;
    const r = el.value && trouver(el.value);
    if (r) fiche.pieces = r.serves;
    app.rafraichir();
  },
};

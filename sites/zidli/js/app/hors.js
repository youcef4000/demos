// Le comptoir sans réseau. Le passage est gardé dans ce téléphone avec son heure et une marque, puis envoyé dès que le réseau revient :
// la même marque deux fois ne compte qu'une fois. Seul le code de la carte est gardé, jamais un nom ni un numéro. Remettre un cadeau demande le réseau.
import { ico } from '../icones.js';
import { heure } from '../langues.js';
import { MIN } from '../moteur.js';
import { $, bulle, feuille, html } from '../outils.js';
import { S, appel, argent, lireMontant, symbole, t } from './commun.js';

const CLE = 'zidli-attente';
export const enAttente = (tout = false) => { try { const l = JSON.parse(localStorage.getItem(CLE) || '[]'); return tout ? l : l.filter((p) => p.boutique === S.boutique?.id); } catch { return []; } };
const ecrire = (l) => { try { localStorage.setItem(CLE, JSON.stringify(l)); return true; } catch { return false; } };
export const marque = () => crypto.randomUUID?.() || `${Date.now()}-${Math.random()}`;
export function garder(p) { return ecrire([...enAttente(true), { boutique: S.boutique.id, quand: Date.now(), cle: marque(), ...p }]); }

let enCours = false;
export async function envoyer() {
  if (enCours || !S.boutique || S.hors) return 0; enCours = true; let partis = 0, refuses = 0;
  try {
    for (const p of enAttente()) {
      try { await appel('passer', { carte: p.carte, client: p.client, montant: p.montant, utiliser: 0, cle: p.cle, quand: p.quand, confirme: true }); partis++; } catch (e) { if (!e.code || ['reseau', 'serveur', 'entrer', 'trop'].includes(e.code)) break; refuses++; } // refusé pour de bon : la carte n'existe plus, le montant manque
      ecrire(enAttente(true).filter((x) => x.cle !== p.cle));
    }
  } finally { enCours = false; }
  if (partis || refuses) bulle(`${t('h.partis', { n: partis })}${refuses ? ` ${t('h.refuses', { n: refuses })}` : ''}`, refuses ? 'non' : ''); return partis;
}
export const liste = () => { const l = enAttente(); return l.length ? `<section class="attente"><h2>${t('h.attente', { n: l.length })}</h2><ul class="liste">${l.slice(-6).reverse().map((p) => `<li><span class="ligne"><span class="h">${heure(p.quand)}</span><span class="n"><b dir="ltr">${html(p.carte)}</b></span><span>${p.montant ? argent(p.montant) : ''}</span></span></li>`).join('')}</ul></section>` : ''; };

// Le client est là, le réseau non : son code suffit.
export function passageHors(carte, apres = () => {}) {
  const code = carte.trim().toUpperCase().replace(/^ZIDLI:/, ''), r = S.boutique.regles, montant = r.mode !== 'passages', deja = enAttente().some((p) => p.carte === code && Date.now() - p.quand < 15 * MIN);
  const d = feuille(`<h2>${t('sansnom', { code: `<bdi>${html(code)}</bdi>` })}</h2><p class="encemoment">${ico('wifi-slash')}<span>${t('h.passage')}</span></p>${deja ? `<p class="attention">${t('h.deja')}</p>` : ''}<form novalidate><label class="champ"><span>${t('p.montant')}${montant ? '' : ` <span class="doux">(${t('p.facultatif')})</span>`}</span><span class="somme"><input name="montant" inputmode="decimal" autocomplete="off" placeholder="0"><i>${symbole()}</i></span></label><button class="bouton large grand">${t(deja ? 'p.encore' : 'p.valider')}</button></form>`, { classe: 'passage', fermer: t('fermer'), apres });
  $('form', d).onsubmit = (e) => { e.preventDefault(); const n = lireMontant($('[name=montant]', d).value); if (montant && !n) { bulle(t('refus.montant'), 'non'); return $('[name=montant]', d).focus(); } if (!garder({ carte: code, montant: n })) return bulle(t('refus.serveur'), 'non'); d.close(); bulle(t('h.garde')); };
}

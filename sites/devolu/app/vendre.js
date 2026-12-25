// Mettre une pièce en vente, et suivre ses ventes.
import { etat, garde, id, piece, aMoi } from '../js/magasin.js';
import { CATEGORIES, ETATS, TARIF, commission, documents, euros, manquePourSoumettre } from '../js/regles.js';
import { MAISONS, CONSEIL } from '../js/donnees.js';
import { $, $$, esc, src, photo, masque, ticketExemple, dit, icone, dateC } from '../js/commun.js';
import { listeOffres, brancheOffres, tableau, encours, cellule } from './suivi.js';
import { fond } from '../js/vues.js';
import { rafraichit, va } from './app.js';

const CLE = 'devolu.brouillon', vierge = () => ({ categorie: '', maison: '', titre: '', etat: '', defauts: '', prix: '', docs: [], fichiers: {}, photos: [], discrete: etat().moi.reglages.discrete });
let B = null;
const garde2 = () => { try { localStorage.setItem(CLE, JSON.stringify(B)); } catch { /* photos trop lourdes : le brouillon reste ouvert dans la page */ } };

export function vueVendre(z, i) {
  const p = i && piece(i), etait = p && aMoi(p) && ['completer', 'retiree'].includes(p.statut);
  if (p && B?.source !== p.id) B = { ...vierge(), source: p.id, ...(etait ? { reprise: p.id } : {}), categorie: p.categorie, maison: p.maison, titre: p.titre, etat: p.etat, defauts: p.defauts || '', prix: p.prix, docs: [...p.docs], fichiers: { ...(p.fichiers || {}) }, photos: [...p.photos], fond: p.fond, matiere: p.matiere, couleur: p.couleur, teinte: p.teinte, annee: p.annee, mesures: p.mesures };
  if (!B) { try { B = JSON.parse(localStorage.getItem(CLE)); } catch { /* rien */ } B ||= vierge(); }
  const docs = () => documents(B.categorie || 'autre'), cles = () => docs().filter((d) => d.cle), preuve = () => cles().find((d) => B.fichiers[d.id]);
  z.innerHTML = `<div class="page"><h1>Vendre une pièce</h1><p>Trois photos, une preuve d’achat et un prix. ${CONSEIL.prenom} complète la fiche et vous l’envoie pour accord.</p></div>${p?.statut === 'completer' ? `<div class="encart" style="margin:28px 0 0"><h2>Question de votre conseiller</h2><p>${esc(p.motif || '')}</p></div>` : ''}
<div class="vendre"><form novalidate>
<section class="verre"><h2>Photos</h2><p class="doux">En lumière du jour, sur un fond clair. Montrez aussi les défauts.</p><div class="photos" id="photos"></div></section>
<section class="verre"><h2>La pièce</h2><div class="deuxcol"><div class="champ"><label for="v-cat">Catégorie</label><select id="v-cat" data-k="categorie"><option value="">Choisir</option>${Object.entries(CATEGORIES).map(([k, c]) => `<option value="${k}" ${B.categorie === k ? 'selected' : ''}>${c.nom}</option>`).join('')}</select></div>
<div class="champ"><label for="v-mai">Maison</label><input type="text" id="v-mai" data-k="maison" list="maisons" maxlength="60" value="${esc(B.maison)}" autocomplete="off"><datalist id="maisons">${MAISONS.map((m) => `<option value="${esc(m)}">`).join('')}</datalist></div></div>
<div class="champ"><label for="v-tit">Modèle ou description courte</label><input type="text" id="v-tit" data-k="titre" maxlength="80" value="${esc(B.titre)}" placeholder="Sac à main en cuir, 28 cm"></div>
<fieldset class="choix"><legend>État</legend><div class="etats">${Object.entries(ETATS).map(([k, e]) => `<label><input type="radio" name="etat" value="${k}" ${B.etat === k ? 'checked' : ''}><span>${e.nom}<small>${e.dit}</small></span></label>`).join('')}</div></fieldset>
<div class="champ"><label for="v-def">Défauts visibles</label><input type="text" id="v-def" data-k="defauts" maxlength="200" value="${esc(B.defauts)}" placeholder="Une rayure sur le fermoir"></div></section>
<section class="verre"><h2>Preuve d’achat</h2><p class="doux">Ticket, facture, certificat ou rapport de laboratoire. Vous masquez votre nom et votre carte avant l’envoi.</p><div class="preuve" id="preuve"></div><div><p style="font-weight:500;margin-bottom:14px">Qu’avez-vous gardé avec la pièce ?</p><div class="verif" id="gardes" style="margin:0"></div></div></section>
<section class="verre"><h2>Prix</h2><div class="champ" style="max-width:320px"><label for="v-prix">Prix souhaité, en euros</label><input type="number" id="v-prix" data-k="prix" inputmode="numeric" min="${TARIF.valeurMin}" value="${esc(B.prix)}"><p class="aide">À partir de ${euros(TARIF.valeurMin)}. ${CONSEIL.prenom} vous donne son avis avant la mise en vente.</p></div>
<label class="coche"><input type="checkbox" id="v-dis" ${B.discrete ? 'checked' : ''}><span>Vente discrète<small>La pièce apparaît sans photo. Vous choisissez à qui les montrer.</small></span></label></section>
<div><p class="erreur" role="alert" id="v-err" style="margin-bottom:14px"></p><button class="b">Envoyer à ${CONSEIL.prenom}</button> <button type="button" class="l" data-raz style="margin-left:18px">Tout effacer</button></div></form>
<aside class="apercu" id="apercu" aria-label="Aperçu de l’annonce"></aside></div>`;
  const dessine = () => {
    $('#photos', z).innerHTML = B.photos.map((x, n) => `<div><img src="${src(x)}" alt="Photo ${n + 1}"><button type="button" data-ote="${n}" aria-label="Retirer la photo ${n + 1}">${icone('ferme')}</button></div>`).join('') + (B.photos.length < 8 ? `<label>${icone('photo')}<span>${B.photos.length ? 'Ajouter' : 'Choisir les photos'}</span><input type="file" accept="image/*" multiple class="vh" data-photos></label>` : '');
    const d = preuve();
    $('#preuve', z).innerHTML = d ? `<div class="rang"><img src="${B.fichiers[d.id]}" alt="Votre preuve d’achat, zones masquées"><span><b>${d.nom}</b><br><span class="doux">Photo ajoutée</span></span></div><button type="button" class="l" data-otep="${d.id}">Retirer</button>` : `<div class="champ"><label for="v-pre">Type de document</label><select id="v-pre">${cles().map((x) => `<option value="${x.id}">${x.nom}</option>`).join('')}</select></div><div class="rang" style="align-self:end"><label class="b vide petit" style="cursor:pointer">Ajouter la photo<input type="file" accept="image/*" class="vh" data-preuve></label></div><button type="button" class="l" style="justify-self:start" data-exemple>Essayer avec un ticket inventé</button>`;
    $('#gardes', z).innerHTML = docs().filter((x) => !x.cle || (x.id !== d?.id)).map((x) => `<label class="coche"><input type="checkbox" data-doc="${x.id}" ${B.docs.includes(x.id) ? 'checked' : ''}><span>${x.nom}</span></label>`).join('');
    apercu();
  };
  const apercu = () => { const c = commission(B.prix); $('#apercu', z).innerHTML = `<div class="verre"><div class="p ${fond(B)}"><div class="vue">${B.photos[0] ? `<img src="${src(B.photos[0])}" alt="">` : `<span class="discrete">${icone('photo')}Votre photo</span>`}</div><h3>${esc(B.maison) || 'Maison'}</h3><p>${esc(B.titre) || 'Description'}</p><p class="prix">${Number(B.prix) ? euros(B.prix) : 'Prix'}</p></div><div class="recu"><div><span>Commission</span><span>${euros(c.commission)}</span></div><div class="net"><span>Vous recevez</span><span>${euros(c.net)}</span></div></div><p class="aide">Contrôle, transport, assurance et paiement compris dans la commission.</p></div>`; };
  const pose = async (doc, image) => { const m = await masque(image); if (!m) return; B.fichiers[doc] = m; if (!B.docs.includes(doc)) B.docs.push(doc); garde2(); dessine(); dit('Document ajouté.'); };
  z.oninput = (e) => { const t = e.target; if (t.dataset.k) { B[t.dataset.k] = t.value; garde2(); if (t.dataset.k === 'categorie') { B.docs = B.docs.filter((x) => docs().some((d) => d.id === x)); dessine(); } else apercu(); } if (t.name === 'etat') { B.etat = t.value; garde2(); } if (t.id === 'v-dis') { B.discrete = t.checked; garde2(); } if (t.dataset.doc) { B.docs = t.checked ? [...new Set([...B.docs, t.dataset.doc])] : B.docs.filter((x) => x !== t.dataset.doc); garde2(); } };
  z.onchange = async (e) => {
    const t = e.target;
    if ('photos' in t.dataset) { for (const f of [...t.files].slice(0, 8 - B.photos.length)) { try { B.photos.push(await photo(f)); } catch (x) { dit(x.message); } } garde2(); dessine(); }
    if ('preuve' in t.dataset && t.files[0]) { try { await pose($('#v-pre', z).value, await photo(t.files[0], 760)); } catch (x) { dit(x.message); } }
  };
  z.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('ote' in d) { B.photos.splice(+d.ote, 1); garde2(); dessine(); }
    if ('otep' in d) { delete B.fichiers[d.otep]; B.docs = B.docs.filter((x) => x !== d.otep); garde2(); dessine(); }
    if ('exemple' in d) pose($('#v-pre', z).value, ticketExemple(B.maison || undefined));
    if ('raz' in d) { B = vierge(); localStorage.removeItem(CLE); if (i) va('#vendre'); else rafraichit('Formulaire vidé.'); }
  };
  $('form', z).onsubmit = (e) => {
    e.preventDefault(); const m = manquePourSoumettre(B);
    if (m.length) { $('#v-err', z).textContent = `Il manque : ${m.map((x) => x.toLowerCase()).join(', ')}.`; return; }
    const moi = etat().moi, base = { ...B, prix: Math.round(Number(B.prix)), statut: 'verification', soumis: new Date().toISOString(), fond: B.fond || 1, matiere: B.matiere || 'À compléter par votre conseiller', mesures: B.mesures || 'À compléter par votre conseiller', couleur: B.couleur || '', annee: B.annee || '', mot: '', negociable: true, vendeur: { numero: moi.numero, ville: moi.reglages.ville ? moi.ville : '', ventes: etat().ventes.filter((v) => v.role === 'vendeur' && v.etape === 5).length } };
    const nv = { ...base, id: B.reprise || id('p') }; delete nv.source; delete nv.reprise; const k = etat().pieces.findIndex((x) => x.id === nv.id), avant = etat().pieces[k];
    if (k >= 0) etat().pieces[k] = nv; else etat().pieces.unshift(nv);
    if (!garde()) { if (k >= 0) etat().pieces[k] = avant; else etat().pieces.shift(); $('#v-err', z).textContent = 'Ce navigateur n’a plus assez de place pour ces photos. Retirez-en une ou deux.'; return; }
    B = null; localStorage.removeItem(CLE); va('#ventes', `Envoyée. ${CONSEIL.prenom} vous répond sous 48 heures.`);
  };
  dessine();
}

const NOMS = { verification: 'Chez votre conseiller', completer: 'Une information manque', vente: 'En vente', retiree: 'Retirée', refusee: 'Refusée' };
export function vueVentes(z) {
  const e = etat(), a = e.ventes.filter((v) => v.role === 'vendeur' && piece(v.piece)), c = a.filter(encours), f = a.filter((v) => !encours(v)), o = e.offres.filter((x) => x.sens === 'recue' && piece(x.piece)), l = e.pieces.filter((p) => aMoi(p) && NOMS[p.statut]);
  z.innerHTML = `<div class="page titre" style="margin-bottom:0"><h1>Mes ventes</h1><a class="b" href="#vendre">Vendre une pièce</a></div>
${o.length ? `<section class="sec"><div class="titre"><h2>Offres reçues</h2></div>${listeOffres(o)}</section>` : ''}
${c.length ? `<section class="sec"><div class="titre"><h2>En cours</h2></div>${tableau(c)}</section>` : ''}
<section class="sec"><div class="titre"><h2>Vos pièces</h2></div>${l.length ? `<div class="tabl verre"><table class="tab"><thead><tr><th>Pièce</th><th>Statut</th><th class="n">Prix</th><th class="n">Vous recevez</th></tr></thead><tbody>${l.map((p) => `<tr><td>${cellule(p, p.statut === 'completer' ? `#vendre-${p.id}` : `#piece-${p.id}`)}</td><td>${NOMS[p.statut]}${p.publie && p.statut === 'vente' ? `<br><span class="doux">depuis le ${dateC(p.publie)}</span>` : ''}${p.statut === 'retiree' ? `<br><a class="l" href="#vendre-${p.id}">Remettre en vente</a>` : ''}${p.statut === 'refusee' && p.motif ? `<br><span class="doux">${esc(p.motif)}</span>` : ''}</td><td class="n" data-n="Prix">${euros(p.prix)}</td><td class="n" data-n="Vous recevez">${euros(commission(p.prix).net)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="rien"><span>Vous n’avez pas encore de pièce en vente.</span><a class="l" href="#vendre">Vendre une pièce</a></div>'}</section>
${f.length ? `<section class="sec"><div class="titre"><h2>Terminées</h2></div>${tableau(f)}</section>` : ''}`;
  brancheOffres(z);
}

// Catalogue, fiche d'une pièce, achat, favoris et achats.
import { etat, garde, id, piece, aMoi, ouvreVente } from '../js/magasin.js';
import { CATEGORIES, ETATS, TARIF, commission, euros, vigilance } from '../js/regles.js';
import { CONSEIL } from '../js/donnees.js';
import { $, $$, esc, src, dit, fenetre, icone, s, ticketExemple } from '../js/commun.js';
import { vignette, fiche, brancheGalerie } from '../js/vues.js';
import { rafraichit, va } from './app.js';
import { listeOffres, brancheOffres, tableau, encours } from './suivi.js';

const TEINTES = { rouge: ['Rouge', '#a3202c'], rose: ['Rose', '#eaa9b8'], or: ['Or', '#c9a24b'], argent: ['Argent', '#b9bdc1'], blanc: ['Blanc', '#fbfaf6'], vert: ['Vert', '#2f6b4f'], bleu: ['Bleu', '#2b4691'], violet: ['Violet', '#8a7aa8'], noir: ['Noir', '#1c1c1c'] };
const PRIX = { '': ['Tous les prix', () => true], a: ['Moins de 2 000 €', (p) => p < 2000], b: ['2 000 à 10 000 €', (p) => p >= 2000 && p <= 10000], c: ['Plus de 10 000 €', (p) => p > 10000] };
const TRIS = { neuf: ['Plus récentes', (a, b) => new Date(b.publie) - new Date(a.publie)], bas: ['Prix croissant', (a, b) => a.prix - b.prix], haut: ['Prix décroissant', (a, b) => b.prix - a.prix] };
const F = { q: '', cat: '', maison: '', etat: '', teinte: '', prix: '', tri: 'neuf' };
const plat = (t) => String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/œ/g, 'oe');
const cache = (p) => p.discrete && !aMoi(p) && !etat().devoiles.includes(p.id);
const carte = (p) => vignette(p, { lien: `#piece-${p.id}`, fav: etat().favoris.includes(p.id), cache: cache(p), etiq: aMoi(p) ? 'Votre pièce' : '' });

export function vueCatalogue(z, arg) {
  if (arg && CATEGORIES[arg]) Object.assign(F, { q: '', cat: arg, maison: '', etat: '', teinte: '', prix: '' });
  const tout = etat().pieces.filter((p) => p.statut === 'vente'), cats = Object.keys(CATEGORIES).filter((k) => tout.some((p) => p.categorie === k)), maisons = [...new Set(tout.map((p) => p.maison))].sort((a, b) => a.localeCompare(b, 'fr'));
  const choix = (nom, k, l) => `<div class="champ"><label class="vh" for="f-${k}">${nom}</label><select id="f-${k}" data-f="${k}">${l.map(([v, t]) => `<option value="${esc(v)}" ${F[k] === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div>`;
  z.innerHTML = `<div class="page"><h1 class="vh">Catalogue</h1><div class="recherche">${icone('cherche')}<label class="vh" for="q">Chercher une pièce</label><input type="search" id="q" value="${esc(F.q)}" placeholder="Sac bordeaux, montre en or, lampe…" autocomplete="off"><button type="button" data-vide aria-label="Effacer la recherche" hidden>${icone('ferme')}</button></div>
<div class="cats" role="group" aria-label="Catégories"><button type="button" data-cat="">Tout</button>${cats.map((k) => `<button type="button" data-cat="${k}">${CATEGORIES[k].nom}</button>`).join('')}</div>
<div class="filtres"><button type="button" class="b vide petit b-filtres" aria-expanded="false">${icone('filtre')}Filtrer et trier</button><div class="f-corps">${choix('Maison', 'maison', [['', 'Toutes les maisons'], ...maisons.map((m) => [m, m])])}${choix('État', 'etat', [['', 'Tous les états'], ...Object.entries(ETATS).map(([k, e]) => [k, e.nom])])}${choix('Prix', 'prix', Object.entries(PRIX).map(([k, [n]]) => [k, n]))}
<div class="teintes" role="group" aria-label="Couleur">${Object.entries(TEINTES).filter(([k]) => tout.some((p) => p.teinte === k)).map(([k, [n, c]]) => `<button type="button" data-teinte="${k}" aria-label="${n}" title="${n}"><i style="background:${c}"></i></button>`).join('')}</div>${choix('Trier', 'tri', Object.entries(TRIS).map(([k, [n]]) => [k, n]))}</div><span class="compte" role="status"></span></div></div>
<ul class="grille" id="grille"></ul><div id="fin"></div>`;
  const dessine = () => {
    const mots = plat(F.q).split(/\s+/).filter(Boolean).map((m) => (m.length > 3 ? m.replace(/s$/, '') : m)).filter((m) => !['de', 'en', 'a', 'la', 'le', 'du', 'et', 'aux', 'au', 'un', 'une'].includes(m));
    const l = tout.filter((p) => { const t = plat([p.maison, p.titre, p.matiere, p.couleur, p.annee, TEINTES[p.teinte]?.[0], CATEGORIES[p.categorie].nom, CATEGORIES[p.categorie].exemples].join(' ')); return mots.every((m) => t.includes(m)) && (!F.cat || p.categorie === F.cat) && (!F.maison || p.maison === F.maison) && (!F.etat || p.etat === F.etat) && (!F.teinte || p.teinte === F.teinte) && PRIX[F.prix][1](p.prix); }).sort(TRIS[F.tri][1]);
    const filtre = F.q || F.cat || F.maison || F.etat || F.teinte || F.prix;
    $('#grille', z).innerHTML = l.map(carte).join(''); $('.compte', z).textContent = s(l.length, 'pièce');
    $$('[data-cat]', z).forEach((b) => b.setAttribute('aria-pressed', b.dataset.cat === F.cat)); $$('[data-teinte]', z).forEach((b) => b.setAttribute('aria-pressed', b.dataset.teinte === F.teinte)); $('[data-vide]', z).hidden = !F.q;
    $('#fin', z).innerHTML = filtre ? `<div class="rien" style="margin-top:44px"><span>${l.length ? 'Vous ne trouvez pas la pièce exacte ?' : 'Aucune pièce ne correspond pour l’instant.'}</span><button type="button" class="l" data-cherche>Demander à ${CONSEIL.prenom} de la chercher</button><button type="button" class="l" data-raz>Effacer les filtres</button></div>` : '';
  };
  z.oninput = (e) => { if (e.target.id === 'q') { F.q = e.target.value; dessine(); } if (e.target.dataset.f) { F[e.target.dataset.f] = e.target.value; dessine(); } };
  z.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('cat' in d) { F.cat = d.cat; dessine(); }
    if ('teinte' in d) { F.teinte = F.teinte === d.teinte ? '' : d.teinte; dessine(); }
    if ('vide' in d) { F.q = $('#q').value = ''; dessine(); $('#q').focus(); }
    if ('raz' in d) { Object.assign(F, { q: '', cat: '', maison: '', etat: '', teinte: '', prix: '' }); rafraichit(); }
    if (b.classList.contains('b-filtres')) { const o = b.parentElement.classList.toggle('ouvert'); b.setAttribute('aria-expanded', o); }
    if ('cherche' in d) { const t = [F.q, F.cat && CATEGORIES[F.cat].nom.toLowerCase(), F.maison, F.teinte && TEINTES[F.teinte][0].toLowerCase(), F.prix && PRIX[F.prix][0].toLowerCase()].filter(Boolean).join(', '); etat().messages.push({ de: 'moi', texte: `Je cherche : ${t}.`, date: new Date().toISOString() }); garde(); va('#messages', 'Recherche transmise à votre conseiller.'); }
  };
  dessine();
}

export function vuePiece(z, i) {
  const e = etat(), p = piece(i);
  if (!p || (['verification', 'completer', 'refusee', 'retiree'].includes(p.statut) && !aMoi(p))) { z.innerHTML = '<div class="page"><h1>Cette pièce n’est plus en vente</h1><p style="margin-bottom:24px">Elle a été vendue ou retirée.</p><a class="b" href="#catalogue">Voir le catalogue</a></div>'; return; }
  const mienne = aMoi(p), c = cache(p), offre = e.offres.find((o) => o.piece === p.id && o.sens === 'envoyee' && ['attente', 'contre'].includes(o.statut)), fav = e.favoris.includes(p.id);
  const actions = mienne ? `<div class="actions"><p>C’est votre pièce. Vous recevrez ${euros(commission(p.prix).net)}.</p>${p.statut === 'vente' ? '<div class="deux"><button class="b vide" data-prix>Changer le prix</button><button class="b vide" data-retire>Retirer de la vente</button></div>' : ''}</div>`
    : p.statut !== 'vente' ? '<p><b>Vendue</b></p>'
    : `<div class="actions"><button class="b plein" data-achat>Acheter</button>${c ? '<button class="b vide plein" data-photos>Demander les photos</button>' : ''}<div class="deux">${p.negociable ? `<button class="b vide" data-offrir ${offre ? 'disabled' : ''}>${offre ? 'Offre envoyée' : 'Faire une offre'}</button>` : ''}<button class="b vide" data-question ${p.negociable ? '' : 'style="grid-column:1/-1"'}>Poser une question</button></div><button class="l" style="justify-self:start" data-fav="${p.id}" data-texte aria-pressed="${fav}">${fav ? 'Dans vos favoris' : 'Ajouter aux favoris'}</button></div>`;
  const autres = e.pieces.filter((x) => x.statut === 'vente' && x.id !== p.id && x.categorie === p.categorie).slice(0, 4);
  z.innerHTML = fiche(p, { cache: c, voir: !c, actions, chemin: `<a href="#catalogue">Catalogue</a><a href="#catalogue-${p.categorie}">${CATEGORIES[p.categorie].nom}</a>` }) + (autres.length ? `<section class="sec"><h2 style="margin-bottom:20px">Dans la même catégorie</h2><ul class="grille">${autres.map(carte).join('')}</ul></section>` : '');
  brancheGalerie(z, p);
  z.addEventListener('click', (ev) => {
    const b = ev.target.closest('button'); if (!b) return; const d = b.dataset;
    if ('texte' in d) setTimeout(() => { b.textContent = e.favoris.includes(p.id) ? 'Dans vos favoris' : 'Ajouter aux favoris'; });
    if ('ticket' in d) fenetre('Ticket de caisse', `<img src="${p.fichiers?.ticket || ticketExemple(p.maison, String(p.prix).replace(/\B(?=(\d{3})+$)/g, ' ') + ',00')}" alt="Ticket de caisse, informations personnelles masquées" style="margin:auto;max-height:70dvh"><p class="aide" style="margin-top:14px">Document d’exemple.</p>`);
    if ('achat' in d) achete(p); if ('offrir' in d) offrir(p);
    if ('photos' in d) { e.devoiles.push(p.id); garde(); rafraichit('Le vendeur accepte : voici les photos.'); }
    if ('question' in d) question(p);
    if ('prix' in d) changePrix(p);
    if ('retire' in d) { const f = fenetre('Retirer cette pièce ?', '<p>Elle ne sera plus visible. Vous pourrez la remettre en vente plus tard.</p><div class="rang" style="margin-top:22px"><button class="b" data-oui>Retirer</button><button class="l" data-non>Annuler</button></div>'); $('[data-non]', f).onclick = () => f.close(); $('[data-oui]', f).onclick = () => { p.statut = 'retiree'; garde(); f.close(); va('#ventes', 'Pièce retirée de la vente.'); }; }
  });
}
const resume = (p) => `<div class="resume t${p.fond || 6}">${cache(p) ? '<img alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==">' : `<img src="${src(p.photos[0], true)}" alt="">`}<div><b>${esc(p.titre)}</b><span class="doux">${esc(p.maison)}</span></div></div>`;

function achete(p) {
  const d = fenetre('Votre achat', `${resume(p)}<form class="pile" data-f novalidate><fieldset class="choix"><legend>Livraison</legend><label><input type="radio" name="liv" checked><span>À domicile, contre signature<small>${esc(etat().moi.ville)}, sous 5 à 8 jours après le contrôle</small></span></label><label><input type="radio" name="liv"><span>Remise au bureau<small>Sur rendez-vous avec ${CONSEIL.prenom}</small></span></label></fieldset>
<fieldset class="choix"><legend>Paiement</legend><label><input type="radio" name="pai" checked><span>Virement<small>Coordonnées envoyées tout de suite</small></span></label><label><input type="radio" name="pai"><span>Carte bancaire<small>Jusqu’à 10 000 €</small></span></label></fieldset>
<div class="total"><span>Total, contrôle et livraison compris</span><b>${euros(p.prix)}</b></div>${vigilance(p) ? '<p class="aide">Au-dessus de 10 000 €, une pièce d’identité vous sera demandée.</p>' : ''}<button class="b plein">Confirmer l’achat</button><p class="aide">Démonstration : aucun paiement n’est fait. Votre argent resterait bloqué jusqu’à votre accord, ${TARIF.accord} heures après la livraison.</p></form>`);
  $('[data-f]', d).onsubmit = (e) => { e.preventDefault(); const v = ouvreVente(p, { role: 'acheteur', prix: p.prix, avec: { numero: p.vendeur.numero, ville: p.vendeur.ville } }); d.close(); va(`#suivi-${v.id}`, 'Achat confirmé.'); };
}
function offrir(p) {
  const mini = Math.ceil(p.prix * TARIF.offreMin), r = (k) => Math.round(p.prix * k / 10) * 10;
  const d = fenetre('Faire une offre', `${resume(p)}<form class="pile" data-f novalidate><p>Prix demandé : ${euros(p.prix)}.</p><div class="rang">${[.95, .9, .85].map((k) => `<button type="button" class="b vide petit" data-m="${r(k)}">${euros(r(k))}</button>`).join('')}</div><div class="champ"><label for="om">Votre offre, en euros</label><input type="number" id="om" inputmode="numeric" min="${mini}" max="${p.prix}" value="${r(.95)}"></div><div class="champ"><label for="ot">Message au vendeur, facultatif</label><input type="text" id="ot" maxlength="140"></div><p class="erreur" role="alert"></p><button class="b plein">Envoyer l’offre</button><p class="aide">Le vendeur a 24 heures pour répondre. S’il accepte, l’achat est conclu.</p></form>`);
  d.onclick = (e) => { const b = e.target.closest('[data-m]'); if (b) $('#om', d).value = b.dataset.m; };
  $('[data-f]', d).onsubmit = (e) => { e.preventDefault(); const n = Math.round(Number($('#om', d).value)); if (!(n >= mini && n < p.prix)) { $('.erreur', d).textContent = n >= p.prix ? 'À ce prix, choisissez plutôt « Acheter ».' : `Pour cette pièce, l’offre minimale est de ${euros(mini)}.`; return; }
    etat().offres.unshift({ id: id('o'), piece: p.id, de: etat().moi.numero, ville: etat().moi.ville, montant: n, mot: $('#ot', d).value.trim(), sens: 'envoyee', statut: 'attente', date: new Date().toISOString() }); garde(); d.close(); rafraichit('Offre envoyée. Réponse sous 24 heures.'); };
}
function question(p) {
  const d = fenetre('Poser une question', `${resume(p)}<form class="pile" data-f novalidate><div class="champ"><label for="qt">Votre question</label><textarea id="qt" maxlength="500" placeholder="Une photo de plus, une mesure, l’historique…"></textarea></div><p class="erreur" role="alert"></p><button class="b plein">Envoyer à ${CONSEIL.prenom}</button><p class="aide">Votre conseiller interroge le vendeur et vous répond dans vos messages.</p></form>`);
  $('[data-f]', d).onsubmit = (e) => { e.preventDefault(); const t = $('#qt', d).value.trim(); if (!t) { $('.erreur', d).textContent = 'Écrivez votre question.'; return; } etat().messages.push({ de: 'moi', texte: `À propos de « ${p.titre} » : ${t}`, date: new Date().toISOString() }); garde(); d.close(); dit('Question envoyée.'); };
}
function changePrix(p) {
  const d = fenetre('Changer le prix', `<form class="pile" data-f novalidate><div class="champ"><label for="np">Nouveau prix, en euros</label><input type="number" id="np" inputmode="numeric" min="${TARIF.valeurMin}" value="${p.prix}"></div><p id="nn"></p><p class="erreur" role="alert"></p><button class="b plein">Enregistrer</button></form>`);
  const maj = () => { $('#nn', d).textContent = `Vous recevrez ${euros(commission($('#np', d).value).net)}.`; }; maj(); $('#np', d).oninput = maj;
  $('[data-f]', d).onsubmit = (e) => { e.preventDefault(); const n = Math.round(Number($('#np', d).value)); if (!(n >= TARIF.valeurMin)) { $('.erreur', d).textContent = `Le prix minimal est de ${euros(TARIF.valeurMin)}.`; return; } p.prix = n; garde(); d.close(); rafraichit('Prix enregistré.'); };
}

export function vueFavoris(z) {
  const l = etat().favoris.map(piece).filter((p) => p && !['retiree', 'refusee'].includes(p.statut));
  z.innerHTML = `<div class="page"><h1>Favoris</h1></div><div class="sec" style="margin-top:28px">${l.length ? `<ul class="grille">${l.map((p) => vignette(p, { lien: `#piece-${p.id}`, fav: true, cache: cache(p), etiq: p.statut === 'vendue' ? 'Vendue' : '' })).join('')}</ul>` : '<div class="rien"><span>Aucun favori. Touchez le cœur d’une pièce pour la garder ici.</span><a class="l" href="#catalogue">Voir le catalogue</a></div>'}</div>`;
}
export function vueAchats(z) {
  const e = etat(), a = e.ventes.filter((v) => v.role === 'acheteur' && piece(v.piece)), c = a.filter(encours), f = a.filter((v) => !encours(v)), o = e.offres.filter((x) => x.sens === 'envoyee' && piece(x.piece));
  z.innerHTML = `<div class="page"><h1>Mes achats</h1></div>${o.length ? `<section class="sec"><div class="titre"><h2>Offres envoyées</h2></div>${listeOffres(o)}</section>` : ''}
<section class="sec"><div class="titre"><h2>En cours</h2></div>${c.length ? tableau(c) : '<div class="rien"><span>Aucun achat en cours.</span><a class="l" href="#catalogue">Voir le catalogue</a></div>'}</section>${f.length ? `<section class="sec"><div class="titre"><h2>Terminés</h2><p>Les papiers et le rapport de l’expert restent disponibles ici.</p></div>${tableau(f)}</section>` : ''}`;
  brancheOffres(z);
}

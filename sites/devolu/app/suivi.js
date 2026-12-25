// Accueil du membre, suivi d'une vente ou d'un achat, offres.
import { etat, garde, piece, vente, aMoi, ouvreVente, avance } from '../js/magasin.js';
import { commission, ETAPES, TARIF, documents, euros } from '../js/regles.js';
import { CONSEIL } from '../js/donnees.js';
import { $, esc, src, dateC, depuis, dit, fenetre, s } from '../js/commun.js';
import { barre, fond, rangee, vignette } from '../js/vues.js';
import { rafraichit, va } from './app.js';

const H = 36e5, net = (prix) => commission(prix).net;
export const reste = (depart, heures) => { const h = Math.max(0, heures - (Date.now() - new Date(depart)) / H); return h < 1 ? 'moins d’une heure' : `${Math.round(h)} h`; };
export const offresATraiter = () => etat().offres.filter((o) => piece(o.piece)?.statut === 'vente' && ((o.sens === 'recue' && o.statut === 'attente') || (o.sens === 'envoyee' && o.statut === 'contre')));
export const encours = (v) => v.etape < ETAPES.length - 1 && !v.clos;

/** Ce que le membre doit faire, du plus pressé au moins pressé. */
export function actions() {
  const l = [];
  offresATraiter().forEach((o) => { const p = piece(o.piece); l.push(o.sens === 'recue'
    ? { p, urgence: 1, titre: `Offre de ${euros(o.montant)}`, dit: `Pour votre ${p.titre.toLowerCase()}. Vous recevriez ${euros(net(o.montant))}. Il reste ${reste(o.date, 24)} pour répondre.`, lien: '#ventes', bouton: 'Répondre' }
    : { p, vente: { role: 'acheteur' }, urgence: 1, titre: `Le vendeur propose ${euros(o.contre)}`, dit: `Pour ${p.titre.toLowerCase()}. Vous aviez proposé ${euros(o.montant)}.`, lien: '#achats', bouton: 'Répondre' }); });
  etat().ventes.forEach((v) => {
    const p = piece(v.piece); if (!p || v.litige || v.clos) return;
    if (v.role === 'vendeur' && v.etape === 1 && !v.creneau) l.push({ p, vente: v, urgence: 2, titre: 'Paiement reçu', dit: `${p.titre} est vendue ${euros(v.prix)}. Choisissez quand le coursier passe.`, lien: `#suivi-${v.id}`, bouton: 'Choisir un horaire' });
    if (v.role === 'acheteur' && v.etape === 4) l.push({ p, vente: v, urgence: 0, titre: 'Votre achat est livré', dit: `${p.titre}. Vérifiez la pièce : il vous reste ${reste(v.dates[4], TARIF.accord)}.`, lien: `#suivi-${v.id}`, bouton: 'Vérifier' });
  });
  etat().pieces.filter((p) => aMoi(p) && p.statut === 'completer').forEach((p) => l.push({ p, urgence: 3, titre: 'Il manque une information', dit: `${p.titre} : ${p.motif || 'votre conseiller a une question.'}`, lien: `#vendre-${p.id}`, bouton: 'Répondre' }));
  return l.sort((a, b) => a.urgence - b.urgence);
}

export const nomEtape = (v) => (v.clos || (v.litige ? 'Écart signalé' : ETAPES[v.etape].nom));
export const cellule = (p, lien) => `<a class="q ${fond(p)}" href="${lien}"><img src="${src(p.photos[0], true)}" alt="" width="72" height="84" loading="lazy"><span><b>${esc(p.titre)}</b><span class="doux">${esc(p.maison)}</span></span></a>`;
/** Tableau des ventes ou des achats en cours. */
export const tableau = (l) => `<div class="tabl verre"><table class="tab trois"><thead><tr><th>Pièce</th><th>Où en est-on</th><th class="n">${l[0].role === 'vendeur' ? 'Vous recevez' : 'Prix payé'}</th></tr></thead><tbody>${l.map((v) => `<tr><td>${cellule(piece(v.piece), `#suivi-${v.id}`)}</td><td>${nomEtape(v)}${barre(v)}</td><td class="n" data-n="${v.role === 'vendeur' ? 'Vous recevez' : 'Prix payé'}">${euros(v.role === 'vendeur' ? net(v.prix) : v.prix)}</td></tr>`).join('')}</tbody></table></div>`;

export function vueAccueil(z) {
  const e = etat(), a = actions(), miennes = e.pieces.filter(aMoi), enVente = miennes.filter((p) => p.statut === 'vente'), cours = e.ventes.filter(encours), vend = cours.filter((v) => v.role === 'vendeur'), ach = cours.filter((v) => v.role === 'acheteur'), somme = (l, f) => l.reduce((t, x) => t + f(x), 0);
  const neuves = e.pieces.filter((p) => p.statut === 'vente' && !aMoi(p)).sort((x, y) => new Date(y.publie) - new Date(x.publie)), derniere = neuves.find((p) => p.fond === 2 && !p.discrete) || neuves[0];
  const neuf = !miennes.length && !e.ventes.length && !e.offres.length, carte = (p) => vignette(p, { lien: `#piece-${p.id}`, fav: e.favoris.includes(p.id), cache: p.discrete && !e.devoiles.includes(p.id) });
  const liste = a.length ? a : neuf ? [{ p: piece('montre-gousset') || derniere, titre: 'Vendre une première pièce', dit: `Trois photos, le ticket et un prix. ${CONSEIL.prenom} s’occupe du reste.`, lien: '#vendre', bouton: 'Commencer' }, { p: piece('escarpins-noeud') || derniere, titre: 'Trouver une pièce précise', dit: `Dites à ${CONSEIL.prenom} ce que vous cherchez : maison, modèle, taille, budget.`, lien: '#messages', bouton: `Écrire à ${CONSEIL.prenom}` }] : derniere ? [{ p: derniere, titre: derniere.titre, dit: `${derniere.maison}, ${euros(derniere.prix)}. Dernière pièce arrivée au catalogue.`, lien: `#piece-${derniere.id}`, bouton: 'Voir la pièce' }] : [];
  const petite = (x) => `<li class="verre ${fond(x.p)}"><img src="${src(x.p.photos[0], true)}" alt="" width="240" height="300"><div><h2>${esc(x.titre)}</h2><p>${esc(x.dit)}</p><a class="b vide petit" href="${x.lien}">${x.bouton}</a></div></li>`, [une, ...autres] = liste;
  z.innerHTML = `<div class="page"><h1>Bonjour${e.moi.prenom ? ` ${esc(e.moi.prenom)}` : ''}</h1><p>${a.length ? `${s(a.length, 'chose')} à faire aujourd’hui.` : neuf ? 'Votre accès est ouvert.' : 'Rien à faire aujourd’hui.'}</p></div>
${une ? `<div class="affaires"><article class="vedette vue-large t2"><div><h2>${esc(une.titre)}</h2><p>${esc(une.dit)}</p><a class="b" href="${une.lien}">${une.bouton}</a></div><img src="${src(une.p.photos[0])}" alt="" width="960" height="1200"></article>${autres.length ? `<ul class="afaire" aria-label="Aussi à faire">${autres.slice(0, 2).map(petite).join('')}</ul>` : ''}</div>${autres.length > 2 ? `<ul class="afaire offres suite">${autres.slice(2).map(petite).join('')}</ul>` : ''}` : ''}
${neuf ? '' : `<div class="sommes verre"><a href="#ventes"><b>${euros(somme(vend, (v) => net(v.prix)))}</b><span>À recevoir de vos ventes</span></a><a href="#ventes"><b>${euros(somme(enVente, (p) => p.prix))}</b><span>${enVente.length ? `${s(enVente.length, 'pièce')} en vente` : 'Aucune pièce en vente'}</span></a><a href="#achats"><b>${ach.length}</b><span>${ach.length > 1 ? 'Achats' : 'Achat'} en cours</span></a></div>`}
${vend.length ? `<section class="sec"><div class="titre"><h2>Vos ventes en cours</h2><a class="l" href="#ventes">Toutes mes ventes</a></div>${tableau(vend)}</section>` : ''}
${ach.length ? `<section class="sec"><div class="titre"><h2>Vos achats en cours</h2><a class="l" href="#achats">Tous mes achats</a></div>${tableau(ach)}</section>` : ''}
${rangee('Nouvelles pièces', neuves.slice(0, 10).map(carte), '<a class="l g" href="#catalogue" style="margin-right:12px">Voir le catalogue</a>')}
<section class="sec conseil verre"><i aria-hidden="true">${CONSEIL.prenom[0]}</i><div><h2>${CONSEIL.prenom}, ${CONSEIL.role}</h2><p>Une estimation, une pièce que vous cherchez, un rendez-vous à déplacer : écrivez-lui. ${CONSEIL.heures}.</p></div><a class="b" href="#messages">Écrire à ${CONSEIL.prenom}</a></section>`;
}

/* ─── Suivi ─── */
const ARGENT = { vendeur: ['L’acheteur va régler.', 'L’argent est bloqué chez le prestataire de paiement. Il vous sera versé après l’accord de l’acheteur.', '', '', '', 'Le virement est parti vers votre compte.'], acheteur: ['En attente de votre règlement.', 'Votre argent est bloqué chez le prestataire de paiement. Le vendeur n’est payé qu’après votre accord.', '', '', '', 'Le vendeur est payé, l’achat est terminé.'] };
const argent = (v) => (v.clos ? v.clos + '.' : v.litige ? 'Le paiement reste bloqué pendant que l’expert revoit la pièce.' : ARGENT[v.role][v.etape] || ARGENT[v.role][1]);
const jourPlus = (n) => { const d = new Date(Date.now() + n * 864e5); return d.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }); };

export function vueSuivi(z, i) {
  const v = vente(i), p = v && piece(v.piece);
  if (!p) { z.innerHTML = '<div class="page"><h1>Ce suivi n’existe pas</h1><p style="margin-bottom:24px">Il a peut-être été effacé avec les données de démonstration.</p><a class="b" href="#accueil">Retour à l’accueil</a></div>'; return; }
  const vend = v.role === 'vendeur', c = commission(v.prix);
  const encart = v.clos || v.litige ? `<div class="encart"><h2>${v.clos || 'Écart signalé'}</h2><p>${v.litige ? `« ${esc(v.litige)} » Votre conseiller vous répond sous 24 heures.` : 'La vente est close.'}</p></div>`
    : vend && v.etape === 1 ? `<div class="encart"><h2>${v.creneau ? 'Coursier prévu' : 'Quand le coursier peut-il passer ?'}</h2>${v.creneau ? `<p>${esc(v.creneau)}. Il apporte l’emballage : préparez la pièce et ses papiers.</p><div><button class="l" data-creneau="">Changer d’horaire</button></div>` : `<div class="rang">${[[1, '10 h à 12 h'], [2, '14 h à 16 h'], [3, '9 h à 11 h']].map(([n, h]) => { const t = `${jourPlus(n)}, ${h}`; return `<button class="b vide petit" data-creneau="${t.replace(/^./, (x) => x.toUpperCase())}">${t}</button>`; }).join('')}</div>`}</div>`
    : !vend && v.etape === 4 ? `<div class="encart"><h2>La pièce correspond-elle à sa fiche ?</h2><p>Comparez l’état, le numéro et les papiers. Il vous reste ${reste(v.dates[4], TARIF.accord)}.</p><div class="rang"><button class="b" data-accord>Oui, tout est conforme</button><button class="l" data-ecart>Signaler un écart</button></div></div>` : '';
  z.innerHTML = `<nav class="chemin" aria-label="Où vous êtes"><a href="#${vend ? 'ventes' : 'achats'}">${vend ? 'Mes ventes' : 'Mes achats'}</a><span>${esc(p.titre)}</span></nav>
<div class="suivi ${fond(p)}"><div><div class="vue"><img src="${src(p.photos[0])}" alt="${esc(p.titre)}"></div>
<dl class="faits" style="margin-top:20px"><div><dt>${vend ? 'Prix de vente' : 'Prix payé'}</dt><dd>${euros(v.prix)}</dd></div>${vend ? `<div><dt>Commission</dt><dd>${euros(c.commission)}</dd></div><div><dt>Vous recevez</dt><dd><b>${euros(c.net)}</b></dd></div>` : ''}<div><dt>${vend ? 'Acheteur' : 'Vendeur'}</dt><dd>Membre à ${esc(v.avec.ville)}</dd></div></dl></div>
<div class="verre"><h1>${esc(p.titre)}</h1><p style="margin:8px 0 30px" class="doux">${argent(v)}</p>${encart}
<ol class="etapes">${ETAPES.map((x, n) => `<li class="${n <= v.etape ? 'ok' : ''}" ${n === v.etape ? 'aria-current="step"' : ''}>${v.dates[n] && n <= v.etape ? `<time>${dateC(v.dates[n])}</time>` : ''}<b>${x.nom}</b>${n === v.etape ? `<p>${!vend && n === 4 ? 'Vous avez 72 heures pour donner votre accord ou signaler un écart.' : x.dit}</p>` : ''}</li>`).join('')}</ol>
<div class="rang">${v.etape >= 3 ? '<button class="l" data-rapport>Voir le rapport de l’expert</button>' : ''}<a class="l" href="#messages">Écrire à ${CONSEIL.prenom}</a>${!vend && v.etape === 5 ? `<a class="l" href="#vendre-${p.id}">Revendre cette pièce</a>` : ''}</div>
${encours(v) && !v.litige && !(v.role === 'acheteur' && v.etape === 4) ? '<div class="essai"><span>Démonstration</span><button class="l" data-avance>Passer à l’étape suivante</button></div>' : ''}</div></div>`;
  z.onclick = (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if ('creneau' in b.dataset) { v.creneau = b.dataset.creneau; garde(); return rafraichit(v.creneau ? 'Horaire confirmé.' : ''); }
    if ('avance' in b.dataset) { if (v.etape === 1 && vend) v.creneau ||= 'Horaire fixé par votre conseiller'; avance(v); return rafraichit(`Étape suivante : ${ETAPES[v.etape].nom.toLowerCase()}.`); }
    if ('accord' in b.dataset) { avance(v); return rafraichit('Merci. Le vendeur est payé.'); }
    if ('rapport' in b.dataset) return rapport(p, v);
    if ('ecart' in b.dataset) {
      const d = fenetre('Signaler un écart', `<form class="pile" data-f novalidate><p>Le paiement reste bloqué. L’expert revoit la pièce et votre conseiller vous répond sous 24 heures.</p><div class="champ"><label for="ec">Qu’est-ce qui ne correspond pas à la fiche ?</label><textarea id="ec" maxlength="400"></textarea></div><p class="erreur" role="alert"></p><button class="b">Envoyer</button></form>`);
      $('[data-f]', d).onsubmit = (f) => { f.preventDefault(); const t = $('#ec', d).value.trim(); if (!t) { $('.erreur', d).textContent = 'Décrivez l’écart en une phrase.'; return; } v.litige = t; garde(); d.close(); rafraichit('Écart signalé.'); };
    }
  };
}
const rapport = (p, v) => fenetre('Rapport de l’expert', `<p class="doux" style="margin-bottom:16px">${dateC(v.dates[3] || Date.now())}. Exemple de démonstration.</p><dl class="faits"><div><dt>Pièce</dt><dd>${esc(p.maison)}, ${esc(p.titre.toLowerCase())}</dd></div><div><dt>Matière</dt><dd>Conforme : ${esc(p.matiere.toLowerCase())}</dd></div><div><dt>Marquage</dt><dd>Lisible et cohérent avec l’année ${esc(p.annee.toLowerCase())}</dd></div><div><dt>État</dt><dd>${esc(p.defauts)}</dd></div><div><dt>Papiers</dt><dd>${documents(p.categorie).filter((d) => p.docs.includes(d.id)).map((d) => d.nom.split(',')[0].toLowerCase()).join(', ').replace(/^./, (c) => c.toUpperCase())}</dd></div><div><dt>Conclusion</dt><dd><b>Conforme à la fiche</b></dd></div></dl>`);

/* ─── Offres ─── */
const ETAT = { attente: 'En attente de réponse', acceptee: 'Acceptée', refusee: 'Refusée', contre: 'Contre-proposition', close: 'Terminée, la pièce n’est plus en vente' };
export const listeOffres = (l) => `<ul class="afaire offres">${l.map((o) => {
  const p = piece(o.piece), recue = o.sens === 'recue', vive = ['attente', 'contre'].includes(o.statut) && p.statut === 'vente', m = o.statut === 'contre' ? o.contre : o.montant;
  return `<li class="verre ${fond(p)} offre" data-offre="${o.id}"><img src="${src(p.photos[0], true)}" alt="" width="240" height="300"><div><h3>${euros(m)}</h3><p><a href="#piece-${p.id}">${esc(p.titre)}</a>, prix demandé ${euros(p.prix)}.${recue ? ` Vous recevriez ${euros(net(m))}.` : ''}</p>${o.mot ? `<p>« ${esc(o.mot)} »</p>` : ''}<p class="doux">${recue ? `Membre à ${esc(o.ville)}, ` : `${ETAT[o.statut]}, `}${depuis(o.date)}</p>
${!vive ? (recue ? `<p>${ETAT[o.statut]}</p>` : '') : recue ? (o.statut === 'attente' ? '<div class="rang"><button class="b petit" data-oui>Accepter</button><button class="l" data-contre>Proposer un autre prix</button><button class="l" data-non>Refuser</button></div>' : '<p>Votre proposition est envoyée.</p>') : o.statut === 'contre' ? `<div class="rang"><button class="b petit" data-prends>Acheter à ${euros(o.contre)}</button><button class="l" data-retire>Refuser</button></div>` : '<div class="rang"><button class="l" data-retire>Retirer mon offre</button></div>'}
${vive && ((!recue && o.statut === 'attente') || (recue && o.statut === 'contre')) ? `<div class="essai" style="margin-top:4px;padding:10px 12px"><span>Démonstration, réponse de l’autre membre</span><button class="l" data-jeu="oui">Accepte</button>${recue ? '' : '<button class="l" data-jeu="contre">Propose un prix</button>'}<button class="l" data-jeu="non">Refuse</button></div>` : ''}</div></li>`;
}).join('')}</ul>`;

export function brancheOffres(z) {
  z.addEventListener('click', (ev) => {
    const li = ev.target.closest('[data-offre]'), b = ev.target.closest('button'); if (!li || !b) return;
    const e = etat(), o = e.offres.find((x) => x.id === li.dataset.offre), p = piece(o.piece), d = b.dataset;
    const conclut = (role, prix) => { o.statut = 'acceptee'; const v = ouvreVente(p, { role, prix, avec: role === 'acheteur' ? { numero: p.vendeur.numero, ville: p.vendeur.ville } : { numero: o.de, ville: o.ville } }); va(`#suivi-${v.id}`, role === 'acheteur' ? 'Achat confirmé.' : 'Offre acceptée. L’acheteur a réglé.'); };
    if ('oui' in d) return conclut('vendeur', o.montant);
    if ('prends' in d) return conclut('acheteur', o.contre);
    if ('non' in d) { o.statut = 'refusee'; garde(); return rafraichit('Offre refusée.'); }
    if ('retire' in d) { e.offres.splice(e.offres.indexOf(o), 1); garde(); return rafraichit('Offre retirée.'); }
    if ('contre' in d) return autrePrix(o, p);
    if (d.jeu === 'oui') return o.sens === 'recue' ? conclut('vendeur', o.contre) : conclut('acheteur', o.montant);
    if (d.jeu === 'contre') { o.statut = 'contre'; o.contre = Math.round((o.montant + p.prix) / 20) * 10; garde(); return rafraichit(`Le vendeur propose ${euros(o.contre)}.`); }
    if (d.jeu === 'non') { o.statut = 'refusee'; garde(); return rafraichit('L’autre membre refuse.'); }
  });
}
function autrePrix(o, p) {
  const d = fenetre('Proposer un autre prix', `<form class="pile" data-f novalidate><p>Offre reçue : ${euros(o.montant)}. Prix demandé : ${euros(p.prix)}.</p><div class="champ"><label for="cp">Votre prix, en euros</label><input type="number" id="cp" min="${o.montant + 1}" max="${p.prix}" value="${Math.round((o.montant + p.prix) / 20) * 10}" inputmode="numeric"></div><p id="cp-net"></p><p class="erreur" role="alert"></p><button class="b">Envoyer</button></form>`);
  const maj = () => { $('#cp-net', d).textContent = `Vous recevriez ${euros(net($('#cp', d).value))}.`; }; maj(); $('#cp', d).oninput = maj;
  $('[data-f]', d).onsubmit = (e) => { e.preventDefault(); const n = Math.round(Number($('#cp', d).value)); if (!(n > o.montant && n <= p.prix)) { $('.erreur', d).textContent = `Indiquez un prix entre ${euros(o.montant + 1)} et ${euros(p.prix)}.`; return; } o.statut = 'contre'; o.contre = n; garde(); d.close(); rafraichit('Proposition envoyée.'); };
}

// Accueil, offres, ventes et pièces du membre.
import { etat, garde, piece, vente, aMoi, ouvreVente, avance } from '../js/magasin.js';
import { commission, ETAPES, TARIF, TIROIRS, ETATS, euros, vigilance, indiceProvenance } from '../js/regles.js';
import { $, $$, esc, src, dateC, depuis, pastille, dit, fenetre } from '../js/commun.js';
import { cachet } from '../js/sceau.js';
import { rafraichit } from './app.js';
import { niche } from './cabinet.js';
import { icone } from './icones.js';

const H = 36e5;
const net = (prix) => commission(prix).net;
export const offresATraiter = () => etat().offres.filter((o) => o.sens === 'recue' && o.statut === 'attente' && piece(o.piece)?.statut === 'cabinet');
const mini = (p) => `<img class="mini" src="${src(p.photos[0] || 'sac', true)}" alt="" width="74" height="92" loading="lazy">`;
const reste = (depart, heures) => { const h = Math.max(0, heures - (Date.now() - new Date(depart)) / H); return h < 1 ? 'moins d’une heure' : `${Math.round(h)} h`; };

/** Ce que le membre a à faire, du plus pressé au moins pressé. */
export function actions() {
  const e = etat(), l = [];
  offresATraiter().forEach((o) => { const p = piece(o.piece); l.push({ p, urgence: 1, titre: `${euros(o.montant)} pour votre ${p.titre.toLowerCase()}`, dit: `Membre ${o.de}, ${o.ville}. Vous toucheriez ${euros(net(o.montant))}.`, delai: `Répondez dans les ${reste(o.date, 24)}`, lien: '#offres', bouton: 'Répondre' }); });
  Object.entries(e.reserves).forEach(([i, t]) => { const p = piece(i); if (p?.statut === 'reservee') l.push({ p, urgence: 0, titre: `${p.titre} vous attend`, dit: 'Réservée à votre numéro.', delai: `Encore ${reste(t, TARIF.reserve)}`, lien: `#piece-${i}`, bouton: 'Décider' }); });
  e.ventes.forEach((v) => {
    const p = piece(v.piece); if (!p || v.litige) return;
    if (v.role === 'vendeur' && v.etape === 1 && !v.creneau) l.push({ p, vente: v, urgence: 2, titre: `${p.titre} : le paiement est là`, dit: `${euros(v.prix)} gardés par le prestataire de paiement. Choisissez l’heure du coursier.`, delai: '', lien: `#vente-${v.id}`, bouton: 'Fixer l’enlèvement' });
    if (v.role === 'acheteur' && v.etape === 4) l.push({ p, vente: v, urgence: 1, titre: `${p.titre} : tout est conforme ?`, dit: 'La pièce est chez vous. Comparez-la à son dossier.', delai: `Encore ${reste(v.dates[4], TARIF.accord)}`, lien: `#vente-${v.id}`, bouton: 'Donner mon accord' });
  });
  e.pieces.filter((p) => aMoi(p) && p.statut === 'completer').forEach((p) => l.push({ p, urgence: 3, titre: `${p.titre} : le bureau a une question`, dit: p.motif || 'Il manque un élément au dossier.', delai: '', lien: `#piece-${p.id}`, bouton: 'Compléter' }));
  return l.sort((a, b) => a.urgence - b.urgence);
}

const crans = (v) => `<ol class="etapes" aria-hidden="true">${ETAPES.map((_, i) => `<li class="${i <= v.etape ? 'fait' : ''}"></li>`).join('')}</ol>`;
const ligneVente = (v) => { const p = piece(v.piece); return `<li><a class="ligne-v" href="#vente-${v.id}">${mini(p)}<span><b>${esc(p.titre)}</b><br><span class="doux">${v.role === 'vendeur' ? 'Vous vendez à' : 'Vous achetez à'} ${esc(v.avec.numero)}</span></span><span class="prix">${euros(v.role === 'vendeur' ? net(v.prix) : v.prix)}</span><span class="crans">${crans(v)}${v.clos || (v.litige ? 'Écart signalé' : ETAPES[v.etape].nom)}</span></a></li>`; };

export function vueAccueil(z) {
  const e = etat(), h = new Date().getHours(), miennes = e.pieces.filter(aMoi), enVente = miennes.filter((p) => p.statut === 'cabinet'), a = actions();
  const vend = e.ventes.filter((v) => v.role === 'vendeur' && !v.litige), garde_ = vend.filter((v) => v.etape >= 1 && v.etape < 5), verse = vend.filter((v) => v.etape === 5);
  const somme = (l, f) => l.reduce((s, x) => s + f(x), 0), cours = e.ventes.filter((v) => v.etape < 5 && !v.clos);
  const neufs = e.pieces.filter((p) => p.statut === 'cabinet' && !aMoi(p)).sort((x, y) => new Date(y.publie) - new Date(x.publie)).slice(0, 4);
  z.innerHTML = `<div class="entete"><div><h1>${h < 5 || h >= 18 ? 'Bonsoir' : 'Bonjour'}${e.moi.prenom ? `, ${esc(e.moi.prenom)}` : ''}.</h1><p>Membre ${esc(e.moi.numero)}, ${esc(e.moi.ville)}. ${a.length ? `${a.length === 1 ? 'Une chose demande' : `${['', '', 'Deux', 'Trois', 'Quatre', 'Cinq'][a.length] || a.length} choses demandent`} votre avis.` : 'Rien ne vous attend aujourd’hui.'}</p></div></div>
${a.length ? `<section aria-label="À faire"><ul class="registre agir">${a.map((x) => `<li>${mini(x.p)}<div><b>${esc(x.titre)}</b><span class="doux">${esc(x.dit)}</span>${x.delai ? ` <span class="delai">${x.delai}</span>` : ''}</div><a class="bouton petit ${x === a[0] ? '' : 'fin'}" href="${x.lien}">${x.bouton}</a></li>`).join('')}</ul></section>` : `<div class="vide"><div class="cachet-v">${cachet(e.moi.numero)}</div><p>Déposez une pièce, ou regardez ce que les autres ont laissé au cabinet.</p><div class="rang"><a class="bouton petit" href="#deposer">Déposer une pièce</a><a class="bouton fin petit" href="#cabinet">Ouvrir le cabinet</a></div></div>`}
<section class="bloc"><h2>Vos comptes</h2><div class="comptes">
<a href="#pieces"><b>${euros(somme(enVente, (p) => p.prix))}</b><small>${enVente.length ? `En vente, ${enVente.length} pièce${enVente.length > 1 ? 's' : ''}` : 'En vente, aucune pièce'}</small></a>
<a href="#ventes"><b>${euros(somme(garde_, (v) => net(v.prix)))}</b><small>Gardés pour vous jusqu’à l’accord de l’acheteur</small></a>
<a href="#ventes"><b>${euros(somme(verse, (v) => net(v.prix)))}</b><small>Déjà versés sur votre compte</small></a>
<a href="#coffre"><b>${euros(somme(e.coffre, (c) => Number(c.valeur) || 0))}</b><small>Dans votre coffre, ${e.coffre.length} pièce${e.coffre.length > 1 ? 's' : ''}</small></a></div></section>
${cours.length ? `<section class="bloc"><div class="t"><h2>En chemin</h2><a class="lien" href="#ventes">Tout le suivi</a></div><ul class="registre">${cours.map(ligneVente).join('')}</ul></section>` : ''}
<section class="bloc"><div class="t"><h2>Entrées au cabinet</h2><a class="lien" href="#cabinet">Tout voir</a></div><div class="grille">${neufs.map(niche).join('')}</div></section>`;
}

export function vuePieces(z) {
  const NOMS = { completer: 'À compléter', expertise: 'À l’expertise', cabinet: 'Au cabinet', reservee: 'Réservée par un membre', vendue: 'Vendue', retiree: 'Retirée', refusee: 'Refusée' };
  const l = etat().pieces.filter(aMoi);
  z.innerHTML = `<div class="entete"><div><h1>Mes pièces</h1><p>Ce que vous avez confié au cercle, et où chaque pièce en est.</p></div><a class="bouton petit" href="#deposer">Déposer une pièce</a></div>
${l.length ? `<ul class="registre">${Object.keys(NOMS).flatMap((k) => l.filter((p) => p.statut === k)).map((p) => { const v = etat().ventes.find((x) => x.piece === p.id && x.role === 'vendeur'); return `<li><a class="ligne-v" href="${v ? `#vente-${v.id}` : `#piece-${p.id}`}">${mini(p)}<span><b>${esc(p.titre)}</b><br><span class="doux">${esc(p.maison)}</span></span><span class="prix">${euros(v ? v.prix : p.prix)}</span><span class="crans">${NOMS[p.statut]}${p.voilee ? ', voilée' : ''}. Dossier à ${indiceProvenance(p.categorie, p.docs).indice} sur 100${p.statut === 'cabinet' ? `. Vous toucheriez ${euros(net(p.prix))}` : ''}</span></a></li>`; }).join('')}</ul>` : `<div class="vide"><div class="cachet-v">${cachet('vide')}</div><p>Vous n’avez encore rien confié. Comptez cinq minutes, avec le ticket de caisse à portée de main.</p><a class="bouton petit" href="#deposer">Déposer une pièce</a></div>`}`;
}

export function vueOffres(z) {
  const e = etat(), recues = e.offres.filter((o) => o.sens === 'recue' && piece(o.piece)), faites = e.offres.filter((o) => o.sens === 'envoyee' && piece(o.piece));
  const ETAT = { attente: 'En attente', acceptee: 'Acceptée', refusee: 'Refusée', contre: 'Contre-proposition', close: 'Close, la pièce est partie' };
  const carte = (o) => {
    const p = piece(o.piece), ecart = Math.round((1 - o.montant / p.prix) * 100), c = commission(o.montant), vive = o.statut === 'attente' || o.statut === 'contre';
    const boutons = !vive ? '' : o.sens === 'recue'
      ? (o.statut === 'attente' ? '<button class="bouton petit" data-oui>Accepter</button><button class="bouton fin petit" data-contre>Contre-proposer</button><button class="lien" data-non>Refuser</button>' : `<p class="doux">Vous avez proposé ${euros(o.contre)}. Le membre ${esc(o.de)} a 24 heures.</p>`)
      : (o.statut === 'contre' ? `<button class="bouton petit" data-prends>Accepter ${euros(o.contre)}</button><button class="lien" data-retire>Laisser passer</button>` : '<button class="lien" data-retire>Retirer mon offre</button>');
    return `<li class="offre" data-id="${o.id}"><a href="#piece-${p.id}">${mini(p)}</a><div><b>${esc(p.titre)}</b>, ${esc(p.maison)}<div class="montants"><b>${euros(o.statut === 'contre' ? o.contre : o.montant)}</b><span class="doux">Prix demandé ${euros(p.prix)}${ecart > 0 ? `, soit ${ecart} % de moins` : ''}</span></div>
${o.sens === 'recue' ? `<p>Vous toucheriez ${euros(c.net)}, commission de ${euros(c.commission)} déduite.</p><p class="doux">Membre ${esc(o.de)}, ${esc(o.ville)}, ${depuis(o.date)}</p>` : `<p class="doux">${ETAT[o.statut]}, ${depuis(o.date)}</p>`}${o.mot ? `<p style="margin-top:8px">« ${esc(o.mot)} »</p>` : ''}
${vive ? `<div class="rang">${boutons}</div>` : o.sens === 'recue' ? `<p class="doux" style="margin-top:8px">${ETAT[o.statut]}</p>` : ''}</div>
${(o.sens === 'envoyee' && o.statut === 'attente') || (o.sens === 'recue' && o.statut === 'contre') ? `<div class="demo-bloc" style="grid-column:1/-1"><p>Démonstration : jouez la réponse de l’autre membre.</p><button class="lien" data-jeu="oui">Accepter</button>${o.sens === 'envoyee' ? '<button class="lien" data-jeu="contre">Contre-proposer</button>' : ''}<button class="lien" data-jeu="non">Refuser</button></div>` : ''}</li>`;
  };
  z.innerHTML = `<div class="entete"><div><h1>Offres</h1><p>Vingt-quatre heures pour répondre. En dessous de ${Math.round(TARIF.offreMin * 100)} % du prix demandé, une offre ne vous est même pas transmise.</p></div></div>
<section><h2>Reçues</h2>${recues.length ? `<ul class="registre" style="margin-top:14px">${recues.map(carte).join('')}</ul>` : '<p class="doux" style="margin-top:10px">Aucune offre pour l’instant.</p>'}</section>
<section class="bloc"><h2>Envoyées</h2>${faites.length ? `<ul class="registre" style="margin-top:14px">${faites.map(carte).join('')}</ul>` : '<p class="doux">Vous n’avez fait aucune offre. Sur une pièce négociable, le bouton se trouve sous le prix.</p>'}</section>`;
  z.onclick = (ev) => {
    const li = ev.target.closest('.offre'), b = ev.target.closest('button'); if (!li || !b) return;
    const o = e.offres.find((x) => x.id === li.dataset.id), p = piece(o.piece);
    if (p.statut !== 'cabinet' && !(p.statut === 'reservee' && e.reserves[p.id])) { o.statut = 'close'; garde(); return rafraichit('Cette pièce n’est plus au cabinet.'); }
    const achete = (prix) => { ouvreVente(p, { role: 'acheteur', prix, avec: { numero: p.vendeur.numero, ville: p.vendeur.ville } }); };
    const vend = (prix) => { ouvreVente(p, { role: 'vendeur', prix, avec: { numero: o.de, ville: o.ville } }); };
    if ('oui' in b.dataset) { o.statut = 'acceptee'; vend(o.montant); return rafraichit('Offre acceptée. L’acheteur vient de régler, choisissez l’heure du coursier.'); }
    if ('prends' in b.dataset) { o.statut = 'acceptee'; achete(o.contre); return rafraichit('C’est à vous. Le vendeur prépare l’enlèvement.'); }
    if ('non' in b.dataset) { o.statut = 'refusee'; garde(); return rafraichit('Offre refusée, avec les formes.'); }
    if ('retire' in b.dataset) { e.offres.splice(e.offres.indexOf(o), 1); garde(); return rafraichit('Offre retirée.'); }
    if ('contre' in b.dataset) return contre(o, p);
    if (b.dataset.jeu === 'oui') { o.statut = 'acceptee'; o.sens === 'recue' ? vend(o.contre) : achete(o.montant); return rafraichit('L’autre membre accepte. Le suivi commence.'); }
    if (b.dataset.jeu === 'contre') { o.statut = 'contre'; o.contre = Math.round((o.montant + p.prix) / 20) * 10; garde(); return rafraichit(`Le vendeur propose ${euros(o.contre)}.`); }
    if (b.dataset.jeu === 'non') { o.statut = 'refusee'; garde(); return rafraichit('L’autre membre décline.'); }
  };
}

function contre(o, p) {
  const milieu = Math.round((o.montant + p.prix) / 20) * 10;
  const d = fenetre('Votre contre-proposition', `<p class="aide">Entre ${euros(o.montant)} et ${euros(p.prix)}.</p><form class="pile" data-f novalidate><div class="champ"><label for="cp">Montant en euros</label><input type="number" id="cp" min="${o.montant + 1}" max="${p.prix}" step="1" value="${milieu}" inputmode="numeric"></div><p id="cp-net"></p><p class="erreur" role="alert"></p><button class="bouton">Envoyer</button></form>`);
  const maj = () => { $('#cp-net', d).textContent = `Vous toucheriez ${euros(net($('#cp', d).value))}.`; }; maj();
  $('#cp', d).oninput = maj;
  $('[data-f]', d).onsubmit = (e) => { e.preventDefault(); const n = Math.round(Number($('#cp', d).value)); if (!(n > o.montant && n <= p.prix)) { $('.erreur', d).textContent = `Choisissez un montant entre ${euros(o.montant + 1)} et ${euros(p.prix)}.`; return; } o.statut = 'contre'; o.contre = n; garde(); d.close(); rafraichit('Contre-proposition envoyée.'); };
}

export function vueVentes(z) {
  const e = etat(), cours = e.ventes.filter((v) => v.etape < 5 && !v.clos), finies = e.ventes.filter((v) => v.etape >= 5 || v.clos);
  z.innerHTML = `<div class="entete"><div><h1>Ventes et achats</h1><p>À tout moment, vous savez où est la pièce et où est l’argent.</p></div></div>
${cours.length ? `<ul class="registre">${cours.map(ligneVente).join('')}</ul>` : `<div class="vide"><div class="cachet-v">${cachet('route')}</div><p>Rien en chemin. Quand une vente est conclue, son suivi s’ouvre ici.</p><a class="bouton petit" href="#cabinet">Ouvrir le cabinet</a></div>`}
${finies.length ? `<section class="bloc"><h2>Terminées</h2><ul class="registre">${finies.map(ligneVente).join('')}</ul></section>` : ''}`;
}

// Où est la pièce, où est l'argent, à chaque étape
const PIECE = [0, 0, 1, 2, 3, 3], ARGENT = [0, 1, 1, 1, 1, 2];
const LIEUX = { piece: ['Vendeur', 'Coursier', 'Expert', 'Acheteur'], argent: ['Acheteur', 'Gardé en attente', 'Vendeur'] };
const piste = (nom, lieux, i) => `<div class="piste"><p><b>${nom}</b><span class="doux">${lieux[i]}</span></p><div class="rail" style="--x:${(i / (lieux.length - 1)) * 100}%">${lieux.map((_, k) => `<i style="left:${(k / (lieux.length - 1)) * 100}%"></i>`).join('')}<div class="la">${cachet(nom)}</div></div><div class="lieux" aria-hidden="true">${lieux.map((l) => `<span>${l}</span>`).join('')}</div></div>`;

export function vueVente(z, i) {
  const v = vente(i), p = v && piece(v.piece);
  if (!p) { z.innerHTML = '<div class="vide"><p>Ce suivi n’existe plus.</p><a class="bouton petit" href="#ventes">Voir les ventes</a></div>'; return; }
  const vend = v.role === 'vendeur', c = commission(v.prix);
  const geste = v.clos ? `<div class="note"><b>${esc(v.clos)}</b>Le bureau a tranché : l’écart est confirmé, l’acheteur est remboursé et la pièce repart chez le vendeur.</div>` : v.litige ? `<div class="note"><b>Écart signalé</b>${esc(v.litige)} Le paiement reste gardé, le bureau vous appelle dans la journée.</div>`
    : vend && v.etape === 1 ? (v.creneau ? `<div class="note"><b>Enlèvement fixé</b>${esc(v.creneau)}. Préparez la pièce avec tous les éléments du dossier.</div>` : '<button class="bouton" data-creneau>Choisir l’heure du coursier</button>')
      : !vend && v.etape === 4 ? '<div class="rang"><button class="bouton" data-accord>La pièce est conforme</button><button class="bouton fin" data-ecart>Signaler un écart</button></div>' : '';
  z.innerHTML = `<a class="lien revenir" href="#ventes">${icone('retour')}Toutes les ventes</a><div class="fiche"><div class="f-texte"><div><h1>${esc(p.titre)}</h1><p class="doux">${esc(p.maison)}. ${vend ? 'Vous vendez à' : 'Vous achetez à'} Membre ${esc(v.avec.numero)}, ${esc(v.avec.ville)}</p></div>
<div class="pistes">${piste('La pièce', LIEUX.piece, PIECE[v.etape])}${piste('L’argent', LIEUX.argent, ARGENT[v.etape])}</div>${geste}
<div class="decompte"><dl><div><dt>Prix convenu</dt><dd>${euros(v.prix)}</dd></div>${vend ? `<div><dt>Commission Dévolu</dt><dd>${euros(c.commission)}</dd></div><div class="net"><dt>${v.etape === 5 ? 'Versé sur votre compte' : 'Vous toucherez'}</dt><dd>${euros(c.net)}</dd></div>` : `<div><dt>Coursier assuré et expertise</dt><dd>Compris</dd></div><div class="net"><dt>${v.etape === 5 ? 'Réglé' : 'Gardé jusqu’à votre accord'}</dt><dd>${euros(v.prix)}</dd></div>`}</dl></div>
${vigilance({ ...p, prix: v.prix }) ? '<p class="aide">Vente de plus de 10 000 € pour une montre, un bijou ou une pièce d’orfèvrerie : la pièce d’identité des deux membres est contrôlée avant l’enlèvement.</p>' : ''}
${v.etape < 5 && !v.litige ? '<div class="demo-bloc"><p>Démonstration : les coursiers et les experts n’existent pas encore.</p><button class="lien" data-avance>Passer à l’étape suivante</button></div>' : ''}</div>
<div><h2 style="margin-bottom:20px">Le journal</h2><ol class="journal">${ETAPES.map((s, k) => `<li class="${k < v.etape || v.etape === 5 ? 'fait' : k === v.etape ? 'ici' : ''}" ${k === v.etape ? 'aria-current="step"' : ''}><span class="pt">${k < v.etape || v.etape === 5 ? '<svg viewBox="0 0 12 12" width="11" height="11" aria-hidden="true"><path d="M2 6.5l2.8 2.8L10 3.2" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>' : ''}</span><div><b>${s.nom}</b><p>${v.dates[k] ? `${dateC(v.dates[k])}. ` : ''}${s.dit}</p></div></li>`).join('')}</ol><a class="lien" href="#piece-${p.id}">Rouvrir le dossier de la pièce</a></div></div>`;
  z.onclick = (e) => {
    const b = e.target.closest('button'); if (!b) return;
    if ('avance' in b.dataset) { if (v.role === 'vendeur' && v.etape === 1 && !v.creneau) v.creneau = 'Demain, entre 10 h et 12 h'; avance(v); rafraichit(`${ETAPES[v.etape].nom}.`); }
    if ('accord' in b.dataset) { avance(v); rafraichit('Merci. Le vendeur est payé et le dossier de la pièce est à vous.'); }
    if ('creneau' in b.dataset) {
      const jours = [1, 2, 3].map((n) => new Date(Date.now() + n * 864e5).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }));
      const d = fenetre('Quand passe le coursier ?', `<form class="pile" data-f novalidate><div class="choix larges">${jours.flatMap((j) => ['entre 10 h et 12 h', 'entre 16 h et 18 h'].map((h) => `<label><input type="radio" name="q" value="${j}, ${h}"><span>${j[0].toUpperCase() + j.slice(1)}</span><small>${h}</small></label>`)).join('')}</div><p class="aide">Le coursier photographie la pièce devant vous, la scelle et vous remet un reçu. Elle est assurée à sa valeur de vente dès ce moment.</p><button class="bouton">Confirmer</button></form>`);
      $('[data-f]', d).onsubmit = (x) => { x.preventDefault(); const q = $(':checked', d)?.value; if (!q) return dit('Choisissez un créneau.'); v.creneau = q[0].toUpperCase() + q.slice(1); garde(); d.close(); rafraichit('Enlèvement fixé.'); };
    }
    if ('ecart' in b.dataset) {
      const d = fenetre('Qu’est-ce qui ne va pas ?', '<form class="pile" data-f novalidate><div class="champ"><label for="ec">Décrivez l’écart avec le dossier</label><textarea id="ec" maxlength="400"></textarea><small>Le paiement reste gardé. La pièce repart chez l’expert, et vous êtes remboursé si l’écart est confirmé.</small></div><button class="bouton">Envoyer au bureau</button></form>');
      $('[data-f]', d).onsubmit = (x) => { x.preventDefault(); const t = $('#ec', d).value.trim(); if (!t) return $('#ec', d).focus(); v.litige = t; garde(); d.close(); rafraichit('Le bureau est prévenu. Rien ne sera versé.'); };
    }
  };
}

// Le cabinet (catalogue) et la fiche d'une pièce.
import { etat, garde, piece, aMoi, id, ouvreVente } from '../js/magasin.js';
import { TIROIRS, ETATS, TARIF, documents, indiceProvenance, commission, euros, vigilance } from '../js/regles.js';
import { $, $$, esc, src, depuis, pastille, dit, fenetre, jauge, lignesDossier, brancheDossier } from '../js/commun.js';
import { cachet, sceau } from '../js/sceau.js';
import { rafraichit, menus } from './app.js';
import { icone } from './icones.js';

const cachee = (p) => p.voilee && !aMoi(p) && !etat().devoiles.includes(p.id);
const alt = (p) => `${p.titre}, ${p.maison}, ${p.couleur || p.matiere || ''}`;

export function niche(p) {
  const v = cachee(p), aff = v ? TIROIRS[p.categorie].nom : p.maison;
  return `<a class="niche" href="#piece-${p.id}"><div class="vitrine ${v ? 'voilee' : ''}" ${v ? '' : `data-vt="${p.id}"`}><img src="${src(p.photos[0], true)}" alt="${v ? 'Pièce voilée' : esc(alt(p))}" width="480" height="600" loading="lazy">${v ? `<div class="v-cachet">${cachet(p.id)}<span>Voilée</span></div>` : ''}${p.statut === 'reservee' ? '<span class="etiquette">Réservée</span>' : aMoi(p) ? '<span class="etiquette">À vous</span>' : ''}</div>
<div><p class="maison">${esc(aff)}</p><p class="quoi">${v ? 'Maison et photos sur demande' : esc(p.titre)}</p></div><div class="bas-n"><span class="prix">${euros(p.prix)}</span>${pastille(p)}</div></a>`;
}

const f = { q: '', tiroir: '', max: '', etat: '', indice: 0, gardes: false, ouvert: false, tri: 'recent' };
export function vueCabinet(z) {
  const tous = () => etat().pieces.filter((p) => ['cabinet', 'reservee'].includes(p.statut));
  const tiroirs = Object.entries(TIROIRS).filter(([k]) => tous().some((p) => p.categorie === k));
  z.innerHTML = `<div class="entete"><div><h1>Le cabinet</h1><p>Chaque dossier est relu avant d’entrer, et chaque pièce passe entre les mains d’un expert avant d’arriver chez vous.</p></div></div>
<div class="filtres"><div class="f-haut"><div class="champ"><label class="vh" for="q">Chercher</label><input type="search" id="q" placeholder="Une maison, une couleur, une matière…" value="${esc(f.q)}"></div><button class="bouton fin petit" data-plus aria-expanded="${f.ouvert}" style="min-height:50px">Affiner</button></div>
<div class="glisse" role="group" aria-label="Tiroirs"><button data-t="" aria-pressed="${!f.tiroir}">Tout</button>${tiroirs.map(([k, t]) => `<button data-t="${k}" aria-pressed="${f.tiroir === k}">${t.nom}</button>`).join('')}</div>
<div class="f-plus" ${f.ouvert ? '' : 'hidden'}><div class="champ"><label for="max">Budget maximum</label><input type="number" id="max" inputmode="numeric" min="0" step="100" placeholder="Sans limite" value="${f.max}"></div>
<div class="champ"><label for="fe">État</label><select id="fe"><option value="">Tous</option>${Object.entries(ETATS).map(([k, s]) => `<option value="${k}" ${f.etat === k ? 'selected' : ''}>${s.nom}</option>`).join('')}</select></div>
<div class="champ"><label for="tri">Trier par</label><select id="tri">${[['recent', 'Dernières entrées'], ['croissant', 'Prix croissant'], ['decroissant', 'Prix décroissant'], ['dossier', 'Dossier le plus complet']].map(([k, n]) => `<option value="${k}" ${f.tri === k ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
<label class="coche"><input type="checkbox" id="complet" ${f.indice ? 'checked' : ''}><span>Dossiers complets seulement</span></label><label class="coche"><input type="checkbox" id="gardes" ${f.gardes ? 'checked' : ''}><span>Pièces gardées en vue</span></label><button class="lien" data-raz>Tout effacer</button></div></div>
<p id="compte" class="doux" role="status" style="margin-bottom:16px"></p><div id="liste"></div>
<section class="appel"><div><h2>Vous cherchez une pièce précise ?</h2><p>Décrivez-la à la conciergerie. Elle interroge les membres un par un, sans dire qui demande.</p></div><button class="bouton fin" data-cherche>Confier une recherche</button></section>`;
  const maj = () => {
    const s = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(), mots = s(f.q).split(/\s+/).filter(Boolean);
    const T = { recent: (a, b) => new Date(b.publie) - new Date(a.publie), croissant: (a, b) => a.prix - b.prix, decroissant: (a, b) => b.prix - a.prix, dossier: (a, b) => indiceProvenance(b.categorie, b.docs).indice - indiceProvenance(a.categorie, a.docs).indice };
    const l = tous().filter((p) => (!f.tiroir || p.categorie === f.tiroir) && (!f.max || p.prix <= +f.max) && (!f.etat || p.etat === f.etat) && indiceProvenance(p.categorie, p.docs).indice >= f.indice && (!f.gardes || etat().favoris.includes(p.id))
      // Une pièce voilée ne se trouve pas par son nom : ce serait lever le voile
      && mots.every((m) => s(cachee(p) ? TIROIRS[p.categorie].nom : `${p.maison} ${p.titre} ${p.matiere} ${p.couleur} ${TIROIRS[p.categorie].nom}`).includes(m))).sort(T[f.tri]);
    $('#compte', z).textContent = l.length ? `${l.length} pièce${l.length > 1 ? 's' : ''}` : '';
    $('#liste', z).innerHTML = l.length ? `<div class="grille">${l.map(niche).join('')}</div>` : `<div class="vide"><div class="cachet-v">${cachet('rien')}</div><p>Rien de tel au cabinet aujourd’hui.</p><button class="bouton fin petit" data-raz>Revoir tout le cabinet</button></div>`;
  };
  maj();
  z.oninput = (e) => { const t = e.target; if (t.id === 'q') f.q = t.value; if (t.id === 'max') f.max = t.value; if (t.id === 'fe') f.etat = t.value; if (t.id === 'tri') f.tri = t.value; if (t.id === 'complet') f.indice = t.checked ? 80 : 0; if (t.id === 'gardes') f.gardes = t.checked; maj(); };
  z.onclick = (e) => {
    const t = e.target.closest('[data-t]'); if (t) { f.tiroir = t.dataset.t; $$('[data-t]', z).forEach((b) => b.setAttribute('aria-pressed', b === t)); maj(); }
    const plus = e.target.closest('[data-plus]'); if (plus) { f.ouvert = !f.ouvert; plus.setAttribute('aria-expanded', f.ouvert); $('.f-plus', z).hidden = !f.ouvert; }
    if (e.target.closest('[data-raz]')) { Object.assign(f, { q: '', tiroir: '', max: '', etat: '', indice: 0, gardes: false }); rafraichit(); }
    if (e.target.closest('[data-cherche]')) recherche();
    const n = e.target.closest('.niche'); if (n) { $$('[data-vt]', z).forEach((x) => (x.style.viewTransitionName = '')); const x = $('[data-vt]', n); if (x) x.style.viewTransitionName = 'piece'; }
  };
}

function recherche() {
  const d = fenetre('Que cherchez-vous ?', `<form class="pile" data-f novalidate><div class="champ"><label for="rt">Tiroir</label><select id="rt">${Object.entries(TIROIRS).map(([k, t]) => `<option value="${k}" ${f.tiroir === k ? 'selected' : ''}>${t.nom}</option>`).join('')}</select></div><div class="champ"><label for="rq">La pièce</label><textarea id="rq" maxlength="300" placeholder="Maison, modèle, taille, couleur…"></textarea></div><div class="champ"><label for="rb">Budget maximum, en euros</label><input type="number" id="rb" inputmode="numeric" min="${TARIF.valeurMin}"></div><p class="erreur" role="alert"></p><button class="bouton">Confier</button></form>`);
  $('[data-f]', d).onsubmit = (e) => {
    e.preventDefault(); const q = $('#rq', d).value.trim(), b = +$('#rb', d).value;
    if (!q) { $('.erreur', d).textContent = 'Décrivez la pièce en quelques mots.'; return; }
    const n = TIROIRS[$('#rt', d).value].nom;
    etat().souhaits.push({ id: id('s'), categorie: $('#rt', d).value, texte: q, budget: b });
    etat().messages.push({ de: 'moi', texte: `Je cherche, au tiroir ${n} : ${q}${b ? `. Budget ${euros(b)}` : ''}`, date: new Date().toISOString() });
    garde(); d.close(); dit('La conciergerie s’en occupe. Vous trouverez votre demande dans ses messages.');
  };
}

const filigrane = () => `background-image:url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='190' height='120'><text x='10' y='70' transform='rotate(-24 95 60)' font-family='serif' font-size='24' fill='white'>Membre ${etat().moi.numero.replace(/\W/g, '')}</text></svg>`)}")`;

export function vuePiece(z, i) {
  const p = piece(i), e = etat();
  if (!p || (!aMoi(p) && ['expertise', 'completer', 'refusee', 'retiree'].includes(p.statut))) { z.innerHTML = '<div class="vide"><p>Cette pièce a quitté le cabinet.</p><a class="bouton petit" href="#cabinet">Revoir le cabinet</a></div>'; return; }
  const v = cachee(p), moi = aMoi(p), ind = indiceProvenance(p.categorie, p.docs), reservee = p.statut === 'reservee' && e.reserves[p.id], suivi = e.ventes.find((x) => x.piece === p.id), garde_ = e.favoris.includes(p.id), c = commission(p.prix);
  const papiers = documents(p.categorie).map((d) => { const a = p.docs.includes(d.id); return `<li class="papier ${a ? '' : 'absent'}"><svg viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="${a ? 'M4 10.5l4 4L16 5.5' : 'M5 10h10'}" fill="none" stroke="currentColor" stroke-width="1.6"/></svg><div>${d.nom}${a ? (v ? '' : p.fichiers?.[d.id] ? '<small>Photo au dossier, nom et carte masqués</small>' : '<small>Relu par le bureau</small>') : '<small>Le vendeur ne l’a pas</small>'}</div></li>`; }).join('');
  const actes = suivi ? `<div class="note"><b>${suivi.role === 'vendeur' ? 'Vendue' : 'Elle est à vous'}</b><a href="#vente-${suivi.id}">Ouvrir le suivi</a></div>`
    : moi ? actesVendeur(p, c)
      : v ? '<button class="bouton" data-leve>Lever le voile</button><p class="aide">Le vendeur verra votre numéro, et saura que vous avez regardé.</p>'
        : p.statut === 'vendue' ? '<div class="note"><b>Cette pièce a trouvé son membre</b>Confiez une recherche à la conciergerie pour en trouver une semblable.</div>'
          : reservee ? `<div class="note"><b>Réservée pour vous</b>Jusqu’à ${new Date(+new Date(e.reserves[p.id]) + TARIF.reserve * 36e5).toLocaleString('fr-FR', { weekday: 'long', hour: '2-digit', minute: '2-digit' })}. Personne d’autre ne peut la prendre.</div><div class="rang"><button class="bouton" data-regle>Régler ${euros(p.prix)}</button><button class="bouton fin" data-rends>La rendre au cabinet</button></div>`
            : `<button class="bouton" data-devolu>Jeter mon dévolu</button><div class="rang">${p.negociable ? '<button class="bouton fin" data-offre>Faire une offre</button>' : ''}<button class="bouton fin" data-garde aria-pressed="${garde_}">${garde_ ? 'Ne plus garder en vue' : 'Garder en vue'}</button></div><p class="aide">Jeter son dévolu réserve la pièce ${TARIF.reserve} heures. Rien n’est débité.${p.negociable ? '' : ' Le prix de cette pièce ne se discute pas.'}</p>`;
  z.innerHTML = `<a class="lien revenir" href="${moi ? '#pieces' : '#cabinet'}">${icone('retour')}${moi ? 'Mes pièces' : 'Le cabinet'}</a><div class="fiche"><div class="galerie"><div class="grande"><div class="vitrine ${v ? 'voilee' : ''}" style="view-transition-name:piece"><img id="grande" src="${src(p.photos[0] || 'sac')}" alt="${v ? 'Pièce voilée' : esc(alt(p))}" width="1000" height="1250">${v ? `<div class="v-cachet">${cachet(p.id)}<span>Voilée par son propriétaire</span></div>` : ''}</div>${v ? '' : `<div class="filigrane" style='${filigrane()}'></div>`}${reservee ? `<div class="pose ${z.dataset.neuve || ''}">${sceau({ grave: true })}</div>` : ''}</div>
${!v && p.photos.length > 1 ? `<div class="vues" role="group" aria-label="Autres vues">${p.photos.map((x, k) => `<button data-v="${k}" aria-pressed="${!k}" aria-label="Vue ${k + 1}"><img src="${src(x, true)}" alt="" loading="lazy"></button>`).join('')}</div>` : ''}</div>
<div class="f-texte"><div><p class="doux">${esc(v ? TIROIRS[p.categorie].nom : p.maison)}</p><h1>${v ? 'Une pièce que l’on ne nomme pas' : esc(p.titre)}</h1></div><p class="f-prix">${euros(p.prix)}</p><div class="f-actes">${actes}</div>
${v || !p.mot ? '' : `<p class="citation">« ${esc(p.mot)} »</p>`}
<dl class="faits">${[['État', `${ETATS[p.etat]?.nom || ''}. ${v ? '' : esc(p.defauts || '')}`], !v && ['Matière', esc(p.matiere)], !v && ['Couleur', esc(p.couleur)], !v && ['Année', esc(p.annee)], !v && ['Mesures', esc(p.mesures)], ['Vendeur', moi ? 'Vous' : `Membre ${esc(p.vendeur.numero)}, ${esc(p.vendeur.ville)}, ${p.vendeur.ventes ? `${p.vendeur.ventes} vente${p.vendeur.ventes > 1 ? 's' : ''} au cercle` : 'première vente'}`], p.publie && ['Au cabinet', depuis(p.publie)]].filter((x) => x && x[1]).map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
<div>${jauge(p)}</div><div><h2>Le dossier</h2><ul class="dossier-p">${papiers}</ul></div>
${vigilance(p) ? '<div class="note"><b>Identité contrôlée des deux côtés</b>La loi française l’impose pour une montre, un bijou ou une pièce d’orfèvrerie de plus de 10 000 €. Comptez un jour de plus.</div>' : ''}</div></div>`;
  delete z.dataset.neuve;
  z.onclick = (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if (b.dataset.v) { $('#grande').src = src(p.photos[b.dataset.v]); $$('.vues button', z).forEach((x) => x.setAttribute('aria-pressed', x === b)); }
    if ('leve' in b.dataset) { e.devoiles.push(p.id); garde(); rafraichit('Le voile est levé. Le vendeur a vu votre numéro.'); }
    if ('garde' in b.dataset) { garde_ ? e.favoris.splice(e.favoris.indexOf(p.id), 1) : e.favoris.push(p.id); garde(); rafraichit(garde_ ? 'Retirée de vos pièces en vue.' : 'Gardée en vue. On vous préviendra si le prix change.'); }
    if ('devolu' in b.dataset) { e.reserves[p.id] = new Date().toISOString(); p.statut = 'reservee'; garde(); z.dataset.neuve = 'neuve'; vuePiece(z, i); menus(); scrollTo({ top: 0, behavior: 'smooth' }); dit(`Réservée pour ${TARIF.reserve} heures.`); }
    if ('rends' in b.dataset) { delete e.reserves[p.id]; p.statut = 'cabinet'; garde(); rafraichit('La pièce est revenue au cabinet.'); }
    if ('regle' in b.dataset) regle(p);
    if ('offre' in b.dataset) offre(p);
    if ('retirer' in b.dataset) { p.statut = 'retiree'; garde(); rafraichit('Retirée du cabinet. Vous pouvez la remettre quand vous voulez.'); }
    if ('remettre' in b.dataset) { p.statut = 'cabinet'; p.publie = new Date().toISOString(); garde(); rafraichit('De retour au cabinet.'); }
    if ('voiler' in b.dataset) { p.voilee = !p.voilee; garde(); rafraichit(p.voilee ? 'Pièce voilée : les membres doivent demander pour la voir.' : 'Pièce visible de tous les membres.'); }
    if ('prix' in b.dataset) prix(p);
    if ('completer' in b.dataset) completer(p);
  };
}

const actesVendeur = (p, c) => p.statut === 'expertise' ? '<div class="note"><b>À l’expertise</b>Le bureau relit votre dossier. Réponse sous deux jours ouvrés.</div><div class="demo-bloc"><p>Démonstration : c’est vous qui tenez le bureau.</p><a class="lien" href="../comite/index.html#expertise">Ouvrir le bureau</a></div>'
  : p.statut === 'completer' ? `<div class="note"><b>Le bureau a une question</b>${esc(p.motif || 'Il manque un élément au dossier.')}</div><button class="bouton" data-completer>Compléter le dossier</button>`
    : p.statut === 'refusee' ? `<div class="note"><b>Cette pièce n’entrera pas</b>${esc(p.motif || '')}</div>`
      : p.statut === 'retiree' ? '<button class="bouton" data-remettre>Remettre au cabinet</button>'
        : p.statut === 'vendue' ? '' : `<p>Vous toucheriez ${euros(c.net)}, commission de ${euros(c.commission)} déduite.</p><div class="rang"><button class="bouton" data-prix>Changer le prix</button><button class="bouton fin" data-voiler>${p.voilee ? 'Lever le voile' : 'Voiler la pièce'}</button></div><button class="lien" data-retirer>Retirer du cabinet</button>`;

function completer(p) {
  const d = fenetre('Compléter le dossier', '<ul class="dossier-liste" id="cdocs"></ul><div id="cj"></div><button class="bouton" data-ok>Renvoyer au bureau</button>', 'large');
  const maj = () => { $('#cdocs', d).innerHTML = lignesDossier(p); $('#cj', d).innerHTML = jauge(p); garde(); };
  maj(); brancheDossier($('#cdocs', d), p, maj);
  $('[data-ok]', d).onclick = () => { p.statut = 'expertise'; p.soumis = new Date().toISOString(); garde(); d.close(); rafraichit('Dossier renvoyé au bureau.'); };
}

function prix(p) {
  const d = fenetre('Changer le prix', `<form class="pile" data-f novalidate><div class="champ"><label for="np">Nouveau prix en euros</label><input type="number" id="np" inputmode="numeric" min="${TARIF.valeurMin}" step="1" value="${p.prix}"></div><p id="np-net"></p><p class="erreur" role="alert"></p><button class="bouton">Enregistrer</button></form>`);
  const maj = () => { const c = commission($('#np', d).value); $('#np-net', d).textContent = `Vous toucheriez ${euros(c.net)}.`; }; maj(); $('#np', d).oninput = maj;
  $('[data-f]', d).onsubmit = (e) => { e.preventDefault(); const n = Math.round(+$('#np', d).value); if (!(n >= TARIF.valeurMin)) { $('.erreur', d).textContent = `Le cabinet accueille les pièces à partir de ${euros(TARIF.valeurMin)}.`; return; } p.prix = n; garde(); d.close(); rafraichit('Prix mis à jour.'); };
}

function regle(p) {
  const d = fenetre('Régler la pièce', `<div class="decompte"><dl><div><dt>${esc(p.titre)}</dt><dd>${euros(p.prix)}</dd></div><div><dt>Coursier assuré et expertise</dt><dd>Compris</dd></div><div class="net"><dt>Total</dt><dd>${euros(p.prix)}</dd></div></dl></div><p>La somme sera gardée par le prestataire de paiement. Le vendeur ne la touche qu’après votre accord, dans les ${TARIF.accord} heures qui suivent la remise.</p>${vigilance(p) ? '<p class="aide">Pour ce montant, votre pièce d’identité sera contrôlée avant l’enlèvement.</p>' : ''}<div class="demo-bloc"><p>Démonstration : aucun paiement n’est branché, rien ne sera débité.</p></div><button class="bouton" data-ok>Simuler le paiement</button>`);
  $('[data-ok]', d).onclick = () => { const v = ouvreVente(p, { role: 'acheteur', prix: p.prix, avec: { numero: p.vendeur.numero, ville: p.vendeur.ville } }); d.close(); location.hash = `#vente-${v.id}`; dit('C’est à vous. Le vendeur prépare l’enlèvement.'); };
}

function offre(p) {
  const min = Math.ceil(p.prix * TARIF.offreMin), depart = Math.round(p.prix * 0.9 / 10) * 10;
  const d = fenetre('Votre offre', `<form class="pile" data-f novalidate><div class="champ"><label for="om">Montant en euros</label><input type="number" id="om" inputmode="numeric" min="${min}" max="${p.prix}" step="1" value="${depart}"><input type="range" id="or" min="${min}" max="${p.prix}" step="1" value="${depart}" aria-label="Montant, au curseur"><small id="od"></small></div><div class="champ"><label for="ot">Un mot au vendeur, si vous voulez</label><textarea id="ot" maxlength="240" style="min-height:90px"></textarea></div><p class="erreur" role="alert"></p><button class="bouton">Envoyer l’offre</button><p class="aide">Si le vendeur accepte, vous vous engagez à prendre la pièce à ce prix.</p></form>`);
  const maj = (n) => { $('.erreur', d).textContent = ''; $('#od', d).textContent = `${Math.round((1 - n / p.prix) * 100)} % sous le prix demandé. En dessous de ${euros(min)}, l’offre n’est pas transmise.`; }; maj(depart);
  $('#om', d).oninput = (e) => { $('#or', d).value = e.target.value; maj(+e.target.value); }; $('#or', d).oninput = (e) => { $('#om', d).value = e.target.value; maj(+e.target.value); };
  $('[data-f]', d).onsubmit = (e) => {
    e.preventDefault(); const n = Math.round(+$('#om', d).value);
    if (!(n >= min && n <= p.prix)) { $('.erreur', d).textContent = `Choisissez un montant entre ${euros(min)} et ${euros(p.prix)}.`; return; }
    const deja = etat().offres.find((o) => o.piece === p.id && o.sens === 'envoyee' && ['attente', 'contre'].includes(o.statut)), o = { id: id('o'), piece: p.id, de: etat().moi.numero, ville: etat().moi.ville, montant: n, mot: $('#ot', d).value.trim(), sens: 'envoyee', statut: 'attente', date: new Date().toISOString() };
    deja ? Object.assign(deja, o, { id: deja.id }) : etat().offres.unshift(o);
    garde(); d.close(); location.hash = '#offres'; dit('Offre envoyée. Le vendeur a vingt-quatre heures.');
  };
}

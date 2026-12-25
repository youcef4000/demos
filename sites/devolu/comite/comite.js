// Bureau : demandes d'accès, pièces à vérifier, ventes en cours. C'est l'écran du propriétaire.
import { etat, garde, code, piece, avance } from '../js/magasin.js';
import { avis, CONSEILS, SEUILS, PORTES, GRILLES, CONTROLES, sommeGrille, CATEGORIES, ETATS, documents, indiceProvenance, euros, commission, vigilance, ETAPES } from '../js/regles.js';
import { $, $$, esc, src, dateC, depuis, dit, fenetre, icone, s } from '../js/commun.js';

window.palettes();
const e = etat, nom = (c) => `${c.prenom} ${c.nom}`;
const attente = () => e().candidatures.filter((c) => ['attente', 'entretien', 'liste'].includes(c.statut));
const aLire = () => e().pieces.filter((p) => p.statut === 'verification');
const enRoute = () => e().ventes.filter((v) => v.etape < 5 && !v.clos && piece(v.piece));
const ONGLETS = { demandes: ['Demandes d’accès', () => attente().length, 'compte', 'Demandes'], pieces: ['Pièces à vérifier', () => aLire().length, 'photo', 'Pièces'], ventes: ['Ventes en cours', () => enRoute().length, 'camion', 'Ventes'] };
const STATUT = { entretien: 'Appel proposé', liste: 'Sur liste d’attente', admis: 'Admise', refus: 'Refusée' };
const note = (c) => avis({ ...c, notes: Object.fromEntries(Object.keys(GRILLES).map((k) => [k, sommeGrille(c.grille?.[k])])) });

/* ─── Demandes d'accès ─── */
function demandes(z, choisi) {
  const l = e().candidatures, vives = attente(), closes = l.filter((c) => !vives.includes(c)), c = l.find((x) => x.id === choisi) || vives[0] || closes[0];
  const ligne = (x) => { const a = note(x); return `<li><a href="#demandes-${x.id}" ${x === c ? 'aria-current="true"' : ''}><span class="note">${a.total}</span><span><b>${esc(nom(x))}</b><small>${esc(x.ville)}, ${depuis(x.date)}</small><small>${STATUT[x.statut] || CONSEILS[a.conseil].nom}</small></span></a></li>`; };
  z.innerHTML = `<div class="page"><h1>Demandes d’accès</h1><p>${vives.length ? `${s(vives.length, 'demande')} à traiter. La note sur 100 aide à décider, la décision reste la vôtre.` : 'Aucune demande en attente.'}</p></div>
<div class="partage ${choisi ? 'ouvert' : ''}"><div class="dossiers"><ul>${vives.map(ligne).join('')}</ul>${closes.length ? `<h2 style="font-size:20px;margin:28px 0 6px">Déjà traitées</h2><ul>${closes.map(ligne).join('')}</ul>` : ''}</div><div class="detail">${c ? dossier(c) : ''}</div></div>`;
  if (c) branche(z, c);
}
const fichiers = (p) => { const l = documents(p.categorie).filter((d) => p.fichiers?.[d.id]); return l.length ? `<div class="rang" style="margin-top:12px">${l.map((d) => `<img src="${p.fichiers[d.id]}" alt="${d.nom}, zones masquées par la personne" style="height:170px;width:auto">`).join('')}</div>` : ''; };

function dossier(c) {
  const a = note(c), k = CONSEILS[a.conseil], p = c.piece, clos = ['admis', 'refus'].includes(c.statut), i = indiceProvenance(p.categorie, p.docs), pris = documents(p.categorie).filter((d) => p.docs.includes(d.id)).map((d) => d.nom.split(',')[0].toLowerCase());
  const auto = {
    parrainage: c.parrains.length ? `<ul class="notes">${c.parrains.map((x, n) => `<li><span>${esc(x.nom)}${x.lien ? `<small>${esc(x.lien)}</small>` : ''}</span><label class="coche"><input type="checkbox" data-parrain="${n}" ${x.confirme ? 'checked' : ''} ${clos ? 'disabled' : ''}><span>Confirme connaître cette personne</span></label></li>`).join('')}</ul>` : '<p class="doux" style="margin-top:6px">Aucun parrain. Un parrain confirmé vaut 22 points, deux valent 30.</p>',
    piece: `<div class="resume t${p.fond || 6}" style="margin:12px 0 0;${p.photos?.[0] ? '' : 'grid-template-columns:1fr'}">${p.photos?.[0] ? `<img src="${src(p.photos[0], true)}" alt="">` : ''}<div><b>${esc(p.titre)}</b><span class="doux">${esc(p.maison)}, ${CATEGORIES[p.categorie].nom.toLowerCase()}</span><br>${i.mention} : ${pris.join(', ') || 'aucun papier'}.</div></div>${fichiers(p)}`,
  };
  const grille = (q) => `<ul class="notes">${GRILLES[q].map((g, n) => `<li><span>${g.question}<small>5 points : ${g.cinq}</small></span><span class="points" role="radiogroup" aria-label="${g.nom}, note sur 5">${[0, 1, 2, 3, 4, 5].map((v) => `<label><input type="radio" name="${q}${n}" data-g="${q}" data-n="${n}" value="${v}" ${(c.grille?.[q]?.[n] ?? -1) === v ? 'checked' : ''} ${clos ? 'disabled' : ''}>${v}</label>`).join('')}</span></li>`).join('')}</ul>`;
  return `<p class="retour-liste" style="margin-bottom:16px"><a class="l" href="#demandes">Toutes les demandes</a></p><h2 style="font-size:34px">${esc(nom(c))}</h2><p class="doux">${esc(c.ville)}, ${esc(c.pays)}. ${esc(c.souhait)}. Reçue ${depuis(c.date)}${c.ici ? ', depuis cet appareil' : ''}.</p>
${c.decision ? `<div class="encart t4" style="margin:18px 0 0"><p><b>${STATUT[c.statut]}</b> le ${dateC(c.decision.date)}.${c.decision.raison ? ` Raison notée : ${esc(c.decision.raison)}.` : ''}${c.code ? ` Code d’accès : <b>${c.code}</b>, utilisable une fois. <a href="../app/index.html">Essayer ce code</a>` : ''}</p></div>` : ''}
<p style="margin-top:16px;max-width:62ch">« ${esc(c.motif)} »</p>
<div class="score t${p.fond || 6}"><strong>${a.total}</strong><div><b>${k.nom}</b>. ${k.dit}<div class="regle" aria-hidden="true"><i style="width:${a.total}%"></i><span style="left:${SEUILS.entretien}%"><em>${SEUILS.entretien}, appeler</em></span><span style="left:${SEUILS.admis}%"><em>${SEUILS.admis}, admettre</em></span></div></div></div>
<h3 style="font-size:21px">Vérifications obligatoires</h3><div class="verif">${PORTES.map((x) => `<label class="coche"><input type="checkbox" data-porte="${x.id}" ${c.portes[x.id] ? 'checked' : ''} ${clos ? 'disabled' : ''}><span>${x.nom}</span></label>`).join('')}</div>
${a.lignes.map((l) => `<section class="critere"><div><h3>${l.nom}</h3><span class="pt">${l.note} / ${l.max}</span></div>${auto[l.id] || `<p class="doux">${l.dit}</p>${grille(l.id)}`}</section>`).join('')}
<div class="decide">${clos ? `<button class="b vide petit" data-rouvre>Rouvrir la demande</button>${c.statut === 'refus' ? '<button class="l" data-efface>Effacer ce dossier</button>' : ''}` : `${[['admis', 'Admettre'], ['entretien', 'Proposer un appel'], ['liste', 'Mettre en attente'], ['refus', 'Refuser']].map(([q, n]) => `<button class="b petit ${({ admettre: 'admis', completer: 'admis', entretien: 'entretien', attente: 'liste' })[a.conseil] === q ? '' : 'vide'}" data-d="${q}" ${q === 'admis' && a.bloque.length ? 'disabled' : ''}>${n}</button>`).join('')}${a.bloque.length ? `<p class="aide" style="flex-basis:100%">Pour admettre, il manque : ${a.bloque.map((x) => x.nom.toLowerCase()).join(', ')}.</p>` : ''}`}</div>`;
}
const LETTRES = {
  admis: (c, x) => `Bonjour ${c.prenom},\n\nVotre demande est acceptée.\n\nVotre code d’accès : ${x.code}. Il est personnel et sert une seule fois.\n\nPour toute question, votre conseiller vous répond du lundi au samedi, de 9 h à 19 h.\n\nDévolu`,
  entretien: (c) => `Bonjour ${c.prenom},\n\nNous avons lu votre demande et nous aimerions vous appeler un quart d’heure, au téléphone ou en visio. Gardez votre pièce près de vous.\n\nIndiquez-nous deux horaires qui vous conviennent cette semaine.\n\nDévolu`,
  liste: (c) => `Bonjour ${c.prenom},\n\nNous gardons votre demande. Il nous manque un élément pour l’accepter : un membre qui vous connaît, ou une pièce avec sa preuve d’achat.\n\nVous pouvez l’ajouter à tout moment. Sans nouvelle dans six mois, nous effacerons votre dossier.\n\nDévolu`,
  refus: (c) => `Bonjour ${c.prenom},\n\nNous ne pouvons pas accepter votre demande. La raison : [à écrire].\n\nVous pouvez demander qu’une autre personne relise votre dossier. Vos documents seront effacés dans six mois, ou tout de suite si vous le demandez.\n\nDévolu`,
};
const TITRE = { admis: 'Admettre', entretien: 'Proposer un appel à', liste: 'Mettre en attente', refus: 'Refuser' };

function branche(z, c) {
  const redis = (t) => { garde(); const y = scrollY; demandes(z, location.hash.includes('-') ? c.id : ''); scrollTo({ top: y, behavior: 'instant' }); onglets(); if (t) dit(t); };
  z.onchange = (ev) => {
    const t = ev.target, foc = t.name ? `[name="${t.name}"][value="${t.value}"]` : t.dataset.porte ? `[data-porte="${t.dataset.porte}"]` : `[data-parrain="${t.dataset.parrain}"]`;
    if (t.dataset.porte) c.portes[t.dataset.porte] = t.checked;
    if (t.dataset.parrain) c.parrains[t.dataset.parrain].confirme = t.checked;
    if (t.dataset.g) { c.grille ||= {}; (c.grille[t.dataset.g] ||= [])[t.dataset.n] = +t.value; }
    redis(); $(foc, z)?.focus({ preventScroll: true });
  };
  z.onclick = (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if ('rouvre' in b.dataset) { e().admissions = e().admissions.filter((x) => x.code !== c.code); c.statut = 'attente'; delete c.decision; delete c.code; return redis('Demande rouverte. L’ancien code ne fonctionne plus.'); }
    if ('efface' in b.dataset) { e().candidatures.splice(e().candidatures.indexOf(c), 1); garde(); location.hash = '#demandes'; affiche(); return dit('Dossier effacé.'); }
    if (!b.dataset.d) return;
    const q = b.dataset.d, x = { numero: String(e().suivant).padStart(4, '0'), code: code() }, total = note(c).total, bas = q === 'admis' && total < SEUILS.admis;
    const d = fenetre(`${TITRE[q]} ${c.prenom}`, `<form class="pile" data-f novalidate><div class="champ"><label for="lt">Message envoyé</label><textarea id="lt" class="lettre">${esc(LETTRES[q](c, x))}</textarea>${q === 'refus' ? '<p class="aide">Écrivez la vraie raison : preuve absente, parrain non confirmé, réponse pendant l’appel. Jamais l’origine, la fortune, la religion, la santé ou la vie privée.</p>' : ''}</div>${bas ? `<div class="champ"><label for="pq">Pourquoi admettre sous ${SEUILS.admis} points ?</label><input type="text" id="pq" maxlength="160"><p class="aide">Votre raison reste au dossier.</p></div>` : ''}<p class="erreur" role="alert"></p><button class="b plein">${q === 'admis' ? 'Admettre et créer le code' : 'Enregistrer'}</button><p class="aide">Démonstration : le message n’est pas envoyé.</p></form>`);
    $('[data-f]', d).onsubmit = (f) => {
      f.preventDefault(); const t = $('#lt', d).value.trim();
      if (t.includes('[à écrire]')) { $('.erreur', d).textContent = 'Remplacez « [à écrire] » par la raison.'; return; }
      if (bas && !$('#pq', d).value.trim()) { $('.erreur', d).textContent = 'Écrivez votre raison.'; return; }
      c.statut = q; c.decision = { date: new Date().toISOString(), lettre: t, raison: $('#pq', d)?.value.trim() || '' };
      if (q === 'admis') { c.code = x.code; e().suivant += 1; e().admissions.push({ code: x.code, numero: x.numero, prenom: c.prenom, ville: c.ville, candidature: c.id, date: new Date().toISOString() }); }
      d.close(); garde(); if (location.hash === `#demandes-${c.id}`) redis(); else location.hash = `#demandes-${c.id}`; dit(q === 'admis' ? `${c.prenom} est membre. Code : ${x.code}` : 'Décision enregistrée.'); if (q === 'admis') scrollTo(0, 0);
    };
  };
}

/* ─── Pièces à vérifier ─── */
function pieces(z) {
  const l = aLire();
  z.innerHTML = `<div class="page"><h1>Pièces à vérifier</h1><p>${l.length ? 'Une pièce est mise en vente quand les six points sont cochés.' : 'Aucune pièce à vérifier.'}</p></div>${l.length ? l.map((p) => { const v = p.controles || [], pris = documents(p.categorie).filter((d) => p.docs.includes(d.id)).map((d) => d.nom.split(',')[0].toLowerCase()); return `<article class="suivi sec t${p.fond || 6}" data-id="${p.id}"><div><div class="vue"><img src="${src(p.photos[0])}" alt="${esc(p.titre)}"></div>${p.photos.length > 1 ? `<div class="photos" style="margin-top:8px;grid-template-columns:repeat(3,1fr)">${p.photos.slice(1, 4).map((x, n) => `<div style="background:var(--t)"><img src="${src(x, true)}" alt="Vue ${n + 2}" loading="lazy"></div>`).join('')}</div>` : ''}</div>
<div><h2>${esc(p.titre)}</h2><p class="doux">${esc(p.maison)}. Membre ${esc(p.vendeur.numero)}, reçue ${depuis(p.soumis)}.</p><dl class="faits" style="margin:18px 0 22px"><div><dt>Prix demandé</dt><dd>${euros(p.prix)}, dont ${euros(commission(p.prix).commission)} de commission</dd></div><div><dt>État</dt><dd>${ETATS[p.etat]?.nom || ''}. ${esc(p.defauts || 'Aucun défaut déclaré.')}</dd></div><div><dt>Matière</dt><dd>${esc(p.matiere || 'À compléter')}</dd></div><div><dt>Papiers</dt><dd>${pris.join(', ').replace(/^./, (x) => x.toUpperCase()) || 'Aucun'}</dd></div></dl>${fichiers(p)}${vigilance(p) ? '<p class="encart t2" style="margin-bottom:18px;padding:16px 18px">Au-dessus de 10 000 € : contrôle d’identité renforcé avant la mise en vente.</p>' : ''}
<ul class="pile" style="gap:12px;margin:6px 0 24px">${CONTROLES.map((t, n) => `<li><label class="coche"><input type="checkbox" data-c="${n}" ${v[n] ? 'checked' : ''}><span>${t}</span></label></li>`).join('')}</ul><div class="rang"><button class="b" data-a="vente" ${CONTROLES.every((_, n) => v[n]) ? '' : 'disabled'}>Mettre en vente</button><button class="b vide" data-a="completer">Poser une question</button><button class="l" data-a="refusee">Refuser</button></div></div></article>`; }).join('') : `<div class="rien" style="margin-top:30px"><span>Envoyez une pièce depuis l’espace membre pour essayer.</span><a class="l" href="../app/index.html#vendre">Vendre une pièce</a></div>`}`;
  z.onchange = (ev) => { const n = ev.target.dataset.c; if (n === undefined) return; const p = piece(ev.target.closest('[data-id]').dataset.id); (p.controles ||= [])[n] = ev.target.checked; garde(); $(`[data-id="${p.id}"] [data-a=vente]`, z).disabled = !CONTROLES.every((_, k) => p.controles[k]); };
  z.onclick = (ev) => {
    const b = ev.target.closest('[data-a]'); if (!b) return; const p = piece(b.closest('[data-id]').dataset.id), a = b.dataset.a, fin = (t) => { garde(); affiche(); dit(t); };
    if (a === 'vente') { p.statut = 'vente'; p.publie = p.expertise = new Date().toISOString(); return fin(`${p.titre} : en vente.`); }
    const d = fenetre(a === 'refusee' ? 'Refuser cette pièce' : 'Poser une question au vendeur', '<form class="pile" data-f novalidate><div class="champ"><label for="mo">Message au vendeur</label><textarea id="mo" maxlength="300"></textarea></div><p class="erreur" role="alert"></p><button class="b plein">Envoyer</button></form>');
    $('[data-f]', d).onsubmit = (f) => { f.preventDefault(); const t = $('#mo', d).value.trim(); if (!t) { $('.erreur', d).textContent = 'Écrivez un message.'; return; } p.statut = a; p.motif = t; delete p.controles; d.close(); fin(a === 'refusee' ? 'Pièce refusée.' : 'Question envoyée.'); };
  };
}

/* ─── Ventes en cours ─── */
function ventes(z) {
  const l = enRoute();
  z.innerHTML = `<div class="page"><h1>Ventes en cours</h1></div>${l.length ? `<div class="sommes"><a><b>${euros(l.reduce((t, v) => t + v.prix, 0))}</b><span>Argent bloqué</span></a><a><b>${euros(l.reduce((t, v) => t + commission(v.prix).commission, 0))}</b><span>Commission à venir</span></a><a><b>${l.length}</b><span>${l.length > 1 ? 'Ventes' : 'Vente'} en cours</span></a></div>
<table class="tab" style="margin-top:36px"><thead><tr><th>Pièce</th><th>Vendeur et acheteur</th><th>Étape</th><th class="n">Prix</th><th>Action</th></tr></thead><tbody>${l.map((v) => { const p = piece(v.piece), [vd, ac] = v.role === 'vendeur' ? [e().moi.numero, v.avec.numero] : [v.avec.numero, e().moi.numero]; return `<tr data-id="${v.id}"><td><span class="q t${p.fond || 6}"><img src="${src(p.photos[0], true)}" alt="" width="72" height="84"><span><b>${esc(p.titre)}</b><span class="doux">${esc(p.maison)}</span></span></span></td><td>${esc(vd)} vers ${esc(ac)}</td><td>${v.litige ? `<b>Écart signalé</b><br><span class="doux">${esc(v.litige)}</span>` : ETAPES[v.etape].nom}<span class="avance" aria-hidden="true">${ETAPES.map((_, i) => `<i class="${i <= v.etape ? 'ok' : ''}"></i>`).join('')}</span></td><td class="n">${euros(v.prix)}</td><td>${v.litige ? '<button class="l" data-a="maintien">Vente maintenue</button> <button class="l" data-a="rembourse">Rembourser</button>' : '<button class="b vide petit" data-a="avance">Étape suivante</button>'}</td></tr>`; }).join('')}</tbody></table>` : '<div class="rien" style="margin-top:30px">Aucune vente en cours.</div>'}`;
  z.onclick = (ev) => {
    const b = ev.target.closest('[data-a]'); if (!b) return; const v = e().ventes.find((x) => x.id === b.closest('[data-id]').dataset.id), a = b.dataset.a;
    if (a === 'avance') { if (v.role === 'vendeur' && v.etape === 1) v.creneau ||= 'Horaire fixé par votre conseiller'; avance(v); } if (a === 'maintien') delete v.litige; if (a === 'rembourse') { v.clos = 'Acheteur remboursé'; delete v.litige; piece(v.piece).statut = 'retiree'; }
    garde(); affiche(); dit('Suivi mis à jour chez les deux membres.');
  };
}

const VUES = { demandes, pieces, ventes };
const route = () => { const [r, ...x] = location.hash.slice(1).split('-'); return VUES[r] ? [r, x.join('-')] : ['demandes', '']; };
function onglets() {
  const [r] = route(), puce = (q) => (q() ? `<span class="puce" aria-label="${q()} à traiter">${q()}</span>` : '');
  $('#onglets').innerHTML = Object.entries(ONGLETS).map(([k, [n, q]]) => `<a href="#${k}" ${k === r ? 'aria-current="page"' : ''}>${n}${puce(q)}</a>`).join('');
  $('#bas').innerHTML = Object.entries(ONGLETS).map(([k, [, q, i, court]]) => `<a href="#${k}" ${k === r ? 'aria-current="page"' : ''}>${icone(i)}<span>${court}</span>${puce(q)}</a>`).join('');
}
function affiche() { const [r, a] = route(), v = $('#vue'), n = v.cloneNode(false); v.replaceWith(n); VUES[r](n, a); onglets(); document.title = `${ONGLETS[r][0]}, bureau Dévolu`; }
let avant = route()[0];
addEventListener('hashchange', () => { $$('dialog[open]').forEach((d) => d.close()); const [r] = route(); affiche(); if (r !== avant || innerWidth < 1001) scrollTo({ top: 0, behavior: 'instant' }); avant = r; $('#vue').focus({ preventScroll: true }); });
affiche();

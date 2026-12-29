// Bureau : invitations, personnes à valider, pièces à vérifier, ventes en cours. C'est l'écran du propriétaire.
import { etat, garde, code, lien, prepareCompte, piece, avance } from '../js/magasin.js';
import { avis, CONSEILS, SEUILS, PORTES, GRILLES, CONTROLES, sommeGrille, CATEGORIES, ETATS, documents, indiceProvenance, euros, commission, vigilance, ETAPES, TARIF, manqueCoordonnees, etatCode } from '../js/regles.js';
import { $, $$, affichage, esc, src, dateC, depuis, dit, fenetre, icone, s } from '../js/commun.js';
import { enHaut, pastille } from '../js/fluide.js';
import { barre, fond } from '../js/vues.js';

affichage();
const e = etat, nom = (c) => `${c.prenom} ${c.nom}`;
const attente = () => e().candidatures.filter((c) => ['attente', 'entretien', 'liste'].includes(c.statut));
const aLire = () => e().pieces.filter((p) => p.statut === 'verification');
const enRoute = () => e().ventes.filter((v) => v.etape < 5 && !v.clos && piece(v.piece));
const ONGLETS = { demandes: ['Personnes à valider', () => attente().length, 'compte', 'Personnes'], invitations: ['Invitations', () => 0, 'plus', 'Invitations'], pieces: ['Pièces à vérifier', () => aLire().length, 'photo', 'Pièces'], ventes: ['Ventes en cours', () => enRoute().length, 'camion', 'Ventes'] };
const STATUT = { entretien: 'Appel proposé', liste: 'Sur liste d’attente', admis: 'Admise', refus: 'Refusée' };
const note = (c) => avis({ ...c, notes: Object.fromEntries(Object.keys(GRILLES).map((k) => [k, sommeGrille(c.grille?.[k])])) });

/* ─── Demandes d'accès ─── */
function demandes(z, choisi) {
  const l = e().candidatures, vives = attente(), closes = l.filter((c) => !vives.includes(c)), c = l.find((x) => x.id === choisi) || vives[0] || closes[0];
  const ligne = (x) => { const a = note(x); return `<li><a href="#demandes-${x.id}" ${x === c ? 'aria-current="true"' : ''}><span class="note">${a.total}</span><span><b>${esc(nom(x))}</b><small>${esc(x.ville)}, ${depuis(x.date)}</small><small>${STATUT[x.statut] || CONSEILS[a.conseil].nom}</small></span></a></li>`; };
  z.innerHTML = `<div class="page"><h1>Personnes à valider</h1><p>${vives.length ? `${s(vives.length, 'personne')}, toutes invitées par un membre. La note sur 100 aide à décider, la décision reste la vôtre.` : 'Personne n’attend. Les demandes viennent des liens envoyés par vos membres.'}</p></div>
<div class="partage ${choisi ? 'ouvert' : ''}"><div class="dossiers verre"><ul>${vives.map(ligne).join('')}</ul>${closes.length ? `<h2 style="font-size:20px;margin:28px 0 6px">Déjà traitées</h2><ul>${closes.map(ligne).join('')}</ul>` : ''}</div><div class="detail">${c ? `<div class="verre">${dossier(c)}</div>` : ''}</div></div>`;
  if (c) branche(z, c);
}
const fichiers = (p) => { const l = documents(p.categorie).filter((d) => p.fichiers?.[d.id]); return l.length ? `<div class="rang" style="margin-top:12px">${l.map((d) => `<img src="${p.fichiers[d.id]}" alt="${d.nom}, zones masquées par la personne" style="height:170px;width:auto">`).join('')}</div>` : ''; };

function dossier(c) {
  const a = note(c), k = CONSEILS[a.conseil], p = c.piece, clos = ['admis', 'refus'].includes(c.statut), i = indiceProvenance(p.categorie, p.docs), pris = documents(p.categorie).filter((d) => p.docs.includes(d.id)).map((d) => d.nom.split(',')[0].toLowerCase());
  const auto = {
    parrainage: c.parrains.length ? `<ul class="notes">${c.parrains.map((x, n) => `<li><span>${esc(x.nom)}${x.lien ? `<small>${esc(x.lien)}</small>` : ''}</span><label class="coche"><input type="checkbox" data-parrain="${n}" ${x.confirme ? 'checked' : ''} ${clos ? 'disabled' : ''}><span>Confirme connaître cette personne</span></label></li>`).join('')}</ul>` : '<p class="doux" style="margin-top:6px">Aucun parrain. Un parrain confirmé vaut 22 points, deux valent 30.</p>',
    piece: `<div class="resume ${fond(p)}" style="margin:12px 0 0;${p.photos?.[0] ? '' : 'grid-template-columns:1fr'}">${p.photos?.[0] ? `<img src="${src(p.photos[0], true)}" alt="">` : ''}<div><b>${esc(p.titre)}</b><span class="doux">${esc(p.maison)}, ${CATEGORIES[p.categorie].nom.toLowerCase()}</span><br>${i.mention} : ${pris.join(', ') || 'aucun papier'}.</div></div>${fichiers(p)}`,
  };
  const grille = (q) => `<ul class="notes">${GRILLES[q].map((g, n) => `<li><span>${g.question}<small>5 points : ${g.cinq}</small></span><span class="points" role="radiogroup" aria-label="${g.nom}, note sur 5">${[0, 1, 2, 3, 4, 5].map((v) => `<label><input type="radio" name="${q}${n}" data-g="${q}" data-n="${n}" value="${v}" ${(c.grille?.[q]?.[n] ?? -1) === v ? 'checked' : ''} ${clos ? 'disabled' : ''}>${v}</label>`).join('')}</span></li>`).join('')}</ul>`;
  return `<p class="retour-liste" style="margin-bottom:16px"><a class="l" href="#demandes">Toutes les demandes</a></p><h2 style="font-size:42px">${esc(nom(c))}</h2><p class="doux">${esc(c.ville)}, ${esc(c.pays)}. ${esc(c.souhait)}. Reçue ${depuis(c.date)}${c.ici ? ', depuis cet appareil' : ''}.</p>
${c.decision ? `<div class="encart" style="margin:18px 0 0"><p><b>${STATUT[c.statut]}</b> le ${dateC(c.decision.date)}.${c.decision.raison ? ` Raison notée : ${esc(c.decision.raison)}.` : ''}${c.code ? ` Code d’accès : <b>${c.code}</b>, utilisable une fois. <a href="../app/index.html">Essayer ce code</a>` : ''}</p></div>` : ''}
<p style="margin-top:16px;max-width:62ch">« ${esc(c.motif)} »</p>
<div class="score"><strong>${a.total}</strong><div><b>${k.nom}</b>. ${k.dit}<div class="regle" aria-hidden="true"><i style="width:${a.total}%"></i><span style="left:${SEUILS.entretien}%"><em>${SEUILS.entretien}, appeler</em></span><span style="left:${SEUILS.admis}%"><em>${SEUILS.admis}, admettre</em></span></div></div></div>
<h3>Vérifications obligatoires</h3><div class="verif">${PORTES.map((x) => `<label class="coche"><input type="checkbox" data-porte="${x.id}" ${c.portes[x.id] ? 'checked' : ''} ${clos ? 'disabled' : ''}><span>${x.nom}</span></label>`).join('')}</div>
${a.lignes.map((l) => `<section class="critere"><div><h3>${l.nom}</h3><span class="pt">${l.note} / ${l.max}</span></div>${auto[l.id] || `<p class="doux">${l.dit}</p>${grille(l.id)}`}</section>`).join('')}
<div class="decide">${clos ? `<button class="b vide petit" data-rouvre>Rouvrir la demande</button>${c.statut === 'refus' ? '<button class="l" data-efface>Effacer ce dossier</button>' : ''}` : `${[['admis', 'Admettre'], ['entretien', 'Proposer un appel'], ['liste', 'Mettre en attente'], ['refus', 'Refuser']].map(([q, n]) => `<button class="b petit ${({ admettre: 'admis', completer: 'admis', entretien: 'entretien', attente: 'liste' })[a.conseil] === q ? '' : 'vide'}" data-d="${q}" ${q === 'admis' && a.bloque.length ? 'disabled' : ''}>${n}</button>`).join('')}${a.bloque.length ? `<p class="aide" style="flex-basis:100%">Pour admettre, il manque : ${a.bloque.map((x) => x.nom.toLowerCase()).join(', ')}.</p>` : ''}`}</div>`;
}
const LETTRES = {
  admis: (c, x) => `Bonjour ${c.prenom},\n\nVotre demande est acceptée.\n\nVotre code d’entrée : ${x.code}\n${lien(x.code)}\n\nIl est personnel et sert une seule fois.\n\nPour toute question, votre conseiller vous répond du lundi au samedi, de 9 h à 19 h.\n\nDévolu`,
  entretien: (c) => `Bonjour ${c.prenom},\n\nNous avons lu votre demande et nous aimerions vous appeler un quart d’heure, au téléphone ou en visio. Gardez votre pièce près de vous.\n\nIndiquez-nous deux horaires qui vous conviennent cette semaine.\n\nDévolu`,
  liste: (c) => `Bonjour ${c.prenom},\n\nNous gardons votre demande. Il nous manque un élément pour l’accepter : la confirmation du membre qui vous invite, ou une pièce avec sa preuve d’achat.\n\nVous pouvez l’ajouter à tout moment. Sans nouvelle dans six mois, nous effacerons votre dossier.\n\nDévolu`,
  refus: (c) => `Bonjour ${c.prenom},\n\nNous ne pouvons pas accepter votre demande. La raison : [à écrire].\n\nVous pouvez demander qu’une autre personne relise votre dossier. Vos documents seront effacés dans six mois, ou tout de suite si vous le demandez.\n\nDévolu`,
};
const TITRE = { admis: 'Admettre', entretien: 'Proposer un appel à', liste: 'Mettre en attente', refus: 'Refuser' };

function branche(z, c) {
  const redis = (t) => { garde(); const y = scrollY; demandes(z, location.hash.includes('-') ? c.id : ''); enHaut(y); onglets(); if (t) dit(t); };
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
      if (q === 'admis') { c.code = x.code; e().suivant += 1; e().admissions.unshift({ code: x.code, numero: x.numero, prenom: c.prenom, nom: c.nom, tel: c.tel || '', courriel: c.courriel || '', ville: c.ville, candidature: c.id, date: new Date().toISOString() }); }
      const inv = e().invitations.find((i) => i.code === c.invitation); if (inv && ['admis', 'refus'].includes(q)) inv.statut = q === 'admis' ? 'membre' : 'refusee';
      d.close(); garde(); if (location.hash === `#demandes-${c.id}`) redis(); else location.hash = `#demandes-${c.id}`; dit(q === 'admis' ? `${c.prenom} est membre. Code : ${x.code}` : 'Décision enregistrée.'); if (q === 'admis') enHaut();
    };
  };
}

/* ─── Invitations : la seule façon d'entrer ─── */
const copie = async (t, ok) => { try { await navigator.clipboard.writeText(t); dit(ok); } catch { dit(t); } };
const MOT_INVITATION = (a) => `Bonjour ${a.prenom},\n\nVotre compte Dévolu est prêt. Ouvrez ce lien pour entrer :\n${lien(a.code)}\n\nVotre code : ${a.code}. Il est à votre nom, sert une seule fois et reste valable ${TARIF.validite} jours.\n\nDévolu`;
function invitations(z) {
  const l = e().admissions, m = e().invitations, S = { servi: 'Compte ouvert', annule: 'Annulé', expire: 'Expiré' }, M = { candidature: 'À valider', membre: 'Devenu membre', refusee: 'Refusé', bloque: 'Bloqué' };
  const saisie = (k, n, o) => `<div class="champ"><label for="${k}">${n}</label><input id="${k}" type="${o || 'text'}" maxlength="90" autocomplete="off"></div>`;
  z.innerHTML = `<div class="page"><h1>Invitations</h1><p>Personne ne s’inscrit seul. On entre avec un code créé ici, ou avec le lien d’un membre que vous validez ensuite.</p></div>
<div class="duo-c" style="margin-top:34px"><section class="verre"><h2 style="margin-bottom:20px">Créer un compte</h2><form class="pile" data-f novalidate><div class="deuxcol">${saisie('prenom', 'Prénom')}${saisie('nom', 'Nom')}</div>${saisie('tel', 'Téléphone', 'tel')}${saisie('courriel', 'Adresse électronique', 'email')}<p class="erreur" role="alert"></p><button class="b" style="justify-self:start">Créer son code</button><p class="aide">Démonstration : n’entrez pas de vraie personne. Le code marche sur cet appareil seulement.</p></form></section>
<div><section class="verre"><h2 style="margin-bottom:14px">Vos codes</h2><div class="lignes" id="codes">${l.map((a) => { const k = etatCode(a); return `<div data-code="${a.code}"><span><b>${esc(`${a.prenom} ${a.nom || ''}`)}</b><br><span class="doux">${a.code}, ${dateC(a.date)}${a.candidature ? ', invité par un membre' : ''}</span></span><span class="rang">${k === 'ouvert' ? '<button class="l" data-a="message">Envoyer</button><button class="l" data-a="annule">Annuler</button>' : `<span class="doux">${S[k]}</span>`}</span></div>`; }).join('') || '<p class="doux">Aucun code pour l’instant.</p>'}</div></section>
<section class="verre"><h2 style="margin-bottom:14px">Liens de vos membres</h2><div class="lignes" id="liens">${m.map((i) => `<div data-code="${i.code}"><span><b>${esc(i.pour)}</b><br><span class="doux">Par le membre ${esc(i.par || '0147')}, ${dateC(i.date)}</span></span>${i.statut === 'envoyee' ? '<button class="l" data-a="bloque">Bloquer</button>' : i.statut === 'candidature' ? '<a class="l" href="#demandes">À valider</a>' : `<span class="doux">${M[i.statut]}</span>`}</div>`).join('') || '<p class="doux">Aucun lien envoyé.</p>'}</div></section></div></div>`;
  const montre = (a) => { const d = fenetre(`Le code de ${a.prenom}`, `<p class="grandprix" style="margin:0 0 18px">${a.code}</p><div class="champ"><label for="mo">Message à lui envoyer</label><textarea id="mo" class="lettre">${esc(MOT_INVITATION(a))}</textarea></div><div class="rang" style="margin-top:20px"><button type="button" class="b" data-c="tout">Copier le message</button><button type="button" class="b vide" data-c="lien">Copier le lien</button></div>`); d.onclick = (ev) => { const q = ev.target.dataset?.c; if (q === 'tout') copie($('#mo', d).value, 'Message copié.'); if (q === 'lien') copie(lien(a.code), 'Lien copié.'); if (ev.target === d) d.close(); }; };
  $('[data-f]', z).onsubmit = (ev) => {
    ev.preventDefault(); const p = Object.fromEntries(['prenom', 'nom', 'tel', 'courriel'].map((k) => [k, $(`#${k}`, z).value])), ko = manqueCoordonnees(p);
    if (ko) { $('.erreur', z).textContent = ko[1]; return $(`#${ko[0]}`, z).focus(); }
    const a = prepareCompte(p); affiche(); montre(a);
  };
  z.onclick = (ev) => {
    const b = ev.target.closest('button[data-a]'); if (!b) return; const k = b.closest('[data-code]').dataset.code, a = l.find((x) => x.code === k), q = b.dataset.a;
    if (q === 'message') return montre(a);
    if (q === 'annule') a.annule = true; if (q === 'bloque') m.find((x) => x.code === k).statut = 'bloque';
    garde(); affiche(); dit(q === 'annule' ? 'Code annulé. Il ne fonctionne plus.' : 'Lien bloqué. Il ne fonctionne plus.');
  };
}

/* ─── Pièces à vérifier ─── */
function pieces(z) {
  const l = aLire();
  z.innerHTML = `<div class="page"><h1>Pièces à vérifier</h1><p>${l.length ? 'Une pièce est mise en vente quand les six points sont cochés.' : 'Aucune pièce à vérifier.'}</p></div>${l.length ? l.map((p) => { const v = p.controles || [], pris = documents(p.categorie).filter((d) => p.docs.includes(d.id)).map((d) => d.nom.split(',')[0].toLowerCase()); return `<article class="suivi sec ${fond(p)}" data-id="${p.id}"><div><div class="vue"><img src="${src(p.photos[0])}" alt="${esc(p.titre)}"></div>${p.photos.length > 1 ? `<div class="photos" style="margin-top:8px;grid-template-columns:repeat(3,1fr)">${p.photos.slice(1, 4).map((x, n) => `<div><img src="${src(x, true)}" alt="Vue ${n + 2}" loading="lazy"></div>`).join('')}</div>` : ''}</div>
<div class="verre"><h2>${esc(p.titre)}</h2><p class="doux">${esc(p.maison)}. Membre ${esc(p.vendeur.numero)}, reçue ${depuis(p.soumis)}.</p><dl class="faits" style="margin:18px 0 22px"><div><dt>Prix demandé</dt><dd>${euros(p.prix)}, dont ${euros(commission(p.prix).commission)} de commission</dd></div><div><dt>État</dt><dd>${ETATS[p.etat]?.nom || ''}. ${esc(p.defauts || 'Aucun défaut déclaré.')}</dd></div><div><dt>Matière</dt><dd>${esc(p.matiere || 'À compléter')}</dd></div><div><dt>Papiers</dt><dd>${pris.join(', ').replace(/^./, (x) => x.toUpperCase()) || 'Aucun'}</dd></div></dl>${fichiers(p)}${vigilance(p) ? '<p class="encart" style="margin-bottom:18px;padding:16px 20px">Au-dessus de 10 000 € : contrôle d’identité renforcé avant la mise en vente.</p>' : ''}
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
<div class="tabl verre" style="margin-top:clamp(14px,1.5vw,24px)"><table class="tab"><thead><tr><th>Pièce</th><th>Vendeur et acheteur</th><th>Étape</th><th class="n">Prix</th><th>Action</th></tr></thead><tbody>${l.map((v) => { const p = piece(v.piece), [vd, ac] = v.role === 'vendeur' ? [e().moi.numero, v.avec.numero] : [v.avec.numero, e().moi.numero]; return `<tr data-id="${v.id}"><td><span class="q ${fond(p)}"><img src="${src(p.photos[0], true)}" alt="" width="72" height="84"><span><b>${esc(p.titre)}</b><span class="doux">${esc(p.maison)}</span></span></span></td><td>${esc(vd)} vers ${esc(ac)}</td><td>${v.litige ? `<b>Écart signalé</b><br><span class="doux">${esc(v.litige)}</span>` : ETAPES[v.etape].nom}${barre(v)}</td><td class="n" data-n="Prix">${euros(v.prix)}</td><td>${v.litige ? '<button class="l" data-a="maintien">Vente maintenue</button> <button class="l" data-a="rembourse">Rembourser</button>' : '<button class="b vide petit" data-a="avance">Étape suivante</button>'}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="rien" style="margin-top:30px">Aucune vente en cours.</div>'}`;
  z.onclick = (ev) => {
    const b = ev.target.closest('[data-a]'); if (!b) return; const v = e().ventes.find((x) => x.id === b.closest('[data-id]').dataset.id), a = b.dataset.a;
    if (a === 'avance') { if (v.role === 'vendeur' && v.etape === 1) v.creneau ||= 'Horaire fixé par votre conseiller'; avance(v); } if (a === 'maintien') delete v.litige; if (a === 'rembourse') { v.clos = 'Acheteur remboursé'; delete v.litige; piece(v.piece).statut = 'retiree'; }
    garde(); affiche(); dit('Suivi mis à jour chez les deux membres.');
  };
}

const VUES = { demandes, invitations, pieces, ventes };
const route = () => { const [r, ...x] = location.hash.slice(1).split('-'); return VUES[r] ? [r, x.join('-')] : ['demandes', '']; };
function onglets() {
  const [r] = route(), puce = (q) => (q() ? `<span class="puce" aria-label="${q()} à traiter">${q()}</span>` : '');
  $('#onglets').innerHTML = Object.entries(ONGLETS).map(([k, [n, q]]) => `<a href="#${k}" ${k === r ? 'aria-current="page"' : ''}>${n}${puce(q)}</a>`).join('');
  $('#bas').innerHTML = Object.entries(ONGLETS).map(([k, [, q, i, court]]) => `<a href="#${k}" ${k === r ? 'aria-current="page"' : ''}>${icone(i)}<span>${court}</span>${puce(q)}</a>`).join('');
  pastille($('#onglets'), 'onglets'); pastille($('#bas'), 'bas');
}
function affiche() { const [r, a] = route(), v = $('#vue'), n = v.cloneNode(false); v.replaceWith(n); VUES[r](n, a); onglets(); document.title = `${ONGLETS[r][0]}, bureau Dévolu`; }
let avant = route()[0];
addEventListener('hashchange', () => { $$('dialog[open]').forEach((d) => d.close()); const [r] = route(); affiche(); if (r !== avant || innerWidth < 1001) enHaut(); avant = r; $('#vue').focus({ preventScroll: true }); });
affiche();

// Le bureau : candidatures, expertise, ventes et méthode. C'est l'écran de la personne qui tient le cercle.
import { sceau, mot, cachet } from '../js/sceau.js';
import { choix } from '../js/ambiance.js';
import { etat, garde, code, piece, avance } from '../js/magasin.js';
import { avis, CONSEILS, CRITERES, SEUILS, PORTES, GRILLES, CONTROLES, sommeGrille, TIROIRS, ETATS, ETAPES, documents, indiceProvenance, euros, commission, vigilance, TARIF } from '../js/regles.js';
import { $, $$, esc, src, dateC, depuis, dit, fenetre, lettres, maj1 } from '../js/commun.js';

$('#app').innerHTML = `<header class="tete-b"><a class="marque" href="../index.html" aria-label="Dévolu, retour au site"><span>${sceau({ grave: false })}</span><span>${mot({})}</span></a><p>Bureau du comité</p>${choix()}</header><nav class="onglets" id="onglets" aria-label="Bureau"></nav><main id="vue" tabindex="-1"></main>`;

const e = etat;
const attente = () => e().candidatures.filter((c) => ['attente', 'entretien', 'liste'].includes(c.statut));
const aLire = () => e().pieces.filter((p) => p.statut === 'expertise');
const enRoute = () => e().ventes.filter((v) => v.etape < 5 && !v.clos && piece(v.piece));
const ONGLETS = { candidatures: ['Candidatures', () => attente().length], expertise: ['Expertise', () => aLire().length], ventes: ['Ventes en cours', () => enRoute().length], methode: ['La méthode', () => 0] };

/** Les notes viennent de la grille ; le parrainage et la pièce se calculent seuls. */
const lu = (c) => ({ ...c, notes: Object.fromEntries(Object.keys(GRILLES).map((k) => [k, sommeGrille(c.grille?.[k])])) });
const nom = (c) => `${c.prenom} ${c.nom}`;
const STATUT = { attente: '', entretien: 'Entretien proposé', liste: 'Sur liste d’attente', admis: 'Admise', refus: 'Non retenue' };

function candidatures(z, choisi) {
  const l = e().candidatures, vives = attente(), closes = l.filter((c) => !vives.includes(c));
  const c = l.find((x) => x.id === choisi) || vives[0] || closes[0];
  const ligne = (x) => { const a = avis(lu(x)); return `<li><a href="#candidature-${x.id}" ${x === c ? 'aria-current="true"' : ''}><span class="cercle" style="--v:${a.total}">${a.total}</span><span><b>${esc(nom(x))}</b><small>${esc(x.ville)}, ${depuis(x.date)}<br>${STATUT[x.statut] || CONSEILS[a.conseil].nom}</small></span></a></li>`; };
  z.innerHTML = `<div class="partage ${choisi ? 'ouvert' : ''}"><div class="file"><h2 style="padding-top:0">À décider</h2>${vives.length ? `<ul>${vives.map(ligne).join('')}</ul>` : '<p class="doux" style="padding:0 12px">Aucun dossier en attente.</p>'}${closes.length ? `<h2>Décidées</h2><ul>${closes.map(ligne).join('')}</ul>` : ''}</div><div class="detail">${c ? dossier(c) : '<div class="vide"><p>Aucune candidature pour l’instant.</p></div>'}</div></div>`;
  if (c) branche(z, c);
}

function dossier(c) {
  const a = avis(lu(c)), k = CONSEILS[a.conseil], p = c.piece, i = indiceProvenance(p.categorie, p.docs), clos = ['admis', 'refus'].includes(c.statut);
  const auto = { parrainage: `<ul class="questions-n">${c.parrains.length ? c.parrains.map((x, n) => `<li><div>${esc(x.nom)}${x.lien ? `<small>${esc(x.lien)}</small>` : ''}</div><label class="coche" style="padding:0"><input type="checkbox" data-parrain="${n}" ${x.confirme ? 'checked' : ''} ${clos ? 'disabled' : ''}><span>A répondu « oui, je lui vendrais une pièce »</span></label></li>`).join('') : '<li><div>Personne ne répond encore de ce dossier.<small>Un parrain confirmé vaut 22 points, deux valent 30.</small></div></li>'}</ul>`,
    piece: `<ul class="questions-n"><li><div>${esc(p.maison)}, ${esc(p.titre)}<small>${TIROIRS[p.categorie].nom}. ${i.mention}, indice ${i.indice} sur 100. ${p.docs.length} élément${p.docs.length > 1 ? 's' : ''} : ${documents(p.categorie).filter((d) => p.docs.includes(d.id)).map((d) => d.nom.toLowerCase()).join(', ') || 'aucun'}.</small></div></li></ul>${docs(p)}` };
  const grille = (q) => `<ul class="questions-n">${GRILLES[q].map((g, n) => `<li><div><b>${g.nom}</b>. ${g.question}<small>5 points : ${g.cinq}</small></div><div class="points" role="radiogroup" aria-label="${g.nom}, note sur 5">${[0, 1, 2, 3, 4, 5].map((v) => `<label><input type="radio" name="${q}${n}" data-g="${q}" data-n="${n}" value="${v}" ${(c.grille?.[q]?.[n] ?? -1) === v ? 'checked' : ''} ${clos ? 'disabled' : ''}>${v}</label>`).join('')}</div></li>`).join('')}</ul>`;
  return `<a class="lien revenir" href="#candidatures">Tous les dossiers</a><div class="d-tete"><div>${cachet(nom(c))}</div><div><h1>${esc(nom(c))}</h1><p class="doux">${esc(c.ville)}, ${esc(c.pays)}. Veut ${c.souhait === 'les deux' ? 'acheter et vendre' : esc(c.souhait)}. Reçue ${depuis(c.date)}${c.ici ? ', depuis cet appareil' : ', dossier d’exemple'}.</p></div></div>
${c.decision ? `<div class="note" style="margin-bottom:22px"><b>${STATUT[c.statut]}${c.code ? `, code ${c.code}` : ''}</b>${dateC(c.decision.date)}. ${c.decision.raison ? `Hors barème : ${esc(c.decision.raison)}. ` : ''}${c.code ? `Le code ouvre l’espace membre une seule fois. <a href="../app/index.html">Essayer d’entrer</a>` : ''}</div>` : ''}
<p class="citation" style="margin-bottom:26px">« ${esc(c.motif)} »</p>
<div class="score"><div class="haut-s"><strong>${a.total}<small> sur 100</small></strong><div class="c"><b>${k.nom}</b><span class="doux">${k.dit}</span></div></div><div class="reglette" style="--v:${a.total}%"><span style="left:${SEUILS.entretien}%"><em><b>${SEUILS.entretien}</b>, on appelle</em></span><span style="left:${SEUILS.admis}%"><em><b>${SEUILS.admis}</b>, on admet</em></span></div></div>
<div class="bloc"><h2>Vérifications obligatoires</h2><div class="portes">${PORTES.map((x) => `<label class="coche"><input type="checkbox" data-porte="${x.id}" ${c.portes[x.id] ? 'checked' : ''} ${clos ? 'disabled' : ''}><span>${x.nom}</span></label>`).join('')}</div></div>
<div class="bloc"><h2 style="margin-bottom:0">Le barème</h2>${a.lignes.map((l) => `<section class="critere"><div class="t"><h3>${l.nom}</h3><p class="n">${l.note}<small> sur ${l.max}</small></p></div><p class="doux">${l.dit}</p>${auto[l.id] || grille(l.id)}</section>`).join('')}</div>
<div class="decide">${clos ? `<button class="bouton fin petit" data-rouvre>Rouvrir le dossier</button>${c.statut === 'refus' ? '<button class="lien" data-efface>Effacer ce dossier</button>' : ''}` : `${[['admis', 'Admettre'], ['entretien', 'Proposer un entretien'], ['liste', 'Liste d’attente'], ['refus', 'Décliner']].map(([q, n]) => `<button class="bouton petit ${({ admettre: 'admis', completer: 'admis', entretien: 'entretien', attente: 'liste' })[a.conseil] === q ? '' : 'fin'}" data-d="${q}" ${q === 'admis' && a.bloque.length ? 'disabled' : ''}>${n}</button>`).join('')}${a.bloque.length ? `<p class="aide" style="flex-basis:100%">Pour admettre, il manque : ${a.bloque.map((x) => x.nom.toLowerCase()).join(', ')}.</p>` : ''}`}</div>`;
}
const docs = (p) => { const l = documents(p.categorie).filter((d) => p.fichiers?.[d.id]); return l.length ? `<div class="docs-b" style="margin-top:12px">${l.map((d) => `<figure><img src="${p.fichiers[d.id]}" alt="${d.nom}, zones masquées par la personne">${d.nom}</figure>`).join('')}</div>` : ''; };

const LETTRES = {
  admis: (c, x) => `${c.prenom},\n\nLa porte vous est ouverte. Vous êtes le membre ${x.numero}.\n\nVotre code d’entrée : ${x.code}. Il sert une fois, et à vous seul.\n\nVos six premiers mois sont une période d’essai, pour vous comme pour nous. Déposez une première pièce quand vous le voulez, ou confiez-nous ce que vous cherchez.\n\nLe bureau`,
  entretien: (c) => `${c.prenom},\n\nVotre dossier nous intéresse et nous aimerions vous entendre. Comptez un quart d’heure, au téléphone ou en visio, avec votre pièce à portée de main.\n\nRépondez à ce message avec deux moments qui vous conviennent cette semaine.\n\nLe bureau`,
  liste: (c) => `${c.prenom},\n\nNous gardons votre dossier. Il lui manque un élément pour que nous puissions vous dire oui : un membre qui réponde de vous, ou une pièce avec sa preuve d’achat.\n\nVous pouvez le compléter à tout moment, votre place reste la même. Sans nouvelles dans six mois, nous l’effacerons.\n\nLe bureau`,
  refus: (c) => `${c.prenom},\n\nNous ne pouvons pas vous accueillir aujourd’hui. La raison : [à écrire, en une phrase vraie].\n\nVous pouvez demander qu’une autre personne du bureau relise votre dossier. Vos documents seront effacés dans six mois, ou tout de suite si vous le demandez.\n\nLe bureau`,
};
const VERBE = { admis: 'Admettre', entretien: 'Proposer un entretien à', liste: 'Mettre en attente', refus: 'Décliner' };

function branche(z, c) {
  const redis = (t) => { garde(); const y = scrollY; candidatures(z, c.id); scrollTo(0, y); onglets(); if (t) dit(t); };
  z.onchange = (ev) => {
    const t = ev.target, foc = t.name ? `[name="${t.name}"][value="${t.value}"]` : t.dataset.porte ? `[data-porte="${t.dataset.porte}"]` : `[data-parrain="${t.dataset.parrain}"]`;
    if (t.dataset.porte) c.portes[t.dataset.porte] = t.checked;
    if (t.dataset.parrain) c.parrains[t.dataset.parrain].confirme = t.checked;
    if (t.dataset.g) { c.grille ||= {}; (c.grille[t.dataset.g] ||= [])[t.dataset.n] = +t.value; }
    redis(); $(foc, z)?.focus({ preventScroll: true });
  };
  z.onclick = (ev) => {
    const b = ev.target.closest('button'); if (!b) return;
    if ('rouvre' in b.dataset) { e().admissions = e().admissions.filter((x) => x.code !== c.code); c.statut = 'attente'; delete c.decision; delete c.code; return redis('Dossier rouvert. Le code éventuel ne fonctionne plus.'); }
    if ('efface' in b.dataset) { e().candidatures.splice(e().candidatures.indexOf(c), 1); garde(); location.hash = '#candidatures'; affiche(); return dit('Dossier effacé.'); }
    if (!b.dataset.d) return;
    const q = b.dataset.d, x = { numero: String(e().suivant).padStart(4, '0'), code: code() }, total = avis(lu(c)).total, bas = q === 'admis' && total < SEUILS.admis;
    const d = fenetre(`${VERBE[q]} ${c.prenom}`, `<form class="pile" data-f novalidate><div class="champ"><label for="lt">La lettre</label><textarea id="lt" class="lettre">${esc(LETTRES[q](c, x))}</textarea>${q === 'refus' ? '<small>Écrivez la vraie raison : preuve absente, parrain non confirmé, réponse de l’entretien. Jamais l’origine, la fortune, la religion, la santé ou la vie privée.</small>' : ''}</div>${bas ? `<div class="champ"><label for="pq">Pourquoi passer outre le barème ?</label><input type="text" id="pq" maxlength="160"><small>${total} points sur 100. Votre raison reste au dossier : c’est elle qui vous protège si l’on vous demande des comptes.</small></div>` : ''}<p class="erreur" role="alert"></p><button class="bouton">${q === 'admis' ? 'Admettre et donner le code' : 'Enregistrer la décision'}</button><p class="aide">Démonstration : la lettre n’est envoyée à personne. La décision, elle, est gardée ici.</p></form>`, 'large');
    $('[data-f]', d).onsubmit = (f) => {
      f.preventDefault(); const t = $('#lt', d).value.trim();
      if (t.includes('[à écrire')) { $('.erreur', d).textContent = 'Remplacez la partie entre crochets par la raison.'; return; }
      if (bas && !$('#pq', d).value.trim()) { $('.erreur', d).textContent = 'Écrivez votre raison : elle reste au dossier.'; return; }
      c.statut = q; c.decision = { date: new Date().toISOString(), lettre: t, raison: $('#pq', d)?.value.trim() || '' };
      if (q === 'admis') { c.code = x.code; e().suivant += 1; e().admissions.push({ code: x.code, numero: x.numero, prenom: c.prenom, ville: c.ville, candidature: c.id, date: new Date().toISOString() }); }
      d.close(); redis(q === 'admis' ? `Bienvenue au membre ${x.numero}. Code d’entrée : ${x.code}` : 'Décision enregistrée.');
      if (q === 'admis') scrollTo({ top: 0, behavior: 'smooth' });
    };
  };
}

function expertise(z) {
  const l = aLire();
  z.innerHTML = `<div class="entete"><div><h1>Expertise</h1><p>Une pièce n’entre au cabinet qu’une fois ces six points cochés. L’expert la verra en main au moment de la vente.</p></div></div>${l.length ? `<div class="pieces-b">${l.map((p) => { const i = indiceProvenance(p.categorie, p.docs), v = p.controles || []; return `<article class="piece-b" data-id="${p.id}"><div class="galerie">${p.photos.slice(0, 4).map((x, n) => `<img src="${src(x, n > 0)}" alt="${n ? `Vue ${n + 1}` : esc(p.titre)}" loading="lazy">`).join('')}</div><div class="f-texte"><div><p class="doux">${esc(p.maison)}, ${TIROIRS[p.categorie].nom.toLowerCase()}. Membre ${esc(p.vendeur.numero)}, déposée ${depuis(p.soumis)}</p><h2>${esc(p.titre)}</h2></div>
<p><span class="f-prix" style="font-size:1.9rem">${euros(p.prix)}</span> <span class="doux">Commission ${euros(commission(p.prix).commission)}</span></p><p>${ETATS[p.etat]?.nom || ''}. ${esc(p.defauts || 'Aucun défaut déclaré.')}</p><p class="doux">${[p.matiere, p.couleur, p.annee, p.mesures].filter(Boolean).map(esc).join(', ')}</p>
<div><b>${i.mention}, indice ${i.indice} sur 100</b><p class="doux">${p.docs.length ? documents(p.categorie).filter((d) => p.docs.includes(d.id)).map((d) => d.nom).join(', ') : 'Aucun document'}</p>${docs(p)}</div>${vigilance(p) ? '<div class="note"><b>Plus de 10 000 €</b>Contrôle d’identité renforcé à faire avant l’entrée au cabinet.</div>' : ''}
<ul>${CONTROLES.map((t, n) => `<li><label class="coche"><input type="checkbox" data-c="${n}" ${v[n] ? 'checked' : ''}><span>${t}</span></label></li>`).join('')}</ul><div class="rang"><button class="bouton petit" data-a="cabinet" ${CONTROLES.every((_, n) => v[n]) ? '' : 'disabled'}>Faire entrer au cabinet</button><button class="bouton fin petit" data-a="completer">Poser une question</button><button class="lien" data-a="refusee">Refuser</button></div></div></article>`; }).join('')}</div>` : `<div class="vide"><div class="cachet-v">${cachet('loupe')}</div><p>Aucune pièce à relire. Déposez-en une depuis l’espace membre pour essayer.</p><a class="bouton petit" href="../app/index.html#deposer">Déposer une pièce</a></div>`}`;
  z.onchange = (ev) => { const n = ev.target.dataset.c; if (n === undefined) return; const p = piece(ev.target.closest('[data-id]').dataset.id); (p.controles ||= [])[n] = ev.target.checked; garde(); $(`[data-id="${p.id}"] [data-a=cabinet]`, z).disabled = !CONTROLES.every((_, k) => p.controles[k]); };
  z.onclick = (ev) => {
    const b = ev.target.closest('[data-a]'); if (!b) return; const p = piece(b.closest('[data-id]').dataset.id), a = b.dataset.a;
    const fin = (t) => { garde(); affiche(); dit(t); };
    if (a === 'cabinet') { p.statut = 'cabinet'; p.publie = p.expertise = new Date().toISOString(); return fin(`${p.titre} est au cabinet.`); }
    const d = fenetre(a === 'refusee' ? 'Refuser la pièce' : 'Poser une question', '<form class="pile" data-f novalidate><div class="champ"><label for="mo">Ce que le membre lira</label><textarea id="mo" maxlength="300"></textarea></div><button class="bouton">Envoyer</button></form>');
    $('[data-f]', d).onsubmit = (f) => { f.preventDefault(); const t = $('#mo', d).value.trim(); if (!t) return $('#mo', d).focus(); p.statut = a; p.motif = t; delete p.controles; d.close(); fin(a === 'refusee' ? 'Pièce refusée, le membre est prévenu.' : 'Question envoyée au membre.'); };
  };
}

function ventes(z) {
  const l = enRoute();
  z.innerHTML = `<div class="entete"><div><h1>Ventes en cours</h1><p>${l.length ? `${euros(l.reduce((s, v) => s + v.prix, 0))} gardés en attente, dont ${euros(l.reduce((s, v) => s + commission(v.prix).commission, 0))} de commission à venir.` : 'Rien en route.'}</p></div></div>${l.length ? `<ul class="registre">${l.map((v) => { const p = piece(v.piece), [vd, ac] = v.role === 'vendeur' ? [e().moi.numero, v.avec.numero] : [v.avec.numero, e().moi.numero]; return `<li class="ligne-v" data-id="${v.id}"><img class="mini" src="${src(p.photos[0] || 'sac', true)}" alt="" width="60" height="75"><span><b>${esc(p.titre)}</b><br><span class="doux">De ${esc(vd)} à ${esc(ac)}</span></span><span class="prix">${euros(v.prix)}</span><span class="crans" style="flex-wrap:wrap"><ol class="etapes" aria-hidden="true">${ETAPES.map((_, i) => `<li class="${i <= v.etape ? 'fait' : ''}"></li>`).join('')}</ol>${v.litige ? `<b class="erreur">Écart signalé</b> « ${esc(v.litige)} » <button class="lien" data-a="rembourse">Rembourser l’acheteur</button><button class="lien" data-a="maintien">Écart non confirmé</button>` : `${ETAPES[v.etape].nom}. <button class="lien" data-a="avance">Marquer « ${ETAPES[v.etape + 1].nom.toLowerCase()} »</button>`}</span></li>`; }).join('')}</ul>` : `<div class="vide"><div class="cachet-v">${cachet('route')}</div><p>Aucune vente en cours.</p></div>`}`;
  z.onclick = (ev) => {
    const b = ev.target.closest('[data-a]'); if (!b) return; const v = e().ventes.find((x) => x.id === b.closest('[data-id]').dataset.id);
    if (b.dataset.a === 'avance') avance(v);
    if (b.dataset.a === 'maintien') delete v.litige;
    if (b.dataset.a === 'rembourse') { v.clos = 'Acheteur remboursé'; delete v.litige; piece(v.piece).statut = 'retiree'; }
    garde(); affiche(); dit('Suivi mis à jour des deux côtés.');
  };
}

function methode(z) {
  z.innerHTML = `<div class="entete"><div><h1>La méthode</h1><p>Le bouche-à-oreille amène les bonnes personnes. Le barème évite que l’on choisisse à la tête.</p></div></div><div class="methode">
<ol class="portee"><li><h3>D’abord, trente personnes que vous connaissez</h3><p>Vous les appelez une par une. Chacune apporte deux pièces : le cabinet ouvre avec soixante pièces, pas une vitrine vide. Première année offerte.</p></li><li><h3>Puis leurs invités</h3><p>${maj1(lettres(TARIF.invitations, true))} invitations par membre et par an. Celui qui invite répond de son invité pendant six mois : si l’un triche, on en parle aux deux.</p></li><li><h3>Enfin, ceux qui frappent à la porte</h3><p>La candidature en ligne, pour qui ne connaît personne. Mêmes questions, même barème, et vous n’ouvrez que lorsque le cabinet peut les accueillir.</p></li></ol>
<section><h2 style="margin-bottom:12px">Ce qui compte</h2><table class="table-m"><thead><tr><th>Critère</th><th class="g">Ce que l’on regarde</th><th class="d">Points</th></tr></thead><tbody>${CRITERES.map((k) => `<tr><th>${k.nom}</th><td class="g">${{ parrainage: 'Un parrain confirmé vaut 22 points, deux valent 30.', piece: 'L’indice de provenance de la pièce présentée, ramené sur 30.', entretien: GRILLES.entretien.map((g) => g.nom).join(', ') + '. Cinq questions, de 0 à 5.', intention: GRILLES.intention.map((g) => g.nom).join(', ') + '. Trois questions, de 0 à 5.' }[k.id]}</td><td class="d">${k.max}</td></tr>`).join('')}</tbody></table><p style="margin-top:18px">À partir de ${SEUILS.admis}, on admet. Entre ${SEUILS.entretien} et ${SEUILS.admis - 1}, on appelle. En dessous, on garde en attente. Et quatre vérifications ne se négocient pas : ${PORTES.map((p) => p.nom.toLowerCase()).join(', ')}.</p></section>
<section><h2 style="margin-bottom:12px">Ce qu’on ne demande jamais</h2><p style="max-width:66ch">Le salaire, le patrimoine, un relevé de compte, l’origine, la religion, la santé ou la situation de famille. En France, écarter quelqu’un pour sa situation économique peut être jugé discriminatoire. Une pièce à soi avec son ticket de caisse en dit autant, sans la question.</p></section>
<section><h2 style="margin-bottom:12px">Et si quelqu’un déçoit</h2><p style="max-width:66ch">Un premier manquement à la charte : un appel. Un second, dans l’année : le compte est suspendu et le parrain perd ses invitations de l’année. Une contrefaçon : sortie immédiate, et la pièce est retirée.</p></section></div>`;
}

const VUES = { candidatures, candidature: candidatures, expertise, ventes, methode };
const route = () => { const [r, ...x] = location.hash.slice(1).split('-'); return VUES[r] ? [r, x.join('-')] : ['candidatures', '']; };
function onglets() { const [r] = route(); $('#onglets').innerHTML = Object.entries(ONGLETS).map(([k, [n, q]]) => `<a href="#${k}" ${k === r || (k === 'candidatures' && r === 'candidature') ? 'aria-current="page"' : ''}>${n}${q() ? `<span class="puce" aria-label="${q()} en attente">${q()}</span>` : ''}</a>`).join(''); const c = $('#onglets [aria-current]'); if (c) $('#onglets').scrollLeft = c.offsetLeft - 18; }
function affiche() {
  const [r, a] = route(), n = document.createElement('main'); n.id = 'vue'; n.tabIndex = -1; $('#vue').replaceWith(n);
  VUES[r](n, a); onglets(); document.title = `${ONGLETS[r === 'candidature' ? 'candidatures' : r][0]} · Bureau Dévolu`;
}
addEventListener('hashchange', () => { $$('dialog[open]').forEach((d) => d.close()); if (location.hash === '#vue') return; const y = scrollY; affiche(); if (route()[0] !== 'candidature' || innerWidth < 1040) scrollTo(0, 0); else scrollTo(0, Math.min(y, 0)); $('#vue').focus({ preventScroll: true }); });
affiche();

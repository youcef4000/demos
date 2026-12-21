// Les écrans. Chaque fonction reçoit des données prêtes et renvoie du HTML ; tout texte saisi passe par e().
import { t, langue } from './textes.js';
import { icone } from './icones.js';
import { FAMILLES, METIERS, nomMetier, iconeMetier, trouverMetiers, phraseMetier } from './metiers.js';
import { WILAYAS, nomWilaya, lieux } from './wilayas.js';
import { etat, jourIso } from './etat.js';
import { source } from './source.js';
import { afficherTel } from './moteur.js';
import { lienCarte } from './carte.js';
import { e, prenom, metiersDe, lieuDe, dateCourte, etiquetteExemple, dispo, fil, phraseLien, estRecommande, nomCommun, contactDe, bouton, vide, choix, barres } from './ui.js';

const L = () => langue();
export const POINTS = ['travaille', 'propre', 'ponctuel', 'honnete', 'prix'];
const tete = (titre, retour = '', droite = '') => `<header class="barre-titre">${retour === '<' ? `<button type="button" class="rond" data-a="retour" aria-label="${t('retour')}">${icone('arrow-left', 'miroir')}</button>` : retour ? `<a class="rond" href="${retour}" aria-label="${t('retour')}">${icone('arrow-left', 'miroir')}</a>` : ''}<h1>${titre}</h1>${droite}</header>`;
const optionsMetier = (v) => FAMILLES.map(([f, fr, ar]) => `<optgroup label="${L() === 'ar' ? ar : fr}">${METIERS.filter((m) => m.famille === f).map((m) => `<option value="${m.id}" ${m.id === v ? 'selected' : ''}>${nomMetier(m.id, L())}</option>`).join('')}</optgroup>`).join('');
export const optionsWilaya = (v) => WILAYAS.map((w) => `<option value="${w.n}" ${w.n === Number(v) ? 'selected' : ''}>${String(w.n).padStart(2, '0')} ${nomWilaya(w.n, L())}</option>`).join('');
const listeLieux = (w) => `<datalist id="lieux">${lieux(w).map((c) => `<option value="${e(c)}">`).join('')}</datalist>`;

// ── Entrée ─────────────────────────────────────────────────────────────────────────────
export function entree() {
  return `<div class="entree"><div class="entree-haut"><img src="../img/logo-blanc.svg" alt="Référini" width="190" height="69">
    <button type="button" class="langue" data-a="langue" lang="${L() === 'ar' ? 'fr' : 'ar'}">${L() === 'ar' ? 'Français' : 'العربية'}</button></div>
    <form data-f="entrer"><h1>${t('bienvenue')}</h1>
    <div class="roles">${[['recrute', 'search'], ['cherche', 'user-check']].map(([r, i]) => `<label><input type="radio" name="role" value="${r}" ${etat.role === r ? 'checked' : ''}><span>${icone(i)}<b>${t(`role_${r}`)}</b><small>${t(`role_${r}_d`)}</small></span></label>`).join('')}</div>
    <label class="champ"><span>${t('ou_etes_vous')}</span><select name="wilaya">${optionsWilaya(etat.moi.wilaya)}</select></label>
    <button class="b b1 large">${t('entrer')}</button>
    ${source.distante ? '' : `<p class="petit">${t('note_demo')}</p>`}</form></div>`;
}
export function connexion({ tel = '', etape = 'tel' } = {}) {
  return `<div class="entree"><div class="entree-haut"><img src="../img/logo-blanc.svg" alt="Référini" width="190" height="69"></div>
  ${etape === 'tel' ? `<form data-f="cx-tel"><label class="champ"><span>${t('cx_tel')}</span><input name="tel" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" placeholder="0550 12 34 56" value="${e(tel)}" required></label><p class="petit">${t('cx_tel_d')}</p>
    <label class="case"><input type="checkbox" name="accord"><span>${t('accord')} <a href="../${L() === 'ar' ? 'ar/' : ''}confidentialite.html" target="_blank" rel="noopener">${t('regles')}</a></span></label><button class="b b1 large">${t('recevoir_code')}</button></form>`
    : `<form data-f="cx-code" data-tel="${e(tel)}"><label class="champ"><span>${t('cx_code')}</span><input name="code" inputmode="numeric" autocomplete="one-time-code" dir="ltr" maxlength="6" pattern="[0-9]{6}" required></label><p class="petit">${t('cx_code_d', { t: `<bdi>${e(afficherTel(tel))}</bdi>` })}</p><button class="b b1 large">${t('valider')}</button></form>`}</div>`;
}

// ── Trouver ────────────────────────────────────────────────────────────────────────────
const tuile = (m, n) => `<a class="tuile" href="#/m/${m.id}">${icone(m.icone)}<b>${nomMetier(m.id, L())}</b><small>${n || '·'}</small></a>`;
export function suggestions(q) {
  const l = trouverMetiers(q, 6);
  return `${l.map((m) => `<a href="#/m/${m.id}">${icone(m.icone)}<span>${nomMetier(m.id, L())}</span>${icone('chevron-right', 'miroir')}</a>`).join('')}
    ${l.length ? '' : `<p>${t('aucun_metier')}</p>`}<a class="libre" href="#/demande/nouvelle?libre=${encodeURIComponent(q.trim().slice(0, 32))}">${icone('send')}<span>${t('metier_libre', { q: e(q.trim().slice(0, 32)) })}</span></a>`;
}
export function trouver({ parMetier, total, avenir }) {
  return `<section class="bleu"><div class="marque"><img src="../img/logo-blanc.svg" alt="Référini" width="116" height="42"><button type="button" class="langue" data-a="langue" lang="${L() === 'ar' ? 'fr' : 'ar'}">${L() === 'ar' ? 'Français' : 'العربية'}</button></div><h1>${t('besoin_titre')}</h1>
    <form class="cherche" data-f="chercher" role="search"><label>${icone('search')}<input id="q" name="q" type="search" autocomplete="off" enterkeyhint="search" placeholder="${t('besoin_ph')}" aria-label="${t('besoin_titre')}"></label></form>
    <div id="suggestions" class="suggestions" hidden></div>
    <button type="button" class="ou" data-a="wilaya">${icone('map-pin')}<span>${t('et_autour', { w: nomWilaya(etat.moi.wilaya, L()) })}</span><u>${t('changer')}</u></button></section>
    <p class="portee">${total ? t('portee', { n: total }) : t('portee_zero')} <a href="#/reseau">${t('nav_reseau')}</a></p>
    ${avenir.length ? `<section class="bloc"><h2>${t('a_venir')}</h2><ul class="lignes">${avenir.slice(0, 2).map(ligneTravail).join('')}</ul></section>` : ''}
    <section class="bloc"><h2>${t('par_metier')}</h2>${FAMILLES.map(([f, fr, ar]) => `<h3>${L() === 'ar' ? ar : fr}</h3><div class="tuiles">${METIERS.filter((m) => m.famille === f).map((m) => tuile(m, parMetier[m.id])).join('')}</div>`).join('')}</section>`;
}

export function cartePersonne(p, actions = true) {
  const c = p.lien.communs[0];
  return `<li class="personne"><a class="corps-p" href="#/p/${encodeURIComponent(p.id)}"><span class="l1"><b>${e(p.nom)}</b>${dispo(p)}</span><span class="l2">${e(metiersDe(p))} · ${e(lieuDe(p))}</span>${fil(p)}<span class="l3 ${estRecommande(p) ? 'ok' : ''}">${estRecommande(p) ? icone('badge-check') : ''}<span>${phraseLien(p)}</span>${etiquetteExemple(p)}</span></a>
  ${actions ? `<div class="gestes">${p.joindre === 'contact' && c ? bouton(t('passer_par', { c: e(nomCommun(c)) }), 'passer', { classe: 'b1', ico: 'user-round', data: { id: p.id, cle: c.cle } }) : bouton(t('appeler'), 'appeler', { classe: 'b1', ico: 'phone', data: { id: p.id } })}
    ${c && c.cle && p.joindre !== 'contact' && !estRecommande(p) ? bouton(t('demander_avis', { c: e(nomCommun(c)) }), 'avis', { ico: 'message-circle', data: { id: p.id, cle: c.cle } }) : `<a class="b b2" href="#/p/${encodeURIComponent(p.id)}">${t('voir_fiche')}</a>`}</div>` : ''}</li>`;
}
export function resultats({ metier, liste, filtres }) {
  const passe = (p) => (!filtres.dispo || p.dispo === 'oui') && (!filtres.avis || estRecommande(p)) && (!filtres.wilaya || Number(p.wilaya) === Number(etat.moi.wilaya));
  const vus = liste.filter(passe), pres = vus.filter((p) => p.lien.degre <= 2), loin = vus.filter((p) => p.lien.degre === 3);
  const publier = `<a class="b b1" href="#/demande/nouvelle?m=${encodeURIComponent(metier)}">${icone('send')}<span>${t('publier_demande')}</span></a>`;
  if (!liste.length) return tete(nomMetier(metier, L()), '#/') + vide(t('aucun_titre'), t('aucun_texte'), publier);
  return `${tete(nomMetier(metier, L()), '#/')}
    <div class="filtres">${[['dispo', 'f_dispo'], ['avis', 'f_avis'], ['wilaya', 'f_wilaya']].map(([k, l]) => `<button type="button" data-a="filtre" data-k="${k}" aria-pressed="${!!filtres[k]}">${filtres[k] ? icone('check') : ''}${t(l)}</button>`).join('')}</div>
    ${vus.length ? '' : `<div class="vide court"><p>${t('aucun_filtre')}</p>${bouton(t('retirer_filtres'), 'sans-filtre')}</div>`}
    ${pres.length ? `<p class="compte">${t('resultats', { n: pres.length })}</p><ul class="personnes">${pres.map((p) => cartePersonne(p)).join('')}</ul>` : ''}
    ${loin.length ? `<section class="bloc"><h2>${t('plus_loin')}</h2><p class="aide">${t('plus_loin_d')}</p><ul class="personnes">${loin.map((p) => cartePersonne(p, false)).join('')}</ul></section>` : ''}
    <div class="appel"><p>${t('faire_passer')}</p>${publier}</div>`;
}

// ── Fiche ──────────────────────────────────────────────────────────────────────────────
export const listePoints = (points) => `<ul class="points">${POINTS.filter((k) => points.includes(k)).map((k) => `<li>${icone('check')}${t(`pt_${k}`)}</li>`).join('')}</ul>`;
export function fiche(p) {
  const communs = p.lien.communs, viaContact = p.joindre === 'contact' && communs[0], dedans = etat.equipe.some((x) => x.id === p.id), pont = p.lien.degre === 3;
  return `${tete(e(p.nom), '<', dispo(p))}
    <div class="fiche"><p class="l2">${e(metiersDe(p))} · ${e(lieuDe(p))}</p>
    <p class="faits">${p.experience ? `<span>${icone('briefcase')}${t('experience', { n: p.experience })}</span>` : ''}${p.deplacement ? `<span>${icone('map-pin')}${t('se_deplace')}</span>` : ''}${etiquetteExemple(p)}</p>
    <section class="bloc"><h2>${t('relies')}</h2>
      ${p.lien.degre === 1 ? `<div class="maillon">${fil({ ...p, lien: { ...p.lien, communs: [] } })}<p>${t('dans_repertoire')}</p></div>` : ''}
      ${pont ? `<div class="maillon">${fil(p)}<p>${t('connait_qqn', { c: e(nomCommun({ cle: p.lien.pont })), p: e(prenom(p)) })}</p>${bouton(t('demander_avis', { c: e(nomCommun({ cle: p.lien.pont })) }), 'avis', { ico: 'message-circle', data: { id: p.id, cle: p.lien.pont } })}</div>` : ''}
      ${communs.map((c) => {
    const nom = e(nomCommun(c)), demande = etat.questions[`${p.id}|${c.cle}`];
    return `<div class="maillon">${fil(p, c)}${c.avis ? `<p class="ok">${icone('badge-check')}${t('dit', { c: nom })}</p>${listePoints(c.avis.points)}` : `<p>${t('pas_encore_dit', { c: nom })}</p>`}
        ${c.avis || !c.cle ? '' : demande === 'attente' ? `<p class="attente">${icone('clock')}${t('avis_demande_a', { c: nom })}</p>` : bouton(t('demander_avis', { c: nom }), 'avis', { ico: 'message-circle', data: { id: p.id, cle: c.cle } })}</div>`;
  }).join('')}</section>
    ${viaContact ? `<p class="encart">${icone('lock')}<span>${t('prefere_contact', { p: e(prenom(p)) })}</span></p>` : ''}
    <div class="empile">${bouton(t('confier'), 'confier', { ico: 'calendar-days', data: { id: p.id } })}
      ${dedans ? `<p class="attente ok">${icone('check')}${t('garde')}</p>` : bouton(t('garder'), 'garder', { ico: 'user-plus', data: { id: p.id } })}
      ${p.carte ? bouton(t('je_le_recommande'), 'recommander-carte', { ico: 'badge-check', data: { id: p.id } }) : ''}
      <button type="button" class="discret" data-a="signaler" data-id="${e(p.id)}">${t('signaler')}</button></div>
    </div>${pont ? '' : `<div class="pied">${viaContact ? bouton(t('passer_par', { c: e(nomCommun(communs[0])) }), 'passer', { classe: 'b1', ico: 'user-round', data: { id: p.id, cle: communs[0].cle } })
    : `${bouton(t('appeler'), 'appeler', { classe: 'b1', ico: 'phone', data: { id: p.id } })}${bouton(t('whatsapp'), 'ecrire', { classe: 'b3', ico: 'message-circle', data: { id: p.id } })}`}</div>`}`;
}

// ── Demandes ───────────────────────────────────────────────────────────────────────────
const resumeDemande = (d) => `<b>${d.nombre > 1 || L() === 'ar' ? t('cherche_n', { n: d.nombre, m: e(nomMetier(d.metier, L())) }) : t('cherche_n', { n: 1, m: e(nomMetier(d.metier, L())) })}</b><span class="l2">${e(lieuDe(d))} · ${t(d.quand)} · ${t(d.forme)}</span>`;
export const demandeRecue = (d) => `<li class="demande">${resumeDemande(d)}<span class="l2">${d.via && d.via !== d.de ? t('de_via', { d: e(d.de), c: `<b class="brique">${e(d.via)}</b>` }) : `<b class="brique">${e(d.de)}</b>`}</span>${d.paie || d.note ? `<p>${e([d.paie, d.note].filter(Boolean).join(' · '))}</p>` : ''}${etiquetteExemple(d)}
  ${d.repondu ? `<p class="attente ok">${icone('check')}${t('reponse_envoyee')}</p>` : `<div class="gestes">${bouton(t('interesse'), 'interesse', { classe: 'b1', data: { id: d.id } })}${bouton(t('connais_qqn'), 'referer', { ico: 'user-plus', data: { id: d.id } })}</div>`}</li>`;
export function demandes({ onglet, recues, miennes }) {
  return `${tete(t('demandes_t'), '', `<a class="b b1 petit-b" href="#/demande/nouvelle">${icone('plus')}<span>${t('nouvelle_demande')}</span></a>`)}
    <div class="onglets" role="tablist">${['recues', 'publiees'].map((o) => `<a role="tab" aria-selected="${o === onglet}" href="#/demandes/${o}">${t(o)}</a>`).join('')}</div>
    ${onglet === 'recues' ? (recues.length ? `<p class="aide">${t('recues_d')}</p><ul class="demandes">${recues.map(demandeRecue).join('')}</ul>` : vide(t('aucune_recue'), t('recues_d')))
    : miennes.length ? `<ul class="demandes">${miennes.map((d) => `<li class="demande"><a href="#/demande/${e(d.id)}">${resumeDemande(d)}${d.cloturee ? `<span class="exemple">${t('cloturee')}</span>` : ''}${icone('chevron-right', 'miroir')}</a></li>`).join('')}</ul>`
      : vide(t('aucune_publiee'), t('aucune_publiee_d'))}`;
}
export function nouvelleDemande({ m = '', libre = '' }) {
  const q = (cle, corps) => `<fieldset><legend>${t(cle)}</legend>${corps}</fieldset>`;
  return `${tete(t('nouvelle_demande'), '<')}<form class="formulaire" data-f="demande">
    <label class="champ"><span>${t('q_metier')}</span>${libre ? `<input name="libre" maxlength="32" value="${e(libre)}" required>` : `<select name="metier">${optionsMetier(m)}</select>`}</label>
    ${q('q_nombre', choix('nombre', [1, 2, 3, 4, 5, 10].map((n) => [n, n === 10 ? '6+' : n]), 1, 'serre'))}
    ${q('q_quand', choix('quand', ['aujourdhui', 'demain', 'semaine', 'plustard'].map((k) => [k, t(k)]), 'semaine', 'deux'))}
    ${q('q_forme', choix('forme', ['journee', 'tache', 'contrat'].map((k) => [k, t(k)]), 'tache'))}
    <p class="encart" id="rappel-contrat" hidden>${icone('info')}<span>${t('rappel_contrat')}</span></p>
    <div class="duo"><label class="champ"><span>${t('wilaya')}</span><select name="wilaya">${optionsWilaya(etat.moi.wilaya)}</select></label>
    <label class="champ"><span>${t('commune')}</span><input name="commune" list="lieux" maxlength="40" value="${e(etat.moi.commune)}">${listeLieux(etat.moi.wilaya)}</label></div>
    <label class="champ"><span>${t('q_paie')}</span><input name="paie" maxlength="60" placeholder="${t('q_paie_ph')}"></label>
    <label class="champ"><span>${t('q_note')}</span><textarea name="note" rows="2" maxlength="200" placeholder="${t('q_note_ph')}"></textarea></label>
    <button class="b b1 large">${t('publier')}</button></form>`;
}
export function texteDemande(d) {
  const lieu = lieuDe(d);
  const a = t('cherche_msg', { n: d.nombre, m: d.nombre > 1 ? nomMetier(d.metier, L()).toLowerCase() : phraseMetier(d.metier, L()), l: lieu, q: t(d.quand).toLowerCase() });
  return [a, d.paie, d.note, t('cherche_msg2', { u: `${location.origin}${location.pathname}` })].filter(Boolean).join('\n');
}
export function maDemande(d, reponses) {
  return `${tete(t('publiees'), '#/demandes/publiees')}<div class="demande seule">${resumeDemande(d)}${d.paie ? `<span class="l2">${e(d.paie)}</span>` : ''}${d.note ? `<p>${e(d.note)}</p>` : ''}</div>
    ${d.cloturee ? `<p class="attente ok">${icone('check')}${t('cloturee')}</p>` : `<div class="empile">${bouton(t('partager_demande'), 'partager-demande', { classe: 'b3', ico: 'message-circle', data: { id: d.id } })}${bouton(t('cloturer'), 'cloturer', { ico: 'check', data: { id: d.id } })}</div>
    <section class="bloc"><h2>${t('personnes_referees')}</h2>${reponses.length ? `<ul class="personnes">${reponses.map((p) => cartePersonne(p)).join('')}</ul>` : `<p class="aide">${t('attente')}</p>`}</section>`}`;
}

// ── Réseau ─────────────────────────────────────────────────────────────────────────────
export function reseau({ contacts, portee, sollicitations }) {
  const parCle = new Map(portee.parContact);
  const tries = [...contacts].sort((a, b) => (parCle.get(b.cle) || 0) - (parCle.get(a.cle) || 0));
  const haut = tries.filter((c) => parCle.get(c.cle)).slice(0, 5).map((c) => ({ nom: e(c.court || c.nom), n: parCle.get(c.cle) }));
  const met = portee.parMetier.slice(0, 6).map(([m, n]) => ({ nom: e(nomMetier(m, L())), n }));
  return `${tete(t('reseau_t'), '', bouton(t('ajouter'), 'ajouter-contacts', { classe: 'b1 petit-b', ico: 'plus' }))}
    <p class="aide">${portee.total ? t('portee', { n: portee.total }) : t('portee_zero')}</p>
    ${sollicitations.length ? `<section class="bloc"><h2>${t('avis_attendus')}</h2><ul class="demandes">${sollicitations.map((s) => `<li class="demande"><p>${t('connaissez_vous', { c: `<b class="brique">${e(s.de)}</b>`, p: `<b>${e(s.personne.nom)}</b>`, m: e(metiersDe(s.personne)) })}</p>${etiquetteExemple(s)}<div class="gestes">${bouton(t('je_recommande'), 'soll-oui', { classe: 'b1', ico: 'badge-check', data: { id: s.id } })}${bouton(t('connais_pas'), 'soll-non', { data: { id: s.id } })}</div></li>`).join('')}</ul></section>` : ''}
    ${haut.length ? `<section class="bloc"><h2>${t('portes_t')}</h2><p class="aide">${t('portes_d')}</p>${barres(haut)}</section>` : ''}
    ${met.length ? `<section class="bloc"><h2>${t('metiers_t')}</h2><p class="aide">${t('metiers_d')}</p>${barres(met)}</section>` : ''}
    <section class="bloc"><h2>${t('mes_contacts')}</h2>${tries.length ? `<p class="aide">${t('n_contacts', { n: tries.length })}</p><ul class="lignes">${tries.map((c) => `<li><span class="nom-l"><b>${e(c.nom)}</b><small>${c.tel ? `<bdi>${e(afficherTel(c.tel))}</bdi>` : t('exemple')}</small></span>${parCle.get(c.cle) ? `<span class="porte">${t('ouvre', { n: parCle.get(c.cle) })}</span>` : ''}${c.exemple ? '' : `<button type="button" class="rond" data-a="oter-contact" data-id="${e(c.id)}" aria-label="${t('supprimer')} ${e(c.nom)}">${icone('trash-2')}</button>`}</li>`).join('')}</ul>` : `<p class="aide">${t('portee_zero')}</p>`}</section>`;
}
export const ajoutContacts = (picker) => `<p>${t('pourquoi_contacts')}</p><div class="empile">
  ${picker ? bouton(t('choisir_contacts'), 'picker', { classe: 'b1', ico: 'contact' }) : `<p class="aide">${t('sans_picker')}</p>`}
  <label class="b b2">${icone('file-up')}<span>${t('importer_vcf')}</span><input type="file" id="vcf" accept=".vcf,text/vcard,text/x-vcard" class="cache"></label></div>
  <form class="formulaire" data-f="contact"><h3>${t('saisir_contact')}</h3><div class="duo"><label class="champ"><span>${t('nom')}</span><input name="nom" maxlength="40" required></label><label class="champ"><span>${t('telephone')}</span><input name="tel" type="tel" inputmode="tel" dir="ltr" placeholder="0550 12 34 56" required></label></div><button class="b b2">${t('enregistrer')}</button></form>`;

// ── Équipe ─────────────────────────────────────────────────────────────────────────────
export function ligneTravail(w) {
  const m = etat.equipe.find((x) => x.id === w.pid), retard = w.date < jourIso();
  return `<li class="travail"><span class="nom-l"><b>${e(w.titre)}</b><small>${m ? e(m.nom) : ''} · <span class="${retard ? 'brique' : ''}">${retard ? `${t('en_retard')} · ` : ''}${dateCourte(w.date)}</span>${w.rythme ? ` · ${icone('repeat')}${t(`r_${w.rythme}`)}` : ''}</small></span>
    <span class="gestes">${bouton(t('rappeler'), 'rappel-travail', { ico: 'message-circle', data: { id: w.id } })}${bouton(t('termine'), 'terminer', { ico: 'check', data: { id: w.id } })}</span></li>`;
}
export function equipe({ avenir }) {
  if (!etat.equipe.length) return tete(t('equipe_t')) + vide(t('equipe_vide'), t('equipe_vide_d'), `<a class="b b1" href="#/">${icone('search')}<span>${t('besoin_titre')}</span></a>`);
  return `${tete(t('equipe_t'), '', etat.equipe.length > 1 ? bouton(t('demander_dispo'), 'qui-dispo', { classe: 'b2 petit-b', ico: 'message-circle' }) : '')}
    ${avenir.length ? `<section class="bloc"><h2>${t('a_venir')}</h2><ul class="lignes">${avenir.map(ligneTravail).join('')}</ul></section>` : ''}
    <ul class="personnes">${etat.equipe.map((m) => {
    const faits = etat.travaux.filter((w) => w.pid === m.id && w.fait), d = faits.map((w) => w.date).sort().at(-1);
    return `<li class="personne"><a class="corps-p" href="#/p/${encodeURIComponent(m.id)}"><span class="l1"><b>${e(m.nom)}</b>${faits.length ? `<span class="porte">${t('faits', { n: faits.length })}</span>` : ''}</span><span class="l2">${e(metiersDe(m))} · ${e(lieuDe(m))}</span><span class="l3"><span>${d ? t('dernier', { d: dateCourte(d) }) : t('jamais')}</span>${etiquetteExemple(m)}</span></a>
      <div class="gestes">${bouton(t('nouveau_travail'), 'confier', { classe: 'b1', ico: 'calendar-days', data: { id: m.id } })}${bouton(t('retirer'), 'retirer', { data: { id: m.id } })}</div></li>`;
  }).join('')}</ul>`;
}
export const formTravail = (m, w = {}) => `<form class="formulaire" data-f="travail" data-id="${e(m.id)}">
  <label class="champ"><span>${t('quel_travail')}</span><input name="titre" maxlength="60" required placeholder="${t('quel_travail_ph')}" value="${e(w.titre || '')}"></label>
  <label class="champ"><span>${t('date')}</span><input name="date" type="date" required value="${w.date || jourIso()}"></label>
  <fieldset><legend>${t('revient')}</legend>${choix('rythme', [['', t('r_non')], ['semaine', t('r_semaine')], ['mois', t('r_mois')], ['saison', t('r_saison')], ['an', t('r_an')]], '')}</fieldset>
  <button class="b b1 large">${t('enregistrer')}</button></form>`;
export const formPoints = (nomForm, data, bas = '') => `<p>${t('recommander_d')}</p><form class="formulaire" data-f="${nomForm}" ${Object.entries(data).map(([k, v]) => `data-${k}="${e(v)}"`).join(' ')}>
  <div class="cases">${POINTS.map((k) => `<label class="case"><input type="checkbox" name="pt" value="${k}"><span>${t(`pt_${k}`)}</span></label>`).join('')}</div>${bas}<button class="b b1 large">${t('envoyer')}</button></form>`;

// ── Accueil de la personne qui cherche du travail ──────────────────────────────────────
export function accueilCherche({ recues }) {
  const m = etat.moi, pret = m.nom && m.metiers.length, fin = new Date(m.dispoLe + 7 * 864e5), frais = m.dispo && fin > new Date();
  return `<section class="bleu"><div class="marque"><img src="../img/logo-blanc.svg" alt="Référini" width="116" height="42"><button type="button" class="langue" data-a="langue" lang="${L() === 'ar' ? 'fr' : 'ar'}">${L() === 'ar' ? 'Français' : 'العربية'}</button></div><h1>${m.nom ? t('cherche_titre_nom', { p: e(m.nom.split(' ')[0]) }) : t('cherche_titre')}</h1><p>${t('cherche_d')}</p>
    ${pret ? bouton(t('referini_btn'), 'referini', { classe: 'b0', ico: 'send' }) : `<a class="b b0" href="#/profil">${icone('contact')}<span>${t('creer_carte')}</span></a>`}</section>
    <section class="bloc"><h2>${t('ma_dispo')}</h2><form data-f="dispo">${choix('dispo', ['oui', 'semaine', 'non'].map((k) => [k, t(`dispo_${k}`)]), frais ? m.dispo : '', 'trois')}</form>
      <p class="aide">${frais && m.dispo !== 'non' ? t('dispo_valable', { d: dateCourte(fin) }) : t('dispo_a_confirmer')}</p></section>
    ${pret ? `<section class="bloc"><h2>${t('ma_carte')}</h2>${carteVisuelle(m)}<div class="gestes"><a class="b b2" href="#/carte">${icone('qr-code')}<span>${t('tout_voir')}</span></a><a class="b b2" href="#/profil">${t('modifier')}</a></div></section>`
    : `<section class="bloc"><h2>${t('ma_carte')}</h2><p class="aide">${t('creer_carte_d')}</p><a class="b b1" href="#/profil">${t('creer_carte')}</a></section>`}
    ${recues.length ? `<section class="bloc"><h2>${t('demandes_pour_vous')}</h2><ul class="demandes">${recues.slice(0, 3).map(demandeRecue).join('')}</ul><a class="b b2" href="#/demandes/recues">${t('tout_voir')}</a></section>` : ''}`;
}

// ── Carte ──────────────────────────────────────────────────────────────────────────────
export const carteVisuelle = (p) => `<div class="carte-visite"><img src="../img/icone.svg" alt="" width="40" height="40"><b>${e(p.nom)}</b><span>${e(metiersDe(p))}</span><span>${e(lieuDe(p))}</span>${p.tel ? `<bdi>${e(afficherTel(p.tel))}</bdi>` : ''}</div>`;
export const maCarte = (svgQr) => `${tete(t('ma_carte'), '#/')}<div class="fiche">${carteVisuelle(etat.moi)}<p>${t('carte_d')}</p>
  <div class="empile">${bouton(t('envoyer_carte'), 'envoyer-carte', { classe: 'b3', ico: 'send' })}${bouton(t('copier_lien'), 'copier-carte', { ico: 'copy' })}</div>
  <figure class="qr">${svgQr}<figcaption>${t('scanner')}</figcaption></figure></div>`;
export function carteRecue(p) {
  const r = p.refs, faux = { ...p, lien: { degre: r.length ? 2 : 1, pont: null, communs: r.map((x) => ({ cle: null, nom: x.nom, avis: x.points.length ? { points: x.points } : null })) } };
  return `${fil(faux)}${carteVisuelle(p)}${p.experience ? `<p class="faits"><span>${icone('briefcase')}${t('experience', { n: p.experience })}</span></p>` : ''}
    ${r.map((x) => (x.points.length ? `<p class="ok">${icone('badge-check')}${t('dit', { c: e(x.nom) })}</p>${listePoints(x.points)}` : '')).join('')}
    <div class="empile">${p.tel ? `<a class="b b1" href="tel:${e(p.tel)}">${icone('phone')}<span>${t('appeler')}</span></a>` : ''}
    ${bouton(t('garder_carte'), 'garder-carte', { ico: 'download' })}${bouton(t('je_le_recommande'), 'recommander-recue', { ico: 'badge-check' })}</div><p class="petit">${t('carte_note')}</p>`;
}

// ── Moi ────────────────────────────────────────────────────────────────────────────────
const inter = (nom, titre, actif, aide = '') => `<label class="inter"><span>${titre}${aide ? `<small>${aide}</small>` : ''}</span><input type="checkbox" role="switch" data-i="${nom}" ${actif ? 'checked' : ''}></label>`;
export function moi({ installable, ios }) {
  const m = etat.moi, mois = Date.now() - 30 * 864e5, n = (k) => etat.journal.filter((x) => x.k === k && x.le > mois).length;
  return `${tete(t('moi_t'))}
    <a class="ligne-lien" href="#/profil"><span class="nom-l"><b>${m.nom ? e(m.nom) : t('profil_vide')}</b><small>${m.metiers.length ? e(metiersDe(m)) : t('profil_vide_d')}</small></span>${icone('chevron-right', 'miroir')}</a>
    ${m.nom && m.metiers.length ? `<a class="ligne-lien" href="#/carte"><span class="nom-l"><b>${t('ma_carte')}</b></span>${icone('qr-code')}</a>` : ''}
    <section class="bloc"><h2>${t('je_suis')}</h2><form data-f="role">${choix('role', ['recrute', 'cherche'].map((r) => [r, t(`role_${r}`)]), etat.role, 'deux')}</form></section>
    <section class="bloc"><h2>${t('activite')}</h2><dl class="chiffres">${[['appel', 'a_appels'], ['travail', 'a_travaux'], ['avis', 'a_avis']].map(([k, l]) => `<div><dd>${n(k)}</dd><dt>${t(l)}</dt></div>`).join('')}</dl></section>
    <section class="bloc"><h2>${t('vie_privee')}</h2><p class="q">${t('visible_par')}</p><form data-f="visibilite">${choix('visibilite', [1, 2, 3].map((v) => [v, t(`v${v}`)]), m.visibilite)}</form>
      ${inter('relais', t('relais'), m.relais, t('relais_d'))}<a class="lien" href="../${L() === 'ar' ? 'ar/' : ''}confidentialite.html">${t('regles')}</a></section>
    <section class="bloc"><h2>${t('reglages')}</h2>
      <button type="button" class="ligne-lien" data-a="langue"><span class="nom-l"><b>${t('langue')}</b><small>${L() === 'ar' ? 'العربية' : 'Français'}</small></span>${icone('languages')}</button>
      ${source.distante ? '' : inter('exemples', t('afficher_exemples'), etat.exemples)}
      ${installable ? `<button type="button" class="ligne-lien" data-a="installer"><span class="nom-l"><b>${t('installer')}</b></span>${icone('download')}</button>` : ios ? `<p class="aide">${t('installer_ios')}</p>` : ''}
      <button type="button" class="ligne-lien" data-a="exporter"><span class="nom-l"><b>${t('exporter')}</b></span>${icone('download')}</button>
      ${source.distante ? `<button type="button" class="ligne-lien" data-a="deconnexion"><span class="nom-l"><b>${t('se_deconnecter')}</b></span></button>` : ''}
      <button type="button" class="ligne-lien danger" data-a="effacer"><span class="nom-l"><b>${t('effacer')}</b></span>${icone('trash-2')}</button>
      <a class="lien" href="../${L() === 'ar' ? 'ar/' : ''}">${t('site')}</a></section>`;
}
export function profil() {
  const m = etat.moi;
  return `${tete(t('profil'), '<')}<form class="formulaire" data-f="profil">
    <label class="champ"><span>${t('nom')}</span><input name="nom" maxlength="40" autocomplete="name" value="${e(m.nom)}" required></label>
    <label class="champ"><span>${t('telephone')}</span><input name="tel" type="tel" inputmode="tel" dir="ltr" autocomplete="tel" placeholder="0550 12 34 56" value="${e(afficherTel(m.tel))}" ${source.distante ? 'readonly' : ''}></label>
    <div class="duo"><label class="champ"><span>${t('wilaya')}</span><select name="wilaya">${optionsWilaya(m.wilaya)}</select></label><label class="champ"><span>${t('commune')}</span><input name="commune" list="lieux" maxlength="40" value="${e(m.commune)}">${listeLieux(m.wilaya)}</label></div>
    <fieldset><legend>${t('metiers')}</legend><p class="aide">${t('choisir_metiers')}</p>${[0, 1, 2].map((i) => `<select name="metier" aria-label="${t('metiers')} ${i + 1}"><option value="">—</option>${optionsMetier(m.metiers.filter((x) => !x.startsWith('autre:'))[i])}</select>`).join('')}
      <label class="champ"><span>${t('autre_metier')}</span><input name="libre" maxlength="32" value="${e((m.metiers.find((x) => x.startsWith('autre:')) || '').slice(6))}"></label></fieldset>
    <label class="champ"><span>${t('q_experience')}</span><input name="experience" type="number" inputmode="numeric" min="0" max="60" value="${m.experience || ''}"></label>
    <label class="case"><input type="checkbox" name="deplacement" ${m.deplacement ? 'checked' : ''}><span>${t('q_deplace')}</span></label>
    <fieldset><legend>${t('q_joindre')}</legend>${choix('joindre', [['direct', t('j_direct')], ['contact', t('j_contact')]], m.joindre)}</fieldset>
    <button class="b b1 large">${t('enregistrer')}</button></form>`;
}
export const explication = () => `<p>${t('demo_1')}</p><p>${t('demo_2')}</p><p>${t('demo_3')}</p><div class="empile">${bouton(t('compris'), 'fermer', { classe: 'b1' })}${bouton(t('masquer_exemples'), 'masquer-exemples', { ico: 'eye-off' })}</div>`;
export { lienCarte, contactDe };

// Les panneaux : fiche d'un abonnement, ajout / modification, résiliation, fil des alertes, rotation, vérification.

import {
  etat, abo, infos, delais, prochaines, planRotation, estActif, deviseP, economies, estSuivi, suivis,
} from './etat.js';
import {
  esc, argent, quand, dateCourte, dateLongue, libelleCycle, pluriel, aujourdhui, plusJours, iso, versDate, ecart, DEVISES, normaliser,
} from './outils.js';
import { tuile, lune, couleur } from './svg.js';
import { service, SERVICES, CATEGORIES } from './catalogue.js';
import { lienCompte, aPageCompte, lienGmail, LIEN_APPLE, LIEN_PLAY, lettre, messageParts, lienWhatsApp, texteAlerte } from './alertes.js';
import { ico, montantGrand, texteDelais } from './vues.js';
import { GRATUITS } from './acces.js';

const STATUTS = { actif: 'Actif', essai: 'Essai gratuit', pause: 'En pause', resilie: 'Résilié', 'a-verifier': 'À vérifier' };
const SOURCES = { exemple: "Profil d'exemple", radar: 'Radar · cartes', releve: 'Radar · relevé bancaire', texte: 'SMS ou e-mail collé', manuel: 'Ajouté à la main', phrase: 'Phrase libre' };

const fait = (label, valeur) => `<div class="fait"><small>${label}</small><b>${valeur}</b></div>`;
const domaine = (url) => { try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; } };
const estApple = (a) => service(a.service)?.url === LIEN_APPLE;

/* ================= Fiche ================= */

export function htmlFiche(a) {
  const i = infos(a);
  const s = service(a.service);
  const essai = i.evenement === 'fin-essai';
  const actif = estActif(a);
  const cat = CATEGORIES[s?.cat]?.nom;
  const total = i.prochaine ? Math.max(1, ecart(i.avant, i.prochaine)) : 0;

  const blocLune = i.prochaine && actif ? `
    <div class="fiche-lune">
      ${lune(i.phase, { taille: 88, classe: 'lune-xl' })}
      <div class="fl-txt">
        <small>${essai ? "Fin de l'essai gratuit" : 'Prochain prélèvement'}</small>
        <b>${dateLongue(i.prochaine)}</b>
        <span class="fl-quand${i.jours <= 3 ? ' proche' : ''}">${quand(i.jours).replace(/^./, (c) => c.toUpperCase())}</span>
      </div>
    </div>
    <p class="fl-phase">${i.jours === 0 ? "Pleine lune : c'est aujourd'hui." : `La lune se remplit jusqu'au jour J : encore ${pluriel(i.jours, 'jour')} sur ${total}.`}</p>` : '';

  const blocVerif = a.statut === 'a-verifier' ? `
    <div class="verif">
      <h3>${ico('i-loupe', 'ico-s')} Tu ne savais plus si tu l'avais</h3>
      <p>Un reçu dans ta boîte mail ou une ligne sur ton relevé suffit pour trancher.</p>
      <div class="verif-liens">
        <a class="btn-mini" href="${lienGmail(a.nom)}" target="_blank" rel="noopener">${ico('i-mail', 'ico-s')} Chercher dans Gmail</a>
        <a class="btn-mini" href="${LIEN_APPLE}" target="_blank" rel="noopener">App Store</a>
        <a class="btn-mini" href="${LIEN_PLAY}" target="_blank" rel="noopener">Google Play</a>
      </div>
      <div class="verif-choix">
        <button class="btn-plein" data-act="modifier" data-id="${a.id}">Je l'ai : compléter</button>
        <button class="btn-doux" data-act="pas-a-moi" data-id="${a.id}">Je ne l'ai pas</button>
      </div>
    </div>` : '';

  const h = a.historique || [];
  const blocHausse = h.length >= 2 && h[h.length - 1].montant !== h[h.length - 2].montant ? `
    <div class="hausse">
      ${ico('i-hausse')}
      <p><b>Le prix a changé le ${dateCourte(versDate(h[h.length - 1].date))}</b> : ${argent(h[h.length - 2].montant, a.devise)} → ${argent(h[h.length - 1].montant, a.devise)}.</p>
    </div>` : '';

  const blocUsage = actif && a.montant != null && !essai ? `
    <div class="bloc-fiche">
      <h3>Tu l'utilises combien de fois par mois ?</h3>
      <div class="usage">
        <input type="range" min="0" max="30" step="1" value="${a.usage ?? 4}" data-act="usage" data-id="${a.id}" aria-label="Utilisations par mois" style="--p:${((a.usage ?? 4) / 30).toFixed(3)}">
        <output>${a.usage == null ? '—' : a.usage === 0 ? 'jamais' : a.usage >= 30 ? 'tous les jours' : `${a.usage} fois`}</output>
      </div>
      <p class="usage-res">${a.usage == null ? 'Bouge le curseur : on calcule ce que te coûte chaque utilisation.' : a.usage === 0 ? `<b>${argent(i.mensuel, a.devise)} par mois pour rien.</b> Une pause, peut-être ?` : `Soit <b>${argent(i.mensuel / a.usage, a.devise)}</b> par utilisation.`}</p>
    </div>` : '';

  const n = a.partage?.personnes || 1;
  const blocPartage = actif && a.montant != null ? `
    <div class="bloc-fiche">
      <h3>Partagé avec d'autres ?</h3>
      <div class="partage">
        <div class="pas-a-pas" role="group" aria-label="Nombre de personnes">
          <button data-act="partage" data-id="${a.id}" data-d="-1" aria-label="Une personne de moins"${n <= 1 ? ' disabled' : ''}>−</button>
          <output>${n === 1 ? 'Juste moi' : `${n} personnes`}</output>
          <button data-act="partage" data-id="${a.id}" data-d="1" aria-label="Une personne de plus"${n >= 12 ? ' disabled' : ''}>+</button>
        </div>
        ${n > 1 ? `<p>Ta part : <b>${argent(a.montant / n, a.devise)}</b> ${libelleCycle(a.cycle, true)}</p>` : ''}
      </div>
      ${n > 1 ? `<a class="btn-mini btn-wa" href="${lienWhatsApp(messageParts(a))}" target="_blank" rel="noopener">${ico('i-bulle', 'ico-s')} Demander les parts sur WhatsApp</a>` : ''}
    </div>` : '';

  const d = delais(a);
  const perso = !!a.alertes?.length;
  const blocAlertes = actif && i.prochaine && !estSuivi(a) ? `
    <div class="bloc-fiche sans-rappel">
      <h3>Pas de rappel pour celui-ci</h3>
      <p>La version gratuite surveille ${GRATUITS} abonnements : ${suivis().map((x) => esc(x.nom)).join(', ')}.</p>
      <div class="verif-liens">
        <button class="btn-mini btn-mini-plein" data-act="offre">Tout surveiller</button>
        <button class="btn-mini" data-act="suivre" data-id="${a.id}">Surveiller celui-ci à la place</button>
      </div>
    </div>` : actif ? `
    <div class="bloc-fiche">
      <h3>Alertes pour celui-ci <small>${perso ? 'personnalisées' : 'réglage général'}</small></h3>
      <div class="puces puces-multi">
        ${[[14, '2 sem.'], [7, '7 j'], [3, '3 j'], [1, 'Veille'], [0, 'Jour J']].map(([v, l]) => `<button class="puce${d.includes(v) ? ' est-choisie' : ''}" aria-pressed="${d.includes(v)}" data-act="delai-abo" data-id="${a.id}" data-v="${v}">${l}</button>`).join('')}
      </div>
    </div>` : '';

  let actions;
  if (a.statut === 'resilie') {
    actions = `<button class="btn-plein" data-act="reactiver" data-id="${a.id}">Je l'ai repris</button>
      <button class="btn-doux btn-danger" data-act="supprimer" data-id="${a.id}">${ico('i-poubelle', 'ico-s')} Supprimer</button>`;
  } else if (a.statut === 'pause') {
    actions = `<button class="btn-plein" data-act="reactiver" data-id="${a.id}">Réactiver</button>
      <button class="btn-doux btn-danger" data-act="resilier" data-id="${a.id}">${ico('i-ciseaux', 'ico-s')} Résilier</button>`;
  } else if (a.statut === 'a-verifier') {
    actions = `<button class="btn-doux btn-danger" data-act="supprimer" data-id="${a.id}">${ico('i-poubelle', 'ico-s')} Supprimer</button>`;
  } else {
    actions = `<div class="fiche-mini">
        <button class="btn-mini" data-act="agenda-abo" data-id="${a.id}">${ico('i-agenda', 'ico-s')} Agenda</button>
        <button class="btn-mini" data-act="modifier" data-id="${a.id}">${ico('i-crayon', 'ico-s')} Modifier</button>
        ${essai ? '' : `<button class="btn-mini" data-act="pause" data-id="${a.id}">${ico('i-pause', 'ico-s')} Pause</button>`}
      </div>
      <button class="btn-plein btn-couper-plein" data-act="resilier" data-id="${a.id}">${ico('i-ciseaux')} ${essai ? "Annuler l'essai" : 'Résilier'}</button>`;
  }

  const eco = a.statut === 'resilie' && a.montant != null ? `<p class="fiche-eco">${ico('i-etincelle', 'ico-s')} Résilié le ${dateCourte(versDate(a.resilieLe))} : ${argent(i.annuel, a.devise)} gardés chaque année.</p>` : '';

  return `<div class="fiche" style="--c:${couleur(a)}">
    <div class="fiche-fond" aria-hidden="true"></div>
    <div class="fiche-tete">
      ${tuile(a, { taille: 'l' })}
      <div class="ft-txt">
        <h2>${esc(a.nom)}</h2>
        <p>${[a.plan, cat].filter(Boolean).map(esc).join(' · ') || 'Abonnement'}</p>
      </div>
      <span class="statut statut-${a.statut}">${STATUTS[a.statut]}</span>
    </div>
    <div class="fiche-montant">
      ${a.montant != null ? montantGrand(a.montant, a.devise, { compteur: false }) : '<span class="montant-grand"><span class="mg-e">—</span></span>'}
      <span>${essai ? `après l'essai, ${libelleCycle(a.cycle)}` : libelleCycle(a.cycle)}</span>
    </div>
    ${eco}${blocVerif}${blocLune}${blocHausse}
    <div class="faits">
      ${fait('Sur un an', a.montant != null ? argent(i.annuel, a.devise) : '—')}
      ${fait('Par mois', a.montant != null ? argent(i.mensuel, a.devise) : '—')}
      ${fait('Payé avec', esc(a.moyen) || '—')}
      ${fait('Trouvé par', SOURCES[a.source] || 'Ajouté à la main')}
    </div>
    ${blocUsage}${blocPartage}${blocAlertes}
    <div class="fiche-actions">${actions}</div>
  </div>`;
}

/* ================= Résiliation ================= */

export function htmlResiliation(a) {
  const i = infos(a);
  const essai = i.evenement === 'fin-essai';
  const url = lienCompte(a);
  const page = aPageCompte(a);
  const apple = estApple(a);
  const gain = a.montant != null ? argent(i.annuel, a.devise) : null;
  return `<div class="resil" style="--c:${couleur(a)}">
    <div class="resil-tete">
      ${tuile(a, { taille: 'l' })}
      <h2>${essai ? `Annuler l'essai ${esc(a.nom)}` : `Résilier ${esc(a.nom)}`}</h2>
      ${gain ? `<p>${essai ? `Tu évites ${argent(a.montant, a.devise)} ${libelleCycle(a.cycle, true)}` : `Tu gardes <b>${gain}</b> par an`}.</p>` : ''}
    </div>
    ${i.prochaine && i.jours <= 7 ? `<p class="avant-le">${ico('i-sablier', 'ico-s')}<span>À faire avant le <b>${dateLongue(i.prochaine)}</b> : ${essai ? "après, l'essai devient payant" : 'après, le prélèvement sera déjà passé'}.</span></p>` : ''}
    <ol class="etapes">
      <li>
        <b>Ouvre ${apple ? 'tes abonnements Apple' : `ton compte ${esc(a.nom)}`}</b>
        <p>${apple ? "Sur iPhone : Réglages, ton nom, puis Abonnements. Ou le lien ci-dessous, qui ouvre la même page." : page ? 'La page du compte, là où se trouve l’abonnement.' : 'On ouvre une recherche : le premier résultat officiel mène à la bonne page.'}</p>
        <a class="btn-plein btn-lien-ext" href="${url}" target="_blank" rel="noopener">${ico('i-externe')} ${page ? `Ouvrir ${domaine(url)}` : `Chercher « résilier ${esc(a.nom)} »`}</a>
        ${apple ? '' : `<p class="petit">Payé via l'App Store ou Google Play ? Ça se résilie là-bas : <a href="${LIEN_APPLE}" target="_blank" rel="noopener">App Store</a> · <a href="${LIEN_PLAY}" target="_blank" rel="noopener">Google Play</a></p>`}
      </li>
      <li>
        <b>${essai ? "Annule avant la fin de l'essai" : 'Clique sur « Annuler » ou « Résilier »'}</b>
        <p>Souvent dans « Abonnement », « Forfait » ou « Paiement ». En France, un abonnement pris en ligne doit pouvoir se résilier en ligne, en quelques clics.</p>
      </li>
      <li>
        <b>Garde une preuve</b>
        <p>Une capture d'écran ou l'e-mail de confirmation. Pas de bouton, pas de réponse ? Envoie ce message :</p>
        <details class="lettre">
          <summary>${ico('i-mail', 'ico-s')} Modèle d'e-mail de résiliation</summary>
          <pre>${esc(lettre(a))}</pre>
          <button class="btn-mini" data-act="copier" data-texte="${esc(lettre(a))}">${ico('i-copier', 'ico-s')} Copier le texte</button>
        </details>
      </li>
    </ol>
    <button class="btn-plein btn-fait" data-act="resilie-ok" data-id="${a.id}">${ico('i-check')} C'est fait, j'ai ${essai ? 'annulé' : 'résilié'}</button>
    <button class="btn-lien" data-act="reporter-soir" data-id="${a.id}">Rappelle-moi demain matin</button>
  </div>`;
}

/* ================= Ajout et modification ================= */

const CYCLES = [
  ['1s', 'Chaque semaine'], ['2s', 'Toutes les 2 semaines'], ['4s', 'Toutes les 4 semaines'], ['1m', 'Chaque mois'],
  ['2m', 'Tous les 2 mois'], ['3m', 'Chaque trimestre'], ['6m', 'Tous les 6 mois'], ['1a', 'Chaque année'],
];
const cleCycle = (c) => `${c.n}${c.u}`;
export const cycleDeCle = (k) => ({ n: Number(k.slice(0, -1)), u: k.slice(-1) });

export const EXEMPLES_PHRASES = ['netflix 14,99 le 5', 'essai canva 30 jours', 'salle de sport 29,99 toutes les 4 semaines', 'prime 69,90 par an le 14 mars', 'youtube famille 25,99 partagé à 4', 'box internet 32,99 le 12'];

export function htmlAjout({ modifier = null } = {}) {
  const a = modifier;
  const v = a || { nom: '', montant: null, devise: deviseP(), cycle: { n: 1, u: 'm' }, ancre: null, essai: null, partage: null, moyen: '' };
  const i = a ? infos(a) : null;
  const prochaine = a ? (a.statut === 'essai' ? null : i?.prochaine ? iso(i.prochaine) : a.ancre || '') : '';
  const cycleK = cleCycle(v.cycle);
  const cyclesOpts = CYCLES.some(([k]) => k === cycleK) ? CYCLES : [...CYCLES, [cycleK, libelleCycle(v.cycle).replace(/^./, (c) => c.toUpperCase())]];
  return `<div class="ajout" data-mode="${a ? 'modifier' : 'ajouter'}" ${a ? `data-id="${a.id}"` : ''}>
    <h2>${a ? `Modifier ${esc(a.nom)}` : 'Ajouter un abonnement'}</h2>
    ${a ? '' : `
    <p class="aide">Écris comme tu parles, on remplit le reste.</p>
    <div class="phrase">
      ${ico('i-etincelle')}
      <input id="a-phrase" type="text" placeholder="netflix 14,99 le 5" autocomplete="off" autocapitalize="off" enterkeyhint="done" aria-label="Décris l'abonnement">
    </div>
    <div class="exemples" aria-label="Exemples">${EXEMPLES_PHRASES.map((p) => `<button class="puce puce-ex" data-act="exemple-phrase" data-p="${esc(p)}">${esc(p)}</button>`).join('')}</div>
    <div class="ajout-voies">
      <button class="voie" data-act="voie-coller">${ico('i-coller')}<span><b>Coller un SMS ou un e-mail</b><small>De ta banque ou du service</small></span></button>
      <button class="voie" data-act="voie-liste">${ico('i-grille')}<span><b>Choisir un service</b><small>${SERVICES.filter((s) => !s.generique).length} services connus</small></span></button>
    </div>
    <div class="coller" id="a-coller" hidden>
      <label for="a-texte">Colle le texte</label>
      <textarea id="a-texte" rows="4" placeholder="Paiement CB de 23,00 EUR chez OPENAI *CHATGPT le 30/11…"></textarea>
      <button class="btn-mini" data-act="exemple-sms">Essayer avec un SMS d'exemple</button>
    </div>
    <div class="choix-services" id="a-services" hidden>
      <label class="recherche">${ico('i-loupe')}<span class="sr">Chercher un service</span><input id="a-cherche" type="search" placeholder="Chercher un service" autocomplete="off"></label>
      <div class="grille-services" id="a-grille">${grilleServices('')}</div>
    </div>`}

    <form class="formulaire" id="a-form" novalidate>
      ${a ? '' : '<p class="form-titre">Vérifie avant d\'ajouter</p>'}
      <div class="apercu-tuile" id="a-tuile">${tuile(a || { nom: v.nom || '?', service: null })}</div>
      <label class="champ champ-nom"><span>Nom</span><input name="nom" type="text" value="${esc(v.nom)}" placeholder="Netflix" required autocomplete="off"></label>
      <label class="champ"><span>Formule <small>facultatif</small></span><input name="plan" type="text" value="${esc(v.plan || '')}" placeholder="Standard, Famille…" autocomplete="off"></label>
      <div class="champ-ligne">
        <label class="champ champ-montant"><span>Montant</span><input name="montant" type="text" inputmode="decimal" value="${v.montant != null ? String(v.montant).replace('.', ',') : ''}" placeholder="13,49" autocomplete="off"></label>
        <label class="champ champ-devise"><span>Devise</span><select name="devise">${Object.entries(DEVISES).map(([c, d]) => `<option value="${c}"${v.devise === c ? ' selected' : ''}>${d.sym}</option>`).join('')}</select></label>
      </div>
      <label class="champ"><span>Revient</span><select name="cycle">${cyclesOpts.map(([k, l]) => `<option value="${k}"${k === cycleK ? ' selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="champ champ-essai"><input name="essai" type="checkbox"${v.essai || a?.statut === 'essai' ? ' checked' : ''}><span>C'est un essai gratuit</span></label>
      <label class="champ" data-si="essai"${v.essai || a?.statut === 'essai' ? '' : ' hidden'}><span>Fin de l'essai</span><input name="finEssai" type="date" value="${v.essai?.fin || ''}"></label>
      <label class="champ" data-si="pas-essai"${v.essai || a?.statut === 'essai' ? ' hidden' : ''}><span>Prochain prélèvement <small>si tu le sais</small></span><input name="prochaine" type="date" value="${prochaine || ''}"></label>
      <div class="champ-ligne">
        <label class="champ"><span>Partagé entre</span><select name="personnes">${Array.from({ length: 8 }, (_, k) => k + 1).map((n) => `<option value="${n}"${(v.partage?.personnes || 1) === n ? ' selected' : ''}>${n === 1 ? 'Juste moi' : `${n} personnes`}</option>`).join('')}</select></label>
        <label class="champ"><span>Payé avec <small>facultatif</small></span><input name="moyen" type="text" value="${esc(v.moyen || '')}" placeholder="Visa •• 4821" autocomplete="off"></label>
      </div>
      <input type="hidden" name="service" value="${esc(v.service || '')}">
      <input type="hidden" name="source" value="${esc(a?.source || 'manuel')}">
      <p class="form-note" id="a-note" aria-live="polite"></p>
      <button class="btn-plein" type="submit">${a ? 'Enregistrer' : 'Ajouter à ma Veille'}</button>
    </form>
  </div>`;
}

export function grilleServices(q) {
  const nq = normaliser(q || '');
  const liste = SERVICES.filter((s) => !s.generique || true).filter((s) => !nq || normaliser(`${s.nom} ${CATEGORIES[s.cat]?.nom}`).includes(nq));
  if (!liste.length) return `<p class="aide">Pas dans la liste ? Écris simplement son nom dans le champ « Nom ».</p>`;
  return liste.map((s) => `<button type="button" class="service-btn" data-act="choisir-service" data-s="${s.id}">${tuile({ service: s.id, nom: s.nom })}<span>${esc(s.nom)}</span></button>`).join('');
}

/** Valeurs du formulaire → abonnement. */
export function lireFormulaire(form) {
  const f = new FormData(form);
  const montant = (() => {
    const t = String(f.get('montant') || '').trim();
    if (!t) return null;
    const n = Number(t.replace(/\s/g, '').replace(',', '.'));
    return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : NaN;
  })();
  const essai = f.get('essai') === 'on';
  const personnes = Number(f.get('personnes') || 1);
  return {
    nom: String(f.get('nom') || '').trim(),
    plan: String(f.get('plan') || '').trim(),
    service: String(f.get('service') || '') || null,
    montant,
    devise: String(f.get('devise') || 'EUR'),
    cycle: cycleDeCle(String(f.get('cycle') || '1m')),
    ancre: essai ? null : String(f.get('prochaine') || '') || null,
    essai: essai ? { debut: iso(aujourdhui()), fin: String(f.get('finEssai') || '') || iso(plusJours(aujourdhui(), 30)) } : null,
    partage: personnes > 1 ? { personnes } : null,
    moyen: String(f.get('moyen') || '').trim(),
    source: String(f.get('source') || 'manuel'),
  };
}

/* ================= Fil des alertes ================= */

export function htmlJournal() {
  const t = aujourdhui();
  const venir = [];
  for (const a of suivis()) {
    const i = infos(a);
    if (!i.prochaine) continue;
    for (const d of delais(a)) {
      const jour = plusJours(i.prochaine, -d);
      if (jour >= t && ecart(t, jour) <= 21) venir.push({ a, i, jour, d });
    }
  }
  venir.sort((x, y) => x.jour - y.jour);
  const h = etat.profil.heure ?? 9;
  return `<div class="journal">
    <h2>Alertes</h2>
    <div class="journal-apercu">
      <p>Voilà ce que tu reçois, ${texteDelais(etat.profil.alertes)} chaque prélèvement :</p>
      <button class="btn-mini btn-mini-plein" data-act="apercu-notif">${ico('i-cloche', 'ico-s')} Montrer une alerte</button>
    </div>
    <h3>Les 3 prochaines semaines</h3>
    ${venir.length ? `<ul class="frise">${venir.slice(0, 14).map(({ a, i, jour, d }) => `
      <li>
        <span class="frise-date"><b>${ecart(t, jour) === 0 ? "Auj." : dateCourte(jour)}</b><small>${h} h</small></span>
        <button class="frise-txt" data-act="fiche" data-id="${a.id}">${tuile(a, { taille: 's' })}<span><b>${esc(a.nom)}</b><small>${i.evenement === 'fin-essai' ? "Fin de l'essai" : 'Prélèvement'} ${d === 0 ? "aujourd'hui" : d === 1 ? 'demain' : `dans ${d} jours`}${a.montant != null ? ` · ${argent(a.montant, a.devise)}` : ''}</small></span></button>
      </li>`).join('')}</ul>` : '<p class="aide">Aucune alerte prévue dans les 3 prochaines semaines.</p>'}
    <h3>Ce qui s'est passé</h3>
    ${etat.journal.length ? `<ul class="historique">${etat.journal.slice(0, 20).map((j) => `
      <li class="h-${j.type}"><span class="h-point"></span><div><b>${esc(j.titre)}</b><p>${esc(j.texte)}</p><small>${quand(ecart(t, versDate(j.date)))}</small></div></li>`).join('')}</ul>` : '<p class="aide">Rien pour l’instant.</p>'}
  </div>`;
}

/* ================= Rotation ================= */

export function htmlRotation() {
  const r = planRotation(6);
  const dev = deviseP();
  if (r.videos.length < 2) return `<div class="rotation"><h2>Le mode rotation</h2><p class="aide">Il faut au moins deux plateformes vidéo mensuelles pour faire tourner.</p></div>`;
  const mois = new Intl.DateTimeFormat('fr-FR', { month: 'long' });
  return `<div class="rotation">
    <h2>Le mode rotation</h2>
    <p class="aide">Une plateforme à la fois, un mois chacune. Tu regardes ce qui sort, tu résilies à la fin du mois, tu passes à la suivante. Tu ne perds aucun contenu, juste le temps où tu ne regardais pas.</p>
    <ol class="rot-plan">
      ${r.plan.map((p, k) => `<li style="--i:${k};--c:${couleur(p.abo)}"><span class="rot-mois">${mois.format(p.mois)}</span>${tuile(p.abo, { taille: 's' })}<b>${esc(p.abo.nom)}</b><span class="rot-m">${argent(p.abo.montant, dev)}</span></li>`).join('')}
    </ol>
    <div class="rot-comparo">
      <div><small>Tout en même temps</small><b>${argent(r.avant, dev, true)}</b><span>par an</span></div>
      <div class="rot-fleche">${ico('i-fleche')}</div>
      <div class="rot-apres"><small>En rotation</small><b>${argent(r.apres, dev, true)}</b><span>par an</span></div>
    </div>
    <button class="btn-plein" data-act="agenda-rotation">${ico('i-agenda')} Mettre les changements dans mon agenda</button>
    <p class="petit">Un rappel le 25 de chaque mois : « Résilie X, reprends Y le 1er ».</p>
  </div>`;
}

/* ================= À vérifier ================= */

export function htmlVerifier() {
  const liste = etat.abos.filter((a) => a.statut === 'a-verifier');
  return `<div class="verifier">
    <h2>À vérifier</h2>
    <p class="aide">Tu as répondu « je ne sais plus ». Chaque bouton ouvre une recherche prête dans ta boîte mail : s'il y a un reçu récent, tu l'as.</p>
    ${liste.length ? liste.map((a) => `
      <div class="verif-ligne">
        ${tuile(a)}
        <b>${esc(a.nom)}</b>
        <div class="vl-actions">
          <a class="btn-mini" href="${lienGmail(a.nom)}" target="_blank" rel="noopener" aria-label="Chercher ${esc(a.nom)} dans Gmail">${ico('i-mail', 'ico-s')} Gmail</a>
          <button class="btn-mini btn-mini-plein" data-act="modifier" data-id="${a.id}" aria-label="Je l'ai : compléter ${esc(a.nom)}">${ico('i-check', 'ico-s')}</button>
          <button class="btn-mini" data-act="pas-a-moi" data-id="${a.id}" aria-label="Je n'ai pas ${esc(a.nom)}">${ico('i-croix', 'ico-s')}</button>
        </div>
      </div>`).join('') : '<p class="aide">Plus rien à vérifier. Bravo.</p>'}
    <div class="verif-stores">
      <p>Les abonnements pris sur le téléphone se cachent ici :</p>
      <a class="btn-mini" href="${LIEN_APPLE}" target="_blank" rel="noopener">${ico('i-externe', 'ico-s')} App Store</a>
      <a class="btn-mini" href="${LIEN_PLAY}" target="_blank" rel="noopener">${ico('i-externe', 'ico-s')} Google Play</a>
    </div>
  </div>`;
}

/* ================= Frais partagés ================= */

export function htmlParts(a) {
  const msg = messageParts(a);
  return `<div class="parts">
    <h2>Demander les parts</h2>
    <p class="aide">${esc(a.nom)} est partagé à ${a.partage.personnes}. Le message est prêt :</p>
    <blockquote class="bulle">${esc(msg)}</blockquote>
    <a class="btn-plein btn-wa" href="${lienWhatsApp(msg)}" target="_blank" rel="noopener">${ico('i-bulle')} Envoyer sur WhatsApp</a>
    <button class="btn-lien" data-act="copier" data-texte="${esc(msg)}">Copier le message</button>
  </div>`;
}

export { texteAlerte, economies };

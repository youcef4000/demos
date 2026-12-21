// Les quatre onglets : Aujourd'hui, Abonnements, Calendrier, Moi.

import {
  etat, infos, totaux, prochaines, aDecider, conseils, economies, prochainePaie, estActif, deviseP, delais,
} from './etat.js';
import {
  esc, argent, argentParts, quand, dateCourte, dateLongue, dateJour, moisAnnee, libelleCycle, pluriel, salutation,
  aujourdhui, plusJours, iso, versDate, ecart, normaliser, DEVISES, echeancesEntre,
} from './outils.js';
import { tuile, lune, orbite, couleur } from './svg.js';
import { service, CATEGORIES } from './catalogue.js';
import { notifPossible } from './alertes.js';

const ico = (id, cls = '') => `<svg class="ico ${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
export { ico };

function montantGrand(v, devise, { compteur = true } = {}) {
  const p = argentParts(v, devise);
  const avant = devise === 'USD' || devise === 'GBP';
  return `<span class="montant-grand"${compteur ? ` data-compteur="${v.toFixed(2)}" data-devise="${devise}"` : ''}>${avant ? `<span class="mg-sym">${p.sym}</span>` : ''}<span class="mg-e">${p.entier}</span><span class="mg-d">,${p.decimales}</span>${avant ? '' : `<span class="mg-sym">${p.sym}</span>`}</span>`;
}
export { montantGrand };

function bandeauExemple() {
  if (!etat.exemple) return '';
  return `<div class="bandeau-exemple">
    ${ico('i-info')}
    <p><b>Profil d'exemple.</b> Léa et ses abonnements sont fictifs : touche à tout, rien n'est envoyé.</p>
    <button class="lien-fort" data-act="commencer-vrai">Utiliser les miens</button>
  </div>`;
}

/* ================= Aujourd'hui ================= */

export function vueAujourdhui() {
  const t = aujourdhui();
  const dev = deviseP();
  const evts = prochaines(29);
  const evtsDev = evts.filter((e) => e.abo.devise === dev && e.montant != null && e.type === 'prelevement');
  const somme30 = evtsDev.reduce((s, e) => s + e.montant, 0);
  const autres30 = evts.filter((e) => e.abo.devise !== dev && e.montant != null);
  const paie = prochainePaie();
  const prochain = evts[0];
  const decisions = aDecider();
  const cons = conseils();
  const tot = totaux();
  const eco = economies();
  const vide = !etat.abos.length;

  if (vide) return `
    ${tete(`${salutation()}${etat.profil.prenom ? ` ${esc(etat.profil.prenom)}` : ''}`, dateLongue(t))}
    <section class="vide-accueil apparait">
      <div class="vide-lune">${lune(0.82, { taille: 120, classe: 'lune-xl' })}</div>
      <h2>Ton ciel est vide.</h2>
      <p>Lance le Radar : en une minute, on retrouve les abonnements que tu payes, même ceux que tu as oubliés.</p>
      <button class="btn-plein" data-act="radar">${ico('i-radar')} Lancer le Radar</button>
      <button class="btn-lien" data-act="ajout">Ou ajouter un abonnement à la main</button>
    </section>`;

  return `
    ${tete(`${salutation()}${etat.profil.prenom ? ` ${esc(etat.profil.prenom)}` : ''}`, dateLongue(t))}
    ${bandeauExemple()}

    <section class="carte-ciel apparait" aria-labelledby="t-ciel">
      <div class="ciel-tete">
        <h2 id="t-ciel">Les 30 prochains jours</h2>
        <span class="puce-verre">${pluriel(evts.length, 'échéance')}</span>
      </div>
      <div class="orbite-zone">
        ${orbite(evts, { paie: paie ? ecart(t, paie) : null, devise: dev })}
        <div class="orbite-centre">
          <span class="oc-label">va partir</span>
          ${montantGrand(somme30, dev)}
          ${autres30.length ? `<span class="oc-autres">+ ${autres30.map((e) => argent(e.montant, e.abo.devise)).join(' + ')}</span>` : ''}
          <span class="oc-sous">${tot.apresEssais ? `+ ${argent(tot.apresEssais, dev)} si tu gardes tes essais` : paie ? `paie ${quand(ecart(t, paie))}` : 'pleine lune = prélèvement'}</span>
        </div>
      </div>
      ${prochain ? `
      <button class="prochain" data-act="fiche" data-id="${prochain.abo.id}">
        ${tuile(prochain.abo, { taille: 's' })}
        <span class="prochain-txt"><small>${prochain.type === 'fin-essai' ? "Prochaine fin d'essai" : 'Prochain prélèvement'}</small><b>${esc(prochain.abo.nom)} · ${quand(prochain.jours)}</b></span>
        <span class="prochain-m">${prochain.montant != null ? argent(prochain.montant, prochain.abo.devise) : '—'}</span>
        ${ico('i-chevron', 'ico-s')}
      </button>` : ''}
    </section>

    <section class="bloc" aria-labelledby="t-decider">
      <div class="bloc-tete"><h2 id="t-decider">À décider</h2>${decisions.length ? `<span class="compte">${decisions.length}</span>` : ''}</div>
      ${decisions.length ? `<div class="decisions">${decisions.map(({ a, i }, k) => carteDecision(a, i, k)).join('')}</div>` : `
      <div class="calme apparait">${lune(0.35, { taille: 44 })}<div><b>Rien à décider cette semaine.</b><p>On te prévient ${texteDelais(etat.profil.alertes)} chaque prélèvement.</p></div></div>`}
    </section>

    ${cons.length ? `
    <section class="bloc" aria-labelledby="t-conseils">
      <div class="bloc-tete"><h2 id="t-conseils">Les conseils de Veille</h2><span class="compte compte-doux">${cons.length}</span></div>
      <div class="carrousel" tabindex="0" aria-label="Conseils, défiler horizontalement">${cons.map(carteConseil).join('')}</div>
    </section>` : ''}

    <section class="chiffres apparait" aria-label="Résumé">
      <div class="chiffre"><small>Par mois</small><b>${argent(tot.mensuel, dev)}</b></div>
      <div class="chiffre"><small>Par an</small><b>${argent(tot.annuel, dev, true)}</b></div>
      <div class="chiffre chiffre-eco"><small>Économisé</small><b>${argent(eco.cumul, dev)}</b>${eco.annee ? `<em>+${argent(eco.annee, dev, true)}/an</em>` : ''}</div>
    </section>
    ${tot.autres.length ? `<p class="note-devises">${ico('i-info', 'ico-s')} Aussi : ${tot.autres.map(([d, v]) => `${argent(v.mensuel, d)} par mois`).join(', ')}.</p>` : ''}

    <section class="appel-radar apparait">
      <div class="ar-onde" aria-hidden="true"><span></span><span></span><span></span>${ico('i-radar')}</div>
      <div class="ar-txt">
        <h2>Il en manque sûrement un.</h2>
        <p>${etat.radarFait ? `Dernier Radar ${quand(ecart(t, versDate(etat.radarFait)))}.` : 'La plupart des gens en oublient 2 ou 3.'} Relevé, boîte mail, stores : une minute pour vérifier.</p>
      </div>
      <button class="btn-verre" data-act="radar">Radar</button>
    </section>

    ${revueDispo() ? `
    <button class="appel-revue apparait" data-act="revue">
      <span class="ar-lunes">${[0.15, 0.4, 0.7, 1].map((p) => lune(p, { taille: 18 })).join('')}</span>
      <span><b>Le tri de ${moisNom(t)}</b><small>30 secondes pour garder, revoir ou couper.</small></span>
      ${ico('i-chevron', 'ico-s')}
    </button>` : ''}
  `;
}

const moisNom = (d) => new Intl.DateTimeFormat('fr-FR', { month: 'long' }).format(d);
export const revueDispo = () => etat.abos.some((a) => a.statut === 'actif') && etat.revue?.mois !== iso(aujourdhui()).slice(0, 7);

/** « 3 jours avant et la veille de » : se lit devant « chaque prélèvement ». */
export function texteDelais(d = [3, 1]) {
  const s = [...new Set(d)].sort((x, y) => y - x);
  const jours = s.filter((n) => n >= 2);
  const parts = [];
  if (jours.length) parts.push(jours.length === 1 ? `${jours[0]} jours avant` : `${jours.slice(0, -1).join(', ')} et ${jours[jours.length - 1]} jours avant`);
  if (s.includes(1)) parts.push('la veille');
  if (s.includes(0)) parts.push('le jour même');
  if (!parts.length) return 'avant';
  const fin = parts[parts.length - 1];
  const phrase = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} et ${fin}` : fin;
  return phrase + (fin.endsWith('avant') ? '' : ' de');
}

function tete(titre, sur) {
  return `<header class="tete apparait">
    <div class="tete-l">
      <p class="sur-titre">${esc(sur)}</p>
      <h1 class="titre">${titre}</h1>
    </div>
  </header>`;
}

export function carteDecision(a, i, k = 0) {
  const essai = i.evenement === 'fin-essai';
  const urgent = i.jours != null && i.jours <= 1;
  const montant = a.montant != null ? argent(a.montant, a.devise) : '—';
  let progression = '';
  if (essai) {
    const total = Math.max(1, ecart(i.avant, i.prochaine));
    const fait = Math.min(total, ecart(i.avant, aujourdhui()));
    progression = `<div class="essai-barre" role="progressbar" aria-valuemin="0" aria-valuemax="${total}" aria-valuenow="${fait}" aria-label="Essai écoulé"><span style="--p:${(fait / total).toFixed(3)}"></span></div>
      <p class="essai-legende"><span>Jour ${fait} sur ${total}</span><span>fin le ${dateCourte(i.prochaine)}</span></p>`;
  }
  return `<article class="decision${essai ? ' est-essai' : ''}${urgent ? ' est-urgent' : ''}" style="--c:${couleur(a)};--i:${k}">
    <button class="decision-haut" data-act="fiche" data-id="${a.id}" aria-label="Ouvrir ${esc(a.nom)}">
      ${tuile(a, { phase: i.prochaine ? i.phase : null })}
      <span class="decision-txt">
        <span class="decision-etiquette">${a.aCouper ? `${ico('i-ciseaux', 'ico-s')} Tu as dit : à couper` : essai ? `${ico('i-cadeau', 'ico-s')} Essai gratuit` : `${ico('i-lune', 'ico-s')} ${urgent ? 'Pleine lune' : 'Bientôt'}`}</span>
        <b>${esc(a.nom)}${a.plan ? ` <span class="plan">${esc(a.plan)}</span>` : ''}</b>
        <small>${!i.prochaine ? 'Date du prochain prélèvement inconnue' : essai ? `Se termine ${quand(i.jours)}, puis ${montant} ${libelleCycle(a.cycle, true)}` : `Prélevé ${quand(i.jours)} · ${dateCourte(i.prochaine)}`}</small>
      </span>
      <span class="decision-montant">${essai ? '0 €' : montant}<small>${essai ? "pour l'instant" : libelleCycle(a.cycle, true)}</small></span>
    </button>
    ${progression}
    <div class="decision-actions">
      <button class="btn-choix btn-garder" data-act="garder" data-id="${a.id}">${ico('i-check')} ${essai ? 'Je continue' : 'Je garde'}</button>
      <button class="btn-choix btn-couper" data-act="resilier" data-id="${a.id}">${ico('i-ciseaux')} ${essai ? "Annuler l'essai" : 'Résilier'}</button>
      <button class="btn-choix btn-plus-tard" data-act="reporter" data-id="${a.id}" aria-label="Me le redemander demain" title="Me le redemander demain">${ico('i-sablier')}</button>
    </div>
  </article>`;
}

function carteConseil(c) {
  return `<article class="conseil ton-${c.ton}">
    <span class="conseil-ico">${ico(c.icone)}</span>
    <h3>${esc(c.titre)}</h3>
    <p>${esc(c.texte)}</p>
    ${c.action ? `<button class="conseil-btn" data-act="${c.action.act}" ${c.action.id ? `data-id="${c.action.id}"` : ''}>${esc(c.action.label)} ${ico('i-fleche', 'ico-s')}</button>` : ''}
  </article>`;
}

/* ================= Abonnements ================= */

export const filtreListe = { filtre: 'tous', tri: 'date', q: '' };

export function vueAbonnements() {
  const tot = totaux();
  const dev = deviseP();
  const n = (f) => etat.abos.filter(f).length;
  const filtres = [
    ['tous', 'Actifs', n(estActif)],
    ['essais', 'Essais', n((a) => a.statut === 'essai')],
    ['verifier', 'À vérifier', n((a) => a.statut === 'a-verifier')],
    ['pause', 'En pause', n((a) => a.statut === 'pause')],
    ['resilies', 'Résiliés', n((a) => a.statut === 'resilie')],
  ].filter(([id, , c]) => id === 'tous' || c);
  return `
    <header class="tete apparait">
      <div class="tete-l"><p class="sur-titre">${pluriel(n(estActif), 'abonnement actif', 'abonnements actifs')}</p><h1 class="titre">Abonnements</h1></div>
      <button class="rond-btn rond-plein" data-act="ajout" aria-label="Ajouter un abonnement">${ico('i-plus')}</button>
    </header>
    ${bandeauExemple()}
    <section class="total-bande apparait">
      <div><small>Chaque mois</small>${montantGrand(tot.mensuel, dev)}</div>
      <div class="tb-sep"></div>
      <div><small>Sur un an</small><b>${argent(tot.annuel, dev, true)}</b></div>
      <div><small>Par jour</small><b>${argent(tot.annuel / 365, dev)}</b></div>
    </section>
    <div class="barre-outils apparait">
      <label class="recherche">${ico('i-loupe')}<span class="sr">Chercher un abonnement</span>
        <input id="q-abos" type="search" placeholder="Chercher" autocomplete="off" value="${esc(filtreListe.q)}">
      </label>
      <button class="btn-tri" data-act="tri" aria-label="Changer le tri">${ico('i-tri')}<span>${{ date: 'Date', prix: 'Prix', nom: 'Nom' }[filtreListe.tri]}</span></button>
    </div>
    <div class="puces" role="tablist" aria-label="Filtrer">
      ${filtres.map(([id, lib, c]) => `<button class="puce${filtreListe.filtre === id ? ' est-choisie' : ''}" role="tab" aria-selected="${filtreListe.filtre === id}" data-act="filtre" data-f="${id}">${lib}<span>${c}</span></button>`).join('')}
    </div>
    <div id="liste-abos" class="liste-abos">${listeAbos()}</div>
  `;
}

export function listeAbos() {
  const { filtre, tri, q } = filtreListe;
  let liste = etat.abos.filter((a) => {
    if (filtre === 'tous') return estActif(a);
    if (filtre === 'essais') return a.statut === 'essai';
    if (filtre === 'verifier') return a.statut === 'a-verifier';
    if (filtre === 'pause') return a.statut === 'pause';
    if (filtre === 'resilies') return a.statut === 'resilie';
    return true;
  });
  if (q) {
    const nq = normaliser(q);
    liste = liste.filter((a) => normaliser(`${a.nom} ${a.plan} ${CATEGORIES[service(a.service)?.cat]?.nom || ''}`).includes(nq));
  }
  const avecInfos = liste.map((a) => ({ a, i: infos(a) }));
  if (!avecInfos.length) {
    return `<div class="calme">${lune(0.1, { taille: 40 })}<div><b>${q ? 'Rien trouvé.' : 'Rien ici pour l’instant.'}</b><p>${q ? 'Essaie un autre nom.' : 'Ajoute un abonnement ou lance le Radar.'}</p></div></div>`;
  }
  if (tri === 'prix') avecInfos.sort((x, y) => (y.i.mensuel || 0) - (x.i.mensuel || 0));
  else if (tri === 'nom') avecInfos.sort((x, y) => x.a.nom.localeCompare(y.a.nom, 'fr'));
  else avecInfos.sort((x, y) => (x.i.jours ?? 9999) - (y.i.jours ?? 9999));

  if (tri !== 'date' || filtre === 'resilies' || filtre === 'pause') {
    return `<div class="groupe">${avecInfos.map(({ a, i }, k) => ligne(a, i, k)).join('')}</div>`;
  }
  const groupes = [
    ['Cette semaine', (j) => j != null && j <= 7],
    ['Dans le mois', (j) => j != null && j > 7 && j <= 31],
    ['Plus tard', (j) => j != null && j > 31],
    ['Date à trouver', (j) => j == null],
  ];
  let k = 0;
  return groupes.map(([titre, f]) => {
    const g = avecInfos.filter(({ i }) => f(i.jours));
    if (!g.length) return '';
    const somme = g.reduce((s, { a }) => s + (a.devise === deviseP() && a.statut === 'actif' ? a.montant || 0 : 0), 0);
    return `<section class="groupe"><h2 class="groupe-titre"><span>${titre}</span>${somme ? `<span>${argent(somme, deviseP())}</span>` : ''}</h2>${g.map(({ a, i }) => ligne(a, i, k++)).join('')}</section>`;
  }).join('');
}

function ligne(a, i, k) {
  const s = service(a.service);
  let droite = '', sous = [a.plan, libelleCycle(a.cycle)].filter(Boolean).join(' · ');
  if (a.statut === 'resilie') {
    droite = `<b class="barre">${a.montant != null ? argent(a.montant, a.devise) : '—'}</b><small class="vert">résilié</small>`;
    sous = `Depuis le ${dateCourte(versDate(a.resilieLe))}`;
  } else if (a.statut === 'pause') {
    droite = `<b>${a.montant != null ? argent(a.montant, a.devise) : '—'}</b><small>en pause</small>`;
  } else if (a.statut === 'a-verifier') {
    droite = `<span class="etiquette-verif">à vérifier</span>`;
    sous = a.montant == null ? 'Montant et date à retrouver' : 'Date à retrouver';
  } else {
    droite = `<b>${a.montant != null ? argent(a.montant, a.devise) : '—'}</b><small class="${i.jours != null && i.jours <= 3 ? 'proche' : ''}">${a.statut === 'essai' ? `essai · ${quand(i.jours)}` : i.jours != null ? quand(i.jours) : 'date ?'}</small>`;
  }
  return `<button class="ligne apparait-l" style="--i:${Math.min(k, 14)}" data-act="fiche" data-id="${a.id}">
    ${tuile(a, { phase: estActif(a) && i.prochaine ? i.phase : null })}
    <span class="ligne-txt"><b>${esc(a.nom)}</b><small>${esc(sous || CATEGORIES[s?.cat]?.nom || '')}</small></span>
    <span class="ligne-d">${droite}</span>
  </button>`;
}

/* ================= Calendrier ================= */

export const cal = { mois: null, jour: null };

export function vueCalendrier() {
  const t = aujourdhui();
  cal.mois ||= new Date(t.getFullYear(), t.getMonth(), 1);
  const m = cal.mois;
  const debut = new Date(m.getFullYear(), m.getMonth(), 1);
  const fin = new Date(m.getFullYear(), m.getMonth() + 1, 0);
  const dev = deviseP();

  // Échéances du mois, jour par jour (on inclut le passé du mois pour la vue d'ensemble)
  const parJour = {};
  for (const a of etat.abos) {
    const dates = [];
    if (a.statut === 'essai' && a.essai?.fin) { const d = versDate(a.essai.fin); if (d >= debut && d <= fin) dates.push([d, 'fin-essai']); }
    if (a.statut === 'actif' && a.ancre) {
      // Dans le passé, on ne montre que ce qui a pu être prélevé depuis l'ajout dans Veille
      for (const d of echeancesEntre(a.ancre, a.cycle, debut, fin, a.ajoute ? versDate(a.ajoute) : null)) dates.push([d, 'prelevement']);
    }
    for (const [d, type] of dates) (parJour[iso(d)] ||= []).push({ a, type });
  }
  const sommeJour = (l) => l.reduce((s, x) => s + (x.type === 'prelevement' && x.a.devise === dev ? x.a.montant || 0 : 0), 0);
  const max = Math.max(1, ...Object.values(parJour).map(sommeJour));
  const totalMois = Object.values(parJour).reduce((s, l) => s + sommeJour(l), 0);
  const nbMois = Object.values(parJour).reduce((s, l) => s + l.filter((x) => x.type === 'prelevement').length, 0);
  const restant = Object.entries(parJour).filter(([j]) => j >= iso(t)).reduce((s, [, l]) => s + sommeJour(l), 0);

  // Paie et zone tendue (7 jours avant la paie)
  let jPaie = null;
  if (etat.profil.paie) jPaie = Math.min(etat.profil.paie, fin.getDate());
  const tendu = (j) => jPaie && j < jPaie && j >= jPaie - 7;

  const cases = [];
  const decal = (debut.getDay() + 6) % 7;
  for (let k = 0; k < decal; k++) cases.push('<span class="cal-c hors" aria-hidden="true"></span>');
  for (let j = 1; j <= fin.getDate(); j++) {
    const d = new Date(m.getFullYear(), m.getMonth(), j);
    const cle = iso(d);
    const l = parJour[cle] || [];
    const somme = sommeJour(l);
    const classes = ['cal-c', cle === iso(t) && 'est-auj', d < t && 'est-passe', jPaie === j && 'est-paie', tendu(j) && 'est-tendu', cal.jour === cle && 'est-choisi', l.length && 'a-evt'].filter(Boolean).join(' ');
    const label = `${dateJour(d)}${l.length ? `, ${pluriel(l.length, 'échéance')}${somme ? `, ${argent(somme, dev)}` : ''}` : ''}${jPaie === j ? ', jour de paie' : ''}`;
    cases.push(`<button class="${classes}" style="--h:${(somme / max).toFixed(2)}" data-act="jour" data-j="${cle}" aria-label="${esc(label)}">
      <span class="cal-n">${j}</span>
      ${l.length ? `<span class="cal-points">${l.slice(0, 3).map((x) => `<i style="--c:${couleur(x.a)}"${x.type === 'fin-essai' ? ' class="essai"' : ''}></i>`).join('')}</span>` : ''}
      ${somme ? `<span class="cal-m">${Math.round(somme)}</span>` : ''}
    </button>`);
  }

  const choisi = cal.jour && parJour[cal.jour] ? cal.jour : null;
  const detailJour = choisi ? `
    <section class="cal-detail apparait">
      <h2>${dateLongue(versDate(choisi)).replace(/^./, (c) => c.toUpperCase())}</h2>
      ${parJour[choisi].map(({ a, type }) => `
        <button class="ligne" data-act="fiche" data-id="${a.id}">
          ${tuile(a)}
          <span class="ligne-txt"><b>${esc(a.nom)}</b><small>${type === 'fin-essai' ? "Fin de l'essai gratuit" : libelleCycle(a.cycle)}</small></span>
          <span class="ligne-d"><b>${a.montant != null ? argent(a.montant, a.devise) : '—'}</b></span>
        </button>`).join('')}
    </section>` : `<p class="cal-astuce">${ico('i-doigt', 'ico-s')} Touche un jour pour voir ce qui part.</p>`;

  const memeMois = m.getFullYear() === t.getFullYear() && m.getMonth() === t.getMonth();
  return `
    <header class="tete apparait">
      <div class="tete-l"><p class="sur-titre">Calendrier</p><h1 class="titre">${moisAnnee(m)}</h1></div>
      <div class="nav-mois">
        <button class="rond-btn" data-act="mois" data-d="-1" aria-label="Mois précédent">${ico('i-gauche')}</button>
        <button class="rond-btn" data-act="mois" data-d="1" aria-label="Mois suivant">${ico('i-droite')}</button>
      </div>
    </header>
    <section class="cal-resume apparait">
      <div><small>Ce mois</small><b>${argent(totalMois, dev)}</b><span>${pluriel(nbMois, 'prélèvement')}</span></div>
      ${memeMois ? `<div><small>Reste à partir</small><b>${argent(restant, dev)}</b><span>d'ici le ${fin.getDate()}</span></div>` : ''}
    </section>
    <div class="cal apparait" role="grid" aria-label="${moisAnnee(m)}">
      ${['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((x, k) => `<span class="cal-js" aria-hidden="true" title="${['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'][k]}">${x}</span>`).join('')}
      ${cases.join('')}
    </div>
    <div class="cal-legende">
      <span><i class="lg-chaud"></i> plus foncé = plus cher</span>
      ${jPaie ? `<span><i class="lg-paie"></i> paie</span><span><i class="lg-tendu"></i> semaine avant la paie</span>` : `<button class="btn-lien" data-act="onglet" data-id="moi">Indiquer mon jour de paie</button>`}
    </div>
    ${detailJour}
    <button class="btn-carte" data-act="agenda">
      <span class="bc-ico">${ico('i-agenda')}</span>
      <span><b>Mettre tous les rappels dans mon agenda</b><small>Un fichier pour iPhone, Android ou Outlook. Il sonne ${texteDelais(etat.profil.alertes)} chaque prélèvement, même si Veille est fermée.</small></span>
    </button>
  `;
}

/* ================= Moi ================= */

export function vueMoi() {
  const p = etat.profil;
  const choixDelais = [[14, '2 sem.'], [7, '7 j'], [3, '3 j'], [1, 'La veille'], [0, 'Le jour J']];
  const notif = !notifPossible() ? 'indispo' : Notification.permission;
  const etatNotif = { granted: 'Activées', denied: 'Bloquées dans le navigateur', default: 'Pas encore activées', indispo: 'Pas prises en charge ici' }[notif];
  const nbActifs = etat.abos.filter(estActif).length;
  return `
    <header class="tete apparait">
      <div class="tete-l"><p class="sur-titre">Réglages</p><h1 class="titre">Moi</h1></div>
    </header>

    <section class="profil apparait">
      <div class="profil-lune">${lune(0.82, { taille: 56 })}<span>${esc((p.prenom || '?').slice(0, 1).toUpperCase())}</span></div>
      <label class="profil-nom"><span class="sr">Ton prénom</span>
        <input id="m-prenom" type="text" value="${esc(p.prenom)}" placeholder="Ton prénom" autocomplete="given-name" maxlength="30">
      </label>
      <p class="profil-sous">${pluriel(nbActifs, 'abonnement')} sous bonne veille</p>
      <p class="profil-prive">${ico('i-cadenas', 'ico-s')} Pas de compte, pas de serveur : tout reste sur ce téléphone.</p>
    </section>

    <section class="reglages apparait">
      <h2>Quand te prévenir</h2>
      <div class="puces puces-multi" role="group" aria-label="Délais des alertes">
        ${choixDelais.map(([v, l]) => `<button class="puce${p.alertes.includes(v) ? ' est-choisie' : ''}" aria-pressed="${p.alertes.includes(v)}" data-act="delai" data-v="${v}">${l}</button>`).join('')}
      </div>
      <p class="aide">Abonnements annuels : on te prévient aussi 2 semaines avant. Essais gratuits : 3 jours et la veille, toujours.</p>
      <label class="rangee"><span>Heure des rappels</span>
        <select id="m-heure">${Array.from({ length: 15 }, (_, k) => k + 7).map((h) => `<option value="${h}"${(p.heure ?? 9) === h ? ' selected' : ''}>${h} h</option>`).join('')}</select>
      </label>
    </section>

    <section class="reglages apparait">
      <h2>Comment te prévenir</h2>
      <div class="canal">
        <span class="canal-ico">${ico('i-cloche')}</span>
        <span class="canal-txt"><b>Notifications</b><small>${etatNotif}${notif === 'granted' ? ' · avec « Je garde » et « Résilier » dans la notification' : ''}</small></span>
        ${notif === 'granted' ? `<button class="btn-mini" data-act="tester-notif">Tester</button>` : notif === 'default' ? `<button class="btn-mini btn-mini-plein" data-act="activer-notif">Activer</button>` : ''}
      </div>
      <div class="canal">
        <span class="canal-ico">${ico('i-agenda')}</span>
        <span class="canal-txt"><b>Agenda du téléphone</b><small>Les rappels sonnent même si Veille est fermée.</small></span>
        <button class="btn-mini" data-act="agenda">Ajouter</button>
      </div>
      ${[['i-mail', 'E-mail', 'Un récapitulatif le lundi, et chaque alerte.'], ['i-bulle', 'WhatsApp', 'L’alerte arrive là où tu lis vraiment tes messages.'], ['i-sms', 'SMS', 'Pour les téléphones sans internet.']].map(([i, n, s]) => `
      <div class="canal est-futur">
        <span class="canal-ico">${ico(i)}</span>
        <span class="canal-txt"><b>${n}</b><small>${s}</small></span>
        <span class="etiquette-futur">version complète</span>
      </div>`).join('')}
      <button class="btn-lien" data-act="apercu-notif">${ico('i-oeil', 'ico-s')} Voir à quoi ressemble une alerte</button>
    </section>

    <section class="reglages apparait">
      <h2>Ton argent</h2>
      <label class="rangee"><span>Jour de paie <small>pour repérer les fins de mois serrées</small></span>
        <select id="m-paie"><option value="">—</option>${Array.from({ length: 31 }, (_, k) => k + 1).map((j) => `<option value="${j}"${p.paie === j ? ' selected' : ''}>le ${j}</option>`).join('')}</select>
      </label>
      <label class="rangee"><span>Devise principale</span>
        <select id="m-devise">${Object.entries(DEVISES).map(([c, d]) => `<option value="${c}"${p.devise === c ? ' selected' : ''}>${d.nom} (${d.sym})</option>`).join('')}</select>
      </label>
    </section>

    <section class="reglages apparait">
      <h2>Trouver ce qui manque</h2>
      <button class="btn-carte" data-act="radar">
        <span class="bc-ico">${ico('i-radar')}</span>
        <span><b>Relancer le Radar</b><small>${etat.radarFait ? `Dernier passage ${quand(ecart(aujourdhui(), versDate(etat.radarFait)))}. ` : ''}Services connus, relevé bancaire, SMS, boîte mail, stores.</small></span>
      </button>
      ${revueDispo() ? `<button class="btn-carte" data-act="revue"><span class="bc-ico">${ico('i-rotation')}</span><span><b>Faire le tri du mois</b><small>Garder, revoir ou couper, abonnement par abonnement.</small></span></button>` : ''}
    </section>

    <section class="reglages apparait">
      <h2>Apparence</h2>
      <div class="segment" role="radiogroup" aria-label="Thème">
        ${[['auto', 'Auto'], ['clair', 'Clair'], ['sombre', 'Nuit']].map(([v, l]) => `<button role="radio" aria-checked="${etat.theme === v}" class="${etat.theme === v ? 'est-choisi' : ''}" data-act="theme" data-v="${v}">${l}</button>`).join('')}
      </div>
    </section>

    <section class="reglages apparait">
      <h2>Tes données</h2>
      <div class="grille-btn">
        <button class="btn-mini" data-act="sauver">${ico('i-telecharger', 'ico-s')} Sauvegarder</button>
        <label class="btn-mini">${ico('i-envoyer', 'ico-s')} Restaurer<input type="file" id="m-restaurer" accept="application/json,.json" hidden></label>
        ${etat.exemple ? `<button class="btn-mini" data-act="commencer-vrai">Effacer l'exemple</button>` : `<button class="btn-mini" data-act="exemple">Voir l'exemple</button>`}
        <button class="btn-mini btn-mini-danger" data-act="effacer">Tout effacer</button>
      </div>
    </section>

    <section class="reglages apparait" id="installer-zone">
      <h2>Installer Veille</h2>
      <p class="aide" id="aide-installer">Sur iPhone : bouton Partager, puis « Sur l'écran d'accueil ». Sur Android : menu ⋮, puis « Installer l'application ». Installée, Veille s'ouvre en plein écran et marche sans réseau.</p>
      <button class="btn-mini btn-mini-plein" data-act="installer" id="btn-installer" hidden>Installer maintenant</button>
    </section>

    <section class="apropos apparait">
      <h2>Cette démo</h2>
      <div class="apropos-col">
        <h3>${ico('i-check', 'ico-s')} Marche déjà</h3>
        <ul>
          <li>Radar : cartes à reconnaître, relevé CSV analysé dans le téléphone, SMS et e-mails collés</li>
          <li>Phrases libres (« netflix 13,49 le 5 »), essais gratuits, frais partagés</li>
          <li>Notifications avec boutons, agenda avec rappels, sauvegarde, hors-ligne</li>
        </ul>
      </div>
      <div class="apropos-col futur">
        <h3>${ico('i-etincelle', 'ico-s')} Version complète</h3>
        <ul>
          <li>Connexion bancaire sécurisée (DSP2 en Europe) : détection automatique chaque jour</li>
          <li>Lecture des reçus dans la boîte mail (accès en lecture seule, sur accord)</li>
          <li>Alertes par e-mail, WhatsApp et SMS ; compte et synchronisation entre appareils</li>
        </ul>
      </div>
    </section>
    <p class="pied">Veille · démo conçue par Bornz Studio</p>
  `;
}

export { delais };

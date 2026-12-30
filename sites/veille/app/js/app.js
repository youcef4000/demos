// Veille : démarrage, onglets, actions.

import {
  etat, enregistrer, surChangement, remplacer, chargerExemple, reinitialiser, normaliser, abo, infos, ajouter, modifier,
  supprimer, resilier, garder, reporter, mettreEnPause, reactiver, prochaines, journaliser, planRotation, suivre, estSuivi,
} from './etat.js';
import { $, $$, esc, argent, quand, dateCourte, dateJour, iso, aujourdhui, plusJours, telecharger, mouvementReduit, vibrer, lireMontant, versDate } from './outils.js';
import { vueAujourdhui, vueAbonnements, vueCalendrier, vueMoi, listeAbos, filtreListe, cal } from './vues.js';
import {
  htmlFiche, htmlResiliation, htmlAjout, htmlJournal, htmlRotation, htmlVerifier, htmlParts, grilleServices, lireFormulaire, cycleDeCle,
} from './feuilles.js';
import { ouvrirFeuille, feuilleActive, fermerTout, toast, banniere, feter, animerCompteurs } from './ui.js';
import { ouvrirAccueil, ouvrirRadar, ouvrirRevue, brancher } from './radar.js';
import { verifierAlertes, synchroniser, notifier, demanderNotif, texteAlerte, fichierAgenda, notifAutorisee } from './alertes.js';
import { lirePhrase, lireTexte, trouverService } from './analyse.js';
import { service, SMS_EXEMPLE } from './catalogue.js';
import { tuile } from './svg.js';
import { aVie, garderDonnees } from './acces.js';
import { ouvrirOffre, ouvrirAgenda } from './offre.js';

const VUES = { aujourdhui: vueAujourdhui, abonnements: vueAbonnements, calendrier: vueCalendrier, moi: vueMoi };
let onglet = 'aujourdhui';
let fiche = null; // { id, entree }
let invitation = null; // beforeinstallprompt

/* ================= Rendu ================= */

function rendre() {
  const v = document.querySelector(`[data-vue="${onglet}"]`);
  v.innerHTML = VUES[onglet]();
  animerCompteurs(v);
  if (onglet === 'moi') majInstaller();
  const nb = etat.journal.filter((j) => j.date >= iso(plusJours(aujourdhui(), -7))).length + aDeciderNb();
  const badge = $('#badge-journal');
  badge.hidden = !nb;
  badge.textContent = nb > 9 ? '9+' : String(nb);
}
const aDeciderNb = () => prochaines(7).filter((p) => p.jours <= 3).length;

function allerA(o, { remonter = true } = {}) {
  const cible = VUES[o] ? o : 'aujourdhui';
  const changer = () => {
    onglet = cible;
    for (const s of $$('[data-vue]')) s.hidden = s.dataset.vue !== onglet;
    for (const b of $$('.onglets [data-onglet]')) {
      const actif = b.dataset.onglet === onglet;
      b.classList.toggle('est-actif', actif);
      if (actif) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
    }
    rendre();
    if (remonter) { window.scrollTo({ top: 0 }); $('#defile').scrollTop = 0; }
  };
  if (document.startViewTransition && !mouvementReduit() && cible !== onglet) document.startViewTransition(changer);
  else changer();
  if (location.hash.slice(1) !== cible) history.replaceState(null, '', `#${cible}`);
}

surChangement(() => {
  rendre();
  if (fiche && feuilleActive() === fiche.entree) {
    const a = abo(fiche.id);
    if (a) { fiche.entree.maj(htmlFiche(a)); animerCompteurs(fiche.entree.corps); } else fiche.entree.fermer();
  }
  synchroniser();
});
brancher(() => { enregistrer(); });

/* ================= Thème ================= */

function appliquerTheme() {
  const t = etat.theme || 'auto';
  document.documentElement.dataset.theme = t;
  const sombre = t === 'sombre' || (t === 'auto' && matchMedia('(prefers-color-scheme: dark)').matches);
  $('meta[name="theme-color"]:not([media])')?.setAttribute('content', sombre ? '#0e0d1c' : '#f4f2fa');
}
matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change', appliquerTheme);

/* ================= Feuilles ================= */

function ouvrirFiche(id) {
  const a = abo(id);
  if (!a) return;
  if (fiche && feuilleActive() === fiche.entree) { fiche.id = id; fiche.entree.maj(htmlFiche(a)); fiche.entree.feuille.scrollTop = 0; return; }
  const entree = ouvrirFeuille(htmlFiche(a), { titre: a.nom, classe: 'feuille-fiche', surFermer: () => { if (fiche?.entree === entree) fiche = null; } });
  fiche = { id, entree };
}

function ouvrirResiliation(id) {
  const a = abo(id);
  if (!a) return;
  ouvrirFeuille(htmlResiliation(a), { titre: `Résilier ${a.nom}` });
}

function ouvrirAjout({ modifier: aModifier = null } = {}) {
  const f = ouvrirFeuille(htmlAjout({ modifier: aModifier }), { titre: aModifier ? `Modifier ${aModifier.nom}` : 'Ajouter un abonnement', classe: 'feuille-ajout' });
  const form = f.corps.querySelector('#a-form');
  const note = f.corps.querySelector('#a-note');
  const touches = new Set();
  const champ = (n) => form.elements[n];

  const majTuile = () => {
    const nom = champ('nom').value || '?';
    const sid = champ('service').value || trouverService(nom)?.id || null;
    f.corps.querySelector('#a-tuile').innerHTML = tuile({ nom, service: sid });
  };
  const majEssai = () => {
    const e = champ('essai').checked;
    form.querySelector('[data-si="essai"]').hidden = !e;
    form.querySelector('[data-si="pas-essai"]').hidden = e;
  };
  const poser = (n, v) => { if (!touches.has(n) && v != null && champ(n)) champ(n).value = v; };
  const remplir = (r, { force = false } = {}) => {
    if (!r) return;
    if (force) touches.clear();
    if (r.nom) poser('nom', r.nom);
    poser('plan', r.plan ?? '');
    champ('service').value = r.service || '';
    const m = r.montant ?? r.montantSuggere ?? null;
    poser('montant', m != null ? String(m).replace('.', ',') : '');
    if (r.devise) poser('devise', r.devise);
    if (r.cycle) {
      const k = `${r.cycle.n}${r.cycle.u}`;
      if (![...champ('cycle').options].some((o) => o.value === k)) champ('cycle').add(new Option(k, k));
      poser('cycle', k);
    }
    if (!touches.has('essai')) champ('essai').checked = !!r.essai;
    if (r.essai?.fin) poser('finEssai', r.essai.fin);
    poser('prochaine', r.ancre || '');
    poser('personnes', String(r.partage?.personnes || 1));
    majEssai();
    majTuile();
    note.textContent = r.montant == null && r.montantSuggere != null ? `Montant pré-rempli avec le prix courant indicatif de ${r.nom} : vérifie-le.` : '';
  };

  form.addEventListener('input', (e) => {
    if (e.target.name) touches.add(e.target.name);
    if (e.target.name === 'nom') { champ('service').value = trouverService(e.target.value)?.id || ''; majTuile(); }
    if (e.target.name === 'essai') majEssai();
  });
  form.addEventListener('change', (e) => { if (e.target.name === 'essai') majEssai(); });

  const phrase = f.corps.querySelector('#a-phrase');
  phrase?.addEventListener('input', () => {
    touches.clear();
    remplir(lirePhrase(phrase.value));
  });
  phrase?.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); form.requestSubmit(); } });
  setTimeout(() => phrase?.focus({ preventScroll: true }), 350);

  const texte = f.corps.querySelector('#a-texte');
  texte?.addEventListener('input', () => {
    const [r] = lireTexte(texte.value);
    if (r) { touches.clear(); remplir({ ...r, plan: '' }); note.textContent = `Lu dans le texte : ${r.origine.toLowerCase()}.`; }
  });
  f.corps.querySelector('#a-cherche')?.addEventListener('input', (e) => { f.corps.querySelector('#a-grille').innerHTML = grilleServices(e.target.value); });

  f.corps.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'exemple-phrase') { phrase.value = b.dataset.p; phrase.dispatchEvent(new Event('input')); }
    if (act === 'voie-coller') { const z = f.corps.querySelector('#a-coller'); z.hidden = !z.hidden; f.corps.querySelector('#a-services').hidden = true; if (!z.hidden) texte.focus(); }
    if (act === 'voie-liste') { const z = f.corps.querySelector('#a-services'); z.hidden = !z.hidden; f.corps.querySelector('#a-coller').hidden = true; }
    if (act === 'exemple-sms') { texte.value = SMS_EXEMPLE; texte.dispatchEvent(new Event('input')); }
    if (act === 'choisir-service') {
      const s = service(b.dataset.s);
      touches.clear();
      remplir({ nom: s.nom, service: s.id, montantSuggere: s.prix, cycle: s.cycle, plan: '' });
      f.corps.querySelector('#a-services').hidden = true;
      form.scrollIntoView({ behavior: mouvementReduit() ? 'auto' : 'smooth', block: 'start' });
      champ('montant').focus({ preventScroll: true });
    }
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const d = lireFormulaire(form);
    if (!d.nom) { note.textContent = 'Il manque le nom.'; champ('nom').focus(); return; }
    if (Number.isNaN(d.montant)) { note.textContent = 'Le montant ne ressemble pas à un nombre.'; champ('montant').focus(); return; }
    if (!d.service) d.service = trouverService(d.nom)?.id || null;
    if (aModifier) {
      const patch = { ...d };
      if (d.essai) patch.statut = 'essai';
      else if (aModifier.statut === 'essai') patch.statut = 'actif';
      if (!d.essai) patch.essai = null;
      if (aModifier.statut === 'resilie' || aModifier.statut === 'pause') delete patch.statut;
      delete patch.source;
      modifier(aModifier.id, patch);
      enregistrer();
      f.fermer();
      toast(`${esc(d.nom)} mis à jour.`, { icone: 'i-check' });
    } else {
      if (phrase?.value.trim()) d.source = 'phrase';
      const a = ajouter(d);
      journaliser(`${a.nom} ajouté`, a.montant != null ? `${argent(a.montant, a.devise)} ${a.statut === 'essai' ? 'après l’essai' : ''}`.trim() : 'Montant à compléter.', 'info');
      enregistrer();
      f.fermer();
      const i = infos(a);
      garderDonnees();
      toast(i.prochaine
        ? estSuivi(a) ? `${esc(a.nom)} ajouté. On te prévient avant le ${dateJour(i.prochaine)}.` : `${esc(a.nom)} ajouté, sans rappel : la version gratuite en surveille 3.`
        : `${esc(a.nom)} ajouté. Il manque la date : complète-la quand tu la vois.`, { icone: 'i-check', action: 'Voir', surAction: () => ouvrirFiche(a.id) });
    }
  });
  majEssai();
}

/* ================= Actions ================= */

function annulable(texte, avant, icone = 'i-check') {
  toast(texte, { icone, action: 'Annuler', surAction: () => { remplacer(avant); toast('Annulé.'); } });
}
const instantane = () => JSON.parse(JSON.stringify(etat));

const ACTIONS = {
  fiche: (b) => ouvrirFiche(b.dataset.id),
  garder: (b) => {
    const avant = instantane();
    const a = abo(b.dataset.id);
    const i = garder(a.id);
    journaliser(`${a.nom} gardé`, i.prochaine ? `Prélèvement du ${dateCourte(i.prochaine)} confirmé.` : 'Confirmé.', 'garde');
    enregistrer();
    vibrer(12);
    annulable(`${esc(a.nom)} gardé. On te laisse tranquille jusqu'au prochain cycle.`, avant);
  },
  resilier: (b) => ouvrirResiliation(b.dataset.id),
  'resilie-ok': (b) => {
    const avant = instantane();
    const { a, gainAn } = resilier(b.dataset.id);
    enregistrer();
    fermerTout();
    feter(gainAn ? `+ ${argent(gainAn, a.devise)}` : 'Résilié', gainAn ? `gardés sur un an, sans ${a.nom}` : `${a.nom} ne sera plus prélevé`);
    setTimeout(() => annulable(`${esc(a.nom)} résilié.`, avant, 'i-etincelle'), 1800);
  },
  reporter: (b) => {
    const avant = instantane();
    const a = abo(b.dataset.id);
    reporter(a.id, 1);
    enregistrer();
    annulable(`On t'en reparle demain pour ${esc(a.nom)}.`, avant, 'i-sablier');
  },
  'reporter-soir': (b) => { reporter(b.dataset.id, 1); enregistrer(); fermerTout(); toast('Promis : on te le redemande demain matin.', { icone: 'i-sablier' }); },
  ajout: () => ouvrirAjout(),
  modifier: (b) => ouvrirAjout({ modifier: abo(b.dataset.id) }),
  pause: (b) => { const avant = instantane(); mettreEnPause(b.dataset.id); enregistrer(); annulable('En pause : plus d’alerte, plus compté dans le total.', avant, 'i-pause'); },
  reactiver: (b) => { reactiver(b.dataset.id); enregistrer(); toast('Réactivé.', { icone: 'i-check' }); },
  supprimer: (b) => {
    const avant = instantane();
    const a = abo(b.dataset.id);
    supprimer(a.id);
    enregistrer();
    fermerTout();
    annulable(`${esc(a.nom)} supprimé.`, avant, 'i-poubelle');
  },
  'pas-a-moi': (b) => {
    const avant = instantane();
    const a = abo(b.dataset.id);
    supprimer(a.id);
    journaliser(`${a.nom} vérifié`, 'Pas à toi : retiré de la liste.', 'info');
    enregistrer();
    if (fiche?.id === a.id) fiche.entree.fermer();
    const v = feuilleActive();
    if (v?.corps.querySelector('.verifier')) v.maj(htmlVerifier());
    annulable(`${esc(a.nom)} retiré : tu ne l'as pas.`, avant);
  },
  partage: (b) => {
    const a = abo(b.dataset.id);
    const n = Math.min(12, Math.max(1, (a.partage?.personnes || 1) + Number(b.dataset.d)));
    a.partage = n > 1 ? { personnes: n } : null;
    enregistrer();
  },
  'delai-abo': (b) => {
    const a = abo(b.dataset.id);
    const v = Number(b.dataset.v);
    const s = new Set(a.alertes?.length ? a.alertes : etat.profil.alertes);
    s.has(v) ? s.delete(v) : s.add(v);
    a.alertes = s.size ? [...s].sort((x, y) => y - x) : null;
    enregistrer();
  },
  offre: () => ouvrirOffre('rappels', { apres: enregistrer }),
  'offre-code': () => ouvrirOffre('code', { apres: enregistrer }),
  suivre: (b) => { const a = abo(b.dataset.id); suivre(a.id); enregistrer(); toast(`${esc(a.nom)} est maintenant surveillé.`, { icone: 'i-cloche' }); },
  agenda: () => ouvrirAgenda(),
  'agenda-fichier': () => {
    telecharger('veille-rappels.ics', fichierAgenda(), 'text/calendar;charset=utf-8');
    etat.profil.canaux.agenda = true;
    enregistrer({ silencieux: true });
    toast('Fichier agenda prêt : ouvre-le pour ajouter tous les rappels.', { icone: 'i-agenda', duree: 5200 });
  },
  'agenda-abo': (b) => {
    const a = abo(b.dataset.id);
    if (!estSuivi(a)) return ouvrirOffre('rappels', { apres: enregistrer });
    telecharger(`veille-${a.nom.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.ics`, fichierAgenda([a]), 'text/calendar;charset=utf-8');
    toast(`Rappel de ${esc(a.nom)} prêt pour ton agenda.`, { icone: 'i-agenda' });
  },
  'agenda-rotation': () => {
    telecharger('veille-rotation.ics', fichierRotation(), 'text/calendar;charset=utf-8');
    toast('Le plan de rotation est prêt pour ton agenda.', { icone: 'i-agenda' });
  },
  journal: () => ouvrirFeuille(htmlJournal(), { titre: 'Alertes' }),
  'apercu-notif': () => apercuAlerte(false),
  'tester-notif': () => apercuAlerte(true),
  'activer-notif': async () => {
    const r = await demanderNotif();
    toast(r === 'granted' ? 'Notifications activées.' : 'Notifications refusées. L’agenda marche aussi.', { icone: 'i-cloche' });
    rendre();
    if (r === 'granted') apercuAlerte(true);
  },
  radar: () => { fermerTout(); setTimeout(() => ouvrirRadar(), 60); },
  revue: () => { if (!aVie() && !etat.exemple) return ouvrirOffre('tri', { apres: enregistrer }); fermerTout(); setTimeout(ouvrirRevue, 60); },
  verifier: () => ouvrirFeuille(htmlVerifier(), { titre: 'À vérifier' }),
  rotation: () => !aVie() && !etat.exemple ? ouvrirOffre('rotation', { apres: enregistrer }) : ouvrirFeuille(htmlRotation(), { titre: 'Mode rotation' }),
  parts: (b) => ouvrirFeuille(htmlParts(abo(b.dataset.id)), { titre: 'Demander les parts' }),
  onglet: (b) => { fermerTout(); allerA(b.dataset.id); },
  filtre: (b) => { filtreListe.filtre = b.dataset.f; rendre(); },
  tri: () => { filtreListe.tri = { date: 'prix', prix: 'nom', nom: 'date' }[filtreListe.tri]; rendre(); },
  mois: (b) => { cal.mois = new Date(cal.mois.getFullYear(), cal.mois.getMonth() + Number(b.dataset.d), 1); cal.jour = null; rendre(); },
  jour: (b) => { cal.jour = cal.jour === b.dataset.j ? null : b.dataset.j; rendre(); },
  delai: (b) => {
    const v = Number(b.dataset.v);
    const s = new Set(etat.profil.alertes);
    s.has(v) ? s.delete(v) : s.add(v);
    if (!s.size) return toast('Garde au moins une alerte.', { icone: 'i-info' });
    etat.profil.alertes = [...s].sort((x, y) => y - x);
    enregistrer();
  },
  theme: (b) => { etat.theme = b.dataset.v; appliquerTheme(); enregistrer(); },
  sauver: () => {
    telecharger(`veille-sauvegarde-${iso(aujourdhui())}.json`, JSON.stringify({ app: 'veille', version: 1, ...etat }, null, 2), 'application/json');
    toast('Sauvegarde téléchargée.', { icone: 'i-telecharger' });
  },
  effacer: () => {
    if (!confirm('Effacer tous tes abonnements et réglages de ce téléphone ?')) return;
    reinitialiser();
    fermerTout();
    allerA('aujourdhui');
    setTimeout(ouvrirAccueil, 200);
  },
  exemple: () => { if (etat.abos.length && !confirm('L’exemple remplace tes abonnements sur cet écran. Fais d’abord une sauvegarde. Continuer ?')) return; chargerExemple(); allerA('aujourdhui'); toast('Voici un exemple. Tes propres abonnements : « Utiliser les miens ».', { icone: 'i-lune' }); },
  'commencer-vrai': () => {
    if (!confirm("Effacer le profil d'exemple et commencer avec tes abonnements ?")) return;
    reinitialiser();
    etat.accueilVu = true;
    enregistrer();
    fermerTout();
    allerA('aujourdhui');
    setTimeout(() => ouvrirRadar(), 200);
  },
  installer: async () => {
    if (!invitation) return;
    invitation.prompt();
    await invitation.userChoice.catch(() => {});
    invitation = null;
    majInstaller();
  },
  copier: async (b) => {
    try { await navigator.clipboard.writeText(b.dataset.texte); toast('Copié.', { icone: 'i-copier' }); }
    catch { toast('Copie impossible ici : sélectionne le texte à la main.', { icone: 'i-info' }); }
  },
};

document.addEventListener('click', (e) => {
  const lien = e.target.closest('.onglets [data-onglet]');
  if (lien) { e.preventDefault(); fermerTout(); allerA(lien.dataset.onglet); return; }
  const b = e.target.closest('[data-act]');
  if (!b || b.disabled) return;
  // Les feuilles plein écran (Radar, tri, accueil) gèrent leurs propres boutons
  if (b.closest('.feuille-pleine') || b.closest('.feuille-ajout .ajout') && ['exemple-phrase', 'voie-coller', 'voie-liste', 'exemple-sms', 'choisir-service'].includes(b.dataset.act)) return;
  const f = ACTIONS[b.dataset.act];
  if (f) { e.preventDefault(); f(b); }
});
document.addEventListener('keydown', (e) => {
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('g[role="button"]')) { e.preventDefault(); ACTIONS[e.target.dataset.act]?.(e.target); }
});

document.addEventListener('input', (e) => {
  const t = e.target;
  if (t.id === 'q-abos') { filtreListe.q = t.value; $('#liste-abos').innerHTML = listeAbos(); }
  if (t.dataset?.act === 'usage') {
    const v = Number(t.value);
    t.style.setProperty('--p', (v / 30).toFixed(3));
    t.nextElementSibling.textContent = v === 0 ? 'jamais' : v >= 30 ? 'tous les jours' : `${v} fois`;
  }
});
document.addEventListener('change', (e) => {
  const t = e.target;
  if (t.dataset?.act === 'usage') { const a = abo(t.dataset.id); a.usage = Number(t.value); enregistrer(); }
  if (t.id === 'm-prenom') { etat.profil.prenom = t.value.trim().slice(0, 30); enregistrer(); }
  if (t.id === 'm-heure') { etat.profil.heure = Number(t.value); enregistrer(); }
  if (t.id === 'm-paie') { etat.profil.paie = Number(t.value) || null; enregistrer(); }
  if (t.id === 'm-devise') { etat.profil.devise = t.value; enregistrer(); }
  if (t.id === 'm-restaurer' && t.files[0]) {
    t.files[0].text().then((txt) => {
      try {
        const d = JSON.parse(txt);
        if (d.app !== 'veille' || !Array.isArray(d.abos)) throw new Error('format');
        delete d.app; delete d.version;
        remplacer(d);
        toast(`Sauvegarde restaurée : ${d.abos.length} abonnements.`, { icone: 'i-check' });
      } catch { toast("Ce fichier n'est pas une sauvegarde de Veille.", { icone: 'i-info' }); }
    });
  }
});

/* ================= Alertes ================= */

function apercuAlerte(vraie) {
  const p = prochaines(60)[0];
  if (!p) return toast('Ajoute un abonnement avec une date pour voir une alerte.', { icone: 'i-info' });
  const i = infos(p.abo);
  const { titre, corps } = texteAlerte(p.abo, i);
  banniere({ titre: esc(titre), corps: esc(corps), id: p.abo.id });
  if (vraie && notifAutorisee()) notifier(p.abo, i, { test: true });
}

function fichierRotation() {
  const r = planRotation(6);
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Veille//Rotation//FR', 'CALSCALE:GREGORIAN'];
  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  r.plan.forEach((p, k) => {
    const suivant = r.plan[k + 1];
    if (!suivant) return;
    const d = new Date(p.mois.getFullYear(), p.mois.getMonth(), 25);
    if (d < aujourdhui()) return;
    const ds = iso(d).replace(/-/g, '');
    const de = iso(plusJours(d, 1)).replace(/-/g, '');
    L.push('BEGIN:VEVENT', `UID:rotation-${ds}@veille`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${ds}`, `DTEND;VALUE=DATE:${de}`,
      `SUMMARY:Rotation : résilie ${p.abo.nom}\\, reprends ${suivant.abo.nom} le 1er`,
      'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Rotation Veille', `TRIGGER:PT${etat.profil.heure ?? 9}H`, 'END:VALARM', 'END:VEVENT');
  });
  L.push('END:VCALENDAR');
  return L.join('\r\n') + '\r\n';
}

async function alertesALouverture() {
  const dues = await verifierAlertes();
  if (!dues.length) return;
  const d = dues.sort((x, y) => x.i.jours - y.i.jours)[0];
  const { titre, corps } = texteAlerte(d.a, d.i);
  setTimeout(() => banniere({ titre: esc(titre), corps: esc(corps), id: d.a.id }), 1400);
}

function actionDepuisNotif(id, action) {
  const a = abo(id);
  if (!a) return;
  if (action === 'garder') ACTIONS.garder({ dataset: { id } });
  else if (action === 'resilier') ouvrirResiliation(id);
  else ouvrirFiche(id);
}

/* ================= Installation ================= */

window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); invitation = e; majInstaller(); });
function majInstaller() {
  const b = $('#btn-installer');
  if (b) b.hidden = !invitation;
  const zone = $('#installer-zone');
  if (zone && matchMedia('(display-mode: standalone)').matches) zone.hidden = true;
}

/* ================= Démarrage ================= */

function demarrer() {
  appliquerTheme();
  normaliser();
  allerA(location.hash.slice(1) || 'aujourdhui', { remonter: false });
  window.addEventListener('hashchange', () => { if (location.hash.slice(1) !== onglet) allerA(location.hash.slice(1)); });

  // La barre du haut prend une bordure dès qu'on défile
  const barre = $('.barre-haut');
  const surDefile = () => barre.classList.toggle('est-detachee', (window.scrollY || $('#defile').scrollTop) > 8);
  window.addEventListener('scroll', surDefile, { passive: true });
  $('#defile').addEventListener('scroll', surDefile, { passive: true });

  const eclosion = $('#eclosion');
  setTimeout(() => { eclosion?.classList.add('fini'); setTimeout(() => eclosion?.remove(), 700); }, mouvementReduit() ? 0 : 900);

  const p = new URLSearchParams(location.search);
  // Monnaie de départ selon le pays du téléphone (Suisse, Canada) ; elle se change dans « Moi »
  if (!etat.accueilVu && !etat.abos.length) etat.profil.devise = { ch: 'CHF', ca: 'CAD' }[(navigator.language || '').slice(3, 5).toLowerCase()] || etat.profil.devise;
  const nettoyer = () => history.replaceState(null, '', location.pathname + location.hash);
  setTimeout(() => {
    const oui = (p.get('oui') || '').split(',').filter(Boolean).slice(0, 30);
    if (oui.length) { etat.accueilVu = true; enregistrer({ silencieux: true }); ouvrirRadar(oui); }
    else if (!etat.accueilVu && !etat.abos.length) ouvrirAccueil();
    else if (p.get('abo')) actionDepuisNotif(p.get('abo'), p.get('action'));
    else if (p.get('ajout')) ouvrirAjout();
    else if (p.get('radar')) ouvrirRadar();
    if ([...p.keys()].length) nettoyer();
  }, mouvementReduit() ? 0 : 950);

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('sw.js').catch(() => {});
    navigator.serviceWorker.addEventListener('message', (e) => {
      if (e.data?.type === 'notif') actionDepuisNotif(e.data.id, e.data.action);
    });
  }
  // Accès ouvert dans un autre onglet (la page « merci ») : on met l'écran à jour
  window.addEventListener('storage', (e) => { if (e.key === 'veille:acces') { rendre(); synchroniser(); } });
  if (etat.accueilVu || etat.abos.length) alertesALouverture();
  synchroniser();

  // Retour sur l'appli un autre jour : on recalcule tout
  let jour = iso(aujourdhui());
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (iso(aujourdhui()) !== jour) { jour = iso(aujourdhui()); normaliser(); enregistrer(); }
    alertesALouverture();
  });
}

demarrer();

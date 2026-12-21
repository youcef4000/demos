import { t, existe, definirLangue, langue } from './textes.js';
import { icone } from './icones.js';
import { nomMetier, phraseMetier, metier as leMetier } from './metiers.js';
import { lieux } from './wilayas.js';
import { etat, sauver, effacerTout, noter, nouvelId, jourIso, prochaine } from './etat.js';
import { normaliserTel } from './moteur.js';
import { decoder, lienCarte, lireVcf } from './carte.js';
import { source } from './source.js';
import * as V from './vues.js';
import { e, $, $$, prenom, metiersDe, lieuDe, dateCourte, definirAnnuaire, contactDe, nomCommun, bouton, dire, ouvrir, fermer, choix, vide } from './ui.js';

const ecran = $('#ecran');
let filtres = {}, invite = null, enCours = null, recuesVues = [], sollVues = [], tour = 0;

// ── Outils ─────────────────────────────────────────────────────────────────────────────
const avenir = () => etat.travaux.filter((w) => !w.fait).sort((a, b) => a.date.localeCompare(b.date));
const minuscule = (s) => (langue() === 'ar' ? s : s.charAt(0).toLowerCase() + s.slice(1));
function aller(url) { const a = document.createElement('a'); a.href = url; if (!url.startsWith('tel:')) { a.target = '_blank'; a.rel = 'noopener'; } a.click(); }
const whatsapp = (tel, texte) => aller(`https://wa.me/${tel ? tel.slice(1) : ''}?text=${encodeURIComponent(texte)}`);
async function partager(texte) {
  if (navigator.share) { try { await navigator.share({ text: texte }); return; } catch (x) { if (x.name === 'AbortError') return; } }
  whatsapp('', texte);
}
function erreur(x) { console.error(x); const k = `err_${x?.code}`; dire(x?.code === 'hors_ligne' ? t('hors_ligne') : existe(k) ? t(k) : t('erreur')); }

function appliquerLangue() {
  definirLangue(etat.langue || (new URLSearchParams(location.search).get('lang') === 'ar' || (!location.search && navigator.language?.startsWith('ar')) ? 'ar' : 'fr'));
  document.documentElement.lang = langue();
  document.documentElement.dir = langue() === 'ar' ? 'rtl' : 'ltr';
}
function coquille() {
  const cherche = etat.role === 'cherche', ici = location.hash || '#/';
  const onglets = [['#/', cherche ? 'nav_accueil' : 'nav_trouver', cherche ? 'house' : 'search'], ['#/demandes', 'nav_demandes', 'clipboard-list'], ['#/reseau', 'nav_reseau', 'users'], ...(cherche ? [] : [['#/equipe', 'nav_equipe', 'user-check']]), ['#/moi', 'nav_moi', 'user-round']];
  const actif = (h) => (h === '#/' ? ici === '#/' || /^#\/(m|p)\//.test(ici) : h === '#/demandes' ? ici.startsWith('#/demande') : h === '#/moi' ? /^#\/(moi|profil|carte)/.test(ici) : ici.startsWith(h));
  $('#nav').innerHTML = `<img class="nav-logo" src="../img/logo.svg" alt="Référini" width="132" height="48">${onglets.map(([h, l, i]) => `<a href="${h}" ${actif(h) ? 'aria-current="page"' : ''}>${icone(i)}<span>${t(l)}</span></a>`).join('')}`;
  const montrer = !source.distante && etat.exemples && etat.pret && !etat.bandeauLu;
  $('#bandeau').innerHTML = montrer ? `<span>${t('bandeau_exemple')}</span><button type="button" data-a="expliquer">${t('en_savoir')}</button><button type="button" class="croix" data-a="bandeau-ok" aria-label="${t('fermer')}">${icone('x')}</button>` : '';
}

// ── Navigation ─────────────────────────────────────────────────────────────────────────
async function rendre({ garder = false } = {}) {
  const moi = ++tour, h = location.hash.slice(1) || '/';
  if (h.startsWith('carte=')) { recevoirCarte(h.slice(6)); return; }
  appliquerLangue();
  document.body.classList.toggle('dehors', !etat.pret || (source.distante && !etat.jeton));
  if (source.distante && !etat.jeton) { ecran.innerHTML = V.connexion(enCours?.cx); return; }
  if (!etat.pret) { ecran.innerHTML = V.entree(); return; }
  coquille();
  definirAnnuaire(source.contacts());
  const [chemin, suite = ''] = h.split('?'), [, page = '', id = ''] = chemin.split('/').map(decodeURIComponent), params = new URLSearchParams(suite);
  const y = scrollY;
  let html;
  try {
    if (page === '') {
      if (etat.role === 'cherche') { recuesVues = await source.demandesRecues(); html = V.accueilCherche({ recues: recuesVues }); }
      else html = V.trouver({ ...(await source.compter()), avenir: avenir() });
    } else if (page === 'm' && leMetier(id)) html = V.resultats({ metier: id, liste: await source.chercher({ metier: id }), filtres });
    else if (page === 'p') { const p = await personne(id); html = p ? V.fiche(p) : vide(t('introuvable'), '', `<a class="b b1" href="#/">${t('nav_trouver')}</a>`); }
    else if (page === 'demandes') {
      const onglet = id || (etat.role === 'cherche' ? 'recues' : 'publiees');
      if (onglet === 'recues') recuesVues = await source.demandesRecues();
      html = V.demandes({ onglet, recues: recuesVues, miennes: await source.mesDemandes() });
    } else if (page === 'demande' && id === 'nouvelle') html = V.nouvelleDemande({ m: params.get('m') || '', libre: params.get('libre') || '' });
    else if (page === 'demande') { const d = (await source.mesDemandes()).find((x) => x.id === id); html = d ? V.maDemande(d, await source.reponses(d)) : vide(t('introuvable'), ''); }
    else if (page === 'reseau') { sollVues = await source.sollicitations(); html = V.reseau({ contacts: source.contacts(), portee: await source.reseau(), sollicitations: sollVues }); }
    else if (page === 'equipe') html = V.equipe({ avenir: avenir() });
    else if (page === 'moi') html = V.moi({ installable: !!invite, ios: /iphone|ipad/i.test(navigator.userAgent) && !navigator.standalone });
    else if (page === 'profil') html = V.profil();
    else if (page === 'carte' && etat.moi.nom && etat.moi.metiers.length) html = V.maCarte(await qr(lienCarte(etat.moi)));
    else { location.replace('#/'); return; }
  } catch (x) { if (source.distante && !etat.jeton) { rendre(); return; } erreur(x); html = vide(t('erreur'), '', bouton(t('continuer'), 'recharger', { classe: 'b1' })); }
  if (moi !== tour) return;
  ecran.innerHTML = html;
  document.body.classList.toggle('avec-pied', !!$('.pied', ecran));
  document.title = `${$('h1', ecran)?.textContent || 'Référini'} · Référini`;
  if (garder) scrollTo(0, y); else { scrollTo(0, 0); }
}
// Une personne de l'équipe reste consultable même si la recherche ne la propose plus.
async function personne(id) {
  const p = await source.personne(id);
  if (p) return p;
  const m = etat.equipe.find((x) => x.id === id);
  return m ? { ...m, visibilite: 3, joindre: 'direct', lien: { degre: 1, communs: [], pont: null } } : null;
}
async function qr(url) {
  const { default: qrcode } = await import('./qrcode.js');
  const q = qrcode(0, 'L'); q.addData(url); q.make();
  const n = q.getModuleCount(); let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${x + 2} ${y + 2}h1v1h-1z`;
  return `<svg viewBox="0 0 ${n + 4} ${n + 4}" role="img" aria-label="QR code" shape-rendering="crispEdges"><path fill="#fff" d="M0 0h${n + 4}v${n + 4}H0z"/><path fill="#14223d" d="${d}"/></svg>`;
}

// ── Cartes reçues ──────────────────────────────────────────────────────────────────────
function recevoirCarte(code) {
  const p = decoder(code);
  history.replaceState(null, '', location.pathname + location.search + '#/');
  rendre();
  if (!p) { dire(t('carte_illisible')); return; }
  enCours = { carte: p };
  const r = p.refs.at(-1);
  ouvrir(r ? t('carte_recue', { c: e(r.nom), p: e(p.nom) }) : t('carte_recue_seul', { p: e(p.nom) }), V.carteRecue(p));
}
function suivreCarte(p) {
  enCours = { suivre: p };
  ouvrir(t('recommander_t', { p: e(p.nom.split(' ')[0]) }), V.formPoints('suivre', {}, `<label class="champ"><span>${t('votre_prenom')}</span><input name="prenom" maxlength="24" value="${e(etat.moi.nom.split(' ')[0])}" required></label>`));
}

// ── Messages à un contact ou à une personne ────────────────────────────────────────────
function messageExemple(nom, texte, suite = '') {
  ouvrir(t('ex_msg_t', { p: e(nom) }), `<blockquote class="bulle">${e(texte)}</blockquote><p class="aide">${t('ex_msg', { p: e(nom) })}</p><div class="empile">${suite}${bouton(t('compris'), 'fermer', { classe: suite ? 'b2' : 'b1' })}</div>`);
}
// « Karim voisin » → « Karim » ; « Mme Belkacem » ou « Tonton Rachid » restent entiers.
const TITRES = /^(mme|m\.?|mr|dr|si|el|hadj|hadja|tonton|tata|khali|khalti|ammi|3ammi|cheikh|oncle|tante|السيد|السيدة|الحاج|الحاجة|عمي|خالي|خالتي|سي)$/i;
const salut = (c) => { const n = c?.court || c?.nom || '', un = n.split(' ')[0]; return TITRES.test(un) ? n : un; };
async function ecrireContact(p, cle, texte, question) {
  const c = contactDe({ cle }), nom = c?.court || c?.nom || '';
  if (!c) return;
  if (question) await source.poserQuestion(p, { cle });
  if (c.exemple) messageExemple(nom, texte, question ? bouton(t('ex_reponse'), 'reponse-exemple', { classe: 'b1', data: { id: p.id, cle } }) : '');
  else whatsapp(c.tel, texte);
  if (question) rendre({ garder: true });
}
const garder = (p) => {
  if (etat.equipe.some((x) => x.id === p.id)) return;
  etat.equipe.push({ id: p.id, nom: p.nom, metiers: p.metiers, commune: p.commune, wilaya: p.wilaya, tel: p.tel || '', exemple: !!p.exemple, depuis: Date.now() });
  sauver();
};
function ajouterContacts(liste) {
  let n = 0;
  for (const { nom, tel } of liste) {
    const e164 = normaliserTel(tel);
    if (!e164 || etat.contacts.some((c) => c.tel === e164) || e164 === etat.moi.tel) continue;
    etat.contacts.push({ id: nouvelId(), nom: String(nom || e164).slice(0, 40), tel: e164 }); n++;
  }
  sauver();
  fermer();
  dire(n ? t('contact_ajoute', { n }) : t('contact_aucun'));
  source.majContacts().catch(erreur).finally(() => rendre({ garder: true }));
}
const phraseDe = (p) => phraseMetier(p.metiers[0], langue());

// ── Actions ────────────────────────────────────────────────────────────────────────────
const A = {
  fermer, retour() { if (history.length > 1) history.back(); else location.hash = '#/'; }, recharger: () => rendre(),
  langue() { etat.langue = langue() === 'ar' ? 'fr' : 'ar'; sauver(); rendre({ garder: true }); },
  expliquer: () => ouvrir(t('demo_t'), V.explication()),
  'bandeau-ok'() { etat.bandeauLu = true; sauver(); coquille(); },
  'masquer-exemples'() { etat.exemples = false; sauver(); fermer(); rendre(); },
  wilaya: () => ouvrir(t('ou_etes_vous'), `<form class="formulaire" data-f="wilaya"><label class="champ"><span>${t('wilaya')}</span><select name="wilaya">${V.optionsWilaya(etat.moi.wilaya)}</select></label><button class="b b1 large">${t('enregistrer')}</button></form>`),
  filtre(d) { filtres[d.k] = !filtres[d.k]; rendre({ garder: true }); },
  'sans-filtre'() { filtres = {}; rendre({ garder: true }); },

  async appeler({ id }) {
    const p = await personne(id);
    if (p.exemple) { ouvrir(t('ex_appel_t', { p: e(prenom(p)) }), `<p>${t('ex_appel', { p: e(prenom(p)) })}</p>${bouton(t('compris'), 'fermer', { classe: 'b1 large' })}`); return; }
    const tel = await source.joindre(p); noter('appel');
    if (tel) aller(`tel:${tel}`);
  },
  async ecrire({ id }) {
    const p = await personne(id), c = p.lien.communs[0], v = { p: prenom(p), c: c ? nomCommun(c) : '', m: phraseDe(p), l: lieuDe({ commune: etat.moi.commune, wilaya: etat.moi.wilaya }) };
    const texte = t(c ? 'msg_contact' : 'msg_direct', v);
    if (p.exemple) { messageExemple(prenom(p), texte); return; }
    const tel = await source.joindre(p); noter('appel');
    if (tel) whatsapp(tel, texte);
  },
  async avis({ id, cle }) {
    const p = await personne(id), c = contactDe({ cle });
    await ecrireContact(p, cle, t('msg_avis', { c: salut(c), p: p.nom, m: minuscule(nomMetier(p.metiers[0], langue())), l: lieuDe(p) }), true);
  },
  async passer({ id, cle }) {
    const p = await personne(id), c = contactDe({ cle });
    await ecrireContact(p, cle, t('msg_passer', { c: salut(c), p: p.nom, m: phraseDe(p) }), false);
  },
  'reponse-exemple'({ id, cle }) { etat.questions[`${id}|${cle}`] = { points: ['travaille', 'propre', 'ponctuel'], le: Date.now() }; sauver(); fermer(); rendre({ garder: true }); },
  async garder({ id }) { garder(await personne(id)); dire(t('garde')); rendre({ garder: true }); },
  retirer({ id }) { etat.equipe = etat.equipe.filter((x) => x.id !== id); etat.travaux = etat.travaux.filter((w) => w.pid !== id || w.fait); sauver(); rendre({ garder: true }); },
  async signaler({ id }) { const p = await personne(id); ouvrir(t('signaler_t', { p: e(p.nom) }), `<div class="empile">${[1, 2, 3, 4].map((i) => bouton(t(`signaler_${i}`), 'signaler-ok', { data: { id, m: i } })).join('')}</div>`); },
  async 'signaler-ok'({ id, m }) { await source.signaler(await personne(id), Number(m)); etat.equipe = etat.equipe.filter((x) => x.id !== id); sauver(); fermer(); dire(t('signaler_ok')); location.hash = '#/'; rendre(); },

  // Travaux et rappels
  async confier({ id }) { const p = await personne(id); enCours = { p }; ouvrir(t('confier'), `<p class="l2"><b>${e(p.nom)}</b> · ${e(metiersDe(p))}</p>${V.formTravail(p, { titre: '' })}`); },
  'rappel-travail'({ id }) {
    const w = etat.travaux.find((x) => x.id === id), m = etat.equipe.find((x) => x.id === w.pid); if (!m) return;
    const texte = t('msg_rappel', { p: prenom(m), d: dateCourte(w.date, true), t: w.titre });
    if (m.exemple) messageExemple(prenom(m), texte);
    else if (m.tel) whatsapp(m.tel, texte);
    else source.joindre(m).then((tel) => tel && whatsapp(tel, texte)).catch(erreur);
  },
  terminer({ id }) {
    const w = etat.travaux.find((x) => x.id === id), m = etat.equipe.find((x) => x.id === w.pid);
    w.fait = true;
    const suite = w.rythme && prochaine(w.date, w.rythme);
    if (suite) etat.travaux.push({ id: nouvelId(), pid: w.pid, titre: w.titre, date: suite, rythme: w.rythme, fait: false });
    sauver(); rendre({ garder: true });
    if (suite) dire(t('prochain', { d: dateCourte(suite) }));
    if (m && !etat.avisDonnes[m.id]) { enCours = { p: m }; ouvrir(t('bien_passe'), `<p>${t('bien_passe_d', { p: e(prenom(m)) })}</p>${V.formPoints('avis-fin', { id: m.id })}${bouton(t('plus_tard'), 'fermer', { classe: 'discret' })}`); }
  },
  'qui-dispo': () => ouvrir(t('demander_dispo'), `<ul class="lignes">${etat.equipe.map((m) => `<li><span class="nom-l"><b>${e(m.nom)}</b><small>${e(metiersDe(m))}</small></span>${bouton(t('whatsapp'), 'dispo-membre', { classe: 'b3', ico: 'message-circle', data: { id: m.id } })}</li>`).join('')}</ul>`),
  async 'dispo-membre'({ id }) { const m = etat.equipe.find((x) => x.id === id), texte = t('msg_dispo', { p: prenom(m) }); if (m.exemple) messageExemple(prenom(m), texte); else whatsapp(m.tel || await source.joindre(m), texte); },

  // Demandes
  async 'partager-demande'({ id }) { whatsapp('', V.texteDemande((await source.mesDemandes()).find((x) => x.id === id))); },
  async cloturer({ id }) { await source.cloturer(id); rendre({ garder: true }); },
  async interesse({ id }) {
    const d = recuesVues.find((x) => x.id === id);
    if (!d.exemple && (!etat.moi.nom || !etat.moi.metiers.length)) { location.hash = '#/profil'; return; }
    await source.repondre(d, 'moi'); dire(t('reponse_envoyee')); rendre({ garder: true });
  },
  referer({ id }) {
    const d = recuesVues.find((x) => x.id === id), l = [...etat.equipe].sort((a, b) => b.metiers.includes(d.metier) - a.metiers.includes(d.metier));
    ouvrir(t('qui_referer'), `<p>${t('referer_d')}</p>${l.length ? `<ul class="lignes">${l.map((m) => `<li><span class="nom-l"><b>${e(m.nom)}</b><small>${e(metiersDe(m))}</small></span>${bouton(t('envoyer'), 'referer-ok', { classe: 'b1', data: { id, p: m.id } })}</li>`).join('')}</ul>` : ''}<div class="empile">${bouton(t('envoyer_demande'), 'referer-lien', { classe: 'b3', ico: 'message-circle', data: { id } })}</div>`);
  },
  async 'referer-ok'({ id, p }) { await source.repondre(recuesVues.find((x) => x.id === id), p); fermer(); dire(t('reponse_envoyee')); rendre({ garder: true }); },
  'referer-lien'({ id }) { fermer(); whatsapp('', V.texteDemande(recuesVues.find((x) => x.id === id))); },

  // Réseau
  'ajouter-contacts': () => ouvrir(t('ajouter'), V.ajoutContacts('contacts' in navigator && !!navigator.contacts?.select)),
  async picker() {
    try { const l = await navigator.contacts.select(['name', 'tel'], { multiple: true }); ajouterContacts(l.flatMap((c) => (c.tel || []).map((tel) => ({ nom: c.name?.[0] || '', tel })))); } catch (x) { if (x.name !== 'AbortError') erreur(x); }
  },
  'oter-contact'({ id }) { etat.contacts = etat.contacts.filter((c) => c.id !== id); sauver(); source.majContacts().catch(erreur).finally(() => rendre({ garder: true })); },
  'soll-oui'({ id }) { const s = sollVues.find((x) => x.id === id); ouvrir(t('recommander_t', { p: e(s.personne.nom) }), V.formPoints('sollicitation', { id })); },
  async 'soll-non'({ id }) { const s = sollVues.find((x) => x.id === id); await source.repondreAvis(s, []); dire(t('merci_avis', { c: s.de })); rendre({ garder: true }); },

  // Carte
  referini: () => partager(t('msg_referini', { m: minuscule(metiersDe(etat.moi)), l: lieuDe(etat.moi), u: lienCarte(etat.moi) })),
  'envoyer-carte': () => A.referini(),
  async 'copier-carte'() { try { await navigator.clipboard.writeText(lienCarte(etat.moi)); dire(t('copie')); } catch { prompt(t('copier_lien'), lienCarte(etat.moi)); } },
  'garder-carte'() { const p = enCours.carte; etat.cartes = etat.cartes.filter((c) => !(c.nom === p.nom && c.tel === p.tel)); const id = `carte:${nouvelId()}`; etat.cartes.unshift({ ...p, id, recu: Date.now() }); etat.pret = true; sauver(); fermer(); dire(t('carte_gardee')); location.hash = `#/p/${encodeURIComponent(id)}`; },
  'recommander-recue': () => suivreCarte(enCours.carte),
  async 'recommander-carte'({ id }) { suivreCarte(etat.cartes.find((c) => c.id === id)); },

  // Moi
  async installer() { invite.prompt(); await invite.userChoice; invite = null; rendre({ garder: true }); },
  exporter() { const { jeton, ...copie } = etat, u = URL.createObjectURL(new Blob([JSON.stringify(copie, null, 2)], { type: 'application/json' })), a = document.createElement('a'); a.href = u; a.download = 'referini-mes-donnees.json'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1000); },
  effacer: () => ouvrir(t('effacer_t'), `<p>${t('effacer_d')}</p><div class="empile">${bouton(t('effacer_ok'), 'effacer-ok', { classe: 'b1 danger' })}${bouton(t('annuler'), 'fermer')}</div>`),
  async 'effacer-ok'() { await source.supprimerCompte(); effacerTout(); filtres = {}; fermer(); location.hash = '#/'; rendre(); },
  async deconnexion() { await source.sortir(); location.hash = '#/'; rendre(); },
};

// ── Formulaires ────────────────────────────────────────────────────────────────────────
const F = {
  async entrer(d) { etat.role = d.get('role') || 'recrute'; etat.moi.wilaya = Number(d.get('wilaya')); etat.pret = true; etat.langue = langue(); sauver(); if (source.distante) await source.majProfil(); rendre(); },
  async 'cx-tel'(d) { const tel = normaliserTel(d.get('tel')); if (!tel) return dire(t('tel_invalide')); if (!d.get('accord')) return dire(t('accord_requis')); await source.recevoirCode(tel); enCours = { cx: { tel, etape: 'code' } }; rendre(); },
  async 'cx-code'(d, f) { const r = await source.entrer(f.dataset.tel, d.get('code')); enCours = null; etat.pret = !!r.moi?.wilaya; sauver(); rendre(); },
  chercher(d) { const q = d.get('q').trim(); if (!q) return; const a = $('#suggestions a'); if (a) location.hash = a.getAttribute('href'); },
  async wilaya(d) { etat.moi.wilaya = Number(d.get('wilaya')); etat.moi.commune = ''; sauver(); fermer(); await source.majProfil(); rendre(); },
  async demande(d) {
    const libre = d.get('libre')?.trim(), r = await source.publier({
      id: nouvelId(), metier: libre ? `autre:${libre}` : d.get('metier'), nombre: Number(d.get('nombre')) || 1, quand: d.get('quand'), forme: d.get('forme'),
      wilaya: Number(d.get('wilaya')), commune: d.get('commune').trim(), paie: d.get('paie').trim(), note: d.get('note').trim(), le: Date.now(),
    });
    location.hash = `#/demande/${r.id}`;
  },
  contact(d) { const tel = normaliserTel(d.get('tel')); if (!tel) return dire(t('tel_invalide')); if (!d.get('nom').trim()) return dire(t('nom_requis')); ajouterContacts([{ nom: d.get('nom').trim(), tel }]); },
  async travail(d, f) {
    const p = enCours.p; garder(p);
    etat.travaux.push({ id: nouvelId(), pid: f.dataset.id, titre: d.get('titre').trim(), date: d.get('date'), rythme: d.get('rythme') || null, fait: false });
    noter('travail'); fermer(); dire(t('travail_note'));
    if (source.distante) await source.travail(p, p.metiers[0]);
    if (location.hash === '#/equipe') rendre({ garder: true }); else location.hash = '#/equipe';
  },
  async 'avis-fin'(d, f) { const pts = d.getAll('pt'); if (!pts.length) return dire(t('coche_un')); await source.recommander(enCours.p, pts); etat.avisDonnes[f.dataset.id] = { points: pts, le: Date.now() }; noter('avis'); fermer(); dire(t('enregistre')); },
  async sollicitation(d, f) { const pts = d.getAll('pt'); if (!pts.length) return dire(t('coche_un')); const s = sollVues.find((x) => x.id === f.dataset.id); await source.repondreAvis(s, pts); noter('avis'); fermer(); dire(t('merci_avis', { c: s.de })); rendre({ garder: true }); },
  suivre(d) {
    const pts = d.getAll('pt'); if (!pts.length) return dire(t('coche_un'));
    const p = enCours.suivre, nom = d.get('prenom').trim(); if (!nom) return dire(t('nom_requis'));
    const carte = { ...p, refs: [...(p.refs || []).filter((r) => r.nom !== nom), { nom, points: pts }].slice(-5) };
    noter('avis'); fermer(); partager(t('msg_suivre', { p: p.nom, m: minuscule(metiersDe(p)), l: lieuDe(p), u: lienCarte(carte) }));
  },
  async profil(d) {
    const brut = d.get('tel')?.trim(), tel = brut ? normaliserTel(brut) : '';
    if (brut && !tel) return dire(t('tel_invalide'));
    const libre = d.get('libre').trim();
    const metiers = [...new Set([...d.getAll('metier').filter(Boolean), ...(libre ? [`autre:${libre}`] : [])])].slice(0, 3);
    Object.assign(etat.moi, { nom: d.get('nom').trim(), tel, wilaya: Number(d.get('wilaya')), commune: d.get('commune').trim(), metiers, experience: Number(d.get('experience')) || 0, deplacement: !!d.get('deplacement'), joindre: d.get('joindre') });
    sauver(); await source.majProfil(); dire(t('enregistre'));
    location.hash = metiers.length ? (etat.role === 'cherche' ? '#/' : '#/carte') : '#/moi';
  },
};

// ── Écoute ─────────────────────────────────────────────────────────────────────────────
document.addEventListener('click', async (ev) => {
  const c = ev.target.closest('[data-a]');
  if (c) { ev.preventDefault(); try { await A[c.dataset.a]?.(c.dataset); } catch (x) { erreur(x); } return; }
  if (ev.target.id === 'fenetre') fermer();
});
document.addEventListener('submit', async (ev) => {
  const f = ev.target.closest('[data-f]'); if (!f) return;
  ev.preventDefault();
  const b = $('button:not([type=button])', f); if (b) b.disabled = true;
  try { await F[f.dataset.f]?.(new FormData(f), f); } catch (x) { erreur(x); } finally { if (b) b.disabled = false; }
});
document.addEventListener('input', (ev) => {
  if (ev.target.id === 'q') { const z = $('#suggestions'), q = ev.target.value.trim(); z.hidden = q.length < 2; z.innerHTML = q.length < 2 ? '' : V.suggestions(q); }
});
document.addEventListener('change', async (ev) => {
  const c = ev.target;
  try {
    if (c.id === 'vcf') { const f = c.files[0]; if (f) ajouterContacts(lireVcf(await f.text())); return; }
    if (c.dataset.i === 'relais') { etat.moi.relais = c.checked; sauver(); await source.majProfil(); }
    if (c.dataset.i === 'exemples') { etat.exemples = c.checked; sauver(); coquille(); }
    if (c.name === 'visibilite') { etat.moi.visibilite = Number(c.value); sauver(); await source.majProfil(); }
    if (c.name === 'dispo') { etat.moi.dispo = c.value; etat.moi.dispoLe = Date.now(); sauver(); await source.majProfil(); rendre({ garder: true }); }
    if (c.name === 'role' && c.closest('[data-f="role"]')) { etat.role = c.value; sauver(); await source.majProfil(); coquille(); }
    if (c.name === 'forme') $('#rappel-contrat').hidden = c.value !== 'contrat';
    if (c.name === 'wilaya') { const l = $('#lieux', c.form); if (l) l.innerHTML = lieux(Number(c.value)).map((x) => `<option value="${e(x)}">`).join(''); }
  } catch (x) { erreur(x); }
});
addEventListener('hashchange', () => { fermer(); if (!/^#\/(m|p)\//.test(location.hash)) filtres = {}; rendre(); });
addEventListener('beforeinstallprompt', (ev) => { ev.preventDefault(); invite = ev; if (location.hash === '#/moi') rendre({ garder: true }); });

rendre();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('./sw.js').catch(() => {});

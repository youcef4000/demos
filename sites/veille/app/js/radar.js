// L'accueil, le Radar (retrouver ses abonnements en une minute) et le tri du mois.
// Idée clé : on ne demande pas aux gens de se souvenir, on leur demande de reconnaître.
// Et « je ne sais plus » est une vraie réponse : Veille le vérifie ensuite (relevé, boîte mail, stores).

import { etat, enregistrer, ajouter, actifs, infos, totaux, deviseP, chargerExemple, garder, resilier, journaliser } from './etat.js';
import { SERVICES, PAQUET, service, CATEGORIES, releveExemple, SMS_EXEMPLE } from './catalogue.js';
import { lireReleve, detecterRecurrents, lireTexte, prochaineDepuis } from './analyse.js';
import { esc, argent, libelleCycle, pluriel, aujourdhui, iso, plusJours, vibrer, mouvementReduit, telecharger, quand } from './outils.js';
import { tuile, lune } from './svg.js';
import { ouvrirFeuille, toast, animerCompteurs } from './ui.js';
import { ico, montantGrand } from './vues.js';
import { lienGmail, LIEN_APPLE, LIEN_PLAY, demanderNotif, notifPossible, synchroniser } from './alertes.js';
import { ouvrirOffre, ouvrirAgenda } from './offre.js';
import { aVie, GRATUITS, PRIX, garderDonnees } from './acces.js';

let rafraichirApp = () => {};
export const brancher = (fn) => { rafraichirApp = fn; };

/* ================= Accueil (premier lancement) ================= */

export function ouvrirAccueil() {
  const f = ouvrirFeuille(`
    <div class="accueil">
      <div class="accueil-ciel" aria-hidden="true">
        <span class="etoile" style="--x:12%;--y:18%;--t:0s"></span><span class="etoile" style="--x:82%;--y:12%;--t:.8s"></span>
        <span class="etoile" style="--x:68%;--y:34%;--t:1.6s"></span><span class="etoile" style="--x:22%;--y:42%;--t:2.2s"></span>
        <span class="etoile" style="--x:90%;--y:48%;--t:1.1s"></span>
      </div>
      <div class="accueil-logo">
        <svg class="logo-anime" viewBox="0 0 64 64" aria-hidden="true">
          <path class="la-anneau" d="M48.96 21.4A20 20 0 1 1 32.7 12.01" pathLength="1"/>
          <circle class="la-point" cx="42" cy="14.68" r="3.6"/>
          <circle class="la-ombre" cx="32" cy="32" r="11"/>
          <path class="la-lune" d="M32 21A11 11 0 0 1 32 43A7.04 11 0 0 1 32 21Z"/>
        </svg>
        <span class="accueil-nom">veille</span>
      </div>
      <h1 class="accueil-titre">Plus jamais prélevé <em>par surprise.</em></h1>
      <p class="accueil-sous">Veille retrouve tes abonnements, même ceux que tu as oubliés, et te prévient avant chaque prélèvement. Avec un bouton pour garder, et un pour résilier.</p>
      <div class="accueil-pile" aria-hidden="true">
        <div class="ap-notif" style="--i:0"><span class="ap-ico"></span><div><b>Netflix se renouvelle après-demain</b><small>14,99 € · Tu le gardes ?</small></div></div>
        <div class="ap-notif" style="--i:1"><span class="ap-ico"></span><div><b>Fin de l'essai Canva dans 3 jours</b><small>Ensuite 11,99 € par mois</small></div></div>
        <div class="ap-notif" style="--i:2"><span class="ap-ico"></span><div><b>Disney+ a augmenté de 10 %</b><small>9,99 € → 10,99 €</small></div></div>
      </div>
      <div class="accueil-actions">
        <button class="btn-plein btn-grand" data-act="accueil-radar">${ico('i-radar')} Trouver mes abonnements</button>
        <button class="btn-verre-clair" data-act="accueil-exemple">Voir un exemple d’abord</button>
        ${aVie() ? '' : '<button class="btn-lien accueil-code" data-act="accueil-code">J’ai déjà payé : entrer mon code</button>'}
        <p class="accueil-prive">${ico('i-cadenas', 'ico-s')} Sans compte. Tes abonnements restent sur ton téléphone.</p>
      </div>
    </div>`, { classe: 'feuille-pleine feuille-nuit', titre: 'Bienvenue sur Veille', fermable: false });
  f.voile.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    if (b.dataset.act === 'accueil-code') { ouvrirOffre('code', { apres: () => { b.remove(); rafraichirApp(); } }); return; }
    etat.accueilVu = true;
    if (b.dataset.act === 'accueil-exemple') {
      chargerExemple();
      f.fermer();
      setTimeout(() => toast("Voici Léa (inventée) et ses 11 abonnements. Touche une lune.", { icone: 'i-lune', duree: 5200 }), 400);
    } else {
      enregistrer();
      f.fermer();
      setTimeout(() => ouvrirRadar(), 280);
    }
  });
}

/* ================= Le Radar ================= */

/** dejaOui : services déjà touchés sur la page de vente (« ce que je paye »), on ne les redemande pas. */
export function ouvrirRadar(dejaOui = []) {
  const reconnus = dejaOui.map(service).filter((s) => s && !etat.abos.some((a) => a.service === s.id));
  const deja = new Set([...etat.abos.map((a) => a.service), ...reconnus.map((s) => s.id)].filter(Boolean));
  const paquet = PAQUET.filter((id) => !deja.has(id)).map(service);
  const r = {
    etape: 'cartes',
    k: 0,
    oui: reconnus, // services reconnus
    sais: [], // « je ne sais plus »
    trouves: [], // détectés dans un relevé ou un texte
    paquet,
  };
  const f = ouvrirFeuille('', { classe: 'feuille-pleine feuille-radar', titre: 'Radar' });
  const rendre = () => {
    f.maj(r.etape === 'cartes' ? htmlCartes(r) : r.etape === 'sources' ? htmlSources(r) : r.etape === 'confirmer' ? htmlConfirmer(r) : r.etape === 'alertes' ? htmlAlertes() : htmlFin(r));
    f.feuille.scrollTop = 0;
    if (r.etape === 'cartes') brancherGlisse(f, r, rendre);
    animerCompteurs(f.corps);
  };
  rendre();

  f.voile.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    const act = b.dataset.act;
    if (act === 'carte-oui' || act === 'carte-non' || act === 'carte-sais') return repondre(f, r, act.slice(6), rendre);
    if (act === 'carte-retour') {
      if (r.k > 0) {
        r.k--;
        const s = r.paquet[r.k];
        r.oui = r.oui.filter((x) => x !== s);
        r.sais = r.sais.filter((x) => x !== s);
        rendre();
      }
      return;
    }
    if (act === 'vers-sources') { r.etape = 'sources'; return rendre(); }
    if (act === 'vers-confirmer') { r.etape = 'confirmer'; return rendre(); }
    if (act === 'releve-exemple') return analyserReleve(f, r, releveExemple(), 'Relevé d’exemple', rendre);
    if (act === 'telecharger-releve') return telecharger('releve-exemple-veille.csv', '\uFEFF' + releveExemple(), 'text/csv;charset=utf-8');
    if (act === 'sms-exemple') { const t = f.corps.querySelector('#r-texte'); t.value = SMS_EXEMPLE; t.dispatchEvent(new Event('input', { bubbles: true })); return; }
    if (act === 'lire-texte') return analyserTexte(f, r, rendre);
    if (act === 'basculer') { const c = b.closest('.trouve'); const en = c.classList.toggle('est-retire'); b.setAttribute('aria-pressed', String(!en)); b.textContent = en ? 'Remettre' : 'Retirer'; return; }
    if (act === 'enregistrer-radar') { enregistrerRadar(f, r); r.etape = 'alertes'; return rendre(); }
    if (act === 'r-delai') {
      const v = Number(b.dataset.v);
      const s = new Set(etat.profil.alertes);
      s.has(v) ? s.delete(v) : s.add(v);
      if (!s.size) s.add(1);
      etat.profil.alertes = [...s].sort((x, y) => y - x);
      enregistrer({ silencieux: true });
      return rendre();
    }
    if (act === 'r-notif') {
      const res = await demanderNotif();
      toast(res === 'granted' ? 'Notifications activées.' : res === 'denied' ? 'Notifications refusées : tu pourras les activer dans les réglages du navigateur.' : 'Pas de notifications sur ce navigateur : utilise l’agenda.', { icone: 'i-cloche' });
      return rendre();
    }
    if (act === 'r-agenda') return ouvrirAgenda();
    if (act === 'r-offre') return ouvrirOffre('rappels', { apres: () => { synchroniser(); rendre(); } });
    if (act === 'vers-fin') { document.querySelectorAll('.toast').forEach((t) => t.remove()); r.etape = 'fin'; synchroniser(); return rendre(); }
    if (act === 'radar-fini') { f.fermer(); rafraichirApp(); }
  });
  f.voile.addEventListener('change', (e) => {
    if (e.target.id === 'r-fichier' && e.target.files[0]) {
      const fichier = e.target.files[0];
      fichier.text().then((t) => analyserReleve(f, r, t, fichier.name, rendre));
    }
    if (e.target.id === 'r-paie') { etat.profil.paie = Number(e.target.value) || null; enregistrer({ silencieux: true }); }
  });
  f.voile.addEventListener('input', (e) => {
    if (e.target.id === 'r-texte') f.corps.querySelector('[data-act="lire-texte"]').disabled = !e.target.value.trim();
  });
}

function progression(etape) {
  const etapes = ['cartes', 'sources', 'confirmer', 'alertes'];
  const k = etapes.indexOf(etape);
  return `<div class="r-prog" aria-label="Étape ${k + 1} sur 4">${etapes.map((_, i) => `<span class="${i < k ? 'r-fait' : i === k ? 'r-encours' : ''}"></span>`).join('')}</div>`;
}

/* ----- Étape 1 : les cartes ----- */

function htmlCartes(r) {
  const fini = r.k >= r.paquet.length;
  const s = r.paquet[r.k];
  const suivantes = r.paquet.slice(r.k + 1, r.k + 3);
  return `<div class="radar">
    ${progression('cartes')}
    <div class="r-tete">
      <h2>Tu payes pour… ?</h2>
      <p>Pas besoin de te souvenir : reconnais. Glisse à droite si oui, à gauche si non, vers le haut si tu ne sais plus.</p>
    </div>
    <div class="r-compteurs">
      <span class="rc rc-oui">${ico('i-check', 'ico-s')} ${r.oui.length}</span>
      <span class="rc rc-sais">? ${r.sais.length}</span>
      <span class="rc rc-reste">${Math.max(0, r.paquet.length - r.k)} cartes</span>
    </div>
    <div class="paquet" aria-live="polite">
      ${fini ? `<div class="carte-fin">${lune(1, { taille: 64 })}<b>Toutes les cartes sont passées.</b><p>${pluriel(r.oui.length, 'reconnu')}, ${pluriel(r.sais.length, 'à vérifier', 'à vérifier')}.</p></div>` : `
        ${suivantes.reverse().map((x, i) => `<div class="carte carte-dessous" style="--n:${suivantes.length - i}"></div>`).join('')}
        <div class="carte carte-dessus" id="r-carte" style="--c:${s.couleur}" tabindex="0" aria-label="${esc(s.question || `Tu payes ${s.nom} ?`)}">
          <span class="carte-tampon tampon-oui">OUI</span><span class="carte-tampon tampon-non">NON</span><span class="carte-tampon tampon-sais">JE NE SAIS PLUS</span>
          <div class="carte-fond" aria-hidden="true"></div>
          ${tuile({ service: s.id, nom: s.nom }, { taille: 'xl' })}
          <b class="carte-nom">${esc(s.generique ? s.question : s.nom)}</b>
          <span class="carte-cat">${CATEGORIES[s.cat]?.nom || ''}</span>
          ${s.prix != null && deviseP() === 'EUR' ? `<span class="carte-prix">≈ ${argent(s.prix)} ${libelleCycle(s.cycle, true)}<small>prix courant indicatif</small></span>` : s.generique ? '<span class="carte-prix"><small>On oublie souvent celui-là</small></span>' : ''}
        </div>`}
    </div>
    <div class="r-boutons">
      <button class="r-btn r-non" data-act="carte-non" aria-label="Non"${fini ? ' disabled' : ''}>${ico('i-croix')}</button>
      <button class="r-btn r-sais" data-act="carte-sais" aria-label="Je ne sais plus"${fini ? ' disabled' : ''}><span>?</span></button>
      <button class="r-btn r-oui" data-act="carte-oui" aria-label="Oui, je le paye"${fini ? ' disabled' : ''}>${ico('i-check')}</button>
    </div>
    <div class="r-bas">
      <button class="btn-lien" data-act="carte-retour"${r.k ? '' : ' disabled'}>${ico('i-retour', 'ico-s')} Annuler</button>
      <button class="btn-plein" data-act="vers-sources">${fini ? 'Continuer' : 'Passer à la suite'} ${ico('i-fleche', 'ico-s')}</button>
    </div>
  </div>`;
}

function repondre(f, r, rep, rendre) {
  const s = r.paquet[r.k];
  if (!s) return;
  const carte = f.corps.querySelector('#r-carte');
  if (rep === 'oui') r.oui.push(s);
  if (rep === 'sais') r.sais.push(s);
  vibrer(rep === 'oui' ? 14 : 6);
  r.k++;
  if (carte && !mouvementReduit()) {
    carte.classList.add(`part-${rep}`);
    setTimeout(rendre, 230);
  } else rendre();
}

function brancherGlisse(f, r, rendre) {
  const c = f.corps.querySelector('#r-carte');
  if (!c) return;
  let x0 = 0, y0 = 0, dx = 0, dy = 0, actif = false;
  c.addEventListener('pointerdown', (e) => {
    actif = true; x0 = e.clientX; y0 = e.clientY; dx = dy = 0;
    c.setPointerCapture(e.pointerId);
    c.classList.add('tenue');
  });
  c.addEventListener('pointermove', (e) => {
    if (!actif) return;
    dx = e.clientX - x0; dy = e.clientY - y0;
    c.style.transform = `translate(${dx}px, ${dy}px) rotate(${dx / 14}deg)`;
    c.dataset.vers = dy < -60 && Math.abs(dy) > Math.abs(dx) ? 'sais' : dx > 40 ? 'oui' : dx < -40 ? 'non' : '';
  });
  const lacher = () => {
    if (!actif) return;
    actif = false;
    c.classList.remove('tenue');
    const rep = dy < -90 && Math.abs(dy) > Math.abs(dx) ? 'sais' : dx > 100 ? 'oui' : dx < -100 ? 'non' : null;
    if (rep) {
      c.style.transition = 'transform .28s ease-out, opacity .28s';
      c.style.transform = rep === 'sais' ? `translate(${dx}px, -120vh)` : `translate(${Math.sign(dx) * 140}vw, ${dy}px) rotate(${dx / 8}deg)`;
      c.style.opacity = '0';
      const s = r.paquet[r.k];
      if (rep === 'oui') r.oui.push(s);
      if (rep === 'sais') r.sais.push(s);
      vibrer(rep === 'oui' ? 14 : 6);
      r.k++;
      setTimeout(rendre, 200);
    } else {
      c.style.transform = '';
      c.dataset.vers = '';
    }
  };
  c.addEventListener('pointerup', lacher);
  c.addEventListener('pointercancel', lacher);
  c.addEventListener('keydown', (e) => {
    const k = { ArrowRight: 'oui', ArrowLeft: 'non', ArrowUp: 'sais' }[e.key];
    if (k) { e.preventDefault(); repondre(f, r, k, rendre); }
  });
}

/* ----- Étape 2 : les sources ----- */

function htmlSources(r) {
  return `<div class="radar">
    ${progression('sources')}
    <div class="r-tete">
      <h2>Ceux qu'on oublie ne sont pas sur les cartes.</h2>
      <p>Ils se cachent dans ton relevé, ta boîte mail et les stores. Choisis une ou plusieurs pistes, ou passe.</p>
    </div>
    ${r.trouves.length ? `<div class="r-deja">${ico('i-etincelle', 'ico-s')} ${pluriel(r.trouves.length, 'abonnement trouvé', 'abonnements trouvés')} dans tes documents</div>` : ''}

    <div class="source">
      <div class="source-tete"><span class="source-ico">${ico('i-fichier')}</span><div><b>Ton relevé bancaire</b><small>Le plus efficace. Analysé dans le téléphone, jamais envoyé.</small></div></div>
      <p class="source-aide">Dans l'appli de ta banque : Comptes, puis Exporter ou Télécharger les opérations (format CSV). Trois mois suffisent.</p>
      <div class="source-actions">
        <label class="btn-mini btn-mini-plein">${ico('i-envoyer', 'ico-s')} Choisir le fichier<input type="file" id="r-fichier" accept=".csv,.txt,text/csv,text/plain" hidden></label>
        ${etat.exemple ? `<button class="btn-mini" data-act="releve-exemple">Essayer avec un relevé d'exemple</button>` : ''}
      </div>
      <div id="r-analyse"></div>
    </div>

    <div class="source">
      <div class="source-tete"><span class="source-ico">${ico('i-sms')}</span><div><b>Un SMS ou un e-mail</b><small>Alerte de ta banque, reçu, « votre abonnement sera renouvelé »…</small></div></div>
      <textarea id="r-texte" rows="3" placeholder="Colle le texte ici"></textarea>
      <div class="source-actions">
        <button class="btn-mini btn-mini-plein" data-act="lire-texte" disabled>Lire le texte</button>
        ${etat.exemple ? `<button class="btn-mini" data-act="sms-exemple">SMS d'exemple</button>` : ''}
      </div>
    </div>

    <div class="source">
      <div class="source-tete"><span class="source-ico">${ico('i-telephone')}</span><div><b>App Store et Google Play</b><small>Les abonnements pris sur le téléphone, souvent oubliés.</small></div></div>
      <div class="source-actions">
        <a class="btn-mini" href="${LIEN_APPLE}" target="_blank" rel="noopener">${ico('i-externe', 'ico-s')} Mes abonnements Apple</a>
        <a class="btn-mini" href="${LIEN_PLAY}" target="_blank" rel="noopener">${ico('i-externe', 'ico-s')} Mes abonnements Google</a>
      </div>
      <p class="source-aide">Tu en vois un qui manque ? Tu l'ajouteras d'une phrase à la fin.</p>
    </div>

    <div class="source">
      <div class="source-tete"><span class="source-ico">${ico('i-mail')}</span><div><b>Ta boîte mail</b><small>Les reçus et confirmations d'abonnement.</small></div></div>
      <div class="source-actions">
        <a class="btn-mini" href="${lienGmail()}" target="_blank" rel="noopener">${ico('i-loupe', 'ico-s')} Chercher dans Gmail</a>
      </div>
      <p class="source-aide">Ouvre Gmail avec une recherche prête : reçus, renouvellements et essais gratuits de la dernière année. Veille ne lit pas tes e-mails.</p>
    </div>

    <div class="r-bas">
      <button class="btn-lien" data-act="vers-confirmer">Passer</button>
      <button class="btn-plein" data-act="vers-confirmer">Voir ce qu'on a trouvé ${ico('i-fleche', 'ico-s')}</button>
    </div>
  </div>`;
}

function analyserReleve(f, r, contenu, nom, rendre) {
  const zone = f.corps.querySelector('#r-analyse');
  const ops = lireReleve(contenu);
  const deja = new Set([...etat.abos.map((a) => a.service), ...r.oui.map((s) => s.id)].filter(Boolean));
  const trouves = detecterRecurrents(ops).filter((t) => !t.service || !r.trouves.some((x) => x.service === t.service));
  zone.innerHTML = `<div class="analyse" role="status">
    <div class="analyse-scan"><span></span></div>
    <p><b>${esc(nom)}</b> · ${pluriel(ops.length, 'opération')} lues</p>
  </div>`;
  if (!ops.length) {
    zone.innerHTML = `<p class="erreur">Ce fichier n'a pas l'air d'un relevé : il faut des colonnes date, libellé et montant.</p>`;
    return;
  }
  setTimeout(() => {
    for (const t of trouves) {
      t.deja = deja.has(t.service);
      t.origine = 'releve';
      r.trouves.push(t);
    }
    zone.innerHTML = `<div class="analyse-res">
      <p>${ico('i-etincelle', 'ico-s')}<span><b>${pluriel(trouves.length, 'paiement qui revient', 'paiements qui reviennent')}</b>${(() => { const n = trouves.filter((t) => t.deja).length; return n ? `, dont ${n} que tu avais ${n > 1 ? 'reconnus' : 'reconnu'}` : ''; })()}.</span></p>
      <ul>${trouves.map((t) => `<li>${tuile({ service: t.service, nom: t.nom }, { taille: 's' })}<span>${esc(t.nom)}</span><b>${argent(t.montant)}</b><small>${libelleCycle(t.cycle, true)}</small></li>`).join('')}</ul>
    </div>`;
    vibrer(20);
  }, mouvementReduit() ? 0 : 1300);
}

function analyserTexte(f, r, rendre) {
  const t = f.corps.querySelector('#r-texte').value;
  const res = lireTexte(t);
  if (!res.length) return toast("Pas trouvé de montant ni de service dans ce texte.", { icone: 'i-info' });
  for (const x of res) {
    x.origine = 'texte';
    x.deja = etat.abos.some((a) => a.service && a.service === x.service) || r.oui.some((s) => s.id === x.service);
    r.trouves.push(x);
  }
  toast(`${res[0].nom} : ${res[0].montant != null ? argent(res[0].montant, res[0].devise) : 'montant à compléter'}. Ajouté à la liste.`, { icone: 'i-etincelle' });
  f.corps.querySelector('#r-texte').value = '';
  rendre();
}

/* ----- Étape 3 : confirmer ----- */

function candidats(r) {
  // Fusion : cartes reconnues + trouvés dans les documents (le document gagne : il a le vrai montant et la vraie date)
  const out = [];
  const parService = new Map();
  for (const t of r.trouves) {
    const c = { cle: t.service || t.nom, nom: t.nom, service: t.service, montant: t.montant, devise: (t.origine === 'releve' ? null : t.devise) || deviseP(), cycle: t.cycle, ancre: t.ancre ? prochaineDepuis(t.ancre, t.cycle) : null, preuve: t.origine === 'releve' ? `Vu ${t.occurrences > 1 ? `${t.occurrences} fois` : 'une fois'} sur le relevé` : t.origine === 'texte' ? 'Lu dans le texte collé' : '', source: t.origine === 'releve' ? 'releve' : 'texte', historique: t.historique, ancien: t.ancienMontant };
    if (t.service) parService.set(t.service, c);
    out.push(c);
  }
  for (const s of r.oui) {
    if (parService.has(s.id)) { parService.get(s.id).preuve += ' · reconnu sur les cartes'; continue; }
    out.push({ cle: s.id, nom: s.nom, service: s.id, montant: deviseP() === 'EUR' ? s.prix : null, devise: deviseP(), cycle: s.cycle, ancre: null, preuve: s.prix != null && deviseP() === 'EUR' ? 'Reconnu · prix courant à vérifier' : 'Reconnu · montant à compléter', source: 'radar' });
  }
  return out;
}

function htmlConfirmer(r) {
  const liste = candidats(r);
  const sais = r.sais.filter((s) => !liste.some((c) => c.service === s.id));
  r._candidats = liste;
  r._sais = sais;
  const cycles = [['1s', 'semaine'], ['2s', '2 sem.'], ['4s', '4 sem.'], ['1m', 'mois'], ['3m', 'trimestre'], ['1a', 'an']];
  return `<div class="radar">
    ${progression('confirmer')}
    <div class="r-tete">
      <h2>${liste.length ? `${pluriel(liste.length, 'abonnement trouvé', 'abonnements trouvés')}.` : 'Rien de trouvé pour l’instant.'}</h2>
      <p>${liste.length ? 'Corrige si besoin. La date ? Laisse vide si tu ne sais pas : tu la compléteras avec ton relevé. Sans date, pas de rappel.' : 'Tu pourras en ajouter d’une phrase, à tout moment, avec le bouton +.'}</p>
    </div>
    <div class="trouves">
      ${liste.map((c, k) => `
      <div class="trouve" data-k="${k}" style="--i:${k}">
        <div class="trouve-tete">
          ${tuile({ service: c.service, nom: c.nom })}
          <div><b>${esc(c.nom)}</b><small>${esc(c.preuve)}${c.ancien ? ` · <span class="hausse-txt">hausse : ${argent(c.ancien)} → ${argent(c.montant)}</span>` : ''}</small></div>
          <button class="btn-mini" data-act="basculer" aria-pressed="true">Retirer</button>
        </div>
        <div class="trouve-champs">
          <label><span>Montant</span><input type="text" inputmode="decimal" name="m" value="${c.montant != null ? String(c.montant).replace('.', ',') : ''}" placeholder="?"></label>
          <label><span>Par</span><select name="c">${cycles.map(([v, l]) => `<option value="${v}"${`${c.cycle.n}${c.cycle.u}` === v ? ' selected' : ''}>${l}</option>`).join('')}${cycles.some(([v]) => v === `${c.cycle.n}${c.cycle.u}`) ? '' : `<option value="${c.cycle.n}${c.cycle.u}" selected>${libelleCycle(c.cycle, true).slice(1)}</option>`}</select></label>
          <label><span>Prochain</span><input type="date" name="d" value="${c.ancre || ''}"></label>
        </div>
      </div>`).join('')}
    </div>
    ${sais.length ? `<div class="sais-plus">
      <h3>${ico('i-loupe', 'ico-s')} À vérifier plus tard</h3>
      <p>Tu ne savais plus pour ${sais.map((s) => `<b>${esc(s.nom)}</b>`).join(', ')}. On les garde de côté, avec une recherche prête dans ta boîte mail.</p>
    </div>` : ''}
    <div class="r-bas">
      <button class="btn-lien" data-act="vers-sources">${ico('i-retour', 'ico-s')} Retour</button>
      <button class="btn-plein" data-act="enregistrer-radar">${liste.length || sais.length ? 'C’est bon' : 'Continuer'} ${ico('i-fleche', 'ico-s')}</button>
    </div>
  </div>`;
}

function enregistrerRadar(f, r) {
  const liste = r._candidats || [];
  f.corps.querySelectorAll('.trouve').forEach((el) => {
    if (el.classList.contains('est-retire')) return;
    const c = liste[Number(el.dataset.k)];
    const m = el.querySelector('[name=m]').value.trim();
    const montant = m ? Number(m.replace(/\s/g, '').replace(',', '.')) : null;
    const cy = el.querySelector('[name=c]').value;
    const d = el.querySelector('[name=d]').value || null;
    const cycle = { n: Number(cy.slice(0, -1)), u: cy.slice(-1) };
    ajouter({
      nom: c.nom, service: c.service, montant: Number.isFinite(montant) ? montant : null, devise: c.devise, cycle,
      ancre: d, source: c.source, historique: c.historique || [],
      statut: Number.isFinite(montant) && montant != null ? 'actif' : 'a-verifier',
    });
  });
  for (const s of r._sais || []) ajouter({ nom: s.nom, service: s.id, cycle: s.cycle, montant: null, ancre: null, statut: 'a-verifier', source: 'radar' });
  etat.radarFait = iso(aujourdhui());
  journaliser('Radar terminé', `${pluriel(f.corps.querySelectorAll('.trouve:not(.est-retire)').length, 'abonnement ajouté', 'abonnements ajoutés')}${(r._sais || []).length ? `, ${(r._sais || []).length} à vérifier` : ''}.`, 'info');
  enregistrer({ silencieux: true });
  garderDonnees();
}

/* ----- Étape 4 : les alertes ----- */

function htmlAlertes() {
  const p = etat.profil;
  const notif = notifPossible() ? Notification.permission : 'indispo';
  return `<div class="radar">
    ${progression('alertes')}
    <div class="r-tete">
      <h2>Quand veux-tu qu'on te prévienne ?</h2>
      <p>Assez tôt pour résilier, pas si tôt que tu oublies. Par défaut : 3 jours avant et la veille.</p>
    </div>
    <div class="puces puces-grandes" role="group" aria-label="Délais">
      ${[[7, '7 jours avant'], [3, '3 jours avant'], [1, 'La veille'], [0, 'Le jour même']].map(([v, l]) => `<button class="puce${p.alertes.includes(v) ? ' est-choisie' : ''}" aria-pressed="${p.alertes.includes(v)}" data-act="r-delai" data-v="${v}">${l}</button>`).join('')}
    </div>
    <label class="rangee rangee-carte"><span>Ton jour de paie <small>pour repérer les fins de mois serrées</small></span>
      <select id="r-paie"><option value="">Je ne sais pas</option>${Array.from({ length: 31 }, (_, k) => k + 1).map((j) => `<option value="${j}"${p.paie === j ? ' selected' : ''}>le ${j}</option>`).join('')}</select>
    </label>
    <div class="canaux-r">
      <button class="canal-r${p.canaux.agenda ? ' est-ok' : ''}" data-act="r-agenda">
        ${ico('i-agenda')}<span><b>Agenda du téléphone</b><small>Le plus sûr : sonne même si Veille est fermée</small></span>${p.canaux.agenda ? ico('i-check') : ''}
      </button>
      <button class="canal-r${notif === 'granted' ? ' est-ok' : ''}" data-act="r-notif"${notif === 'indispo' || notif === 'denied' ? ' disabled' : ''}>
        ${ico('i-cloche')}<span><b>Notifications</b><small>${notif === 'granted' ? 'Activées' : notif === 'denied' ? 'Bloquées par le navigateur' : notif === 'indispo' ? 'Pas sur ce navigateur' : 'À l’ouverture de Veille, avec « Je garde » et « Résilier »'}</small></span>${notif === 'granted' ? ico('i-check') : ''}
      </button>
    </div>
    <div class="r-bas">
      <span></span>
      <button class="btn-plein" data-act="vers-fin">Terminer ${ico('i-fleche', 'ico-s')}</button>
    </div>
  </div>`;
}

/* ----- Fin ----- */

function htmlFin() {
  const tot = totaux();
  const dev = deviseP();
  const nb = actifs().length;
  const dates = actifs().filter((a) => infos(a).prochaine).length;
  const av = etat.abos.filter((a) => a.statut === 'a-verifier').length;
  return `<div class="radar radar-fin">
    <div class="fin-lunes" aria-hidden="true">${actifs().slice(0, 12).map((a, k) => `<span style="--k:${k};--n:${Math.min(12, nb)}">${tuile(a, { taille: 's' })}</span>`).join('')}<div class="fin-centre">${lune(0.92, { taille: 70 })}</div></div>
    <p class="fin-sur">${pluriel(nb, 'abonnement')}${av ? ` · ${av} à vérifier` : ''}</p>
    <h2 class="fin-titre"><span>Tu dépenses</span>${montantGrand(tot.annuel, dev)}<span>par an en abonnements.</span></h2>
    <p class="fin-sous">Soit ${argent(tot.mensuel, dev)} par mois.</p>
    ${aVie() || etat.exemple || dates <= GRATUITS ? '' : `<div class="fin-offre">
      <p><b>${GRATUITS} abonnements surveillés sur ${dates}.</b> Les ${dates - GRATUITS} autres seront prélevés sans rappel.</p>
      <button class="btn-plein btn-grand" data-act="r-offre">Tout surveiller, ${PRIX} une seule fois</button>
    </div>`}
    <button class="${aVie() || etat.exemple || dates <= GRATUITS ? 'btn-plein btn-grand' : 'btn-lien'}" data-act="radar-fini">${aVie() || etat.exemple || dates <= GRATUITS ? `Voir mon ciel ${ico('i-fleche', 'ico-s')}` : 'Continuer gratuitement'}</button>
  </div>`;
}

/* ================= Le tri du mois ================= */

export function ouvrirRevue() {
  const liste = actifs().filter((a) => a.statut === 'actif' && a.montant != null).sort((x, y) => infos(y).mensuel - infos(x).mensuel);
  const st = { k: 0, garde: [], revoir: [], couper: [] };
  const f = ouvrirFeuille('', { classe: 'feuille-pleine feuille-radar', titre: 'Le tri du mois' });
  const rendre = () => {
    const a = liste[st.k];
    const dev = deviseP();
    if (!a) {
      const gainAn = st.couper.reduce((s, x) => s + infos(x).annuel, 0);
      f.maj(`<div class="radar radar-fin">
        <div class="tri-bilan">${lune(1, { taille: 72 })}</div>
        <h2 class="fin-titre">Tri terminé.</h2>
        <div class="tri-resume">
          <div><b>${st.garde.length}</b><small>gardés</small></div>
          <div><b>${st.revoir.length}</b><small>à revoir</small></div>
          <div class="tri-couper"><b>${st.couper.length}</b><small>à couper</small></div>
        </div>
        ${st.couper.length ? `<p class="fin-sous">En résiliant ${st.couper.map((x) => esc(x.nom)).join(', ')}, tu gardes <b>${argent(gainAn, dev)}</b> par an. On t'a préparé les étapes : ils sont en tête de « À décider ».</p>` : '<p class="fin-sous">Tout ce que tu payes, tu l’as choisi. C’est tout le but.</p>'}
        <button class="btn-plein btn-grand" data-act="tri-fini">Terminer</button>
      </div>`);
      return;
    }
    const i = infos(a);
    f.maj(`<div class="radar">
      <div class="r-prog r-prog-fin" aria-label="${st.k + 1} sur ${liste.length}">${liste.map((_, k) => `<span class="${k < st.k ? 'r-fait' : k === st.k ? 'r-encours' : ''}"></span>`).join('')}</div>
      <div class="r-tete"><h2>Le tri du mois</h2><p>Pour chacun : tu le gardes, tu y repenses, ou tu coupes ?</p></div>
      <div class="paquet">
        <div class="carte carte-dessus carte-tri" style="--c:${couleurDe(a)}">
          <div class="carte-fond" aria-hidden="true"></div>
          ${tuile(a, { taille: 'xl', phase: i.phase })}
          <b class="carte-nom">${esc(a.nom)}</b>
          <span class="carte-cat">${argent(a.montant, a.devise)} ${libelleCycle(a.cycle, true)} · ${argent(i.annuel, a.devise, true)} par an</span>
          ${a.usage != null ? `<span class="carte-prix"><small>${a.usage === 0 ? 'Pas utilisé ce mois-ci' : `${argent(i.mensuel / a.usage, a.devise)} par utilisation`}</small></span>` : ''}
          ${i.prochaine ? `<span class="carte-prix"><small>prochain prélèvement ${quand(i.jours)}</small></span>` : ''}
        </div>
      </div>
      <div class="r-boutons r-boutons-tri">
        <button class="r-btn-txt r-couper" data-act="tri" data-v="couper">${ico('i-ciseaux')} Couper</button>
        <button class="r-btn-txt" data-act="tri" data-v="revoir">${ico('i-sablier')} J'y pense</button>
        <button class="r-btn-txt r-garder" data-act="tri" data-v="garde">${ico('i-check')} Garder</button>
      </div>
    </div>`);
  };
  rendre();
  f.voile.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    if (b.dataset.act === 'tri') {
      const a = liste[st.k];
      st[b.dataset.v].push(a);
      if (b.dataset.v === 'garde') garder(a.id);
      if (b.dataset.v === 'couper') { delete etat.decisions[a.id]; delete etat.reports[a.id]; a.aCouper = true; }
      vibrer(10);
      st.k++;
      rendre();
    }
    if (b.dataset.act === 'tri-fini') {
      etat.revue = { mois: iso(aujourdhui()).slice(0, 7), faite: true };
      journaliser('Tri du mois fait', `${st.garde.length} gardés, ${st.revoir.length} à revoir, ${st.couper.length} à couper.`, 'info');
      enregistrer();
      f.fermer();
    }
  });
}
const couleurDe = (a) => service(a.service)?.couleur || '#6C6CF0';

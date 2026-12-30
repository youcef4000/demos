// L'offre « Veille à vie » (un seul paiement) et la feuille « agenda ».

import { etat, actifs, infos, suivis, totaux, deviseP } from './etat.js';
import { esc, argent, pluriel, dateJour } from './outils.js';
import { tuile } from './svg.js';
import { ico } from './vues.js';
import { PRIX, GRATUITS, aVie, activer, monCode, lienAchat } from './acces.js';
import { lienGoogleAgenda } from './alertes.js';
import { ouvrirFeuille, toast, feter } from './ui.js';

const RAISONS = {
  rappels: ['Un rappel avant <em>chaque</em> prélèvement.', ''],
  tri: ['Le tri du mois', 'Une fois par mois, tes abonnements passent un par un : garder, revoir ou couper. C’est inclus dans Veille à vie.'],
  rotation: ['Le mode rotation', 'Une plateforme vidéo par mois, à tour de rôle, avec les rappels pour changer à temps. C’est inclus dans Veille à vie.'],
  code: ['Ton code d’accès', 'Il est sur la page qui s’est ouverte après ton paiement, et sur ta facture.'],
};

const formulaireCode = (ouvert) => `<details class="offre-code"${ouvert ? ' open' : ''}>
  <summary>J’ai déjà payé : entrer mon code</summary>
  <form id="o-form" novalidate>
    <label class="sr" for="o-code">Ton code, ou le lien reçu</label>
    <input id="o-code" type="text" placeholder="Colle ton code ou ton lien" autocomplete="off" autocapitalize="off" spellcheck="false">
    <button class="btn-mini btn-mini-plein" type="submit">Valider</button>
  </form>
  <p class="erreur" id="o-erreur" role="alert" hidden></p>
</details>`;

export function ouvrirOffre(raison = 'rappels', { apres } = {}) {
  if (aVie()) return toast('Tu as déjà Veille à vie. Tout est ouvert.', { icone: 'i-check' });
  const dates = actifs().filter((a) => infos(a).prochaine);
  const ids = new Set(suivis().map((a) => a.id));
  const tot = totaux();
  const [titre, texte] = RAISONS[raison] || RAISONS.rappels;
  const sous = raison === 'rappels'
    ? dates.length > GRATUITS
      ? `La version gratuite surveille ${GRATUITS} abonnements. Tu en as ${dates.length}.`
      : `La version gratuite surveille ${GRATUITS} abonnements. Avec Veille à vie, il n’y a plus de limite.`
    : texte;
  const f = ouvrirFeuille(`
    <div class="offre">
      <h2>${titre}</h2>
      <p class="offre-sous">${sous}</p>
      ${raison === 'rappels' && dates.length > GRATUITS ? `<ul class="offre-lunes" aria-label="Abonnements surveillés et non surveillés">${[...dates].sort((x, y) => ids.has(y.id) - ids.has(x.id)).slice(0, 10).map((a) => `<li class="${ids.has(a.id) ? 'est-suivi' : ''}">${tuile(a, { taille: 's' })}<span class="sr">${esc(a.nom)} : ${ids.has(a.id) ? 'surveillé' : 'non surveillé'}</span></li>`).join('')}</ul>` : ''}
      <ul class="offre-liste">
        <li>${ico('i-cloche')}<span><b>Des rappels pour tous</b>, dans l’agenda et en notification</span></li>
        <li>${ico('i-rotation')}<span><b>Le tri du mois</b> et le <b>mode rotation</b> des plateformes vidéo</span></li>
        <li>${ico('i-telephone')}<span><b>Tous tes appareils</b> avec le même code</span></li>
      </ul>
      <div class="offre-prix"><b>${PRIX}</b><span>une seule fois.<br>Pas un abonnement de plus.</span></div>
      ${tot.annuel > 0 ? `<p class="offre-compare">Tes abonnements te coûtent ${argent(tot.annuel, deviseP(), true)} par an.</p>` : ''}
      <a class="btn-plein btn-grand" id="o-payer" href="${lienAchat('app')}" target="_blank" rel="noopener">Débloquer Veille à vie</a>
      <p class="offre-petit">Paiement par Stripe. Remboursé sous 14 jours sur simple message. <a href="../mentions/" target="_blank" rel="noopener">Conditions</a></p>
      ${formulaireCode(raison === 'code')}
    </div>`, { titre: 'Veille à vie', classe: 'feuille-offre' });

  f.corps.querySelector('#o-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = f.corps.querySelector('#o-erreur');
    if (await activer(f.corps.querySelector('#o-code').value)) {
      f.fermer();
      feter('À vie', 'Tous tes abonnements sont surveillés.');
      apres?.();
    } else {
      err.hidden = false;
      err.textContent = 'Ce code n’est pas reconnu. Copie-le en entier depuis la page reçue après le paiement, ou colle directement le lien.';
    }
  });
  if (raison === 'code') setTimeout(() => f.corps.querySelector('#o-code').focus({ preventScroll: true }), 350);
  return f;
}

/** Le bandeau discret d'« Aujourd'hui » : combien d'abonnements ont un rappel. */
export function bandeSuivi() {
  if (aVie() || etat.exemple) return '';
  const n = actifs().filter((a) => infos(a).prochaine).length;
  if (n <= GRATUITS) return '';
  return `<button class="bande-suivi" data-act="offre">
    ${ico('i-cloche')}
    <span><b>${GRATUITS} abonnements surveillés sur ${n}</b><small>Les ${n - GRATUITS} autres seront prélevés sans rappel.</small></span>
    ${ico('i-chevron', 'ico-s')}
  </button>`;
}

/** Le bloc « Ton accès » de l'onglet Moi. */
export function blocAcces() {
  if (aVie()) return `<section class="reglages apparait acces-vie">
      <h2>Veille à vie</h2>
      <p class="aide">Merci. Tous tes abonnements sont surveillés, sans limite. Pour un autre appareil : ouvre Veille dessus, puis entre ce code.</p>
      <div class="acces-code"><code>${esc(monCode())}</code><button class="btn-mini" data-act="copier" data-texte="${esc(monCode())}">${ico('i-copier', 'ico-s')} Copier</button></div>
    </section>`;
  return `<section class="reglages apparait">
      <h2>Ton accès</h2>
      <p class="aide">Version gratuite : tout ton budget, le Radar et le calendrier, avec des rappels pour ${GRATUITS} abonnements.</p>
      <button class="btn-carte" data-act="offre">
        <span class="bc-ico">${ico('i-cloche')}</span>
        <span><b>Veille à vie, ${PRIX} une seule fois</b><small>Des rappels pour tous tes abonnements, le tri du mois et le mode rotation.</small></span>
      </button>
      <button class="btn-lien" data-act="offre-code">J’ai déjà payé : entrer mon code</button>
    </section>`;
}

/* ================= Agenda ================= */

export function ouvrirAgenda() {
  const liste = suivis().filter((a) => infos(a).prochaine);
  if (!liste.length) return toast('Ajoute d’abord la date d’un abonnement : c’est elle qui fait sonner le rappel.', { icone: 'i-info', duree: 5200 });
  const total = actifs().filter((a) => infos(a).prochaine).length;
  const android = /android/i.test(navigator.userAgent);
  const fichier = `<div class="source">
      <div class="source-tete"><span class="source-ico">${ico('i-agenda')}</span><div><b>iPhone, Mac ou Outlook</b><small>Un seul fichier avec ${pluriel(liste.length, 'abonnement')}.</small></div></div>
      <p class="source-aide">Ouvre le fichier téléchargé, puis touche « Tout ajouter ». Sur iPhone, il est derrière la flèche de téléchargement de Safari, ou dans Fichiers.</p>
      <div class="source-actions"><button class="btn-mini btn-mini-plein" data-act="agenda-fichier">${ico('i-telecharger', 'ico-s')} Télécharger les rappels</button></div>
    </div>`;
  const google = `<div class="source">
      <div class="source-tete"><span class="source-ico">${ico('i-cloche')}</span><div><b>Google Agenda (Android)</b><small>Un rappel qui se répète, abonnement par abonnement.</small></div></div>
      <p class="source-aide">Touche « Ajouter », puis « Enregistrer » dans Google Agenda.</p>
      <ul class="agenda-liste">${liste.map((a) => `<li>${tuile(a, { taille: 's' })}<span><b>${esc(a.nom)}</b><small>${dateJour(infos(a).prochaine)}</small></span><a class="btn-mini" data-google href="${esc(lienGoogleAgenda(a))}" target="_blank" rel="noopener" aria-label="Ajouter ${esc(a.nom)} à Google Agenda">Ajouter</a></li>`).join('')}</ul>
    </div>`;
  const f = ouvrirFeuille(`<div class="agenda-f">
      <h2>Rappels dans l’agenda</h2>
      <p class="aide">L’agenda de ton téléphone sonne même si Veille est fermée. Si tu changes un abonnement, refais cette étape.</p>
      ${android ? google + fichier : fichier + google}
      ${total > liste.length ? `<button class="bande-suivi" data-act="offre">${ico('i-cloche')}<span><b>${liste.length} rappels sur ${total}</b><small>Ajoute les ${total - liste.length} autres avec Veille à vie.</small></span>${ico('i-chevron', 'ico-s')}</button>` : ''}
    </div>`, { titre: 'Rappels dans l’agenda' });
  f.corps.addEventListener('click', (e) => { if (e.target.closest('[data-google]')) etat.profil.canaux.agenda = true; });
}

// Messages et compte.
import { etat, garde, code, lien, remetAZero } from '../js/magasin.js';
import { TARIF } from '../js/regles.js';
import { CONSEIL } from '../js/donnees.js';
import { $, esc, dateC, depuis, dit, fenetre, s } from '../js/commun.js';
import { rafraichit, sors, ouvre, menus } from './app.js';

export function vueMessages(z) {
  const l = etat().messages; etat().lu = true; garde();
  z.innerHTML = `<div class="page"><h1>Messages</h1><p>${CONSEIL.prenom}, ${CONSEIL.role}. ${CONSEIL.heures}.</p></div>
<ol class="fil" id="fil">${l.map((m) => `<li class="${m.de === 'moi' ? 'moi' : ''}">${esc(m.texte)}<small>${m.de === 'moi' ? 'Vous' : CONSEIL.prenom}, ${depuis(m.date)}</small></li>`).join('')}</ol>
<form class="pile verre ecrit" data-f novalidate><div class="rang">${['Estimer une pièce', 'Déplacer un rendez-vous', 'Je cherche une pièce'].map((t) => `<button type="button" class="b vide petit" data-s="${t} : ">${t}</button>`).join('')}</div><div class="champ"><label for="mt">Votre message</label><textarea id="mt" maxlength="800"></textarea></div><div class="rang"><button class="b">Envoyer</button><p class="aide">Démonstration : le message reste sur cet appareil.</p></div></form>`;
  z.onclick = (e) => { const b = e.target.closest('[data-s]'); if (b) { const t = $('#mt'); t.value = b.dataset.s; t.focus(); t.setSelectionRange(t.value.length, t.value.length); } };
  $('[data-f]', z).onsubmit = (e) => { e.preventDefault(); const t = $('#mt').value.trim(); if (!t) return $('#mt').focus(); l.push({ de: 'moi', texte: t, date: new Date().toISOString() }); garde(); rafraichit('Message envoyé.'); };
}

export function vueCompte(z) {
  const e = etat(), m = e.moi, r = m.reglages, l = e.invitations.filter((i) => (i.par || m.numero) === m.numero), reste = Math.max(0, TARIF.invitations - l.filter((i) => Date.now() - new Date(i.date) < 365 * 864e5).length), E = { envoyee: 'Envoyé', candidature: 'En cours de validation', membre: 'Devenu membre', refusee: 'Non retenu', bloque: 'Bloqué par Dévolu' };
  z.innerHTML = `<div class="page"><h1>Mon compte</h1><p>${esc(m.prenom || 'Membre')}, ${esc(m.ville)}. Membre depuis ${new Date(m.depuis).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}.</p></div>
<div class="rang" style="margin-top:26px"><a class="b vide petit" href="#ventes">Mes ventes</a><a class="b vide petit" href="#achats">Mes achats</a><a class="b vide petit" href="#favoris">Favoris</a></div><div class="duo-c" style="margin-top:26px"><div><section class="verre"><h2 style="margin-bottom:18px">Vos informations</h2><div class="lignes"><p><span>Livraison</span><span>${esc(m.ville)}, adresse à renseigner</span></p><p><span>Virements</span><span>Compte bancaire à renseigner</span></p><p><span>Identité</span><span>Vérifiée</span></p></div>
<p class="aide" style="margin-top:12px">Démonstration : n’entrez aucune vraie donnée ici.</p></section>
<section class="verre"><h2 style="margin-bottom:22px">Confidentialité</h2><div class="pile"><label class="coche"><input type="checkbox" data-r="ville" ${r.ville ? 'checked' : ''}><span>Montrer ma ville aux autres membres</span></label><label class="coche"><input type="checkbox" data-r="discrete" ${r.discrete ? 'checked' : ''}><span>Mettre mes nouvelles pièces en vente discrète<small>Elles apparaissent sans photo.</small></span></label><label class="coche"><input type="checkbox" data-r="courriel" ${r.courriel ? 'checked' : ''}><span>Recevoir les nouveautés par courrier électronique<small>Un message par mois au maximum. Les messages sur vos ventes et achats arrivent toujours.</small></span></label></div></section></div>
<section class="verre"><h2 style="margin-bottom:10px">Inviter quelqu’un</h2><p class="doux" style="margin-bottom:18px">${reste ? `Vous pouvez encore inviter ${s(reste, 'personne')} cette année.` : 'Vous avez utilisé vos invitations de l’année.'} Votre lien est personnel, et Dévolu valide chaque entrée.</p>
${reste ? '<form class="pile" data-f novalidate><div class="champ"><label for="ip">Son nom</label><input type="text" id="ip" maxlength="60" autocomplete="off"></div><p class="erreur" role="alert"></p><button class="b" style="justify-self:start">Créer son lien</button></form>' : ''}
${l.length ? `<div class="lignes" style="margin-top:26px">${l.map((i) => `<div><span><b>${esc(i.pour)}</b><br><span class="doux">${i.code}, ${dateC(i.date)}</span></span>${i.statut === 'envoyee' ? `<button class="l" data-copie="${i.code}">Copier le lien</button>` : `<span class="doux">${E[i.statut]}</span>`}</div>`).join('')}</div>` : ''}</section></div>
<div class="sec rang"><button class="b vide" data-sors>Se déconnecter</button><button class="l" data-raz>Effacer les données de démonstration</button></div>`;
  z.onchange = (ev) => { const k = ev.target.dataset.r; if (k) { r[k] = ev.target.checked; garde(); dit('Réglage enregistré.'); } };
  const f = $('[data-f]', z); if (f) f.onsubmit = (ev) => { ev.preventDefault(); const p = $('#ip').value.trim(); if (!p) { $('.erreur', z).textContent = 'Indiquez le nom de la personne.'; return; } e.invitations.unshift({ code: code(), pour: p, par: m.numero, statut: 'envoyee', date: new Date().toISOString() }); garde(); rafraichit('Lien créé. Copiez-le et envoyez-le.'); };
  z.onclick = async (ev) => {
    const b = ev.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.copie) { try { await navigator.clipboard.writeText(lien(d.copie)); dit('Lien copié.'); } catch { dit(lien(d.copie)); } }
    if ('sors' in d) sors();
    if ('raz' in d) { const w = fenetre('Effacer les données de démonstration ?', '<p>Vos pièces, vos offres et vos messages d’essai seront effacés de cet appareil.</p><div class="rang" style="margin-top:22px"><button class="b" data-oui>Effacer</button><button class="l" data-non>Annuler</button></div>'); $('[data-non]', w).onclick = () => w.close(); $('[data-oui]', w).onclick = () => { remetAZero(); etat().entre = true; garde(); w.close(); history.replaceState(null, '', '#accueil'); ouvre(); dit('Démonstration remise à zéro.'); }; }
  };
}

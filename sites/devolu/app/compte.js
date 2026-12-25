// Coffre, invitations, conciergerie et profil.
import { etat, garde, id, code, remetAZero } from '../js/magasin.js';
import { TIROIRS, ETATS, TARIF, euros } from '../js/regles.js';
import { $, $$, esc, src, dateC, depuis, dit, fenetre, photo, lettres, maj1 } from '../js/commun.js';
import { cachet, sceau } from '../js/sceau.js';
import { choix } from '../js/ambiance.js';
import { rafraichit, sors, ouvre } from './app.js';
import { brouillonDepuis } from './depot.js';

export function vueCoffre(z) {
  const l = etat().coffre, total = l.reduce((s, c) => s + (Number(c.valeur) || 0), 0);
  z.innerHTML = `<div class="entete"><div><h1>Mon coffre</h1><p>L’inventaire de ce que vous possédez, visible de vous seul. Utile à l’assurance, et prêt le jour où vous voudrez vendre.</p></div><button class="bouton petit" data-ajoute>Ajouter une pièce</button></div>
${l.length ? `<p class="f-prix">${euros(total)}</p><p class="doux" style="margin:6px 0 22px">Valeur que vous leur donnez aujourd’hui, ${l.length} pièce${l.length > 1 ? 's' : ''}</p><ul class="registre">${l.map((c) => `<li class="ligne-v" data-id="${c.id}">${c.photos[0] ? `<img class="mini" src="${src(c.photos[0], true)}" alt="" width="60" height="75">` : `<div class="mini" style="width:60px;padding:6px">${cachet(c.id)}</div>`}<span><b>${esc(c.titre)}</b><br><span class="doux">${esc(c.maison)}, ${TIROIRS[c.categorie].nom.toLowerCase()}</span></span><span class="prix">${euros(c.valeur)}</span><span class="crans"><button class="lien" data-vend>Mettre en vente</button><button class="lien" data-ote>Retirer</button></span></li>`).join('')}</ul>` : `<div class="vide"><div class="cachet-v">${cachet('coffre')}</div><p>Le coffre est vide. Commencez par la pièce que vous assurez en premier.</p></div>`}`;
  z.onclick = (e) => {
    if (e.target.closest('[data-ajoute]')) return ajoute();
    const li = e.target.closest('[data-id]'); if (!li) return;
    const i = l.findIndex((c) => c.id === li.dataset.id);
    if (e.target.closest('[data-vend]')) { brouillonDepuis(l[i]); location.hash = '#deposer'; }
    if (e.target.closest('[data-ote]')) { const [c] = l.splice(i, 1); garde(); rafraichit(`${c.titre} a quitté le coffre.`); }
  };
}
function ajoute() {
  let img = null;
  const d = fenetre('Ranger une pièce', `<form class="pile" data-f novalidate><div class="deux"><div class="champ"><label for="cc">Tiroir</label><select id="cc">${Object.entries(TIROIRS).map(([k, t]) => `<option value="${k}">${t.nom}</option>`).join('')}</select></div><div class="champ"><label for="ce">État</label><select id="ce">${Object.entries(ETATS).map(([k, t]) => `<option value="${k}">${t.nom}</option>`).join('')}</select></div><div class="champ"><label for="cm">Maison</label><input type="text" id="cm" maxlength="80"></div><div class="champ"><label for="ct">Pièce</label><input type="text" id="ct" maxlength="80"></div><div class="champ"><label for="cv">Valeur, en euros</label><input type="number" id="cv" inputmode="numeric" min="0"></div><div class="champ"><span class="nom">Photo</span><label class="bouton fin"><input type="file" accept="image/*" id="cp" class="vh"><span id="cpn">Choisir une photo</span></label></div></div><p class="erreur" role="alert"></p><button class="bouton">Ranger au coffre</button></form>`);
  $('#cp', d).onchange = async (e) => { try { img = await photo(e.target.files[0], 700); $('#cpn', d).textContent = 'Photo prête'; } catch (x) { $('.erreur', d).textContent = x.message; } };
  $('[data-f]', d).onsubmit = (e) => {
    e.preventDefault(); const m = $('#cm', d).value.trim(), t = $('#ct', d).value.trim();
    if (!m || !t) { $('.erreur', d).textContent = 'Indiquez la maison et la pièce.'; return; }
    etat().coffre.unshift({ id: id('c'), categorie: $('#cc', d).value, etat: $('#ce', d).value, maison: m, titre: t, docs: [], photos: img ? [img] : [], valeur: Math.max(0, +$('#cv', d).value || 0) });
    if (!garde()) { etat().coffre.shift(); $('.erreur', d).textContent = 'Ce navigateur n’a plus de place pour cette photo.'; return; }
    d.close(); rafraichit('Rangée au coffre.');
  };
}

export function vueInvitations(z) {
  const l = etat().invitations, an = l.filter((i) => Date.now() - new Date(i.date) < 365 * 864e5).length, reste = Math.max(0, TARIF.invitations - an);
  const E = { envoyee: 'Envoyée', candidature: 'Candidature reçue', membre: 'Membre du cercle', refusee: 'Non retenue' };
  const der = l.find((i) => i.statut === 'envoyee');
  z.innerHTML = `<div class="entete"><div><h1>Invitations</h1><p>${maj1(lettres(TARIF.invitations, true))} par an, pas une de plus. Si la personne manque à la charte, le bureau vous en parle d’abord : invitez comme vous prêteriez vos clés.</p></div></div>
<div class="fiche"><div>${der ? `<article class="carton"><div class="c-sceau">${sceau({ grave: true })}</div><p class="plume">${esc(der.pour)}</p><p>Le membre ${esc(etat().moi.numero)} vous ouvre la porte du cercle Dévolu.</p><p class="code">${der.code}</p><p>À présenter avec votre candidature</p></article><div class="rang" style="margin-top:18px"><button class="bouton fin petit" data-copie="${der.code}">Copier le code</button></div>` : `<div class="vide"><div class="cachet-v">${cachet('carton')}</div><p>Aucun carton en attente.</p></div>`}</div>
<div class="f-texte"><div><p class="f-prix">${reste}</p><p class="doux">invitation${reste > 1 ? 's' : ''} encore à donner cette année</p></div><form class="pile" data-f novalidate><div class="champ"><label for="ip">Nom sur le carton</label><input type="text" id="ip" maxlength="60" ${reste ? '' : 'disabled'}><small>Vous seul et la personne invitée le lirez.</small></div><div class="champ"><label for="il">Comment la connaissez-vous ?</label><input type="text" id="il" maxlength="120" ${reste ? '' : 'disabled'}><small>Lu par le bureau au moment de sa candidature.</small></div><p class="erreur" role="alert"></p><button class="bouton" ${reste ? '' : 'disabled'}>Graver l’invitation</button></form>
<ul class="registre table-s">${l.map((i) => `<li><span><b>${esc(i.pour)}</b><br><span class="doux">${i.code}, ${dateC(i.date)}</span></span><span>${E[i.statut]}</span></li>`).join('')}</ul></div></div>`;
  $('[data-f]', z).onsubmit = (e) => { e.preventDefault(); const p = $('#ip').value.trim(), c = $('#il').value.trim(); if (!p || !c) { $('.erreur', z).textContent = 'Un nom et une phrase sur votre lien : c’est ce qui fait la valeur du carton.'; return; } l.unshift({ code: code(), pour: p, lien: c, statut: 'envoyee', date: new Date().toISOString() }); garde(); rafraichit('Le carton est gravé. Remettez-le vous-même, c’est plus élégant.'); };
  z.onclick = async (e) => { const b = e.target.closest('[data-copie]'); if (!b) return; try { await navigator.clipboard.writeText(b.dataset.copie); dit('Code copié.'); } catch { dit(`Notez le code : ${b.dataset.copie}`); } };
}

export function vueMessages(z) {
  const l = etat().messages;
  z.innerHTML = `<div class="entete"><div><h1>Conciergerie</h1><p>Une seule adresse pour un enlèvement, un doute, un prix ou une pièce introuvable.</p></div></div>
<ol class="fil" id="fil">${l.map((m) => `<li class="${m.de === 'moi' ? 'moi' : ''}">${esc(m.texte)}<small>${m.de === 'moi' ? 'Vous' : 'Conciergerie'}, ${depuis(m.date)}</small></li>`).join('')}</ol>
<div class="glisse" style="margin-bottom:12px">${['Aidez-moi à fixer un prix', 'Je veux décaler un enlèvement', 'Je n’ai plus mon ticket de caisse'].map((s) => `<button type="button" data-s="${s}">${s}</button>`).join('')}</div>
<form class="pile" data-f novalidate><div class="champ"><label for="mt" class="vh">Votre message</label><textarea id="mt" maxlength="800" placeholder="Votre message"></textarea></div><div class="rang"><button class="bouton">Envoyer</button><p class="aide">Démonstration : personne ne reçoit encore ces messages.</p></div></form>`;
  z.onclick = (e) => { const s = e.target.closest('[data-s]'); if (s) { $('#mt').value = s.dataset.s; $('#mt').focus(); } };
  $('[data-f]', z).onsubmit = (e) => { e.preventDefault(); const t = $('#mt').value.trim(); if (!t) return $('#mt').focus(); l.push({ de: 'moi', texte: t, date: new Date().toISOString() }); garde(); rafraichit('Message noté.'); $('#fil li:last-child').scrollIntoView({ block: 'center' }); };
}

export function vueProfil(z) {
  const m = etat().moi, r = m.reglages;
  z.innerHTML = `<h1 style="margin-bottom:28px">Mon profil</h1><div class="profil"><div class="identite"><div>${cachet(m.numero)}</div><div><p>Membre</p><p class="n">${esc(m.numero)}</p></div><p>${r.ville ? esc(m.ville) : 'Ville masquée'}<br>Au cercle depuis ${new Date(m.depuis).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</p></div>
<div><h2>Ce que les autres voient</h2><div class="reglages"><label class="coche"><span>Afficher ma ville<small>Sinon, seul votre numéro apparaît.</small></span><input type="checkbox" data-r="ville" ${r.ville ? 'checked' : ''}></label><label class="coche"><span>Voiler mes nouvelles pièces<small>Modifiable pièce par pièce, au moment du prix.</small></span><input type="checkbox" data-r="voile" ${r.voile ? 'checked' : ''}></label><label class="coche"><span>Me prévenir par e-mail<small>Offres, paiements et enlèvements seulement.</small></span><input type="checkbox" data-r="courriel" ${r.courriel ? 'checked' : ''}></label></div>
<div class="bloc"><h2>Ambiance</h2>${choix()}</div>
<div class="bloc"><h2>Cet appareil</h2><p class="doux">Démonstration : tout ce que vous saisissez reste dans ce navigateur. Rien n’est envoyé.</p><div class="rang" style="margin-top:16px"><button class="bouton fin petit" data-sors>Refermer la porte</button><button class="lien" data-raz>Remettre la démonstration à zéro</button></div></div></div></div>`;
  z.onchange = (e) => { const k = e.target.dataset.r; if (k) { r[k] = e.target.checked; garde(); rafraichit('Réglage enregistré.'); } };
  z.onclick = (e) => {
    if (e.target.closest('[data-sors]')) sors();
    if (e.target.closest('[data-raz]')) {
      const d = fenetre('Tout remettre à zéro ?', '<p>Vos pièces, vos offres et vos messages de démonstration seront effacés de cet appareil.</p><div class="rang"><button class="bouton" data-oui>Tout effacer</button><button class="bouton fin" data-non>Garder</button></div>');
      $('[data-non]', d).onclick = () => d.close(); $('[data-oui]', d).onclick = () => { remetAZero(); etat().entre = true; garde(); d.close(); history.replaceState(null, '', '#accueil'); ouvre(); dit('La démonstration repart de zéro.'); };
    }
  };
}

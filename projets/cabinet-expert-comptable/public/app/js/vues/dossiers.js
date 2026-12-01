// Dossiers clients (mémo 1 : « on crée un dossier ») : identité fiscale, réglages, état du mois.
// Retours du 01/12/2026 : on « entre » dans un dossier pour travailler (un seul membre du cabinet à la fois),
// et l'accueil du dossier ne montre que ce dossier.
import { h, brut, monter, icone, da, periodeFr, badge, sur, toast, fenetre, champ, montantSaisie } from '../ui.js';
import { NATURES } from './commun.js';
import { lireMontant } from '../../noyau/format.js';
import { compteValide, LONGUEUR_COMPTE } from '../../noyau/scf.js';

const heure = (iso) => new Date(iso).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Algiers' });

export function badgeVerrou(d, moiId) {
  if (!d.verrou) return '';
  if (d.verrou.utilisateurId === moiId) return h`<span class="badge primaire">${icone('cadenas')} Ouvert par vous</span>`;
  return h`<span class="badge alerte" title="Un seul membre du cabinet à la fois dans un dossier">${icone('cadenas')} Ouvert par ${d.verrou.nom} depuis ${heure(d.verrou.depuis)}</span>`;
}

export default async function (el, ctx) {
  const associe = ctx.u.role === 'associe';
  if (ctx.cle === 'dossier') return accueilDossier(el, ctx, associe);
  // Ancien lien « dossiers/<id> » : on entre dans le dossier
  if (ctx.params[0]) return ctx.entrerDossier(ctx.params[0]);
  const { dossiers, collaborateurs } = await ctx.c.appel('GET', `/dossiers?periode=${ctx.periode}`);
  monter(
    el,
    h`<div class="ligne-actions" style="margin-bottom:14px"><p class="sous-titre ecart" style="margin:0">${dossiers.length} dossier(s) ${associe ? 'du cabinet' : 'de votre portefeuille'} — état de ${periodeFr(ctx.periode)}. Choisissez un dossier pour y travailler : seuls ses documents s'affichent ensuite.</p>${associe ? h`<button class="btn btn-primaire" data-nouveau>${icone('plus')} Nouveau dossier</button>` : ''}</div>
    <section class="carte"><div class="table-defile"><table class="tableau empile"><thead><tr><th>Dossier</th><th>Collaborateur</th><th>Pièces du mois</th><th>Écritures</th><th>G50</th><th></th></tr></thead><tbody>
    ${dossiers.map((d) => h`<tr class="cliquable" data-entrer="${d.id}">
      <td class="titre" data-l="Dossier"><b>${d.raisonSociale}</b><span class="sous">${NATURES[d.nature] || d.activite} · ${d.wilaya} · NIF <span class="mono">${d.nif}</span></span>${badgeVerrou(d, ctx.u.id)}</td>
      <td data-l="Collaborateur">${d.collaborateur}</td>
      <td data-l="Pièces">${d.pieces.total}${d.pieces.aValider ? h` <span class="badge alerte">${d.pieces.aValider} à valider</span>` : ''}${d.manquantes.length ? h` <span class="badge erreur">${d.manquantes.length} manquante(s)</span>` : ''}</td>
      <td data-l="Écritures">${d.ecritures.proposees ? h`<span class="badge alerte">${d.ecritures.proposees} proposée(s)</span>` : h`<span class="muet">${d.ecritures.validees} validée(s)</span>`}${d.equilibre === false ? h` <span class="badge erreur">déséquilibre</span>` : ''}</td>
      <td data-l="G50">${d.g50 ? badge('g50', d.g50.statut) : h`<span class="badge">À préparer</span>`}</td>
      <td data-l=""><button class="btn btn-petit ${d.verrou && d.verrou.utilisateurId !== ctx.u.id ? '' : 'btn-primaire'}" data-entrer="${d.id}">${icone('dossier')} ${ctx.dossier === d.id ? 'Continuer' : 'Ouvrir'}</button></td>
    </tr>`)}
    </tbody></table></div></section>`,
  );
  sur(el, 'click', '[data-entrer]', (e, x) => {
    e.stopPropagation();
    ctx.entrerDossier(x.dataset.entrer);
  });
  sur(el, 'click', '[data-nouveau]', () => modifier(ctx, null, collaborateurs));
}

async function accueilDossier(el, ctx, associe) {
  const id = ctx.dossier;
  const [r, banque, eq, col] = await Promise.all([
    ctx.c.appel('GET', `/dossiers/${id}?periode=${ctx.periode}`),
    ctx.c.appel('GET', `/banque?dossierId=${id}`),
    ctx.c.appel('GET', `/etats/equilibre?dossierId=${id}`),
    associe ? ctx.c.appel('GET', `/dossiers?periode=${ctx.periode}`) : null,
  ]);
  const d = r.dossier;
  const comptes = d.comptes || {};
  const propres = Object.entries({ client: 'Clients', fournisseur: 'Fournisseurs', banque: 'Banque', caisse: 'Caisse', tvaCollectee: 'TVA collectée', tvaDeductible: 'TVA déductible' }).filter(([k]) => comptes[k]);
  const ventes = Object.entries(comptes.ventes || {}).filter(([, v]) => v);
  monter(
    el,
    h`<div class="ligne-actions" style="margin-bottom:12px"><p class="sous-titre ecart" style="margin:0">${d.activite} · ${d.adresse || d.wilaya || ''}</p>${associe ? h`<button class="btn" data-modifier>${icone('crayon')} Modifier le dossier</button>` : ''}</div>
    <div class="kpis">
      <a class="kpi" href="#/pieces?statut=a_valider"><small>Pièces à valider</small><b>${d.pieces.aValider}</b><span>${d.pieces.total} pièce(s) en ${periodeFr(ctx.periode)}</span></a>
      <a class="kpi" href="#/ecritures?statut=proposee"><small>Écritures proposées</small><b>${d.ecritures.proposees}</b><span>${d.ecritures.validees} validée(s) ce mois</span></a>
      <a class="kpi" href="#/banque"><small>Banque (compte ${banque.soldeBanque >= 0 ? 'débiteur' : 'créditeur'})</small><b class="petit">${da(Math.abs(banque.soldeBanque))}</b><span>${banque.releves.length} relevé(s) · ${banque.ouvertes.length} facture(s) non réglée(s)</span></a>
      <a class="kpi ${eq.ok ? '' : 'accent'}" href="#/etats?onglet=equilibre"><small>Équilibre débit / crédit</small><b class="${eq.ok ? '' : 'petit'}">${eq.ok ? 'OK' : da(eq.ecart)}</b><span>${eq.ok ? 'Toutes les écritures validées sont équilibrées' : 'Écart à corriger'}</span></a>
    </div>
    <div class="grille grille-2-1">
      <div>
        <section class="carte">
          <div class="carte-tete"><h2>Travailler sur ${periodeFr(ctx.periode)}</h2></div>
          <div class="ligne-actions" style="flex-wrap:wrap">
            <a class="btn btn-primaire" href="#/deposer">${icone('depot')} Déposer des pièces</a>
            <a class="btn" href="#/pieces?statut=">${icone('piece')} Pièces (${d.pieces.total})</a>
            <a class="btn" href="#/ecritures">${icone('livre')} Écritures</a>
            <a class="btn" href="#/banque">${icone('boite')} Banque et rapprochement</a>
            <a class="btn" href="#/etats">${icone('graphique')} Grand livre et balances</a>
            <a class="btn" href="#/g50/${d.id}">${icone('recu')} G50${r.declaration ? ` · ${da(r.declaration.calcul.total)}` : ''}</a>
            <a class="btn" href="#/resultats">${icone('graphique')} Résultat${r.resultat?.nbEcritures ? ` · ${da(r.resultat.resultat)}` : ''}</a>
            <a class="btn" href="#/messages?dossierId=${d.id}">${icone('message')} Messages</a>
          </div>
        </section>
        <section class="carte">
          <h2>${d.raisonSociale}</h2>
          <div class="table-defile"><table class="tableau"><tbody>
            <tr><td class="muet">NIF</td><td class="mono">${d.nif}</td><td class="muet">NIS</td><td class="mono">${d.nis || '—'}</td></tr>
            <tr><td class="muet">RC</td><td class="mono">${d.rc || '—'}</td><td class="muet">Article d'imposition</td><td class="mono">${d.ai || '—'}</td></tr>
            <tr><td class="muet">Régime</td><td>${d.regime === 'ifu' ? 'IFU' : 'Réel (G50 mensuelle)'} · ${d.impot || 'IBS'}</td><td class="muet">Centre des impôts</td><td>${d.centreImpots || '—'}</td></tr>
            <tr><td class="muet">Salariés</td><td>${d.salaries || 0}</td><td class="muet">Collaborateur</td><td>${d.collaborateur}</td></tr>
            <tr><td class="muet">Contact</td><td colspan="3">${d.contact?.nom || '—'} · ${d.contact?.email || ''} · ${d.contact?.telephone || ''}</td></tr>
            <tr><td class="muet">Réglages</td><td colspan="3">${d.caisse ? 'Caisse (espèces)' : 'Pas de caisse'} · TVA des prestations et travaux ${d.tvaSurEncaissements !== false ? "à l'encaissement" : 'à la facturation'} · ${d.casnos ? 'Gérant non salarié (CASNOS)' : 'Pas de CASNOS'} · Règlements bancaires ${d.rapprochementBancaire === false ? 'passés avec la facture' : 'passés depuis le relevé (rapprochement)'}</td></tr>
            <tr><td class="muet">Comptes du dossier</td><td colspan="3">${propres.length || ventes.length ? h`${propres.map(([k, l]) => h`<span class="badge">${l} <b class="mono">${comptes[k]}</b></span> `)}${ventes.map(([n, c]) => h`<span class="badge">Ventes ${NATURES[n] || n} <b class="mono">${c}</b></span> `)}` : h`<span class="muet">Comptes du cabinet (aucun compte propre)</span>`}</td></tr>
          </tbody></table></div>
        </section>
      </div>
      <aside class="carte">
        <h2>Pièces attendues — ${periodeFr(ctx.periode)}</h2>
        <ul class="liste">${r.attendues.map((a) => h`<li><span class="badge ${a.recues ? 'ok' : a.neant ? '' : 'erreur'}">${a.recues ? `${a.recues} reçue(s)` : a.neant ? 'Néant' : 'Manquante'}</span><div class="corps">${a.libelle}</div></li>`)}</ul>
        ${d.manquantes.length ? h`<a class="btn btn-petit" href="#/relances">${icone('cloche')} Préparer une relance</a>` : ''}
        ${banque.relevesScannesAValider.length ? h`<hr><p class="petit">${icone('boite')} ${banque.relevesScannesAValider.length} relevé(s) bancaire(s) scanné(s) à relire dans <a href="#/pieces?statut=a_valider">Pièces</a>.</p>` : ''}
      </aside>
    </div>`,
  );
  sur(el, 'click', '[data-modifier]', () => modifier(ctx, d, col?.collaborateurs || []));
}

const COMPTES_PROPRES = [
  ['client', 'Compte clients', '411000'],
  ['fournisseur', 'Compte fournisseurs', '401000'],
  ['banque', 'Compte banque', '512000'],
  ['caisse', 'Compte caisse', '530000'],
  ['tvaCollectee', 'TVA collectée', '445700'],
  ['tvaDeductible', 'TVA déductible (biens et services)', '445660'],
];
const VENTES_PROPRES = [
  ['marchandises', 'Ventes de marchandises', '700000'],
  ['production', 'Ventes de production', '701000'],
  ['prestation', 'Prestations de services', '706000'],
  ['travaux', 'Travaux', '704000'],
];

async function modifier(ctx, d, collaborateurs) {
  const v = d || { regime: 'reel', impot: 'IBS', nature: 'marchandises', salaries: 0, caisse: false, casnos: true, tvaSurEncaissements: true, rapprochementBancaire: true, contact: {}, comptes: {} };
  const c = v.comptes || {};
  const r = await fenetre({
    titre: d ? `Modifier ${d.raisonSociale}` : 'Nouveau dossier',
    corps: h`<div class="champs champs-2">
      ${champ({ nom: 'raisonSociale', libelle: 'Raison sociale', valeur: v.raisonSociale, requis: true })}
      ${champ({ nom: 'forme', libelle: 'Forme', valeur: v.forme, options: [['SARL', 'SARL'], ['EURL', 'EURL'], ['SPA', 'SPA'], ['SNC', 'SNC'], ['EI', 'Entreprise individuelle']] })}
      ${champ({ nom: 'activite', libelle: 'Activité', valeur: v.activite })}
      ${champ({ nom: 'nature', libelle: 'Nature principale', valeur: v.nature, options: Object.entries(NATURES).slice(0, 4) })}
      ${champ({ nom: 'nif', libelle: 'NIF', valeur: v.nif, requis: true, attrs: 'inputmode="numeric"' })}
      ${champ({ nom: 'nis', libelle: 'NIS', valeur: v.nis })}
      ${champ({ nom: 'rc', libelle: 'RC', valeur: v.rc })}
      ${champ({ nom: 'ai', libelle: "Article d'imposition", valeur: v.ai })}
      ${champ({ nom: 'wilaya', libelle: 'Wilaya', valeur: v.wilaya })}
      ${champ({ nom: 'adresse', libelle: 'Adresse', valeur: v.adresse })}
      ${champ({ nom: 'centreImpots', libelle: 'Centre des impôts', valeur: v.centreImpots })}
      ${champ({ nom: 'regime', libelle: 'Régime', valeur: v.regime, options: [['reel', 'Réel (G50 mensuelle)'], ['ifu', 'IFU']] })}
      ${champ({ nom: 'impot', libelle: 'Impôt sur le bénéfice', valeur: v.impot, options: [['IBS', 'IBS'], ['IRG', 'IRG (BIC)']] })}
      ${champ({ nom: 'salaries', libelle: 'Nombre de salariés', valeur: v.salaries, type: 'number', attrs: 'min="0"' })}
      ${champ({ nom: 'collaborateurId', libelle: 'Collaborateur', valeur: v.collaborateurId, options: collaborateurs.map((x) => [x.id, x.nom]) })}
      ${champ({ nom: 'creditTvaInitial', libelle: 'Crédit de TVA au démarrage', valeur: montantSaisie(v.creditTvaInitial || 0), attrs: 'inputmode="decimal"' })}
      ${champ({ nom: 'contactNom', libelle: 'Contact (gérant)', valeur: v.contact?.nom })}
      ${champ({ nom: 'contactEmail', libelle: 'E-mail du contact', valeur: v.contact?.email, type: 'email' })}
      ${champ({ nom: 'contactTel', libelle: 'Téléphone / WhatsApp', valeur: v.contact?.telephone, attrs: 'inputmode="tel"' })}
    </div>
    <label class="case"><input type="checkbox" name="caisse" ${v.caisse ? brut('checked') : ''}> Le client encaisse ou paie en espèces (caisse)</label>
    <label class="case"><input type="checkbox" name="casnos" ${v.casnos ? brut('checked') : ''}> Gérant ou associés non salariés (CASNOS)</label>
    <label class="case"><input type="checkbox" name="tvaSurEncaissements" ${v.tvaSurEncaissements !== false ? brut('checked') : ''}> TVA des prestations et travaux exigible à l'encaissement</label>
    <label class="case"><input type="checkbox" name="rapprochementBancaire" ${v.rapprochementBancaire !== false ? brut('checked') : ''}> Règlements par chèque, virement ou carte passés depuis le relevé bancaire (rapprochement)</label>
    <h3 style="margin-top:14px">Comptes propres au dossier</h3>
    <p class="petit muet">À remplir seulement si ce dossier n'utilise pas les comptes du cabinet (ex. 411100 pour un client principal, 512100 pour une 2e banque). ${LONGUEUR_COMPTE} chiffres au moins. Vide = compte du cabinet.</p>
    <div class="champs champs-2">
      ${COMPTES_PROPRES.map(([k, l, ex]) => champ({ nom: `c_${k}`, libelle: l, valeur: c[k] || '', attrs: `inputmode="numeric" placeholder="${ex}" pattern="[0-9]{${LONGUEUR_COMPTE},}"` }))}
      ${VENTES_PROPRES.map(([k, l, ex]) => champ({ nom: `v_${k}`, libelle: l, valeur: c.ventes?.[k] || '', attrs: `inputmode="numeric" placeholder="${ex}" pattern="[0-9]{${LONGUEUR_COMPTE},}"` }))}
    </div>`,
    boutons: [{ libelle: 'Annuler', valeur: 'annuler' }, { libelle: 'Enregistrer', valeur: 'ok', classe: 'btn-primaire' }],
  });
  if (!r) return;
  const x = r.donnees;
  const comptes = { ventes: {} };
  for (const [k] of COMPTES_PROPRES) if (String(x[`c_${k}`] || '').trim()) comptes[k] = String(x[`c_${k}`]).trim();
  for (const [k] of VENTES_PROPRES) if (String(x[`v_${k}`] || '').trim()) comptes.ventes[k] = String(x[`v_${k}`]).trim();
  const faux = [...Object.values(comptes).filter((y) => typeof y === 'string'), ...Object.values(comptes.ventes)].find((y) => !compteValide(y));
  if (faux) return toast(`Compte « ${faux} » : ${LONGUEUR_COMPTE} chiffres au moins.`, 'erreur');
  const corps = { ...Object.fromEntries(Object.entries(x).filter(([k]) => !/^[cv]_/.test(k))), salaries: Number(x.salaries) || 0, caisse: Boolean(x.caisse), casnos: Boolean(x.casnos), tvaSurEncaissements: Boolean(x.tvaSurEncaissements), rapprochementBancaire: Boolean(x.rapprochementBancaire), creditTvaInitial: lireMontant(x.creditTvaInitial) || 0, contact: { nom: x.contactNom, email: x.contactEmail, telephone: x.contactTel }, comptes };
  try {
    const res = d ? await ctx.c.appel('PUT', `/dossiers/${d.id}`, corps) : await ctx.c.appel('POST', '/dossiers', corps);
    toast('Dossier enregistré.', 'ok');
    if (d) ctx.rafraichir();
    else ctx.entrerDossier(res.id);
  } catch (err) {
    toast(err.message, 'erreur');
  }
}

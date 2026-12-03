// Banque et rapprochement (retours du client du 01/12/2026, workflow W10).
// Le relevé arrive en Excel ou CSV (lu ici, sans agent IA : 0 jeton) ou scanné (lu par l'agent, relu dans « Pièces »).
// Chaque opération est rapprochée d'une facture déjà comptabilisée (achat, charge, investissement, vente) ou d'une
// règle (frais bancaires, salaires, CNAS, G50…) ; rien n'est passé en comptabilité sans le clic du collaborateur.
import { h, brut, monter, icone, da, dateFr, periodeFr, sur, toast, vide, telechargerFichier, montantSaisie, fenetre } from '../ui.js';
import { encadreHumain } from './commun.js';
import { lireTableau, lireReleve } from '../../noyau/tableur.js';
import { controleSoldes } from '../../noyau/banque.js';
import { compteValide, libelleCompte, LONGUEUR_COMPTE } from '../../noyau/scf.js';
import { periodeDe } from '../../noyau/format.js';

const SOURCES = { excel: 'Excel', csv: 'CSV', scan: 'Scan lu par l’agent' };
const signe = (m) => (m.debit ? h`<span class="montant neg">− ${da(m.debit)}</span>` : h`<span class="montant">+ ${da(m.credit)}</span>`);
const badgeSoldes = (s) => (s.ok === true ? h`<span class="badge ok">Soldes cohérents</span>` : s.ok === false ? h`<span class="badge erreur">Écart ${da(s.ecart)}</span>` : h`<span class="badge">Soldes non indiqués</span>`);

export default async function (el, ctx) {
  const [id] = ctx.params;
  if (id) return detail(el, ctx, id);
  const b = await ctx.c.appel('GET', `/banque?dossierId=${ctx.dossier}`);
  const exemple = ctx.c.releveExcelExemple?.(ctx.dossier) || null;
  const achats = b.ouvertes.filter((f) => f.sens === 'achat');
  const ventes = b.ouvertes.filter((f) => f.sens === 'vente');

  monter(
    el,
    h`<div class="kpis">
      <div class="kpi"><small>Solde du compte banque en comptabilité</small><b>${da(b.soldeBanque)}</b><span>écritures validées</span></div>
      <div class="kpi"><small>Relevés enregistrés</small><b>${b.releves.length}</b><span>${b.releves.filter((r) => r.rapproches < r.nb).length} à finir de rapprocher</span></div>
      <div class="kpi"><small>Factures d'achat non réglées</small><b>${achats.length}</b><span>${da(achats.reduce((s, f) => s + f.montant, 0))}</span></div>
      <div class="kpi"><small>Factures de vente non encaissées</small><b>${ventes.length}</b><span>${da(ventes.reduce((s, f) => s + f.montant, 0))}</span></div>
    </div>
    <div class="grille grille-2-1">
      <div>
        <section class="carte">
          <div class="carte-tete"><h2>Importer un relevé Excel ou CSV</h2></div>
          <p class="petit">Le fichier de la banque (export Excel ou CSV) est lu dans votre navigateur, sans agent IA : colonnes Date, Libellé, Débit et Crédit (ou Montant). Un relevé papier se dépose comme une pièce : l'agent le lit, vous le relisez.</p>
          <form id="f-import" class="ligne-actions" style="flex-wrap:wrap">
            <input type="file" name="fichier" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" required>
            <button class="btn btn-primaire" type="submit">${icone('depot')} Lire le fichier</button>
            <a class="btn" href="#/deposer">${icone('photo')} Relevé scanné : déposer</a>
          </form>
          ${exemple ? h`<hr><p class="petit muet">Démonstration : relevé d'octobre de ce dossier au format Excel, fictif.</p><div class="ligne-actions"><button class="btn" data-exemple-import>${icone('depot')} Importer le relevé d'exemple</button><button class="btn btn-fantome" data-exemple-telecharger>${icone('telecharger')} Télécharger l'Excel d'exemple</button></div>` : ''}
          <div id="apercu"></div>
        </section>
        ${b.relevesTableurAImporter.length
          ? h`<section class="carte"><h2>Relevés Excel ou CSV déposés, à importer</h2><ul class="liste">${b.relevesTableurAImporter.map((x) => h`<li>${icone('boite')}<div class="corps"><b>${x.nom}</b><span>${x.source === 'client' ? 'Déposé par le client' : 'Déposé par le cabinet'} · ${periodeFr(x.periode)} · ${dateFr(x.recueLe)}</span></div><button class="btn btn-petit btn-primaire" data-importer="${x.id}">Importer</button></li>`)}</ul></section>`
          : ''}
        ${b.relevesScannesAValider.length
          ? h`<section class="carte"><h2>Relevés scannés à relire</h2><p class="petit">L'agent a lu ces relevés ; relisez les opérations, puis validez pour les rapprocher.</p><ul class="liste">${b.relevesScannesAValider.map((x) => h`<li>${icone('piece')}<div class="corps"><b>${x.nom}</b><span>${periodeFr(x.periode)}</span></div><a class="btn btn-petit btn-primaire" href="#/piece/${x.id}">Relire</a></li>`)}</ul></section>`
          : ''}
        <section class="carte">
          <h2>Relevés du dossier</h2>
          ${b.releves.length
            ? h`<div class="table-defile"><table class="tableau empile"><thead><tr><th>Mois</th><th>Source</th><th>Opérations</th><th>Rapprochées</th><th>Soldes</th></tr></thead><tbody>
              ${b.releves.map((r) => h`<tr class="cliquable" data-releve="${r.id}"><td class="titre" data-l="Mois"><b>${periodeFr(r.periode)}</b><span class="sous">${r.nom || ''}</span></td><td data-l="Source">${SOURCES[r.source] || r.source}</td><td data-l="Opérations">${r.nb}</td><td data-l="Rapprochées">${r.rapproches === r.nb ? h`<span class="badge ok">${r.rapproches} / ${r.nb}</span>` : h`<span class="badge alerte">${r.rapproches} / ${r.nb}</span>`}</td><td data-l="Soldes">${badgeSoldes(r.soldes)}</td></tr>`)}
              </tbody></table></div>`
            : vide('Aucun relevé pour ce dossier.', 'boite')}
        </section>
      </div>
      <aside class="carte">
        <h2>Factures en attente de règlement</h2>
        <p class="petit muet">Factures validées payées par chèque, virement ou carte, ou à terme : elles se soldent au rapprochement du relevé.</p>
        ${b.ouvertes.length
          ? h`<ul class="liste">${b.ouvertes.map((f) => h`<li><span class="badge ${f.sens === 'vente' ? 'ok' : ''}">${f.sens === 'vente' ? 'Vente' : f.immo ? 'Invest.' : 'Achat'}</span><div class="corps"><b>${f.tiers}</b><span>fact. ${f.numero} · ${dateFr(f.date)}${f.refPaiement ? ` · chèque ${f.refPaiement}` : ''}</span></div><span class="montant">${da(f.montant)}</span></li>`)}</ul>`
          : h`<p class="muet">Aucune facture en attente.</p>`}
      </aside>
    </div>`,
  );

  // Lecture d'un fichier → aperçu → enregistrement du relevé
  async function lire(octets, nom, { pieceId = null, exempleId = null, periode = '' } = {}) {
    const zone = el.querySelector('#apercu');
    let r;
    try {
      r = lireReleve(await lireTableau(octets));
    } catch (err) {
      monter(zone, h`<div class="encadre erreur" style="margin-top:12px">${icone('attention')}<p>${nom} : ${err.message}</p></div>`);
      return;
    }
    // Le mois se lit sur les dates des opérations (le mois annoncé au dépôt peut être faux)
    const mois = plusFrequent(r.mouvements.map((m) => periodeDe(m.date))) || periode || ctx.periode;
    const s = controleSoldes(r);
    monter(
      zone,
      h`<hr><h3>${nom}</h3>
      <p class="petit">${r.mouvements.length} opération(s) lue(s) · débits ${da(s.debits)} · crédits ${da(s.credits)} · ${badgeSoldes(s)}${s.ok === false ? ' : une ligne manque ou est mal lue, vérifiez le fichier.' : ''}</p>
      ${r.alertes.map((a) => h`<div class="encadre alerte">${icone('attention')}<p>${a}</p></div>`)}
      <div class="table-defile"><table class="tableau petit"><thead><tr><th>Date</th><th>Libellé</th><th class="num">Montant</th></tr></thead><tbody>${r.mouvements.slice(0, 8).map((m) => h`<tr><td>${dateFr(m.date)}</td><td>${m.libelle}</td><td class="num">${signe(m)}</td></tr>`)}</tbody></table></div>
      ${r.mouvements.length > 8 ? h`<p class="tres-petit muet">… et ${r.mouvements.length - 8} autre(s).</p>` : ''}
      <div class="ligne-actions" style="margin-top:10px"><label class="champ" style="margin:0"><span>Mois du relevé</span><input name="mois" value="${mois}" pattern="\\d{4}-\\d{2}" style="width:110px"></label><button class="btn btn-primaire" data-enregistrer ${r.mouvements.length ? '' : brut('disabled')}>${icone('ok')} Enregistrer et rapprocher</button></div>`,
    );
    zone.querySelector('[data-enregistrer]')?.addEventListener('click', async (e) => {
      e.target.disabled = true;
      try {
        const rel = await ctx.c.appel('POST', '/banque/releves', { dossierId: ctx.dossier, periode: zone.querySelector('[name=mois]').value, mouvements: r.mouvements, soldeInitial: r.soldeInitial, soldeFinal: r.soldeFinal, source: /\.csv$/i.test(nom) ? 'csv' : 'excel', nom, pieceId });
        if (exempleId) ctx.c.marquerExempleUtilise?.(exempleId);
        toast(`Relevé enregistré : ${rel.mouvements.length} opération(s) à rapprocher.`, 'ok');
        ctx.aller(`banque/${rel.id}`);
      } catch (err) {
        e.target.disabled = false;
        toast(err.message, 'erreur');
      }
    });
    zone.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  sur(el, 'submit', '#f-import', async (e) => {
    e.preventDefault();
    const f = e.target.fichier.files[0];
    if (!f) return;
    if (f.size > 5 * 1024 * 1024) return toast('Fichier de plus de 5 Mo : est-ce bien un relevé ?', 'erreur');
    await lire(new Uint8Array(await f.arrayBuffer()), f.name);
  });
  sur(el, 'click', '[data-importer]', async (e, btn) => {
    const x = b.relevesTableurAImporter.find((y) => y.id === btn.dataset.importer);
    try {
      await lire(await ctx.c.octetsFichier(x.fichier), x.nom, { pieceId: x.id, periode: x.periode });
    } catch (err) {
      toast(`Lecture impossible : ${err.message}`, 'erreur');
    }
  });
  sur(el, 'click', '[data-exemple-import]', () => lire(exemple.octets, exemple.nom, { exempleId: exemple.exempleId, periode: exemple.periode }));
  sur(el, 'click', '[data-exemple-telecharger]', () => telechargerFichier(exemple));
  sur(el, 'click', '[data-releve]', (e, tr) => ctx.aller(`banque/${tr.dataset.releve}`));
  // Lien « Importer ce relevé dans Banque » depuis la fiche de la pièce
  if (ctx.q.importer) el.querySelector(`[data-importer="${CSS.escape(ctx.q.importer)}"]`)?.click();
}

function plusFrequent(liste) {
  const n = new Map();
  for (const x of liste) if (x) n.set(x, (n.get(x) || 0) + 1);
  return [...n.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || '';
}

async function detail(el, ctx, id) {
  let r = await ctx.c.appel('GET', `/banque/releves/${id}`);
  if (r.releve.dossierId !== ctx.dossier) {
    monter(el, h`<div class="encadre alerte">${icone('cadenas')}<p>Ce relevé appartient à un autre dossier. <a href="#/banque">Retour à la banque du dossier</a></p></div>`);
    return;
  }

  function dessiner() {
    const rel = r.releve;
    const restants = r.lignes.filter((l) => !l.ecriture);
    const compteDe = (f) => (f.sens === 'vente' ? r.comptes.client : f.immo ? r.comptes.fournisseurImmo : r.comptes.fournisseur);
    const facturesPour = (l) => r.ouvertes.filter((f) => f.sens === (l.debit ? 'achat' : 'vente')).sort((a, b) => Math.abs(a.montant - (l.debit || l.credit)) - Math.abs(b.montant - (l.debit || l.credit))).slice(0, 12);
    const ecartBanque = rel.soldeFinal == null ? null : r.soldeBanqueCompta - rel.soldeFinal;
    monter(
      el,
      h`<div class="ligne-actions" style="margin-bottom:12px"><a class="btn btn-fantome" href="#/banque">${icone('retour')} Banque</a><span class="ecart"></span>${r.termine ? h`<span class="badge ok">Relevé entièrement rapproché</span>` : h`<span class="badge alerte">${restants.length} opération(s) à passer</span>`}</div>
      <div class="kpis">
        <div class="kpi"><small>Relevé de ${periodeFr(rel.periode)}</small><b class="petit">${SOURCES[rel.source] || rel.source}</b><span>${rel.nom || ''}</span></div>
        <div class="kpi"><small>Solde final du relevé</small><b class="petit">${rel.soldeFinal == null ? '—' : da(rel.soldeFinal)}</b><span class="ligne">initial ${rel.soldeInitial == null ? '—' : da(rel.soldeInitial)}</span><span>${badgeSoldes(r.soldes)}</span></div>
        <div class="kpi"><small>Débits du relevé</small><b class="petit">${da(r.soldes.debits)}</b><span class="ligne">crédits ${da(r.soldes.credits)}</span><span>${rel.mouvements.length} opération(s)</span></div>
        <div class="kpi ${ecartBanque ? 'accent' : ''}"><small>Compte ${r.comptes.banque} au ${dateFr(r.dateSolde)}</small><b class="petit">${da(r.soldeBanqueCompta)}</b><span>${ecartBanque == null ? 'Solde final du relevé non indiqué' : ecartBanque === 0 ? 'Égal au solde final du relevé' : `Écart ${da(ecartBanque)} avec le relevé${r.termine ? '' : ' (opérations restant à passer)'}`}</span></div>
      </div>
      <section class="carte">
        <div class="carte-tete"><h2>Opérations du relevé</h2><span class="actions"><button class="btn btn-petit btn-fantome" data-soldes>${icone('crayon')} Soldes du relevé</button>${restants.length ? h`<button class="btn btn-primaire" data-valider>${icone('ok')} Passer la sélection</button>` : ''}</span></div>
        ${restants.length ? encadreHumain("Chaque ligne cochée devient une écriture du journal de banque (BQ), équilibrée, lettrée avec sa facture. Vérifiez le compte proposé, surtout les lignes en compte d'attente, puis passez la sélection.") : ''}
        <div class="liste-rappro">
        ${r.lignes.map((l) => {
          const p = l.proposition;
          if (l.ecriture) {
            const contre = l.ecriture.lignes.find((x) => x.compte !== r.comptes.banque);
            return h`<div class="ligne-rappro faite"><span>${icone('ok')}</span><span>${dateFr(l.date)}</span><span><b>${l.libelle}</b>${l.reference ? h`<span class="sous muet">réf. ${l.reference}</span>` : ''}</span><span class="num">${signe(l)}</span><span class="petit">Passée : <b class="mono">${contre?.compte}</b> ${contre ? libelleCompte(contre.compte) : ''}${l.ecriture.lettrage ? h` · <span class="badge ok">lettrée</span>` : ''}</span></div>`;
          }
          const fac = p?.facture;
          return h`<div class="ligne-rappro" data-index="${l.index}">
            <input type="checkbox" class="choix-ligne" ${p && p.type !== 'attente' ? brut('checked') : ''} aria-label="Passer cette opération">
            <span>${dateFr(l.date)}</span>
            <span><b>${l.libelle}</b>${l.reference ? h`<span class="sous muet">réf. ${l.reference}</span>` : ''}<span class="sous ${p?.type === 'attente' ? 'texte-alerte' : 'muet'}">${p?.raison || ''}</span></span>
            <span class="num">${signe(l)}</span>
            <span class="proposition">
              <select name="facture" aria-label="Facture rapprochée"><option value="">Sans facture (règle ou compte)</option>${facturesPour(l).map((f) => h`<option value="${f.pieceId}" data-compte="${compteDe(f)}" ${fac?.pieceId === f.pieceId ? brut('selected') : ''}>${f.tiers} — ${f.numero} — ${da(f.montant)}${f.montant !== (l.debit || l.credit) ? ' (montant différent)' : ''}</option>`)}</select>
              <input name="compte" value="${p?.compte || ''}" list="plan-bq" inputmode="numeric" size="8" aria-label="Compte" title="Compte de ${LONGUEUR_COMPTE} chiffres au moins">
              <input name="libelle" value="${p?.libelle || l.libelle}" aria-label="Libellé de l'écriture" style="flex:1;min-width:160px">
              ${p?.type === 'attente' ? h`<span class="badge alerte">compte d'attente</span>` : p?.type === 'facture' ? h`<span class="badge ok">facture ${fac.numero}</span>` : p?.type === 'regle' ? h`<span class="badge">règle</span>` : ''}
            </span>
          </div>`;
        })}
        </div>
        <datalist id="plan-bq">${Object.entries(r.plan).map(([c, l]) => h`<option value="${c}">${l}</option>`)}</datalist>
      </section>`,
    );
  }
  dessiner();

  sur(el, 'change', '[name=facture]', (e, s) => {
    const ligne = s.closest('[data-index]');
    const opt = s.selectedOptions[0];
    if (opt?.dataset.compte) ligne.querySelector('[name=compte]').value = opt.dataset.compte;
    ligne.querySelector('.choix-ligne').checked = true;
  });
  sur(el, 'input', '[name=compte], [name=libelle]', (e, i) => {
    i.closest('[data-index]').querySelector('.choix-ligne').checked = true;
  });
  sur(el, 'click', '[data-valider]', async (e, btn) => {
    const lignes = [...el.querySelectorAll('[data-index]')].filter((x) => x.querySelector('.choix-ligne').checked).map((x) => ({ index: Number(x.dataset.index), compte: x.querySelector('[name=compte]').value.trim(), pieceId: x.querySelector('[name=facture]').value || null, libelle: x.querySelector('[name=libelle]').value.trim() }));
    if (!lignes.length) return toast('Aucune opération cochée.', 'erreur');
    const faux = lignes.find((l) => !compteValide(l.compte));
    if (faux) return toast(`Compte « ${faux.compte || 'vide'} » : ${LONGUEUR_COMPTE} chiffres au moins (ex. 627000).`, 'erreur');
    btn.disabled = true;
    try {
      const res = await ctx.c.appel('POST', `/banque/releves/${id}/valider`, { lignes });
      toast(`${res.validees} écriture(s) de banque passée(s)${res.termine ? ' : relevé entièrement rapproché.' : '.'}`, 'ok');
      r = res;
      dessiner();
      ctx.rafraichirCompteurs();
    } catch (err) {
      btn.disabled = false;
      toast(err.message, 'erreur');
    }
  });
  sur(el, 'click', '[data-soldes]', async () => {
    const res = await fenetre({
      titre: 'Soldes du relevé',
      corps: h`<p class="petit muet">Tels qu'imprimés sur le relevé (solde créditeur en banque = positif). Ils servent à vérifier qu'aucune opération ne manque.</p><div class="champs champs-2"><label class="champ"><span>Solde initial</span><input name="soldeInitial" value="${r.releve.soldeInitial == null ? '' : montantSaisie(r.releve.soldeInitial)}" inputmode="decimal"></label><label class="champ"><span>Solde final</span><input name="soldeFinal" value="${r.releve.soldeFinal == null ? '' : montantSaisie(r.releve.soldeFinal)}" inputmode="decimal"></label></div>`,
      boutons: [{ libelle: 'Annuler', valeur: 'annuler' }, { libelle: 'Enregistrer', valeur: 'ok', classe: 'btn-primaire' }],
    });
    if (!res) return;
    try {
      // Le noyau convertit lui-même le texte saisi (« 1 250 000,00 ») en centimes
      const x = await ctx.c.appel('POST', `/banque/releves/${id}/soldes`, { soldeInitial: res.donnees.soldeInitial.trim() || null, soldeFinal: res.donnees.soldeFinal.trim() || null });
      r = { ...r, ...x };
      dessiner();
    } catch (err) {
      toast(err.message, 'erreur');
    }
  });
}

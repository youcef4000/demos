// Grand livre, auxiliaires, balances, balance âgée et équilibre (retours du client du 01/12/2026, workflow W11).
// Calculés sur les écritures validées du dossier ouvert ; export Excel de chaque état.
import { h, brut, monter, icone, da, dateFr, sur, toast, telechargerFichier, vide } from '../ui.js';
import { lireDate } from '../../noyau/format.js';

const ONGLETS = [
  ['balance', 'Balance générale'],
  ['grand-livre', 'Grand livre'],
  ['auxiliaire', 'Auxiliaires'],
  ['balance-agee', 'Balance âgée'],
  ['equilibre', 'Équilibre débit / crédit'],
];
const CLASSES = { 1: 'Capitaux', 2: 'Immobilisations', 3: 'Stocks', 4: 'Tiers', 5: 'Financiers', 6: 'Charges', 7: 'Produits' };
const solde = (s) => (s === 0 ? h`<span class="muet">0,00 DA</span>` : h`${da(Math.abs(s))} <small class="muet">${s > 0 ? 'D' : 'C'}</small>`);

export default async function (el, ctx) {
  const q = ctx.q;
  const onglet = ONGLETS.some(([k]) => k === q.onglet) ? q.onglet : 'balance';
  const auj = ctx.moi.aujourdhui;
  const du = q.du || `${auj.slice(0, 4)}-01-01`;
  const au = q.au || auj;
  const type = q.type || (onglet === 'balance-agee' ? 'clients' : 'fournisseurs');
  const compte = (q.compte || '').replace(/\D/g, '');
  const delai = Number(q.delai) || 0;
  const base = new URLSearchParams({ dossierId: ctx.dossier, du, au });
  const appels = {
    balance: () => ctx.c.appel('GET', `/etats/balance?${base}`),
    'grand-livre': () => ctx.c.appel('GET', `/etats/grand-livre?${base}&compte=${compte}`),
    auxiliaire: () => ctx.c.appel('GET', `/etats/auxiliaire?${base}&type=${type}`),
    'balance-agee': () => ctx.c.appel('GET', `/etats/balance-agee?dossierId=${ctx.dossier}&type=${type}&date=${au}&delai=${delai}`),
    equilibre: () => ctx.c.appel('GET', `/etats/equilibre?dossierId=${ctx.dossier}`),
  };
  const [r, eq] = await Promise.all([appels[onglet](), onglet === 'equilibre' ? null : ctx.c.appel('GET', `/etats/equilibre?dossierId=${ctx.dossier}`)]);
  const equilibre = eq || r;

  const naviguer = (ch) => {
    const p = new URLSearchParams({ onglet, ...(q.du ? { du } : {}), ...(q.au ? { au } : {}), ...(compte ? { compte } : {}), ...(q.type ? { type } : {}), ...(delai ? { delai } : {}), ...ch });
    for (const [k, v] of [...p]) if (v === '' || v == null) p.delete(k);
    ctx.aller(`etats?${p}`);
  };

  monter(
    el,
    h`<nav class="onglets" aria-label="États">${ONGLETS.map(([k, l]) => h`<button class="${k === onglet ? 'actif' : ''}" data-onglet="${k}">${l}${k === 'equilibre' && !equilibre.ok ? h` <span class="badge erreur">!</span>` : ''}</button>`)}</nav>
    ${equilibre.ok ? '' : h`<div class="encadre erreur">${icone('attention')}<p><b>Déséquilibre :</b> total débit ${da(equilibre.debit)}, total crédit ${da(equilibre.credit)}${equilibre.desequilibrees.length ? `, ${equilibre.desequilibrees.length} écriture(s) déséquilibrée(s)` : ''}. Corrigez avant tout export : l'équilibre est une règle d'or.</p></div>`}
    ${onglet === 'equilibre'
      ? ''
      : h`<form class="filtres" id="f-filtres">
          ${onglet === 'balance-agee' ? '' : h`<label class="champ" style="margin:0"><span>Du</span><input name="du" value="${dateFr(du)}" style="width:120px" inputmode="numeric"></label>`}
          <label class="champ" style="margin:0"><span>${onglet === 'balance-agee' ? 'À la date du' : 'Au'}</span><input name="au" value="${dateFr(au)}" style="width:120px" inputmode="numeric"></label>
          ${onglet === 'grand-livre' ? h`<label class="champ" style="margin:0"><span>Compte (début)</span><input name="compte" value="${compte}" placeholder="ex. 401 ou 512000" inputmode="numeric" style="width:150px"></label>` : ''}
          ${['auxiliaire', 'balance-agee'].includes(onglet) ? h`<label class="champ" style="margin:0"><span>Tiers</span><select name="type"><option value="fournisseurs" ${type === 'fournisseurs' ? brut('selected') : ''}>Fournisseurs (40)</option><option value="clients" ${type === 'clients' ? brut('selected') : ''}>Clients (41)</option></select></label>` : ''}
          ${onglet === 'balance-agee' ? h`<label class="champ" style="margin:0"><span>Délai de paiement (jours)</span><input name="delai" type="number" min="0" max="180" value="${delai}" style="width:90px"></label>` : ''}
          <button class="btn" type="submit">${icone('relire')} Afficher</button>
          <span class="ecart"></span>
          <button class="btn" type="button" data-export>${icone('telecharger')} Excel</button>
        </form>`}
    ${({ balance: vueBalance, 'grand-livre': vueGrandLivre, auxiliaire: vueAuxiliaire, 'balance-agee': vueAgee, equilibre: vueEquilibre })[onglet](r, { type, compte, au, delai })}`,
  );

  sur(el, 'click', '[data-onglet]', (e, b) => ctx.aller(`etats?${new URLSearchParams({ onglet: b.dataset.onglet, ...(q.du ? { du } : {}), ...(q.au ? { au } : {}) })}`));
  sur(el, 'submit', '#f-filtres', (e) => {
    e.preventDefault();
    const f = e.target;
    const d1 = f.du ? lireDate(f.du.value) : du;
    const d2 = lireDate(f.au.value);
    if ((f.du && !d1) || !d2) return toast('Date au format JJ/MM/AAAA.', 'erreur');
    naviguer({ du: d1, au: d2, ...(f.compte ? { compte: f.compte.value.replace(/\D/g, '') } : {}), ...(f.type ? { type: f.type.value } : {}), ...(f.delai ? { delai: f.delai.value } : {}) });
  });
  sur(el, 'click', '[data-compte]', (e, x) => ctx.aller(`etats?${new URLSearchParams({ onglet: 'grand-livre', compte: x.dataset.compte, ...(q.du ? { du } : {}), ...(q.au ? { au } : {}) })}`));
  sur(el, 'click', '[data-export]', async () => {
    const p = new URLSearchParams({ dossierId: ctx.dossier, etat: onglet, du, au, ...(compte ? { compte } : {}), type, date: au });
    try {
      telechargerFichier(await ctx.c.telecharger(`/export/etat?${p}`));
    } catch (err) {
      toast(err.message, 'erreur');
    }
  });
}

function vueBalance(b) {
  if (!b.lignes.length) return h`<section class="carte">${vide('Aucune écriture validée sur la période.', 'livre')}</section>`;
  return h`<section class="carte">
    <div class="carte-tete"><h2>Balance générale</h2><span class="actions">${b.equilibre ? h`<span class="badge ok">Équilibrée</span>` : h`<span class="badge erreur">Déséquilibrée</span>`}</span></div>
    <div class="table-defile"><table class="tableau"><thead><tr><th>Compte</th><th>Libellé</th><th class="num">Débit</th><th class="num">Crédit</th><th class="num">Solde débiteur</th><th class="num">Solde créditeur</th></tr></thead><tbody>
    ${b.lignes.map((l) => h`<tr class="cliquable" data-compte="${l.compte}" title="Voir le grand livre du compte"><td class="mono">${l.compte}</td><td>${l.libelle}</td><td class="num">${da(l.debit)}</td><td class="num">${da(l.credit)}</td><td class="num">${l.soldeDebiteur ? da(l.soldeDebiteur) : ''}</td><td class="num">${l.soldeCrediteur ? da(l.soldeCrediteur) : ''}</td></tr>`)}
    </tbody><tfoot><tr><td></td><td>Total</td><td class="num">${da(b.total.debit)}</td><td class="num">${da(b.total.credit)}</td><td class="num">${da(b.total.soldeDebiteur)}</td><td class="num">${da(b.total.soldeCrediteur)}</td></tr></tfoot></table></div>
  </section>
  <section class="carte"><h2>Par classe</h2><div class="table-defile"><table class="tableau"><thead><tr><th>Classe</th><th class="num">Débit</th><th class="num">Crédit</th><th class="num">Solde</th></tr></thead><tbody>${b.classes.map((c) => h`<tr><td><b>${c.classe}</b> ${CLASSES[c.classe] || ''}</td><td class="num">${da(c.debit)}</td><td class="num">${da(c.credit)}</td><td class="num">${solde(c.debit - c.credit)}</td></tr>`)}</tbody></table></div></section>`;
}

function vueGrandLivre(r, { compte }) {
  if (!r.comptes.length) return h`<section class="carte">${vide(compte ? `Aucune écriture validée sur les comptes ${compte}… pour la période.` : 'Aucune écriture validée sur la période.', 'livre')}</section>`;
  return h`${r.comptes.length > 1 ? h`<p class="sous-titre">${r.comptes.length} comptes${compte ? ` commençant par ${compte}` : ''}. Saisir un compte pour n'en afficher qu'un.</p>` : ''}
  ${r.comptes.map((c) => h`<section class="carte">
    <div class="carte-tete"><h2><span class="mono">${c.compte}</span> — ${c.libelle}</h2><span class="actions">Solde ${solde(c.solde)}</span></div>
    <div class="table-defile"><table class="tableau petit"><thead><tr><th>Date</th><th>Jnl</th><th>Pièce</th><th>Libellé</th><th class="num">Débit</th><th class="num">Crédit</th><th class="num">Solde</th></tr></thead><tbody>
    ${c.lignes.map((l) => h`<tr><td>${dateFr(l.date)}</td><td>${l.journal}</td><td class="mono">${l.numeroPiece}</td><td>${l.libelle}${l.detail && l.detail !== l.libelle ? h`<span class="sous muet">${l.detail}</span>` : ''}</td><td class="num">${l.debit ? da(l.debit) : ''}</td><td class="num">${l.credit ? da(l.credit) : ''}</td><td class="num">${solde(l.solde)}</td></tr>`)}
    </tbody><tfoot><tr><td colspan="4">Total ${c.compte}</td><td class="num">${da(c.debit)}</td><td class="num">${da(c.credit)}</td><td class="num">${solde(c.solde)}</td></tr></tfoot></table></div>
  </section>`)}`;
}

function vueAuxiliaire(r, { type }) {
  if (!r.tiers.length) return h`<section class="carte">${vide(`Aucun compte ${type === 'clients' ? 'client' : 'fournisseur'} mouvementé sur la période.`, 'personnes')}</section>`;
  const tot = r.tiers.reduce((s, t) => ({ d: s.d + t.debit, c: s.c + t.credit }), { d: 0, c: 0 });
  return h`<section class="carte">
    <div class="carte-tete"><h2>Balance auxiliaire ${type === 'clients' ? 'clients' : 'fournisseurs'}</h2></div>
    <div class="table-defile"><table class="tableau"><thead><tr><th>Tiers</th><th>NIF</th><th class="num">Débit</th><th class="num">Crédit</th><th class="num">Solde</th></tr></thead><tbody>
    ${r.tiers.map((t) => h`<tr><td><b>${t.nom}</b></td><td class="mono">${t.nif || '—'}</td><td class="num">${da(t.debit)}</td><td class="num">${da(t.credit)}</td><td class="num">${solde(t.solde)}</td></tr>`)}
    </tbody><tfoot><tr><td colspan="2">Total</td><td class="num">${da(tot.d)}</td><td class="num">${da(tot.c)}</td><td class="num">${solde(tot.d - tot.c)}</td></tr></tfoot></table></div>
  </section>
  <section class="carte">
    <h2>Grand livre auxiliaire</h2>
    <p class="petit muet">Une ligne est « lettrée » quand la facture et son règlement (relevé bancaire ou caisse) s'annulent.</p>
    ${r.tiers.map((t) => h`<details class="aux"><summary><b>${t.nom}</b> <span class="muet">${t.lignes.length} ligne(s)</span> <span class="ecart"></span> ${solde(t.solde)}</summary>
      <div class="table-defile"><table class="tableau petit"><thead><tr><th>Date</th><th>Jnl</th><th>Pièce</th><th>Libellé</th><th class="num">Débit</th><th class="num">Crédit</th><th></th></tr></thead><tbody>
      ${t.lignes.map((l) => h`<tr><td>${dateFr(l.date)}</td><td>${l.journal}</td><td class="mono">${l.numeroPiece}</td><td>${l.libelle}</td><td class="num">${l.debit ? da(l.debit) : ''}</td><td class="num">${l.credit ? da(l.credit) : ''}</td><td>${l.lettre ? h`<span class="badge ok">lettrée</span>` : h`<span class="badge alerte">ouverte</span>`}</td></tr>`)}
      </tbody></table></div></details>`)}
  </section>`;
}

function vueAgee(r, { type, au, delai }) {
  const libT = { nonEchu: 'Non échu', j30: '0 à 30 j', j60: '31 à 60 j', j90: '61 à 90 j', plus90: 'Plus de 90 j' };
  if (!r.lignes.length) return h`<section class="carte">${vide(`Aucun ${type === 'clients' ? 'client' : 'fournisseur'} avec un solde ouvert au ${dateFr(au)}.`, 'personnes')}</section>`;
  return h`<section class="carte">
    <div class="carte-tete"><h2>Balance âgée ${type === 'clients' ? 'clients (créances)' : 'fournisseurs (dettes)'} au ${dateFr(au)}</h2></div>
    <p class="petit muet">Ancienneté comptée depuis la date de la facture${delai ? `, moins ${delai} jour(s) de délai de paiement` : ''}.</p>
    <div class="table-defile"><table class="tableau"><thead><tr><th>Tiers</th><th class="num">Total dû</th>${r.tranches.map((k) => h`<th class="num">${libT[k]}</th>`)}</tr></thead><tbody>
    ${r.lignes.map((l) => h`<tr><td><b>${l.nom}</b><span class="sous muet">${l.factures.map((f) => `${f.numero} (${f.age} j)`).join(' · ')}</span></td><td class="num"><b>${da(l.total)}</b></td>${r.tranches.map((k) => h`<td class="num ${k === 'plus90' && l[k] ? 'texte-erreur' : ''}">${l[k] ? da(l[k]) : ''}</td>`)}</tr>`)}
    </tbody><tfoot><tr><td>Total</td><td class="num">${da(r.total.total)}</td>${r.tranches.map((k) => h`<td class="num">${da(r.total[k])}</td>`)}</tr></tfoot></table></div>
  </section>`;
}

function vueEquilibre(e) {
  const journaux = Object.entries(e.parJournal);
  return h`<section class="carte">
    <div class="carte-tete"><h2>Contrôle permanent de l'équilibre</h2><span class="actions">${e.ok ? h`<span class="badge ok">Débit = crédit</span>` : h`<span class="badge erreur">Écart ${da(e.ecart)}</span>`}</span></div>
    <p class="petit">Chaque écriture est refusée si elle n'est pas équilibrée (saisie, correction, banque). Ce contrôle refait le total de toutes les écritures validées du dossier.</p>
    <div class="kpis"><div class="kpi"><small>Total débit</small><b class="petit">${da(e.debit)}</b></div><div class="kpi"><small>Total crédit</small><b class="petit">${da(e.credit)}</b></div><div class="kpi"><small>Écritures proposées</small><b class="petit">${e.proposees}</b><span>pas encore comptées</span></div></div>
    <div class="table-defile"><table class="tableau"><thead><tr><th>Journal</th><th class="num">Débit</th><th class="num">Crédit</th><th>Contrôle</th></tr></thead><tbody>
    ${journaux.map(([j, t]) => h`<tr><td><b>${j}</b></td><td class="num">${da(t.debit)}</td><td class="num">${da(t.credit)}</td><td>${t.debit === t.credit ? h`<span class="badge ok">équilibré</span>` : h`<span class="badge erreur">écart ${da(t.debit - t.credit)}</span>`}</td></tr>`)}
    </tbody></table></div>
    ${e.desequilibrees.length ? h`<h3>Écritures déséquilibrées</h3><ul class="controles">${e.desequilibrees.map((x) => h`<li class="erreur">${x.journal} ${x.numeroPiece} : écart ${da(x.ecart)}</li>`)}</ul>` : ''}
  </section>`;
}

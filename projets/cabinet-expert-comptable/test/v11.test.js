// Retours du client du 01/12/2026 : catégorie, contrôles de la facture fournisseur, TVA récupérable, comptes à
// 6 chiffres, relevé bancaire et rapprochement, états (grand livre, balances, balance âgée), verrou des dossiers.
import { test } from 'node:test';
import assert from 'node:assert/strict';

const N = '../public/app/noyau/';
const { normaliserFiche, controler, deductibiliteTVA, proposerCategorie, appliquerCategorie } = await import(`${N}pieces.js`);
const { genererEcritures } = await import(`${N}ecritures.js`);
const { lireReleve, lireTableau, lireCsv } = await import(`${N}tableur.js`);
const { facturesOuvertes, rapprocher, ecritureBancaire, controleSoldes } = await import(`${N}banque.js`);
const { equilibreGeneral, balanceGenerale, auxiliaire, balanceAgee, grandLivre } = await import(`${N}etats.js`);
const { classeur } = await import(`${N}xlsx.js`);
const { creerApi } = await import(`${N}api.js`);
const { creerBaseMemoire } = await import(`${N}base-memoire.js`);
const { compteValide } = await import(`${N}scf.js`);

const D = { id: 'd1', raisonSociale: 'SARL Atlas Test', nif: '999016000000001', rc: '16/00-9912345 B 15', regime: 'reel', impot: 'IBS', salaries: 2, nature: 'marchandises' };
const achat = (o = {}) => normaliserFiche({ typeDoc: 'facture_achat', numero: 'A1', date: '2026-10-08', emetteur: { nom: 'EURL Fournisseur Test', nif: '999016000000777' }, destinataire: { nom: D.raisonSociale, nif: D.nif }, nature: 'marchandises', lignes: [{ libelle: 'Lot de marchandises', montantHT: 1000000, tauxTVA: 19 }], modePaiement: 'virement', ...o }, D);

test('Comptes : 6 chiffres au moins', () => {
  assert.ok(compteValide('401000'));
  assert.ok(compteValide('4010001'));
  assert.ok(!compteValide('401'));
  assert.ok(!compteValide('40100A'));
});

test('Catégorie : investissement détecté (machine, véhicule), choix du cabinet appliqué', () => {
  const camion = achat({ nature: 'frais', lignes: [{ libelle: 'Camion plateau 3,5 t', montantHT: 520000000, tauxTVA: 19, quantite: 1 }] });
  assert.equal(camion.categorieProposee, 'investissement');
  assert.match(camion.raisonCategorie, /bien durable/);
  const petit = achat({ nature: 'frais', lignes: [{ libelle: 'Imprimante jet d’encre', montantHT: 1800000, tauxTVA: 19 }] });
  assert.equal(proposerCategorie(petit).categorie, 'charge', 'sous le seuil : charge');
  assert.equal(achat().categorieProposee, 'achat');
  assert.equal(appliquerCategorie(camion, 'investissement', D).nature, 'immobilisation');
  assert.equal(appliquerCategorie(achat({ nature: 'frais' }), 'achat', D).nature, 'marchandises');
  assert.ok(controler(achat(), { dossier: D }).some((c) => c.code === 'categorie' && c.niveau === 'erreur'), 'catégorie demandée');
});

test('Facture fournisseur : nos informations et la date sont vérifiées', () => {
  const f = achat({ categorie: 'achat', destinataire: { nom: 'SARL Atlas Testé', nif: '999016000000002', rc: '16/00-0000000 B 99' } });
  const c = controler(f, { dossier: D, periode: '2026-10', aujourdhui: '2026-11-10' });
  assert.ok(c.some((x) => x.code === 'dest_nif_faux'));
  assert.ok(c.some((x) => x.code === 'dest_rc'));
  assert.ok(c.some((x) => x.code === 'tva_non_deductible'), 'TVA non récupérable sur une facture qui n’est pas au nom du dossier');
  const future = controler(achat({ categorie: 'achat', date: '2026-12-15' }), { dossier: D, aujourdhui: '2026-11-10' });
  assert.ok(future.some((x) => x.code === 'date_future' && x.niveau === 'erreur'));
  const vieille = controler(achat({ categorie: 'achat', date: '2025-06-02' }), { dossier: D, aujourdhui: '2026-11-10' });
  assert.ok(vieille.some((x) => x.code === 'date_ancienne'));
});

test('TVA récupérable : espèces au-delà du seuil, choix du cabinet, coût de l’achat', () => {
  const especes = achat({ categorie: 'achat', modePaiement: 'especes', lignes: [{ libelle: 'Lot', montantHT: 20000000, tauxTVA: 19 }] });
  const ded = deductibiliteTVA(especes, { dossier: D });
  assert.equal(ded.deductible, false);
  const { ecritures } = genererEcritures({ id: 'p1', dossierId: 'd1', periode: '2026-10', fiche: especes }, D);
  const ac = ecritures[0].lignes;
  assert.ok(!ac.some((l) => l.compte === '445660'), 'pas de TVA déductible');
  assert.equal(ac.find((l) => l.compte === '600000').debit, 23800000, 'TVA ajoutée au coût');
  const force = deductibiliteTVA({ ...especes, tvaDeductible: true }, { dossier: D });
  assert.equal(force.deductible, true);
});

test('Relevé bancaire Excel et CSV lus sans agent', async () => {
  const xlsx = classeur([{ nom: 'Relevé', colonnes: [{ titre: 'Date' }, { titre: 'Libellé' }, { titre: 'Débit', type: 'montant' }, { titre: 'Crédit', type: 'montant' }], lignes: [['05/10/2026', 'CHQ 4410293 EURL FOURNISSEUR TEST', 1190000, null], ['2026-10-20', 'VIR RECU SPA CLIENT TEST', null, 2380000], ['30/10/2026', 'FRAIS TENUE DE COMPTE', 150000, null]] }]);
  const r = lireReleve(await lireTableau(xlsx));
  assert.equal(r.mouvements.length, 3);
  assert.deepEqual(r.mouvements[0], { date: '2026-10-05', libelle: 'CHQ 4410293 EURL FOURNISSEUR TEST', debit: 1190000, credit: 0, reference: '' });
  assert.equal(r.mouvements[1].credit, 2380000);
  const csv = new TextEncoder().encode('Date;Libellé;Montant;Solde\n01/10/2026;Solde initial;;500 000,00\n05/10/2026;Retrait;-10 000,00;490 000,00\n');
  const c = lireReleve(lireCsv(csv));
  assert.equal(c.mouvements.length, 1);
  assert.equal(c.mouvements[0].debit, 1000000);
});

test('Rapprochement : règlements saisis depuis le relevé et lettrés avec les factures', () => {
  const fa = { id: 'pa', dossierId: 'd1', periode: '2026-10', statut: 'comptabilisee', fiche: achat({ categorie: 'achat', modePaiement: 'cheque', refPaiement: '4410293' }) };
  const fv = { id: 'pv', dossierId: 'd1', periode: '2026-10', statut: 'comptabilisee', fiche: normaliserFiche({ typeDoc: 'facture_vente', numero: 'V7', date: '2026-10-11', emetteur: { nom: D.raisonSociale, nif: D.nif }, destinataire: { nom: 'SPA Client Test', nif: '999016000000555' }, nature: 'marchandises', lignes: [{ libelle: 'Vente', montantHT: 2000000, tauxTVA: 19 }], modePaiement: 'a_terme' }, D) };
  const ecr = [...genererEcritures(fa, D).ecritures, ...genererEcritures(fv, D).ecritures].map((e, i) => ({ ...e, id: `e${i}`, statut: 'validee' }));
  const ouvertes = facturesOuvertes([fa, fv], ecr);
  assert.equal(ouvertes.length, 2);
  const mouvements = [
    { date: '2026-10-15', libelle: 'CHQ 4410293 EURL FOURNISSEUR TEST', debit: 1190000, credit: 0 },
    { date: '2026-10-20', libelle: 'VIR RECU SPA CLIENT TEST', debit: 0, credit: 2380000 },
    { date: '2026-10-30', libelle: 'FRAIS TENUE DE COMPTE', debit: 150000, credit: 0 },
    { date: '2026-10-30', libelle: 'OPERATION INCONNUE', debit: 7700, credit: 0 },
  ];
  const props = rapprocher({ mouvements, ouvertes, dossier: D });
  assert.deepEqual(props.map((p) => p.type), ['facture', 'facture', 'regle', 'attente']);
  assert.equal(props[0].facture.pieceId, 'pa');
  assert.equal(props[2].compte, '627000');
  assert.equal(props[3].compte, '471000');
  const bq = props.map((p) => ({ ...ecritureBancaire(p, { dossier: D, releveId: 'r1' }), id: `b${p.index}`, statut: 'validee' }));
  assert.deepEqual(bq[0].lignes.map((l) => [l.compte, l.debit, l.credit]), [['401000', 1190000, 0], ['512000', 0, 1190000]]);
  assert.deepEqual(bq[1].lignes.map((l) => [l.compte, l.debit, l.credit]), [['512000', 2380000, 0], ['411000', 0, 2380000]]);
  const tout = [...ecr, ...bq];
  assert.equal(facturesOuvertes([fa, fv], tout).length, 0, 'factures soldées (lettrées)');
  const four = auxiliaire(tout, { type: 'fournisseurs' });
  assert.equal(four[0].solde, 0);
  assert.ok(four[0].lignes.every((l) => l.lettre));
  assert.ok(equilibreGeneral(tout).ok);
  assert.deepEqual(controleSoldes({ soldeInitial: 10000000, soldeFinal: 10000000 - 1190000 + 2380000 - 150000 - 7700, mouvements }).ok, true);
});

test('États : balance équilibrée, grand livre, balance âgée', () => {
  const e = (id, journal, date, lignes, extra = {}) => ({ id, journal, date, periode: date.slice(0, 7), statut: 'validee', numeroPiece: id, libelle: id, lignes, ...extra });
  const t1 = { nom: 'Client A', nif: '999000000000001' };
  const t2 = { nom: 'Client B', nif: '999000000000002' };
  const ecr = [
    e('v1', 'VT', '2026-07-01', [{ compte: '411000', debit: 119000, credit: 0, tiers: t1 }, { compte: '700000', debit: 0, credit: 100000 }, { compte: '445700', debit: 0, credit: 19000 }], { pieceId: 'p1' }),
    e('v2', 'VT', '2026-10-25', [{ compte: '411000', debit: 238000, credit: 0, tiers: t2 }, { compte: '700000', debit: 0, credit: 200000 }, { compte: '445700', debit: 0, credit: 38000 }], { pieceId: 'p2' }),
    e('b1', 'BQ', '2026-11-02', [{ compte: '512000', debit: 238000, credit: 0 }, { compte: '411000', debit: 0, credit: 238000, tiers: t2 }], { lettrage: 'p2' }),
  ];
  const b = balanceGenerale(ecr);
  assert.ok(b.equilibre);
  assert.equal(b.lignes.find((l) => l.compte === '411000').soldeDebiteur, 119000);
  assert.equal(grandLivre(ecr, { compte: '411' })[0].lignes.at(-1).solde, 119000);
  const ag = balanceAgee(ecr, { type: 'clients', date: '2026-11-10' });
  assert.equal(ag.lignes.length, 1, 'client B soldé');
  assert.equal(ag.lignes[0].nom, 'Client A');
  assert.equal(ag.lignes[0].plus90, 119000);
  const desequilibre = equilibreGeneral([...ecr, e('x', 'OD', '2026-11-03', [{ compte: '471000', debit: 100, credit: 0 }])]);
  assert.equal(desequilibre.ok, false);
  assert.equal(desequilibre.desequilibrees.length, 1);
});

test('Verrou : un seul membre du cabinet à la fois dans un dossier ; comptes à 6 chiffres exigés', async () => {
  const A = { id: 'u1', nom: 'Associée', role: 'associe', actif: true };
  const C = { id: 'u2', nom: 'Collaborateur', role: 'collaborateur', actif: true };
  const base = creerBaseMemoire({ collections: { utilisateurs: [A, C], dossiers: [{ ...D, collaborateurId: 'u2' }] } });
  let t = Date.parse('2026-11-10T09:00:00Z');
  const api = creerApi({ base, moteurs: {}, horloge: () => new Date(t) });
  const appel = (u, m, chemin, corps = {}) => api.traiter(u, m, chemin, { corps, q: Object.fromEntries(new URL(`http://x${chemin}`).searchParams) });
  assert.equal((await appel(C, 'POST', '/dossiers/d1/ouvrir')).statut, 200);
  const bloque = await appel(A, 'GET', '/dossiers/d1');
  assert.equal(bloque.statut, 423);
  assert.match(bloque.json.erreur, /ouvert par Collaborateur/);
  assert.equal((await appel(A, 'POST', '/dossiers/d1/ouvrir')).statut, 423);
  assert.equal((await appel(A, 'GET', '/dossiers')).json.dossiers[0].verrou.nom, 'Collaborateur', 'la liste montre qui est dans le dossier');
  assert.equal((await appel(C, 'GET', '/dossiers/d1')).statut, 200, 'celui qui a ouvert garde l’accès');
  t += 31 * 60_000;
  assert.equal((await appel(A, 'GET', '/dossiers/d1')).statut, 200, 'verrou expiré après 30 minutes sans activité');
  await appel(A, 'POST', '/dossiers/d1/ouvrir');
  await appel(A, 'POST', '/dossiers/d1/fermer');
  assert.equal((await appel(C, 'GET', '/dossiers/d1')).statut, 200, 'libéré à la sortie');
  await appel(C, 'POST', '/dossiers/d1/ouvrir');
  assert.equal((await appel(A, 'POST', '/dossiers/d1/liberer')).statut, 200, 'l’associé peut lever un verrou');
  // Comptes à 6 chiffres
  const schemas = (await appel(A, 'GET', '/parametres/schemas')).json.valeur;
  schemas.tiers.client = '411';
  assert.equal((await appel(A, 'PUT', '/parametres/schemas', { valeur: schemas })).statut, 400);
  assert.equal((await appel(A, 'PUT', '/dossiers/d1', { comptes: { client: '4112' } })).statut, 400);
  assert.equal((await appel(A, 'PUT', '/dossiers/d1', { comptes: { client: '411200' } })).statut, 200);
});

test('Relevé déposé en Excel par le client : aucun agent, importé dans Banque et rattaché à la pièce', async () => {
  const C = { id: 'u2', nom: 'Collaborateur', role: 'collaborateur', actif: true };
  const G = { id: 'u3', nom: 'Gérant', role: 'client', dossierId: 'd1', actif: true };
  const base = creerBaseMemoire({ collections: { utilisateurs: [C, G], dossiers: [{ ...D, collaborateurId: 'u2' }] } });
  let lectures = 0;
  const api = creerApi({ base, moteurs: { lirePiece: async () => (lectures++, { fiche: {}, confiance: 1 }) }, horloge: () => new Date('2026-11-10T09:00:00Z') });
  const appel = (u, m, chemin, corps = {}) => api.traiter(u, m, chemin, { corps, q: Object.fromEntries(new URL(`http://x${chemin}`).searchParams) });
  const dep = await appel(G, 'POST', '/pieces', { periode: '2026-10', type: 'autre', fichier: { ref: 'f1', nom: 'releve octobre.xlsx', mime: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }, attendreLecture: true });
  assert.equal(dep.statut, 200);
  assert.equal(lectures, 0, 'pas d’appel à l’agent IA pour un fichier Excel');
  assert.equal(dep.json.type, 'releve_bancaire');
  assert.equal(dep.json.fiche.tableur, true);
  assert.equal((await appel(C, 'POST', `/pieces/${dep.json.id}/valider`)).statut, 400, 'se valide par l’import dans Banque');
  const b = (await appel(C, 'GET', '/banque?dossierId=d1')).json;
  assert.equal(b.relevesTableurAImporter.length, 1);
  assert.equal(b.relevesScannesAValider.length, 0);
  const rel = await appel(C, 'POST', '/banque/releves', { dossierId: 'd1', pieceId: dep.json.id, mouvements: [{ date: '2026-10-30', libelle: 'FRAIS TENUE DE COMPTE', debit: 150000, credit: 0 }], soldeInitial: 1000000, soldeFinal: 850000 });
  assert.equal(rel.statut, 200, JSON.stringify(rel.json));
  assert.equal(rel.json.periode, '2026-10', 'mois de la pièce');
  assert.equal(base.lire('pieces', dep.json.id).statut, 'validee');
  assert.equal((await appel(C, 'POST', '/banque/releves', { dossierId: 'd1', pieceId: dep.json.id, mouvements: [{ date: '2026-10-30', libelle: 'X', debit: 1, credit: 0 }] })).statut, 400, 'pas d’import en double');
  const etat = (await appel(C, 'GET', `/banque/releves/${rel.json.id}`)).json;
  assert.equal(etat.lignes[0].proposition.compte, '627000', 'règle « frais bancaires »');
  assert.equal(etat.comptes.banque, '512000');
  const v = await appel(C, 'POST', `/banque/releves/${rel.json.id}/valider`, { lignes: [{ index: 0, compte: '627000' }] });
  assert.equal(v.json.validees, 1);
  assert.ok(v.json.termine);
  assert.equal(base.lire('pieces', dep.json.id).statut, 'comptabilisee', 'pièce rangée quand le relevé est entièrement rapproché');
  assert.equal((await appel(C, 'POST', `/banque/releves/${rel.json.id}/valider`, { lignes: [{ index: 0, compte: '627' }] })).json.validees, 0, 'ligne déjà passée');
});

test('Fiche d’une facture d’achat : TVA récupérable et libellé des écritures renvoyés au cabinet, pas au client', async () => {
  const C = { id: 'u2', nom: 'Collaborateur', role: 'collaborateur', actif: true };
  const G = { id: 'u3', nom: 'Gérant', role: 'client', dossierId: 'd1', actif: true };
  const base = creerBaseMemoire({ collections: { utilisateurs: [C, G], dossiers: [{ ...D, collaborateurId: 'u2' }] } });
  const fiche = achat({ modePaiement: 'cheque', refPaiement: '4410293' });
  const api = creerApi({ base, moteurs: { lirePiece: async () => ({ fiche, confiance: 0.95 }) }, horloge: () => new Date('2026-11-10T09:00:00Z') });
  const appel = (u, m, chemin, corps = {}) => api.traiter(u, m, chemin, { corps, q: Object.fromEntries(new URL(`http://x${chemin}`).searchParams) });
  const dep = await appel(G, 'POST', '/pieces', { periode: '2026-10', type: 'facture_achat', fichier: { ref: 'f1', nom: 'fa.jpg', mime: 'image/jpeg' }, attendreLecture: true });
  const vu = (await appel(C, 'GET', `/pieces/${dep.json.id}`)).json;
  assert.equal(vu.tva.deductible, true);
  assert.equal(vu.libelle, 'EURL Fournisseur Test — chèque n° 4410293');
  assert.ok(vu.categories.investissement);
  const client = (await appel(G, 'GET', `/pieces/${dep.json.id}`)).json;
  assert.equal(client.tva, null);
  assert.equal(client.libelle, '');
  // Le cabinet décoche « TVA récupérable » : choix gardé sur la fiche
  await appel(C, 'PUT', `/pieces/${dep.json.id}`, { fiche: { ...vu.piece.fiche, categorie: 'achat', tvaDeductible: false } });
  const apres = (await appel(C, 'GET', `/pieces/${dep.json.id}`)).json;
  assert.equal(apres.tva.deductible, false);
  assert.ok(apres.piece.controles.some((c) => c.code === 'tva_non_deductible'));
});

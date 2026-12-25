// Les règles du moteur, vérifiées deux fois : avec le rangement du navigateur et avec SQLite.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Depot } from '../../../sites/zidli/js/depot.js';
import { JOUR, Moteur, OFFERTS } from '../../../sites/zidli/js/moteur.js';
import { METIERS } from '../../../sites/zidli/js/metiers.js';
import { telephone } from '../../../sites/zidli/js/pays.js';
import { Base } from '../base.mjs';

const refus = (code) => (e) => e.code === code || assert.fail(`attendu ${code}, reçu ${e.code || e.stack}`);
for (const [nom, ouvrir] of [['navigateur', () => new Depot()], ['SQLite', () => new Base()]]) describe(`moteur · ${nom}`, () => {
  const T0 = Date.UTC(2027, 2, 1, 9, 0); // un lundi, 10 h à Alger
  const monter = (x = {}) => { const h = { t: T0 }, m = new Moteur(ouvrir(), { maintenant: () => h.t }), b = m.creer({ nom: 'Café du Port', metier: 'cafe', pays: 'DZ', langue: 'fr', ...x }); let n = 0; return { h, m, b, client: (o = {}, bb = b) => m.inscrire(bb, { prenom: 'Lina', tel: `0550${String(100000 + n++)}`, accord: true, ...o }), lire: (id) => m.d.un('clients', { id }) }; };

  it('la carte part avec de l’avance, et le cadeau tombe au bon passage', () => {
    const { m, b, h, client, lire } = monter(), c = client(); assert.equal(c.points, 2); let r;
    for (let i = 0; i < 8; i++) { r = m.passer(b, c.id); h.t += JOUR; if (i < 7) assert.ok(!r.nouveaux.some((g) => g.sorte === 'palier'), `passage ${i + 1}`); }
    assert.ok(r.nouveaux.some((g) => g.sorte === 'palier' && g.texte === b.regles.cadeau)); assert.equal(lire(c.id).points, 0); assert.equal(lire(c.id).passages, 8);
  });
  it('le cadeau du retour n’est valable que le lendemain, puis expire', () => {
    const { m, b, h, client } = monter(), c = client(), g = m.passer(b, c.id).nouveaux.find((x) => x.sorte === 'retour'); assert.throws(() => m.remettre(b, g.id), refus('demain'));
    h.t += 15 * 36e5; m.remettre(b, g.id); assert.throws(() => m.remettre(b, g.id), refus('pris')); const c2 = client(), g2 = m.passer(b, c2.id).nouveaux[0]; h.t += 10 * JOUR; assert.throws(() => m.remettre(b, g2.id), refus('expire')); assert.equal(m.cadeaux(c2).length, 0);
  });
  it('un ami : cadeau tout de suite pour lui, merci pour l’autre seulement après un vrai passage', () => {
    const { m, b, client } = monter(), lina = client(), sami = client({ prenom: 'Sami', a: lina.invite }); assert.equal(sami.origine, 'ami'); assert.equal(m.cadeaux(sami)[0].sorte, 'bienvenue'); assert.equal(m.cadeaux(lina).length, 0);
    m.passer(b, sami.id); assert.equal(m.cadeaux(lina).filter((g) => g.sorte === 'merci').length, 1); assert.equal(m.fiche(b, lina.id).amenes, 1); assert.equal(m.resultats(b).ami, 1);
  });
  it('le même numéro ne prend pas deux cartes, ni son propre cadeau d’ami', () => {
    const { client } = monter(), c = client({ tel: '0550 12 34 56' }); assert.equal(c.tel, '213550123456'); assert.throws(() => client({ tel: '+213 550 12 34 56', a: c.invite }), refus('deja')); assert.throws(() => client({ tel: '12' }), refus('tel')); assert.throws(() => client({ prenom: ' ' }), refus('prenom'));
  });
  it('le voisin : chacun envoie des clients nouveaux à l’autre, une seule fois', () => {
    const { m, b, h, client } = monter(), w = m.creer({ nom: 'Salon Amel', metier: 'coiffure', pays: 'DZ', langue: 'fr' }); m.demander(b, w.slug); assert.equal(m.voisins(w)[0].recue, true);
    const c0 = client(); m.passer(b, c0.id); assert.equal(m.carte(c0).voisin, null); m.repondre(w, m.voisins(w)[0].id, true); h.t += JOUR; m.passer(b, c0.id);
    const v = m.carte(c0).voisin; assert.equal(v.nom, 'Salon Amel'); assert.equal(v.cadeau, w.regles.voisin.cadeau); const chez = m.inscrire(w, { prenom: 'Lina', tel: c0.tel, v: v.jeton }); assert.equal(chez.origine, 'voisin'); assert.equal(m.cadeaux(chez)[0].texte, w.regles.voisin.cadeau);
    assert.throws(() => m.inscrire(w, { prenom: 'Lina', tel: c0.tel, v: v.jeton }), refus('deja')); assert.equal(m.inscrire(w, { prenom: 'Autre', tel: '0661000000', v: v.jeton }).origine, 'comptoir');
    assert.equal(m.voisins(b)[0].envoyes, 0); m.passer(w, chez.id); assert.equal(m.voisins(b)[0].envoyes, 1); assert.equal(m.voisins(w)[0].recus, 1); h.t += JOUR; m.passer(b, c0.id); assert.equal(m.carte(c0).voisin, null);
  });
  it('un client déjà connu du voisin ne reçoit pas son cadeau', () => { const { m, b, client } = monter(), w = m.creer({ nom: 'Salon Amel', metier: 'coiffure', pays: 'DZ' }); m.demander(b, w.slug); m.demander(w, b.slug); const c = client(); client({ tel: c.tel }, w); m.passer(b, c.id); assert.equal(m.carte(c).voisin, null); });
  it('deux appuis ne font pas deux passages', () => {
    const { m, b, h, client, lire } = monter(), c = client(); m.passer(b, c.id, { cle: 'x1' }); assert.equal(m.passer(b, c.id, { cle: 'x1' }).deja, true); assert.equal(lire(c.id).passages, 1);
    h.t += 60e3; assert.throws(() => m.passer(b, c.id), refus('double')); m.passer(b, c.id, { confirme: true }); assert.equal(lire(c.id).passages, 2);
  });
  it('annuler un passage efface tout ce qu’il avait déclenché', () => {
    const { m, b, h, client, lire } = monter(), lina = client(), sami = client({ a: lina.invite }), avant = lire(sami.id), p = m.passer(b, sami.id); m.annuler(b, p.passage.id); assert.deepEqual(lire(sami.id), avant); assert.equal(m.cadeaux(lina).length, 0); assert.equal(m.cadeaux(sami).length, 1);
    assert.equal(m.resultats(b).passages, 0); assert.throws(() => m.annuler(b, p.passage.id), refus('passage')); const q = m.passer(b, sami.id); m.remettre(b, m.cadeaux(lina)[0].id); assert.throws(() => m.annuler(b, q.passage.id), refus('pris')); h.t += JOUR; const z = m.passer(b, sami.id); m.passer(b, sami.id, { confirme: true }); assert.throws(() => m.annuler(b, z.passage.id), refus('dernier'));
  });
  it('les heures calmes comptent double, à l’heure de la boutique', () => {
    const { m, b, h, client, lire } = monter(), c = client(), x = m.modifier(b, { regles: { calme: { actif: true, jours: [1], de: 14, a: 17 } } }); assert.equal(m.estCalme(x), false); h.t = Date.UTC(2027, 2, 1, 13, 30); assert.equal(m.estCalme(x), true);
    m.passer(x, c.id); assert.equal(lire(c.id).points, 4); h.t = Date.UTC(2027, 2, 1, 16, 0); assert.equal(m.estCalme(x), false); assert.throws(() => m.modifier(b, { regles: { calme: { de: 18, a: 9 } } }), refus('heures'));
  });
  it('au montant : cent dinars font un point, et un gros achat peut donner deux cadeaux', () => {
    const { m, b, client, lire } = monter({ metier: 'vetements' }), c = client(); assert.throws(() => m.passer(b, c.id), refus('montant')); const r = m.passer(b, c.id, { montant: 4590000 }); assert.equal(r.gagne, 459); assert.equal(r.nouveaux.filter((g) => g.sorte === 'palier').length, 2); assert.equal(lire(c.id).points, 40 + 459 - 400); assert.equal(lire(c.id).total, 4590000);
  });
  it('un absent est repéré selon son propre rythme, et son retour est compté', () => {
    const { m, b, h, client } = monter(), c = client(); for (let i = 0; i < 5; i++) { m.passer(b, c.id); h.t += 7 * JOUR; } assert.equal(m.clients(b)[0].absent, false); h.t += 8 * JOUR; assert.equal(m.clients(b)[0].absent, true); assert.equal(m.conseils(b).find((x) => x.sorte === 'reveil').n, 1);
    const e = m.ecrire(b, c.id, 'reveil'); assert.equal(e.tel, c.tel); assert.ok(e.cadeau); assert.ok(!m.conseils(b).some((x) => x.sorte === 'reveil')); h.t += 2 * JOUR; m.passer(b, c.id); assert.equal(m.resultats(b).revenus, 1);
  });
  it('sans accord, on n’écrit pas', () => { const { m, b, client } = monter(), c = client({ accord: false }); m.passer(b, c.id); assert.throws(() => m.ecrire(b, c.id, 'libre'), refus('accord')); assert.equal(m.carte(m.regler(c, true)).accord, true); assert.ok(m.ecrire(b, c.id, 'libre')); });
  it('dix clients amenés sont offerts ; ensuite la carte continue, les promesses aussi, et Plus rouvre tout', () => {
    const { m, b, h, client, lire } = monter(), lina = client(); let dernier; for (let i = 0; i < OFFERTS; i++) { dernier = client({ a: lina.invite }); assert.equal(m.ouvert(b), true); m.passer(b, dernier.id); }
    assert.equal(m.ouvert(b), false); assert.equal(m.vitrine(b).ami, null); const x = client({ a: lina.invite }); assert.equal(x.origine, 'comptoir'); m.passer(b, x.id); assert.equal(lire(x.id).passages, 1); assert.equal(m.cadeaux(lina).length, OFFERTS); m.remettre(b, m.cadeaux(lina)[0].id);
    assert.equal(m.conseils(b)[0].sorte, 'plus'); m.d.changer('boutiques', b.id, { plus_fin: h.t + JOUR }); const b2 = m.d.un('boutiques', { id: b.id }); assert.equal(m.ouvert(b2), true); assert.equal(client({ a: lina.invite }, b2).origine, 'ami');
  });
  it('l’anniversaire se fête une fois par an', () => { const { m, b, h, client } = monter(), c = client({ anniv: '03-04' }); m.passer(b, c.id); const x = m.parJeton(c.jeton); assert.equal(m.carte(x).cadeaux.filter((g) => g.sorte === 'anniversaire').length, 1); m.carte(x); assert.equal(m.d.compter('cadeaux', { client: c.id, sorte: 'anniversaire' }), 1); h.t += 365 * JOUR; assert.equal(m.carte(x).cadeaux.filter((g) => g.sorte === 'anniversaire').length, 1); });
  it('effacer sa carte enlève la personne, pas les chiffres', () => { const { m, b, client, lire } = monter(), c = client(); m.passer(b, c.id); m.effacer(c); const x = lire(c.id); for (const k of ['tel', 'anniv', 'jeton', 'code', 'invite']) assert.equal(x[k], null); assert.equal(x.prenom, ''); assert.throws(() => m.parJeton(c.jeton), refus('carte')); assert.equal(m.clients(b).length, 0); assert.equal(m.resultats(b).passages, 1); assert.ok(client({ tel: `0${c.tel.slice(3)}` })); });
  it('chercher par code, par fin de numéro, par prénom', () => { const { m, b, client } = monter(), c = client({ prenom: 'Éléonore', tel: '0550987654' }); client({ prenom: 'Karim' }); for (const q of [c.code, `ZIDLI:${c.code}`, c.code.toLowerCase(), '7654', '0550987654', 'eleo']) assert.deepEqual(m.chercher(b, q).map((x) => x.id), [c.id], q); assert.equal(m.chercher(b, 'x').length, 0); });
  it('le réglage refuse ce qui n’a pas de sens', () => {
    const { m, b, client } = monter(); let x = m.modifier(b, { theme: { c1: 'rouge', c2: '#ABCDEF', motif: 'nid', logo: 'javascript:1' }, regles: { objectif: 999, avance: 500 } }); assert.equal(x.theme.c1, b.theme.c1); assert.equal(x.theme.c2, '#abcdef'); assert.equal(x.theme.motif, 'rond'); assert.equal(x.theme.logo, ''); assert.equal(x.regles.objectif, 40); assert.equal(x.regles.avance, 20);
    assert.throws(() => m.modifier(b, { infos: { avis: 'javascript:alert(1)' } }), refus('lien')); assert.throws(() => m.modifier(b, { regles: { ami: { cadeau: '' } } }), refus('cadeau')); assert.equal(m.modifier(b, { nom: '<b>Chez\nNora</b>' }).nom, 'b Chez Nora /b'); m.passer(b, client().id); assert.throws(() => m.modifier(b, { regles: { mode: 'montant' } }), refus('mode'));
  });
  it('un tableau de résultats ne promet rien quand il n’y a rien', () => { const { m, b } = monter(), r = m.resultats(b); assert.equal(r.nouveaux, 0); assert.deepEqual(r.secondes, { n: 0, sur: 0 }); assert.deepEqual(m.conseils(b), []); assert.deepEqual(m.demarrage(b).map((p) => p.fait), [false, false, false]); });
  // ── Ce que la visite de Fidelix a ajouté
  it('un menu de cadeaux : le client choisit, ne dépense que le prix, et garde le reste', () => {
    const { m, client, h, lire, b: b0 } = monter(), b = m.modifier(b0, { regles: { cadeaux: [{ cout: 10, cadeau: 'Un petit déjeuner' }, { cout: 4, cadeau: 'Un café' }] } }); assert.equal(b.regles.objectif, 4); assert.equal(b.regles.cadeau, 'Un café'); assert.deepEqual(b.regles.paliers, [{ cout: 10, cadeau: 'Un petit déjeuner' }]);
    const c = client({}, b); for (let i = 0; i < 4; i++) { const r = m.passer(b, c.id); assert.ok(!r.nouveaux.some((g) => g.sorte === 'palier')); h.t += JOUR; } assert.equal(lire(c.id).points, 6); assert.throws(() => m.echanger(b, c.id, 10), refus('solde')); assert.throws(() => m.echanger(b, c.id, 5), refus('cadeau-perdu'));
    const g = m.echanger(b, c.id, 4); assert.equal(g.texte, 'Un café'); assert.equal(lire(c.id).points, 2); assert.equal(m.resultats(b).cadeaux, 1); m.rendre(b, g.id); assert.equal(lire(c.id).points, 6); assert.equal(m.resultats(b).cadeaux, 0);
    assert.throws(() => m.modifier(b, { regles: { cadeaux: [{ cout: 4, cadeau: 'A' }, { cout: 4, cadeau: 'B' }] } }), refus('paliers')); assert.throws(() => m.modifier(b, { regles: { cadeaux: [{ cout: 4, cadeau: '' }] } }), refus('cadeau')); assert.throws(() => m.modifier(b, { regles: { cadeaux: [] } }), refus('cadeau'));
  });
  it('après un échange, annuler le passage ne rend pas ce qui a été dépensé', () => {
    const { m, client, h, lire, b: b0 } = monter(), b = m.modifier(b0, { regles: { cadeaux: [{ cout: 4, cadeau: 'A' }, { cout: 10, cadeau: 'B' }] } }), c = client({}, b); let p; for (let i = 0; i < 2; i++) { p = m.passer(b, c.id).passage; h.t += JOUR / 2; }
    const g = m.echanger(b, c.id, 4); assert.equal(lire(c.id).points, 0); assert.throws(() => m.annuler(b, p.id), refus('pris')); m.rendre(b, g.id); m.annuler(b, p.id); assert.equal(lire(c.id).points, 3); h.t += 2 * JOUR; m.passer(b, c.id); m.corriger(b, c.id, { points: 5, motif: 'oubli' }); const q = m.echanger(b, c.id, 4); h.t += 2 * JOUR; assert.throws(() => m.rendre(b, q.id), refus('tard'));
  });
  it('revenir à un seul cadeau, ou le rapprocher, honore les cartes déjà pleines', () => {
    const { m, client, lire, b: b0 } = monter(), b = m.modifier(b0, { regles: { cadeaux: [{ cout: 5, cadeau: 'A' }, { cout: 10, cadeau: 'B' }] } }), c = client({}, b); m.corriger(b, c.id, { points: 6, motif: 'carte en carton' }); assert.equal(lire(c.id).points, 8);
    m.modifier(b, { regles: { cadeaux: [{ cout: 7, cadeau: 'A' }] } }); assert.equal(lire(c.id).points, 1); assert.equal(m.cadeaux(c).filter((g) => g.sorte === 'palier' && g.texte === 'A').length, 1);
  });
  it('la cagnotte : un pourcentage de chaque achat, à dépenser dès le minimum', () => {
    const { m, client, h, lire, b: b0 } = monter(), b = m.modifier(b0, { regles: { mode: 'cagnotte', taux: 5, objectif: 20000, avance: 0 } }), c = client({}, b); assert.equal(c.points, 0); assert.throws(() => m.passer(b, c.id), refus('montant')); m.passer(b, c.id, { montant: 333300 }); assert.equal(lire(c.id).points, 16600); h.t += JOUR; // 166,65 DA : des dinars entiers
    assert.throws(() => m.passer(b, c.id, { montant: 100000, utiliser: 100 }), refus('minimum')); m.passer(b, c.id, { montant: 200000 }); h.t += JOUR; assert.equal(lire(c.id).points, 26600); assert.throws(() => m.passer(b, c.id, { montant: 200000, utiliser: 30000 }), refus('solde')); assert.throws(() => m.passer(b, c.id, { montant: 10000, utiliser: 20000 }), refus('solde'));
    const r = m.passer(b, c.id, { montant: 100000, utiliser: 20000 }); assert.equal(r.utilise, 20000); assert.equal(r.passage.montant, 80000); assert.equal(lire(c.id).points, 6600 + 4000); assert.equal(lire(c.id).total, 333300 + 200000 + 80000); m.annuler(b, r.passage.id); assert.equal(lire(c.id).points, 26600); assert.equal(m.resultats(b).cadeaux, 0);
  });
  it('changer de mode avant le premier passage remet les cartes dans la bonne unité ; après, c’est refusé', () => {
    const { m, b, client, lire } = monter(), c = client(); assert.equal(c.points, 2); const x = m.modifier(b, { regles: { mode: 'montant', cadeaux: [{ cout: 100, cadeau: 'A' }], avance: 30 } }); assert.equal(lire(c.id).points, 30); m.importer(x, [{ prenom: 'Ali', tel: '0661000001', points: 12 }]); assert.throws(() => m.modifier(x, { regles: { mode: 'passages' } }), refus('mode'));
  });
  it('la carte sans donnée : ni nom ni numéro, sauf quand un cadeau d’ami est en jeu', () => {
    const { m, client, lire, b: b0 } = monter(), b = m.modifier(b0, { regles: { demande: 'rien' } }), c = client({ prenom: '', tel: '' }, b), d = client({ prenom: '', tel: '' }, b); assert.equal(c.tel, null); assert.notEqual(c.code, d.code); m.passer(b, c.id); assert.equal(lire(c.id).passages, 1); assert.throws(() => m.ecrire(b, c.id, 'libre'), refus('numero')); assert.ok(!m.conseils(b).some((x) => x.clients.includes(c.id)));
    assert.throws(() => client({ prenom: '', tel: '', a: c.invite }, b), refus('tel')); const e = client({ prenom: '', tel: '0550222333', a: c.invite }, b); assert.equal(e.origine, 'ami'); assert.equal(m.fiche(b, e.id).par, c.code); assert.throws(() => client({ prenom: '', tel: '12' }, b), refus('tel'));
    const p = m.modifier(b, { regles: { demande: 'prenom' } }); assert.throws(() => client({ prenom: '', tel: '' }, p), refus('prenom')); assert.equal(client({ prenom: 'Nora', tel: '' }, p).prenom, 'Nora');
  });
  it('reprendre une liste : les doublons ne bougent pas, les lignes illisibles sont dites, et ce ne sont pas de nouveaux clients', () => {
    const { m, b, client, lire } = monter(), c = client({ tel: '0550123456' }), r = m.importer(b, [{ prenom: 'Lina', tel: '0550123456', points: 7 }, { prenom: 'Ali', tel: '0661000001', points: 7 }, { prenom: 'Zak', tel: 'abc' }, { prenom: '', tel: '0661000002' }, { prenom: 'Mia', tel: '0661000003', points: 25 }], { accord: true });
    assert.deepEqual([r.crees, r.deja, r.refuses], [3, 1, [{ ligne: 3, code: 'tel' }]]); assert.equal(m.d.un('clients', { boutique: b.id, tel: '213661000002' }).prenom, ''); assert.equal(lire(c.id).points, 2); const ali = m.d.un('clients', { boutique: b.id, tel: '213661000001' }); assert.equal(ali.points, 7); assert.equal(ali.origine, 'ancien'); const mia = m.d.un('clients', { boutique: b.id, tel: '213661000003' }); assert.equal(mia.points, 5); assert.equal(m.cadeaux(mia).length, 2);
    assert.equal(m.conseils(b).find((x) => x.sorte === 'carte').n, 3); m.carte(ali); assert.equal(m.conseils(b).find((x) => x.sorte === 'carte').n, 2); const p = m.passer(b, ali.id); assert.equal(p.nouveau, false); assert.equal(m.resultats(b).nouveaux, 0); assert.throws(() => m.importer(b, []), refus('liste')); assert.throws(() => m.importer(b, Array(501).fill({})), refus('trop'));
  });
  it('un solde se corrige avec un motif, et la fiche s’en souvient', () => {
    const { m, b, client, lire } = monter(), c = client(); assert.throws(() => m.corriger(b, c.id, { points: 3 }), refus('motif')); assert.throws(() => m.corriger(b, c.id, { points: -3, motif: 'x' }), refus('solde')); m.corriger(b, c.id, { points: 3, motif: 'carte en carton', qui: 'Rym' }); assert.equal(lire(c.id).points, 5); assert.equal(lire(c.id).passages, 0); const a = m.fiche(b, c.id).ajustements; assert.equal(a.length, 1); assert.equal(a[0].qui, 'Rym'); m.corriger(b, c.id, { points: 6, motif: 'geste' }); assert.equal(lire(c.id).points, 1); assert.equal(m.cadeaux(c).length, 1);
  });
  it('un passage validé sans réseau garde son heure, et ne compte qu’une fois', () => {
    const { m, b, h, client, lire } = monter(), c = client(), quand = h.t; h.t += 5 * 36e5; const r = m.passer(b, c.id, { quand, cle: 'hors-1', confirme: true }); assert.equal(r.passage.le, quand); assert.equal(lire(c.id).dernier_le, quand); assert.equal(m.passer(b, c.id, { quand, cle: 'hors-1', confirme: true }).deja, true);
    m.passer(b, c.id); m.passer(b, c.id, { quand: quand + 36e5, confirme: true }); assert.equal(lire(c.id).dernier_le, h.t); assert.equal(m.passer(b, c.id, { quand: h.t - 9 * JOUR, confirme: true }).passage.le, h.t); assert.equal(m.passer(b, c.id, { quand: h.t + JOUR, confirme: true }).passage.le, h.t);
  });
  it('qui vous a servi : seulement quelqu’un de l’équipe, et le tableau le dit', () => {
    const { m, client, b: b0 } = monter(), b = m.modifier(b0, { regles: { servi: true } }); m.d.poser('equipe', { id: 'e1', boutique: b.id, prenom: 'Rym', jeton: 'j1', cree_le: 1 }); const c = client({ servi: 'Rym', source: 'table' }, b), d = client({ servi: 'Inconnu', source: 'mars' }, b); assert.equal(c.servi, 'Rym'); assert.equal(d.servi, null); assert.equal(d.source, null); m.passer(b, c.id, { qui: 'Rym' }); const r = m.resultats(b); assert.deepEqual(r.equipe, [{ nom: 'Rym', cartes: 1, passages: 1 }]); assert.deepEqual(r.sources, [{ lieu: 'table', n: 1 }]);
  });
  it('les rappels : seulement à ceux qui les ont acceptés, aux bonnes heures, un par semaine', () => {
    const { m, b, h, client } = monter({ metier: 'resto' }), c = client(), muet = client({ accord: false }), sans = client(); for (const x of [c, muet]) m.abonner(x, { canal: 'web', adresse: `https://push.exemple/${x.id}` }); for (const x of [c, muet, sans]) for (let i = 0; i < 5; i++) { m.passer(b, x.id, { confirme: true, quand: h.t }); }
    assert.equal(m.d.un('clients', { id: c.id }).points, 7); for (const g of [c, muet, sans].flatMap((x) => m.cadeaux(x))) m.d.oter('cadeaux', { id: g.id }); assert.deepEqual(m.rappels(b), []); h.t += 4 * JOUR; assert.deepEqual(m.rappels(b).map((x) => [x.client, x.sorte, x.reste]), [[c.id, 'proche', 1]]); assert.equal(m.rappels(b, { tous: true }).length, 2);
    h.t += 14 * 36e5; assert.deepEqual(m.rappels(b), []); assert.equal(m.rappels(b, { tous: true }).length, 2); h.t += 10 * 36e5; m.ecrire(b, c.id, 'proche', { canal: 'auto' }); assert.deepEqual(m.rappels(b), []); h.t += 8 * JOUR; assert.deepEqual(m.rappels(b).map((x) => x.sorte), ['reveil']); assert.deepEqual(m.rappels(m.modifier(b, { regles: { auto: { actif: false } } })), []);
    m.passer(b, c.id); const r = m.resultats(b); assert.equal(r.autos, 1); assert.equal(r.autos_revenus, 1); assert.equal(r.prevenus, 1); m.effacer(c); assert.equal(m.d.compter('abonnes', { client: c.id }), 0);
  });
  it('le mot du magasin s’affiche tout de suite, et ne sonne qu’une fois par semaine', () => {
    const { m, b, h, client } = monter(), c = client(); let r = m.annoncer(b, { texte: 'Fermé vendredi', jours: 3 }); assert.equal(r.envoi, true); assert.equal(m.carte(c).boutique.annonce.texte, 'Fermé vendredi'); h.t += JOUR; r = m.annoncer(r.boutique, { texte: 'Fermé samedi aussi' }); assert.equal(r.envoi, false); assert.equal(m.carte(c).boutique.annonce.texte, 'Fermé samedi aussi'); h.t += 7 * JOUR; assert.equal(m.carte(c).boutique.annonce, null); r = m.annoncer(r.boutique, { texte: 'Ouvert' }); assert.equal(r.envoi, true); r = m.annoncer(r.boutique, { texte: '' }); assert.equal(m.carte(c).boutique.annonce, null);
  });
  it('le conseil sur le seuil : trop loin au rythme réel, il propose plus près', () => {
    const { m, h, client, b: b0 } = monter({ metier: 'coiffure' }), b = m.modifier(b0, { regles: { objectif: 10 } }), l = Array.from({ length: 8 }, () => client({}, b)); for (let i = 0; i < 4; i++) { for (const c of l) m.passer(b, c.id, { confirme: true }); h.t += 21 * JOUR; } const s = m.seuil(b); assert.equal(s.semaines, 27); assert.equal(s.propose, 3); assert.ok(m.conseils(b).some((x) => x.sorte === 'seuil')); assert.equal(m.seuil(m.modifier(b, { regles: { objectif: 3 } })).propose, 0);
  });
  it('les trois gestes de départ, puis plus rien', () => { const { m, b, client } = monter(), c = client(); assert.deepEqual(m.demarrage(b).map((p) => p.fait), [true, false, false]); const x = m.etape(b, 'puce'); m.etape(x, 'n’importe quoi'); assert.equal(m.demarrage(x)[1].fait, true); m.passer(x, c.id); assert.equal(m.demarrage(x), null); });
  it('l’annuaire ne montre que ceux qui l’ont voulu, sans rien sur leurs clients', () => { const { m, b } = monter(); m.creer({ nom: 'Discret', metier: 'cafe', pays: 'DZ' }); assert.deepEqual(m.annuaire(), []); m.modifier(b, { infos: { annuaire: true, lieu: { lat: 36.7538123, lng: 3.0588 } } }); const l = m.annuaire(); assert.equal(l.length, 1); assert.deepEqual(l[0].lieu, { lat: 36.75381, lng: 3.0588 }); assert.ok(!('id' in l[0]) && !('compte' in l[0])); assert.equal(m.modifier(b, { infos: { lieu: { lat: 'x', lng: 3 } } }).infos.lieu, null); });

  it('les horaires creux viennent des vrais passages', () => { const { m, b, h, client } = monter(); const l = Array.from({ length: 10 }, () => client()); for (let j = 0; j < 14; j++) for (const [heure, n] of [[9, 3], [12, 3], [15, j === 5 ? 0 : 1], [18, 3]]) for (let k = 0; k < n; k++) { h.t = T0 + j * JOUR + (heure - 9) * 36e5; m.passer(b, l[(j + k) % 10].id, { confirme: true }); } const c = m.creux(b); assert.ok(c && c.de === 15 && c.a === 18, JSON.stringify(c)); });
  it('chaque métier donne une boutique complète', () => { const { m } = monter(); for (const k of Object.keys(METIERS)) for (const l of ['fr', 'ar', 'en']) { const b = m.creer({ nom: 'X', metier: k, pays: 'US', langue: l }); assert.ok(b.regles.cadeau && b.regles.retour.cadeau && b.regles.ami.cadeau && b.regles.ami.merci && b.regles.voisin.cadeau); assert.ok(b.regles.avance < b.regles.objectif / 2); } });
});
describe('numéros', () => { it('chaque pays a sa façon d’écrire', () => { for (const [x, p, y] of [['0550 12 34 56', 'DZ', '213550123456'], ['٠٥٥٠١٢٣٤٥٦', 'DZ', '213550123456'], ['00213550123456', 'DZ', '213550123456'], ['+213 0550 123456', 'DZ', '213550123456'], ['06 12 34 56 78', 'FR', '33612345678'], ['+213550123456', 'FR', '213550123456'], ['(212) 555-0123', 'US', '12125550123'], ['1 212 555 0123', 'US', '12125550123'], ['0470 12 34 56', 'BE', '32470123456'], ['123', 'FR', null], ['abc', 'FR', null], ['', 'DZ', null]]) assert.equal(telephone(x, p), y, x); }); });

import test from 'node:test';
import assert from 'node:assert/strict';
import { recu } from '../../../sites/batima/js/immeuble.js';
import { bornes, calcule, moisDe, plusMois } from '../paie.mjs';
import { ouvrir, geste, JOUR } from './aide.mjs';

const pres = (a, b, m) => assert.ok(Math.abs(a - b) < 0.01, `${m || ''} ${a} ≠ ${b}`);

test('les mois tombent juste', () => {
  assert.equal(new Date(plusMois(Date.UTC(2027, 0, 31), 1)).toISOString().slice(0, 10), '2027-02-28');
  assert.equal(new Date(plusMois(Date.UTC(2027, 11, 15), 12)).toISOString().slice(0, 10), '2028-12-15');
  assert.equal(moisDe(Date.UTC(2027, 0, 31, 23, 30)), '2027-02', 'minuit passé à Alger'); assert.equal(moisDe(bornes('2027-03')[0]), '2027-03'); assert.equal(moisDe(bornes('2027-03')[1] - 1), '2027-03');
});

test('payer en dinars : la clé n’arrive qu’avec la vraie signature et le bon montant', async () => {
  const m = await ouvrir(), p = await m.entre('samia@exemple.dz');
  const r = await p.a('/payer', { cle: 'semestre', monnaie: 'da', moyen: 'cib' }); assert.match(r.d.url, /chargily/);
  const envoi = JSON.parse(m.banque[0].body); assert.equal(m.banque[0].url, 'https://pay.chargily.net/test/api/v2/checkouts'); assert.equal(envoi.amount, 5400); assert.equal(envoi.currency, 'dzd'); assert.equal(envoi.payment_method, 'cib');
  assert.equal((await p.a('/etat')).d.attente, true);
  assert.equal(await m.chargily('chk_1', 5400, 'checkout.paid', 'mauvaise'), 403); assert.equal((await p.a('/etat')).d.cle, null);
  await m.chargily('chk_1', 100); assert.equal((await p.a('/etat')).d.cle, null, 'montant faux'); assert.ok(m.lettres.some((l) => l.a === 'maison@exemple.dz'));
  assert.equal(await m.chargily('chk_1', 5400), 200); const e = (await p.a('/etat')).d; assert.equal(e.attente, false); assert.equal(e.cle.id, 'semestre'); assert.equal(e.cle.fin, plusMois(m.t, 6));
  m.avance(JOUR); await m.chargily('chk_1', 5400); assert.equal((await p.a('/etat')).d.cle.fin, e.cle.fin, 'un message répété ne rallonge rien');
  assert.ok(m.lettres.some((l) => l.a === 'samia@exemple.dz' && /clé est prête/.test(l.sujet)));
  await m.achete(p, 'mois'); assert.equal((await p.a('/etat')).d.cle.fin, plusMois(e.cle.fin, 1), 'prolonger ajoute après');
  await m.fermer();
});

test('la banque en panne : rien n’est donné, rien n’est débité', async () => {
  const m = await ouvrir(), p = await m.entre('a@b.dz'); m.panne = true; assert.equal((await p.a('/payer', { cle: 'an', monnaie: 'da' })).s, 502); assert.equal((await p.a('/etat')).d.attente, false);
  assert.equal((await m.appel('/payer', { cle: 'an' })).s, 401); assert.equal((await p.a('/payer', { cle: 'gratuite' })).s, 400); await m.fermer();
});

test('payer en euros, puis rendre la clé', async () => {
  const m = await ouvrir(), p = await m.entre('nadia@exemple.fr'); await p.a('/payer', { cle: 'an', monnaie: 'eur' });
  const f = new URLSearchParams(m.banque[0].body); assert.equal(f.get('line_items[0][price_data][unit_amount]'), '8400'); assert.equal(f.get('mode'), 'payment');
  assert.equal(await m.stripe('cs_1', 8400, 'checkout.session.completed', 4000), 403, 'message trop vieux'); assert.equal(await m.stripe('cs_1', 8400), 200); assert.equal((await p.a('/etat')).d.cle.eur, true);
  m.avance(6 * JOUR); const r = await p.a('/rembourser', {}); assert.equal(r.s, 200); assert.match(r.d.message, /84 €/); assert.ok(m.banque.some((b) => b.url.endsWith('/refunds'))); assert.equal((await p.a('/etat')).d.cle, null);
  assert.equal((await p.a('/rembourser', {})).s, 400, 'pas deux fois'); await m.fermer();
});

test('en dinars, le remboursement attend la maison ; après sept jours, c’est fini', async () => {
  const m = await ouvrir(), p = await m.entre('a@b.dz'), q = await m.entre('c@d.dz'), chef = await m.entre('maison@exemple.dz'); await m.achete(p); await m.achete(q);
  await p.a('/rembourser', {}); const l = (await chef.a('/loge')).d; assert.equal(l.rembourser.length, 1); assert.equal(l.abonnes.actifs, 1); assert.equal((await chef.a('/loge/rembourse', { id: l.rembourser[0].id })).d.rembourser.length, 0);
  m.avance(7 * JOUR + 1); assert.equal((await q.a('/rembourser', {})).s, 400); await m.fermer();
});

test('la moitié du net va aux portes regardées, abonné par abonné', async () => {
  const m = await ouvrir(), chef = await m.entre('maison@exemple.dz'); m.fixe(Date.UTC(2027, 1, 2, 19));
  for (const [k, n] of [['photo', 'Yasmine'], ['son', 'Karim']]) assert.equal((await (await m.entre('maison@exemple.dz')).a('/loge/porte', { porte: k, mail: `${k}@exemple.dz`, nom: n })).s, 200);
  const a = await m.entre('a@b.dz'), b = await m.entre('c@d.dz'), c = await m.entre('e@f.dz'); await m.achete(a, 'mois', 'da', 'photo'); await m.achete(b, 'an'); await m.achete(c, 'mois');
  // a : photo seulement. b : photo 10 min + 1 geste (15), couture 5 min + 1 geste (10). c : rien.
  await a.a('/etat', { log: [geste('photo', 1, m.t, 3)] }); await b.a('/etat', { log: [geste('photo', 1, m.t, 10), geste('couture', 1, m.t, 5)] });
  const r = calcule(m.base, '2027-02'), fa = recu(1200).formateurs, fb = recu(700).formateurs, brut = recu(1200).net * 0.2;
  pres(r.portes.photo.parrainDa, brut, 'parrainage'); assert.equal(r.portes.photo.amenes, 1); pres(r.portes.photo.da, fa + fb * 15 / 25 + brut, 'photo'); pres(r.portes.couture.da, fb * 10 / 25, 'couture'); assert.equal(r.portes.son.da, 0);
  pres(r.total.da.reserve, recu(1200).formateurs + fb * 10 / 25, 'réserve : c n’a rien regardé, et couture n’a pas de formateur');
  const t = r.total.da; pres(t.produit, 3100); pres(t.tva + t.frais + t.formateurs + t.maison + brut, 3100, 'pas un dinar perdu');
  // le mois d'après : la clé de l'année donne encore sa tranche, les clés d'un mois sont finies
  m.avance(28 * JOUR); await b.a('/etat', { log: [geste('son', 1, m.t, 5)] }); const s = calcule(m.base, '2027-03'); pres(s.portes.son.da, fb); assert.equal(s.portes.photo.da, 0); pres(s.total.da.produit, 700);
  await m.fermer();
});

test('les minutes d’avant la clé ne paient personne, et on ne se parraine pas soi-même', async () => {
  const m = await ouvrir(); m.fixe(Date.UTC(2027, 1, 2, 19)); const chef = await m.entre('maison@exemple.dz'); await chef.a('/loge/porte', { porte: 'photo', mail: 'photo@exemple.dz', nom: 'Yasmine' });
  const y = await m.entre('photo@exemple.dz'); await y.a('/etat', { log: [geste('photo', 0, m.t)] }); m.avance(JOUR); await m.achete(y, 'mois', 'da', 'photo'); const r = calcule(m.base, '2027-02'); assert.equal(r.portes.photo.da, 0); assert.equal(r.portes.photo.amenes, 0); pres(r.total.da.reserve, recu(1200).formateurs); await m.fermer();
});

test('clôturer un mois fige la paie', async () => {
  const m = await ouvrir(), chef0 = await m.entre('maison@exemple.dz'); await chef0.a('/loge/porte', { porte: 'photo', mail: 'photo@exemple.dz', nom: 'Yasmine' }); const a = await m.entre('a@b.dz'); await m.achete(a, 'an'); await a.a('/etat', { log: [geste('photo', 1, m.t)] });
  m.fixe(Date.UTC(2027, 1, 3)); assert.equal((await chef0.a('/loge/cloturer', {})).s, 409, 'trop tôt'); m.fixe(Date.UTC(2027, 1, 10)); const r = await chef0.a('/loge/cloturer', {}); assert.equal(r.s, 200); const un = Math.round(recu(700).formateurs); assert.equal(r.d.versements[0].da, un); assert.equal(r.d.versements[0].pret, false, 'sous 2 000 DA, on reporte'); assert.equal((await chef0.a('/loge/cloturer', {})).s, 409);
  // deux mois oubliés se clôturent l'un après l'autre, dans l'ordre
  m.fixe(Date.UTC(2027, 1, 12)); await a.a('/etat', { log: [geste('photo', 2, m.t)] }); m.fixe(Date.UTC(2027, 3, 20)); assert.equal((await chef0.a('/loge')).d.cloture.mois, '2027-02'); await chef0.a('/loge/cloturer', {}); const q = await chef0.a('/loge/cloturer', {}); assert.equal(q.d.cloture, null); assert.equal(q.d.versements[0].da, un * 2); assert.equal(q.d.versements[0].du, '2027-01');
  await chef0.a('/loge/porte', { porte: 'photo', mail: 'autre@exemple.dz', nom: 'Karim' }); assert.equal((await chef0.a('/loge')).d.versements[0].pret, true, 'au départ, tout est versé');
  const v = await chef0.a('/loge/verse', { porte: 'photo', mail: 'photo@exemple.dz' }); assert.equal(v.d.versements.length, 0); assert.equal(v.d.verses[0].da, un * 2); assert.ok(m.lettres.some((l) => l.a === 'photo@exemple.dz' && /Ta paie/.test(l.sujet))); await m.fermer();
});

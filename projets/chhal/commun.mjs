// Les règles de ce que les gens partagent : quand un prix est confirmé, quand une promo se montre et quand elle s'efface.
import { createHash, createHmac, randomBytes, randomInt } from 'node:crypto';
import { PAR_ID } from '../../sites/chhal/js/catalogue.js';
import { promoPropre } from '../../sites/chhal/js/partage.js';
import { arrondi } from '../../sites/chhal/js/prix.js';
import { WILAYA } from '../../sites/chhal/js/wilayas.js';
export const JOUR = 864e5, FRAIS_PRIX = 14 * JOUR, FRAIS_PROMO = 10 * JOUR, CONFIRME = 3, PAR_RESEAU = 2;
export class Refus extends Error { constructor(fr, ar, statut = 400) { super(fr); this.fr = fr; this.ar = ar; this.statut = statut; } }
const non = (fr, ar, statut) => { throw new Refus(fr, ar, statut); }, mediane = (l) => { const t = [...l].sort((a, b) => a - b), m = t.length >> 1; return t.length % 2 ? t[m] : (t[m - 1] + t[m]) / 2; };
// Une publication renvoie vers l'endroit où elle a été vue, pas vers n'importe quel site.
const SITES = ['facebook.com', 'fb.watch', 'instagram.com', 'tiktok.com', 'ouedkniss.com', 'youtube.com', 'youtu.be'], lienConnu = (u) => { try { const x = new URL(u).hostname; return SITES.some((s) => x === s || x.endsWith(`.${s}`)); } catch { return false; } };
const louche = (s) => /https?:|www\.|\.(com|net|dz|org|shop)\b|@/i.test(s) || s.replace(/\D/g, '').length >= 8;

export class Commun {
  // reference(id, w) donne le prix officiel du moment, ou null : c'est lui qui écarte les fautes de frappe et les plaisantins.
  constructor(base, { secret, reference = () => null, maintenant = Date.now }) { Object.assign(this, { base, secret, reference, t: maintenant }); }
  sceau(quoi, x) { return createHmac('sha256', this.secret).update(`${quoi}|${x}`).digest('base64url').slice(0, 24); }
  // Le téléphone envoie un numéro tiré au hasard ; l'adresse IP devient une empreinte qui change chaque jour et ne se retrouve pas.
  qui(d, ip) { const a = String(d.appareil || ''); if (!/^[0-9a-f]{24}$/.test(a)) non('Recharge l’application.', 'أعد تحميل التطبيق.'); return { appareil: this.sceau('appareil', a), reseau: this.sceau(`reseau-${new Date(this.t()).toISOString().slice(0, 10)}`, ip) }; }

  prix(q, d) {
    const p = PAR_ID[d.p], w = Number(d.w), x = Number(d.prix), t = this.t(); if (!p || !WILAYA[w] || !(x > 0) || x > 1e6) non('Ce prix est incomplet.', 'هذا السعر غير كامل.');
    const r = this.reference(p.id, w); if (r && (x > r * 2.6 || x < r / 2.6)) non('Ce prix est trop loin de celui du marché. Vérifie le nombre et la quantité.', 'هذا السعر بعيد جدا عن سعر السوق. تحقق من الرقم والكمية.');
    if (this.base.un('SELECT count(*) n FROM prix WHERE appareil = ? AND le > ?', q.appareil, t - JOUR).n >= 80) non('C’est assez pour aujourd’hui, merci.', 'هذا يكفي لليوم، شكرا.', 429);
    this.base.faire('DELETE FROM prix WHERE appareil = ? AND p = ? AND w = ? AND le > ?', q.appareil, p.id, w, t - JOUR); this.base.faire('INSERT INTO prix (appareil, reseau, p, w, prix, le) VALUES (?, ?, ?, ?, ?, ?)', q.appareil, q.reseau, p.id, w, x, t); return { ok: true };
  }
  // Un prix est confirmé quand trois téléphones, sur deux connexions au moins, disent à peu près la même chose en deux semaines.
  confirmes(w) {
    const l = this.base.tous('SELECT appareil, reseau, p, prix, max(le) le FROM prix WHERE w = ? AND le > ? GROUP BY appareil, p', w, this.t() - FRAIS_PRIX), par = {}; for (const x of l) (par[x.p] ||= []).push(x); const r = [];
    for (const [p, tous] of Object.entries(par)) {
      const vus = {}, choisis = tous.sort((a, b) => b.le - a.le).filter((x) => (vus[x.reseau] = (vus[x.reseau] || 0) + 1) <= PAR_RESEAU); if (choisis.length < CONFIRME) continue;
      const m = mediane(choisis.map((x) => x.prix)), accord = choisis.filter((x) => x.prix <= m * 1.4 && x.prix >= m / 1.4); if (accord.length < CONFIRME || new Set(accord.map((x) => x.reseau)).size < 2) continue;
      const v = accord.map((x) => x.prix); r.push({ p, w, prix: arrondi(mediane(v)), min: arrondi(Math.min(...v)), max: arrondi(Math.max(...v)), n: accord.length, date: new Date(Math.max(...accord.map((x) => x.le))).toISOString().slice(0, 10) });
    }
    return r;
  }

  publier(q, d) {
    const p = promoPropre(d), t = this.t(), auj = new Date(t).toISOString().slice(0, 10); if (!p) non('Il faut au moins un produit et un prix.', 'يلزم منتوج وسعر على الأقل.'); if (p.fin && p.fin < auj) non('Cette promo est déjà terminée.', 'هذا العرض انتهى.');
    const m = d.code ? this.base.un('SELECT * FROM magasins WHERE code = ?', this.sceau('magasin', String(d.code).trim().toUpperCase())) : null; if (d.code && !m) non('Ce code de commerçant n’est pas reconnu. Vérifie-le dans les réglages.', 'رمز التاجر غير معروف. تحقق منه في الإعدادات.');
    if (m) { p.magasin = m.nom; p.w = m.w; } else { if (!p.w) non('Choisis la wilaya du magasin.', 'اختر ولاية المتجر.'); if (louche(p.magasin) || louche(p.ou)) non('Mets seulement le nom du magasin et le quartier, sans numéro ni lien.', 'ضع اسم المتجر والحي فقط، بدون رقم أو رابط.'); if (p.lien && !lienConnu(p.lien)) p.lien = ''; }
    for (const l of p.lignes) { const r = this.reference(l.id, p.w), u = l.prix / l.q; if (r && (u > r * 3 || u < r / 4)) non(`Un prix paraît faux : ${PAR_ID[l.id].fr}. Vérifie la quantité.`, `يبدو أن أحد الأسعار خاطئ: ${PAR_ID[l.id].ar}. تحقق من الكمية.`); }
    if (p.fin && Date.parse(p.fin) > t + 60 * JOUR) p.fin = null; const lignes = p.lignes.map((l) => `${l.id}:${l.q}:${l.prix}`).sort().join('|'), empreinte = createHash('sha256').update(`${p.w}|${p.magasin.toLowerCase().replace(/\s+/g, ' ')}|${lignes}`).digest('base64url');
    // La même promo, déjà publiée par quelqu'un d'autre : ça la confirme au lieu de la répéter.
    const deja = this.base.un('SELECT i, appareil FROM promos WHERE empreinte = ? AND le > ? AND retire = 0', empreinte, t - FRAIS_PROMO); if (deja) { if (deja.appareil !== q.appareil) this.voter(q, { id: deja.i, v: 'vrai' }); return { ok: true, i: deja.i }; }
    if (this.base.un('SELECT count(*) n FROM promos WHERE appareil = ? AND le > ?', q.appareil, t - JOUR).n >= (m ? 40 : 8)) non('C’est assez de promos pour aujourd’hui, merci.', 'هذا يكفي من العروض لليوم، شكرا.', 429);
    const i = randomBytes(9).toString('base64url'); this.base.faire('INSERT INTO promos (i, appareil, magasin, w, corps, empreinte, fin, le) VALUES (?, ?, ?, ?, ?, ?, ?, ?)', i, q.appareil, m?.id || null, p.w, JSON.stringify(p), empreinte, p.fin, t); return { ok: true, i };
  }
  voter(q, d) {
    const p = this.base.un('SELECT * FROM promos WHERE i = ? AND retire = 0', String(d.id || '')); if (!p) non('Cette promo n’est plus là.', 'هذا العرض لم يعد موجودا.', 404); if (!['vrai', 'fini'].includes(d.v)) non('Vote inconnu.', 'تصويت غير معروف.');
    if (p.appareil === q.appareil) { if (d.v === 'fini') { this.base.faire('UPDATE promos SET retire = 1 WHERE i = ?', p.i); return { ok: true }; } non('C’est ta promo : les autres la confirmeront.', 'هذا عرضك: الآخرون سيؤكدونه.'); }
    this.base.faire('INSERT INTO votes (promo, appareil, reseau, v, le) VALUES (?, ?, ?, ?, ?) ON CONFLICT (promo, appareil) DO UPDATE SET v = excluded.v, le = excluded.le', p.i, q.appareil, q.reseau, d.v, this.t()); return { ok: true };
  }
  // Une promo s'efface à sa date de fin, après dix jours sans date, ou quand trois personnes disent que c'est fini.
  promos(w) {
    const t = this.t(), auj = new Date(t).toISOString().slice(0, 10), l = this.base.tous('SELECT * FROM promos WHERE retire = 0 AND w = ? AND (fin >= ? OR (fin IS NULL AND le > ?)) ORDER BY le DESC LIMIT 200', w, auj, t - FRAIS_PROMO);
    return l.map((p) => { const compte = (v) => this.base.un('SELECT coalesce(sum(min(k, ?)), 0) n FROM (SELECT count(*) k FROM votes WHERE promo = ? AND v = ? GROUP BY reseau)', PAR_RESEAU, p.i, v).n, vrai = compte('vrai'), fini = compte('fini'); return fini >= CONFIRME && fini > vrai ? null : { ...JSON.parse(p.corps), i: p.i, verifie: !!p.magasin, vrai, le: p.le }; }).filter(Boolean).sort((a, b) => b.verifie - a.verifie || b.vrai - a.vrai || b.le - a.le).slice(0, 60);
  }
  etat(w) { return WILAYA[w] ? { prix: this.confirmes(Number(w)), promos: this.promos(Number(w)) } : { prix: [], promos: [] }; }

  magasin(nom, w) { const n = String(nom || '').trim().slice(0, 60); if (!n || !WILAYA[w]) throw new Error('Il faut un nom et un numéro de wilaya.'); const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', code = Array.from({ length: 10 }, () => A[randomInt(A.length)]).join(''), id = randomBytes(6).toString('hex'); this.base.faire('INSERT INTO magasins VALUES (?, ?, ?, ?, ?)', id, n, Number(w), this.sceau('magasin', code), this.t()); return { id, code }; }
  menage() { const t = this.t(); this.base.faire('DELETE FROM prix WHERE le < ?', t - 60 * JOUR); this.base.faire('DELETE FROM promos WHERE le < ?', t - 90 * JOUR); this.base.faire('DELETE FROM lectures WHERE jour < ?', new Date(t - 60 * JOUR).toISOString().slice(0, 10)); }
}

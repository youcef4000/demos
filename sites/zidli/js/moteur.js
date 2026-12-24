// Le moteur de Zidli : ce qui se passe quand un client entre, revient, amène un ami ou arrive de chez le voisin.
// Le même fichier tourne dans le navigateur (démonstration) et sur le serveur. Il ne connaît ni l'écran, ni le réseau, ni la langue.
import { METIERS, preparer } from './metiers.js';
import { PAYS, telephone } from './pays.js';

export const MIN = 6e4, H = 36e5, JOUR = 864e5;
export const OFFERTS = 10; // clients amenés par un ami ou un voisin avant de devoir payer
const DOUBLE = 15 * MIN, SUITE = 21 * JOUR, ENVOI = 30 * JOUR, ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

// Un refus porte un code ; chaque écran le dit dans sa langue (mots.js, clés « refus.… »).
export class Refus extends Error { constructor(code, infos = {}, statut = 400) { super(code); Object.assign(this, { code, infos, statut }); } }
export const refuser = (code, infos, statut) => { throw new Refus(code, infos, statut); };
export const texte = (v, max) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const entier = (v, min, max, defaut) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : defaut; };
const couleur = (v, defaut) => (/^#[0-9a-f]{6}$/i.test(v || '') ? v.toLowerCase() : defaut);
const horloges = new Map();
export const estSlug = (s) => typeof s === 'string' && /^[a-z0-9-]{1,60}$/.test(s);

export class Moteur {
  constructor(depot, { maintenant = Date.now, octets = (n) => crypto.getRandomValues(new Uint8Array(n)) } = {}) { Object.assign(this, { d: depot, maintenant, octets }); }
  id() { return [...this.octets(9)].map((x) => (x % 36).toString(36)).join('') + this.maintenant().toString(36); }
  code(n = 6) { let s = ''; while (s.length < n) for (const x of this.octets(n * 2)) if (x < 248 && s.length < n) s += ALPHABET[x % 31]; return s; }
  jeton() { return btoa(String.fromCharCode(...this.octets(18))).replaceAll('+', '-').replaceAll('/', '_'); }
  // l'heure qu'il est dans la boutique, pas sur le serveur
  heure(b, t = this.maintenant()) {
    let f = horloges.get(b.fuseau); if (!f) { const o = { weekday: 'short', hour: '2-digit', minute: '2-digit', month: '2-digit', day: '2-digit', hourCycle: 'h23' }; try { f = new Intl.DateTimeFormat('en-US', { ...o, timeZone: b.fuseau }); } catch { f = new Intl.DateTimeFormat('en-US', { ...o, timeZone: 'UTC' }); } horloges.set(b.fuseau, f); }
    const p = Object.fromEntries(f.formatToParts(t).map((x) => [x.type, x.value])); return { jour: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday), heure: Number(p.hour), minute: Number(p.minute), date: `${p.month}-${p.day}` };
  }
  demain(b, t) { const h = this.heure(b, t); return t + (24 - h.heure) * H - h.minute * MIN; }

  // ── La boutique
  slug(nom) { const base = String(nom).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 34) || 'magasin'; let s = base; while (this.d.un('boutiques', { slug: s })) s = `${base}-${this.code(3).toLowerCase()}`; return s; }
  creer({ compte = '', nom, metier, pays, langue, fuseau, theme }) {
    const n = texte(nom, 40) || refuser('nom'), p = Object.hasOwn(PAYS, pays) ? pays : 'DZ', m = Object.hasOwn(METIERS, metier) ? metier : 'autre', l = ['fr', 'ar', 'en'].includes(langue) ? langue : PAYS[p].langue, pret = preparer(m, p, l);
    const b = { id: this.id(), compte, slug: this.slug(n), nom: n, metier: m, pays: p, langue: l, fuseau: texte(fuseau, 60) || PAYS[p].fuseau, theme: pret.theme, regles: pret.regles, infos: { tel: '', adresse: '', horaires: '', avis: '' }, plus_fin: 0, cree_le: this.maintenant() };
    if (theme) b.theme = this.#theme(theme, b.theme); this.d.poser('boutiques', b); return b;
  }
  #theme(x, a) {
    const logo = typeof x.logo === 'string' ? (/^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(x.logo) && x.logo.length < 90000 ? x.logo : '') : a.logo || '';
    return { c1: couleur(x.c1, a.c1), c2: couleur(x.c2, a.c2), motif: ['rond', 'uni', 'pointe', 'fin'].includes(x.motif) ? x.motif : a.motif, police: ['ronde', 'elegante', 'affiche', 'main'].includes(x.police) ? x.police : a.police, logo };
  }
  modifier(b, x) {
    const c = {}, r = structuredClone(b.regles);
    if (x.nom !== undefined) c.nom = texte(x.nom, 40) || refuser('nom');
    if (['fr', 'ar', 'en'].includes(x.langue)) c.langue = x.langue;
    if (x.theme) c.theme = this.#theme(x.theme, b.theme);
    if (x.infos) { const i = { ...b.infos }; for (const [k, n] of [['tel', 24], ['adresse', 120], ['horaires', 160]]) if (x.infos[k] !== undefined) i[k] = texte(x.infos[k], n); if (x.infos.avis !== undefined) { const u = texte(x.infos.avis, 400); if (u && !/^https:\/\/[^\s"']+$/.test(u)) refuser('lien'); i.avis = u; } c.infos = i; }
    const g = x.regles; if (g) {
      if (g.mode !== undefined && g.mode !== r.mode && ['passages', 'montant'].includes(g.mode)) { if (this.d.compter('passages', { boutique: b.id })) refuser('mode'); r.mode = g.mode; const m = preparer('autre', b.pays, b.langue).regles; r.pas = m.pas; r.objectif = g.mode === 'montant' ? 100 : 8; r.avance = g.mode === 'montant' ? 20 : 2; }
      if (g.objectif !== undefined) r.objectif = r.mode === 'montant' ? entier(g.objectif, 10, 100000, r.objectif) : entier(g.objectif, 3, 20, r.objectif);
      if (g.pas !== undefined) r.pas = entier(g.pas, 1, 1e7, r.pas);
      if (g.avance !== undefined) r.avance = entier(g.avance, 0, 100000, r.avance); r.avance = Math.min(r.avance, Math.floor(r.objectif / 2));
      if (g.cadeau !== undefined) r.cadeau = texte(g.cadeau, 80) || refuser('cadeau');
      for (const k of ['retour', 'ami', 'voisin', 'reveil', 'anniversaire']) if (g[k]) { for (const [q, v] of Object.entries(g[k])) if (q === 'actif') r[k].actif = !!v; else if (q === 'jours') r[k].jours = entier(v, 3, 90, r[k].jours); else if (['cadeau', 'merci'].includes(q)) r[k][q] = texte(v, 80); if (r[k].actif && ['retour', 'ami', 'voisin', 'anniversaire'].includes(k) && !r[k].cadeau) refuser('cadeau'); }
      if (g.calme) { const q = g.calme; if (q.actif !== undefined) r.calme.actif = !!q.actif; if (Array.isArray(q.jours)) r.calme.jours = [...new Set(q.jours.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n < 7))].sort(); if (q.de !== undefined) r.calme.de = entier(q.de, 0, 23, r.calme.de); if (q.a !== undefined) r.calme.a = entier(q.a, 1, 24, r.calme.a); if (q.fois !== undefined) r.calme.fois = entier(q.fois, 2, 3, r.calme.fois); if (r.calme.a <= r.calme.de) refuser('heures'); }
      c.regles = r;
    }
    if (Object.keys(c).length) this.d.changer('boutiques', b.id, c); return this.d.un('boutiques', { id: b.id });
  }
  // Ce que n'importe qui peut voir d'une boutique : son enseigne, ses règles, ses cadeaux. Rien sur ses clients.
  vitrine(b) { const r = b.regles, o = this.ouvert(b); return { slug: b.slug, nom: b.nom, metier: b.metier, pays: b.pays, langue: b.langue, theme: b.theme, infos: b.infos, mode: r.mode, objectif: r.objectif, avance: r.avance, pas: r.pas, cadeau: r.cadeau, calme: r.calme.actif && r.calme.jours.length ? r.calme : null, retour: r.retour.actif ? { cadeau: r.retour.cadeau, jours: r.retour.jours } : null, ami: o && r.ami.actif ? { cadeau: r.ami.cadeau, merci: r.ami.merci } : null, anniversaire: r.anniversaire.actif ? r.anniversaire.cadeau : '' }; }

  // ── La formule : la carte est gratuite sans limite. Amis, voisins et réveils marchent jusqu'à dix clients amenés, puis avec Zidli Plus.
  plus(b) { return b.plus_fin > this.maintenant(); }
  amenes(b) { return this.d.tous('clients', { boutique: b.id, origine: ['ami', 'voisin'] }).filter((c) => c.passages > 0).length; }
  ouvert(b) { return this.plus(b) || this.amenes(b) < OFFERTS; }

  // ── Un nouveau client
  inscrire(b, x, { main = false } = {}) {
    return this.d.ensemble(() => {
      const t = this.maintenant(), prenom = texte(x.prenom, 30) || refuser('prenom'), tel = telephone(x.tel, b.pays) || refuser('tel'), r = b.regles;
      if (this.d.un('clients', { boutique: b.id, tel })) refuser('deja', {}, 409);
      const anniv = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(x.anniv || '') ? x.anniv : null;
      const c = { id: this.id(), boutique: b.id, prenom, tel, anniv, accord: x.accord === true ? 1 : 0, accord_le: x.accord === true ? t : null, code: '', invite: '', jeton: this.jeton(), origine: main ? 'main' : 'comptoir', parrain: null, envoi: null, points: r.avance, passages: 0, total: 0, premier_le: null, dernier_le: null, cree_le: t };
      do c.code = this.code(5); while (this.d.un('clients', { boutique: b.id, code: c.code })); do c.invite = this.code(7); while (this.d.un('clients', { invite: c.invite }));
      let cadeau = '';
      if (x.a && this.ouvert(b) && r.ami.actif) { const p = this.d.un('clients', { invite: String(x.a), boutique: b.id }); if (p && !p.efface_le) { c.origine = 'ami'; c.parrain = p.id; cadeau = r.ami.cadeau; } }
      else if (x.v) { const e = this.d.un('envois', { jeton: String(x.v), vers: b.id }); if (e && !e.arrive && e.expire > t) { c.origine = 'voisin'; c.envoi = e.id; cadeau = r.voisin.cadeau; this.d.changer('envois', e.id, { arrive: c.id }); } }
      this.d.poser('clients', c); if (cadeau) this.#offrir(b, c.id, 'bienvenue', cadeau, t, t + 30 * JOUR); return c;
    });
  }
  #offrir(b, client, sorte, quoi, des, expire) { const g = { id: this.id(), boutique: b.id, client, sorte, texte: quoi, des_le: des, expire, utilise_le: null, cree_le: this.maintenant() }; this.d.poser('cadeaux', g); return g; }
  client(b, id) { const c = this.d.un('clients', { id: String(id), boutique: b.id }); return c && !c.efface_le ? c : refuser('client', {}, 404); }
  cadeaux(c, t = this.maintenant()) { return this.d.tous('cadeaux', { client: c.id, utilise_le: null }, { tri: 'expire' }).filter((g) => g.expire > t); }

  // ── Au comptoir
  chercher(b, q) {
    const s = texte(q, 60).toLowerCase(), brut = String(q || '').trim().toUpperCase().replace(/^ZIDLI:/, ''); if (s.length < 2) return [];
    const exact = this.d.un('clients', { boutique: b.id, code: brut }); if (exact && !exact.efface_le) return [exact];
    const n = s.replace(/\D/g, '').replace(/^0+/, ''), plat = (x) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    return this.d.tous('clients', { boutique: b.id, efface_le: null }, { tri: 'dernier_le', baisse: true }).filter((c) => (n.length >= 3 && c.tel?.includes(n)) || (!n && plat(c.prenom).includes(plat(s)))).sort((x, y) => Math.max(y.dernier_le || 0, y.cree_le) - Math.max(x.dernier_le || 0, x.cree_le)).slice(0, 12); // celui qui vient de prendre sa carte est devant nous
  }
  estCalme(b, t = this.maintenant()) { const k = b.regles.calme; if (!k.actif) return false; const h = this.heure(b, t); return k.jours.includes(h.jour) && h.heure >= k.de && h.heure < k.a; }
  passer(b, id, { montant = 0, cle = null, qui = '', confirme = false } = {}) {
    return this.d.ensemble(() => {
      const t = this.maintenant(), r = b.regles, c = this.client(b, id), marque = cle ? String(cle).slice(0, 40) : null;
      if (marque) { const deja = this.d.un('passages', { boutique: b.id, cle: marque }); if (deja) return { passage: deja, client: c, gagne: deja.points, nouveaux: [], deja: true }; } // le même appui envoyé deux fois
      if (!confirme && c.dernier_le && t - c.dernier_le < DOUBLE) refuser('double', { minutes: Math.max(1, Math.round((t - c.dernier_le) / MIN)) }, 409);
      const somme = entier(montant, 0, 1e10, 0); if (r.mode === 'montant' && !somme) refuser('montant');
      const calme = this.estCalme(b, t), gagne = (r.mode === 'montant' ? Math.floor(somme / r.pas) : 1) * (calme ? r.calme.fois : 1), nouveau = c.passages === 0, crees = [];
      const avant = { points: c.points, passages: c.passages, total: c.total, premier_le: c.premier_le, dernier_le: c.dernier_le, crees: [], envoi: null, propose: null, message: null };
      let points = c.points + gagne; for (let i = 0; points >= r.objectif && i < 20; i++) { points -= r.objectif; crees.push(this.#offrir(b, c.id, 'palier', r.cadeau, t, t + 90 * JOUR)); }
      if (nouveau) {
        if (r.retour.actif) { const des = this.demain(b, t); crees.push(this.#offrir(b, c.id, 'retour', r.retour.cadeau, des, des + r.retour.jours * JOUR)); }
        if (c.parrain && r.ami.merci) { const p = this.d.un('clients', { id: c.parrain }); if (p && !p.efface_le) crees.push(this.#offrir(b, p.id, 'merci', r.ami.merci, t, t + 60 * JOUR)); }
        if (c.envoi) { this.d.changer('envois', c.envoi, { venu_le: t }); avant.envoi = c.envoi; }
      }
      const m = this.d.tous('messages', { client: c.id, revenu_le: null }, { tri: 'cree_le', baisse: true, limite: 1 })[0]; if (m && t - m.cree_le < SUITE) { this.d.changer('messages', m.id, { revenu_le: t }); avant.message = m.id; }
      const e = this.#proposerVoisin(b, c, t); if (e) avant.propose = e.id;
      avant.crees = crees.map((g) => g.id);
      const p = { id: this.id(), boutique: b.id, client: c.id, montant: somme, points: gagne, calme: calme ? 1 : 0, nouveau: nouveau ? 1 : 0, qui: texte(qui, 30), cle: marque, avant, le: t, annule_le: null }; this.d.poser('passages', p);
      this.d.changer('clients', c.id, { points, passages: c.passages + 1, total: c.total + somme, premier_le: c.premier_le || t, dernier_le: t });
      return { passage: p, client: this.client(b, c.id), gagne, calme, nouveau, nouveaux: crees.filter((g) => g.client === c.id) };
    });
  }
  // Se tromper arrive : le dernier passage s'annule pendant 24 heures, avec tout ce qu'il a déclenché.
  annuler(b, id) {
    return this.d.ensemble(() => {
      const t = this.maintenant(), p = this.d.un('passages', { id: String(id), boutique: b.id }); if (!p || p.annule_le) refuser('passage', {}, 404); if (t - p.le > JOUR) refuser('tard');
      const dernier = this.d.tous('passages', { client: p.client, annule_le: null }, { tri: 'le', baisse: true, limite: 1 })[0]; if (dernier.id !== p.id) refuser('dernier');
      for (const g of p.avant.crees) if (this.d.un('cadeaux', { id: g })?.utilise_le) refuser('pris'); for (const g of p.avant.crees) this.d.oter('cadeaux', { id: g });
      if (p.avant.envoi) this.d.changer('envois', p.avant.envoi, { venu_le: null }); if (p.avant.propose) this.d.oter('envois', { id: p.avant.propose, arrive: null }); if (p.avant.message) this.d.changer('messages', p.avant.message, { revenu_le: null });
      const { points, passages, total, premier_le, dernier_le } = p.avant; this.d.changer('clients', p.client, { points, passages, total, premier_le, dernier_le }); this.d.changer('passages', p.id, { annule_le: t, cle: null }); return this.d.un('clients', { id: p.client });
    });
  }
  remettre(b, id) { return this.d.ensemble(() => { const t = this.maintenant(), g = this.d.un('cadeaux', { id: String(id), boutique: b.id }); if (!g) refuser('cadeau-perdu', {}, 404); if (g.utilise_le) refuser('pris', {}, 409); if (g.expire <= t) refuser('expire'); if (g.des_le > t) refuser('demain'); this.d.changer('cadeaux', g.id, { utilise_le: t }); return { ...g, utilise_le: t }; }); }
  geste(b, id, quoi) { const t = this.maintenant(), c = this.client(b, id); return this.#offrir(b, c.id, 'geste', texte(quoi, 80) || refuser('cadeau'), t, t + 30 * JOUR); }

  // ── La carte, vue par son propriétaire
  parJeton(j) { const c = typeof j === 'string' && j.length > 15 ? this.d.un('clients', { jeton: j }) : null; return c && !c.efface_le ? c : refuser('carte', {}, 404); }
  carte(c) {
    const t = this.maintenant(), b = this.d.un('boutiques', { id: c.boutique }), v = this.vitrine(b), h = this.heure(b, t);
    if (b.regles.anniversaire.actif && c.passages > 0 && c.anniv && this.#jours(h.date, c.anniv) <= 7 && !this.d.tous('cadeaux', { client: c.id, sorte: 'anniversaire' }, { depuis: ['cree_le', t - 300 * JOUR] }).length) this.#offrir(b, c.id, 'anniversaire', b.regles.anniversaire.cadeau, t, t + 15 * JOUR);
    const e = this.ouvert(b) ? this.d.tous('envois', { client: c.id, arrive: null }, { tri: 'cree_le', baisse: true, limite: 1 })[0] : null, w = e && e.expire > t && this.#amis(b.id, e.vers) ? this.d.un('boutiques', { id: e.vers }) : null;
    return { boutique: v, prenom: c.prenom, code: c.code, invite: c.invite, points: c.points, passages: c.passages, accord: !!c.accord, cree_le: c.cree_le, calme: this.estCalme(b, t), amis: this.d.compter('cadeaux', { client: c.id, sorte: 'merci' }),
      cadeaux: this.cadeaux(c, t).map(({ id, sorte, texte: x, des_le, expire }) => ({ id, sorte, texte: x, des_le, expire, pret: des_le <= t })), derniers: this.d.tous('passages', { client: c.id, annule_le: null }, { tri: 'le', baisse: true, limite: 5 }).map((p) => ({ le: p.le, points: p.points })),
      voisin: w ? { nom: w.nom, metier: w.metier, theme: w.theme, slug: w.slug, adresse: w.infos.adresse, cadeau: w.regles.voisin.cadeau, jeton: e.jeton, expire: e.expire } : null };
  }
  regler(c, accord) { this.d.changer('clients', c.id, { accord: accord ? 1 : 0, accord_le: accord ? this.maintenant() : null }); return this.d.un('clients', { id: c.id }); }
  // Le nom, le numéro et la date de naissance disparaissent ; il reste des passages sans personne derrière.
  effacer(c) { this.d.ensemble(() => { for (const x of ['cadeaux', 'messages']) this.d.oter(x, { client: c.id }); this.d.oter('envois', { client: c.id, arrive: null }); this.d.changer('clients', c.id, { prenom: '', tel: null, anniv: null, accord: 0, accord_le: null, code: null, invite: null, jeton: null, efface_le: this.maintenant() }); }); }
  #jours(auj, date) { const n = (x) => { const [m, j] = x.split('-').map(Number); return Date.UTC(2028, m - 1, j) / JOUR; }; const e = n(date) - n(auj); return e < 0 ? e + 366 : e; }

  // ── Les voisins
  #amis(a, b) { return this.d.un('voisinages', { a, b, statut: 'actif' }) || this.d.un('voisinages', { a: b, b: a, statut: 'actif' }); }
  voisins(b) {
    return [...this.d.tous('voisinages', { a: b.id }), ...this.d.tous('voisinages', { b: b.id })].map((v) => {
      const w = this.d.un('boutiques', { id: v.a === b.id ? v.b : v.a }), venus = (de, vers) => this.d.tous('envois', { de, vers }).filter((e) => e.venu_le).length;
      return w && { id: v.id, statut: v.statut, recue: v.b === b.id, slug: w.slug, nom: w.nom, metier: w.metier, theme: w.theme, adresse: w.infos.adresse, cadeau: w.regles.voisin.cadeau, envoyes: venus(b.id, w.id), recus: venus(w.id, b.id), pause: !this.ouvert(w) || !w.regles.voisin.actif };
    }).filter(Boolean);
  }
  demander(b, slug) {
    const w = estSlug(slug) ? this.d.un('boutiques', { slug }) : null; if (!w) refuser('voisin', {}, 404); if (w.id === b.id) refuser('soi');
    const v = this.d.un('voisinages', { a: b.id, b: w.id }) || this.d.un('voisinages', { a: w.id, b: b.id });
    if (v) { if (v.statut === 'demande' && v.b === b.id) this.d.changer('voisinages', v.id, { statut: 'actif' }); return this.voisins(b); } // les deux se sont demandés : c'est un oui
    this.d.poser('voisinages', { id: this.id(), a: b.id, b: w.id, statut: 'demande', cree_le: this.maintenant() }); return this.voisins(b);
  }
  repondre(b, id, oui) { const v = this.d.un('voisinages', { id: String(id) }); if (!v || (v.a !== b.id && v.b !== b.id)) refuser('voisin', {}, 404); if (!oui) this.d.oter('voisinages', { id: v.id }); else if (v.b === b.id) this.d.changer('voisinages', v.id, { statut: 'actif' }); return this.voisins(b); }
  // Après un passage, la carte propose le cadeau d'un voisin que ce client ne connaît pas encore. Un seul à la fois, et chacun son tour.
  #proposerVoisin(b, c, t) {
    if (!b.regles.voisin.actif || !this.ouvert(b)) return null; if (this.d.tous('envois', { client: c.id, arrive: null }).some((e) => e.expire > t)) return null;
    const l = [...this.d.tous('voisinages', { a: b.id, statut: 'actif' }), ...this.d.tous('voisinages', { b: b.id, statut: 'actif' })].map((v) => this.d.un('boutiques', { id: v.a === b.id ? v.b : v.a })).filter((w) => w && w.regles.voisin.actif && this.ouvert(w) && !(c.tel && this.d.un('clients', { boutique: w.id, tel: c.tel })) && !this.d.un('envois', { client: c.id, vers: w.id }));
    if (!l.length) return null; const w = l.map((x) => [this.d.compter('envois', { de: b.id, vers: x.id }), x]).sort((x, y) => x[0] - y[0])[0][1], e = { id: this.id(), de: b.id, vers: w.id, client: c.id, jeton: this.jeton(), cree_le: t, expire: t + ENVOI, arrive: null, venu_le: null }; this.d.poser('envois', e); return e;
  }

  // ── Ceux qui s'éloignent : chacun a son rythme, on le lit dans ses propres passages
  rythme(c) { return c.passages > 1 ? Math.max(1, (c.dernier_le - c.premier_le) / (c.passages - 1) / JOUR) : null; }
  absent(b, c, t = this.maintenant()) { if (!c.passages) return false; const j = (t - c.dernier_le) / JOUR, r = this.rythme(c); return r ? j > Math.min(90, Math.max(10, 2 * r)) : j > (b.regles.retour.actif ? b.regles.retour.jours : 21); }
  clients(b) {
    const t = this.maintenant(), h = this.heure(b, t), ecrits = new Map(); for (const m of this.d.tous('messages', { boutique: b.id }, { depuis: ['cree_le', t - SUITE] })) ecrits.set(m.client, Math.max(ecrits.get(m.client) || 0, m.cree_le));
    const prets = new Map(); for (const g of this.d.tous('cadeaux', { boutique: b.id, utilise_le: null })) if (g.expire > t) prets.set(g.client, [...(prets.get(g.client) || []), g]);
    return this.d.tous('clients', { boutique: b.id, efface_le: null }, { tri: 'dernier_le', baisse: true }).map((c) => ({ id: c.id, prenom: c.prenom, tel: c.tel, accord: !!c.accord, anniv: c.anniv, origine: c.origine, points: c.points, passages: c.passages, total: c.total, premier_le: c.premier_le, dernier_le: c.dernier_le, cree_le: c.cree_le, absent: this.absent(b, c, t), rythme: this.rythme(c), ecrit_le: ecrits.get(c.id) || 0, fete: c.anniv ? this.#jours(h.date, c.anniv) : null, cadeaux: (prets.get(c.id) || []).map((g) => ({ id: g.id, sorte: g.sorte, texte: g.texte, des_le: g.des_le, expire: g.expire })) }));
  }
  fiche(b, id) { const c = this.client(b, id), x = this.clients(b).find((y) => y.id === c.id), p = c.parrain && this.d.un('clients', { id: c.parrain }), e = c.envoi && this.d.un('envois', { id: c.envoi }); return { ...x, code: c.code, jeton: c.jeton, invite: c.invite, par: p ? p.prenom : e ? this.d.un('boutiques', { id: e.de })?.nom || '' : '', amenes: this.d.tous('clients', { parrain: c.id }).filter((y) => y.passages > 0).length, passages_liste: this.d.tous('passages', { client: c.id, annule_le: null }, { tri: 'le', baisse: true, limite: 20 }).map(({ id: i, le, montant, points, qui }) => ({ id: i, le, montant, points, qui })) }; }
  // Préparer un message. Le commerçant l'envoie lui-même depuis sa messagerie ; on note seulement qu'il est parti, pour savoir qui revient.
  ecrire(b, id, sorte) {
    return this.d.ensemble(() => {
      const t = this.maintenant(), c = this.client(b, id), quoi = ['reveil', 'retour', 'anniversaire', 'invitation', 'moment', 'libre'].includes(sorte) ? sorte : 'libre';
      if (!c.accord) refuser('accord'); if (quoi === 'reveil' && !this.ouvert(b)) refuser('plus', {}, 402);
      let g = quoi === 'retour' ? this.cadeaux(c, t).find((x) => x.sorte === 'retour') : quoi === 'anniversaire' ? this.cadeaux(c, t).find((x) => x.sorte === 'anniversaire') || (b.regles.anniversaire.actif ? this.#offrir(b, c.id, 'anniversaire', b.regles.anniversaire.cadeau, t, t + 15 * JOUR) : null) : null;
      if (quoi === 'reveil') g = this.cadeaux(c, t).find((x) => x.sorte === 'reveil') || (b.regles.reveil.cadeau ? this.#offrir(b, c.id, 'reveil', b.regles.reveil.cadeau, t, t + 14 * JOUR) : null);
      this.d.poser('messages', { id: this.id(), boutique: b.id, client: c.id, sorte: quoi, cree_le: t, revenu_le: null }); return { sorte: quoi, prenom: c.prenom, tel: c.tel, jeton: c.jeton, invite: c.invite, cadeau: g?.texte || '', expire: g?.expire || 0 };
    });
  }

  // ── Une chose à faire aujourd'hui, la plus rentable d'abord
  conseils(b) {
    const t = this.maintenant(), l = this.clients(b), dispo = l.filter((c) => c.accord && !c.ecrit_le), r = b.regles, ouvert = this.ouvert(b), out = [], mettre = (sorte, qui, infos = {}) => qui.length && out.push({ sorte, n: qui.length, clients: qui.map((c) => c.id), ...infos });
    if (!l.length) return [{ sorte: 'affiche', n: 0, clients: [] }];
    mettre('retour', dispo.filter((c) => c.passages === 1 && c.cadeaux.some((g) => g.sorte === 'retour' && g.des_le <= t && g.expire - t < 5 * JOUR)));
    if (ouvert) mettre('reveil', dispo.filter((c) => c.absent).sort((x, y) => y.total - x.total || y.passages - x.passages));
    if (r.anniversaire.actif) mettre('anniversaire', dispo.filter((c) => c.passages && c.fete !== null && c.fete <= 7));
    const v = this.voisins(b); if (v.some((x) => x.statut === 'demande' && x.recue)) out.push({ sorte: 'voisin-demande', n: v.filter((x) => x.statut === 'demande' && x.recue).length, clients: [] }); else if (ouvert && r.voisin.actif && !v.length) out.push({ sorte: 'voisin', n: 0, clients: [] });
    if (ouvert && r.ami.actif) { const amis = new Set(this.d.tous('clients', { boutique: b.id, origine: 'ami' }).map((c) => c.parrain)); mettre('invitation', dispo.filter((c) => c.passages >= 4 && !c.absent && !amis.has(c.id)).sort((x, y) => y.passages - x.passages).slice(0, 10)); }
    if (!r.calme.actif) { const c = this.creux(b); if (c) out.push({ sorte: 'calme', n: 0, clients: [], creux: c }); }
    if (!ouvert) out.unshift({ sorte: 'plus', n: this.amenes(b), clients: [] }); return out;
  }
  // La demi-journée ouverte la plus vide des huit dernières semaines.
  creux(b) {
    const l = this.d.tous('passages', { boutique: b.id, annule_le: null }, { depuis: ['le', this.maintenant() - 56 * JOUR] }); if (l.length < 60) return null;
    const n = new Map(); for (const p of l) { const h = this.heure(b, p.le), k = `${h.jour}-${Math.floor(h.heure / 3) * 3}`; n.set(k, (n.get(k) || 0) + 1); }
    const tri = [...n].filter(([k]) => Number(k.split('-')[1]) >= 9 && Number(k.split('-')[1]) < 21).sort((x, y) => x[1] - y[1]); if (tri.length < 4) return null; const [j, de] = tri[0][0].split('-').map(Number); return { jour: j, de, a: de + 3 };
  }

  // ── Ce que Zidli a rapporté, sans rien gonfler : on ne compte que les passages validés au comptoir
  resultats(b, jours = 30) {
    const t = this.maintenant(), depuis = t - jours * JOUR, clients = this.d.tous('clients', { boutique: b.id }), qui = new Map(clients.map((c) => [c.id, c])), passages = this.d.tous('passages', { boutique: b.id, annule_le: null }, { depuis: ['le', depuis] }), nouveaux = clients.filter((c) => c.premier_le >= depuis && c.passages);
    const par = (l, o) => l.filter((c) => (o === 'comptoir' ? ['comptoir', 'main'] : [o]).includes(c.origine)).length, amene = (p) => ['ami', 'voisin'].includes(qui.get(p.client)?.origine), somme = (l) => l.reduce((s, p) => s + p.montant, 0);
    const suivis = clients.filter((c) => c.passages && c.premier_le <= t - 14 * JOUR && c.premier_le >= t - 104 * JOUR), messages = this.d.tous('messages', { boutique: b.id }, { depuis: ['cree_le', depuis] });
    const semaines = Array.from({ length: 10 }, (_, i) => { const de = t - (10 - i) * 7 * JOUR, l = clients.filter((c) => c.passages && c.premier_le > de && c.premier_le <= de + 7 * JOUR); return { de, comptoir: par(l, 'comptoir'), ami: par(l, 'ami'), voisin: par(l, 'voisin') }; });
    return { jours, clients: clients.filter((c) => !c.efface_le).length, passages: passages.length, montant: somme(passages), nouveaux: nouveaux.length, comptoir: par(nouveaux, 'comptoir'), ami: par(nouveaux, 'ami'), voisin: par(nouveaux, 'voisin'), amenes: passages.filter(amene).length, amenes_montant: somme(passages.filter(amene)), envoyes: this.d.tous('envois', { de: b.id }).filter((e) => e.venu_le >= depuis).length,
      ecrits: messages.length, revenus: messages.filter((m) => m.revenu_le).length, revenus_montant: somme(messages.filter((m) => m.revenu_le).map((m) => passages.find((p) => p.client === m.client && p.le === m.revenu_le)).filter(Boolean)), secondes: { n: suivis.filter((c) => c.passages > 1).length, sur: suivis.length }, cadeaux: this.d.tous('cadeaux', { boutique: b.id }).filter((g) => g.utilise_le >= depuis).length, semaines, total_amenes: this.amenes(b), offerts: OFFERTS };
  }
}

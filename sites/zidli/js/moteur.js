// Le moteur de Zidli : ce qui se passe quand un client entre, revient, amène un ami ou arrive de chez le voisin.
// Le même fichier tourne dans le navigateur (démonstration) et sur le serveur. Il ne connaît ni l'écran, ni le réseau, ni la langue.
import { METIERS, preparer } from './metiers.js';
import { PAYS, telephone } from './pays.js';
import { menu, simple } from './regles.js';

export const MIN = 6e4, H = 36e5, JOUR = 864e5;
export const OFFERTS = 10; // clients amenés par un ami ou un voisin avant de devoir payer
const DOUBLE = 15 * MIN, SUITE = 21 * JOUR, SEMAINE = 7 * JOUR, ENVOI = 30 * JOUR, ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';

// Un refus porte un code ; chaque écran le dit dans sa langue (mots.js, clés « refus.… »).
export class Refus extends Error { constructor(code, infos = {}, statut = 400) { super(code); Object.assign(this, { code, infos, statut }); } }
export const refuser = (code, infos, statut) => { throw new Refus(code, infos, statut); };
export const texte = (v, max) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u001f\u007f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const entier = (v, min, max, defaut) => { const n = Math.round(Number(v)); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : defaut; };
const milieu = (l) => (l.length ? [...l].sort((x, y) => x - y)[Math.floor(l.length / 2)] : 0);
export const SOURCES = ['comptoir', 'table', 'vitrine', 'story', 'puce', 'site', 'annuaire'];
const couleur = (v, defaut) => (/^#[0-9a-f]{6}$/i.test(v || '') ? v.toLowerCase() : defaut);
const horloges = new Map();
export const estSlug = (s) => typeof s === 'string' && /^[a-z0-9-]{1,60}$/.test(s);

export class Moteur {
  constructor(depot, { maintenant = Date.now, octets = (n) => crypto.getRandomValues(new Uint8Array(n)), signaler = null } = {}) { Object.assign(this, { d: depot, maintenant, octets, signaler }); }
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
    const b = { id: this.id(), compte, slug: this.slug(n), nom: n, metier: m, pays: p, langue: l, fuseau: texte(fuseau, 60) || PAYS[p].fuseau, theme: pret.theme, regles: pret.regles, infos: { tel: '', adresse: '', horaires: '', avis: '', lieu: null, annuaire: false }, plus_fin: 0, cree_le: this.maintenant(), annonce: null, etapes: {} };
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
    if (x.infos) { const i = { ...b.infos }; for (const [k, n] of [['tel', 24], ['adresse', 120], ['horaires', 160]]) if (x.infos[k] !== undefined) i[k] = texte(x.infos[k], n); if (x.infos.avis !== undefined) { const u = texte(x.infos.avis, 400); if (u && !/^https:\/\/[^\s"']+$/.test(u)) refuser('lien'); i.avis = u; }
      if (x.infos.lieu !== undefined) { const { lat, lng } = x.infos.lieu || {}, bon = (v, max) => Number.isFinite(v) && Math.abs(v) <= max; i.lieu = bon(lat, 90) && bon(lng, 180) ? { lat: Math.round(lat * 1e5) / 1e5, lng: Math.round(lng * 1e5) / 1e5 } : null; } if (x.infos.annuaire !== undefined) i.annuaire = x.infos.annuaire === true; c.infos = i; }
    const g = x.regles; if (g) {
      if (g.mode !== undefined && g.mode !== r.mode && ['passages', 'montant', 'cagnotte'].includes(g.mode)) { if (this.d.compter('passages', { boutique: b.id }) || this.d.compter('clients', { boutique: b.id, origine: 'ancien' })) refuser('mode'); r.mode = g.mode; r.paliers = []; const m = preparer('autre', b.pays, b.langue).regles; r.pas = m.pas; r.objectif = { passages: 8, montant: 100, cagnotte: m.pas * 5 }[g.mode]; r.avance = { passages: 2, montant: 20, cagnotte: 0 }[g.mode]; }
      if (g.cadeaux !== undefined) this.#menu(r, g.cadeaux);
      if (g.objectif !== undefined) r.objectif = r.mode === 'cagnotte' ? entier(g.objectif, 0, 1e9, r.objectif) : r.mode === 'montant' ? entier(g.objectif, 10, 100000, r.objectif) : entier(g.objectif, 2, 40, r.objectif);
      if (g.pas !== undefined) r.pas = entier(g.pas, 1, 1e7, r.pas);
      if (g.avance !== undefined) r.avance = entier(g.avance, 0, r.mode === 'cagnotte' ? 1e9 : 100000, r.avance); if (r.mode !== 'cagnotte') r.avance = Math.min(r.avance, Math.floor(menu(r)[0].cout / 2));
      if (g.taux !== undefined) r.taux = entier(g.taux, 1, 30, r.taux); if (g.valeur !== undefined) r.valeur = entier(g.valeur, 0, 1e9, r.valeur); if (['numero', 'prenom', 'rien'].includes(g.demande)) r.demande = g.demande; if (g.servi !== undefined) r.servi = g.servi === true;
      if (g.auto) { const q = g.auto; if (q.actif !== undefined) r.auto.actif = !!q.actif; if (q.de !== undefined) r.auto.de = entier(q.de, 7, 21, r.auto.de); if (q.a !== undefined) r.auto.a = entier(q.a, 8, 22, r.auto.a); if (r.auto.a <= r.auto.de) refuser('heures'); }
      if (g.cadeau !== undefined) r.cadeau = texte(g.cadeau, 80) || refuser('cadeau');
      for (const k of ['retour', 'ami', 'voisin', 'reveil', 'anniversaire']) if (g[k]) { for (const [q, v] of Object.entries(g[k])) if (q === 'actif') r[k].actif = !!v; else if (q === 'jours') r[k].jours = entier(v, 3, 90, r[k].jours); else if (['cadeau', 'merci'].includes(q)) r[k][q] = texte(v, 80); if (r[k].actif && ['retour', 'ami', 'voisin', 'anniversaire'].includes(k) && !r[k].cadeau) refuser('cadeau'); }
      if (g.calme) { const q = g.calme; if (q.actif !== undefined) r.calme.actif = !!q.actif; if (Array.isArray(q.jours)) r.calme.jours = [...new Set(q.jours.map(Number).filter((n) => Number.isInteger(n) && n >= 0 && n < 7))].sort(); if (q.de !== undefined) r.calme.de = entier(q.de, 0, 23, r.calme.de); if (q.a !== undefined) r.calme.a = entier(q.a, 1, 24, r.calme.a); if (q.fois !== undefined) r.calme.fois = entier(q.fois, 2, 3, r.calme.fois); if (r.calme.a <= r.calme.de) refuser('heures'); }
      c.regles = r;
    }
    return this.d.ensemble(() => {
      if (Object.keys(c).length) this.d.changer('boutiques', b.id, c); const n = this.d.un('boutiques', { id: b.id });
      if (c.regles && n.regles.mode !== b.regles.mode) for (const k of this.d.tous('clients', { boutique: b.id })) this.d.changer('clients', k.id, { points: n.regles.avance }); // personne n'est encore venu : la carte repart dans la nouvelle unité
      // un cadeau devenu plus proche tombe tout de suite pour ceux qui l'ont déjà mérité
      if (c.regles && simple(n.regles)) for (const k of this.d.tous('clients', { boutique: b.id, efface_le: null })) if (k.points >= n.regles.objectif) this.d.changer('clients', k.id, { points: this.#verser(n, k.id, k.points, this.maintenant()).points });
      return n;
    });
  }
  // Le menu vient entier du formulaire : le cadeau le plus proche devient l'objectif de la carte, les autres suivent.
  #menu(r, l) {
    if (r.mode === 'cagnotte' || !Array.isArray(l)) return; const [min, max] = r.mode === 'montant' ? [10, 100000] : [2, 40];
    const m = l.slice(0, 5).map((x) => ({ cout: entier(x?.cout, min, max, 0), cadeau: texte(x?.cadeau, 80) })).filter((x) => x.cadeau || x.cout).sort((x, y) => x.cout - y.cout);
    if (!m.length || m.some((x) => !x.cadeau || !x.cout)) refuser('cadeau'); if (new Set(m.map((x) => x.cout)).size < m.length) refuser('paliers'); [r.objectif, r.cadeau, r.paliers] = [m[0].cout, m[0].cadeau, m.slice(1)];
  }
  // ce que le commerçant a fait hors de l'écran : poser l'affiche, écrire la puce
  etape(b, quoi) { if (['affiche', 'puce', 'passer'].includes(quoi) && !b.etapes?.[quoi]) this.d.changer('boutiques', b.id, { etapes: { ...b.etapes, [quoi]: this.maintenant() } }); return this.d.un('boutiques', { id: b.id }); }
  // Les trois gestes sans lesquels rien ne démarre. null quand c'est fait.
  demarrage(b) {
    const e = b.etapes || {}, pas = [['carte', this.d.compter('clients', { boutique: b.id }) > 0], ['code', !!(e.affiche || e.puce)], ['passage', this.d.compter('passages', { boutique: b.id }) > 0]].map(([quoi, fait]) => ({ quoi, fait }));
    return e.passer || pas.every((p) => p.fait) ? null : pas;
  }
  // Ce que n'importe qui peut voir d'une boutique : son enseigne, ses règles, ses cadeaux. Rien sur ses clients.
  vitrine(b) { const r = b.regles, o = this.ouvert(b); return { slug: b.slug, nom: b.nom, metier: b.metier, pays: b.pays, langue: b.langue, theme: b.theme, infos: b.infos, mode: r.mode, objectif: r.objectif, avance: r.avance, pas: r.pas, cadeau: r.cadeau, paliers: r.paliers, taux: r.taux, demande: r.demande, calme: r.calme.actif && r.calme.jours.length ? r.calme : null, retour: r.retour.actif ? { cadeau: r.retour.cadeau, jours: r.retour.jours } : null, ami: o && r.ami.actif ? { cadeau: r.ami.cadeau, merci: r.ami.merci } : null, anniversaire: r.anniversaire.actif ? r.anniversaire.cadeau : '', annonce: b.annonce && b.annonce.fin > this.maintenant() ? { texte: b.annonce.texte, le: b.annonce.le } : null }; }

  // ── La formule : la carte est gratuite sans limite. Amis, voisins et réveils marchent jusqu'à dix clients amenés, puis avec Zidli Plus.
  plus(b) { return b.plus_fin > this.maintenant(); }
  amenes(b) { return this.d.tous('clients', { boutique: b.id, origine: ['ami', 'voisin'] }).filter((c) => c.passages > 0).length; }
  ouvert(b) { return this.plus(b) || this.amenes(b) < OFFERTS; }

  // ── Un nouveau client
  // main : inscrit au comptoir par le vendeur ; ancien : vient d'une carte en carton ou d'une liste ; x.points : ce qu'il avait déjà
  inscrire(b, x, { main = false, ancien = false, qui = '' } = {}) {
    return this.d.ensemble(() => {
      const t = this.maintenant(), r = b.regles, prenom = texte(x.prenom, 30), brut = String(x.tel ?? '').trim(); let parrain = null, envoi = null;
      if (x.a && this.ouvert(b) && r.ami.actif) { const p = this.d.un('clients', { invite: String(x.a), boutique: b.id }); if (p && !p.efface_le) parrain = p; }
      else if (x.v) { const e = this.d.un('envois', { jeton: String(x.v), vers: b.id }); if (e && !e.arrive && e.expire > t) envoi = e; }
      if (!prenom && !ancien && r.demande !== 'rien') refuser('prenom');
      // un cadeau de bienvenue est en jeu : le numéro évite qu'on le prenne deux fois, même si la carte ne demande rien d'habitude
      const tel = brut ? telephone(brut, b.pays) || refuser('tel') : r.demande === 'numero' || parrain || envoi ? refuser('tel') : null; if (tel && this.d.un('clients', { boutique: b.id, tel })) refuser('deja', {}, 409);
      const anniv = /^(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(x.anniv || '') ? x.anniv : null, reprise = main ? entier(x.points, 0, r.mode === 'cagnotte' ? 1e9 : 100000, 0) : 0, equipe = this.d.tous('equipe', { boutique: b.id }).map((e) => e.prenom);
      const c = { id: this.id(), boutique: b.id, prenom, tel, anniv, accord: x.accord === true ? 1 : 0, accord_le: x.accord === true ? t : null, code: '', invite: '', jeton: this.jeton(), origine: parrain ? 'ami' : envoi ? 'voisin' : ancien || reprise ? 'ancien' : main ? 'main' : 'comptoir', parrain: parrain?.id || null, envoi: envoi?.id || null, points: 0, passages: 0, total: 0, premier_le: null, dernier_le: null, cree_le: t, efface_le: null, source: SOURCES.includes(x.source) ? x.source : null, servi: texte(qui, 30) || (r.servi && equipe.includes(x.servi) ? x.servi : null), vu_le: null };
      do c.code = this.code(5); while (this.d.un('clients', { boutique: b.id, code: c.code })); do c.invite = this.code(7); while (this.d.un('clients', { invite: c.invite }));
      this.d.poser('clients', c); if (envoi) this.d.changer('envois', envoi.id, { arrive: c.id }); const cadeau = parrain ? r.ami.cadeau : envoi ? r.voisin.cadeau : ''; if (cadeau) this.#offrir(b, c.id, 'bienvenue', cadeau, t, t + 30 * JOUR);
      c.points = this.#verser(b, c.id, Math.max(r.avance, reprise), t).points; this.d.changer('clients', c.id, { points: c.points });
      if (reprise) this.d.poser('ajustements', { id: this.id(), boutique: b.id, client: c.id, points: reprise, motif: 'papier', qui: texte(qui, 30), le: t }); return c;
    });
  }
  // Reprendre une liste ou des cartes en carton. Un numéro déjà connu ne bouge pas ; une ligne illisible est dite, pas devinée.
  importer(b, lignes, { accord = false, qui = '' } = {}) {
    if (!Array.isArray(lignes) || !lignes.length) refuser('liste'); if (lignes.length > 500) refuser('trop');
    return this.d.ensemble(() => { const r = { crees: 0, deja: 0, refuses: [] }; lignes.forEach((l, i) => { try { this.inscrire(b, { prenom: l?.prenom, tel: l?.tel, points: l?.points, accord }, { main: true, ancien: true, qui }); r.crees++; } catch (e) { if (!(e instanceof Refus)) throw e; if (e.code === 'deja') r.deja++; else r.refuses.push({ ligne: i + 1, code: e.code }); } }); return r; });
  }
  // Ajouter des points : avec un seul cadeau, il tombe dès que la carte est pleine et le surplus reste.
  #verser(b, client, points, t) { const r = b.regles, crees = []; if (simple(r)) for (let i = 0; points >= r.objectif && i < 20; i++) { points -= r.objectif; crees.push(this.#offrir(b, client, 'palier', r.cadeau, t, t + 90 * JOUR)); } return { points, crees }; }
  #offrir(b, client, sorte, quoi, des, expire, { cout = null, utilise_le = null } = {}) { const g = { id: this.id(), boutique: b.id, client, sorte, texte: quoi, des_le: des, expire, utilise_le, cree_le: this.maintenant(), cout }; this.d.poser('cadeaux', g); return g; }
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
  // ce que rapporte un passage : un point, un point tous les tant, ou un pourcentage dans la cagnotte (en dinars entiers)
  gain(b, somme, calme = false) { const r = b.regles, fois = calme ? r.calme.fois : 1; if (r.mode === 'passages') return fois; if (r.mode === 'montant') return Math.floor(somme / r.pas) * fois; const u = PAYS[b.pays]?.monnaie === 'DZD' ? 100 : 1; return Math.floor((somme * r.taux * fois) / 100 / u) * u; }
  // quand : un passage validé sans réseau, envoyé plus tard ; utiliser : ce que le client prend sur sa cagnotte pour payer
  passer(b, id, { montant = 0, cle = null, qui = '', confirme = false, quand = 0, utiliser = 0 } = {}) {
    return this.d.ensemble(() => {
      const ici = this.maintenant(), t = quand > ici - 3 * JOUR && quand < ici ? Math.round(quand) : ici, r = b.regles, c = this.client(b, id), marque = cle ? String(cle).slice(0, 60) : null;
      if (marque) { const deja = this.d.un('passages', { boutique: b.id, cle: marque }); if (deja) return { passage: deja, client: this.client(b, deja.client), gagne: deja.points, nouveaux: [], deja: true }; } // le même appui envoyé deux fois
      if (!confirme && c.dernier_le && Math.abs(t - c.dernier_le) < DOUBLE) refuser('double', { minutes: Math.max(1, Math.round(Math.abs(t - c.dernier_le) / MIN)) }, 409);
      const du = entier(montant, 0, 1e10, 0), pris = r.mode === 'cagnotte' ? entier(utiliser, 0, 1e10, 0) : 0; if (r.mode !== 'passages' && !du) refuser('montant'); if (pris && c.points < r.objectif) refuser('minimum'); if (pris > Math.min(c.points, du)) refuser('solde');
      const somme = du - pris, calme = this.estCalme(b, t), gagne = this.gain(b, somme, calme), nouveau = c.passages === 0 && c.origine !== 'ancien';
      const avant = { points: c.points, passages: c.passages, total: c.total, premier_le: c.premier_le, dernier_le: c.dernier_le, crees: [], envoi: null, propose: null, message: null };
      const v = this.#verser(b, c.id, c.points - pris + gagne, t), points = v.points, crees = v.crees; if (pris) crees.push(this.#offrir(b, c.id, 'cagnotte', '', t, t + JOUR, { cout: pris, utilise_le: t }));
      if (nouveau) {
        if (r.retour.actif) { const des = this.demain(b, t); crees.push(this.#offrir(b, c.id, 'retour', r.retour.cadeau, des, des + r.retour.jours * JOUR)); }
        if (c.parrain && r.ami.merci) { const p = this.d.un('clients', { id: c.parrain }); if (p && !p.efface_le) { crees.push(this.#offrir(b, p.id, 'merci', r.ami.merci, t, t + 60 * JOUR)); this.#dire(b, p.id, 'merci', { cadeau: r.ami.merci }); } }
        if (c.envoi) { this.d.changer('envois', c.envoi, { venu_le: t }); avant.envoi = c.envoi; }
      }
      const m = this.d.tous('messages', { client: c.id, revenu_le: null }, { tri: 'cree_le', baisse: true, limite: 1 })[0]; if (m && t > m.cree_le && t - m.cree_le < SUITE) { this.d.changer('messages', m.id, { revenu_le: t }); avant.message = m.id; }
      const e = this.#proposerVoisin(b, c, t); if (e) avant.propose = e.id;
      avant.crees = crees.map((g) => g.id); avant.apres = points;
      const p = { id: this.id(), boutique: b.id, client: c.id, montant: somme, points: gagne, calme: calme ? 1 : 0, nouveau: nouveau ? 1 : 0, qui: texte(qui, 30), cle: marque, avant, le: t, annule_le: null }; this.d.poser('passages', p);
      this.d.changer('clients', c.id, { points, passages: c.passages + 1, total: c.total + somme, premier_le: Math.min(c.premier_le || t, t), dernier_le: Math.max(c.dernier_le || t, t) }); this.#dire(b, c.id, 'passage', { gagne, points });
      return { passage: p, client: this.client(b, c.id), gagne, calme, nouveau, utilise: pris, nouveaux: crees.filter((g) => g.client === c.id && !g.utilise_le) };
    });
  }
  // Se tromper arrive : le dernier passage s'annule pendant 24 heures, avec tout ce qu'il a déclenché.
  annuler(b, id) {
    return this.d.ensemble(() => {
      const t = this.maintenant(), p = this.d.un('passages', { id: String(id), boutique: b.id }); if (!p || p.annule_le) refuser('passage', {}, 404); if (t - p.le > (String(p.cle).startsWith('api:') ? 90 : 1) * JOUR) refuser('tard');
      const dernier = this.d.tous('passages', { client: p.client, annule_le: null }, { tri: 'le', baisse: true, limite: 1 })[0], c = this.d.un('clients', { id: p.client }); if (dernier.id !== p.id) refuser('dernier');
      // le solde recule de ce que ce passage avait ajouté : une correction ou un échange fait depuis reste vrai
      const points = p.avant.apres === undefined ? p.avant.points : c.points - (p.avant.apres - p.avant.points); if (points < 0) refuser('pris');
      for (const g of p.avant.crees) { const x = this.d.un('cadeaux', { id: g }); if (x?.utilise_le && x.sorte !== 'cagnotte') refuser('pris'); } for (const g of p.avant.crees) this.d.oter('cadeaux', { id: g });
      if (p.avant.envoi) this.d.changer('envois', p.avant.envoi, { venu_le: null }); if (p.avant.propose) this.d.oter('envois', { id: p.avant.propose, arrive: null }); if (p.avant.message) this.d.changer('messages', p.avant.message, { revenu_le: null });
      const { premier_le, dernier_le } = p.avant; this.d.changer('clients', p.client, { points, passages: c.passages - 1, total: c.total - p.montant, premier_le, dernier_le }); this.#dire(b, p.client, 'solde'); this.d.changer('passages', p.id, { annule_le: t, cle: null }); return this.d.un('clients', { id: p.client });
    });
  }
  // Un achat remboursé, même longtemps après : s'il était le dernier, il s'efface en entier ; sinon la visite reste et ses points repartent.
  rembourser(b, id, motif) {
    return this.d.ensemble(() => {
      const p = this.d.un('passages', { id: String(id), boutique: b.id }); if (!p || p.annule_le) refuser('passage', {}, 404); try { return this.annuler(b, p.id); } catch (e) { if (!(e instanceof Refus) || !['dernier', 'pris', 'tard'].includes(e.code)) throw e; }
      const c = this.client(b, p.client), n = Math.min(c.points, p.points); this.d.changer('passages', p.id, { montant: 0, points: 0, cle: null }); this.d.changer('clients', c.id, { points: c.points - n, total: Math.max(0, c.total - p.montant) });
      if (n) this.d.poser('ajustements', { id: this.id(), boutique: b.id, client: c.id, points: -n, motif: texte(motif, 60) || 'remboursement', qui: '', le: this.maintenant() }); this.#dire(b, c.id, 'solde'); return this.d.un('clients', { id: c.id });
    });
  }
  remettre(b, id) { return this.d.ensemble(() => { const t = this.maintenant(), g = this.d.un('cadeaux', { id: String(id), boutique: b.id }); if (!g) refuser('cadeau-perdu', {}, 404); if (g.utilise_le) refuser('pris', {}, 409); if (g.expire <= t) refuser('expire'); if (g.des_le > t) refuser('demain'); this.d.changer('cadeaux', g.id, { utilise_le: t }); this.#dire(b, g.client, 'solde'); return { ...g, utilise_le: t }; }); }
  // Le menu : le client choisit un cadeau à sa portée. Il ne dépense que son prix, le reste du solde ne bouge pas.
  echanger(b, id, cout) {
    return this.d.ensemble(() => {
      const t = this.maintenant(), c = this.client(b, id), x = simple(b.regles) ? null : menu(b.regles).find((y) => y.cout === Number(cout)); if (!x) refuser('cadeau-perdu', {}, 404); if (c.points < x.cout) refuser('solde');
      this.d.changer('clients', c.id, { points: c.points - x.cout }); this.#dire(b, c.id, 'solde'); return this.#offrir(b, c.id, 'palier', x.cadeau, t, t + 90 * JOUR, { cout: x.cout, utilise_le: t });
    });
  }
  // Un cadeau remis par erreur revient sur la carte pendant 24 heures ; choisi dans le menu, ce sont ses points qui reviennent.
  rendre(b, id) {
    return this.d.ensemble(() => {
      const t = this.maintenant(), g = this.d.un('cadeaux', { id: String(id), boutique: b.id }); if (!g?.utilise_le || g.sorte === 'cagnotte') refuser('cadeau-perdu', {}, 404); if (t - g.utilise_le > JOUR) refuser('tard'); const c = this.client(b, g.client);
      if (g.cout) { this.d.oter('cadeaux', { id: g.id }); this.d.changer('clients', c.id, { points: c.points + g.cout }); } else this.d.changer('cadeaux', g.id, { utilise_le: null }); this.#dire(b, c.id, 'solde'); return g;
    });
  }
  // Changer un solde à la main : carte en carton retrouvée, erreur, geste. Toujours avec un motif, et le nom de qui l'a fait.
  corriger(b, id, { points, motif, qui = '' } = {}) {
    return this.d.ensemble(() => {
      const t = this.maintenant(), c = this.client(b, id), n = entier(points, -1e9, 1e9, 0), m = texte(motif, 60) || refuser('motif'); if (!n) refuser('points'); if (c.points + n < 0) refuser('solde');
      this.d.poser('ajustements', { id: this.id(), boutique: b.id, client: c.id, points: n, motif: m, qui: texte(qui, 30), le: t }); this.d.changer('clients', c.id, { points: this.#verser(b, c.id, c.points + n, t).points }); this.#dire(b, c.id, 'solde'); return this.client(b, c.id);
    });
  }
  geste(b, id, quoi) { const t = this.maintenant(), c = this.client(b, id), g = this.#offrir(b, c.id, 'geste', texte(quoi, 80) || refuser('cadeau'), t, t + 30 * JOUR); this.#dire(b, c.id, 'geste', { cadeau: g.texte }); return g; }
  // Ce qui vient de changer sur une carte : le serveur s'en sert pour mettre à jour les téléphones. En démonstration, personne n'écoute.
  #dire(b, client, sorte, infos = {}) { this.signaler?.({ boutique: b.id, client, sorte, ...infos }); }

  // ── La carte, vue par son propriétaire
  parJeton(j) { const c = typeof j === 'string' && j.length > 15 ? this.d.un('clients', { jeton: j }) : null; return c && !c.efface_le ? c : refuser('carte', {}, 404); }
  carte(c) {
    const t = this.maintenant(), b = this.d.un('boutiques', { id: c.boutique }), v = this.vitrine(b), h = this.heure(b, t);
    if (b.regles.anniversaire.actif && c.passages > 0 && c.anniv && this.#jours(h.date, c.anniv) <= 7 && !this.d.tous('cadeaux', { client: c.id, sorte: 'anniversaire' }, { depuis: ['cree_le', t - 300 * JOUR] }).length) this.#offrir(b, c.id, 'anniversaire', b.regles.anniversaire.cadeau, t, t + 15 * JOUR);
    const e = this.ouvert(b) ? this.d.tous('envois', { client: c.id, arrive: null }, { tri: 'cree_le', baisse: true, limite: 1 })[0] : null, w = e && e.expire > t && this.#amis(b.id, e.vers) ? this.d.un('boutiques', { id: e.vers }) : null;
    if (!c.vu_le) this.d.changer('clients', c.id, { vu_le: t });
    return { boutique: v, prenom: c.prenom, code: c.code, invite: c.invite, points: c.points, passages: c.passages, accord: !!c.accord, cree_le: c.cree_le, calme: this.estCalme(b, t), amis: this.d.compter('cadeaux', { client: c.id, sorte: 'merci' }),
      cadeaux: this.cadeaux(c, t).map(({ id, sorte, texte: x, des_le, expire }) => ({ id, sorte, texte: x, des_le, expire, pret: des_le <= t })), derniers: this.d.tous('passages', { client: c.id, annule_le: null }, { tri: 'le', baisse: true, limite: 5 }).map((p) => ({ le: p.le, points: p.points })),
      voisin: w ? { nom: w.nom, metier: w.metier, theme: w.theme, slug: w.slug, adresse: w.infos.adresse, cadeau: w.regles.voisin.cadeau, jeton: e.jeton, expire: e.expire } : null };
  }
  regler(c, accord) { this.d.changer('clients', c.id, { accord: accord ? 1 : 0, accord_le: accord ? this.maintenant() : null }); return this.d.un('clients', { id: c.id }); }
  // Le nom, le numéro et la date de naissance disparaissent ; il reste des passages sans personne derrière.
  effacer(c) { const abonnes = this.d.tous('abonnes', { client: c.id }); this.d.ensemble(() => { for (const x of ['cadeaux', 'messages', 'ajustements', 'abonnes']) this.d.oter(x, { client: c.id }); this.d.oter('envois', { client: c.id, arrive: null }); this.d.changer('clients', c.id, { prenom: '', tel: null, anniv: null, accord: 0, accord_le: null, code: null, invite: null, jeton: null, efface_le: this.maintenant() }); }); if (abonnes.length) this.signaler?.({ boutique: c.boutique, client: c.id, sorte: 'efface', abonnes }); }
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
    const joints = new Set(this.d.tous('abonnes', { boutique: b.id }).filter((x) => !x.cles?.attente).map((x) => x.client)), prets = new Map(); for (const g of this.d.tous('cadeaux', { boutique: b.id, utilise_le: null })) if (g.expire > t) prets.set(g.client, [...(prets.get(g.client) || []), g]);
    return this.d.tous('clients', { boutique: b.id, efface_le: null }, { tri: 'dernier_le', baisse: true }).map((c) => ({ id: c.id, code: c.code, prenom: c.prenom, tel: c.tel, accord: !!c.accord, prevenu: joints.has(c.id), vu: !!c.vu_le, source: c.source, servi: c.servi, anniv: c.anniv, origine: c.origine, points: c.points, passages: c.passages, total: c.total, premier_le: c.premier_le, dernier_le: c.dernier_le, cree_le: c.cree_le, absent: this.absent(b, c, t), rythme: this.rythme(c), ecrit_le: ecrits.get(c.id) || 0, fete: c.anniv ? this.#jours(h.date, c.anniv) : null, cadeaux: (prets.get(c.id) || []).map((g) => ({ id: g.id, sorte: g.sorte, texte: g.texte, des_le: g.des_le, expire: g.expire })) }));
  }
  fiche(b, id) { const c = this.client(b, id), x = this.clients(b).find((y) => y.id === c.id), p = c.parrain && this.d.un('clients', { id: c.parrain }), e = c.envoi && this.d.un('envois', { id: c.envoi }); return { ...x, code: c.code, jeton: c.jeton, invite: c.invite, par: p ? p.prenom || p.code : e ? this.d.un('boutiques', { id: e.de })?.nom || '' : '', amenes: this.d.tous('clients', { parrain: c.id }).filter((y) => y.passages > 0).length, passages_liste: this.d.tous('passages', { client: c.id, annule_le: null }, { tri: 'le', baisse: true, limite: 20 }).map(({ id: i, le, montant, points, qui }) => ({ id: i, le, montant, points, qui })), ajustements: this.d.tous('ajustements', { client: c.id }, { tri: 'le', baisse: true, limite: 20 }).map(({ id: i, le, points, motif, qui }) => ({ id: i, le, points, motif, qui })) }; }
  // Préparer un message. Le commerçant l'envoie lui-même depuis sa messagerie (ou Zidli le fait, canal « auto ») ; on note seulement qu'il est parti, pour savoir qui revient.
  ecrire(b, id, sorte, { canal = null } = {}) {
    return this.d.ensemble(() => {
      const t = this.maintenant(), c = this.client(b, id), quoi = ['reveil', 'retour', 'anniversaire', 'invitation', 'moment', 'carte', 'expire', 'proche', 'annonce', 'libre'].includes(sorte) ? sorte : 'libre';
      if (!c.accord) refuser('accord'); if (!canal && !c.tel) refuser('numero'); if (quoi === 'reveil' && !this.ouvert(b)) refuser('plus', {}, 402);
      let g = quoi === 'retour' ? this.cadeaux(c, t).find((x) => x.sorte === 'retour') : quoi === 'anniversaire' ? this.cadeaux(c, t).find((x) => x.sorte === 'anniversaire') || (b.regles.anniversaire.actif ? this.#offrir(b, c.id, 'anniversaire', b.regles.anniversaire.cadeau, t, t + 15 * JOUR) : null) : null;
      if (quoi === 'reveil') g = this.cadeaux(c, t).find((x) => x.sorte === 'reveil') || (b.regles.reveil.cadeau ? this.#offrir(b, c.id, 'reveil', b.regles.reveil.cadeau, t, t + 14 * JOUR) : null);
      this.d.poser('messages', { id: this.id(), boutique: b.id, client: c.id, sorte: quoi, cree_le: t, revenu_le: null, canal }); return { sorte: quoi, prenom: c.prenom, tel: c.tel, jeton: c.jeton, invite: c.invite, cadeau: g?.texte || '', expire: g?.expire || 0 };
    });
  }

  // ── Une chose à faire aujourd'hui, la plus rentable d'abord
  conseils(b) {
    const t = this.maintenant(), l = this.clients(b), dispo = l.filter((c) => c.accord && c.tel && !c.ecrit_le), r = b.regles, ouvert = this.ouvert(b), out = [], mettre = (sorte, qui, infos = {}) => qui.length && out.push({ sorte, n: qui.length, clients: qui.map((c) => c.id), ...infos });
    if (!l.length) return [];
    mettre('carte', dispo.filter((c) => c.origine === 'ancien' && !c.vu));
    mettre('retour', dispo.filter((c) => c.passages === 1 && c.cadeaux.some((g) => g.sorte === 'retour' && g.des_le <= t && g.expire - t < 5 * JOUR)));
    if (ouvert) mettre('reveil', dispo.filter((c) => c.absent).sort((x, y) => y.total - x.total || y.passages - x.passages));
    if (r.anniversaire.actif) mettre('anniversaire', dispo.filter((c) => c.passages && c.fete !== null && c.fete <= 7));
    const v = this.voisins(b); if (v.some((x) => x.statut === 'demande' && x.recue)) out.push({ sorte: 'voisin-demande', n: v.filter((x) => x.statut === 'demande' && x.recue).length, clients: [] }); else if (ouvert && r.voisin.actif && !v.length) out.push({ sorte: 'voisin', n: 0, clients: [] });
    if (ouvert && r.ami.actif) { const amis = new Set(this.d.tous('clients', { boutique: b.id, origine: 'ami' }).map((c) => c.parrain)); mettre('invitation', dispo.filter((c) => c.passages >= 4 && !c.absent && !amis.has(c.id)).sort((x, y) => y.passages - x.passages).slice(0, 10)); }
    const s = this.seuil(b); if (s?.propose) out.push({ sorte: 'seuil', n: s.semaines, clients: [], propose: s.propose });
    if (!r.calme.actif) { const c = this.creux(b); if (c) out.push({ sorte: 'calme', n: 0, clients: [], creux: c }); }
    if (!ouvert) out.unshift({ sorte: 'plus', n: this.amenes(b), clients: [] }); return out;
  }
  // Combien de semaines jusqu'au premier cadeau, au rythme réel des habitués. Au-delà de deux mois, on oublie sa carte.
  seuil(b) {
    const r = b.regles, t = this.maintenant(), l = this.d.tous('clients', { boutique: b.id, efface_le: null }).filter((c) => c.passages >= 3 && c.dernier_le > t - 60 * JOUR); if (r.mode === 'cagnotte' || l.length < 8) return null;
    const jours = milieu(l.map((c) => this.rythme(c))), par = r.mode === 'passages' ? 1 : milieu(this.d.tous('passages', { boutique: b.id, annule_le: null }, { depuis: ['le', t - 60 * JOUR] }).map((p) => p.points).filter(Boolean)) || 1;
    const semaines = Math.round(((r.objectif - r.avance) / par) * (jours / 7)), propose = Math.max(r.mode === 'montant' ? 10 : 3, r.avance + Math.floor((56 / jours) * par)); return { semaines, propose: semaines > 9 && propose < r.objectif ? propose : 0 };
  }

  // ── Les rappels qui partent seuls, vers ceux qui les ont acceptés sur leur carte. Un par semaine au plus, jamais deux fois le même en trois semaines, et seulement aux heures choisies.
  // tous : ce qui partirait si tout le monde était prévenu (l'aperçu du commerçant)
  rappels(b, { tous = false } = {}) {
    const t = this.maintenant(), a = b.regles.auto, h = this.heure(b, t), r = b.regles, ouvert = this.ouvert(b); if (!a.actif || (!tous && (h.heure < a.de || h.heure >= a.a))) return [];
    const partis = new Map(); for (const m of this.d.tous('messages', { boutique: b.id }, { depuis: ['cree_le', t - SUITE] })) partis.set(m.client, [...(partis.get(m.client) || []), m]);
    return this.clients(b).filter((c) => c.accord && (tous || c.prevenu)).map((c) => {
      const l = partis.get(c.id) || []; if (l.some((m) => t - m.cree_le < SEMAINE)) return null; const neuf = (s) => !l.some((m) => m.sorte === s), repos = c.dernier_le ? (t - c.dernier_le) / JOUR : 0;
      const g = c.cadeaux.filter((x) => x.des_le <= t && x.expire - t < 3 * JOUR && x.expire - t > 2 * H)[0], but = menu(r).find((x) => x.cout > c.points), reste = but ? but.cout - c.points : 0;
      if (r.anniversaire.actif && c.passages && c.fete !== null && c.fete <= 7 && neuf('anniversaire')) return { client: c.id, sorte: 'anniversaire' };
      if (g && neuf('expire')) return { client: c.id, sorte: 'expire', cadeau: g.texte, expire: g.expire };
      if (ouvert && r.reveil.actif && c.absent && neuf('reveil')) return { client: c.id, sorte: 'reveil' };
      if (but && c.passages && repos >= 3 && repos >= (c.rythme || 0) && (r.mode === 'passages' ? reste === 1 : reste <= but.cout * 0.1) && neuf('proche')) return { client: c.id, sorte: 'proche', cadeau: but.cadeau, reste };
      return null;
    }).filter(Boolean);
  }
  // Le mot du magasin : affiché sur toutes les cartes, et envoyé en notification au plus une fois par semaine.
  annoncer(b, { texte: mot, jours = 7 } = {}) {
    const t = this.maintenant(), x = texte(mot, 140), envoi = !!x && t - (b.annonce?.envoi_le || 0) >= SEMAINE, garde = envoi ? t : b.annonce?.envoi_le || 0;
    this.d.changer('boutiques', b.id, { annonce: { texte: x, le: t, fin: x ? t + entier(jours, 1, 30, 7) * JOUR : 0, envoi_le: garde } }); return { boutique: this.d.un('boutiques', { id: b.id }), envoi };
  }
  // ceux qui ont dit oui et qu'on sait joindre ; reposes : sans rappel depuis une semaine. Une carte Google proposée mais pas encore gardée (cles.attente) ne compte pas.
  joints(b, { reposes = false } = {}) { const l = new Map(), t = this.maintenant(), deja = new Set(reposes ? this.d.tous('messages', { boutique: b.id, canal: 'auto' }, { depuis: ['cree_le', t - SEMAINE] }).map((m) => m.client) : []); for (const a of this.d.tous('abonnes', { boutique: b.id })) if (!a.cles?.attente && !deja.has(a.client)) l.set(a.client, [...(l.get(a.client) || []), a]); return this.d.tous('clients', { boutique: b.id, efface_le: null, accord: 1 }).filter((c) => l.has(c.id)).map((c) => ({ client: c, abonnes: l.get(c.id) })); }
  abonner(c, { canal, adresse, cles = null }) { const ou = { client: c.id, canal, adresse }, x = this.d.un('abonnes', ou); if (x) this.d.changer('abonnes', x.id, { cles }); else this.d.poser('abonnes', { id: this.id(), boutique: c.boutique, ...ou, cles, cree_le: this.maintenant() }); }

  // ── L'annuaire : les magasins qui ont choisi d'y être. Un passant y trouve un cadeau de bienvenue, le magasin un client.
  annuaire() { return this.d.tous('boutiques', {}, { tri: 'cree_le' }).filter((b) => b.infos.annuaire).slice(0, 500).map((b) => { const v = this.vitrine(b); return { slug: v.slug, nom: v.nom, metier: v.metier, pays: v.pays, langue: v.langue, theme: { ...v.theme, logo: '' }, adresse: v.infos.adresse, lieu: v.infos.lieu, mode: v.mode, objectif: v.objectif, avance: v.avance, cadeau: v.cadeau, paliers: v.paliers, taux: v.taux }; }); }

  // La demi-journée ouverte la plus vide des huit dernières semaines.
  creux(b) {
    const l = this.d.tous('passages', { boutique: b.id, annule_le: null }, { depuis: ['le', this.maintenant() - 56 * JOUR] }); if (l.length < 60) return null;
    const n = new Map(); for (const p of l) { const h = this.heure(b, p.le), k = `${h.jour}-${Math.floor(h.heure / 3) * 3}`; n.set(k, (n.get(k) || 0) + 1); }
    const tri = [...n].filter(([k]) => Number(k.split('-')[1]) >= 9 && Number(k.split('-')[1]) < 21).sort((x, y) => x[1] - y[1]); if (tri.length < 4) return null; const [j, de] = tri[0][0].split('-').map(Number); return { jour: j, de, a: de + 3 };
  }

  // ── Ce que Zidli a rapporté, sans rien gonfler : on ne compte que les passages validés au comptoir
  resultats(b, jours = 30) {
    const t = this.maintenant(), depuis = t - jours * JOUR, clients = this.d.tous('clients', { boutique: b.id }), qui = new Map(clients.map((c) => [c.id, c])), passages = this.d.tous('passages', { boutique: b.id, annule_le: null }, { depuis: ['le', depuis] }), nouveaux = clients.filter((c) => c.premier_le >= depuis && c.passages && c.origine !== 'ancien');
    const par = (l, o) => l.filter((c) => (o === 'comptoir' ? ['comptoir', 'main'] : [o]).includes(c.origine)).length, amene = (p) => ['ami', 'voisin'].includes(qui.get(p.client)?.origine), somme = (l) => l.reduce((s, p) => s + p.montant, 0);
    const suivis = clients.filter((c) => c.passages && c.premier_le <= t - 14 * JOUR && c.premier_le >= t - 104 * JOUR), messages = this.d.tous('messages', { boutique: b.id }, { depuis: ['cree_le', depuis] }), remis = this.d.tous('cadeaux', { boutique: b.id }).filter((g) => g.utilise_le >= depuis);
    const compter = (l, cle) => { const m = new Map(); for (const x of l) if (x[cle]) m.set(x[cle], (m.get(x[cle]) || 0) + 1); return m; }, prises = clients.filter((c) => c.cree_le >= depuis && !c.efface_le), valides = compter(passages, 'qui'), donnees = compter(prises, 'servi'), ou = compter(prises, 'source');
    const semaines = Array.from({ length: 10 }, (_, i) => { const de = t - (10 - i) * 7 * JOUR, l = clients.filter((c) => c.passages && c.premier_le > de && c.premier_le <= de + 7 * JOUR); return { de, comptoir: par(l, 'comptoir'), ami: par(l, 'ami'), voisin: par(l, 'voisin') }; });
    return { jours, clients: clients.filter((c) => !c.efface_le).length, passages: passages.length, montant: somme(passages), nouveaux: nouveaux.length, comptoir: par(nouveaux, 'comptoir'), ami: par(nouveaux, 'ami'), voisin: par(nouveaux, 'voisin'), amenes: passages.filter(amene).length, amenes_montant: somme(passages.filter(amene)), envoyes: this.d.tous('envois', { de: b.id }).filter((e) => e.venu_le >= depuis).length,
      ecrits: messages.length, revenus: messages.filter((m) => m.revenu_le).length, revenus_montant: somme(messages.filter((m) => m.revenu_le).map((m) => passages.find((p) => p.client === m.client && p.le === m.revenu_le)).filter(Boolean)), secondes: { n: suivis.filter((c) => c.passages > 1).length, sur: suivis.length }, cadeaux: remis.length, actives: clients.filter((c) => !c.efface_le && c.dernier_le >= t - 30 * JOUR).length, prevenus: this.joints(b).length, autos: messages.filter((m) => m.canal === 'auto').length, autos_revenus: messages.filter((m) => m.canal === 'auto' && m.revenu_le).length,
      equipe: [...new Set([...donnees.keys(), ...valides.keys()])].map((nom) => ({ nom, cartes: donnees.get(nom) || 0, passages: valides.get(nom) || 0 })).sort((x, y) => y.cartes - x.cartes || y.passages - x.passages), sources: [...ou].map(([lieu, n]) => ({ lieu, n })).sort((x, y) => y.n - x.n), semaines, total_amenes: this.amenes(b), offerts: OFFERTS };
  }
}

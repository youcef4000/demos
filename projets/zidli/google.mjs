// La carte dans Google Wallet : une classe par magasin, un objet par client, créés et mis à jour par l'API de Google.
// Il faut un compte émetteur Google Wallet et la clé d'un compte de service (README.md). Sans eux, le bouton ne s'affiche pas.
import { sign } from 'node:crypto';

const API = 'https://walletobjects.googleapis.com/walletobjects/v1', b64 = (x) => Buffer.from(typeof x === 'string' ? x : JSON.stringify(x)).toString('base64url');
export class Google {
  constructor({ compte, emetteur, adresse, chercher = fetch, maintenant = Date.now }) { const c = typeof compte === 'string' ? JSON.parse(compte) : compte; if (!c.client_email || !c.private_key || !/^\d+$/.test(String(emetteur))) throw new Error('Google Wallet : il manque le compte de service ou le numéro d’émetteur.'); Object.assign(this, { mail: c.client_email, cle: c.private_key, emetteur: String(emetteur), adresse, chercher, maintenant, acces: null, classes: new Map() }); }
  #jwt(x) { const t = `${b64({ alg: 'RS256', typ: 'JWT' })}.${b64(x)}`; return `${t}.${sign('sha256', Buffer.from(t), this.cle).toString('base64url')}`; }
  async #entrer() {
    const t = Math.floor(this.maintenant() / 1000); if (this.acces?.fin > t + 60) return this.acces.jeton; const url = 'https://oauth2.googleapis.com/token';
    const r = await this.chercher(url, { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: this.#jwt({ iss: this.mail, scope: 'https://www.googleapis.com/auth/wallet_object.issuer', aud: url, iat: t, exp: t + 3600 }) }), signal: AbortSignal.timeout(15000) }), d = await r.json().catch(() => ({}));
    if (!r.ok || !d.access_token) throw new Error(`Google refuse le compte de service (${r.status}).`); this.acces = { jeton: d.access_token, fin: t + (d.expires_in || 3600) }; return d.access_token;
  }
  async #appel(methode, chemin, corps) { const r = await this.chercher(API + chemin, { method: methode, headers: { Authorization: `Bearer ${await this.#entrer()}`, 'Content-Type': 'application/json' }, ...(corps ? { body: JSON.stringify(corps) } : {}), signal: AbortSignal.timeout(15000) }), d = await r.json().catch(() => ({})); return { statut: r.status, ok: r.ok, d }; }
  async #poser(sorte, x) { let r = await this.#appel('POST', `/${sorte}`, x); if (r.statut === 409) r = await this.#appel('PATCH', `/${sorte}/${x.id}`, x); if (!r.ok) throw new Error(`Google Wallet a refusé (${r.statut}) : ${JSON.stringify(r.d).slice(0, 300)}`); return r.d; }
  idClasse(b) { return `${this.emetteur}.${b.slug}`; }
  idObjet(client) { return `${this.emetteur}.${client}`; }
  #image(chemin) { return { sourceUri: { uri: `${this.adresse}${chemin}` } }; }
  classe(b) { const l = b.infos.lieu; return { id: this.idClasse(b), issuerName: b.nom, programName: b.nom, programLogo: this.#image(`/c/logo.png?b=${b.slug}&c=${b.theme.c1.slice(1)}`), hexBackgroundColor: b.theme.c1, reviewStatus: 'UNDER_REVIEW', homepageUri: { uri: `${this.adresse}/c/?b=${b.slug}`, description: b.nom }, ...(l ? { merchantLocations: [{ latitude: l.lat, longitude: l.lng }] } : {}) }; }
  objet(b, client, v) {
    return { id: this.idObjet(client), classId: this.idClasse(b), state: 'ACTIVE', accountId: v.code, loyaltyPoints: { label: v.solde.nom, balance: { string: v.solde.dit } }, barcode: { type: 'QR_CODE', value: v.qr, alternateText: v.code }, heroImage: this.#image(`/c/bande.png?b=${b.slug}&p=${v.bande.points}`),
      textModulesData: [{ id: 'suite', header: v.suite.nom, body: v.suite.dit }, ...(v.cadeau ? [{ id: 'cadeau', header: v.mots.attend, body: v.cadeau }] : [])], linksModuleData: { uris: [{ id: 'carte', uri: v.lien, description: v.mots.ouvrir }] } };
  }
  async magasin(b) { await this.#poser('loyaltyClass', this.classe(b)); this.classes.set(b.id, true); }
  // → le lien « Ajouter à Google Wallet » de cette carte
  async lien(b, client, v) { if (!this.classes.has(b.id)) await this.magasin(b); await this.#poser('loyaltyObject', this.objet(b, client, v)); return `https://pay.google.com/gp/v/save/${this.#jwt({ iss: this.mail, aud: 'google', typ: 'savetowallet', iat: Math.floor(this.maintenant() / 1000), origins: [], payload: { loyaltyObjects: [{ id: this.idObjet(client), classId: this.idClasse(b) }] } })}`; }
  // Mettre la carte à jour ; message : ce qui s'affiche sur le téléphone. Google en laisse passer trois par jour et par carte. → la carte est-elle gardée par quelqu'un ?
  async changer(b, client, v, message = null, visite = false) { const id = this.idObjet(client), r = await this.#appel('PATCH', `/loyaltyObject/${id}`, { ...this.objet(b, client, v), ...(visite ? { notifyPreference: 'NOTIFY_ON_UPDATE' } : {}) }); if (r.ok && message && r.d.hasUsers) await this.#appel('POST', `/loyaltyObject/${id}/addMessage`, { message: { id: `m${this.maintenant()}`, header: message.titre, body: message.texte, messageType: 'TEXT_AND_NOTIFY' } }); return r.statut === 404 ? null : !!r.d.hasUsers; }
  async fermer(client) { await this.#appel('PATCH', `/loyaltyObject/${this.idObjet(client)}`, { state: 'INACTIVE', accountId: '', barcode: null, linksModuleData: null }); }
  async garde(client) { return !!(await this.#appel('GET', `/loyaltyObject/${this.idObjet(client)}`)).d.hasUsers; }
}

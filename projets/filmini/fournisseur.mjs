// Ce que tous les fournisseurs de modèles ont en commun. En ajouter un = une classe comme OpenRouter ou Fal, et ses modèles dans modeles.mjs.
//   envoyer(voie, demande, marque) → { suivi, reponse } (à suivre), ou { fichier, cout } (réponse immédiate)
//   nouvelles(suivi)               → { fini, erreur, cout, reponse }
//   prendre(reponse, type)         → le fichier
//   penser({ sorte, systeme, demande, images, videos, max, chaleur }) → { texte, cout }
export class Panne extends Error {
  // compte : clé ou solde du propriétaire ; definitif : la demande ne passera jamais ; absent : le modèle a disparu ; patience : attendre (ms), rien n'est cassé
  constructor(message, { statut = 0, definitif = false, compte = false, absent = false, patience = 0 } = {}) { super(message); Object.assign(this, { statut, definitif, compte, absent, patience }); }
}
export class Fournisseur {
  constructor({ cle = '', chercher = fetch, attendre = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) { Object.assign(this, { cle, chercher, attendre }); }
  get pret() { return !!this.cle; }
  // Les adresses de suivi viennent du fournisseur : la clé ne part jamais ailleurs que chez lui.
  verifier(url, hotes = this.hotes) { let h; try { h = new URL(url); } catch { throw new Panne('Adresse illisible.', { definitif: true }); } if (h.protocol !== 'https:' || !hotes.test(h.hostname)) throw new Panne('Adresse inattendue.', { definitif: true }); return url; }
  async appel(url, corps, { entetes = {}, delai = 60000 } = {}) {
    this.verifier(url); let r;
    try { r = await this.chercher(url, { method: corps ? 'POST' : 'GET', headers: { Authorization: `${this.mot} ${this.cle}`, ...(corps ? { 'Content-Type': 'application/json' } : {}), ...entetes }, body: corps ? JSON.stringify(corps) : undefined, signal: AbortSignal.timeout(delai) }); } catch (e) { throw new Panne(`${this.nom} ne répond pas : ${e.message}`); }
    const d = await r.json().catch(() => ({})); if (r.ok) return d; throw this.refus(r.status, d, r.headers);
  }
  async telecharger(url, { max = 3e8, hotes, entetes } = {}) {
    this.verifier(url, hotes); let r;
    try { r = await this.chercher(url, { headers: entetes || {}, signal: AbortSignal.timeout(180000) }); if (!r.ok) throw new Error(String(r.status)); } catch (e) { throw new Panne(`Fichier illisible : ${e.message}`); }
    if (Number(r.headers?.get?.('content-length') || 0) > max) throw new Panne('Fichier trop lourd.', { definitif: true });
    const b = Buffer.from(await r.arrayBuffer()); if (b.length > max) throw new Panne('Fichier trop lourd.', { definitif: true }); return b;
  }
}
// Le vrai type d'un fichier, lu dans ses premiers octets (jamais dans son nom).
export function typeDe(b) {
  if (b.length < 16) return null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpg';
  if (b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) return 'png';
  if (b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP') return 'webp';
  if (b.toString('latin1', 4, 8) === 'ftyp') return 'mp4';
  if (b.readUInt32BE(0) === 0x1a45dfa3) return 'webm';
  return null;
}

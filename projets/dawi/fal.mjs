// Le client fal.ai : on dépose une demande, on demande des nouvelles, on va chercher le résultat. La clé reste ici.
export class Panne extends Error { constructor(message, { statut = 0, definitif = false, compte = false } = {}) { super(message); Object.assign(this, { statut, definitif, compte }); } }

export class Fal {
  constructor({ cle = '', chercher = fetch, attendre = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) { Object.assign(this, { cle, chercher, attendre }); }
  get pret() { return !!this.cle; }
  async #appel(url, corps) {
    // les adresses de suivi viennent du fournisseur : la clé ne part jamais ailleurs que chez lui
    const h = new URL(url); if (h.protocol !== 'https:' || !/(^|\.)fal\.run$/.test(h.hostname)) throw new Panne('Adresse inattendue.', { definitif: true });
    let r; try { r = await this.chercher(url, { method: corps ? 'POST' : 'GET', headers: { Authorization: `Key ${this.cle}`, ...(corps ? { 'Content-Type': 'application/json' } : {}) }, body: corps ? JSON.stringify(corps) : undefined, signal: AbortSignal.timeout(60000) }); } catch (e) { throw new Panne(`fal.ai ne répond pas : ${e.message}`); }
    const d = await r.json().catch(() => ({}));
    if (r.ok) return d;
    const m = (typeof d.detail === 'string' ? d.detail : JSON.stringify(d.detail || d)).slice(0, 500);
    // 401, 402, 403 : c'est le compte du propriétaire (clé, solde), pas la demande du client
    throw new Panne(`fal.ai a refusé (${r.status}) : ${m}`, { statut: r.status, compte: [401, 402, 403].includes(r.status), definitif: [400, 404, 413, 422].includes(r.status) });
  }
  async deposer(modele, entree) { const d = await this.#appel(`https://queue.fal.run/${modele}`, entree); if (!d.status_url || !d.response_url) throw new Panne('Réponse incomplète de fal.ai.'); return { suivi: d.status_url, reponse: d.response_url }; }
  async nouvelles(suivi) { const d = await this.#appel(suivi); return { fini: d.status === 'COMPLETED', erreur: d.error || '', place: d.queue_position ?? null }; }
  resultat(reponse) { return this.#appel(reponse); }
  // Pour les réponses courtes (textes, contrôles) : on attend sur place, 75 secondes au plus.
  async demander(modele, entree, tours = 60) {
    const { suivi, reponse } = await this.deposer(modele, entree);
    for (let i = 0; i < tours; i++) { await this.attendre(i < 6 ? 600 : 1400); const n = await this.nouvelles(suivi); if (n.erreur) throw new Panne(String(n.erreur).slice(0, 300), { definitif: true }); if (n.fini) return this.resultat(reponse); }
    throw new Panne('Réponse trop longue.');
  }
  // Le fichier produit, chez fal.media uniquement, avec une taille maximale.
  async telecharger(url, max = 3e8) {
    const h = new URL(url); if (h.protocol !== 'https:' || !/(^|\.)fal\.(media|run|ai)$/.test(h.hostname)) throw new Panne('Fichier à une adresse inattendue.', { definitif: true });
    let r; try { r = await this.chercher(url, { signal: AbortSignal.timeout(180000) }); if (!r.ok) throw new Error(String(r.status)); } catch (e) { throw new Panne(`Fichier illisible : ${e.message}`); }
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

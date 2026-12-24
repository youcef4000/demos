// OpenRouter : une clé, tous les modèles, au tarif de leur fabricant (https://openrouter.ai/docs/api_reference/overview).
export class Panne extends Error {
  // compte : clé ou solde du propriétaire du site ; definitif : la demande ne passera jamais ; patience : attendre (ms)
  constructor(message, { statut = 0, compte = false, definitif = false, patience = 0 } = {}) { super(message); Object.assign(this, { statut, compte, definitif, patience }); }
}

export class OpenRouter {
  constructor({ cle = '', chercher = fetch, attendre = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) { Object.assign(this, { cle, chercher, attendre }); }
  get pret() { return !!this.cle; }
  // messages : [{ role: 'system' | 'user' | 'assistant', content }] → { texte, cout } (cout en dollars, frais d'achat de crédits compris)
  async penser({ modele, messages, max = 600, effort = 'low' }) {
    // Le modèle peut réfléchir avant d'écrire : la place de la réflexion s'ajoute à celle de la réponse.
    // data_collection « deny » : seulement des hébergeurs qui ne gardent pas les conversations pour entraîner leurs modèles.
    const corps = { model: modele, messages, max_tokens: max + 2000, reasoning: { effort }, provider: { data_collection: 'deny' } };
    for (let essai = 0; ; essai++) {
      try {
        const r = await this.#appel('/chat/completions', corps), texte = r.choices?.[0]?.message?.content;
        if (!texte || !String(texte).trim()) throw new Panne('Réponse vide du modèle.');
        return { texte: String(texte).trim(), cout: (Number(r.usage?.cost) || 0) * 1.055 };
      } catch (e) {
        if (e.compte || e.definitif || essai >= 2) throw e;
        await this.attendre(e.patience || 1500 * 2 ** essai);
      }
    }
  }
  async solde() { const { data: d } = await this.#appel('/credits'); const n = Number(d?.total_credits) - Number(d?.total_usage); return Number.isFinite(n) ? n : null; }
  async #appel(chemin, corps) {
    let r;
    try { r = await this.chercher(`https://openrouter.ai/api/v1${chemin}`, { method: corps ? 'POST' : 'GET', headers: { Authorization: `Bearer ${this.cle}`, ...(corps ? { 'Content-Type': 'application/json' } : {}) }, body: corps ? JSON.stringify(corps) : undefined, signal: AbortSignal.timeout(120000) }); } catch (e) { throw new Panne(`OpenRouter ne répond pas : ${e.message}`); }
    const d = await r.json().catch(() => ({}));
    if (r.ok && !d.error) return d;
    const statut = d.error?.code && r.ok ? Number(d.error.code) : r.status, attente = Number(r.headers?.get?.('retry-after')) || 0;
    throw new Panne(`OpenRouter a refusé (${statut}) : ${String(d.error?.message || '').slice(0, 300)}`, { statut, compte: statut === 401 || (statut === 402 && !attente), definitif: [400, 403, 404, 413, 422].includes(statut), patience: attente ? Math.min(60, attente) * 1000 : 0 });
  }
}

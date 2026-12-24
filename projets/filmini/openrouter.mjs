// OpenRouter, le fournisseur principal : une clé, tous les modèles, au tarif de leur fabricant. Documentation : openrouter.ai/docs/api_reference/videos
import { Fournisseur, Panne } from './fournisseur.mjs';

const API = 'https://openrouter.ai/api/v1';
export class OpenRouter extends Fournisseur {
  nom = 'OpenRouter'; mot = 'Bearer'; hotes = /(^|\.)openrouter\.ai$/;
  frais = 1.055; // achat de crédits par carte : 5,5 % en plus. Le coût noté dans Filmini est ce qui sort vraiment de la poche.
  refus(statut, d, h) {
    const m = String(d?.error?.metadata?.raw || d?.error?.message || JSON.stringify(d)).slice(0, 500), garde = /moderat|flagged|safety|content policy/i.test(m), attente = Number(h?.get?.('retry-after')) || 0;
    return new Panne(`OpenRouter a refusé (${statut}) : ${m}`, {
      statut, compte: statut === 401 || (statut === 402 && !attente) || (statut === 403 && !garde),
      definitif: [400, 413, 422].includes(statut) || (statut === 403 && garde), absent: statut === 404 || (statut === 400 && /not a valid model|no endpoints|does not exist/i.test(m)),
      patience: statut === 409 || (attente && [402, 429].includes(statut)) ? Math.min(120, Math.max(5, attente)) * 1000 : 0 });
  }
  // La marque évite de payer deux fois la même vidéo si la réponse se perd en route.
  async envoyer(voie, d, marque) {
    const corps = { model: voie.id, ...voie.entree(d) };
    if (voie.type === 'image') {
      const r = await this.appel(`${API}/images`, corps, { delai: 170000 }), b = r.data?.[0]?.b64_json; if (!b) throw new Panne('Réponse sans image.', { definitif: true });
      return { fichier: Buffer.from(b, 'base64'), cout: this.#cout(r) };
    }
    // Trop de photos lourdes pour une demande marquée (413) : rien n'a été lancé, on la renvoie sans marque.
    const partir = (m) => this.appel(`${API}/videos`, corps, { entetes: m ? { 'Idempotency-Key': m } : {}, delai: 120000 }), r = await partir(marque).catch((e) => { if (marque && e.statut === 413) return partir(''); throw e; }); if (!r.polling_url) throw new Panne('Réponse incomplète d’OpenRouter.');
    return { suivi: this.verifier(r.polling_url), reponse: '' };
  }
  async nouvelles(suivi) {
    const r = await this.appel(suivi), fini = r.status === 'completed', rate = ['failed', 'cancelled', 'expired'].includes(r.status);
    return { fini, erreur: rate ? String(r.error?.message || r.error || r.status).slice(0, 400) : '', cout: this.#cout(r), reponse: fini ? r.unsigned_urls?.[0] || '' : '' };
  }
  prendre(reponse) { return this.telecharger(reponse, { entetes: { Authorization: `Bearer ${this.cle}` } }); }
  async penser({ modele, systeme, demande, images = [], videos = [], max, chaleur }) {
    const contenu = [{ type: 'text', text: demande }, ...images.map((url) => ({ type: 'image_url', image_url: { url } })), ...videos.map((url) => ({ type: 'video_url', video_url: { url } }))];
    // ce modèle réfléchit toujours un peu avant d'écrire : la place de la réflexion s'ajoute à celle de la réponse
    const r = await this.appel(`${API}/chat/completions`, { model: modele, messages: [{ role: 'system', content: systeme }, { role: 'user', content: contenu }], max_tokens: max + 2000, temperature: chaleur, reasoning: { effort: 'low' } }, { delai: 90000 });
    const texte = r.choices?.[0]?.message?.content; if (!texte) throw new Panne('Réponse vide.'); return { texte: String(texte), cout: this.#cout(r) };
  }
  // Ce qui reste sur le compte, en dollars. null si la clé n'a pas le droit de le lire.
  async solde() { const { data: d } = await this.appel(`${API}/credits`); const n = Number(d?.total_credits) - Number(d?.total_usage); return Number.isFinite(n) ? n : null; }
  #cout(r) { const n = Number(r?.usage?.cost); return Number.isFinite(n) && n > 0 ? n * this.frais : 0; }
}

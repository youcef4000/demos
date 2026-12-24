// fal.ai, le secours : on dépose une demande, on demande des nouvelles, on va chercher le résultat.
import { Fournisseur, Panne } from './fournisseur.mjs';

const PENSEE = { image: 'openrouter/router/vision', video: 'openrouter/router/video', texte: 'openrouter/router' };
export class Fal extends Fournisseur {
  nom = 'fal.ai'; mot = 'Key'; hotes = /(^|\.)fal\.run$/; frais = 1;
  refus(statut, d) {
    const m = (typeof d.detail === 'string' ? d.detail : JSON.stringify(d.detail || d)).slice(0, 500);
    return new Panne(`fal.ai a refusé (${statut}) : ${m}`, { statut, compte: [401, 402, 403].includes(statut), definitif: [400, 413, 422].includes(statut), absent: statut === 404 });
  }
  async #deposer(modele, entree) { const d = await this.appel(`https://queue.fal.run/${modele}`, entree); if (!d.status_url || !d.response_url) throw new Panne('Réponse incomplète de fal.ai.'); return { suivi: d.status_url, reponse: d.response_url }; }
  envoyer(voie, d) { return this.#deposer(voie.id, voie.entree(d)); }
  async nouvelles(suivi) { const d = await this.appel(suivi); return { fini: d.status === 'COMPLETED', erreur: d.error ? String(d.error).slice(0, 400) : '', cout: 0, reponse: '' }; }
  async prendre(reponse, type) { const r = await this.appel(reponse), url = type === 'image' ? r?.images?.[0]?.url : r?.video?.url; if (!url) throw new Panne('Résultat vide.', { definitif: true }); return this.telecharger(url, { hotes: /(^|\.)fal\.(media|run|ai)$/ }); }
  async penser({ sorte, modele, systeme, demande, images = [], videos = [], max, chaleur }) {
    const { suivi, reponse } = await this.#deposer(PENSEE[sorte], { model: modele, system_prompt: systeme, prompt: demande, temperature: chaleur, max_tokens: max + 2000, ...(images.length ? { image_urls: images } : {}), ...(videos.length ? { video_urls: videos } : {}) });
    for (let i = 0; i < 60; i++) { await this.attendre(i < 6 ? 600 : 1400); const n = await this.nouvelles(suivi); if (n.erreur) throw new Panne(n.erreur, { definitif: true }); if (n.fini) { const r = await this.appel(reponse); return { texte: String(r.output || ''), cout: Number(r.usage?.cost) || 0.002 }; } }
    throw new Panne('Réponse trop longue.');
  }
}

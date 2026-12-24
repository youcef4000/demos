// La veille : chaque jour, on relit la liste publique d'OpenRouter. Un nouveau modèle est signalé, essayé sur un vrai produit
// à côté de celui d'aujourd'hui, puis mis en service (ou retiré) d'un clic. Rien ne change jamais tout seul pour les clients.
import { MARQUE, PACKS, TAUX } from '../../sites/filmini/js/marque.js';
import { DUREES, FORMATS, NIVEAUX, prix } from '../../sites/filmini/js/recettes.js';
import { MODELES, voieImage, voieVideo } from './modeles.mjs';

const API = 'https://openrouter.ai/api/v1', H = 36e5, NOTE = 7;
// La part du prix qui reste après le fournisseur, dans le pack le moins cher. Le contrôle du produit coûte environ 0,003 $.
export const marge = (type, niveau, usd, duree = 5) => 1 - ((usd + 0.003) * TAUX) / (prix(type, niveau, { duree }) * Math.min(...PACKS.map((p) => p.da / p.credits)));
export const MARGE = 1 / 3;

const PIXELS = { '360p': 640 * 360, '480p': 854 * 480, '720p': 1280 * 720, '768p': 1366 * 768, '1080p': 1920 * 1080 };
// Le prix annoncé d'une seconde de vidéo avec des photos de référence, ou null si la liste ne permet pas de le savoir.
export function tarif(f, definition) {
  const k = f.pricing_skus || {}, n = (x) => (k[x] === undefined ? null : Number(k[x])), d = definition, jetons = n(`video_tokens_${d}`) ?? n('video_tokens');
  const dollars = [`reference_duration_seconds_${d}`, `duration_seconds_with_audio_${d}`, `duration_seconds_${d}`, `video_output_seconds_${d}`, 'duration_seconds_with_audio', 'duration_seconds'].map(n).find((x) => x !== null);
  const cents = [`cents_per_second_reference_high_${d}`, `cents_per_second_output_high_${d}`, `cents_per_second_output_${d}`, `cents_per_video_output_second_${d}`, 'cents_per_second_output'].map(n).find((x) => x !== null);
  const seconde = dollars ?? (cents === undefined ? undefined : cents / 100) ?? (jetons && PIXELS[d] ? (jetons * PIXELS[d] * 24) / 1024 : undefined);
  return seconde > 0 ? { seconde, parPhoto: n('reference_input_images') ?? n('reference_images') ?? (n('cents_per_image_input') ?? 0) / 100 } : null;
}
// Jamais d'avatar, ni d'outil qui ne part pas d'une photo de produit.
const HORS = /avatar|background|upscal|\bedit\b|-edit|vector|svg|segment|layer|aleph|:free/i;
export function utile(type, f) {
  if (!f?.id || HORS.test(`${f.id} ${f.name}`)) return false;
  if (type === 'image') return Number(f.supported_parameters?.input_references?.max) > 0;
  return !!f.supported_durations?.length && (f.required_input_modalities || []).every((x) => x === 'text' || x === 'image') && (f.input_modalities || []).some((x) => x.type === 'image');
}
const premier = (l, ok) => (ok ? l.find((x) => ok.includes(x)) ?? ok[0] : undefined);
const definition = (type, niveau, f) => (type === 'image' ? premier(niveau === 'eclair' ? ['1K', '1.5K', '2K'] : ['2K', '1.5K', '1K'], f.supported_parameters?.resolution?.values) : premier(niveau === 'rapide' ? ['480p', '360p', '720p', '768p'] : ['720p', '768p', '1080p'], f.supported_resolutions));
const formats = (type, f) => (type === 'image' ? f.supported_parameters?.aspect_ratio?.values : f.supported_aspect_ratios);
// Ce qui empêche un modèle de tenir tout ce que le niveau promet aux clients.
export function manques(type, niveau, f) {
  const l = [], F = formats(type, f), D = f.supported_durations;
  if (F) for (const x of Object.keys(FORMATS[type])) if (!F.includes(x) && !(x === '4:5' && F.includes('3:4'))) l.push(`pas de format ${x}`);
  if (type === 'video') { const m = DUREES.filter((x) => x <= NIVEAUX.video[niveau].max && !D.includes(x)); if (m.length) l.push(`pas de vidéo de ${m.join(', ')} s`); }
  return l;
}
export function voieDe(type, niveau, f) {
  const def = definition(type, niveau, f);
  if (type === 'image') return voieImage(f.id, { photos: Math.min(6, f.supported_parameters.input_references.max), cout: () => 0.05, definition: def, formats: formats(type, f) });
  const t = tarif(f, def) || { seconde: 0.1, parPhoto: 0 }; return voieVideo(f.id, { photos: 4, ...t, definition: def, son: 'generate_audio' in (f.output_modalities?.[0]?.supported_parameters || {}) });
}

export class Veille {
  constructor({ base, chercher = fetch, prevenir = () => {}, maintenant = Date.now }) { Object.assign(this, { $: base, chercher, prevenir, maintenant }); }
  fiche(id, type) { const r = this.$.un('SELECT fiche FROM modeles WHERE id = ? AND type = ?', id, type); return r ? JSON.parse(r.fiche) : null; }
  choisi(type, niveau) { return this.$.un('SELECT id, le FROM choix WHERE type = ? AND niveau = ?', type, niveau); }
  // Les voies d'un niveau, dans l'ordre : le modèle choisi en gestion, celui de la maison, puis le secours.
  voies(type, niveau) { const c = this.choisi(type, niveau), f = c && this.fiche(c.id, type); return [...(f ? [voieDe(type, niveau, f)] : []), ...MODELES[type][niveau]]; }
  voie(type, niveau, id) { const v = this.voies(type, niveau).find((x) => x.chez === 'openrouter' && x.id === id); if (v) return v; const f = this.fiche(id, type); return f ? voieDe(type, niveau, f) : null; }
  enService() { return Object.entries(MODELES).flatMap(([type, l]) => Object.keys(l).map((niveau) => ({ type, niveau, id: this.voies(type, niveau).find((v) => v.chez === 'openrouter').id }))); }

  async #lire(chemin) { const r = await this.chercher(`${API}${chemin}`, { signal: AbortSignal.timeout(30000) }); if (!r.ok) throw new Error(`liste ${r.status}`); return (await r.json()).data; }
  async passer({ force = false } = {}) {
    const t = this.maintenant(), vu = this.$.un("SELECT le FROM reperes WHERE cle = 'veille'")?.le || 0; if (!force && t - vu < 20 * H) return null;
    const listes = { video: await this.#lire('/videos/models'), image: await this.#lire('/images/models') }, premiere = !vu, nouveaux = [], alertes = [], service = this.enService();
    for (const [type, l] of Object.entries(listes)) {
      if (!Array.isArray(l) || l.length < 5) throw new Error(`liste ${type} incomplète`); // une liste vide ne doit pas faire croire que tout a disparu
      for (const f of l.filter((x) => utile(type, x))) {
        const a = this.$.un('SELECT * FROM modeles WHERE id = ?', f.id), usage = service.filter((s) => s.id === f.id && s.type === type), prixDe = (x) => JSON.stringify(x.pricing_skus || '');
        if (!a) { this.$.faire('INSERT INTO modeles (id, type, nom, fiche, tarif, etat, vu_le) VALUES (?, ?, ?, ?, ?, ?, ?)', f.id, type, f.name || f.id, JSON.stringify(f), prixDe(f), premiere ? 'connu' : 'nouveau', t); if (!premiere) nouveaux.push({ type, nom: f.name || f.id, id: f.id }); continue; }
        if (usage.length && a.tarif !== prixDe(f)) for (const u of usage) { const x = tarif(JSON.parse(a.fiche), definition(type, u.niveau, f)), y = tarif(f, definition(type, u.niveau, f)); alertes.push(`${f.name} (${NIVEAUX[type][u.niveau].nom}) a changé de tarif${x && y ? ` : ${x.seconde.toFixed(3)} $ la seconde avant, ${y.seconde.toFixed(3)} $ maintenant` : ''}.`); }
        this.$.faire('UPDATE modeles SET nom = ?, fiche = ?, tarif = ?, etat = ? WHERE id = ?', f.name || f.id, JSON.stringify(f), prixDe(f), a.etat === 'parti' ? 'connu' : a.etat, f.id);
      }
      const la = new Set(l.map((x) => x.id)); for (const m of this.$.tous("SELECT id, nom FROM modeles WHERE type = ? AND etat != 'parti'", type)) if (!la.has(m.id)) { this.$.faire("UPDATE modeles SET etat = 'parti' WHERE id = ?", m.id); const u = service.filter((s) => s.id === m.id); if (u.length) alertes.push(`${m.nom} n’est plus proposé par OpenRouter. Niveau concerné : ${u.map((s) => NIVEAUX[s.type][s.niveau].nom).join(', ')}.`); }
    }
    this.$.faire("INSERT INTO reperes VALUES ('veille', ?) ON CONFLICT DO UPDATE SET le = excluded.le", t);
    if (nouveaux.length) this.prevenir(nouveaux.length > 1 ? `${nouveaux.length} nouveaux modèles à essayer` : 'Un nouveau modèle à essayer', `${nouveaux.map((m) => `${m.type === 'video' ? 'Vidéo' : 'Image'} : ${m.nom}`).join('\n')}\n\nOuvre la page de gestion de ${MARQUE.nom} pour les essayer sur ton produit. Rien ne change pour tes clients tant que tu n’as pas cliqué.`);
    if (alertes.length) this.prevenir('Un modèle que tu utilises a changé', alertes.join('\n')); return { nouveaux: nouveaux.length, alertes };
  }

  // ── Essais : les derniers résultats, et ce qui autorise une mise en service ──────────────
  essais() {
    return this.$.tous("SELECT * FROM creations WHERE json_extract(reglages, '$.banc') IS NOT NULL ORDER BY cree_le DESC LIMIT 24").map((c) => { const a = c.avis && JSON.parse(c.avis); return { id: c.id, type: c.type, niveau: c.niveau, modele: c.modele, statut: c.statut, message: c.message || '', fidele: a ? a.fidele : null, note: a?.note || '', usd: c.cout, secondes: c.fini_le ? (c.fini_le - c.cree_le) / 1000 : null, marge: c.statut === 'fini' && c.cout ? marge(c.type, c.niveau, c.cout, c.duree) : null, url: c.fichier ? `/api/fichier/${c.fichier}` : '', apercu: c.apercu ? `/api/fichier/${c.apercu}` : '', le: c.cree_le }; });
  }
  // Une phrase si le modèle ne peut pas être mis en service, '' s'il peut.
  empeche(type, niveau, id) {
    const f = this.fiche(id, type); if (!f) return 'Ce modèle n’est plus proposé.'; const m = manques(type, niveau, f); if (m.length) return `Ce modèle ne tient pas tout ce que promet ce niveau : ${m.join(', ')}.`;
    const e = this.essais().filter((x) => x.type === type && x.niveau === niveau && x.modele === id && x.statut === 'fini' && x.fidele !== null); if (!e.length) return 'Essaie-le d’abord sur un de tes produits.';
    const b = e.reduce((x, y) => (y.fidele > x.fidele ? y : x)); if (b.fidele < NOTE) return `Ressemblance insuffisante : ${b.fidele}/10, il faut ${NOTE}.`;
    if (b.marge !== null && b.marge < MARGE) return `Trop cher pour ce niveau : il ne resterait que ${Math.max(0, Math.round(b.marge * 100))} % du prix.`; return '';
  }
  activer(type, niveau, id) { this.$.faire('INSERT INTO choix VALUES (?, ?, ?, ?) ON CONFLICT DO UPDATE SET id = excluded.id, le = excluded.le', type, niveau, id, this.maintenant()); this.$.faire("UPDATE modeles SET etat = 'connu' WHERE id = ?", id); }
  revenir(type, niveau) { this.$.faire('DELETE FROM choix WHERE type = ? AND niveau = ?', type, niveau); }
  ecarter(id) { this.$.faire("UPDATE modeles SET etat = 'ecarte' WHERE id = ? AND etat = 'nouveau'", id); }
  etat() {
    const essais = this.essais();
    return { le: this.$.un("SELECT le FROM reperes WHERE cle = 'veille'")?.le || null, essais,
      service: Object.entries(MODELES).flatMap(([type, l]) => Object.keys(l).map((niveau) => { const v = this.voies(type, niveau), c = this.choisi(type, niveau), d = type === 'video' ? 5 : 0, usd = v[0].cout({ duree: d, photos: [1] }); return { type, niveau, id: v[0].id, choisi: !!(c && this.fiche(c.id, type)), usd: type === 'video' ? usd / d : usd, marge: marge(type, niveau, usd, d), secours: v.filter((x) => x.chez !== 'openrouter').map((x) => x.id) }; })),
      modeles: this.$.tous("SELECT * FROM modeles WHERE etat != 'parti' ORDER BY vu_le DESC, nom").map((m) => { const f = JSON.parse(m.fiche), t = m.type === 'video' ? tarif(f, definition('video', 'pro', f)) : null; return { id: m.id, type: m.type, nom: m.nom, etat: m.etat, le: m.vu_le, sorti: Number(f.created) * 1000 || null, usd: t ? t.seconde : null, definition: definition(m.type, 'pro', f) || '', references: /reference/i.test(`${f.description} ${JSON.stringify(f.pricing_skus || '')} ${f.allowed_passthrough_parameters || ''}`) || m.type === 'image',
        niveaux: Object.fromEntries(Object.keys(NIVEAUX[m.type]).map((n) => [n, { empeche: this.empeche(m.type, n, m.id), manques: manques(m.type, n, f) }])) }; }) };
  }
}

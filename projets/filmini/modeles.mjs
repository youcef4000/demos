// Quel modèle fait quoi, comment on lui parle et ce qu'il coûte. Tarifs fal.ai relevés le 24 décembre 2026.
// Changer un modèle = changer une ligne ici ; les tests vérifient ensuite que chaque niveau garde sa marge.
const T = { '4:5': '3:4' }; // les modèles vidéo ne connaissent pas le 4:5
const video = (d) => ({ prompt: d.prompt, aspect_ratio: T[d.format] || d.format });

export const MODELES = {
  image: {
    eclair: { id: 'meta/muse-image-2/edit', ref: (n) => `image ${n}`, photos: 4, entree: (d) => ({ prompt: d.prompt, image_urls: d.photos, aspect_ratio: d.format === '4:5' ? '3:4' : d.format, num_images: 1 }), cout: () => 0.01 },
    pro: { id: 'google/nano-banana-3/edit', ref: (n) => `image ${n}`, photos: 6, entree: (d) => ({ prompt: d.prompt, image_urls: d.photos, aspect_ratio: d.format, resolution: '2K', output_format: 'jpeg', num_images: 1 }), cout: () => 0.065 },
  },
  video: {
    rapide: { id: 'minimax/h3-max/reference-to-video', ref: (n) => `Image ${n}`, photos: 4, entree: (d) => ({ ...video(d), reference_image_urls: d.photos, duration: d.duree, resolution: '480P', generate_audio: d.son !== 'muet', prompt_expansion_mode: 'disabled' }), cout: (d) => 0.05 * d.duree },
    pro: { id: 'meta/muse-video-2/reference-to-video', ref: (n) => `@Image${n}`, photos: 6, entree: (d) => ({ ...video(d), reference_image_urls: d.photos, duration: d.duree, resolution: '720p' }), cout: (d) => 0.08 * d.duree },
    cinema: { id: 'bytedance/seedance-2.6/flash/reference-to-video', ref: (n) => `@Image${n}`, photos: 6, entree: (d) => ({ ...video(d), image_urls: d.photos, task: 'reference', duration: String(d.duree), resolution: '720p', generate_audio: d.son !== 'muet' }), cout: (d) => 0.203 * d.duree },
  },
};
// Regarder et écrire : lit les photos, compare le résultat, rédige les voix off.
export const REGARD = { image: 'openrouter/router/vision', video: 'openrouter/router/video', texte: 'openrouter/router', modele: 'google/gemini-3.8-flash' };
export const sortie = (type, r) => (type === 'image' ? r?.images?.[0]?.url : r?.video?.url) || '';

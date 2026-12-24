// Quel modèle fait quoi, comment on lui parle et ce qu'il coûte. Tarifs relevés le 24 décembre 2026, frais d'achat des crédits compris.
// Chaque niveau a une ou plusieurs voies : la première sert toujours, les suivantes prennent le relais si son fournisseur est en panne.
// Un modèle choisi depuis la page de gestion passe devant (table « choix »). Les tests vérifient que chaque voie garde sa marge.
const T = { '4:5': '3:4' }; // les modèles vidéo ne connaissent pas le 4:5
const FRAIS = 1.055, ref = (l) => l.map((url) => ({ type: 'image_url', image_url: { url } })), nom = (n) => `Image ${n}`, arobase = (n) => `@Image${n}`;

// OpenRouter parle à tous les modèles de la même façon : c'est ce qui permet d'en essayer un nouveau sans écrire de code.
export const voieImage = (id, { photos, cout, definition, formats }) => ({ chez: 'openrouter', type: 'image', id, ref: nom, photos, cout: (d) => cout(d) * FRAIS, entree: (d) => ({ prompt: d.prompt, ...(d.photos.length ? { input_references: ref(d.photos) } : {}), aspect_ratio: !formats || formats.includes(d.format) ? d.format : T[d.format] || d.format, ...(definition ? { resolution: definition } : {}), n: 1 }) });
export const voieVideo = (id, { photos, seconde, parPhoto = 0, definition, son = true }) => ({ chez: 'openrouter', type: 'video', id, ref: nom, photos, cout: (d) => (seconde * d.duree + parPhoto * Math.min(photos, d.photos?.length || 1)) * FRAIS, entree: (d) => ({ prompt: d.prompt, input_references: ref(d.photos), aspect_ratio: T[d.format] || d.format, duration: d.duree, resolution: definition, ...(son ? { generate_audio: d.son !== 'muet' } : {}) }) });

const fal = (type, id, photos, cout, entree, r = arobase, max = 99) => ({ chez: 'fal', type, id, ref: r, photos, cout, entree, max }), video = (d) => ({ prompt: d.prompt, aspect_ratio: T[d.format] || d.format });
export const MODELES = {
  image: {
    eclair: [voieImage('meta/muse-image-2', { photos: 4, cout: () => 0.01, definition: '2K' }),
      fal('image', 'meta/muse-image-2/edit', 4, () => 0.01, (d) => ({ prompt: d.prompt, image_urls: d.photos, aspect_ratio: T[d.format] || d.format, num_images: 1 }), nom)],
    pro: [voieImage('google/gemini-nano-banana-3', { photos: 6, cout: (d) => 0.0525 + 0.0017 * (d.photos?.length || 1), definition: '2K' }),
      fal('image', 'google/nano-banana-3/edit', 6, () => 0.065, (d) => ({ prompt: d.prompt, image_urls: d.photos, aspect_ratio: d.format, resolution: '2K', output_format: 'jpeg', num_images: 1 }), nom)],
  },
  video: {
    // MiniMax H3 Max, notre ancien « Rapide », n'annonce pas les photos de référence sur OpenRouter : il reste en secours chez fal.ai
    rapide: [voieVideo('alibaba/wan-3.0', { photos: 4, seconde: 0.05, definition: '480p' }),
      fal('video', 'minimax/h3-max/reference-to-video', 4, (d) => 0.05 * d.duree, (d) => ({ ...video(d), reference_image_urls: d.photos, duration: d.duree, resolution: '480P', generate_audio: d.son !== 'muet', prompt_expansion_mode: 'disabled' }), nom, 15)],
    // ce modèle fait toujours le son : « muet » est demandé dans le prompt
    pro: [voieVideo('meta/muse-video-2', { photos: 6, seconde: 0.08, definition: '720p', son: false }),
      fal('video', 'meta/muse-video-2/reference-to-video', 6, (d) => 0.08 * d.duree, (d) => ({ ...video(d), reference_image_urls: d.photos, duration: d.duree, resolution: '720p' }))],
    cinema: [voieVideo('bytedance/seedance-2.6-flash', { photos: 6, seconde: 0.1016, definition: '720p' }),
      fal('video', 'bytedance/seedance-2.6/flash/reference-to-video', 6, (d) => 0.203 * d.duree, (d) => ({ ...video(d), image_urls: d.photos, task: 'reference', duration: String(d.duree), resolution: '720p', generate_audio: d.son !== 'muet' }))],
  },
};
// Regarder et écrire : lit les photos, compare le résultat, rédige les voix off.
export const REGARD = 'google/gemini-3.8-flash';

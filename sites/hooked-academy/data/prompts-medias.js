// Studio de prompts : modèles d'image, de vidéo et de son ajoutés en décembre 2026 (assemblés par data/prompts.js).
// Prompts en anglais, écrits d'après les guides officiels du moment (voir formations/prompts/README.md) :
//   Nano Banana 3 et GPT Image 2.6 : le résultat et son usage d'abord, des détails visibles, « change seulement X »,
//     le texte exact entre guillemets, un rôle pour chaque image jointe ;
//   Gemini Omni (Flow), Kling 3.0, Seedance : une action par plan, secondes ou « Shot N », « single continuous shot »
//     pour éviter les coupes, sons décrits, « no subtitles ».
// seg(P, o, v) → [[partie, texte], …] ; P('p') = la valeur du champ (ou un repère [Label] s'il est vide et requis).

const T = (fr, en, ar) => ({ fr, en, ar });
const EXACT = 'Keep the product exactly as in the photo: same shape, proportions, colours, label and logo.';
const refOf = (o, txt) => (o.ref === 'yes' ? [['ref', txt || `Use the attached photo as the product reference. ${EXACT}`]] : []);
const NOTEXT = 'No added text: only what is already printed on the product.';
const IMG = { media: 'image', g: 'image', tools: ['gemini', 'chatgpt', 'higgsfield'], toolOpt: 'itool', isNew: true };
const VID = { media: 'video', g: 'video', tools: ['veo', 'kling', 'higgsfield'], toolOpt: 'vtool', isNew: true };
const iDef = { ratio: '4:5', ref: 'yes', itool: 'gemini' };
const vEnd = (o, d) => `${o.vratio} aspect ratio, ${d} seconds. No subtitles, no on-screen text.`;

export const MEDIAS = [
  /* ------------------------------ Images ------------------------------ */
  {
    ...IMG, id: 'telephone', icon: 'phone',
    title: T('Photo qui fait vraie', 'A photo that looks real', 'صورة تبدو حقيقية'),
    sub: T('Comme prise au téléphone par un client, pas en studio.', 'As if a customer took it with a phone, not in a studio.', 'كأن زبونًا التقطها بهاتفه، لا في استوديو.'),
    fields: ['p', 's'], req: ['p'], opts: ['ratio', 'ref', 'itool'], def: { ...iDef, ratio: '9:16' }, next: ['ugcvideo', 'affiche'],
    ex: { s: T('dans un salon ordinaire, près de la fenêtre', 'in an ordinary living room, near the window', 'في صالون عادي قرب النافذة') },
    seg: (P, o, v) => [
      ['subject', `A casual, unedited phone photo of ${P('p')}, held in one hand${v.s ? `, ${v.s}` : ', in a lived-in living room'}.`],
      ...refOf(o),
      ['comp', 'Slightly off-centre framing, a little tilted, with a bit of everyday clutter out of focus behind.'],
      ['light', 'Natural window light from one side, true-to-life colours, visible skin texture on the hand, light phone-camera grain.'],
      ['text', `Honest and unposed: no studio lighting, no retouching. ${NOTEXT}`],
      ['format', `Aspect ratio ${o.ratio}.`],
    ],
  },
  {
    ...IMG, id: 'decor', icon: 'home', media: 'edit',
    title: T('Changer le décor', 'Change the setting', 'تغيير الديكور'),
    sub: T('Ta photo du téléphone, dans un beau décor. Le produit ne bouge pas.', 'Your phone photo, in a beautiful setting. The product stays the same.', 'صورة هاتفك في ديكور جميل. المنتج لا يتغير.'),
    fields: ['s', 'g'], req: ['s'], opts: ['ratio', 'itool'], def: { ratio: '4:5', itool: 'gemini' }, next: ['affiche', 'video'],
    seg: (P, o, v) => [
      ['action', `Using the attached product photo, change only the setting: ${P('s')}.`],
      ['keep', `${EXACT}${v.g ? ` Also keep: ${v.g}.` : ''}`],
      ['light', 'Match the direction and colour of the light, and add a soft contact shadow and realistic reflections, so the product looks photographed there.'],
      ['comp', 'Leave clean empty space above the product for a headline.'],
      ['format', `Aspect ratio ${o.ratio}. ${NOTEXT}`],
    ],
  },
  {
    ...IMG, id: 'porte', note: 'fict', icon: 'user',
    title: T('Quelqu’un porte ton produit', 'Someone wearing your product', 'شخص يرتدي منتجك'),
    sub: T('Vêtement, sac, bijou ou montre sur un personnage créé par l’IA.', 'Clothes, bag, jewellery or watch on an AI-made character.', 'ملابس أو حقيبة أو حُلي أو ساعة على شخصية من صنع الذكاء الاصطناعي.'),
    fields: ['p', 'who', 's'], req: ['p', 'who'], opts: ['ratio', 'itool'], def: { ratio: '4:5', itool: 'gemini' }, next: ['personnage', 'ugcvideo'],
    ex: { p: T('une montre homme à bracelet en cuir marron', 'a men’s watch with a brown leather strap', 'ساعة رجالية بسوار جلدي بني') },
    seg: (P, o, v) => [
      ['subject', `A realistic lifestyle photo for an online shop: ${P('who')} wears or carries ${P('p')}. The person is a fictional adult.`],
      ['ref', `The attached image is the product. ${EXACT} It fits the body naturally, with correct size, folds and shadows.`],
      ['scene', `Setting: ${v.s || 'a quiet street with light-coloured walls'}.`],
      ['comp', 'Framed from the knees up, the product fully visible and in sharp focus, relaxed pose, looking slightly away from the camera.'],
      ['light', 'Soft daylight, natural skin texture, no beauty filter.'],
      ['format', `Aspect ratio ${o.ratio}. ${NOTEXT}`],
    ],
  },
  {
    ...IMG, id: 'affiche', icon: 'megaphone',
    title: T('Affiche avec ton texte', 'Poster with your text', 'ملصق بنصّك'),
    sub: T('Une pub image finie : produit, titre exact, place bien pensée.', 'A finished image ad: product, exact headline, clean layout.', 'إعلان صورة جاهز: المنتج والعنوان الدقيق وتوزيع مدروس.'),
    fields: ['p', 't', 's'], req: ['p', 't'], opts: ['ratio', 'ref', 'itool'], def: iDef, next: ['texte', 'video'],
    seg: (P, o, v) => [
      ['subject', `Design a finished social media ad poster for ${P('p')}.`],
      ...refOf(o),
      ['text', `Headline, written exactly once and spelled exactly like this: "${P('t')}". Large, bold, clean lettering with strong contrast, readable on a phone; if the text is Arabic, write it right to left with correctly joined letters. No other words anywhere.`],
      ['comp', 'The headline sits in the top third, the product is large in the lower two thirds, and nothing overlaps.'],
      ['scene', `Background: ${v.s || 'a plain, warm-coloured backdrop'}, simple enough to keep the headline readable.`],
      ['format', `Aspect ratio ${o.ratio}.`],
    ],
  },
  {
    ...IMG, id: 'detourer', icon: 'scissors', media: 'edit',
    title: T('Enlever le fond (PNG)', 'Remove the background (PNG)', 'إزالة الخلفية (PNG)'),
    sub: T('Ton produit seul, sur fond transparent, pour Canva ou CapCut.', 'Your product alone, on a transparent background, for Canva or CapCut.', 'منتجك وحده على خلفية شفافة لـ Canva أو CapCut.'),
    fields: ['p'], req: ['p'], opts: ['itool'], def: { itool: 'gemini' }, next: ['affiche', 'decor'],
    seg: (P) => [
      ['action', `Cut out ${P('p')} from the attached photo and return it isolated on a transparent background, as a PNG.`],
      ['keep', `${EXACT} Do not redraw, straighten or beautify it.`],
      ['comp', 'Clean, natural edges, the whole product visible and centred with a small margin. No shadow, no added object.'],
    ],
  },
  {
    ...IMG, id: 'macro', icon: 'zoom',
    title: T('Très gros plan', 'Extreme close-up', 'لقطة قريبة جدًا'),
    sub: T('La matière, le détail, la qualité qu’on ne voit pas sur une photo normale.', 'The texture, the detail, the quality a normal photo misses.', 'الملمس والتفصيل والجودة التي لا تظهر في صورة عادية.'),
    fields: ['p', 'det'], req: ['p', 'det'], opts: ['ratio', 'ref', 'itool'], def: iDef, next: ['asmr', 'affiche'],
    seg: (P, o) => [
      ['subject', `An extreme close-up macro photograph of ${P('p')}, focused on ${P('det')}.`],
      ...refOf(o),
      ['comp', 'The detail fills most of the frame; very shallow depth of field, the rest melts into soft blur.'],
      ['light', 'Low side light that reveals the texture, real material grain, tiny natural imperfections.'],
      ['format', `Aspect ratio ${o.ratio}. ${NOTEXT}`],
    ],
  },
  {
    ...IMG, id: 'flash', icon: 'camera',
    title: T('Look appareil des années 2000', 'Early-2000s camera look', 'أسلوب كاميرا سنوات 2000'),
    sub: T('Flash direct, un peu raté : la tendance photo de décembre 2026.', 'Direct flash, slightly off: the December 2026 photo trend.', 'فلاش مباشر وصورة غير مثالية: صيحة ديسمبر 2026.'),
    fields: ['p', 's', 'who'], req: ['p'], opts: ['ratio', 'ref', 'itool'], def: iDef, next: ['telephone', 'affiche'],
    ex: { s: T('le soir, dans un salon, entre amis', 'in the evening, in a living room, with friends', 'في المساء، في صالون بين الأصدقاء') },
    seg: (P, o, v) => [
      ['subject', `A candid night snapshot taken with a cheap early-2000s digital camera: ${v.who ? `${v.who}, a fictional adult, holds ${P('p')}` : `${P('p')} on a table`}${v.s ? `, ${v.s}` : ''}.`],
      ...refOf(o),
      ['light', 'Harsh on-camera flash, bright subject, a hard shadow right behind it, dark background.'],
      ['style', 'Slight digital noise, colours a little cold, casual tilted framing, as if taken in a hurry.'],
      ['text', 'No date stamp, no other brand, no added text.'],
      ['format', `Aspect ratio ${o.ratio}.`],
    ],
  },
  {
    ...IMG, id: 'envol', icon: 'sparkles',
    title: T('Produit en plein vol', 'Product in mid-air', 'منتج في الهواء'),
    sub: T('Figé dans l’air, avec ses ingrédients autour. Idéal parfum, soin, boisson.', 'Frozen in the air with its ingredients around. Great for perfume, skincare, drinks.', 'معلّق في الهواء ومكوناته حوله. مثالي للعطور والعناية والمشروبات.'),
    fields: ['p', 'fly'], req: ['p', 'fly'], opts: ['ratio', 'ref', 'itool'], def: iDef, next: ['video', 'affiche'],
    seg: (P, o) => [
      ['subject', `A high-speed studio photograph of ${P('p')}, frozen in mid-air and slightly tilted, with ${P('fly')} flying around it.`],
      ...refOf(o),
      ['comp', 'The product is the sharpest and largest element; some pieces in front are blurred to give depth. Plain gradient background in a colour taken from the product.'],
      ['light', 'One strong side light and a soft rim light, crisp droplets and edges.'],
      ['format', `Aspect ratio ${o.ratio}. ${NOTEXT}`],
    ],
  },
  {
    ...IMG, id: 'miniature', icon: 'cube',
    title: T('Petit monde autour du produit', 'Tiny world around the product', 'عالم مصغّر حول المنتج'),
    sub: T('De minuscules personnages travaillent sur un produit géant.', 'Tiny characters at work on a giant product.', 'شخصيات صغيرة جدًا تعمل على منتج عملاق.'),
    fields: ['p', 's'], req: ['p'], opts: ['ratio', 'ref', 'itool'], def: { ...iDef, ratio: '1:1' }, next: ['hookvideo', 'affiche'],
    ex: { s: T('des petits ouvriers polissent le flacon avec des échelles et des chiffons', 'tiny workers polish the bottle with ladders and cloths', 'عمال صغار يلمّعون القارورة بالسلالم والأقمشة') },
    seg: (P, o, v) => [
      ['subject', `A playful miniature diorama: ${P('p')} stands like a giant monument, surrounded by tiny handmade figurines. ${v.s ? `Scene: ${v.s}.` : 'They clean, polish and admire it with little ladders and ropes.'}`],
      ...refOf(o),
      ['comp', 'Clear size contrast between the product and the figurines, about 10 figurines, every one busy with something different.'],
      ['light', 'Macro photography with a tilt-shift look, soft warm light, tactile painted-plastic and paper textures.'],
      ['format', `Aspect ratio ${o.ratio}. ${NOTEXT}`],
    ],
  },
  {
    ...IMG, id: 'saison', icon: 'gift',
    title: T('Image pour une occasion', 'Image for an occasion', 'صورة لمناسبة'),
    sub: T('Ramadan, Aïd, mariage, rentrée… sans refaire de photos.', 'Ramadan, Eid, wedding, back to school… without a new shoot.', 'رمضان، العيد، الأعراس، الدخول المدرسي… دون تصوير جديد.'),
    fields: ['p', 'b'], req: ['p'], opts: ['season', 'ratio', 'ref', 'itool'], def: { ...iDef, season: 'ramadan' }, next: ['affiche', 'texte'],
    seg: (P, o, v, say) => [
      ['subject', `A warm, realistic advertising photo of ${P('p')} as a gift idea.`],
      ...refOf(o),
      ['scene', `Setting: ${say('season')}.`],
      ['comp', 'The product is in front and in focus, only 3 or 4 objects around it, empty space on top for a headline.'],
      ...(v.b ? [['mood', `Feeling to convey: ${v.b}.`]] : []),
      ['format', `Aspect ratio ${o.ratio}. Respectful and elegant, not cluttered. ${NOTEXT}`],
    ],
  },
  {
    ...IMG, id: 'personnage', note: 'sheet', icon: 'users',
    title: T('Personnage toujours pareil', 'A character that stays the same', 'شخصية ثابتة'),
    sub: T('Une planche de référence : même visage dans toutes tes pubs.', 'A reference sheet: the same face in all your ads.', 'لوحة مرجعية: الوجه نفسه في كل إعلاناتك.'),
    fields: ['who'], req: ['who'], opts: ['itool'], def: { itool: 'gemini' }, next: ['ugcvideo', 'porte'],
    seg: (P) => [
      ['subject', `A character reference sheet of one fictional adult: ${P('who')}. The person does not resemble any real or famous person.`],
      ['comp', 'Four views side by side on a plain light grey background: face from the front, face in three-quarter view, face in profile, full body standing.'],
      ['keep', 'Exactly the same face, hairstyle, skin tone, body shape and clothes in the four views.'],
      ['light', 'Even soft light, neutral expression, natural skin with pores and small imperfections.'],
      ['format', 'Aspect ratio 16:9, high resolution. No text, no labels.'],
    ],
  },
  {
    ...IMG, id: 'plat', icon: 'heart',
    title: T('Photo de plat qui donne faim', 'Food photo that makes you hungry', 'صورة طبق تفتح الشهية'),
    sub: T('Pour un restaurant, une pâtisserie ou une cuisine maison.', 'For a restaurant, a pastry shop or home cooking.', 'لمطعم أو محل حلويات أو طبخ منزلي.'),
    fields: ['p', 's'], req: ['p'], opts: ['ratio', 'ref', 'itool'], def: iDef, next: ['affiche', 'asmr'],
    ex: { p: T('une assiette de couscous aux légumes et à l’agneau', 'a plate of couscous with vegetables and lamb', 'طبق كسكسي بالخضر ولحم الخروف'), s: T('sur une nappe en lin, avec un verre de thé à côté', 'on a linen tablecloth, with a glass of tea beside it', 'على مفرش كتان مع كأس شاي بجانبه') },
    seg: (P, o, v) => [
      ['subject', `An appetising, realistic photo of ${P('p')}, freshly served${v.s ? `, ${v.s}` : ''}.`],
      ...refOf(o, 'Use the attached photo as the reference: same dish, same ingredients and same portion as what is really served. Improve only the light, the plate edges and the background.'),
      ['comp', '45-degree angle, the dish fills two thirds of the frame, a light wisp of steam.'],
      ['light', 'Warm side daylight that shows texture and freshness, natural colours.'],
      ['format', `Aspect ratio ${o.ratio}. No added text.`],
    ],
  },

  /* ------------------------------ Vidéo ------------------------------- */
  {
    ...VID, id: 'multiplan', icon: 'film',
    title: T('Pub complète en 3 plans', 'Full ad in 3 shots', 'إعلان كامل في 3 لقطات'),
    sub: T('Une seule vidéo de 15 secondes, découpée seconde par seconde.', 'One 15-second video, planned second by second.', 'فيديو واحد من 15 ثانية مقسّم ثانية بثانية.'),
    fields: ['p', 'sa', 'sb', 'sc'], req: ['p', 'sa', 'sb', 'sc'], opts: ['vtool', 'vratio', 'audio', 'ref'], def: { vtool: 'kling', vratio: '9:16', audio: 'amb', ref: 'yes' }, next: ['voix', 'musique'],
    seg: (P, o, v, say, AUDIO) => [
      ['subject', `A 15-second vertical product ad for ${P('p')}, in three shots.`],
      ...refOf(o, 'The attached image is the product: it stays identical in every shot (same shape, colours and label).'),
      ['timing', `Shot 1 [0-3s]: ${P('sa')}.\nShot 2 [3-10s]: ${P('sb')}.\nShot 3 [10-15s]: ${P('sc')}.`],
      ['style', 'Same place, same light source and same colours in the three shots. One clear action per shot, realistic movement.'],
      ...(AUDIO ? [['audio', AUDIO]] : []),
      ['format', vEnd(o, 15)],
    ],
  },
  {
    ...VID, id: 'ugcvideo', note: 'fict', icon: 'message',
    title: T('Personnage IA qui parle', 'AI character talking', 'شخصية ذكاء اصطناعي تتكلم'),
    sub: T('Il présente le produit face caméra. Jamais un faux avis client.', 'It presents the product to camera. Never a fake customer review.', 'يقدّم المنتج أمام الكاميرا. لا رأي زبون مزيف أبدًا.'),
    fields: ['who', 'p', 'd', 's'], req: ['who', 'p', 'd'], opts: ['vtool', 'vdur', 'vratio'], def: { vtool: 'veo', vdur: 8, vratio: '9:16' }, next: ['multiplan', 'voix'],
    seg: (P, o, v) => [
      ['subject', `A single continuous selfie-style phone video, no cuts. ${P('who')}, a fictional adult, presents ${P('p')} to the camera, ${v.s || 'in a bright, lived-in room'}.`],
      ['dialogue', `The person says, calmly and naturally: "${P('d')}"`],
      ['action', 'Small natural gestures, one short pause, eyes on the lens; the product comes close to the camera at the end, label facing us.'],
      ['audio', 'Audio: clear close voice, quiet room tone, no music.'],
      ['format', vEnd(o, o.vdur)],
    ],
  },
  {
    ...VID, id: 'hookvideo', icon: 'hook',
    title: T('Hook impossible', 'Impossible hook', 'هوك مستحيل'),
    sub: T('Une scène incroyable de 5 secondes pour ouvrir ta pub.', 'An unbelievable 5-second scene to open your ad.', 'مشهد لا يُصدّق من 5 ثوانٍ لافتتاح إعلانك.'),
    fields: ['p', 'wow'], req: ['p', 'wow'], opts: ['vtool', 'vratio', 'ref'], def: { vtool: 'kling', vratio: '9:16', ref: 'yes' }, next: ['script', 'multiplan'],
    seg: (P, o) => [
      ['subject', `A single continuous shot, filmed on a phone by a passer-by: ${P('wow')}. The product shown is ${P('p')}.`],
      ...refOf(o, 'The attached image is the product: same shape, colours and label at any size.'),
      ['action', 'The impossible thing is already visible in the very first frame, then the camera tilts up slowly and people react.'],
      ['style', 'Believable daylight, correct shadows and scale, slight handheld shake: it must look like something really filmed.'],
      ['audio', 'Audio: street sounds, a few surprised voices, no music.'],
      ['format', vEnd(o, 5)],
    ],
  },
  {
    ...VID, id: 'debutfin', note: 'two', icon: 'frame',
    title: T('D’une image à l’autre', 'From one image to another', 'من صورة إلى أخرى'),
    sub: T('Tu donnes le début et la fin, l’IA crée le mouvement.', 'You give the start and the end, the AI makes the move.', 'أنت تعطي البداية والنهاية والذكاء الاصطناعي يصنع الحركة.'),
    fields: ['start', 'end', 'a'], req: ['start', 'end'], opts: ['vtool', 'vdur', 'vratio'], def: { vtool: 'veo', vdur: 5, vratio: '9:16' }, next: ['prolonger', 'musique'],
    ex: { a: T('le couvercle s’ouvre lentement et le flacon monte', 'the lid opens slowly and the bottle rises', 'يُفتح الغطاء ببطء وترتفع القارورة') },
    seg: (P, o, v) => [
      ['ref', `Image 1 is the first frame: ${P('start')}. Image 2 is the last frame: ${P('end')}.`],
      ['action', `Create one smooth, continuous movement between the two${v.a ? `: ${v.a}` : ''}. No cut, no new object.`],
      ['style', 'Same camera position and same light from start to end, realistic weight and speed.'],
      ['format', vEnd(o, o.vdur)],
    ],
  },
  {
    ...VID, id: 'deballage', icon: 'box',
    title: T('Déballage avec les mains', 'Hands-only unboxing', 'فتح العلبة باليدين'),
    sub: T('Vue de dessus, le carton s’ouvre, le produit apparaît.', 'Top view, the box opens, the product appears.', 'من الأعلى، تُفتح العلبة ويظهر المنتج.'),
    fields: ['p', 's'], req: ['p'], opts: ['vtool', 'vratio', 'ref'], def: { vtool: 'kling', vratio: '9:16', ref: 'yes' }, next: ['voix', 'bruitage'],
    seg: (P, o, v) => [
      ['camera', 'Top-down view, locked camera, one continuous shot.'],
      ['subject', `Two adult hands unbox ${P('p')}${v.s ? `, ${v.s}` : ', on a clean wooden table'}.`],
      ...refOf(o, 'The attached image is the product: it stays identical when it comes out of the box.'),
      ['timing', '[0-2s] the hands lift the lid. [2-6s] they move the tissue paper aside. [6-10s] they take the product out and place it upright, facing us.'],
      ['audio', 'Audio: crisp cardboard and paper sounds, no voice, no music.'],
      ['format', vEnd(o, 10)],
    ],
  },
  {
    ...VID, id: 'asmr', icon: 'wave',
    title: T('Vidéo satisfaisante (ASMR)', 'Satisfying video (ASMR)', 'فيديو مريح (ASMR)'),
    sub: T('Un geste, une matière, un son : on regarde jusqu’au bout.', 'One gesture, one texture, one sound: people watch to the end.', 'حركة وملمس وصوت: يشاهده الناس حتى النهاية.'),
    fields: ['p', 'a', 'snd'], req: ['p', 'a', 'snd'], opts: ['vtool', 'vdur', 'vratio', 'ref'], def: { vtool: 'veo', vdur: 8, vratio: '9:16', ref: 'yes' }, next: ['multiplan', 'texte'],
    seg: (P, o) => [
      ['camera', 'Extreme close-up, fixed camera, a single continuous shot.'],
      ['subject', `${P('p')}: ${P('a')}.`],
      ...refOf(o, 'The attached image is the product: keep it identical.'),
      ['style', 'Slow, precise movement, visible texture, soft side light, clean background.'],
      ['audio', `Audio, very close and detailed: ${P('snd')}. No voice, no music.`],
      ['format', vEnd(o, o.vdur)],
    ],
  },
  {
    ...VID, id: 'modifier', note: 'vedit', icon: 'crop', media: 'vedit',
    title: T('Modifier une vidéo', 'Edit a video', 'تعديل فيديو'),
    sub: T('Changer un seul élément d’une vidéo déjà faite.', 'Change one thing in an existing video.', 'تغيير عنصر واحد في فيديو جاهز.'),
    fields: ['k', 'g'], req: ['k'], opts: ['vtool'], def: { vtool: 'veo' }, next: ['prolonger', 'musique'],
    ex: { k: T('remplace la table en bois par du marbre blanc', 'replace the wooden table with white marble', 'استبدل الطاولة الخشبية برخام أبيض'), g: T('le flacon, les mains et le rythme', 'the bottle, the hands and the pace', 'القارورة واليدان والإيقاع') },
    seg: (P, o, v) => [
      ['action', `Edit the attached video: ${P('k')}.`],
      ['keep', `Keep everything else the same${v.g ? `, especially ${v.g}` : ''}.`],
    ],
  },
  {
    ...VID, id: 'prolonger', note: 'vedit', icon: 'repeat', media: 'vedit',
    title: T('Prolonger une vidéo', 'Extend a video', 'إطالة فيديو'),
    sub: T('La suite de ta scène, sans coupure visible.', 'The next part of your scene, with no visible cut.', 'تتمة مشهدك دون قطع ظاهر.'),
    fields: ['nxt', 'g'], req: ['nxt'], opts: ['vtool'], def: { vtool: 'veo' }, next: ['musique', 'voix'],
    ex: { g: T('le personnage, ses vêtements et la lumière', 'the character, the clothes and the light', 'الشخصية وملابسها والإضاءة') },
    seg: (P, o, v) => [
      ['action', `Extend this video. The scene continues from the last frame: ${P('nxt')}.`],
      ['keep', `Keep the same person, product, place, light and camera style${v.g ? `, especially ${v.g}` : ''}. No cut.`],
      ['audio', 'The sound continues naturally from the first part.'],
    ],
  },

  /* -------------------------------- Son -------------------------------- */
  {
    ...VID, id: 'musique', note: 'music', icon: 'music', media: 'sound', tools: ['suno', 'elevenlabs'], toolOpt: null,
    title: T('Musique de pub', 'Ad music', 'موسيقى الإعلان'),
    sub: T('Une musique sans paroles, à la bonne durée, pour passer sous ta voix.', 'A track with no lyrics, at the right length, to sit under your voice.', 'موسيقى دون كلمات بالمدة المناسبة تحت صوتك.'),
    fields: ['p', 'b'], req: ['p'], opts: ['mus', 'dur'], def: { mus: 'elegant', dur: 30 }, next: ['bruitage', 'voix'],
    seg: (P, o, v, say) => [
      ['subject', `Instrumental background music for a ${o.dur}-second video ad about ${P('p')}.`],
      ['style', `Style: ${say('mus')}.`],
      ...(v.b ? [['mood', `Feeling: ${v.b}.`]] : []),
      ['timing', `It starts right away with no intro, lifts slightly after 3 seconds, stays simple in the middle to leave room for a voice, and ends cleanly at ${o.dur} seconds.`],
      ['text', 'No vocals, no spoken words, not in the style of any named artist.'],
    ],
  },
  {
    ...VID, id: 'bruitage', icon: 'bolt', media: 'sound', tools: ['elevenlabs'], toolOpt: null,
    title: T('Bruitages', 'Sound effects', 'مؤثرات صوتية'),
    sub: T('Le petit son qui rend un plan réel.', 'The small sound that makes a shot feel real.', 'الصوت الصغير الذي يجعل اللقطة حقيقية.'),
    fields: ['snd'], req: ['snd'], opts: ['sdur'], def: { sdur: 5 }, next: ['voix', 'musique'],
    seg: (P, o) => [
      ['subject', `${P('snd')}.`],
      ['style', 'Recorded very close, clean and dry, realistic, quiet room.'],
      ['text', `No voice, no music. About ${o.sdur} seconds.`],
    ],
  },
];

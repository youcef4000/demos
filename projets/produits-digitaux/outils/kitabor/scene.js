// Les livres en 3D : couverture bleue vernie, gravure argentée, tranche orange, sol qui reflète.
// Source de sites/kitabor/js/scene.js (assemblé par assembler.sh avec three.js). Sert aussi à fabriquer les images fixes (images.js).
import { Scene, PerspectiveCamera, WebGLRenderer, Group, Mesh, BoxGeometry, PlaneGeometry, MeshBasicMaterial, MeshPhysicalMaterial, PMREMGenerator, Color, TextureLoader, CanvasTexture,
  AmbientLight, SRGBColorSpace, NeutralToneMapping, RepeatWrapping, Raycaster, Vector2, MathUtils, DoubleSide } from 'three';

const L = 1.48, H = 2.1, E = .25, C = .024, BLEU = '#1d2ad6', EAU = '#8fd8da';

function lumieres(rendu) {                                   // un studio : grandes boîtes à lumière, un voile bleu
  const s = new Scene(); s.background = new Color('#9fc9d6').multiplyScalar(.55);
  const boite = (x, y, z, l, h, c, f) => { const m = new Mesh(new PlaneGeometry(l, h), new MeshBasicMaterial({ color: new Color(c).multiplyScalar(f), side: DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  boite(5, 3.5, 6, 3, 7, '#ffffff', 4.2); boite(-4.6, 2, 6, .8, 8, '#ffffff', 7); boite(0, 7, 1, 9, 2.6, '#ffffff', 4); boite(-7, 1.4, 4.2, 4.6, 5, '#dff6ff', 1.6); boite(-2, .8, 9, 3.4, 5, '#ffffff', 1.1);
  boite(8, .5, -4.4, 6, 8, '#c9f1f4', 1.4); boite(8.5, 0, 1, 4, 8, '#ffffff', 1.1); boite(-8.4, .4, -1, 6, 7, '#8fb6ff', 1); boite(0, -6, 3, 12, 4, '#8fd8da', 1);
  const g = new PMREMGenerator(rendu), t = g.fromScene(s, .025).texture; g.dispose(); return t;
}
function tranche() {                                         // les pages serrées, teintées dans la masse
  const c = document.createElement('canvas'); c.width = 128; c.height = 4; const x = c.getContext('2d');
  for (let i = 0; i < 128; i++) { const v = .86 + ((i * 37) % 11) * .018; x.fillStyle = `rgb(${255 * v | 0},${104 * v | 0},${40 * v | 0})`; x.fillRect(i, 0, 1, 4); }
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.wrapS = t.wrapT = RepeatWrapping; return t;
}
// Le métal se déduit de la clarté : la gravure claire brille, le bleu est verni. Sous le sol, le reflet se perd dans la couleur de la page.
function matiere(o, reflet, papier) {
  const m = new MeshPhysicalMaterial({ roughness: .55, clearcoat: papier ? 0 : .55, clearcoatRoughness: .28, ...o });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying float vHaut;').replace('#include <project_vertex>', '#include <project_vertex>\nvHaut = (modelMatrix * vec4(transformed, 1.)).y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vHaut;')
      .replace('#include <metalnessmap_fragment>', papier ? '#include <metalnessmap_fragment>' : '#include <metalnessmap_fragment>\nfloat dore = smoothstep(.12, .5, dot(diffuseColor.rgb, vec3(.2126, .7152, .0722))); metalnessFactor = dore * .3; diffuseColor.rgb = mix(diffuseColor.rgb, min(diffuseColor.rgb * 1.25, vec3(1.)), dore); roughnessFactor = mix(.5, .24, dore);')
      .replace('#include <dithering_fragment>', `#include <dithering_fragment>\n${reflet ? 'gl_FragColor.rgb = mix(vec3(.5608, .8471, .8549), gl_FragColor.rgb, .4 * exp(vHaut * 1.7));' : ''}`);
  };
  m.customProgramCacheKey = () => 'k' + !!reflet + !!papier; return m;
}
// Le dos (titre) et le quatrième plat (symbole), visibles quand on fait tourner le livre
async function habiller(l, base) {
  const im = new Image(); im.src = `${base}img/symbole-eau.svg`; await Promise.all([im.decode(), document.fonts.load('540 60px X')]);
  const faire = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); x.fillStyle = BLEU; x.fillRect(0, 0, w, h); x.fillStyle = EAU; f(x); const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t; };
  return { dos: faire(168, 1536, x => { x.drawImage(im, 56, 1400, 56, 58); x.translate(84, 76); x.rotate(Math.PI / 2); x.font = '540 62px X'; x.textBaseline = 'middle'; x.fillText(l.titre, 0, 0); }), plat: faire(740, 1050, x => x.drawImage(im, 310, 462, 120, 125)) };
}
function livre(couverture, tr, reflet, habit) {
  const g = new Group(), dos = matiere({ color: BLEU }, reflet), devant = matiere({ map: couverture }, reflet), t = matiere({ map: tr, roughness: .7 }, reflet, true);
  const plat = new BoxGeometry(L, H, C), b = L / 2;
  const av = new Mesh(plat, [dos, dos, dos, dos, devant, dos]); av.position.z = E / 2; const ar = new Mesh(plat, habit ? [dos, dos, dos, dos, dos, matiere({ map: habit.plat }, reflet)] : dos); ar.position.z = -E / 2;
  const d = new Mesh(new BoxGeometry(C, H, E + (habit ? C : 0)), habit ? [dos, matiere({ map: habit.dos }, reflet), dos, dos, dos, dos] : dos); d.position.x = -b + C / 2 - (habit ? .002 : 0);
  const p = new Mesh(new BoxGeometry(L - .06, H - .07, E - C), t); p.position.x = .01; g.add(av, ar, d, p); return g;
}

export async function preparer(toile, livres, { base = '', plein = false } = {}) {
  const rendu = new WebGLRenderer({ canvas: toile, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: plein });
  rendu.toneMapping = NeutralToneMapping; rendu.toneMappingExposure = 1; rendu.setClearColor(0, 0);
  const scene = new Scene(), cam = new PerspectiveCamera(24, 1, .1, 60); scene.environment = lumieres(rendu); scene.add(new AmbientLight('#ffffff', 1.5));
  const ch = new TextureLoader(), tx = await Promise.all(livres.map(l => ch.loadAsync(`${base}img/couv-${l.slug}.webp`))), tr = tranche();
  tx.forEach(t => { t.colorSpace = SRGBColorSpace; t.anisotropy = Math.min(8, rendu.capabilities.getMaxAnisotropy()); });
  return { rendu, scene, cam, faire: (i, r, habit) => livre(tx[i], tr, r, habit) };
}

// Image fixe d'un seul livre, fond transparent
export async function seul(toile, l, angle, base) {
  const { rendu, scene, cam, faire } = await preparer(toile, [l], { base, plein: true }), b = faire(0); b.rotation.set(.045, angle, 0); scene.add(b);
  const w = toile.width, h = toile.height; rendu.setPixelRatio(1); rendu.setSize(w, h, false); cam.fov = 20; cam.aspect = w / h; cam.position.set(0, .04, 6.9); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
  scene.environmentRotation.y = .35; rendu.render(scene, cam);
}

// L'étagère de l'accueil : on survole, on glisse, on ouvre
export async function etagere(boite, livres, { fige = false, ouvrir, base = '' } = {}) {
  const toile = document.createElement('canvas'); toile.setAttribute('aria-hidden', 'true');
  const { rendu, scene, cam, faire } = await preparer(toile, livres, { base, plein: fige }), rang = new Group(); scene.add(rang);
  const N = livres.length, pas = 1.6, tous = livres.map((l, i) => { const g = new Group(), a = faire(i), r = faire(i, true); r.scale.y = -1; g.add(a, r); rang.add(g); return { g, a, r, i, leve: 0, but: 0 }; });
  let W = 0, HH = 0, glisse = 0, cible = 0, max = 0, sx = 0, sy = 0, px = 0, py = 0, survol = -1, vu = true, visite = 0;
  const poser = t => {
    if (visite) { const u = Math.min(1, Math.max(0, (t - visite - 900) / 6500)), d = u * u * (3 - 2 * u); glisse = cible = max * (1 - 2 * d); if (u === 1) visite = 0; }
    glisse += (cible - glisse) * .09; sx += (px - sx) * .06; sy += (py - sy) * .06;
    for (const o of tous) {
      const x = (o.i - (N - 1) / 2) * pas - glisse, d = x / 4.2; o.but = o.i === survol ? 1 : 0; o.leve += (o.but - o.leve) * .13;
      const e = o.leve, resp = fige ? 0 : Math.sin(t * .0006 + o.i * 1.3) * .018;
      o.g.position.set(x, 0, -Math.abs(d) * Math.abs(d) * .8 + e * .75);
      const y = H / 2 + e * .13, ry = -Math.atan2(x, cam.userData.z) * .9 + MathUtils.lerp(-.52 + sx * .1 + resp, -.14 + sx * .2, e);
      o.a.position.y = y; o.r.position.y = -y; o.a.rotation.y = o.r.rotation.y = ry;
    }
    cam.position.set(sx * .5, 1.75 - sy * .16, cam.userData.z); cam.lookAt(0, cam.userData.y, 0);
    scene.environmentRotation.y = .35 + sx * .3 + (fige ? 0 : Math.sin(t * .0004) * .3);
    rendu.render(scene, cam);
  };
  const mesurer = () => {
    const r = boite.getBoundingClientRect(); if (!r.width) return; W = r.width; HH = r.height; rendu.setPixelRatio(fige ? devicePixelRatio : Math.min(devicePixelRatio, W < 700 ? 2 : 1.6)); rendu.setSize(W, HH);
    cam.aspect = W / HH; const a = Math.tan(MathUtils.degToRad(cam.fov / 2)), tout = N * pas + .55, large = Math.min(tout, Math.max(3.05, tout * (W < 760 ? 0 : 1)));
    cam.userData.z = Math.max(2.62 / (2 * a), large / (2 * a * cam.aspect)) + .55; cam.userData.y = Math.max(.5, H + .44 - a * (cam.userData.z + .3)); cam.updateProjectionMatrix();
    const vue = 2 * a * cam.aspect * cam.userData.z; max = Math.max(0, (tout - vue) / 2 + .1); cible = MathUtils.clamp(cible, -max, max); poser(performance.now());
  };
  const viseur = new Raycaster(), v = new Vector2(), viser = e => { const r = toile.getBoundingClientRect(); v.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); viseur.setFromCamera(v, cam); const h = viseur.intersectObjects(tous.map(o => o.a), true)[0]; return h ? tous.findIndex(o => o.a === h.object.parent) : -1; };
  if (!fige) {
    let prise = null, bouge = 0;
    toile.addEventListener('pointerdown', e => { visite = 0; prise = { x: e.clientX, c: cible }; bouge = 0; });
    addEventListener('pointermove', e => {
      if (prise) { const dx = e.clientX - prise.x; bouge = Math.max(bouge, Math.abs(dx)); if (max) cible = MathUtils.clamp(prise.c - dx * 5.2 / W, -max, max); }
      if (e.pointerType === 'mouse') { px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1; if (e.target === toile) { survol = viser(e); toile.style.cursor = survol < 0 ? '' : 'pointer'; } else survol = -1; }
    }, { passive: true });
    addEventListener('pointerup', e => { if (prise && bouge < 8 && e.target === toile) { const i = viser(e); if (i >= 0) ouvrir(livres[i]); } prise = null; }); addEventListener('pointercancel', () => { prise = null; });
    new IntersectionObserver(([e]) => { const a = vu; vu = e.isIntersecting; if (vu && !a) boucle(performance.now()); }).observe(boite);
  }
  function boucle(t) { if (!vu) return; poser(t); requestAnimationFrame(boucle); }
  boite.append(toile); mesurer(); new ResizeObserver(mesurer).observe(boite);
  if (max && !fige) { visite = performance.now(); glisse = cible = max; }
  if (fige) { glisse = cible = 0; poser(0); } else boucle(performance.now());
  return { toile };
}

// La page d'un livre : il suit le curseur, on le fait tourner du doigt
export async function vedette(boite, l, { base = '' } = {}) {
  const toile = document.createElement('canvas'); toile.setAttribute('aria-hidden', 'true');
  const { rendu, scene, cam, faire } = await preparer(toile, [l], { base }), b = faire(0, false, await habiller(l, base)); scene.add(b); cam.fov = 20;
  let px = 0, py = 0, sx = 0, sy = 0, tour = 0, stour = 0, prise = null, vu = true;
  const mesurer = () => { const r = boite.getBoundingClientRect(); if (!r.width) return; rendu.setPixelRatio(Math.min(devicePixelRatio, 2)); rendu.setSize(r.width, r.height); cam.aspect = r.width / r.height; const a = 2 * Math.tan(MathUtils.degToRad(10)); cam.position.z = Math.max(2.62 / a, 2.1 / (a * cam.aspect)); cam.position.y = .04; cam.lookAt(0, 0, 0); cam.updateProjectionMatrix(); };
  toile.addEventListener('pointerdown', e => { prise = { x: e.clientX, t: tour }; toile.style.cursor = 'grabbing'; });
  addEventListener('pointermove', e => { if (prise) tour = prise.t + (e.clientX - prise.x) * .009; if (e.pointerType === 'mouse') { px = e.clientX / innerWidth * 2 - 1; py = e.clientY / innerHeight * 2 - 1; } }, { passive: true });
  const lacher = () => { if (!prise) return; prise = null; toile.style.cursor = ''; tour = Math.round(tour / (Math.PI * 2)) * Math.PI * 2; }; addEventListener('pointerup', lacher); addEventListener('pointercancel', lacher);
  function boucle(t) { if (!vu) return; sx += (px - sx) * .06; sy += (py - sy) * .06; stour += (tour - stour) * .1; b.rotation.set(.045 + sy * .08, -.52 + sx * .28 + stour + Math.sin(t * .0007) * .05, 0); b.position.y = Math.sin(t * .0009) * .018; scene.environmentRotation.y = .35 + sx * .35 + Math.sin(t * .0005) * .3; rendu.render(scene, cam); requestAnimationFrame(boucle); }
  new IntersectionObserver(([e]) => { const a = vu; vu = e.isIntersecting; if (vu && !a) boucle(performance.now()); }).observe(boite);
  boite.append(toile); mesurer(); new ResizeObserver(mesurer).observe(boite); boucle(performance.now());
}

// Hooked Academy — landing « Coupe franche ».
// La page se lit comme un rush : clap d'ouverture, plans numérotés, timecode (la page « dure » 2:00,
// comme une leçon au maximum), coupes franches. Les chiffres viennent du catalogue public (data/catalogue.js).
// Mouvement : sauts en steps() (pellicule), jamais de fondu ; tout est désactivé en mouvement réduit.
// Chargement : le haut de la page est complet en HTML et CSS (l'écran vidéo d'entrée vient de gate.js). Ce fichier
// n'importe rien au départ : après le premier affichage, il demande d'un coup les modules du haut de la page (langue,
// vidéo de présentation, suivi), puis le catalogue, les tarifs, le questionnaire, le formulaire et la FAQ ; GSAP, Lenis,
// l'assistant et les polices du bas de la page (polices-suite.css) arrivent ensuite.

// Le premier affichage d'abord (first-contentful-paint : l'écran vidéo, sinon le haut de la page) ; sans mesure possible
// (onglet en arrière-plan, vieux navigateur), au plus tard après une seconde
await new Promise((ok) => {
  const go = () => setTimeout(ok, 0);
  setTimeout(ok, 1000);
  try {
    if (performance.getEntriesByName('first-contentful-paint').length) return go();
    const po = new PerformanceObserver((list) => {
      if (!list.getEntries().some((e) => e.name === 'first-contentful-paint')) return;
      po.disconnect();
      go();
    });
    po.observe({ type: 'paint', buffered: true });
  } catch {
    go();
  }
});
// Polices qui ne servent pas au premier écran (Courier Prime ; Alexandria et Marhey pour l'arabe)
document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: new URL('../css/polices-suite.css?v=1', import.meta.url).href }));
// Le bas de la page : demandé tout de suite, en même temps que le haut, utilisé plus loin
const later = Promise.all([
  import('../../data/catalogue.js'),
  import('./store.js'),
  import('./faq.js'),
  import('./compose.js'),
  import('./quiz.js'),
  import('./confirmer.js'),
  import('../../data/outils.js'),
  import('../../data/wilayas.js'),
]);
const [
  { lang, isRTL, t, has, setLang, locale },
  ,
  { markSVG, morphMark },
  { OFFRES },
  { planFromUrl, utm, metaIds, trackLead, trackLeadNonQualifie, watchDemo, countVisit, abVariant },
  { mountPresentation },
  { DEV_OPEN, OPEN_TRACKS },
] = await Promise.all([
  import('./i18n.js'),
  import('./i18n/landing.js'),
  import('./brand.js'),
  import('../../data/offres.js'),
  import('./suivi.js'),
  import('./presentation.js'),
  import('../../data/sites-apps.js'),
]);

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const pad = (n, l = 2) => String(Math.max(0, Math.floor(n))).padStart(l, '0');
const FPS = 25;
const PAGE_SEC = 120; // la page entière « dure » 2:00
const tc = (sec) => {
  const f = Math.floor(sec * FPS);
  return `${pad(f / (FPS * 3600))}:${pad((f / (FPS * 60)) % 60)}:${pad((f / FPS) % 60)}:${pad(f % FPS)}`;
};

/* ------------------------------------------------------------------ */
/* Langue : le français est dans le HTML, les autres langues remplacent */
/* ------------------------------------------------------------------ */

function translateDom() {
  document.title = t('meta.title');
  $('meta[name="description"]')?.setAttribute('content', t('meta.desc'));
  if (lang === 'fr') return;
  $$('[data-i18n]').forEach((el) => has(el.dataset.i18n) && (el.textContent = t(el.dataset.i18n)));
  $$('[data-i18n-html]').forEach((el) => has(el.dataset.i18nHtml) && (el.innerHTML = t(el.dataset.i18nHtml)));
  $$('[data-i18n-attr]').forEach((el) =>
    el.dataset.i18nAttr.split(';').forEach((pair) => {
      const [attr, key] = pair.split(':').map((s) => s.trim());
      if (attr && key && has(key)) el.setAttribute(attr, t(key));
    }),
  );
}
translateDom();

// Typographie française : espace insécable avant « : ; ! ? » et dans les guillemets, pour qu'aucun
// signe ne se retrouve seul en début de ligne.
function frTypo(root) {
  if (lang !== 'fr' || !root) return;
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const v = n.nodeValue.replace(/ ([:;!?»])/g, ' $1').replace(/« /g, '« ');
    if (v !== n.nodeValue) n.nodeValue = v;
  }
}
$$('#lsw [data-lang]').forEach((b) => {
  b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
  b.addEventListener('click', () => setLang(b.dataset.lang));
});
// Vidéo de présentation du héro (avant tout le reste)
mountPresentation($('#pres'));

// Ardoise : identifiant de clip et date du jour, comme sur un vrai rush
const now = new Date();
const yymmdd = `${pad(now.getFullYear() % 100)}${pad(now.getMonth() + 1)}${pad(now.getDate())}`;
$('#clip-id').textContent = `A001_C001_${yymmdd}`;
$('#slate-date').textContent = `${pad(now.getDate())}.${pad(now.getMonth() + 1)}.${pad(now.getFullYear() % 100)}`;
$('#faq-file').textContent = `questions_${lang}.srt`;

// Couvertures des formations : chargées quand elles approchent de l'écran (sur téléphone, le chargement différé du
// navigateur les prend dès l'arrivée, en même temps que la vidéo d'entrée). La taille vient de srcset (640, 960, 1280 px).
{
  const io = new IntersectionObserver(
    (es) =>
      es.forEach((e) => {
        if (!e.isIntersecting) return;
        const img = e.target;
        io.unobserve(img);
        img.srcset = img.dataset.srcset;
        img.src = img.dataset.src;
      }),
    { rootMargin: '200px 0px' },
  );
  $$('img[data-src]').forEach((img) => io.observe(img));
}

// GSAP, ScrollTrigger (et Lenis, sur ordinateur seulement) : demandés après le premier affichage ; rien en mouvement réduit
const CDN = 'https://cdn.jsdelivr.net/npm/';
const loadScript = (src) =>
  new Promise((ok) => {
    const s = document.createElement('script');
    s.src = src;
    s.async = false; // dans l'ordre : ScrollTrigger après GSAP
    s.onload = s.onerror = ok;
    document.head.append(s);
  });

/* ------------------------------------------------------------------ */
/* Le reste de la page : après le premier affichage                    */
/* ------------------------------------------------------------------ */

const motionLibs = reduce
  ? Promise.resolve()
  : Promise.all([loadScript(`${CDN}gsap@3.15.0/dist/gsap.min.js`), loadScript(`${CDN}gsap@3.15.0/dist/ScrollTrigger.min.js`), fine && loadScript(`${CDN}lenis@1.3.26/dist/lenis.min.js`)]);
const [
  { OK: CAT_OK, TRACKS, MODULES: ALL_MODULES, allLessons, modCode, coreModulesOf, findLesson },
  { addApplication, settings },
  FAQ,
  { mountCompose },
  { mountQuiz, nonQualifiedHTML, qualifies },
  { waLink, armWhatsApp },
  { OUTILS, BUDGETS, CHECKED },
  { wilayaOptions, wilayaName },
] = await later;

/* ------------------------------------------------------------------ */
/* Données réelles du programme                                        */
/* ------------------------------------------------------------------ */

// La bienvenue (module 00) n'entre ni dans les comptes ni dans les listes de modules
const MODULES = ALL_MODULES.filter((m) => !m.intro);
const LESSONS = allLessons().filter((l) => !l.module.intro);
const byTrack = Object.fromEntries(TRACKS.map((x) => [x.id, { mods: coreModulesOf(x.id), lessons: LESSONS.filter((l) => l.module.track === x.id) }]));
const nL = (n) => t('count.lessons', { n });
const nM = (n) => t('count.modules', { n });

// Catalogue indisponible : les chiffres écrits dans la page restent
if (CAT_OK) $$('.js-count').forEach((el) => (el.textContent = nL(byTrack[el.dataset.track].lessons.length)));
// Formations ouvertes seulement (Sites & Apps : bientôt, data/sites-apps.js)
const OPEN_L = LESSONS.filter((l) => OPEN_TRACKS.includes(l.module.track));
const OPEN_M = MODULES.filter((m) => OPEN_TRACKS.includes(m.track));
if (CAT_OK) $('#coach-lessons').textContent = String(OPEN_L.length);

// Combien coûte l'IA pour commencer : les trois budgets de data/outils.js (prix relevés, en dollars par mois)
{
  const byId = Object.fromEntries(OUTILS.map((o) => [o.id, o]));
  const pk = (o) => (o && (o[lang] || o.fr)) || '';
  const usd = (n) => t('ai.usd', { n });
  $('#tix-ai-row').innerHTML = BUDGETS.map(
    (b) => `<li class="ai-c${b.max ? '' : ' is-free'}">
      <p class="burn">${esc(pk(b.title))}</p>
      <p class="ai-p">${b.max ? esc(t('ai.range', { a: usd(b.min), b: usd(b.max) })) : esc(t('ai.free'))}${b.max ? ` <small>${esc(t('ai.month'))}</small>` : ''}</p>
      <p class="ai-t">${esc(pk(b.text))}</p>
      <p class="ai-tools">${b.tools.map((id) => `<span>${esc(byId[id]?.name || id)}</span>`).join('')}</p>
    </li>`,
  ).join('');
  const [y, m] = CHECKED.split('-').map(Number);
  $('#tix-ai-note').textContent = t('ai.note', { d: new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(new Date(y, m - 1, 1)) });
}
for (const tr of TRACKS) {
  const { mods, lessons } = byTrack[tr.id];
  if (!$(`#duo-range-${tr.id}`)) continue; // formation sans panneau sur cette page
  $(`#duo-range-${tr.id}`).textContent = `${modCode(mods[0])}–${modCode(mods[mods.length - 1])}`;
  $(`#duo-pitch-${tr.id}`).textContent = tr.pitch;
  // Programme détaillé : chaque module se déplie sur la liste de ses leçons
  $(`#duo-mods-${tr.id}`).innerHTML = mods
    .map(
      (m) => `<li><details><summary><span class="c">${modCode(m)}</span><span class="t">${esc(m.title)}${m.level === 'avance' ? ` <em class="lv">${t('duo.lv')}</em>` : ''}</span><span class="n">${esc(nL(m.lessons.length))}</span><i class="pm" aria-hidden="true"></i></summary>
        <ol class="dm-ls">${m.lessons.map((l) => `<li><span class="c">${pad(l.n)}</span><span>${esc(l.title)}</span></li>`).join('')}</ol></details></li>`,
    )
    .join('');
  $(`#duo-n-${tr.id}`).textContent = [nL(lessons.length), nM(mods.length), t('duo.final')].join(' · ');
}
if (CAT_OK) $('#count-t').textContent = `${nL(OPEN_L.length)}, ${nM(OPEN_M.length)}, ${t('count.final')}`;
// Sites & Apps pas encore ouverte : « bientôt disponible », sans prix ni lien vers les tarifs
if (!DEV_OPEN && $('#duo-n-dev')) {
  $('#duo-n-dev').textContent = t('duo.soon');
  const go = $('#duo-dev .duo-go');
  if (go) go.hidden = true;
}

// Tarifs (data/offres.js) : billets et choix de formation du formulaire
const money = (n) => `${new Intl.NumberFormat(lang === 'en' ? 'en-GB' : 'fr-FR').format(n)} ${t('tix.cur')}`;
$$('.js-amt').forEach((el) => (el.textContent = money(OFFRES[el.dataset.offre])));

// Formulaire : Créative, IA ou Pack complet (Créative + IA, l'offre « both ») ; Sites & Apps grisée « bientôt »
// tant qu'elle n'est pas ouverte (data/sites-apps.js). Le champ `formation` est envoyé au serveur.
const SOLO = ['creative', 'ia', 'dev'];
const offerName = (id) => (SOLO.includes(id) ? t(`track.${id}`) : id === 'both' ? `${t('f.full')} (${t('f.full.x')})` : t('f.track.a'));
const fForm = $('#form');
// Wilaya (obligatoire) : les 58, numéro et nom dans la langue de la page (data/wilayas.js)
$('select[name="wilaya"]', fForm).insertAdjacentHTML('beforeend', wilayaOptions(lang).map((o) => `<option value="${o.value}">${esc(o.label)}</option>`).join(''));
// Une formule choisie ailleurs (tarifs, ?plan=) : l'ancien pack à trois formations devient le Pack complet (Créative + IA)
const pickOffer = (id) => {
  const v = id === 'all' && !DEV_OPEN ? 'both' : id;
  const r = $(`input[name="formation"][value="${v}"]`, fForm);
  if (r && !r.disabled) r.checked = true;
};
$$('[data-pick]').forEach((a) => a.addEventListener('click', () => pickOffer(a.dataset.pick)));
// ?plan=creative|ia|sites|pack2|pack3 (lien d'une publicité) : la formule est présélectionnée ; sans paramètre, rien ne change
{
  const plan = planFromUrl();
  if (plan) pickOffer(plan);
}
// Pixel Meta : ViewContent quand on ouvre la leçon démo de la page ou le compte démo
watchDemo({ lesson: 'a[href="#lecon"], #lv-play' });
// Tarifs : « compose ta formule » (assets/js/compose.js). Les trois formations sont cochées au départ (pack complet) ;
// le bouton du ticket choisit la formule dans le formulaire, puis la page descend jusqu'à l'inscription.
mountCompose($('#compose'), {
  theme: 'cut',
  prices: OFFRES,
  lessons: Object.fromEntries(SOLO.map((c) => [c, byTrack[c]?.lessons.length ?? 0])),
  mods: Object.fromEntries(SOLO.map((c) => [c, byTrack[c]?.mods.length ?? 0])),
  // les formations cochées au départ : les formations ouvertes (data/sites-apps.js)
  initial: OPEN_TRACKS,
  one: 'creative',
  cohort: settings().cohort,
  onPick: pickOffer,
});
frTypo(document.body);

// Parcours : les modules de chaque partie, le dernier module (projet final) à part
const LAST = MODULES[MODULES.length - 1];
$$('[data-chips]').forEach((ul) => {
  if (!CAT_OK) return;
  const k = ul.dataset.chips;
  const list = k === 'final' ? [LAST] : MODULES.filter((m) => m.part === k && m !== LAST);
  ul.innerHTML = list.map((m) => `<li data-track="${m.track}" title="${esc(m.title)}">${modCode(m)}</li>`).join('');
});

// Questions : liste gérée par l'équipe (data/faq.json, page « Questions fréquentes » de l'espace équipe).
// Les questions cochées « page d'accueil » remplacent la liste écrite dans le HTML.
const srtTime = (s) => {
  const ms = Math.round(s * 1000);
  return `00:${pad(Math.floor(ms / 60000))}:${pad(Math.floor(ms / 1000) % 60)},${String(ms % 1000).padStart(3, '0')}`;
};
FAQ.ready().then(() => {
  const items = FAQ.list().filter((x) => x.landing);
  if (!items.length) return;
  let at = 1;
  $('#srt').innerHTML = items
    .map((x, i) => {
      const q = FAQ.pickLang(x.q, lang);
      const a = FAQ.pickLang(x.a, lang)
        .split(/\n\s*\n/)
        .map((p) => `<p>${esc(p.trim()).replace(/\n/g, '<br>')}</p>`)
        .join('');
      const end = at + Math.max(2.6, q.length * 0.07);
      const tc = `${srtTime(at)} --&gt; ${srtTime(end)}`;
      at = end + 0.2;
      return `<details><summary><span class="srt-i" aria-hidden="true"><b>${i + 1}</b><span>${tc}</span></span><span>${esc(q)}</span></summary>${a}</details>`;
    })
    .join('');
  frTypo($('#srt'));
});

/* ------------------------------------------------------------------ */
/* Défilement : Lenis sur pointeur fin, ancres, timecode et plans      */
/* ------------------------------------------------------------------ */

let lenis = null;
const navH = () => $('#nav').getBoundingClientRect().height;
function goTo(target) {
  const el = typeof target === 'string' ? $(target) : target;
  if (!el) return;
  if (lenis) lenis.scrollTo(el, { offset: el.id === 'top' ? 0 : -navH() + 1, duration: 1.1 });
  else el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const id = a.getAttribute('href');
  if (id.length < 2 || !$(id)) return;
  e.preventDefault();
  goTo(id);
  history.replaceState(null, '', id);
});

// Plans visibles seulement (une section masquée avec hidden ne compte pas), numérotés dans l'ordre
const SECTIONS = $$('[data-plan]').filter((s) => !s.hidden);
SECTIONS.forEach((s, i) => (s.dataset.plan = String(i + 1).padStart(2, '0')));
const nav = $('#nav');
const tcBox = $('#tc');
const dock = $('#dock');
const join = $('#inscription');
const links = $$('.nav-links a');
let lastPlan = '';
function onScroll() {
  const y = scrollY;
  const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const time = tc((y / max) * PAGE_SEC);
  $('#tc-time').textContent = time;
  $('#dock-time').textContent = time;
  // Ton du bandeau : le plan qui passe sous lui
  const probe = navH() + 1;
  const mid = innerHeight * 0.45;
  let under = SECTIONS[0];
  let cur = SECTIONS[0];
  for (const s of SECTIONS) {
    const r = s.getBoundingClientRect();
    if (r.top <= probe && r.bottom > probe) under = s;
    if (r.top <= mid && r.bottom > mid) cur = s;
  }
  const ton = under.dataset.ton === 'duo' ? 'encre' : under.dataset.ton;
  if (nav.dataset.ton !== ton) nav.dataset.ton = ton;
  if (cur.dataset.plan !== lastPlan) {
    lastPlan = cur.dataset.plan;
    const name = t(cur.dataset.name);
    $('#tc-n').textContent = lastPlan;
    $('#tc-name').textContent = name;
    $('#dock-n').textContent = `${t('plan.word')} ${lastPlan}`;
    links.forEach((a) => a.classList.toggle('is-on', cur.id && a.getAttribute('href') === `#${cur.id}`));
  }
  const jr = join.getBoundingClientRect();
  const inJoin = jr.top < innerHeight * 0.75 && jr.bottom > innerHeight * 0.25;
  tcBox.classList.toggle('is-off', inJoin);
  dock.classList.toggle('is-off', inJoin || typing);
}
let typing = false;
document.addEventListener('focusin', (e) => {
  typing = !!e.target.closest('input, textarea, select');
  onScroll();
});
document.addEventListener('focusout', () => {
  typing = false;
  setTimeout(onScroll, 50);
});
let ticking = false;
addEventListener(
  'scroll',
  () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      onScroll();
    });
  },
  { passive: true },
);
addEventListener('resize', onScroll);
onScroll();

/* ------------------------------------------------------------------ */
/* Le clap                                                             */
/* ------------------------------------------------------------------ */

// Son du clap : synthétisé (bruit filtré + coup sourd), joué seulement après un clic.
let actx = null;
function armSound() {
  try {
    actx ||= new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === 'suspended') actx.resume();
  } catch {
    actx = null;
  }
}
function clapSound() {
  if (!actx) return;
  try {
    const t0 = actx.currentTime;
    const sr = actx.sampleRate;
    const buf = actx.createBuffer(1, Math.floor(sr * 0.22), sr);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sr * 0.016));
    const crack = actx.createBufferSource();
    crack.buffer = buf;
    const bp = actx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 2400;
    bp.Q.value = 0.8;
    const cg = actx.createGain();
    cg.gain.value = 0.55;
    crack.connect(bp).connect(cg).connect(actx.destination);
    const knock = actx.createOscillator();
    knock.frequency.setValueAtTime(210, t0);
    knock.frequency.exponentialRampToValueAtTime(70, t0 + 0.09);
    const kg = actx.createGain();
    kg.gain.setValueAtTime(0.4, t0);
    kg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.11);
    knock.connect(kg).connect(actx.destination);
    crack.start(t0);
    knock.start(t0);
    knock.stop(t0 + 0.12);
  } catch {}
}

// Contact des claquettes : secousse, éclair de synchro, poussière de craie
function impact(slate, sound) {
  const g = window.gsap;
  if (sound) clapSound();
  g.fromTo(
    slate,
    { x: 0, y: 0, rotation: 0 },
    {
      keyframes: [
        { x: -3, y: 2, rotation: -0.35, duration: 0.03 },
        { x: 2.4, y: -1, rotation: 0.22, duration: 0.03 },
        { x: -1, y: 0.5, rotation: -0.08, duration: 0.03 },
        { x: 0, y: 0, rotation: 0, duration: 0.06 },
      ],
      clearProps: 'transform',
    },
  );
  const sec = slate.closest('.sh');
  let fl = $('.sync-flash', sec);
  if (!fl) {
    fl = document.createElement('div');
    fl.className = 'sync-flash';
    fl.setAttribute('aria-hidden', 'true');
    sec.prepend(fl);
  }
  const r = slate.getBoundingClientRect();
  const rs = sec.getBoundingClientRect();
  fl.style.setProperty('--fx', `${(((r.left + r.width / 2 - rs.left) / rs.width) * 100).toFixed(1)}%`);
  g.fromTo(fl, { opacity: 0.42 }, { opacity: 0, duration: 0.32, ease: 'power2.out' });
  const sticks = $('.sticks', slate);
  const w = sticks.offsetWidth;
  const y = $('.clapper', sticks).offsetHeight;
  for (let i = 0; i < 18; i++) {
    const p = document.createElement('i');
    p.className = 'dust';
    sticks.appendChild(p);
    const x0 = w * (0.12 + Math.random() * 0.84);
    const s = 0.5 + Math.random() * 1.3;
    g.set(p, { x: x0, y, scale: s, opacity: 0.85 });
    g.to(p, { x: x0 + (Math.random() - 0.5) * 90, y: y - 20 - Math.random() * 60, duration: 0.35 + Math.random() * 0.25, ease: 'power2.out' });
    g.to(p, { y: `+=${18 + Math.random() * 30}`, opacity: 0, scale: s * 0.4, duration: 0.5, delay: 0.3, ease: 'power1.in', onComplete: () => p.remove() });
  }
}

function clap(slate, clapper, { onShut, sound = false } = {}) {
  const g = window.gsap;
  if (!g || reduce) {
    clapper.style.setProperty('--open', '0deg');
    if (sound) clapSound();
    onShut?.();
    return;
  }
  g.killTweensOf(clapper);
  const tl = g.timeline();
  // ouverture (élan), claquement, petit rebond
  tl.to(clapper, { '--open': '-28deg', duration: 0.22, ease: 'power2.out' })
    .to(clapper, { '--open': '0deg', duration: 0.075, ease: 'power4.in' })
    .add(() => {
      impact(slate, sound);
      onShut?.();
    })
    .to(clapper, { '--open': '-2.4deg', duration: 0.05, ease: 'power1.out' })
    .to(clapper, { '--open': '0deg', duration: 0.08, ease: 'power2.in' });
  return tl;
}
const slate = $('#slate');
const clapper = $('#clapper');
let take = 1;
$('#slate-hit').addEventListener('click', () => {
  armSound();
  clap(slate, clapper, {
    sound: true,
    onShut: () => {
      take += 1;
      $('#take').textContent = pad(take);
    },
  });
});
// Au survol, les claquettes s'entrouvrent ; le reflet de l'acrylique suit la souris
if (fine && !reduce) {
  const hit = $('#slate-hit');
  hit.addEventListener('pointerenter', () => window.gsap?.to(clapper, { '--open': '-9deg', duration: 0.25, ease: 'power2.out' }));
  hit.addEventListener('pointerleave', () => window.gsap?.to(clapper, { '--open': '0deg', duration: 0.2, ease: 'power2.in' }));
  let raf = 0;
  $$('.slate').forEach((sl) =>
    sl.addEventListener('pointermove', (e) => {
      if (raf) return;
      raf = requestAnimationFrame(() => {
        raf = 0;
        const body = $('.slate-body', sl);
        const r = body.getBoundingClientRect();
        body.style.setProperty('--mx', `${(((e.clientX - r.left) / r.width) * 100).toFixed(1)}%`);
        body.style.setProperty('--my', `${(((e.clientY - r.top) / r.height) * 100).toFixed(1)}%`);
      });
    }),
  );
}

/* ------------------------------------------------------------------ */
/* Titres en « jump cut » : les mots apparaissent par morceaux de 4 images */
/* ------------------------------------------------------------------ */

function splitWords(el) {
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const nodes = [];
  while (walk.nextNode()) if (!walk.currentNode.parentElement.closest('.um')) nodes.push(walk.currentNode);
  const words = [];
  nodes.forEach((n) => {
    const parts = n.textContent.split(/(\s+)/);
    const frag = document.createDocumentFragment();
    parts.forEach((p) => {
      if (!p) return;
      if (/^\s+$/.test(p)) frag.appendChild(document.createTextNode(p));
      else {
        const s = document.createElement('span');
        s.className = 'jw';
        s.textContent = p;
        frag.appendChild(s);
        words.push(s);
      }
    });
    n.replaceWith(frag);
  });
  return words;
}

/* ------------------------------------------------------------------ */
/* Le titre « dérushé » : les hésitations sont barrées puis coupées    */
/* ------------------------------------------------------------------ */

function derush(h, g) {
  const ums = $$('.um', h);
  if (!ums.length) return;
  h.classList.add('is-on');
  ums.forEach((u) => u.style.setProperty('--w', `${u.scrollWidth + 2}px`));
  const tl = g.timeline({ paused: true });
  ums.forEach((u, i) => tl.to(u, { '--strike': 1, duration: 0.16, ease: 'steps(4)' }, 0.5 + i * 0.08));
  tl.to(ums, { maxWidth: 0, duration: 0.08, ease: 'steps(2)' }, '+=0.32').add(() => {
    ums.forEach((u) => u.remove());
    h.classList.remove('is-on');
    h.normalize();
  });
  return tl;
}

/* ------------------------------------------------------------------ */
/* La leçon : vidéo, pistes et tête de lecture                         */
/* ------------------------------------------------------------------ */

const f1 = findLesson('m1-l1');
const L1 = f1?.lesson;
const LDUR = L1 ? L1.scenes.reduce((s, sc) => s + (sc.d || 4), 0) : 52;
$('#lv-title').textContent = `M01 · L01 — ${has('lecon.title') ? t('lecon.title') : L1?.title || ''}`;
(function buildTimeline() {
  const ruler = $('#tl-ruler');
  let r = '';
  for (let s = 0; s <= 120; s += 5) r += `<i class="${s % 30 === 0 ? 'is-major' : ''}" style="left:${(s / 120) * 100}%"></i>`;
  for (const s of [0, 30, 60, 90, 120]) r += `<span style="left:${(s / 120) * 100}%">${Math.floor(s / 60)}:${pad(s % 60)}</span>`;
  ruler.innerHTML = r;
  const names = t('lecon.sc').split('|');
  let at = 0;
  $('#tl-clips').innerHTML = (L1?.scenes || [])
    .map((sc, i) => {
      const d = sc.d || 4;
      const html = `<span class="tl-clip" data-i="${i}" style="left:${(at / 120) * 100}%;width:${(d / 120) * 100}%">${esc(names[i] || sc.type)}</span>`;
      at += d;
      return html;
    })
    .join('');
})();

// Forme d'onde : calculée sur la vraie voix off de la leçon (repli : rien)
async function drawWave() {
  const box = $('#tl-wave');
  if (box.dataset.done) return;
  box.dataset.done = '1';
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC || !L1?.audio) return;
    const buf = await (await fetch(L1.audio)).arrayBuffer();
    const ac = new AC();
    const audio = await ac.decodeAudioData(buf);
    ac.close?.();
    const data = audio.getChannelData(0);
    const bars = Math.round((audio.duration / 120) * 280);
    const step = Math.floor(data.length / bars);
    const peaks = [];
    for (let b = 0; b < bars; b++) {
      let sum = 0;
      for (let k = b * step; k < (b + 1) * step; k += 16) sum += data[k] * data[k];
      peaks.push(Math.sqrt(sum / (step / 16)));
    }
    const top = Math.max(...peaks) || 1;
    box.innerHTML = peaks.map((p, b) => `<i style="left:${((b * (audio.duration / bars)) / 120) * 100}%;height:${Math.max(6, (p / top) * 100).toFixed(1)}%"></i>`).join('');
  } catch {}
}

const viewer = $('#viewer');
const video = $('#lv');
const head = $('#tl-head');
const clips = $$('.tl-clip');
const soundBtn = $('#lv-sound');
function syncHead() {
  const ct = video.currentTime || 0;
  $('#lv-tc').textContent = tc(ct);
  const w = $('#tl-clips').getBoundingClientRect().width;
  head.style.setProperty('--x', `${(Math.min(ct, 120) / 120) * w}px`);
  let at = 0;
  const cur = (L1?.scenes || []).findIndex((sc) => {
    at += sc.d || 4;
    return ct < at;
  });
  clips.forEach((c, i) => c.classList.toggle('is-on', i === cur));
}
let raf = 0;
const loop = () => {
  syncHead();
  if (!video.paused) raf = requestAnimationFrame(loop);
};
video.addEventListener('play', () => {
  viewer.classList.add('is-playing');
  cancelAnimationFrame(raf);
  raf = requestAnimationFrame(loop);
});
video.addEventListener('pause', () => cancelAnimationFrame(raf));
video.addEventListener('seeked', syncHead);
$('#lv-play').addEventListener('click', () => {
  video.play().catch(() => {});
  drawWave();
});
function setSound(on) {
  video.muted = !on;
  soundBtn.setAttribute('aria-pressed', String(on));
  $('#lv-sound-t').textContent = t(on ? 'lecon.mute' : 'lecon.sound');
}
soundBtn.addEventListener('click', () => {
  const on = video.muted;
  setSound(on);
  if (on && video.paused) video.play().catch(() => {});
  drawWave();
});
addEventListener('resize', syncHead);
// Image d'aperçu de la leçon : quand la vidéo approche de l'écran (la version 960 px, sauf sur un écran très fin)
new IntersectionObserver(
  ([e], io) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    video.poster = viewer.clientWidth * (devicePixelRatio || 1) > 1100 ? video.dataset.poster : video.dataset.posterS;
  },
  { rootMargin: '1200px 0px' },
).observe(viewer);
// Lecture automatique sans le son, seulement sur ordinateur et quand la vidéo est visible
const saveData = navigator.connection?.saveData;
new IntersectionObserver(
  ([e]) => {
    if (e.isIntersecting) {
      drawWave();
      if (fine && !reduce && !saveData) video.play().catch(() => {});
    } else if (!video.paused) video.pause();
  },
  { threshold: 0.5 },
).observe(viewer);

// Le mini-quiz
$$('#mq button').forEach((b) =>
  b.addEventListener('click', () => {
    const all = $$('#mq button');
    all.forEach((x) => (x.disabled = true));
    b.classList.add(b.dataset.ok === '1' ? 'ok' : 'ko');
    all.find((x) => x.dataset.ok === '1').classList.add('ok');
  }),
);

/* ------------------------------------------------------------------ */
/* Casting : « C'est moi » ouvre le questionnaire, ce profil pré-surligné */
/* ------------------------------------------------------------------ */

$$('.role-me').forEach((b) =>
  b.addEventListener('click', () => {
    $$('.role-me').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    goTo('#inscription');
    if (!quiz.answers()) quiz.open({ pre: { q_activite: b.dataset.profil } });
  }),
);

/* ------------------------------------------------------------------ */
/* Hooked Lab : le monogramme passe de Lab à Academy                    */
/* ------------------------------------------------------------------ */

$('#lab-mark').innerHTML = markSVG({ lab: true, solid: '#0f0f0d' });
$('#done-mark').innerHTML = markSVG({ solid: '#0f0f0d' });

/* ------------------------------------------------------------------ */
/* Inscription : l'ardoise-formulaire en trois prises                  */
/* ------------------------------------------------------------------ */

const form = $('#form');
const steps = $$('.fs', form);
const next = $('#form-next');
const prev = $('#form-prev');
const err = $('#form-err');
let stepI = 0;
// Questionnaire de 4 écrans avant le formulaire (assets/js/quiz.js) : les champs s'affichent une fois les réponses données
const quiz = mountQuiz({
  form,
  hide: [steps[0], $('.form-nav', form)],
  onDone: () => {
    goTo(form);
    if (fine) setTimeout(() => $('input', steps[0])?.focus({ preventScroll: true }), 700);
  },
});
function showStep(i, focus = false) {
  stepI = i;
  steps.forEach((s, k) => s.classList.toggle('is-on', k === i));
  prev.hidden = i === 0;
  next.textContent = t(i === steps.length - 1 ? 'f.send' : 'f.next');
  $('#f-step').textContent = String(i + 1);
  err.textContent = '';
  if (focus) $('input, select, textarea', steps[i])?.focus({ preventScroll: true });
  const g = window.gsap;
  if (g && !reduce && focus) g.fromTo(steps[i], { clipPath: isRTL ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0%)', duration: 0.12, ease: 'steps(3)', clearProps: 'clipPath' });
}
function validStep(i) {
  for (const f of $$('input, select, textarea', steps[i])) {
    f.classList.remove('is-bad');
    if (!f.checkValidity()) {
      f.classList.add('is-bad');
      f.focus();
      // Boutons radio (formule) : le nom du groupe, pas celui de la première option
      const group = f.type === 'radio' && document.getElementById(f.closest('[aria-labelledby]')?.getAttribute('aria-labelledby') || '');
      const name = (group || f.closest('label')?.querySelector('span'))?.textContent?.replace(/\(.*\)/, '').replace(/·.*$/, '').trim();
      err.textContent = f.type === 'checkbox' ? t('f.err.check') : t('f.err.field', { name });
      return false;
    }
  }
  return true;
}
next.addEventListener('click', () => {
  if (!validStep(stepI)) return;
  if (stepI < steps.length - 1) return showStep(stepI + 1, true);
  if (next.disabled) return;
  // Sans les 4 réponses (ne devrait pas arriver : le formulaire reste verrouillé), le questionnaire d'abord
  const q = quiz.answers();
  if (!q) return quiz.open();
  const data = Object.fromEntries(new FormData(form).entries());
  data.lang = lang;
  next.disabled = true;
  next.setAttribute('aria-busy', 'true');
  // Les UTM de la session, les identifiants Meta et les réponses partent avec la demande ; le profil est la réponse à la
  // question 1. Pixel seulement après la réponse OK du serveur : Lead si qualifiée (avec l'event_id du Lead que le
  // serveur envoie aussi à l'API Conversions), LeadNonQualifie sinon
  addApplication({ ...data, ...q, profil: q.q_activite, ...utm(), ...metaIds(), ab: abVariant('a') })
    .then((r) => {
      quiz.finish();
      if (r?.qualifiee ?? qualifies(q)) {
        trackLead(data.formation, r?.event_id);
        sent(data, r?.id);
      } else {
        trackLeadNonQualifie();
        sentNQ();
      }
    })
    .catch((e) => {
      // Serveur injoignable ou trop d'envois : l'inscription part sur WhatsApp, rien n'est perdu
      const wa = settings().whatsapp;
      const msg = t('f.err.waMsg', { name: data.name || '', phone: data.phone || '', pack: offerName(data.formation) });
      err.innerHTML = `${esc(t(e?.status === 429 ? 'f.err.rate' : 'f.err.send'))} <a href="https://wa.me/${wa}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${esc(t('f.err.wa'))}</a>`;
    })
    .finally(() => {
      next.disabled = false;
      next.removeAttribute('aria-busy');
    });
});
// Après l'envoi : écran « dernière étape », confirmer sur WhatsApp avec un message déjà écrit (nom, wilaya, formule) ;
// ouverture automatique 4 s après l'affichage (assets/js/confirmer.js)
function sent(data, appId) {
  const name = String(data.name || '').trim();
  const first = name.split(/\s+/)[0] || '';
  const formule = offerName(data.formation);
  $('#done-t').textContent = first ? t('f.done.t', { name: first }) : t('f.done.t0');
  $('#done-x').textContent = t('f.done.x', { formule });
  const wa = $('#done-wa');
  wa.href = waLink(t('f.done.waMsg', { name, wilaya: wilayaName(data.wilaya, lang), formule }));
  const start = armWhatsApp(wa, { formation: data.formation, appId });
  const done = $('#form-done');
  armSound();
  clap($('#fslate'), $('#fclapper'), {
    sound: true,
    onShut: () => {
      form.classList.add('is-done');
      done.hidden = false;
      done.focus();
      start();
    },
  });
}
// Inscription non qualifiée : merci, « Voir une leçon » et WhatsApp (pas de confirmation automatique)
function sentNQ() {
  const nq = $('#form-nq');
  nq.innerHTML = nonQualifiedHTML({ lesson: '#lecon' });
  armSound();
  clap($('#fslate'), $('#fclapper'), {
    sound: true,
    onShut: () => {
      form.classList.add('is-done');
      nq.hidden = false;
      nq.focus();
    },
  });
}
prev.addEventListener('click', () => showStep(Math.max(0, stepI - 1), true));
form.addEventListener('submit', (e) => {
  e.preventDefault();
  next.click();
});
form.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && e.target.tagName !== 'BUTTON') {
    e.preventDefault();
    next.click();
  }
});
showStep(0);

/* ------------------------------------------------------------------ */
/* Ajustements typographiques : le grand mot remplit son panneau       */
/* ------------------------------------------------------------------ */

function fitBig() {
  $$('.duo-big').forEach((el) => {
    el.style.removeProperty('--fit');
    const box = el.parentElement.getBoundingClientRect().width;
    const w = el.scrollWidth;
    const fs = parseFloat(getComputedStyle(el).fontSize);
    if (w > box) el.style.setProperty('--fit', `${Math.floor((fs * box) / w) - 1}px`);
  });
}

/* ------------------------------------------------------------------ */
/* Animations (GSAP + ScrollTrigger + Lenis)                           */
/* ------------------------------------------------------------------ */

function animate() {
  const g = window.gsap;
  const ST = window.ScrollTrigger;
  if (!g || !ST || reduce) {
    $('#rails').style.setProperty('--prog', 1);
    $$('.st').forEach((s) => s.classList.add('is-on'));
    $('#lab-mark .ha-leg') && $$('#lab-mark .ha-leg').forEach((l, i) => l.setAttribute('d', ['M19.4 29.2 24 18.8', 'M28.6 29.2 24 18.8'][i]));
    return;
  }
  g.registerPlugin(ST);

  if (fine && window.Lenis) {
    lenis = new window.Lenis({ lerp: 0.1 });
    lenis.on('scroll', ST.update);
    g.ticker.add((time) => lenis.raf(time * 1000));
    g.ticker.lagSmoothing(0);
  }

  // Ouverture : le clap se ferme à 0,6 s, le timecode démarre
  g.set(clapper, { '--open': '-16deg' });
  g.delayedCall(0.6, () => clap(slate, clapper));

  // Titres en jump cut
  $$('.h2:not(.derush)').forEach((h) => {
    const words = splitWords(h);
    if (!words.length) return;
    g.set(words, { visibility: 'hidden' });
    ST.create({
      trigger: h,
      start: 'top 85%',
      once: true,
      onEnter: () => {
        const tl = g.timeline();
        // par morceaux de 4 images (160 ms), deux mots à la fois
        for (let i = 0; i < words.length; i += 2) tl.set(words.slice(i, i + 2), { visibility: 'visible' }, (i / 2) * 0.16);
      },
    });
  });

  // Titre dérushé
  const dh = $('.derush');
  const dtl = derush(dh, g);
  if (dtl) ST.create({ trigger: dh, start: 'top 70%', once: true, onEnter: () => dtl.play() });

  // Moniteur : les anneaux se remplissent par images
  const mock = $('.mock');
  mock.style.setProperty('--on', 0);
  ST.create({ trigger: mock, start: 'top 75%', once: true, onEnter: () => mock.style.setProperty('--on', 1) });

  // Travelling : le chariot avance avec le défilement
  const rails = $('#rails');
  const sts = $$('.st');
  ST.create({
    trigger: rails,
    start: 'top 70%',
    end: 'bottom 55%',
    scrub: true,
    onUpdate: (st) => {
      const p = st.progress;
      rails.style.setProperty('--prog', p.toFixed(4));
      sts.forEach((s, i) => s.classList.toggle('is-on', p >= i / (sts.length - 1) - 0.02));
    },
  });

  // Hooked Lab : morph du monogramme, en 6 images
  const svg = $('#lab-mark svg');
  ST.create({ trigger: '#hooked-lab', start: 'top 60%', once: true, onEnter: () => morphMark(svg, g, { duration: 0.24, ease: 'steps(6)' }) });

  // Tarifs : les formules et les formations entrent par images (le ticket a sa propre entrée, compose.js)
  const cps = $$('#compose .cp-pre, #compose .cp-c');
  g.set(cps, { clipPath: 'inset(0 0 100% 0)' });
  ST.create({ trigger: '#compose', start: 'top 80%', once: true, onEnter: () => g.to(cps, { clipPath: 'inset(0 0 0% 0)', duration: 0.24, ease: 'steps(6)', stagger: 0.08, clearProps: 'clipPath' }) });

  // Coupe : chaque plan « tombe » en une image (aucun fondu)
  addEventListener('load', () => ST.refresh());
}

// Assistant (bot) : les questions des visiteurs, avec les réponses de la FAQ de l'équipe et les tarifs
async function bot() {
  const { mountAssistant } = await import('./assistant.js');
  let wa = '';
  try {
    wa = String(settings().whatsapp || '').replace(/\D/g, '');
  } catch {}
  const go = (href, k) => ({ href, label: t(k) });
  mountAssistant({
    whatsapp: wa,
    faqHref: '#faq',
    filter: (e) => e.landing,
    links: {
      _prix: go('#tarifs', 'bot.l.tarifs'),
      paiement: go('#inscription', 'bot.l.signup'),
      acces: go('#tarifs', 'bot.l.tarifs'),
      deux: go('#formations', 'bot.l.courses'),
      debutant: go('#inscription', 'bot.l.signup'),
    },
  });
}

// Formation Sites & Apps : le site se construit pendant qu'on lit le panneau (sauts, comme le reste de la page)
async function siteBuild() {
  const el = $('#dvb');
  if (!el) return;
  const { mountSiteBuild } = await import('./site-build.js');
  const ok = window.gsap && window.ScrollTrigger && !reduce;
  mountSiteBuild(el, { gsap: ok && window.gsap, ScrollTrigger: ok && window.ScrollTrigger, reduce, cut: true, start: 'top 70%', end: 'bottom bottom' });
}

const start = async () => {
  fitBig();
  const ro = new ResizeObserver(fitBig);
  ro.observe($('#formations'));
  if ($('#formation-dev')) ro.observe($('#formation-dev'));
  await motionLibs;
  animate();
  await siteBuild();
  onScroll();
  bot();
};
if (document.fonts?.ready) document.fonts.ready.then(start);
else start();
import('./pwa.js').then(({ initPWA }) => initPWA('sw.js'));
// Test A/B des landings : un visiteur par page (page « a », ou « B » dans la répartition 50/50 ; /ia/ compte « ia »)
countVisit('a');

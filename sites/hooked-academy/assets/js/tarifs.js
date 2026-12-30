// Hooked Academy — section prix de la landing (thème « cut ») et de /ia/ (thème « glass ») : trois cartes.
//
// Décembre 2026, 5e version : le configurateur « compose ta formule » demandait de cocher, décocher et comparer ;
// trop de décisions pour un débutant. Ici, une carte = un choix = un bouton.
// - Le pack (Créative + IA) au centre, mis en avant : effet de centre, effet de compromis, contraste (von Restorff).
// - Prix de référence réel : la somme des formations vendues séparément, barrée, puis « Tu économises … ».
// - Peu de mots : à qui ça sert, le prix, trois points, un bouton.
// - Les trois cartes ont la même liste : seul le nombre de leçons change. Le générateur de prompts, les ateliers et
//   les ressources sont dans toutes les formules (le studio de prompts est ouvert à tout élève) ; aucune carte ne doit
//   laisser croire qu'un avantage est réservé au pack.
// - Moins de douleur de payer : « 0 DA aujourd'hui · paiement à la livraison » sous le bouton du pack.
// Aucun faux avis, faux chiffre ni faux compte à rebours. Sources et choix : formations/tarifs/README.md.
// Mouvement : les cartes entrent une à une au défilement ; sur le pack, le prix séparé se barre et le prix descend
// jusqu'au prix du pack, puis l'économie apparaît. Rien ne bouge en « mouvement réduit ».
// Sites & Apps : une ligne « bientôt disponible » tant qu'elle est fermée ; ouverte, elle devient une carte et le pack
// passe aux trois formations (data/sites-apps.js).
import { add, t, lang, pl } from './i18n.js';
import { DEV_OPEN, OPEN_TRACKS } from '../../data/sites-apps.js';

add({
  fr: {
    'tf.k.pack2': 'Les deux formations',
    'tf.k.pack3': 'Les trois formations',
    'tf.k.one': 'Une formation',
    'tf.best': 'Meilleure offre',
    'tf.n.pack': 'Pack complet',
    'tf.x.both': 'Créative + IA',
    'tf.x.all': 'Créative + IA + Sites & Apps',
    'tf.p.both': 'Les deux formations, dans l’ordre conseillé : la créative d’abord, l’IA ensuite.',
    'tf.p.all': 'Faire la pub, la produire avec l’IA, puis livrer le site ou l’application qui vend.',
    'tf.n.creative': 'Formation Créative',
    'tf.n.ia': 'Formation IA',
    'tf.n.dev': 'Formation Sites & Apps',
    'tf.p.creative': 'Écrire, tourner et monter des pubs qui vendent.',
    'tf.p.ia': 'Produire images, vidéos et UGC avec l’IA, puis les vendre.',
    'tf.p.dev': 'Créer, sécuriser et vendre des sites et des applications.',
    'tf.cur': 'DA',
    'tf.was': 'Séparément',
    'tf.save': 'Tu économises {p}',
    'tf.once': 'Paiement unique · accès 1 an',
    'tf.l.all': pl('fr', { one: '{n} leçon de 2 min, en darija', other: '{n} leçons de 2 min, en darija' }),
    'tf.l.gen': 'Générateur de prompts inclus',
    'tf.l.res': 'Ateliers, PDF et ressources',
    'tf.go.pack': 'Commander le pack',
    'tf.go.creative': 'Commander la Créative',
    'tf.go.ia': 'Commander l’IA',
    'tf.go.dev': 'Commander Sites & Apps',
    'tf.sub': '0 DA aujourd’hui · paiement à la livraison',
    'tf.soon': 'Formation Sites & Apps : bientôt disponible',
    'tf.cohort': 'Inscriptions ouvertes · {c}',
    'tf.next': 'Tu commences quand tu veux',
    'tf.sr.pack': '{o} : {p} au lieu de {q}, tu économises {s}.',
  },
  en: {
    'tf.k.pack2': 'Both courses',
    'tf.k.pack3': 'All three courses',
    'tf.k.one': 'One course',
    'tf.best': 'Best value',
    'tf.n.pack': 'Complete Pack',
    'tf.x.both': 'Creative + AI',
    'tf.x.all': 'Creative + AI + Sites & Apps',
    'tf.p.both': 'Both courses, in the recommended order: creative first, then AI.',
    'tf.p.all': 'Make the ad, produce it with AI, then deliver the website or app that sells.',
    'tf.n.creative': 'Creative Course',
    'tf.n.ia': 'AI Course',
    'tf.n.dev': 'Sites & Apps Course',
    'tf.p.creative': 'Write, shoot and edit ads that sell.',
    'tf.p.ia': 'Produce images, videos and UGC with AI, then sell them.',
    'tf.p.dev': 'Build, secure and sell websites and apps.',
    'tf.cur': 'DZD',
    'tf.was': 'Separately',
    'tf.save': 'You save {p}',
    'tf.once': 'One payment · 1-year access',
    'tf.l.all': pl('en', { one: '{n} 2-min lesson, in Darija', other: '{n} 2-min lessons, in Darija' }),
    'tf.l.gen': 'Prompt generator included',
    'tf.l.res': 'Workshops, PDFs and resources',
    'tf.go.pack': 'Order the pack',
    'tf.go.creative': 'Order Creative',
    'tf.go.ia': 'Order AI',
    'tf.go.dev': 'Order Sites & Apps',
    'tf.sub': '0 DZD today · cash on delivery',
    'tf.soon': 'Sites & Apps Course: coming soon',
    'tf.cohort': 'Sign-ups open · {c}',
    'tf.next': 'Start whenever you like',
    'tf.sr.pack': '{o}: {p} instead of {q}, you save {s}.',
  },
  ar: {
    'tf.k.pack2': 'التكوينان معًا',
    'tf.k.pack3': 'التكوينات الثلاثة',
    'tf.k.one': 'تكوين واحد',
    'tf.best': 'أفضل عرض',
    'tf.n.pack': 'الباقة الكاملة',
    'tf.x.both': 'الكرياتيف + الذكاء الاصطناعي',
    'tf.x.all': 'الكرياتيف + الذكاء الاصطناعي + المواقع والتطبيقات',
    'tf.p.both': 'التكوينان بالترتيب المنصوح به: الكرياتيف أولًا، ثم الذكاء الاصطناعي.',
    'tf.p.all': 'اصنع الإعلان، وأنتجه بالذكاء الاصطناعي، ثم سلّم الموقع أو التطبيق الذي يبيع.',
    'tf.n.creative': 'تكوين الكرياتيف',
    'tf.n.ia': 'تكوين الذكاء الاصطناعي',
    'tf.n.dev': 'تكوين المواقع والتطبيقات',
    'tf.p.creative': 'كتابة وتصوير ومونتاج إعلانات تبيع.',
    'tf.p.ia': 'أنتج الصور والفيديوهات وUGC بالذكاء الاصطناعي، ثم بِعها.',
    'tf.p.dev': 'اصنع المواقع والتطبيقات واحمها وبِعها.',
    'tf.cur': 'دج',
    'tf.was': 'منفصلًا',
    'tf.save': 'توفّر {p}',
    'tf.once': 'دفعة واحدة · وصول لمدة سنة',
    'tf.l.all': pl('ar', { zero: 'لا دروس', one: 'درس واحد من دقيقتين بالدارجة', two: 'درسان من دقيقتين بالدارجة', few: '{n} دروس من دقيقتين بالدارجة', many: '{n} درسًا من دقيقتين بالدارجة', other: '{n} درس من دقيقتين بالدارجة' }),
    'tf.l.gen': 'مولّد البرومبتات مُضمَّن',
    'tf.l.res': 'الورشات وملفات PDF والموارد',
    'tf.go.pack': 'أطلب الباقة',
    'tf.go.creative': 'أطلب الكرياتيف',
    'tf.go.ia': 'أطلب الذكاء الاصطناعي',
    'tf.go.dev': 'أطلب المواقع والتطبيقات',
    'tf.sub': '0 دج اليوم · الدفع عند الاستلام',
    'tf.soon': 'تكوين المواقع والتطبيقات: قريبًا',
    'tf.cohort': 'التسجيل مفتوح · {c}',
    'tf.next': 'تبدا وقتما تحب',
    'tf.sr.pack': '{o}: {p} بدلًا من {q}، توفّر {s}.',
  },
});

const COURSES = ['creative', 'ia', 'dev'];
const OPEN = COURSES.filter((c) => OPEN_TRACKS.includes(c));
// Le pack mis en avant : Créative + IA tant que Sites & Apps est fermée, puis les trois formations
const TOP = DEV_OPEN ? 'all' : 'both';
const PACK = { both: ['creative', 'ia'], all: COURSES };

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const fmt = (n) => new Intl.NumberFormat(lang === 'en' ? 'en-GB' : 'fr-FR').format(n);
// Typographie française : espace insécable avant « : ; ! ? »
const typo = (s) => (lang === 'fr' ? String(s).replace(/ ([:;!?»])/g, ' $1') : s);
const tt = (k, v) => typo(t(k, v));
const ICON_OK = '<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8.5l3.2 3L13 4.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

/**
 * Monte les cartes dans `root` (son contenu de secours, sans JavaScript, est remplacé).
 * @param {HTMLElement} root
 * @param {{ theme: 'cut' | 'glass', prices: Record<string, number>, lessons: Record<string, number>,
 *   first?: string, cohort?: string, onPick?: (id: string) => void }} o
 */
export function mountTarifs(root, o) {
  const P = o.prices;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const money = (n) => `${fmt(n)} ${t('tf.cur')}`;
  const inc = PACK[TOP];
  const sum = inc.reduce((a, c) => a + P[c], 0);
  const save = Math.max(0, sum - P[TOP]);
  const lessons = inc.reduce((a, c) => a + (o.lessons[c] || 0), 0);
  // La formation de la page en premier (l'IA sur /ia/)
  const singles = [...OPEN].sort((a, b) => (a === o.first ? -1 : b === o.first ? 1 : 0));
  const cohort = o.cohort && o.cohort.trim() === 'Prochaine session' ? t('tf.next') : (o.cohort || '').trim();
  // Même liste sur chaque carte : le nombre de leçons (en gras, la seule différence), puis ce que toutes les formules ont
  const feats = (n) =>
    `<ul class="tf-list"><li class="tf-l-n">${ICON_OK}<span>${esc(t('tf.l.all', { n }))}</span></li>${['tf.l.gen', 'tf.l.res']
      .map((k) => `<li>${ICON_OK}<span>${esc(t(k))}</span></li>`)
      .join('')}</ul>`;

  // Chaque carte est dans une case (.tf-cell) : c'est la case qu'on observe, la carte peut être masquée pendant son entrée
  const pack = `<div class="tf-cell" data-area="pack"><article class="tf-card tf-pack" aria-labelledby="tf-n-${TOP}">
    <div class="tf-ribbon" aria-hidden="true"><div class="tf-ribbon-in">${Array.from({ length: 6 }, () => `<span>${esc(t('tf.best'))}</span><i>✦</i><span>${esc(tt('tf.save', { p: money(save) }))}</span><i>✦</i>`).join('')}</div></div>
    <p class="tf-k">${esc(t(inc.length > 2 ? 'tf.k.pack3' : 'tf.k.pack2'))}<b class="tf-badge">${esc(t('tf.best'))}</b></p>
    <h3 class="tf-name" id="tf-n-${TOP}">${esc(t('tf.n.pack'))} <span>${esc(t(`tf.x.${TOP}`))}</span></h3>
    <p class="tf-pitch">${esc(tt(`tf.p.${TOP}`))}</p>
    <div class="tf-price">
      ${save > 0 ? `<p class="tf-was"><span>${esc(t('tf.was'))}</span> <s>${esc(money(sum))}</s></p>` : ''}
      <p class="tf-amt"><span class="tf-num" aria-hidden="true">${esc(fmt(P[TOP]))}</span><span class="tf-cur" aria-hidden="true">${esc(t('tf.cur'))}</span><span class="tf-sr">${esc(save > 0 ? tt('tf.sr.pack', { o: `${t('tf.n.pack')} (${t(`tf.x.${TOP}`)})`, p: money(P[TOP]), q: money(sum), s: money(save) }) : money(P[TOP]))}</span></p>
      ${save > 0 ? `<p class="tf-save">${esc(tt('tf.save', { p: money(save) }))}</p>` : ''}
      <p class="tf-once">${esc(t('tf.once'))}</p>
    </div>
    ${feats(lessons)}
    <a class="tf-go tf-go--main" href="#inscription" data-pick="${TOP}"><span>${esc(t('tf.go.pack'))}</span><i aria-hidden="true">→</i></a>
    <p class="tf-sub">${esc(tt('tf.sub'))}</p>
  </article></div>`;

  const one = (c, i) => `<div class="tf-cell" data-area="${'abc'[i]}"><article class="tf-card tf-one" data-t="${c}" aria-labelledby="tf-n-${c}">
    <p class="tf-k">${esc(t('tf.k.one'))}</p>
    <h3 class="tf-name" id="tf-n-${c}">${esc(t(`tf.n.${c}`))}</h3>
    <p class="tf-pitch">${esc(tt(`tf.p.${c}`))}</p>
    <p class="tf-amt"><span class="tf-num">${esc(fmt(P[c]))}</span><span class="tf-cur">${esc(t('tf.cur'))}</span></p>
    <p class="tf-once">${esc(t('tf.once'))}</p>
    ${feats(o.lessons[c] || 0)}
    <a class="tf-go" href="#inscription" data-pick="${c}"><span>${esc(t(`tf.go.${c}`))}</span><i aria-hidden="true">→</i></a>
  </article></div>`;

  root.classList.add('tf');
  root.dataset.theme = o.theme;
  root.dataset.n = String(singles.length);
  root.innerHTML = `<div class="tf-grid">${pack}${singles.map(one).join('')}</div>
  <div class="tf-foot">
    ${DEV_OPEN ? '' : `<p class="tf-soon">${esc(tt('tf.soon'))}</p>`}
    ${cohort ? `<p class="tf-cohort"><i aria-hidden="true"></i>${esc(t('tf.cohort', { c: cohort }))}</p>` : ''}
  </div>`;

  const $ = (s) => root.querySelector(s);
  const $$ = (s) => [...root.querySelectorAll(s)];

  // Un bouton : la formule est choisie dans le formulaire, puis la page descend jusqu'à l'inscription (lien #inscription)
  $$('.tf-go').forEach((a) => a.addEventListener('click', () => o.onPick?.(a.dataset.pick)));

  // Lumière qui suit le pointeur (souris seulement)
  if (!reduce && matchMedia('(hover: hover) and (pointer: fine)').matches) {
    $$('.tf-card').forEach((c) =>
      c.addEventListener('pointermove', (e) => {
        const r = c.getBoundingClientRect();
        c.style.setProperty('--mx', `${e.clientX - r.left}px`);
        c.style.setProperty('--my', `${e.clientY - r.top}px`);
      }),
    );
  }

  if (reduce || !('IntersectionObserver' in window)) {
    root.classList.add('is-static');
    return;
  }

  // Le prix du pack : il part du prix séparé et descend jusqu'au prix du pack (chiffres à largeur fixe)
  const num = $('.tf-pack .tf-num');
  const count = (from, to, ms) => {
    const steps = o.theme === 'cut'; // « cut » : par images (25 i/s), « glass » : glissé
    const t0 = performance.now();
    const ease = (x) => 1 - Math.pow(1 - x, 4);
    const tick = (now) => {
      let k = Math.min(1, (now - t0) / ms);
      if (steps) k = Math.min(1, Math.ceil(k * 12) / 12);
      // arrondi à la centaine : les chiffres de droite ne clignotent pas
      num.textContent = fmt(Math.round((from + (to - from) * ease(k)) / 100) * 100);
      if (k < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  if (save > 0) num.textContent = fmt(sum);

  // Entrée des cartes une à une, au moment où chacune arrive à l'écran
  root.classList.add('is-armed');
  const io = new IntersectionObserver(
    (entries) => {
      let k = 0; // cartes arrivées ensemble (ordinateur) : l'une après l'autre
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        io.unobserve(e.target);
        const card = e.target.firstElementChild;
        card.style.setProperty('--d', String(k++));
        card.classList.add('is-in');
        if (card.classList.contains('tf-pack') && save > 0) {
          setTimeout(() => card.classList.add('is-struck'), 550);
          setTimeout(() => count(sum, P[TOP], 900), 750);
          setTimeout(() => card.classList.add('is-saved'), 1600);
        }
      }
    },
    { threshold: 0.25, rootMargin: '0px 0px -8% 0px' },
  );
  $$('.tf-cell').forEach((c) => io.observe(c));
}

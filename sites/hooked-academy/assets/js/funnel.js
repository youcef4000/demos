// Pages simplifiées de Hooked Academy : une version par formation, même script.
//   <html data-v="creative">  → version Créative (landing /), visites et inscriptions comptées « a » / source « Landing »
//   <html data-v="ia">        → version IA (/ia/), visites et inscriptions comptées « ia » / source « Landing IA »
// La page : la vidéo de présentation, trois gestes, une leçon (ou la plateforme), les avis (s'il y en a), les prix,
// l'inscription, quatre questions, un dernier appel. Chaque section a son bouton vers #inscription (data-pick : il choisit
// aussi la formule). Le suivi ne change pas : pixel (PageView par meta-pixel.js, QuizStart, Lead ou LeadNonQualifie après la
// réponse du serveur, Contact au clic WhatsApp, ViewContent vidéo et leçon), écran vidéo d'arrivée (gate.js), ?plan=,
// ?lang=, UTM, test A/B. Le questionnaire, la règle de qualification et le formulaire sont ceux de quiz.js et store.js.
// data-root sur <html> : le chemin de la page vers la racine du site ("" pour /, "../" pour /ia/).
import { lang, t, has, setLang } from './i18n.js';
import './i18n/funnel.js';
import { mountPresentation } from './presentation.js';
import { planFromUrl, utm, metaIds, trackLead, trackLeadNonQualifie, watchDemo, countVisit, abVariant } from './suivi.js';
import { addApplication, settings } from './store.js';
import { mountQuiz, nonQualifiedHTML, qualifies } from './quiz.js';
import { waLink, armWhatsApp } from './confirmer.js';
import { wilayaOptions, wilayaName } from '../../data/wilayas.js';
import { mobileDZ } from '../../data/telephone.js';
import { OFFRES } from '../../data/offres.js';
import { DEV_OPEN } from '../../data/sites-apps.js';
import { AVIS } from '../../data/avis.js';
import { initPWA } from './pwa.js';

const D = document;
const $ = (s, r = D) => r.querySelector(s);
const $$ = (s, r = D) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const H = D.documentElement;
const V = H.dataset.v === 'ia' ? 'ia' : 'creative';
const PAGE = V === 'ia' ? 'ia' : 'a';
const ROOT = H.dataset.root || '';
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const smooth = reduce ? 'auto' : 'smooth';

/* Langue : le français est dans le HTML, l'anglais et l'arabe le remplacent ------------------------------------ */
{
  const m = H.dataset.meta;
  if (lang !== 'fr') {
    if (has(`${m}.meta.title`)) D.title = t(`${m}.meta.title`);
    if (has(`${m}.meta.desc`)) $('meta[name="description"]')?.setAttribute('content', t(`${m}.meta.desc`));
    $$('[data-i18n]').forEach((el) => has(el.dataset.i18n) && (el.textContent = t(el.dataset.i18n)));
    $$('[data-i18n-html]').forEach((el) => has(el.dataset.i18nHtml) && (el.innerHTML = t(el.dataset.i18nHtml)));
    $$('[data-i18n-attr]').forEach((el) =>
      el.dataset.i18nAttr.split(';').forEach((pair) => {
        const [attr, key] = pair.split(':').map((s) => s.trim());
        if (attr && key && has(key)) el.setAttribute(attr, t(key));
      }),
    );
  }
  $$('#lsw [data-lang]').forEach((b) => {
    b.setAttribute('aria-pressed', String(b.dataset.lang === lang));
    b.addEventListener('click', () => setLang(b.dataset.lang));
  });
}
// Typographie française : espace insécable avant « : ; ! ? »
function frTypo(root) {
  if (lang !== 'fr' || !root) return;
  const w = D.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const v = n.nodeValue.replace(/ ([:;!?»])/g, ' $1').replace(/« /g, '« ');
    if (v !== n.nodeValue) n.nodeValue = v;
  }
}

/* La vidéo de présentation (presentation.js : ViewContent au premier lancement avec le son) --------------------- */
mountPresentation($('#pres'));
window.__haReady = true;

/* Nombre de leçons : catalogue public du serveur (data/catalogue.js) ; sans réponse, les chiffres du HTML ---------- */
const lessons = { creative: 0, ia: 0, dev: 0 };
$$('[data-lessons]').forEach((el) => (lessons[el.dataset.track] = Number(el.dataset.lessons) || 0));
const catalogue = import('../../data/catalogue.js')
  .then(({ OK, allLessons }) => {
    if (!OK) return;
    for (const tr of Object.keys(lessons)) lessons[tr] = allLessons().filter((l) => !l.module.intro && l.module.track === tr).length;
  })
  .catch(() => {})
  .then(() => $$('.js-lessons').forEach((el) => lessons[el.dataset.track] && (el.textContent = t('fn.fact.lessons', { n: lessons[el.dataset.track] }))));

/* Formulaire : wilayas, prix des formules, formule choisie ailleurs -------------------------------------------- */
const form = $('#form');
const money = (n) => `${new Intl.NumberFormat(lang === 'en' ? 'en-GB' : 'fr-FR').format(n)} ${lang === 'ar' ? 'دج' : lang === 'en' ? 'DZD' : 'DA'}`;
$('select[name="wilaya"]', form).insertAdjacentHTML('beforeend', wilayaOptions(lang).map((o) => `<option value="${o.value}">${esc(o.label)}</option>`).join(''));
$$('[data-price-s]').forEach((el) => (el.textContent = money(OFFRES[el.dataset.priceS])));
// L'ancien pack à trois formations devient le Pack complet (Créative + IA) tant que Sites & Apps est fermée
const pickOffer = (id) => {
  const v = id === 'all' && !DEV_OPEN ? 'both' : id;
  const r = $(`input[name="formation"][value="${v}"]`, form);
  if (r && !r.disabled) r.checked = true;
};
// Bouton d'une formation (barre de commande) : sa formule est cochée, puis le questionnaire s'ouvre. Les cartes de prix
// ont le leur (tarifs.js, onPick)
$$('a[data-pick]').forEach((a) => a.addEventListener('click', () => pickOffer(a.dataset.pick)));
// ?plan=creative|ia|sites|pack2|pack3 (lien d'une publicité) : la formule est présélectionnée
{
  const plan = planFromUrl();
  if (plan) pickOffer(plan);
}
const formule = (id) => t({ ia: 'fn.f.ia', both: DEV_OPEN ? 'fn.f.both' : 'fn.f.full', creative: 'fn.f.crea', dev: 'fn.f.dev', all: 'fn.f.all' }[id] || 'fn.f.full');

// Pixel Meta : ViewContent quand on lance l'extrait de leçon (version Créative) ou le lien « Voir une leçon »
watchDemo(V === 'creative' ? { lesson: 'a[href="#lecon"], #lv-play' } : {});

/* Défilement vers un bloc (ancres de la page) ------------------------------------------------------------------- */
const goTo = (el) => el && scrollTo({ top: el.getBoundingClientRect().top + scrollY - 76, behavior: smooth });

/* Questionnaire de 4 écrans avant le formulaire (quiz.js : il s'ouvre au clic sur tout lien vers #inscription) ---- */
// Avant les réponses, le cadre du formulaire dit ce qui est demandé, avec un grand bouton
const OK = '<svg class="ic" aria-hidden="true"><use href="#i-check"/></svg>';
const quiz = mountQuiz({
  form,
  hide: [$('.form-in', form)],
  lock: `<h3>${esc(t('fn.join.box'))}</h3><ul class="les-list">${['fn.join.b1', 'fn.join.b2', 'fn.join.b3'].map((k) => `<li>${OK}<span>${esc(t(k))}</span></li>`).join('')}</ul>
    <button class="bt bt--l" type="button"><span>${esc(t('fn.join.go'))}</span><svg class="ic ic--dir" aria-hidden="true"><use href="#i-arrow"/></svg></button>`,
  onDone: () => {
    goTo(form);
    if (fine) setTimeout(() => $('input[name="name"]', form)?.focus({ preventScroll: true }), 700);
  },
});

// Le numéro est vérifié dès qu'on quitte le champ (l'indication dessous passe en rouge s'il est faux)
form.elements.phone.addEventListener('blur', (e) => {
  const v = e.target.value.trim();
  if (v) e.target.setAttribute('aria-invalid', String(!mobileDZ(v)));
});
form.elements.phone.addEventListener('input', (e) => {
  if (e.target.getAttribute('aria-invalid') === 'true' && mobileDZ(e.target.value)) e.target.setAttribute('aria-invalid', 'false');
});

let sending = false;
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const err = $('#form-err');
  const f = form.elements;
  const bad = [];
  const mark = (el, ok) => (el.setAttribute('aria-invalid', String(!ok)), ok || bad.push(el));
  mark(f.name, f.name.value.trim().length >= 2);
  // Numéro WhatsApp : un mobile algérien réel (data/telephone.js, même règle sur le serveur)
  const phoneOk = !!mobileDZ(f.phone.value);
  mark(f.phone, phoneOk);
  mark(f.wilaya, /^\d{2}$/.test(f.wilaya.value));
  // Formule : aucune n'est cochée d'avance (sauf ?plan= ou le bouton d'une carte de prix)
  if (!$('input[name="formation"]:checked', form)) bad.push($('input[name="formation"]:not(:disabled)', form));
  if (f.email.value.trim()) mark(f.email, /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim()));
  const ok = f.ok.checked;
  if (bad.length || !ok) {
    err.textContent = t(!phoneOk ? 'fn.f.phone' : bad.length ? 'fn.f.bad' : 'fn.f.check');
    (bad[0] || f.ok).focus();
    return;
  }
  err.textContent = '';
  if (sending) return;
  // Sans les réponses du questionnaire (ne devrait pas arriver : le formulaire reste verrouillé), le questionnaire d'abord
  const q = quiz.answers();
  if (!q) return quiz.open();
  const data = Object.fromEntries(new FormData(form).entries());
  delete data.ok;
  data.lang = lang;
  data.source = V === 'ia' ? 'Landing IA' : 'Landing';
  const btn = $('.form-go', form);
  sending = true;
  btn.disabled = true;
  btn.setAttribute('aria-busy', 'true');
  // Les UTM de la session, les identifiants Meta et les réponses partent avec la demande ; le profil est la réponse à la
  // question 1. Pixel seulement après la réponse OK du serveur : Lead si qualifiée (avec l'event_id du Lead que le
  // serveur envoie aussi à l'API Conversions), LeadNonQualifie sinon
  addApplication({ ...data, ...q, profil: q.q_activite, ...utm(), ...metaIds(), ab: abVariant(PAGE) })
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
    .catch((e2) => {
      // Numéro refusé par le serveur : on le dit, sans proposer WhatsApp
      if (e2?.status === 400 && e2?.code === 'phone') {
        f.phone.setAttribute('aria-invalid', 'true');
        err.textContent = t('fn.f.phone');
        f.phone.focus();
        return;
      }
      // Serveur injoignable ou trop d'envois : la demande part sur WhatsApp, rien n'est perdu
      const wa = String(settings().whatsapp || '').replace(/\D/g, '');
      const msg = t('fn.f.waMsg', { name: data.name || '', phone: data.phone || '', pack: formule(data.formation) });
      err.innerHTML = `${esc(t(e2?.status === 429 ? 'fn.f.rate' : 'fn.f.err'))} <a href="https://wa.me/${wa}?text=${encodeURIComponent(msg)}" target="_blank" rel="noopener">${esc(t('fn.f.wa'))}</a>`;
    })
    .finally(() => {
      sending = false;
      btn.disabled = false;
      btn.removeAttribute('aria-busy');
    });
});
// L'écran de fin remplace les champs ; il revient à l'écran s'il en est sorti
function show(el) {
  $('.form-in', form).hidden = true;
  $$('.qz-lock, .qz-edit', form).forEach((x) => (x.hidden = true));
  el.hidden = false;
  el.focus({ preventScroll: true });
  const r = form.getBoundingClientRect();
  if (r.top < 0 || r.top > innerHeight - 120) scrollTo({ top: Math.max(0, r.top + scrollY - 90) });
}
// Après l'envoi : écran « dernière étape », confirmer sur WhatsApp (message déjà écrit, ouverture automatique 4 s après
// l'affichage : confirmer.js)
function sent(data, appId) {
  const name = String(data.name || '').trim();
  const first = name.split(/\s+/)[0] || '';
  const fm = formule(data.formation);
  $('#done-t').textContent = t('fn.f.done', { name: first ? ` ${first}` : '' });
  $('#done-x').textContent = t('fn.f.donex', { formule: fm });
  const wa = $('#done-wa');
  wa.href = waLink(t('fn.f.dmsg', { name, wilaya: wilayaName(data.wilaya, lang), formule: fm }));
  const start = armWhatsApp(wa, { formation: data.formation, appId });
  show($('#form-done'));
  start();
}
// Inscription non qualifiée : merci, « Voir une leçon » et WhatsApp
function sentNQ() {
  const nq = $('#form-nq');
  nq.innerHTML = nonQualifiedHTML({ lesson: V === 'ia' ? `${ROOT}?gate=0#lecon` : '#lecon' });
  show(nq);
}

// Boutons d'action visibles à l'écran : la barre basse du téléphone (#dock) les remplace quand il n'y en a aucun
const onScreen = new Set();
const dockIO = new IntersectionObserver((es) => {
  es.forEach((e) => onScreen[e.isIntersecting ? 'add' : 'delete'](e.target));
  $('#dock').classList.toggle('is-on', !onScreen.size);
});
const watchCta = (el) => dockIO.observe(el);

/* Prix : trois cartes (tarifs.js), le bouton d'une carte coche la formule et ouvre le questionnaire --------------- */
Promise.all([import('./tarifs.js'), catalogue]).then(([{ mountTarifs }]) =>
  mountTarifs($('#offres'), { theme: 'glass', prices: OFFRES, lessons, first: V, cohort: settings().cohort, onPick: pickOffer }),
).then(() => $$('.tf-go').forEach(watchCta));

/* Avis des élèves (data/avis.js) : la section reste cachée tant qu'il n'y en a pas -------------------------------- */
if (AVIS.length) {
  $('#avis').hidden = false;
  import('./avis.js').then(({ mountAvis }) => mountAvis($('#av-box'), { list: AVIS, first: V, root: ROOT }));
}

/* Questions : celles de l'équipe (faq.js, data/faq.json), quatre seulement --------------------------------------- */
import('./faq.js').then((FAQ) =>
  FAQ.ready().then(() => {
    // « Faut-il un ordinateur ? » n'est pas affichée : sa réponse en ligne (gardée par le serveur) disait « non » ; le
    // texte de base (data/faq.json) est corrigé, l'équipe met à jour celui de son espace
    const ids = V === 'ia' ? ['debutant', 'outils', 'paiement', 'acces'] : ['debutant', 'paiement', 'acces', 'certificat'];
    const all = FAQ.list();
    const items = ids.map((id) => all.find((x) => x.id === id)).filter(Boolean);
    if (!items.length) return;
    const box = $('#qa');
    box.innerHTML = items
      .map((x) => {
        const a = FAQ.pickLang(x.a, lang)
          .split(/\n\s*\n/)
          .map((p) => `<p>${esc(p.trim()).replace(/\n/g, '<br>')}</p>`)
          .join('');
        return `<details><summary><span>${esc(FAQ.pickLang(x.q, lang))}</span><i aria-hidden="true"></i></summary>${a}</details>`;
      })
      .join('');
    frTypo(box);
  }),
);
{
  const wa = $('#faq-wa');
  if (wa) wa.href = `https://wa.me/${String(settings().whatsapp || '').replace(/\D/g, '')}`;
}

/* Extrait de leçon (version Créative) : aperçu sans le son sur grand écran, le bouton relance au début avec le son -- */
{
  const box = $('#lv-box');
  const v = $('#lv');
  const play = $('#lv-play');
  if (box && v && play) {
    const wide = matchMedia('(min-width: 900px)').matches;
    const saveData = !!navigator.connection?.saveData;
    let sound = false;
    if (wide && !reduce && !saveData) {
      new IntersectionObserver((es) =>
        es.forEach((e) => {
          if (sound) return;
          if (e.isIntersecting) v.play().catch(() => {});
          else v.pause();
        }),
      ).observe(box);
    }
    play.addEventListener('click', () => {
      sound = true;
      box.closest('.lv').classList.add('is-sound');
      v.muted = false;
      v.loop = false;
      v.controls = true;
      v.currentTime = 0;
      v.play().catch(() => {});
    });
  }
}

/* Cartes « trois gestes » : sur téléphone elles défilent de côté ; les points suivent et y mènent ------------------- */
{
  const list = $('#cards');
  const dots = $('#dots');
  if (list && dots) {
    const cards = $$('.card', list);
    dots.innerHTML = cards.map((c, i) => `<button type="button" aria-label="${esc(c.querySelector('h3')?.textContent || '')}"${i ? '' : ' aria-current="true"'}></button>`).join('');
    const btns = $$('button', dots);
    btns.forEach((b, i) => b.addEventListener('click', () => cards[i].scrollIntoView({ behavior: smooth, block: 'nearest', inline: 'start' })));
    const io = new IntersectionObserver(
      (es) =>
        es.forEach((e) => {
          if (!e.isIntersecting) return;
          const i = cards.indexOf(e.target);
          btns.forEach((b, k) => b.setAttribute('aria-current', String(k === i)));
        }),
      { root: list, threshold: 0.6 },
    );
    cards.forEach((c) => io.observe(c));
  }
}

/* Bandeau, barre basse et entrées des blocs ------------------------------------------------------------------- */
{
  const nav = $('#nav');
  const onScroll = () => nav.classList.toggle('is-on', scrollY > 8);
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  // Barre basse : toujours un bouton à l'écran, jamais deux (elle se cache quand un bouton de la page est visible)
  $$('main a.bt[href="#inscription"], #inscription').forEach(watchCta);

  if (!reduce && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(
      (es) => {
        let k = 0;
        for (const e of es) {
          if (!e.isIntersecting) continue;
          io.unobserve(e.target);
          if (!e.target.style.getPropertyValue('--i')) e.target.style.setProperty('--i', String(k++));
          e.target.classList.add('is-in');
        }
      },
      { threshold: 0.15, rootMargin: '0px 0px -6% 0px' },
    );
    $$('[data-r]').forEach((el) => io.observe(el));
    // Les étapes de l'inscription : la ligne se remplit quand elles arrivent à l'écran
    const steps = $('.steps');
    if (steps) {
      steps.style.setProperty('--fill', '0');
      new IntersectionObserver(
        (es, o) =>
          es.forEach((e) => {
            if (!e.isIntersecting) return;
            o.disconnect();
            steps.style.setProperty('--fill', '1');
          }),
        { threshold: 0.6 },
      ).observe(steps);
    }
  } else $$('[data-r]').forEach((el) => el.classList.add('is-in'));
}

frTypo(D.body);

// Une visite pour le test A/B (sauf l'équipe) ; application installable (sw.js à la racine du site)
countVisit(PAGE);
initPWA(`${ROOT}sw.js`);

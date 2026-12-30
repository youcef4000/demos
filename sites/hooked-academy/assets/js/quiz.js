// Questionnaire avant l'inscription (landing / et /ia/) : 3 écrans, une question par écran, réponses en gros
// boutons à un tap, progression 1/3 → 3/3 et bouton retour. Il s'ouvre au clic sur un bouton de réservation
// (« Réserve ta place », « Réserver cette formule »… : tout lien vers #inscription) ; le formulaire reste verrouillé
// tant que les 3 réponses ne sont pas données (un bouton « Commencer » ouvre le questionnaire).
// Textes : assets/js/i18n/common.js (clés qz.*). Pixel Meta : QuizStart à l'affichage de la question 1.
// Règle de qualification (même règle dans server/plateforme.js) : non qualifiée si pas encore prêt(e) ou pas de
// budget (et simple curiosité, pour l'ancien questionnaire).
//
//   const quiz = mountQuiz({ form, hide: [...éléments du formulaire], onDone: () => … });
//   quiz.answers()   → { q_activite, q_delai, q_budget } (ou null tant que ce n'est pas fini)
//   quiz.open({ pre: { q_activite: 'agence' } })   → ouvre sur la question 1 (réponse pré-surlignée)
//   quiz.finish()    → après une inscription envoyée
import { t, lang, isRTL } from './i18n.js';
import './i18n/common.js';
import { trackQuizStart } from './suivi.js';

// Décembre 2026 : 3 questions de 3 réponses courtes (les débutants se perdaient dans 4 questions et 15 réponses) :
// le profil, quand commencer, le budget. Les libellés sont les clés qz.n1… ; les anciens (qz.q1…, avec la question
// « objectif ») restent pour afficher les inscriptions d'avant dans l'espace équipe.
export const QUESTIONS = [
  { k: 'q_activite', q: 'qz.n1', opts: ['ecommercant', 'freelance', 'debutant'] },
  { k: 'q_delai', q: 'qz.n2', opts: ['semaine', 'mois', 'plus_tard'] },
  { k: 'q_budget', q: 'qz.n3', x: 'qz.n3.x', opts: ['oui', 'oui_appel', 'non'] },
];
/** Qualifiée sauf : pas encore (« Plus tard »), pas de budget ; et, dans l'ancien questionnaire, simple curiosité. */
export const qualifies = (a) => !(a.q_objectif === 'curiosite' || a.q_delai === 'plus_tard' || a.q_budget === 'non');

// Numéro WhatsApp de l'écran « non qualifiée »
export const WA_NQ = '213784301814';

const KEY = 'hooked-academy:quiz';
const complete = (a) => !!a && QUESTIONS.every((x) => x.opts.includes(a[x.k]));
const LETTERS = isRTL ? ['أ', 'ب', 'ج', 'د', 'هـ'] : ['A', 'B', 'C', 'D', 'E'];
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const reduce = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const ss = {
  get() {
    try {
      return JSON.parse(sessionStorage.getItem(KEY) || 'null');
    } catch {
      return null;
    }
  },
  set(v) {
    try {
      if (v) sessionStorage.setItem(KEY, JSON.stringify(v));
      else sessionStorage.removeItem(KEY);
    } catch {}
  },
};

/**
 * form : le formulaire d'inscription ; hide : ses éléments masqués tant que le questionnaire n'est pas fini ;
 * lock : le contenu affiché à la place des champs (son premier <button> ouvre le questionnaire ; un court texte et
 * « Commencer » par défaut) ;
 * onDone(answers) : questionnaire terminé (la page fait défiler jusqu'au formulaire).
 */
export function mountQuiz({ form, hide = [], lock: lockHTML = '', onDone = () => {} }) {
  const D = document;
  let saved = ss.get();
  let ans = complete(saved) ? saved : {};
  let i = 0;
  let el = null;
  let lastFocus = null;
  let others = [];
  let busy = false;

  /* Verrou du formulaire : un court texte et « Commencer » à la place des champs ------------------------------ */
  const lock = D.createElement('div');
  lock.className = 'qz-lock';
  lock.innerHTML = lockHTML || `<p>${esc(t('qz.lock'))}</p><button class="qz-start" type="button">${esc(t('qz.start'))} <i aria-hidden="true">${isRTL ? '←' : '→'}</i></button>`;
  const edit = D.createElement('p');
  edit.className = 'qz-edit';
  edit.innerHTML = `<button type="button">✓ ${esc(t('qz.edit'))}</button>`;
  const first = hide[0];
  first.before(lock);
  first.before(edit);
  hide.forEach((h) => h.classList.add('qz-hide'));
  lock.querySelector('button').addEventListener('click', () => open());
  edit.querySelector('button').addEventListener('click', () => open());
  const sync = () => {
    const ok = complete(ans);
    form.classList.toggle('qz-locked', !ok);
    lock.hidden = ok;
    edit.hidden = !ok;
  };
  sync();

  /* L'écran du questionnaire ------------------------------------------------------------------------------- */
  function build() {
    el = D.createElement('div');
    el.className = 'qz';
    el.hidden = true;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', t('qz.label'));
    el.setAttribute('dir', isRTL ? 'rtl' : 'ltr');
    el.setAttribute('lang', lang);
    el.setAttribute('data-lenis-prevent', '');
    el.innerHTML = `
      <div class="qz-in">
        <div class="qz-sticks" aria-hidden="true"><div class="qz-stick"></div><div class="qz-base"></div><span class="qz-hinge"><i></i><i></i></span></div>
        <div class="qz-body">
          <div class="qz-top">
            <button class="qz-back" type="button"><i aria-hidden="true">${isRTL ? '→' : '←'}</i> ${esc(t('qz.back'))}</button>
            <span class="qz-tape">Hooked Academy</span>
            <button class="qz-x" type="button" aria-label="${esc(t('qz.close'))}" title="${esc(t('qz.close'))}">×</button>
          </div>
          <div class="qz-prog">
            <span class="qz-n" aria-live="polite"></span>
            <div class="qz-bar" aria-hidden="true">${QUESTIONS.map(() => '<i></i>').join('')}</div>
          </div>
          <div class="qz-scene">
            <p class="qz-k">${esc(t('qz.kicker'))}</p>
            <p class="qz-ctx"></p>
            <h2 class="qz-q" id="qz-q" tabindex="-1"></h2>
            <div class="qz-opts" role="group" aria-labelledby="qz-q"></div>
          </div>
        </div>
      </div>`;
    const stop = (e) => e.stopPropagation();
    el.addEventListener('wheel', stop, { passive: true });
    el.addEventListener('touchmove', stop, { passive: true });
    el.querySelector('.qz-back').addEventListener('click', () => i > 0 && go(i - 1, -1));
    el.querySelector('.qz-x').addEventListener('click', () => close());
    el.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') close();
      if (e.key === 'Tab') trap(e);
    });
    el.querySelector('.qz-opts').addEventListener('click', (e) => {
      const b = e.target.closest('.qz-o');
      if (b) pick(b);
    });
    D.body.appendChild(el);
  }
  // La touche Tab reste dans l'écran du questionnaire
  function trap(e) {
    const f = [...el.querySelectorAll('button')].filter((b) => !b.disabled && b.offsetParent !== null);
    if (!f.length) return;
    const a = f[0];
    const z = f[f.length - 1];
    if (e.shiftKey && D.activeElement === a) (e.preventDefault(), z.focus());
    else if (!e.shiftKey && D.activeElement === z) (e.preventDefault(), a.focus());
  }

  function render() {
    const Q = QUESTIONS[i];
    el.querySelector('.qz-n').textContent = `${i + 1}/${QUESTIONS.length}`;
    el.querySelectorAll('.qz-bar i').forEach((b, k) => b.classList.toggle('is-on', k <= i));
    const back = el.querySelector('.qz-back');
    back.disabled = i === 0;
    const ctx = el.querySelector('.qz-ctx');
    ctx.hidden = !Q.x;
    ctx.textContent = Q.x ? t(Q.x) : '';
    el.querySelector('.qz-q').textContent = t(Q.q);
    el.querySelector('.qz-opts').innerHTML = Q.opts
      .map((v, k) => {
        const on = ans[Q.k] === v;
        return `<button class="qz-o${on ? ' is-on' : ''}" type="button" data-v="${v}" aria-pressed="${on}"><b aria-hidden="true">${LETTERS[k]}</b><span>${esc(t(`${Q.q}.${v}`))}</span></button>`;
      })
      .join('');
    if (i === 0) trackQuizStart();
  }
  // Changement d'écran : le clap claque, la nouvelle question entre (rien ne bouge en mouvement réduit)
  function go(n, dirn = 1) {
    i = n;
    render();
    el.querySelector('.qz-q').focus({ preventScroll: true });
    if (reduce()) return;
    const scene = el.querySelector('.qz-scene');
    const stick = el.querySelector('.qz-stick');
    [scene, stick].forEach((x) => x.classList.remove('is-in', 'is-back', 'is-clap'));
    void scene.offsetWidth;
    scene.classList.add(dirn < 0 ? 'is-back' : 'is-in');
    stick.classList.add('is-clap');
  }
  function pick(b) {
    if (busy) return;
    const Q = QUESTIONS[i];
    ans = { ...ans, [Q.k]: b.dataset.v };
    el.querySelectorAll('.qz-o').forEach((x) => {
      x.classList.toggle('is-on', x === b);
      x.setAttribute('aria-pressed', String(x === b));
    });
    busy = true;
    setTimeout(
      () => {
        busy = false;
        if (i < QUESTIONS.length - 1) return go(i + 1);
        // Toutes les réponses : le formulaire s'ouvre
        ss.set(ans);
        sync();
        close(true);
        onDone({ ...ans });
      },
      reduce() ? 0 : 220,
    );
  }

  function open({ pre = null } = {}) {
    if (!el) build();
    // Réponses incomplètes d'une ouverture précédente : on garde ce qui a été choisi
    if (pre) ans = { ...ans, ...pre };
    // Déjà ouvert (deux boutons pour le même clic) : on reste sur la question 1, à jour
    if (!el.hidden) return go(0);
    lastFocus = D.activeElement;
    el.hidden = false;
    D.documentElement.classList.add('qz-on');
    others = [...D.body.children].filter((x) => x !== el && !x.hasAttribute('inert') && x.tagName !== 'SCRIPT');
    others.forEach((x) => x.setAttribute('inert', ''));
    go(0);
  }
  function close(done = false) {
    if (!el || el.hidden) return;
    el.hidden = true;
    D.documentElement.classList.remove('qz-on');
    others.forEach((x) => x.removeAttribute('inert'));
    others = [];
    if (!done) lastFocus?.focus?.({ preventScroll: true });
  }

  // Bouton de réservation (tout lien vers #inscription, aussi « Réserver cette formule » et l'assistant) : le
  // questionnaire s'ouvre devant ; la page défile quand même jusqu'au formulaire derrière
  D.addEventListener(
    'click',
    (e) => {
      const a = e.target.closest?.('a[href$="#inscription"], [data-quiz]');
      if (!a || complete(ans) || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      open();
    },
    true,
  );

  return {
    open,
    answers: () => (complete(ans) ? { ...ans } : null),
    qualified: () => complete(ans) && qualifies(ans),
    // Inscription envoyée : les réponses ne servent plus (une autre inscription repasse par les questions après rechargement)
    finish() {
      ss.set(null);
      lock.hidden = true;
      edit.hidden = true;
      form.classList.remove('qz-locked');
    },
  };
}

/**
 * Écran de fin d'une inscription non qualifiée : merci, « Voir une leçon » et WhatsApp.
 * lesson : lien de la leçon à regarder (landing : #lecon ; /ia/ : la leçon de la landing).
 */
export function nonQualifiedHTML({ lesson }) {
  const wa = `https://wa.me/${WA_NQ}`;
  return `<div class="qz-nq-in">
    <h3 class="qz-nq-h">${esc(t('qz.nq.h'))}</h3>
    <p class="qz-nq-x">${esc(t('qz.nq.x'))}</p>
    <div class="qz-nq-acts">
      <a class="qz-nq-wa" href="${wa}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3Z"/></svg><span>${esc(t('qz.nq.wa'))}</span></a>
      <a class="qz-nq-lesson" href="${esc(lesson)}">▶ ${esc(t('qz.nq.lesson'))}</a>
    </div>
  </div>`;
}

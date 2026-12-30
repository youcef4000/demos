// Hooked Academy — espace étudiant, en français, anglais et arabe (de droite à gauche).
// Routes : #/ (accueil) · #/parcours/creative · #/parcours/ia · #/lecon/<id> · #/prompts(/<modèle>) · #/ressources · #/outils · #/aide · #/profil
// Données : assets/js/store.js (localStorage) ; programme du compte connecté, déjà traduit : data/cours.js (/api/cours).
// Fichiers de l'équipe : ressources/manifest.json (facultatif) ; vidéos publiées : video/manifest.json.
// Textes de l'interface : assets/js/i18n/app.js (+ i18n/common.js pour niveaux, badges, formations).

import { LAB } from '../../data/hooked-lab.js';
import { trackOpen } from '../../data/sites-apps.js';
import { lang, LANG, LANGS, isRTL, locale, t, switcher, bindSwitchers, fmtNum, fmtDate } from './i18n.js';
import './i18n/common.js';
import './i18n/app.js';
import { logoInner, markSVG } from './brand.js';
import { icon } from './icons.js';
import * as S from './store.js';
import { api, siteUrl } from './api.js';
import { COURS, TRACKS, PARTS, MODULES, allLessons, findLesson, modulesOf, coreModulesOf, lessonsOf, oublierCours } from '../../data/cours.js';
import { compose, lessonDuration } from '../../motion/engine.js';
import { renderWidget, flashcards } from './widgets.js';
import * as FAQ from './faq.js';
import { mountAssistant, match, normText, MAYBE } from './assistant.js';
import { getTheme, setTheme } from './theme.js';
import { initPWA, installable } from './pwa.js';
// L'élan : bloc « Aujourd'hui », révision du jour, fin de leçon, rappel, passage de niveau (assets/js/elan.js)
import * as E from './elan.js';
// Cartes de formation de l'accueil et leurs bannières animées (assets/js/cartes.js)
import * as CF from './cartes.js';
import { OUTILS, CATS as TOOL_CATS, BUDGETS, CHECKED as TOOLS_CHECKED } from '../../data/outils.js';
// Studio de prompts : ses modèles (data/prompts.js) sont réservés aux comptes connectés, chargés après la connexion
const PS = COURS.role ? await Promise.all([import('../../data/prompts.js'), import('./prompt-studio.js')]).catch(() => null) : null;
// Documents de la page Ressources (data/documents.js) : réservés aux élèves, eux aussi
const DOCS = COURS.role ? await import('../../data/documents.js').catch(() => null) : null;
const LESSON_TEMPLATE = PS?.[0].LESSON_TEMPLATE || {};
const PS_TPL = PS?.[0].byId || {};
const viewStudio = PS?.[1].viewStudio;

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** GSAP seulement si le mouvement est autorisé (les animations décoratives s'appuient dessus). */
const G = () => (reduce ? null : window.gsap || null);
const root = $('#root');
const LESSONS = allLessons();
const DUR = Object.fromEntries(LESSONS.map((l) => [l.id, lessonDuration(l)]));
/** Durée affichée d'une leçon (« Bientôt » pour une vidéo pas encore tournée). */
const durOf = (l) => (l.soon ? t('app.soon.chip') : dur(DUR[l.id]));
const TRK = Object.fromEntries(TRACKS.map((x) => [x.id, x]));
const RESERVE = '../#inscription';
const AR = lang === 'ar';
/** Décalage horizontal dans le sens de lecture (les entrées viennent du début de ligne). */
const X = (n) => (isRTL ? -n : n);

const num = (n) => fmtNum(n);
const pc = (x) => t('app.fmt.pct', { n: fmtNum(Math.round((x || 0) * 100)) });
const pad2 = (n) => String(n).padStart(2, '0');
const trName = (id) => t(`track.${id}`);
// La leçon 0 d'un module d'accueil est la vidéo de bienvenue
const lessonN = (n) => (n ? t('app.lesson.n', { n: num(n) }) : t('app.lc.welcome'));
// « Module 3 » ; le module d'accueil n'a pas de numéro
const modName = (m) => (m.intro ? t('app.lc.welcome') : t('ct.module', { n: num(m.n) }));
const bdi = (s) => `<bdi>${esc(s)}</bdi>`;
const arrow = (size = 18, cls = '') => icon('arrow', { size, cls: `i-dir ${cls}` });
const back = (size = 18) => icon('arrow', { size, cls: 'i-back' });
function dur(sec) {
  const s = Math.max(0, Math.round(sec || 0));
  return s < 60 ? t('app.dur.s', { s }) : t('app.dur.ms', { m: Math.floor(s / 60), s: pad2(s % 60) });
}
function fmtSize(size) {
  if (size == null || size === '') return '';
  if (typeof size === 'string' && !/^\d+$/.test(size)) return size;
  const b = Number(size);
  try {
    const big = b >= 1048576;
    return new Intl.NumberFormat(locale, { style: 'unit', unit: big ? 'megabyte' : 'kilobyte', unitDisplay: 'short', maximumFractionDigits: big ? 1 : 0 }).format(big ? b / 1048576 : Math.max(1, b / 1024));
  } catch {
    return `${(b / 1048576).toFixed(1)} MB`;
  }
}

let me = null;
// Espace équipe : visible pour le compte du formateur, ou quand une session équipe est ouverte sur cet appareil
let teamSession = false;
const isTeam = () => !!me?.protected || teamSession;
async function checkTeam() {
  try {
    await api('GET', 'admin/me');
    teamSession = true;
    $$('[data-team]').forEach((x) => (x.hidden = false));
  } catch {}
}
let stop = []; // nettoyages de la vue courante (animations, écouteurs)
let TEAM = { lessons: {} }; // ressources/manifest.json

/* ------------------------------------------------------------------ */
/* Outils                                                              */
/* ------------------------------------------------------------------ */

export function toast(html, ms = 2800) {
  const box = $('#toasts');
  if (!box) return;
  const el = document.createElement('div');
  el.className = 'toast';
  el.innerHTML = html;
  box.appendChild(el);
  setTimeout(() => {
    el.classList.add('is-out');
    setTimeout(() => el.remove(), 360);
  }, ms);
}

export function copy(text) {
  const ok = () => toast(`${icon('check', { size: 18 })} ${t('app.copied')}`);
  const fallback = () => {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;opacity:0;inset-inline-start:-9999px';
      document.body.appendChild(ta);
      ta.select();
      const done = document.execCommand('copy');
      ta.remove();
      done ? ok() : toast(t('app.copy.fail'));
    } catch {
      toast(t('app.copy.fail'));
    }
  };
  if (navigator.clipboard?.writeText) navigator.clipboard.writeText(text).then(ok, fallback);
  else fallback();
}

const RING_DEF = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>
<linearGradient id="ring-or" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f2dfa0"/><stop offset="1" stop-color="#c9a227"/></linearGradient>
<linearGradient id="ring-ia" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#efeaff"/><stop offset="1" stop-color="#9c84f0"/></linearGradient>
<linearGradient id="ring-dev" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#d6fbef"/><stop offset="1" stop-color="#2fae8c"/></linearGradient>
</defs></svg>`;

/** Anneau de progression. `track` : 'creative' (or), 'ia' (lavande) ou 'dev' (menthe). */
function ring(p, { size = 100, sw = 9, label = '', color = '', track = '', title = '' } = {}) {
  const r = 50 - sw / 2 - 1;
  const c = 2 * Math.PI * r;
  const v = Math.min(1, Math.max(0, p || 0));
  return `<div class="ring ${track ? `ring--${track}` : ''}" style="width:${size}px;height:${size}px" ${title ? `role="img" aria-label="${esc(title)}"` : ''}><svg viewBox="0 0 100 100" aria-hidden="true"><circle class="bg" cx="50" cy="50" r="${r}" stroke-width="${sw}"/><circle class="fg" cx="50" cy="50" r="${r}" stroke-width="${sw}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(reduce ? c * (1 - v) : c).toFixed(1)}" data-off="${(c * (1 - v)).toFixed(1)}" ${color ? `style="stroke:${color}"` : ''}/></svg>${label}</div>`;
}
function animateRings(scope) {
  requestAnimationFrame(() => requestAnimationFrame(() => $$('.ring .fg[data-off]', scope).forEach((c) => (c.style.strokeDashoffset = c.dataset.off))));
}

function refreshMe() {
  me = S.currentStudent();
  return me;
}
/**
 * Après un gain d'XP : le nom du nouveau niveau si l'élève vient d'en changer (sinon ''). Sans `inSheet`, la fenêtre
 * de passage de niveau s'ouvre ; avec, c'est la fenêtre de fin de leçon qui l'annonce.
 */
function levelCheck(before, inSheet = false) {
  if (!me || S.isDemo(me)) return '';
  const a = S.level(before).i;
  const b = S.level(me.progress.xp).i;
  if (b <= a) return '';
  if (!inSheet) setTimeout(() => E.levelUp(t(`level.${b}`)), 900);
  return t(`level.${b}`);
}

/* ------------------------------------------------------------------ */
/* Progression : une par formation                                    */
/* ------------------------------------------------------------------ */

function trackProgress(st, track) {
  const L = st.progress.lessons;
  const list = lessonsOf(track);
  const open = list.filter((l) => S.canAccess(st, l.id));
  const doneL = list.filter((l) => L[l.id]?.done);
  const quizzes = list.map((l) => L[l.id]?.quiz).filter((x) => typeof x === 'number');
  const quizAvg = quizzes.length ? quizzes.reduce((s, x) => s + x, 0) / quizzes.length : 0;
  const lastL = list.find((l) => l.id === st.progress.last);
  const next = (lastL && !L[lastL.id]?.done && S.canAccess(st, lastL.id) ? lastL : null) || open.find((l) => !L[l.id]?.done) || open[0] || list[0];
  const mods = modulesOf(track).map((m) => {
    const d = m.lessons.filter((l) => L[l.id]?.done).length;
    return { m, done: d, total: m.lessons.length, pct: m.lessons.length ? d / m.lessons.length : 0, open: m.lessons.some((l) => S.canAccess(st, l.id)) };
  });
  return {
    track,
    list,
    open,
    done: doneL.length,
    total: list.length,
    pct: list.length ? doneL.length / list.length : 0,
    quizAvg,
    quizN: quizzes.length,
    seconds: doneL.reduce((s, l) => s + DUR[l.id], 0),
    next,
    mods,
    complete: list.length > 0 && doneL.length === list.length,
    resume: !!(next && L[next.id] && !L[next.id].done),
  };
}
const progressAll = (st) => Object.fromEntries(TRACKS.map((x) => [x.id, trackProgress(st, x.id)]));

/** Formation de la dernière leçon ouverte (sinon la Créative). */
function lastTrack(st = me) {
  return findLesson(st?.progress?.last || '')?.module.track || TRACKS[0].id;
}

function checkBadges(st) {
  const L = st.progress.lessons;
  const modDone = (id) => !!MODULES.find((m) => m.id === id)?.lessons.every((l) => L[l.id]?.done);
  const all = LESSONS.length > 0 && LESSONS.every((l) => L[l.id]?.done);
  const doneN = LESSONS.filter((l) => L[l.id]?.done).length;
  const exN = Object.values(L).filter((x) => x.todoDone).length;
  const rules = {
    'premier-pas': LESSONS.some((l) => L[l.id]?.done),
    fondations: modDone('m1'),
    structure: modDone('m2'),
    'sans-faute': Object.values(L).some((x) => x.quiz === 1),
    prompteur: modDone('ia1'),
    serie: S.streak(st.progress.days) >= 5,
    ia: modDone('ia2') && modDone('ia3'),
    closer: modDone('ia8'),
    diplome: all,
    serie3: S.streak(st.progress.days) >= 3,
    serie7: S.streak(st.progress.days) >= 7,
    serie14: S.streak(st.progress.days) >= 14,
    serie30: S.streak(st.progress.days) >= 30,
    l10: doneN >= 10,
    l25: doneN >= 25,
    l50: doneN >= 50,
    exos5: exN >= 5,
    exos20: exN >= 20,
    parfait5: Object.values(L).filter((x) => x.quiz === 1).length >= 5,
    memoire: E.reviewDays() >= 7,
  };
  // Plusieurs badges d'un coup (les nouveaux badges, la première fois) : un seul message
  const won = Object.entries(rules).filter(([k, ok]) => ok && S.BADGES[k] && S.awardBadge(st.id, k)).map(([k]) => k);
  if (won.length > 2) {
    setTimeout(() => toast(`${icon('trophy', { size: 20 })} <span>${t('el.badges.many', { n: won.length, names: `<b>${won.map((k) => esc(t(`badge.${k}`))).join(', ')}</b>` })}</span>`, 4200), 900);
    return;
  }
  won.forEach((k, i) => setTimeout(() => toast(`${icon(S.BADGES[k].icon, { size: 20 })} ${t('app.toast.badge', { name: `<b>${esc(t(`badge.${k}`))}</b>` })}`, 3600), 900 + i * 700));
}

/* ------------------------------------------------------------------ */
/* Aperçu animé d'une leçon (moteur vidéo, en boucle)                  */
/* ------------------------------------------------------------------ */

function livePreview(box, lessonId, { from = 0, to = 7 } = {}) {
  const f = findLesson(lessonId);
  if (!f || !box || !window.gsap) return () => {};
  let comp;
  try {
    comp = compose(f.lesson, box, { module: f.module, next: f.next });
  } catch (err) {
    console.warn('Aperçu', lessonId, err);
    return () => {};
  }
  const fit = () => {
    const r = box.getBoundingClientRect();
    const s = Math.max(r.width / 1920, r.height / 1080);
    comp.root.style.transform = `translate(${(r.width - 1920 * s) / 2}px, ${(r.height - 1080 * s) / 2}px) scale(${s})`;
  };
  fit();
  const ro = new ResizeObserver(fit);
  ro.observe(box);
  const end = Math.min(to, comp.duration);
  if (reduce) {
    comp.tl.seek(Math.min(end, 2.6), false);
    return () => ro.disconnect();
  }
  let time = from;
  let alive = true;
  let vis = true;
  const io = new IntersectionObserver(([e]) => (vis = e.isIntersecting));
  io.observe(box);
  let last = performance.now();
  const loop = (now) => {
    if (!alive) return;
    if (vis && !document.hidden) {
      time += Math.min(0.1, (now - last) / 1000);
      if (time > end) time = from;
      comp.tl.seek(time, false);
    }
    last = now;
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  return () => {
    alive = false;
    ro.disconnect();
    io.disconnect();
  };
}

/* ------------------------------------------------------------------ */
/* Sélecteur de langue compact (barre du haut)                         */
/* ------------------------------------------------------------------ */

function langMenu() {
  return `<div class="lm">
    <button type="button" class="lm-b" aria-haspopup="true" aria-expanded="false" aria-label="${esc(t('i18n.choose'))}" title="${esc(t('i18n.choose'))}">${icon('globe', { size: 17 })}<span lang="${lang}">${LANG.short}</span></button>
    <div class="lm-m" role="menu" hidden>${LANGS.map((l) => `<button type="button" role="menuitemradio" aria-checked="${l.code === lang}" data-lang="${l.code}" lang="${l.code}" dir="${l.dir}"><span>${l.label}</span>${l.code === lang ? icon('check', { size: 16 }) : ''}</button>`).join('')}</div>
  </div>`;
}
function closeMenus() {
  $$('.lm-m:not([hidden])').forEach((m) => {
    m.hidden = true;
    m.previousElementSibling?.setAttribute('aria-expanded', 'false');
  });
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('.lm-b');
  if (b) {
    const m = b.nextElementSibling;
    const willOpen = m.hidden;
    closeMenus();
    if (willOpen) {
      m.hidden = false;
      b.setAttribute('aria-expanded', 'true');
      m.querySelector('[aria-checked="true"]')?.focus();
    }
    return;
  }
  if (!e.target.closest('.lm-m')) closeMenus();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') closeMenus();
});
bindSwitchers(document.body);

/* ------------------------------------------------------------------ */
/* Connexion                                                           */
/* ------------------------------------------------------------------ */

const EYE_OFF = '<svg class="ico" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18M10.6 5.6A9.6 9.6 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-3 3.8M6.4 6.4C3.9 8.1 2.5 12 2.5 12S6 18.5 12 18.5c1.6 0 3-.4 4.2-1M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>';

function viewLogin() {
  setTitle(t('app.title.login'));
  root.innerHTML = `
  <div class="login">
    <section class="login-box">
      <div class="login-top"><a class="ha-logo" href="../">${logoInner()}</a>${switcher('lang-sw')}</div>
      <div class="login-intro">
        <p class="card-k">${icon('play', { size: 13 })} ${t('app.login.kicker')}</p>
        <h1>${t('app.login.title')}</h1>
        <p class="muted">${t('app.login.lead')}</p>
      </div>
      <form class="login-f" id="lf" novalidate>
        <div class="fld">
          <label class="lbl" for="lf-id">${t('app.login.ident')}</label>
          <input class="in in--ltr" id="lf-id" name="ident" type="text" inputmode="email" autocomplete="username" autocapitalize="off" spellcheck="false" required placeholder="${esc(t('app.login.ident.ph'))}">
        </div>
        <div class="fld">
          <label class="lbl" for="lf-pw">${t('app.login.secret')}</label>
          <div class="pw">
            <input class="in in--ltr" id="lf-pw" name="secret" type="password" autocomplete="current-password" autocapitalize="off" spellcheck="false" required placeholder="${esc(t('app.login.secret.ph'))}">
            <button class="pw-t" id="pw-t" type="button" aria-controls="lf-pw" aria-pressed="false" aria-label="${esc(t('app.login.show'))}" title="${esc(t('app.login.show'))}">${icon('eye', { size: 18 })}</button>
          </div>
          <p class="fld-h">${t('app.login.secret.help')}</p>
        </div>
        <p class="login-err" id="lerr" role="alert" aria-live="assertive"></p>
        <button class="b b--or b--l" id="lsub" type="submit"><span class="spin" aria-hidden="true"></span><span class="b-t">${t('app.login.submit')}</span></button>
      </form>
      <p class="muted login-foot">${t('app.login.noaccount')} <a href="${RESERVE}">${t('app.cta.reserve')}</a></p>
    </section>
    <aside class="login-art" id="lart" aria-hidden="true">
      <figure class="la-screen"><video id="lart-v" poster="../video/m1-l1.jpg" muted loop playsinline preload="none"></video></figure>
      <div class="login-art-cap"><span>${t('app.login.art')}</span></div>
    </aside>
  </div>`;
  const f = $('#lf');
  const err = $('#lerr');
  const pw = $('#lf-pw');
  $('#pw-t').addEventListener('click', (e) => {
    const b = e.currentTarget;
    const show = pw.type === 'password';
    pw.type = show ? 'text' : 'password';
    b.setAttribute('aria-pressed', String(show));
    const label = t(show ? 'app.login.hide' : 'app.login.show');
    b.setAttribute('aria-label', label);
    b.title = label;
    b.innerHTML = show ? EYE_OFF : icon('eye', { size: 18 });
    pw.focus();
  });
  const busy = (btn, on) => {
    btn.disabled = on;
    btn.classList.toggle('is-busy', on);
    btn.setAttribute('aria-busy', String(on));
    const tx = $('.b-t', btn);
    if (on) {
      btn.dataset.label = tx.textContent;
      tx.textContent = t('app.login.loading');
    } else if (btn.dataset.label) tx.textContent = btn.dataset.label;
  };
  const fail = (r) => {
    err.textContent = t({ suspended: 'app.login.err.suspended', rate: 'app.login.err.rate', offline: 'app.login.err.offline' }[r?.error] || 'app.login.err.bad');
    f.classList.remove('is-shake');
    void f.offsetWidth;
    f.classList.add('is-shake');
  };
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const d = Object.fromEntries(new FormData(f).entries());
    if (!String(d.ident || '').trim() || !String(d.secret || '').trim()) {
      err.textContent = t('app.login.err.empty');
      (String(d.ident || '').trim() ? pw : $('#lf-id')).focus();
      return;
    }
    err.textContent = '';
    const btn = $('#lsub');
    busy(btn, true);
    let r;
    try {
      r = await S.loginStudent(d.ident, d.secret);
    } catch (x) {
      console.warn('Connexion', x);
      r = { error: 'bad' };
    }
    if (!r?.student) {
      busy(btn, false);
      fail(r);
      return;
    }
    me = r.student;
    // Première connexion avec le code : l'étudiant crée tout de suite son mot de passe
    if (!me.hasPassword && !me.protected && !S.isDemo(me)) return viewNewPw(d.secret, enterSpace);
    enterSpace();
  });
  const enterSpace = () => {
    // Programme reçu avant la connexion (aucun, ou celui d'une démo) : la page se recharge avec celui du compte
    if (COURS.role !== 'student' && COURS.role !== 'admin') {
      if (location.hash !== '#/' && location.hash !== '') history.replaceState(null, '', `${location.pathname}${location.search}#/`);
      return location.reload();
    }
    FAQ.setPro(S.member().faq);
    bot();
    if (location.hash !== '#/' && location.hash !== '') location.hash = '#/';
    else route();
  };
  const art = $('#lart');
  // Grand écran : l'extrait réel de la leçon 1 tourne en boucle, sans le son
  if (getComputedStyle(art).display !== 'none') {
    const v = $('#lart-v');
    v.src = '../video/m1-l1.mp4';
    if (!reduce) v.play().catch(() => {});
    stop.push(() => v.pause());
  }
  const g = G();
  if (g) g.from('.login-box > *', { y: 18, autoAlpha: 0, duration: 0.8, ease: 'expo.out', stagger: 0.06, clearProps: 'all' });
}

/** Première connexion : le code ne sert qu'une fois, l'étudiant choisit son mot de passe avant d'entrer. */
function viewNewPw(code, done) {
  setTitle(t('app.pw.first.t'));
  const ident = me.email || me.phone || '';
  const fld = (id, label) => `<div class="fld"><label class="lbl" for="${id}">${label}</label><input class="in in--ltr" id="${id}" type="password" autocomplete="new-password" autocapitalize="off" spellcheck="false" required></div>`;
  root.innerHTML = `
  <div class="login login--one">
    <section class="login-box">
      <div class="login-top"><span class="ha-logo">${logoInner()}</span></div>
      <div class="login-intro">
        <p class="card-k">${icon('key', { size: 13 })} ${t('app.pw.first.k')}</p>
        <h1>${t('app.pw.first.t')}</h1>
        <p class="muted">${t('app.pw.first.x')}</p>
      </div>
      <form class="login-f" id="npf" novalidate>
        <div class="fld"><label class="lbl" for="np-id">${t('app.pw.first.id')}</label><input class="in in--ltr" id="np-id" type="text" name="username" autocomplete="username" value="${esc(ident)}" readonly></div>
        ${fld('np-1', t('app.pw.first.p1'))}
        ${fld('np-2', t('app.pw.first.p2'))}
        <label class="np-show"><input type="checkbox" id="np-show"> ${t('app.pw.first.show')}</label>
        <p class="login-err" id="np-err" role="alert" aria-live="assertive"></p>
        <button class="b b--or b--l" id="np-sub" type="submit"><span class="spin" aria-hidden="true"></span><span class="b-t">${t('app.pw.save.create')}</span></button>
        <button class="b b--s np-later" id="np-later" type="button" hidden>${t('app.pw.first.later')}</button>
      </form>
    </section>
  </div>`;
  const [a, b, err, btn] = ['#np-1', '#np-2', '#np-err', '#np-sub'].map((q) => $(q));
  a.focus();
  $('#np-show').addEventListener('change', (e) => [a, b].forEach((x) => (x.type = e.target.checked ? 'text' : 'password')));
  $('#np-later').addEventListener('click', done);
  $('#npf').addEventListener('submit', async (e) => {
    e.preventDefault();
    err.textContent = '';
    const v = a.value.trim();
    if (v.length < 8) return (err.textContent = t('app.pw.err.short')), a.focus();
    if (v !== b.value.trim()) return (err.textContent = t('app.pw.err.same')), b.focus();
    btn.disabled = true;
    btn.classList.add('is-busy');
    const r = await S.setPassword(code, v);
    btn.disabled = false;
    btn.classList.remove('is-busy');
    if (r.error) {
      // Réseau coupé : il peut entrer quand même, l'accueil le lui rappellera
      err.textContent = t(r.error === 'rate' ? 'app.pw.err.rate' : 'app.pw.err.offline');
      $('#np-later').hidden = false;
      return;
    }
    refreshMe();
    toast(`${icon('check', { size: 18 })} ${t('app.pw.first.ok')}`, 3600);
    setTimeout(done, 900);
  });
}
/** Accueil : rappel tant que l'étudiant se connecte encore avec son code. */
const pwNudge = () =>
  me.hasPassword || me.protected || S.isDemo(me)
    ? ''
    : `<a class="card ask-card" href="#/profil" data-gopw><span class="ask-ic">${icon('key', { size: 20 })}</span><span class="ask-t"><b>${t('app.pw.first.t')}</b><small>${t('app.pw.nudge')}</small></span>${arrow(16)}</a>`;

/** Groupe Telegram : lien réglé par l'équipe, envoyé par le serveur aux seuls étudiants avec un accès en cours. */
const tgUrl = () => {
  const u = S.isDemo(me) ? '' : S.member().telegram || '';
  return /^https:\/\/(t|telegram)\.me\//i.test(u) ? u : '';
};
const tgCard = () =>
  tgUrl()
    ? `<a class="card ask-card ask-card--tg" href="${esc(tgUrl())}" target="_blank" rel="noopener"><span class="ask-ic">${icon('send', { size: 20 })}</span><span class="ask-t"><b>${t('app.tg.t')}</b><small>${t('app.tg.x')}</small></span><span class="ask-go">${t('app.tg.cta')}</span></a>`
    : '';

/* ------------------------------------------------------------------ */
/* Compte démo de 24 h                                                 */
/* ------------------------------------------------------------------ */

const trialPack = (f) => t({ creative: 'track.creative', ia: 'track.ia', dev: 'app.trial.dev', both: 'app.trial.both', all: 'app.trial.all' }[f] || 'app.trial.both');
const tactile = () => matchMedia('(pointer: coarse)').matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
/** Lien WhatsApp « confirmer ma commande » (réglages ; 213784301814 si vide). Téléphone : même onglet, wa.me ouvre l'application. */
function trialWa(st) {
  const n = String(S.settings().whatsapp || '').replace(/\D/g, '') || '213784301814';
  const href = `https://wa.me/${n}?text=${encodeURIComponent(t('app.trial.waMsg', { formule: trialPack(st?.trial?.formation) }))}`;
  return `href="${esc(href)}"${tactile() ? '' : ' target="_blank" rel="noopener"'}`;
}
/** « 18 h 05 min » / « 12 min » */
function trialLeftText(ms) {
  const m = Math.max(0, Math.ceil(ms / 60000));
  const h = Math.floor(m / 60);
  return h ? t('app.trial.hm', { h: num(h), m: pad2(m % 60) }) : t('app.trial.m', { m: num(m) });
}
/** Le texte du bandeau, avec le temps restant mis à jour chaque minute (span.trial-left). */
function trialBar(st) {
  const left = S.trialLeft(st);
  const [a, b] = t('app.trial.bar', { left: '\u0000' }).split('\u0000');
  return `<div class="trial-bar" role="note"><span class="trial-bar-k">${icon('clock', { size: 14 })}<b>${t('app.trial.pill')}</b></span><span class="trial-bar-t">${esc(a)}<b class="trial-left">${esc(trialLeftText(left))}</b>${esc(b || '')}</span><a class="trial-bar-wa" ${trialWa(st)}>${icon('whatsapp', { size: 15 })}<span>${t('app.trial.wa')}</span></a></div>`;
}
let trialTimer = 0;
function tickTrial() {
  clearInterval(trialTimer);
  if (!me?.trial) return;
  trialTimer = setInterval(() => {
    const left = S.trialLeft(me);
    if (left == null) return clearInterval(trialTimer);
    if (left <= 0) {
      clearInterval(trialTimer);
      return route();
    }
    $$('.trial-left').forEach((el) => (el.textContent = trialLeftText(left)));
  }, 30000);
}

/**
 * Ancien lien du compte démo en libre-service (app/?demo=1, #/essai) : fermé. Retour à la landing d'où vient le
 * visiteur (src=ia : /ia/), avec la langue, la formule et les UTM. Aucun compte n'est créé.
 */
function toLanding() {
  const q = new URLSearchParams(location.search);
  const out = new URLSearchParams();
  for (const k of ['lang', 'plan', 'utm_source', 'utm_campaign', 'utm_content']) if (q.get(k)) out.set(k, q.get(k));
  if (!out.has('lang') && lang !== 'fr') out.set('lang', lang);
  const qs = String(out);
  location.replace(`${q.get('src') === 'ia' ? '../ia/' : '../'}${qs ? `?${qs}` : ''}`);
}

/**
 * Démo de 24 h ouverte par l'équipe depuis la fiche d'une inscription (lien app/?essai=<clé> envoyé sur WhatsApp) :
 * le serveur renvoie la démo de cette inscription, rien n'est créé ici. Un vrai compte connecté n'est pas remplacé.
 */
async function openTrial(key) {
  const clean = () => history.replaceState(null, '', `${location.pathname}${lang !== 'fr' ? `?lang=${lang}` : ''}#/`);
  if (!me || S.isDemo(me)) {
    try {
      const r = await api('POST', 'demo/open', { key });
      me = S.startTrial({ id: r.id, until: r.until, name: r.name, formation: r.formation });
    } catch {}
  }
  clean();
  if (me && S.isDemo(me) && !COURS.role && S.trialLeft(me) > 0) return location.reload();
  route();
}

/** L'essai de 24 h est terminé : confirmer sa commande sur WhatsApp (main à main, CCP ou BaridiMob). */
function viewTrialEnd() {
  setTitle(t('app.trial.endTitle'));
  root.innerHTML = `
  <div class="login trial">
    <section class="login-box trial-end">
      <div class="login-top"><a class="ha-logo" href="../">${logoInner()}</a>${switcher('lang-sw')}</div>
      <div class="login-intro">
        <p class="card-k">${icon('clock', { size: 13 })} ${t('app.trial.pill')}</p>
        <h1>${t('app.trial.endH')}</h1>
        <p class="muted">${t('app.trial.end')}</p>
      </div>
      <a class="b b--l trial-wa" ${trialWa(me)}>${icon('whatsapp', { size: 18 })} ${t('app.trial.wa')}</a>
      <p class="muted login-foot"><a href="${RESERVE}">${t('app.trial.site')}</a> · <button class="linkish" type="button" id="tout">${t('app.logout')}</button></p>
    </section>
  </div>`;
  $('#tout').addEventListener('click', () => {
    S.logout();
    oublierCours();
    me = null;
    route();
  });
}

/* ------------------------------------------------------------------ */
/* Coquille                                                            */
/* ------------------------------------------------------------------ */

function setTitle(s) {
  document.title = `${s} — Hooked Academy`;
}

function shell(active, html, { track = '' } = {}) {
  const demo = S.isDemo(me);
  const PP = progressAll(me);
  const st = S.streak(me.progress.days);
  const initial = demo ? t('app.demo.initial') : (me.firstName || me.name || 'H').trim()[0] || 'H';
  const isOn = (k) => (active === k ? 'aria-current="page"' : '');
  const trackActive = (id) => active === `track:${id}` || active === `lesson:${id}`;
  const lv = S.level(me.progress.xp);
  // Une formation dans la barre latérale : son image, son nom, et une seule information (l'avancement, ou son état)
  const sideCourse = (x) => {
    const later = soon(x.id);
    const own = !later && !demo && !notOwned(x.id);
    const state = later ? t('app.soon.side') : demo ? t('app.demo.side', { n: PP[x.id].open.length }) : own ? '' : S.trackExpired(me, x.id) ? t('app.pack.expired.short') : t('app.pv.side', { n: num(S.PREVIEW[x.id].length) });
    return `<a class="nv sd-c${later ? ' is-later' : ''}" data-track="${x.id}" href="#/parcours/${x.id}" aria-label="${esc(`${trName(x.id)}, ${state || pc(PP[x.id].pct)}`)}" ${trackActive(x.id) ? 'aria-current="page"' : ''}>
            <img src="${coverOf(x.id, 640)}" alt="" width="46" height="46" loading="lazy" decoding="async" data-fb>
            <span class="sd-t"><b>${esc(t(`ct.nom.${x.id}`))}</b>${state ? `<small>${state}</small>` : `<span class="sd-bar"><i style="width:${(PP[x.id].pct * 100).toFixed(1)}%"></i></span>`}</span>
            ${own ? `<span class="sd-p">${pc(PP[x.id].pct)}</span>` : ''}
          </a>`;
  };
  const tabs = [
    ['#/', 'home', t('app.nav.home'), active === 'home'],
    [`#/parcours/${active.startsWith('track:') || active.startsWith('lesson:') ? active.split(':')[1] : lastTrack()}`, 'map', t('app.nav.path'), active.startsWith('track:') || active.startsWith('lesson:')],
    ['#/prompts', 'wand', t('app.nav.prompts.short'), active === 'prompts', 'tab-ps'],
    ['#/ressources', 'book', t('app.nav.resources'), active === 'res'],
    ['#/profil', 'user', t('app.nav.profile'), active === 'profile' || active === 'help' || active === 'tools'],
  ];
  root.innerHTML = `${RING_DEF}
  <a class="skip" href="#main">${t('app.skip')}</a>
  <div class="sh${demo ? ' is-demo' : ''}">
    <aside class="side" aria-label="${esc(t('app.nav.label'))}">
      <a class="ha-logo" href="../" aria-label="Hooked Academy">${logoInner()}</a>
      <nav class="side-nav" aria-label="${esc(t('app.nav.label'))}">
        <a class="nv" href="#/" ${isOn('home')}>${icon('home', { size: 20 })}<span>${t('app.nav.home')}</span></a>
        <a class="nv sd-ps" href="#/prompts" ${isOn('prompts')}>${icon('wand', { size: 20 })}<span>${t('app.nav.prompts')}</span></a>
        <p class="sd-k">${t('app.nav.mine')}</p>
        ${TRACKS.map(sideCourse).join('')}
        <p class="sd-k">${t('app.nav.practice')}</p>
        <a class="nv" href="#/ressources" ${isOn('res')}>${icon('book', { size: 20 })}<span>${t('app.nav.resources')}</span>${demo ? icon('lock', { size: 14, cls: 'nv-lk' }) : ''}</a>
        <a class="nv" href="#/outils" ${isOn('tools')}>${icon('sparkles', { size: 20 })}<span>${t('app.nav.tools')}</span></a>
        <a class="nv" href="#/aide" ${isOn('help')}>${icon('help', { size: 20 })}<span>${t('app.nav.help')}</span></a>
        ${tgUrl() ? `<a class="nv" href="${esc(tgUrl())}" target="_blank" rel="noopener">${icon('send', { size: 20 })}<span>${t('app.tg.nav')}</span>${icon('arrow', { size: 14, cls: 'i-ext' })}</a>` : ''}
      </nav>
      <div class="side-foot">
        ${LAB ? `<a class="nv" href="https://hooked-lab.com" target="_blank" rel="noopener">${markSVG({ lab: true, cls: 'side-lab' }).replace('<svg', '<svg width="20" height="20"')}<span>Hooked Lab</span>${icon('arrow', { size: 14, cls: 'i-ext' })}</a>` : ''}
        <button class="nv nv-app" type="button" data-pwa-install ${installable() ? '' : 'hidden'}>${icon('download', { size: 20 })}<span>${t('pwa.install')}</span></button>
        <a class="sd-me" href="#/profil" ${isOn('profile')}>
          <span class="av" aria-hidden="true">${esc(initial.toUpperCase())}</span>
          <span class="sd-t"><b>${esc(demo ? t('app.demo.name') : me.firstName || me.name || t('app.nav.profile'))}</b>${demo ? `<small>${t('app.nav.profile')}</small>` : `<small>${t(`level.${lv.i}`)}</small><span class="sd-bar"><i style="width:${(lv.pct * 100).toFixed(1)}%"></i></span>`}</span>
          ${icon('arrow', { size: 15, cls: 'i-dir' })}
        </a>
        <p class="sd-l"><a href="../">${t('app.nav.site')}</a><a href="../admin/" data-team ${isTeam() ? '' : 'hidden'}>${t('app.nav.team')}</a></p>
      </div>
    </aside>
    <div class="sh-b">
      <header class="top-wrap">
        ${
          demo && me.trial
            ? trialBar(me)
            : demo
            ? `<div class="demo-bar" role="note"><span class="demo-bar-k">${icon('lock', { size: 14 })}<b>${t('app.demo.pill')}</b></span><span class="demo-bar-t">${t('app.demo.bar')}</span><a class="demo-bar-cta" href="${RESERVE}">${t('app.cta.reserve')}${arrow(14)}</a></div>`
            : ''
        }
        <div class="top">
          <a class="ha-logo" href="#/" aria-label="${esc(t('app.nav.home'))}">${logoInner()}</a>
          ${
            demo
              ? ''
              : `<span class="streak" title="${esc(t('app.streak.title'))}">${icon('fire', { size: 18 })}<b>${num(st)}</b></span>
          <span class="xp" title="${esc(t(`level.${S.level(me.progress.xp).i}`))}"><span aria-hidden="true">⚡</span><b id="xp-v">${num(me.progress.xp)}</b> XP</span>`
          }
          <button class="th-btn" type="button" data-theme-toggle aria-label="${esc(t(getTheme() === 'light' ? 'app.theme.toDark' : 'app.theme.toLight'))}" title="${esc(t(getTheme() === 'light' ? 'app.theme.toDark' : 'app.theme.toLight'))}">${icon('sun', { size: 18, cls: 'i-sun' })}${icon('moon', { size: 18, cls: 'i-moon' })}</button>
          ${langMenu()}
          <a class="av" href="#/profil" aria-label="${esc(t('app.nav.profile'))}">${esc(initial.toUpperCase())}</a>
        </div>
      </header>
      <main class="main" id="main" tabindex="-1" ${track ? `data-track="${track}"` : ''}>${html}</main>
    </div>
  </div>
  <nav class="tabs" aria-label="${esc(t('app.nav.label'))}">${tabs.map(([h, ic, label, on, cls]) => `<a href="${h}" ${cls ? `class="${cls}"` : ''} ${on ? 'aria-current="page"' : ''}>${icon(ic, { size: 21 })}<span>${label}</span></a>`).join('')}</nav>`;
  window.scrollTo(0, 0);
  animateRings(root);
}

function enter(sel) {
  const g = G();
  if (!g) return;
  const els = $$(sel).slice(0, 16);
  if (els.length) g.from(els, { y: 24, autoAlpha: 0, duration: 0.7, ease: 'expo.out', stagger: 0.05, clearProps: 'transform,opacity,visibility' });
}

/* ------------------------------------------------------------------ */
/* Accueil : deux produits distincts                                   */
/* ------------------------------------------------------------------ */

function greet() {
  const h = new Date().getHours();
  return t(h < 12 ? 'app.hi.morning' : h < 18 ? 'app.hi.day' : 'app.hi.evening');
}

/** Icône dessinée du moment de la journée, à la place d'un emoji : lever du soleil le matin, soleil l'après-midi, lune le soir et la nuit. */
let hiN = 0;
function timeIcon() {
  const h = new Date().getHours();
  const k = h >= 5 && h < 12 ? 'rise' : h >= 12 && h < 18 ? 'sun' : 'moon';
  const id = `hi-g${++hiN}`;
  const g = `url(#${id})`;
  const star = (x, y, r) => `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`;
  const body = {
    rise: `<g class="hi-up"><path class="hi-rays" fill="none" stroke="${g}" stroke-width="3" stroke-linecap="round" d="M24 20v-5M31 21.9l2.5-4.3M17 21.9l-2.5-4.3M36.1 27l4.3-2.5M11.9 27l-4.3-2.5"/><path d="M14 34a10 10 0 0 1 20 0Z" fill="${g}"/></g><path fill="none" stroke="${g}" stroke-width="3" stroke-linecap="round" d="M5 34h38"/><path class="hi-sea" fill="none" stroke="${g}" stroke-width="3" stroke-linecap="round" d="M13 40.5h22"/>`,
    sun: `<path class="hi-rays" fill="none" stroke="${g}" stroke-width="3" stroke-linecap="round" d="M24 4.5v5M24 38.5v5M4.5 24h5M38.5 24h5M10.2 10.2l3.5 3.5M34.3 34.3l3.5 3.5M10.2 37.8l3.5-3.5M34.3 13.7l3.5-3.5"/><circle cx="24" cy="24" r="9.5" fill="${g}"/>`,
    moon: `<path class="hi-moon" d="M21.62 10.01A16 16 0 1 0 37.41 30.3A13 13 0 0 1 21.62 10.01Z" fill="${g}"/><path class="hi-star" d="${star(39.5, 9, 4.5)}" fill="${g}"/><path class="hi-star hi-star--2" d="${star(44, 20.5, 2.6)}" fill="${g}"/>`,
  }[k];
  return `<svg class="hi-ic hi-ic--${k}" viewBox="0 0 48 48" width="48" height="48" aria-hidden="true" focusable="false"><defs><linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="6" y1="4" x2="42" y2="44"><stop class="hi-s1" offset="0"/><stop class="hi-s2" offset="1"/></linearGradient></defs>${body}</svg>`;
}

function voiceChip(l) {
  if (lang === 'fr') return l.voice || l.audio ? `<span class="chip chip--ok">${icon('mic', { size: 13 })} ${t('app.voice.darija')}</span>` : '';
  return l.audio || (l.screen && !l.soon) ? `<span class="chip chip--ok">${icon('mic', { size: 13 })} ${t('app.voice.darija')}</span>` : '';
}

function contCard(P, { demo = false } = {}) {
  const l = P.next;
  if (!l) return '';
  return `<a class="card cont" data-track="${P.track}" href="#/lecon/${l.id}" aria-label="${esc(`${t(P.resume ? 'app.home.resume' : demo ? 'app.home.start' : 'app.home.continue')} : ${l.title}`)}">
    <div class="cont-stage" id="cont-stage"><span class="cont-shade" aria-hidden="true"></span></div>
    <div class="cont-b">
      <div>
        <p class="cont-k">${trName(P.track)}</p>
        <h2>${esc(l.title)}</h2>
        <p class="cont-meta">${lessonN(l.n)} · ${durOf(l)}</p>
      </div>
      <span class="b b--or cont-go" aria-hidden="true">${icon('play', { size: 16 })} ${t(P.resume ? 'app.home.resume' : demo ? 'app.home.start' : 'app.home.continue')}</span>
    </div>
  </a>`;
}

/**
 * Ce que montrent la carte de l'accueil et la bannière d'une formation (assets/js/cartes.js), selon l'accès de l'élève
 * et son avancement.
 */
function trackState(tr, P, demo) {
  const later = soon(tr.id);
  const own = !later && (demo || !notOwned(tr.id));
  const taille = [t('app.n.modules', { n: coreModulesOf(tr.id).length }), t('app.n.lessons', { n: P.total })].join(t('ct.sep'));
  const o = { id: tr.id, titre: trName(tr.id), cover: coverOf(tr.id, 960), segs: P.mods.map((x) => (own && !demo ? x.pct : 0)), pct: '', ligne: taille, lock: !own };
  if (later) return { ...o, act: { ic: 'clock', k: t('app.soon.side'), titre: t('app.soon.short') } };
  if (demo) {
    const l = P.open[0] || P.next;
    return { ...o, ligne: `${t('app.n.lessons', { n: P.total })}${t('ct.sep')}${t('ct.demo', { n: num(P.open.length) })}`, segs: null, act: { href: `#/lecon/${l.id}`, img: thumb(l), ic: 'play', k: t('app.demo.openLesson'), titre: l.title } };
  }
  if (!own) {
    // Pas dans le pack (ou accès terminé) : les vidéos offertes, puis ajouter la formation par WhatsApp
    const exp = S.trackExpired(me, tr.id);
    const pv = pvOf(tr.id);
    const wa = waUpgrade(tr.id);
    if (exp || !pv.next) return { ...o, act: { href: wa, ext: true, ic: exp ? 'lock' : 'gift', go: 'whatsapp', k: t(exp ? 'app.pack.expired.short' : 'app.pv.all'), titre: addLabel(tr.id) } };
    const l = pv.next.lesson;
    return { ...o, act: { href: `#/lecon/${l.id}`, img: thumb(l), ic: 'play', k: t('app.pv.card', { d: num(pv.d), n: num(pv.n) }), titre: l.title }, plus: { href: wa, texte: addLabel(tr.id) } };
  }
  if (P.complete) return { ...o, fini: true, pct: pc(1), ligne: t('ct.all', { n: num(P.total) }), act: { href: `#/lecon/${P.list[0].id}`, img: thumb(P.list[0]), ic: 'repeat', k: t('ct.done'), titre: t('app.track.again') } };
  return { ...o, pct: pc(P.pct), ligne: t('ct.count', { n: P.done, total: num(P.total) }), act: { href: `#/lecon/${P.next.id}`, img: thumb(P.next), ic: 'play', k: t(P.resume ? 'app.home.resume' : P.done ? 'app.home.continue' : 'app.home.start'), titre: P.next.title } };
}
const productCard = (tr, P, demo) => CF.carte(trackState(tr, P, demo));

function viewHome() {
  const demo = S.isDemo(me);
  const PP = progressAll(me);
  setTitle(t('app.title.home'));
  if (demo) return viewHomeDemo(PP);
  // Les badges déjà mérités (séries, paliers) arrivent dès l'accueil, sans attendre la prochaine leçon
  checkBadges(me);
  refreshMe();
  let heroT = lastTrack();
  if (notOwned(heroT) || soon(heroT)) heroT = TRACKS.find((x) => !notOwned(x.id) && !soon(x.id))?.id || heroT;
  if (PP[heroT].complete) heroT = TRACKS.find((x) => !PP[x.id].complete && !notOwned(x.id) && !soon(x.id))?.id || heroT;
  const hero = PP[heroT];
  const today = todayCtx(heroT, hero);
  const name = esc(me.firstName || me.name || '');
  shell(
    'home',
    `<div class="dash dash--me">
      <h1 class="hi">${greet()}${name ? `${AR ? '،' : ','} <span class="hi-nw">${name}${timeIcon()}</span>` : timeIcon()}</h1>
      ${pwNudge()}
      ${contCard(hero)}
      ${E.todayCard(me, today)}
      <section class="prods" aria-labelledby="prods-h">
        <h2 class="hi-2" id="prods-h">${t('app.home.courses')}</h2>
        <div class="kfs">${TRACKS.map((x) => productCard(x, PP[x.id], false)).join('')}</div>
      </section>
      ${
        LAB
          ? `<a class="card lab-card" href="https://hooked-lab.com" target="_blank" rel="noopener">
        <span class="lc-m">${markSVG({ lab: true })}</span>
        <div><p class="card-k">Hooked Lab</p><h3>${t('app.lab.title')}</h3><p class="muted">${t('app.lab.text')}</p></div>
      </a>`
          : ''
      }
    </div>`,
  );
  bindTodayCard(today, hero);
  const g = G();
  if (g) g.from('.dash > *', { y: 30, autoAlpha: 0, duration: 0.8, ease: 'expo.out', stagger: 0.06, clearProps: 'transform,opacity,visibility' });
  stop.push(livePreview($('#cont-stage'), hero.next.id, { from: 0, to: 9 }), CF.animer($('.kfs')));
}

/** Branche le bloc « Aujourd'hui » ; changer d'objectif ne redessine que ce bloc. */
function bindTodayCard(ctx, hero) {
  E.bindToday($('.el-today'), {
    rerender: () => {
      $('.el-today').outerHTML = E.todayCard(me, ctx, { open: true });
      bindTodayCard(ctx, hero);
    },
    toast,
    review: () =>
      E.openReview(me, {
        next: hero.complete ? null : hero.next,
        onXP: (n) => {
          const before = me.progress.xp;
          gainXP(n);
          levelCheck(before);
        },
        onEnd: () => {
          checkBadges(me);
          refreshMe();
          if (!location.hash || location.hash === '#/') viewHome();
        },
      }),
  });
}

/** Ce que le bloc « Aujourd'hui » montre : la formation en cours, ce qu'il en reste, la dernière leçon pour l'exercice. */
function todayCtx(heroT, hero) {
  const L = me.progress.lessons;
  // L'exercice : la dernière leçon terminée dont la to-do n'est pas faite (sinon la dernière terminée)
  const doneL = LESSONS.filter((l) => L[l.id]?.done && (l.todo || []).length).sort((a, b) => String(L[b.id].at || '').localeCompare(String(L[a.id].at || '')));
  const ex = doneL.find((l) => !L[l.id].todoDone) || null;
  return {
    track: notOwned(heroT) || soon(heroT) ? '' : trName(heroT),
    left: hero.total - hero.done,
    lastDone: ex?.id || '',
  };
}

/** Les quatre chiffres de l'élève (profil). */
function statsRow(PP) {
  const sum = (f) => TRACKS.reduce((s, x) => s + f(PP[x.id]), 0);
  const qN = sum((p) => p.quizN);
  const cell = (ic, v, k) => `<div class="card stat"><i>${icon(ic, { size: 18 })}</i><b>${v}</b><span>${t(k)}</span></div>`;
  return `<div class="stats">
      ${cell('check', num(sum((p) => p.done)), 'app.stat.done')}
      ${cell('clock', num(Math.round(sum((p) => p.seconds) / 60)), 'app.stat.minutes')}
      ${cell('target', qN ? pc(sum((p) => p.quizAvg * p.quizN) / qN) : '—', 'app.stat.quiz')}
      ${cell('trophy', num(me.progress.badges.length), 'app.stat.badges')}
    </div>`;
}

/** Carte d'accueil du studio de prompts. */
function studioCard() {
  return `<a class="card ps-promo" href="#/prompts">
    <span class="ps-promo-ic">${icon('wand', { size: 26 })}</span>
    <span class="ps-promo-t"><span class="card-k">${t('app.nav.prompts')} <em class="nv-new">${t('app.nav.new')}</em></span><b>${t('app.ps.promo.t')}</b><span class="muted">${t('app.ps.promo.x')}</span></span>
    <span class="ps-promo-go"><span class="ps-promo-gl">${t('app.ps.promo.cta')}</span> ${arrow(16)}</span>
  </a>`;
}

function viewHomeDemo(PP) {
  const heroT = lastTrack();
  const hero = PP[heroT];
  shell(
    'home',
    `<div class="dash dash--demo">
      <section class="card hello hello--demo">
        <div class="hello-deco" aria-hidden="true">${markSVG()}</div>
        <p class="card-k">${icon('eye', { size: 14 })} ${t('app.demo.kicker')}</p>
        <h1>${t('app.demo.home.title')}</h1>
        <p class="hello-lead">${t('app.demo.home.lead')}</p>
        <div class="hello-cta"><a class="b b--or" href="${RESERVE}">${t('app.cta.reserve')}</a><a class="b" href="#/parcours/${heroT}">${icon('map', { size: 16 })} ${t('app.demo.home.path')}</a></div>
      </section>
      ${contCard(hero, { demo: true })}
      ${studioCard()}
      <section class="prods" aria-labelledby="prods-h">
        <div class="sec-h"><div><h2 id="prods-h">${t('app.home.courses')}</h2><p>${t('app.demo.courses.sub')}</p></div></div>
        <div class="kfs">${TRACKS.map((x) => productCard(x, PP[x.id], true)).join('')}</div>
      </section>
    </div>`,
  );
  const g = G();
  if (g) g.from('.dash > *', { y: 30, autoAlpha: 0, duration: 0.8, ease: 'expo.out', stagger: 0.07, clearProps: 'transform,opacity,visibility' });
  stop.push(livePreview($('#cont-stage'), hero.next.id, { from: 0, to: 9 }), CF.animer($('.kfs')));
}

function cohortOf(st) {
  if (S.isDemo(st)) return t('app.demo.cohort');
  if (st.role === 'formateur') return t('app.role.trainer');
  return st.cohort || 'Hooked Academy';
}

function badgeHTML(k) {
  const b = S.BADGES[k];
  const on = me.progress.badges.includes(k);
  const name = t(`badge.${k}`);
  const desc = t(`badge.${k}.d`);
  return `<div class="bdg ${on ? 'is-on' : ''}" title="${esc(desc)}"><div class="bdg-in"><span class="bdg-ic">${icon(on ? b.icon : 'lock', { size: 24 })}</span><b>${esc(name)}</b><span>${esc(desc)}</span><span class="sr-only">${t(on ? 'app.badge.on' : 'app.badge.off')}</span></div></div>`;
}

/* ------------------------------------------------------------------ */
/* Parcours : une vue par formation                                    */
/* ------------------------------------------------------------------ */

function trackSwitch(active, PP, demo) {
  return `<nav class="trk-sw" aria-label="${esc(t('app.track.switch'))}">${TRACKS.map(
    (x) => `<a href="#/parcours/${x.id}" data-track="${x.id}" aria-label="${esc(trName(x.id))}" ${x.id === active ? 'aria-current="page"' : ''}>
      <span class="trk-sw-ic">${icon(x.icon, { size: 20 })}</span>
      <span class="trk-sw-t"><b>${t(`ct.nom.${x.id}`)}</b><small>${t('app.n.modules', { n: coreModulesOf(x.id).length })}</small></span>
      ${demo ? '' : `<span class="trk-sw-pc">${pc(PP[x.id].pct)}</span><span class="trk-sw-bar" aria-hidden="true"><i style="width:${(PP[x.id].pct * 100).toFixed(1)}%"></i></span>`}
    </a>`,
  ).join('')}</nav>`;
}

function endCard(trackId) {
  const other = TRACKS.find((x) => x.id !== trackId);
  const cta = trackId === 'creative' ? `<a class="b b--acc-o" href="#/parcours/${other.id}" data-track="${other.id}">${icon(other.icon, { size: 16 })} ${t('app.end.creative.cta')}</a>` : `<a class="b b--acc" href="#/profil">${icon('trophy', { size: 16 })} ${t(`app.end.${trackId}.cta`)}</a>`;
  return `<section class="card trk-end"><span class="trk-end-ic">${icon('trophy', { size: 28 })}</span><div><h2>${t(`app.end.${trackId}.title`)}</h2><p>${t(`app.end.${trackId}.text`)}</p></div>${cta}</section>`;
}

/* Cartes de leçon façon « classroom » : miniature, petite intro, progression */
// Image de la leçon (sans texte, donc la même en FR, EN et AR) ; couverture propre à chaque formation
// Les trois formations ont leurs images (assets/img/lecons/<id>.webp, tools/hooked-academy/images-lecons-prompts.json)
const thumb = (l) => `../assets/img/lecons/${l.id}.webp`;
// Couvertures des formations (?v= : à changer quand l'image change, le navigateur la garde un an)
const COVER_V = { creative: 1, ia: 2, dev: 1 };
const coverOf = (track, w) => `../assets/img/couv-${track}${w ? `-${w}` : ''}.webp?v=${COVER_V[track] || 1}`;
const coverSet = (track) => `${coverOf(track, 640)} 640w, ${coverOf(track, 960)} 960w, ${coverOf(track)} 1280w`;
// Si l'image manque, on retombe sur la capture de la vidéo animée, puis sur l'icône du module.
// (Un écouteur commun : la politique de sécurité de la page bloque les attributs onerror.)
const THUMB_ERR = 'data-fb';
document.addEventListener(
  'error',
  (e) => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement) || !img.hasAttribute('data-fb')) return;
    if (img.src.includes('/lecons/')) img.src = img.src.replace(/assets\/img\/lecons\/(.+)\.webp$/, 'video/vignettes/$1.jpg');
    else img.remove();
  },
  true,
);
const introOf = (l) => l.scenes?.[0]?.sub || l.key?.[0] || '';
const lessonTag = (l, m) => (m.intro && !l.n ? lessonN(0) : `${modName(m)} · ${lessonN(l.n)}`);
/** Formation hors du pack de l'étudiant (ou accès d'un an terminé). */
const notOwned = (track) => !S.isDemo(me) && !S.hasTrack(me, track);
/** Formation pas encore ouverte (data/sites-apps.js) : « bientôt disponible » pour tous, sauf l'équipe et le formateur. */
const soon = (track) => !trackOpen(track) && !me?.protected;
/** Carte « bientôt disponible » d'une formation pas encore ouverte. */
const soonCard = (trackId) => `<section class="card pk-lock pk-soon" data-track="${trackId}">
    <span class="empty-ic">${icon('clock', { size: 24 })}</span>
    <div><h2>${t('app.soon.t', { track: trName(trackId) })}</h2><p>${t('app.soon.x')}</p></div>
  </section>`;
function waUpgrade(track) {
  let wa = '';
  try {
    wa = String(S.settings().whatsapp || '').replace(/\D/g, '');
  } catch {}
  const msg = t(S.trackExpired(me, track) ? 'app.pack.renewMsg' : 'app.pack.addMsg', { track: trName(track) });
  return wa ? `https://wa.me/${wa}?text=${encodeURIComponent(msg)}` : RESERVE;
}
const addLabel = (track) => t(S.trackExpired(me, track) ? 'app.pack.renew' : 'app.pack.add');

/** Leçon vue : terminée, ou regardée aux deux tiers. */
const seenL = (l) => {
  const r = me.progress.lessons[l.id] || {};
  return !!r.done || (r.watched || 0) >= (DUR[l.id] || 1) * 0.66;
};
/** Aperçu offert d'une formation : ses 5 leçons (et leur module), combien sont vues, la prochaine à regarder. */
function pvOf(track) {
  const list = (S.PREVIEW[track] || []).map((id) => findLesson(id)).filter(Boolean);
  const d = list.filter((f) => seenL(f.lesson)).length;
  return { list, d, n: list.length, next: list.find((f) => !seenL(f.lesson)) || null };
}
/** Bandeau d'une leçon regardée grâce à l'aperçu offert. */
function pvBanner(l, track) {
  const pv = pvOf(track);
  const i = pv.list.findIndex((f) => f.lesson.id === l.id);
  const nx = [...pv.list.slice(i + 1), ...pv.list.slice(0, i)].find((f) => !seenL(f.lesson)) || pv.list[i + 1];
  return `<section class="card ls-pv" data-track="${track}">
    <span class="ls-pv-ic">${icon('gift', { size: 22 })}</span>
    <div class="ls-pv-t"><p class="card-k">${t('app.pv.k', { i: num(i + 1), n: num(pv.n) })} · ${trName(track)}</p><p>${t('app.pv.lesson.x', { track: trName(track) })}</p></div>
    <div class="ls-pv-a">${nx ? `<a class="b b--s" href="#/lecon/${nx.lesson.id}">${icon('play', { size: 14 })} ${t('app.pv.next')}</a>` : ''}<a class="b b--acc b--s" href="${waUpgrade(track)}" target="_blank" rel="noopener">${icon('whatsapp', { size: 15 })} ${addLabel(track)}</a></div>
  </section>`;
}

/** Atelier pratique filmé (format long) : pourquoi il dépasse 2 minutes, et ses chapitres cliquables. */
const clock = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
function workshopCard(l) {
  const ch = (l.chap || []).filter((c) => Number.isFinite(c.at) && c.t);
  return `<section class="card ls-wk" aria-labelledby="wk-h">
    <div class="ls-wk-h"><span class="ls-wk-ic">${icon('wand', { size: 20 })}</span><div><p class="card-k" id="wk-h">${t('app.wk.k')}</p><p>${t('app.wk.x')}</p></div></div>
    ${ch.length ? `<h3 class="ls-wk-t">${t('app.wk.chap')}</h3><p class="ls-wk-tip">${t('app.wk.tip')}</p><ol class="ls-wk-ch">${ch.map((c) => `<li><button type="button" data-at="${c.at}"><time dir="ltr">${clock(c.at)}</time><span>${esc(c.t)}</span></button></li>`).join('')}</ol>` : ''}
  </section>`;
}

function lessonCard(l, m, P) {
  const L = me.progress.lessons;
  const open = S.canAccess(me, l.id);
  const rec = L[l.id] || {};
  const done = !!rec.done;
  const cur = open && l.id === P.next?.id && !P.complete;
  const seen = done ? 1 : Math.min(1, (rec.watched || 0) / (DUR[l.id] || 1));
  const state = !open ? 'lock' : done ? 'done' : seen > 0.03 ? 'prog' : 'todo';
  const q = rec.quiz;
  const pv = S.viaPreview(me, l.id);
  const meta = {
    lock: S.isDemo(me) ? t('app.lock.members') : t('app.pack.notIn'),
    done: `${t('app.lc.done')}${q != null ? ` · ${t('app.map.quiz', { s: pc(q) })}` : ''}`,
    prog: t('app.lc.prog', { p: pc(seen) }),
    todo: t('app.lc.todo'),
  }[state];
  const tag = open ? 'a' : 'div';
  return `<${tag} class="lc is-${state}${cur ? ' is-cur' : ''}${pv ? ' is-pv' : ''}" role="listitem" ${open ? `href="#/lecon/${l.id}"` : 'aria-disabled="true"'} style="--c:${m.color}">
    <span class="lc-img"><span class="lc-ph" aria-hidden="true">${icon(m.icon, { size: 34 })}</span><img src="${thumb(l)}" alt="" loading="lazy" decoding="async" ${THUMB_ERR}>
      ${pv ? `<span class="lc-pv">${icon('gift', { size: 13 })} ${t('app.pv.badge')}</span>` : ''}
      <span class="lc-dur">${durOf(l)}</span>
      ${state === 'done' ? `<span class="lc-ok" aria-hidden="true">${icon('check', { size: 15, stroke: 3 })}</span>` : ''}
      <span class="lc-go" aria-hidden="true">${icon(state === 'lock' ? 'lock' : 'play', { size: 20 })}</span>
      ${cur ? `<span class="lc-here">${t('app.map.here')}</span>` : ''}
    </span>
    <span class="lc-b">
      <small class="lc-k">${bdi(lessonN(l.n))}${l.prat ? ` · <span class="lc-prat">${t('app.map.prat')}</span>` : ''}${l.long ? ` · <span class="lc-prat">${t('app.wk.map')}</span>` : ''}${(lang === 'fr' && l.voice) || l.audio || (l.screen && !l.soon) ? ` · ${t('app.map.voice')}` : ''}</small>
      <b class="lc-t">${esc(l.title)}</b>
      <span class="lc-x">${esc(introOf(l))}</span>
      <span class="lc-bar" aria-hidden="true"><i style="width:${(seen * 100).toFixed(0)}%"></i></span>
      <span class="lc-meta">${meta}</span>
    </span>
  </${tag}>`;
}

function moduleHTML(m, P, demo) {
  const L = me.progress.lessons;
  const openHere = m.lessons.filter((l) => S.canAccess(me, l.id));
  const d = m.lessons.filter((l) => L[l.id]?.done).length;
  const pct = m.lessons.length ? d / m.lessons.length : 0;
  const lockedAll = !openHere.length;
  // Parcours compact : seul le module en cours est ouvert (démo : ceux qui ont des leçons ouvertes)
  const open = demo ? openHere.length > 0 : P.next?.module?.id === m.id && !P.complete;
  return `<details class="cmod${lockedAll ? ' is-locked' : ''}" style="--c:${m.color}" id="mod-${m.id}" aria-label="${esc(m.intro ? m.title : `${modName(m)} · ${m.title}`)}"${open ? ' open' : ''}>
    <summary class="cmod-h">
      ${CF.repere(m)}
      <div class="cmod-ht">
        <h2>${esc(m.title)}${m.level === 'avance' ? ` <span class="cmod-lv">${t('app.lc.advanced')}</span>` : ''}</h2>
        <p>${m.ar && !AR ? `<span class="ar" lang="ar">${esc(m.ar)}</span><span class="dot" aria-hidden="true">·</span>` : ''}<span>${demo || lockedAll ? t('app.n.lessons', { n: m.lessons.length }) : t('ct.count', { n: d, total: num(m.lessons.length) })}</span></p>
        ${m.pitch ? `<p class="cmod-p">${esc(m.pitch)}</p>` : ''}
      </div>
      <span class="cmod-end">${lockedAll ? `<span class="lock-tag">${icon('lock', { size: 13 })} ${S.isDemo(me) ? t('app.lock.members') : t('app.pack.notIn')}</span>` : !demo && d === m.lessons.length ? `<span class="done-tag">${icon('check', { size: 14, stroke: 2.6 })}</span>` : ''}<span class="cmod-chev" aria-hidden="true">${icon('arrow', { size: 16, cls: 'i-down' })}</span></span>
    </summary>
    ${demo ? '' : `<div class="cmod-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(pct * 100)}" aria-label="${esc(modName(m))}"><i style="width:${(pct * 100).toFixed(1)}%"></i></div>`}
    <div class="lc-g" role="list">${m.lessons.map((l) => lessonCard(l, m, P)).join('')}</div>
  </details>`;
}

/** Bandeau d'une formation qui n'est pas dans le pack de l'étudiant (ou dont l'accès est terminé). */
function packLock(trackId) {
  if (S.trackExpired(me, trackId))
    return `<section class="card pk-lock" data-track="${trackId}">
    <span class="empty-ic">${icon('lock', { size: 24 })}</span>
    <div><h2>${t('app.pack.expired.t')}</h2><p>${t('app.pack.expired.x', { d: esc(fmtDate(S.trackUntil(me, trackId), { dateStyle: 'long' })) })}</p></div>
    <a class="b b--acc" href="${waUpgrade(trackId)}" target="_blank" rel="noopener">${icon('whatsapp', { size: 16 })} ${t('app.pack.renew')}</a>
  </section>`;
  // Pas dans le pack : l'aperçu offert d'abord (5 vidéos), l'ajout au pack ensuite
  const pv = pvOf(trackId);
  return `<section class="card pk-lock pk-pv" data-track="${trackId}">
    <span class="empty-ic">${icon('gift', { size: 24 })}</span>
    <div><h2>${t('app.pv.lock.t', { n: num(pv.n), track: trName(trackId) })}</h2><p>${t('app.pv.lock.x', { track: trName(trackId), total: num(lessonsOf(trackId).length) })}</p>
      <p class="pv-dots" aria-label="${esc(t('app.pv.seen', { d: num(pv.d), n: num(pv.n) }))}">${pv.list.map((f) => `<i class="${seenL(f.lesson) ? 'on' : ''}" aria-hidden="true"></i>`).join('')}<small aria-hidden="true">${t('app.pv.seen', { d: num(pv.d), n: num(pv.n) })}</small></p></div>
    <div class="pk-acts">${pv.next ? `<a class="b b--acc" href="#/lecon/${pv.next.lesson.id}">${icon('play', { size: 16 })} ${t('app.pv.watch')}</a>` : ''}<a class="b" href="${waUpgrade(trackId)}" target="_blank" rel="noopener">${icon('whatsapp', { size: 16 })} ${t('app.pack.add')}</a></div>
  </section>`;
}

function viewTrack(trackId) {
  const tr = TRK[trackId];
  const PP = progressAll(me);
  const P = PP[trackId];
  const demo = S.isDemo(me);
  const mods = modulesOf(trackId);
  const parts = [...new Set(mods.map((m) => m.part))];
  const partOf = Object.fromEntries(PARTS.map((p) => [p.id, p]));
  setTitle(trName(trackId));
  const o = trackState(tr, P, demo);
  // La barre du bas, comme celle d'une vidéo : un morceau par module, et le point là où l'élève s'est arrêté
  const own = !demo && !o.lock;
  const essai = demo && !soon(trackId); // compte démo : une formation « bientôt disponible » ne se réserve pas
  const cur = own && !P.complete ? P.next.module : null;
  const barre = own ? { segs: P.mods.map((x) => ({ n: x.total, p: x.pct })), at: cur ? P.list.findIndex((l) => l.id === P.next.id) / P.total : null } : null;
  let lastPart = '';
  shell(
    `track:${trackId}`,
    `<div class="trk">
      ${trackSwitch(trackId, PP, demo)}
      ${CF.banniere({
        ...o,
        srcset: coverSet(trackId),
        cover: coverOf(trackId),
        barre,
        ligne: own && !P.done ? t('ct.wait', { n: P.total }) : o.ligne,
        ou: cur ? { k: cur.intro ? '' : t('ct.module', { n: num(cur.n) }), titre: cur.title } : essai ? { titre: t('app.demo.trk.text', { n: P.total }) } : null,
        plus: essai ? { href: RESERVE, texte: t('app.cta.reserve') } : null,
      })}
      ${soon(trackId) ? soonCard(trackId) : notOwned(trackId) ? packLock(trackId) : ''}
      ${!demo && P.complete ? endCard(trackId) : ''}
      <div class="map cls">${mods
        .map((m) => {
          let head = '';
          if (parts.length > 1 && m.part !== lastPart) {
            const p = partOf[m.part];
            head = `<p class="map-part"><span>${t('app.map.part', { n: parts.indexOf(m.part) + 1 })}</span><b>${esc(p?.title || '')}</b></p>`;
          }
          lastPart = m.part;
          return head + moduleHTML(m, P, demo);
        })
        .join('')}</div>
    </div>`,
    { track: trackId },
  );
  const g = G();
  if (g) {
    g.from('.bnr > *, .trk-sw', { y: 22, autoAlpha: 0, duration: 0.8, ease: 'expo.out', stagger: 0.06, clearProps: 'transform,opacity,visibility' });
    $$('.cmod').forEach((mod) => {
      const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        g.from($$('.lc', mod), { y: 26, autoAlpha: 0, duration: 0.6, ease: 'expo.out', stagger: 0.05, clearProps: 'transform,opacity,visibility' });
      });
      io.observe(mod);
      stop.push(() => io.disconnect());
    });
  }
}

/* ------------------------------------------------------------------ */
/* Fichiers de l'équipe (ressources/manifest.json)                     */
/* ------------------------------------------------------------------ */

const KINDS = ['pdf', 'prompt', 'link', 'image', 'file'];
function normItem(x, lessonId) {
  if (!x || typeof x !== 'object') return null;
  const kind = KINDS.includes(String(x.kind || '').toLowerCase()) ? String(x.kind).toLowerCase() : 'file';
  let href = '';
  if (kind === 'link') {
    if (!/^https?:\/\//i.test(String(x.url || ''))) return null;
    href = x.url;
  } else if (x.path) {
    const p = String(x.path).replace(/^\.?\/+/, '');
    if (/^[a-z]+:/i.test(p) || p.includes('..')) return null;
    href = `../${p}`;
  } else if (/^https?:\/\//i.test(String(x.url || ''))) href = x.url;
  if (kind !== 'prompt' && !href) return null;
  if (kind === 'prompt' && !x.text && !href) return null;
  const it = { kind, title: String(x.title || x.file || '').trim() || t('app.file.untitled'), file: x.file || '', href, size: x.size, text: x.text || '', lessonId, team: true };
  // Résumé du cours : il porte le nom de la vidéo, à l'écran et dans les téléchargements
  if (x.fiche) {
    const name = LESSONS.find((l) => l.id === lessonId)?.title || '';
    Object.assign(it, { fiche: true, title: t('app.sum.of', { title: name }), save: fileName(t('app.sum.of', { title: name }), 'pdf') });
  }
  return it;
}
const fileName = (s, e) => `${String(s).replace(/[\\/:*?"<>|#%\u0000-\u001f]+/g, ' ').replace(/\s+/g, ' ').trim()}.${e}`;
/** Documents de la page Ressources ouverts à l'élève : ceux de ses formations en cours, et les communs. */
const FORMATS = { pdf: 'PDF', docx: 'Word', xlsx: 'Excel', zip: 'ZIP' };
function myDocs() {
  const mine = TRACKS.filter((x) => S.hasTrack(me, x.id) && (trackOpen(x.id) || me.protected)).map((x) => x.id);
  if (!DOCS || !mine.length) return [];
  return DOCS.DOCUMENTS.filter((d) => d.t === 'tous' || mine.includes(d.t)).map((d) => {
    const l = d.f[lang] ? lang : 'fr';
    const files = d.f[l]
      .map(([ex, path, size, pages]) => ({ ex, fmt: FORMATS[ex] || ex.toUpperCase(), href: `../${path}`, size, pages, save: fileName(d.n[lang] || d.n.fr, ex) }))
      .sort((a, b) => (b.ex === 'pdf') - (a.ex === 'pdf'));
    return { id: d.id, cat: d.cat, les: d.les || [], title: d.n[lang] || d.n.fr, desc: d.d[lang] || d.d.fr, files, thumb: d.v?.[l] ? `../${d.v[l]}` : '', fr: l !== lang, repris: !!d.repris };
  });
}
function teamItems(lessonId) {
  // Fichiers du dépôt (manifeste) + ressources déposées depuis l'espace équipe (serveur, réservées aux membres)
  const server = (S.member().res?.[lessonId] || []).map((x) => ({ ...x, file: x.name || '', url: x.kind === 'link' ? x.url : siteUrl(x.url) }));
  const list = [...(Array.isArray(TEAM.lessons?.[lessonId]) ? TEAM.lessons[lessonId] : []), ...server];
  // Résumé pas encore traduit : celui en français
  const sum = list.some((x) => x?.fiche && x.lang === lang) ? lang : 'fr';
  return list
    .filter((x) => x && (x.fiche ? x.lang === sum : x.lang == null || x.lang === '' || x.lang === lang))
    .map((x) => normItem(x, lessonId))
    .filter(Boolean);
}
/** Documents utiles à une leçon : une ligne par document, ses autres formats en boutons. */
function lessonDocs(lessonId) {
  return myDocs()
    .filter((d) => !d.repris && d.les.includes(lessonId))
    .map((d) => {
      const [f, ...more] = d.files;
      return { kind: f.ex === 'pdf' ? 'pdf' : 'file', title: d.title, file: '', note: d.desc, fmt: f.fmt, href: f.href, size: f.size, save: f.save, more };
    });
}
const moreBtns = (it) => (it.more || []).map((f) => `<a class="b b--s" href="${esc(f.href)}" download="${esc(f.save)}">${icon('download', { size: 15 })} ${f.fmt}</a>`).join('');
const fileInfo = (it) => [fmtSize(it.size), it.note ? esc(it.note) : it.file && !it.fiche ? `<bdi>${esc(it.file)}</bdi>` : ''].filter(Boolean).join(' · ');
const ext = (it) => (String(it.file || it.href).split(/[?#]/)[0].split('.').pop() || '').slice(0, 4).toUpperCase();
const host = (u) => {
  try {
    return new URL(u).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
};

function emptyState(ic, title, text) {
  return `<div class="empty"><span class="empty-ic">${icon(ic, { size: 26 })}</span><b>${title}</b><p>${text}</p></div>`;
}
function lockedPanel(text, cta = null) {
  const go = cta ? `<a class="b b--or b--s" href="${cta.href}" target="_blank" rel="noopener">${icon('whatsapp', { size: 15 })} ${cta.label}</a>` : `<a class="b b--or b--s" href="${RESERVE}">${t('app.cta.reserve')}</a>`;
  return `<div class="locked-p"><div class="locked-sk" aria-hidden="true"><i></i><i></i><i></i></div><div class="empty is-lock"><span class="empty-ic">${icon('lock', { size: 24 })}</span><b>${cta ? t('app.pv.resT') : t('app.lock.members')}</b><p>${text}</p>${go}</div></div>`;
}

function renderPdfs(panel, items) {
  if (!items.length) {
    panel.innerHTML = emptyState('doc', t('app.empty.pdf.t'), t('app.empty.pdf.x'));
    return;
  }
  const canPrev = matchMedia('(min-width: 760px)').matches;
  panel.innerHTML = `<ul class="files">${items
    .map(
      (it, i) => `<li class="file" data-kind="pdf">
        <span class="file-ic file-ic--pdf" aria-hidden="true">PDF</span>
        <div class="file-b"><b>${esc(it.title)}</b><small>${fileInfo(it)}</small></div>
        <div class="file-a">
          ${canPrev ? `<button class="b b--s" type="button" data-prev="${i}" aria-expanded="false">${icon('eye', { size: 15 })} <span>${t('app.file.preview')}</span></button>` : ''}
          <a class="b b--s" href="${esc(it.href)}" target="_blank" rel="noopener">${t('app.file.open')}</a>
          <a class="b b--s b--i" href="${esc(it.href)}" download="${esc(it.save || '')}" aria-label="${esc(`${t('app.file.download')} : ${it.title}`)}" title="${esc(t('app.file.download'))}">${icon('download', { size: 16 })}</a>${moreBtns(it)}
        </div>
        <div class="file-prev" hidden></div>
      </li>`,
    )
    .join('')}</ul>`;
  $$('[data-prev]', panel).forEach((b) =>
    b.addEventListener('click', () => {
      const li = b.closest('.file');
      const box = $('.file-prev', li);
      const open = box.hidden;
      box.hidden = !open;
      b.setAttribute('aria-expanded', String(open));
      $('span', b).textContent = t(open ? 'app.file.preview.hide' : 'app.file.preview');
      if (open && !box.firstChild) box.innerHTML = `<iframe src="${esc(items[+b.dataset.prev].href)}#view=FitH" title="${esc(items[+b.dataset.prev].title)}" loading="lazy"></iframe>`;
    }),
  );
}

function renderPrompts(panel, prompts) {
  if (!prompts.length) {
    panel.innerHTML = emptyState('chat', t('app.empty.prompts.t'), t('app.empty.prompts.x'));
    return;
  }
  panel.innerHTML = `<div class="res">${prompts
    .map(
      (p, i) => `<article class="res-i">
        <div class="res-h"><div><p class="card-k">${p.team ? `${icon('users', { size: 12 })} ${t('app.prompt.team')}` : `${icon('sparkles', { size: 12 })} ${t('app.prompt.lesson')}`}</p><b>${esc(p.title)}</b></div>
        ${p.text ? `<button class="b b--s" type="button" data-copy="${i}">${icon('copy', { size: 15 })} ${t('app.copy')}</button>` : `<a class="b b--s" href="${esc(p.href)}" target="_blank" rel="noopener">${t('app.file.open')}</a>`}</div>
        ${p.text ? `<pre dir="auto">${esc(p.text)}</pre>` : ''}
      </article>`,
    )
    .join('')}</div>`;
  $$('[data-copy]', panel).forEach((b) => b.addEventListener('click', () => copy(prompts[+b.dataset.copy].text)));
}

function renderFiles(panel, items, { withPdf = false } = {}) {
  const pdfs = withPdf ? items.filter((x) => x.kind === 'pdf') : [];
  const imgs = items.filter((x) => x.kind === 'image');
  const links = items.filter((x) => x.kind === 'link');
  const files = items.filter((x) => x.kind === 'file');
  if (!pdfs.length && !imgs.length && !links.length && !files.length) {
    panel.innerHTML = emptyState('link', t('app.empty.res.t'), t('app.empty.res.x'));
    return;
  }
  const row = (it) => {
    const isLink = it.kind === 'link';
    return `<li class="file" data-kind="${it.kind}">
      <span class="file-ic ${it.kind === 'pdf' ? 'file-ic--pdf' : ''}" aria-hidden="true">${isLink ? icon('link', { size: 18 }) : it.kind === 'pdf' ? 'PDF' : esc(it.fmt || ext(it) || '—')}</span>
      <div class="file-b"><b>${esc(it.title)}</b><small>${isLink ? `<bdi>${esc(host(it.href))}</bdi>` : fileInfo(it)}</small></div>
      <div class="file-a">${
        isLink
          ? `<a class="b b--s" href="${esc(it.href)}" target="_blank" rel="noopener noreferrer">${t('app.file.visit')} ${icon('arrow', { size: 14, cls: 'i-ext' })}</a>`
          : it.fmt && it.kind === 'file'
            ? `<a class="b b--s" href="${esc(it.href)}" download="${esc(it.save || '')}">${icon('download', { size: 15 })} ${t('app.file.download')}</a>${moreBtns(it)}`
            : `<a class="b b--s" href="${esc(it.href)}" target="_blank" rel="noopener">${t('app.file.open')}</a><a class="b b--s b--i" href="${esc(it.href)}" download="${esc(it.save || '')}" aria-label="${esc(`${t('app.file.download')} : ${it.title}`)}" title="${esc(t('app.file.download'))}">${icon('download', { size: 16 })}</a>${moreBtns(it)}`
      }</div>
    </li>`;
  };
  panel.innerHTML = `${pdfs.length ? `<p class="card-k">${t('app.tab.pdf')}</p><ul class="files">${pdfs.map(row).join('')}</ul>` : ''}
    ${imgs.length ? `<p class="card-k">${t('app.res.images')}</p><ul class="imgs">${imgs.map((it) => `<li><a href="${esc(it.href)}" target="_blank" rel="noopener"><img src="${esc(it.href)}" alt="${esc(it.title)}" loading="lazy" decoding="async"><span>${esc(it.title)}</span></a></li>`).join('')}</ul>` : ''}
    ${links.length ? `<p class="card-k">${t('app.res.links')}</p><ul class="files">${links.map(row).join('')}</ul>` : ''}
    ${files.length ? `<p class="card-k">${t('app.res.files')}</p><ul class="files">${files.map(row).join('')}</ul>` : ''}`;
}

/* ------------------------------------------------------------------ */
/* Onglets accessibles (clic, flèches dans le sens de lecture)         */
/* ------------------------------------------------------------------ */

function tabList(id, tabs, cls = '') {
  return `<div class="tg ${cls}" role="tablist" id="${id}">${tabs
    .map(
      (x) => `<button type="button" role="tab" id="${id}-${x.k}" data-tab="${x.k}" aria-selected="false" tabindex="-1" aria-controls="${id}-panel" class="${x.lock ? 'is-lock' : ''}">${x.ic ? icon(x.ic, { size: 16 }) : ''}<span>${x.label}</span>${x.lock ? icon('lock', { size: 13, cls: 'tg-lk' }) : x.count != null ? `<em>${num(x.count)}</em>` : ''}${x.lock ? `<span class="sr-only">${t('app.lock.members')}</span>` : ''}</button>`,
    )
    .join('')}</div>`;
}
function bindTabs(id, render, first) {
  const list = $(`#${id}`);
  const panel = $(`#${id}-panel`);
  if (!list || !panel) return;
  const btns = $$('[role="tab"]', list);
  const select = (k, focus = false) => {
    btns.forEach((b) => {
      const on = b.dataset.tab === k;
      b.setAttribute('aria-selected', String(on));
      b.tabIndex = on ? 0 : -1;
      if (on) {
        panel.setAttribute('aria-labelledby', b.id);
        if (focus) b.focus();
      }
    });
    panel.innerHTML = '';
    render(k, panel);
    const g = G();
    if (g && panel.children.length) g.from(panel.children, { y: 14, autoAlpha: 0, duration: 0.5, ease: 'expo.out', stagger: 0.04, clearProps: 'transform,opacity,visibility' });
  };
  btns.forEach((b, i) => {
    b.addEventListener('click', () => select(b.dataset.tab));
    b.addEventListener('keydown', (e) => {
      const fwd = isRTL ? 'ArrowLeft' : 'ArrowRight';
      const bwd = isRTL ? 'ArrowRight' : 'ArrowLeft';
      let j = -1;
      if (e.key === fwd) j = (i + 1) % btns.length;
      if (e.key === bwd) j = (i - 1 + btns.length) % btns.length;
      if (e.key === 'Home') j = 0;
      if (e.key === 'End') j = btns.length - 1;
      if (j >= 0) {
        e.preventDefault();
        select(btns[j].dataset.tab, true);
      }
    });
  });
  select(first || btns[0]?.dataset.tab);
}

/* ------------------------------------------------------------------ */
/* Leçon                                                               */
/* ------------------------------------------------------------------ */

function crumb(f) {
  const { lesson: l, module: m, track } = f;
  return `<nav class="ls-crumb" aria-label="${esc(t('app.crumb'))}"><a href="#/parcours/${track.id}">${icon(track.icon, { size: 14 })} ${trName(track.id)}</a><span class="sep" aria-hidden="true">${icon('arrow', { size: 12, cls: 'i-dir' })}</span><a href="#/parcours/${track.id}" class="crumb-mod">${m.intro ? '' : `${bdi(modName(m))} · `}${esc(m.title)}</a><span class="sep" aria-hidden="true">${icon('arrow', { size: 12, cls: 'i-dir' })}</span><span aria-current="page">${lessonN(l.n)}</span></nav>`;
}

function playerHTML(l) {
  // Place réservée : la vidéo n'est pas encore tournée (data/videos-ecran.js, video: '')
  if (l.soon) return `<div class="ls-soon"><img src="${thumb(l)}" alt="" decoding="async" ${THUMB_ERR}><div class="ls-soon-in"><span class="ls-soon-ic">${icon('clock', { size: 26 })}</span><b>${esc(t('app.soon.title'))}</b><span>${esc(t('app.soon.text'))}</span></div></div>`;
  // Vidéo filmée à l'écran (screen) : la même dans toutes les langues ; sinon le MP4 ne sert qu'en français
  const mp4 = l.video && (lang === 'fr' || l.screen);
  if (mp4) return `<video id="vid" src="../${esc(l.video)}" poster="${thumb(l)}" controls playsinline preload="metadata" aria-label="${esc(t('app.player.label', { title: l.title }))}"></video>`;
  const q = new URLSearchParams({ id: l.id, lang });
  if (l.audio) q.set('audio', '1');
  return `<iframe id="ifr" src="../motion/player.html?${q}" title="${esc(t('app.player.label', { title: l.title }))}" allow="fullscreen; autoplay" loading="lazy"></iframe>`;
}

function playerNote(l) {
  if (l.screen) return '';
  if (lang === 'fr') {
    if (l.video) return '';
    return l.audio ? '' : `<span class="ls-note">${t('app.voice.soon')}</span>`;
  }
  return `<span class="ls-note">${l.audio ? t('app.voice.translated') : t('app.voice.translated.soon')}</span>`;
}

/** Sous une leçon : le modèle du studio de prompts qui va avec son module. */
function lessonStudio(m) {
  const id = LESSON_TEMPLATE[m.id];
  const x = id && PS_TPL[id];
  if (!x) return '';
  return `<a class="card ls-ps" href="#/prompts/${id}">
    <span class="ls-ps-ic">${icon('wand', { size: 20 })}</span>
    <span class="ls-ps-t"><small>${t('app.nav.prompts')}</small><b>${t('app.ps.lesson')}</b><span>${esc(pickT(x.title))}</span></span>
    ${arrow(16)}
  </a>`;
}

function viewLocked(f) {
  const { lesson: l, module: m, track } = f;
  const P = trackProgress(me, track.id);
  // Formation hors du pack : on propose la prochaine vidéo offerte plutôt que la bienvenue
  const pvNext = notOwned(track.id) && !S.trackExpired(me, track.id) ? pvOf(track.id).next?.lesson : null;
  const open = pvNext || P.open[0];
  setTitle(t('app.lock.title'));
  shell(
    `lesson:${track.id}`,
    `<div class="lk">
      ${crumb(f)}
      <div class="lk-stage" aria-hidden="true"><div class="lk-art">${markSVG()}<i></i><i></i><i></i><i></i></div><span class="lk-lock">${icon('lock', { size: 30 })}</span></div>
      <div class="lk-b">
        <p class="card-k">${bdi(lessonTag(l, m))}</p>
        <h1>${soon(track.id) ? t('app.soon.t', { track: trName(track.id) }) : notOwned(track.id) ? t('app.pack.lock.t', { track: trName(track.id) }) : t('app.lock.title')}</h1>
        <p>${soon(track.id) ? t('app.soon.x') : notOwned(track.id) ? t('app.pack.lock.x', { track: trName(track.id) }) : t('app.lock.text', { n: P.total, track: trName(track.id) })}</p>
        <ul class="lk-list">${['app.lock.inc.lessons', 'app.lock.inc.quiz', 'app.lock.inc.files', 'app.lock.inc.cert'].map((k) => `<li>${icon('check', { size: 15, stroke: 2.4 })} ${t(k)}</li>`).join('')}</ul>
        <div class="lk-act">${soon(track.id) ? `<a class="b b--or" href="#/">${t('app.soon.back')}</a>` : notOwned(track.id) ? `<a class="b b--or" href="${waUpgrade(track.id)}" target="_blank" rel="noopener">${icon('whatsapp', { size: 15 })} ${addLabel(track.id)}</a>` : `<a class="b b--or" href="${RESERVE}">${t('app.cta.reserve')}</a>`}${open ? `<a class="b" href="#/lecon/${open.id}">${icon(pvNext ? 'gift' : 'play', { size: 15 })} ${t(pvNext ? 'app.pv.watch' : 'app.lock.open')}</a>` : ''}</div>
      </div>
    </div>`,
    { track: track.id },
  );
  enter('.lk > *');
}

function viewLesson(id) {
  const f = findLesson(id);
  if (!f) {
    location.replace(`#/parcours/${lastTrack()}`);
    return;
  }
  if (!S.canAccess(me, f.lesson.id)) return viewLocked(f);
  const { lesson: l, module: m, prev, next, track } = f;
  const demo = S.isDemo(me);
  // Vue en aperçu offert : la vidéo oui, les PDF et ressources restent dans la formation
  const pv = S.viaPreview(me, l.id);
  const shut = demo || pv;
  const rec = me.progress.lessons[l.id] || {};
  S.recordLesson(me.id, l.id, { watched: rec.watched || 0 });
  refreshMe();
  const P = trackProgress(me, track.id);
  const isIA = track.id === 'ia';
  const items = [...teamItems(l.id), ...(shut ? [] : lessonDocs(l.id))];
  const pdfs = items.filter((x) => x.kind === 'pdf');
  const prompts = [...(l.res || []).map((r) => ({ kind: 'prompt', title: r.title, text: r.text, team: false })), ...items.filter((x) => x.kind === 'prompt')];
  const others = items.filter((x) => x.kind === 'link' || x.kind === 'image' || x.kind === 'file');
  const quizN = (l.quiz || []).length;
  setTitle(l.title);

  const learnTabs = [
    { k: 'ess', ic: 'star', label: t('app.tab.ess') },
    { k: 'ex', ic: 'pen', label: t('app.tab.ex'), count: l.todo?.length || undefined },
  ];
  let tabsHTML;
  if (isIA) {
    const at = [
      { k: 'quiz', ic: 'target', label: t('app.tab.quiz'), count: quizN },
      { k: 'pdf', ic: 'doc', label: t('app.tab.pdf'), count: pdfs.length, lock: shut },
      { k: 'prompts', ic: 'chat', label: t('app.tab.prompts'), count: prompts.length, lock: shut },
      { k: 'res', ic: 'link', label: t('app.tab.res'), count: others.length, lock: shut },
    ];
    tabsHTML = `<section class="atl" aria-labelledby="atl-h">
        <header class="atl-h"><span class="atl-ic">${icon('sparkles', { size: 20 })}</span><div><h2 id="atl-h">${t('app.atl.title')}</h2><p>${t(demo ? 'app.atl.sub.demo' : 'app.atl.sub')}</p></div></header>
        ${tabList('atl', at, 'tg--tiles')}
        <div class="card ls-panel atl-panel" id="atl-panel" role="tabpanel" tabindex="0"></div>
      </section>
      <section class="learn" aria-labelledby="learn-h">
        <h2 class="sec-t" id="learn-h">${t('app.learn.title')}</h2>
        ${tabList('lt', learnTabs, 'ls-tabs')}
        <div class="card ls-panel" id="lt-panel" role="tabpanel" tabindex="0"></div>
      </section>`;
  } else {
    const tabs = [
      ...learnTabs,
      { k: 'quiz', ic: 'target', label: t('app.tab.quiz'), count: quizN },
      ...(prompts.length ? [{ k: 'prompts', ic: 'chat', label: t('app.tab.prompts'), count: prompts.length, lock: shut }] : []),
      ...(pdfs.length + others.length ? [{ k: 'res', ic: 'link', label: t('app.tab.res'), count: pdfs.length + others.length, lock: shut }] : []),
    ];
    tabsHTML = `<section class="learn">${tabList('lt', tabs, 'ls-tabs')}<div class="card ls-panel" id="lt-panel" role="tabpanel" tabindex="0"></div></section>`;
  }

  const nextLocked = next && !S.canAccess(me, next.id);
  const navNext = next
    ? `<a href="#/lecon/${next.id}" class="is-next ${nextLocked ? 'is-lock' : ''}"><span>${t('app.next')} ${arrow(13)}</span><b>${nextLocked ? `${icon('lock', { size: 14 })} ${demo ? t('app.lock.members') : t('app.pack.notIn')}` : esc(next.title)}</b></a>`
    : `<a href="#/parcours/${track.id}" class="is-next"><span>${t('app.track.end.k')} ${arrow(13)}</span><b>${t('app.track.end.link', { track: trName(track.id) })}</b></a>`;

  shell(
    `lesson:${track.id}`,
    `<div class="lesson">
      <div class="ls-main">
        ${crumb(f)}
        <header class="ls-title">
          <p class="ls-k"><span class="chip chip--acc">${bdi(lessonTag(l, m))}</span>${l.long ? `<span class="chip chip--wk">${icon('wand', { size: 13 })} ${t('app.wk.chip')}</span>` : ''}${rec.done ? `<span class="chip chip--ok">${icon('check', { size: 13, stroke: 2.6 })} ${t('app.lesson.done')}</span>` : ''}</p>
          <h1>${esc(l.title)}</h1>
          ${!AR && l.ar ? `<p class="ar" lang="ar">${esc(l.ar)}</p>` : ''}
        </header>
        <div class="player" id="player">${playerHTML(l)}</div>
        <div class="ls-row">
          <span class="chip">${icon('clock', { size: 14 })} ${durOf(l)}</span>
          ${voiceChip(l)}
          ${playerNote(l)}
          <span class="grow"></span>
          <button class="b b--s ${rec.done ? 'b--ok' : 'b--acc'}" id="mark" type="button" ${rec.done ? 'aria-pressed="true"' : 'aria-pressed="false"'}>${rec.done ? `${icon('check', { size: 16, stroke: 2.6 })} ${t('app.lesson.done')}` : t('app.lesson.mark')}</button>
        </div>
        ${l.long ? workshopCard(l) : ''}
        ${pv ? pvBanner(l, track.id) : ''}
        ${tabsHTML}
        <nav class="ls-next" aria-label="${esc(t('app.lesson.nav'))}">${prev ? `<a href="#/lecon/${prev.id}" class="is-prev"><span>${back(13)} ${t('app.prev')}</span><b>${esc(prev.title)}</b></a>` : '<span></span>'}${navNext}</nav>
      </div>
      <aside class="ls-aside">
        <a class="card ls-trk" href="#/parcours/${track.id}">
          <span class="ls-trk-ic">${icon(track.icon, { size: 20 })}</span>
          <span class="ls-trk-t"><small>${trName(track.id)}</small><b>${demo ? t('app.demo.trk.title', { n: P.open.length }) : t('app.map.done', { d: num(P.done), n: num(P.total) })}</b></span>
          ${demo ? '' : ring(P.pct, { size: 44, sw: 10, track: track.id, title: pc(P.pct) })}
        </a>
        <section class="card">
          <p class="card-k" style="color:${m.color}">${bdi(modName(m))}</p>
          <h3 class="ls-mt">${esc(m.title)}</h3>
          <div class="ls-list">${m.lessons
            .map((x) =>
              S.canAccess(me, x.id)
                ? `<a href="#/lecon/${x.id}" class="${me.progress.lessons[x.id]?.done ? 'is-done' : ''}" ${x.id === l.id ? 'aria-current="page"' : ''}><i>${me.progress.lessons[x.id]?.done ? icon('check', { size: 12, stroke: 3 }) : num(x.n)}</i><span>${esc(x.title)}</span></a>`
                : `<span class="is-lock"><i>${icon('lock', { size: 11 })}</i><span>${lessonN(x.n)}</span><em>${t('app.lock.short')}</em></span>`,
            )
            .join('')}</div>
        </section>
        ${lessonStudio(m)}
        ${demo ? '' : partnerCard(l)}
        ${LAB ? `<a class="card lab-card lab-card--s" href="https://hooked-lab.com" target="_blank" rel="noopener"><span class="lc-m">${markSVG({ lab: true })}</span><div><h3>${t('app.lab.apply')}</h3><p class="muted">${t('app.lab.apply.text')}</p></div></a>` : ''}
      </aside>
    </div>`,
    { track: track.id },
  );

  const renderPanel = (k, panel) => {
    if (k === 'ess') {
      panel.innerHTML = `<p class="card-k">${t('app.ess.keys')}</p><ol class="keys">${(l.key || []).map((x) => `<li>${esc(x)}</li>`).join('')}</ol><p class="card-k ess-fc">${t('app.ess.cards')}</p><div id="fc"></div>`;
      flashcards($('#fc', panel), l);
      const g = G();
      if (g) g.from($$('.keys li', panel), { x: X(-24), autoAlpha: 0, stagger: 0.08, duration: 0.6, ease: 'expo.out', clearProps: 'transform,opacity,visibility' });
      return;
    }
    if (k === 'ex') {
      panel.innerHTML = `${todoHTML(l)}<div id="wdx"></div>`;
      bindTodo(panel, l);
      return renderWidget(l.widget, $('#wdx', panel), { lesson: l, module: m, onXP: (n, why) => gainXP(n, why) });
    }
    if (k === 'quiz') return renderQuiz(panel, l);
    const shutP = () => (panel.innerHTML = pv ? lockedPanel(t('app.pv.res', { track: trName(track.id) }), { href: waUpgrade(track.id), label: addLabel(track.id) }) : lockedPanel(t('app.lock.atl')));
    if (k === 'pdf') return shut ? shutP() : renderPdfs(panel, pdfs);
    if (k === 'prompts') return shut ? shutP() : renderPrompts(panel, prompts);
    if (k === 'res') return shut ? shutP() : renderFiles(panel, isIA ? others : [...pdfs, ...others], { withPdf: !isIA });
  };
  if (isIA) {
    bindTabs('atl', renderPanel, 'quiz');
    bindTabs('lt', renderPanel, 'ess');
  } else bindTabs('lt', renderPanel, 'ess');
  // Venue de l'accueil (« L'exercice ») : l'onglet demandé s'ouvre
  {
    const want = E.takeTab();
    const tab = want && $(`#lt [data-tab="${want}"]`);
    if (tab) {
      tab.click();
      setTimeout(() => $('#lt')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' }), 300);
    }
  }
  // Fin de leçon : la fenêtre « leçon terminée » (une fois par visite), avec la suivante et l'exercice
  let endShown = false;
  let endPending = null;
  const showEnd = (gained, levelUp = '') => {
    if (endShown) return;
    endShown = true;
    refreshMe();
    const nx = next && S.canAccess(me, next.id) ? next : null;
    E.lessonEnd({
      gained,
      levelUp,
      st: me,
      next: nx,
      nextTag: nx ? lessonTag(nx, nx.module) : '',
      nextDur: nx ? durOf(nx) : '',
      hasEx: !!(l.todo || []).length && !me.progress.lessons[l.id]?.todoDone,
      trackDone: trackProgress(me, track.id).complete,
      trackTitle: t(`app.end.${track.id}.title`),
      onExercise: () => {
        const tab = $('#lt [data-tab="ex"]');
        tab?.click();
        $('#lt')?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
      },
      onNext: () => nx && (location.hash = `#/lecon/${nx.id}`),
    });
  };

  const markDone = (auto = false) => {
    if (me.progress.lessons[l.id]?.done) return;
    const before = me.progress.xp;
    const r = S.recordLesson(me.id, l.id, { done: true });
    refreshMe();
    const btn = $('#mark');
    if (btn) {
      btn.className = 'b b--s b--ok';
      btn.setAttribute('aria-pressed', 'true');
      btn.innerHTML = `${icon('check', { size: 16, stroke: 2.6 })} ${t('app.lesson.done')}`;
    }
    const xv = $('#xp-v');
    if (xv) xv.textContent = num(me.progress.xp);
    burst(t('app.burst.xp', { n: num(r.gained) }));
    toast(`${icon('check', { size: 18 })} ${t(auto ? 'app.toast.auto' : 'app.toast.done', { xp: `<b>+${num(r.gained)} XP</b>` })}`);
    const tp = trackProgress(me, track.id);
    if (tp.complete) setTimeout(() => toast(`${icon('trophy', { size: 20 })} <span><b>${t(`app.end.${track.id}.title`)}</b></span>`, 4200), 1200);
    checkBadges(me);
    refreshMe();
    const up = levelCheck(before, true);
    // Fin manuelle : la fenêtre tout de suite ; fin automatique (90 % de la vidéo) : à la fin de la vidéo
    if (auto) endPending = { g: r.gained, up };
    else setTimeout(() => showEnd(r.gained, up), 700);
  };
  $('#mark').addEventListener('click', () => markDone());

  const vid = $('#vid');
  if (vid) {
    vid.addEventListener('timeupdate', () => {
      if (vid.duration && vid.currentTime / vid.duration > 0.9) markDone(true);
    });
    vid.addEventListener('ended', () => endPending && showEnd(endPending.g, endPending.up));
  }
  // Atelier : un chapitre touché amène la vidéo à son début ; le chapitre en cours reste en surbrillance
  const chaps = $$('.ls-wk-ch button');
  if (vid && chaps.length) {
    chaps.forEach((b) =>
      b.addEventListener('click', () => {
        vid.currentTime = Number(b.dataset.at) || 0;
        vid.play().catch(() => {});
        $('#player').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      }),
    );
    const mark = () => {
      const at = vid.currentTime;
      let cur = -1;
      chaps.forEach((b, i) => Number(b.dataset.at) <= at + 0.25 && (cur = i));
      chaps.forEach((b, i) => (i === cur ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
    };
    vid.addEventListener('timeupdate', mark);
    mark();
  }
  // Progression de visionnage (barre des cartes de leçon), enregistrée toutes les 3 s au plus
  let lastSave = 0;
  const saveWatched = (sec) => {
    const now = Date.now();
    if (now - lastSave < 3000 || !(sec > 0)) return;
    lastSave = now;
    const r = me.progress.lessons[l.id] || {};
    if (sec > (r.watched || 0)) S.recordLesson(me.id, l.id, { watched: Math.round(sec) });
  };
  if (vid) vid.addEventListener('timeupdate', () => saveWatched(vid.currentTime));
  const onMsg = (e) => {
    const d = e.data;
    if (!d || d.type !== 'ha-player' || d.id !== l.id) return;
    if (d.event === 'time') saveWatched(d.t);
    if (d.event === 'ended' || (d.event === 'time' && d.duration && d.t / d.duration > 0.9)) markDone(true);
    if (d.event === 'ended' && endPending) showEnd(endPending.g, endPending.up);
  };
  addEventListener('message', onMsg);
  stop.push(() => removeEventListener('message', onMsg));
}

/** Partie pratique : la to-do de la leçon, cochée action par action (gardée dans la progression). */
function todoHTML(l) {
  const items = l.todo || [];
  if (!items.length) return '';
  const on = me.progress.lessons[l.id]?.todo || [];
  const d = items.filter((_, i) => on.includes(i)).length;
  return `<section class="todo" aria-labelledby="todo-h">
    <div class="todo-hd"><div><p class="card-k">${icon('check', { size: 14, stroke: 2.4 })} ${t('app.todo.k')}</p><h3 id="todo-h">${t('app.todo.title')}</h3></div><span class="todo-n" id="todo-n">${t('app.todo.n', { d: num(d), n: num(items.length) })}</span></div>
    <div class="todo-bar" aria-hidden="true"><i id="todo-bar" style="width:${((d / items.length) * 100).toFixed(1)}%"></i></div>
    <ul class="todo-l">${items
      .map((x, i) => `<li><label class="todo-i"><input type="checkbox" data-i="${i}" ${on.includes(i) ? 'checked' : ''}><span class="todo-b" aria-hidden="true">${icon('check', { size: 13, stroke: 3 })}</span><span class="todo-t">${esc(x)}</span></label></li>`)
      .join('')}</ul>
    <p class="todo-x muted">${t('app.todo.hint', { xp: num(S.TODO_XP) })}</p>
  </section>`;
}

function bindTodo(panel, l) {
  const items = l.todo || [];
  if (!items.length) return;
  panel.addEventListener('change', (e) => {
    const box = e.target.closest('.todo input[type="checkbox"]');
    if (!box) return;
    const on = $$('.todo input[type="checkbox"]', panel)
      .filter((x) => x.checked)
      .map((x) => +x.dataset.i);
    const all = on.length === items.length;
    const r = S.recordLesson(me.id, l.id, { todo: on, ...(all ? { todoDone: true } : {}) });
    refreshMe();
    $('#todo-n', panel).textContent = t('app.todo.n', { d: num(on.length), n: num(items.length) });
    $('#todo-bar', panel).style.width = `${((on.length / items.length) * 100).toFixed(1)}%`;
    if (r?.gained) {
      const x = $('#xp-v');
      if (x) x.textContent = num(me.progress.xp);
      burst(t('app.burst.xp', { n: num(r.gained) }));
      toast(`${icon('trophy', { size: 18 })} ${t('app.todo.done', { xp: `<b>+${num(r.gained)} XP</b>` })}`);
      E.note('ex');
      checkBadges(me);
      refreshMe();
      levelCheck(me.progress.xp - r.gained);
    }
  });
}

function gainXP(n, why) {
  if (!me) return;
  S.gainXP(n);
  refreshMe();
  const x = $('#xp-v');
  if (x) x.textContent = num(me.progress.xp);
  toast(`${icon('bolt', { size: 18 })} ${why ? `${esc(why)}${lang === 'fr' ? ' :' : ':'} ` : ''}<b>+${num(n)} XP</b>`);
}

const QL = { fr: 'ABCD', en: 'ABCD', ar: 'أبجد' };
function renderQuiz(panel, l) {
  const qs = l.quiz || [];
  if (!qs.length) {
    panel.innerHTML = emptyState('target', t('app.empty.quiz.t'), t('app.empty.quiz.x'));
    return;
  }
  let good = 0;
  let answered = 0;
  const letters = [...(QL[lang] || QL.fr)];
  panel.innerHTML = `<div class="quiz">
    <div class="qz-top"><p class="card-k">${t('app.quiz.k', { n: qs.length })}</p><div class="qz-prog" aria-hidden="true">${qs.map(() => '<i></i>').join('')}</div></div>
    ${qs
      .map(
        (q, i) => `<fieldset class="qz" data-q="${i}"><legend><span class="qz-n">${num(i + 1)}</span>${esc(q.q)}</legend><div class="qz-a">${q.a.map((a, k) => `<button type="button" data-l="${letters[k] || k + 1}" data-k="${k}">${esc(a)}</button>`).join('')}</div><p class="qz-why" hidden aria-live="polite"></p></fieldset>`,
      )
      .join('')}<div id="qz-end" aria-live="polite"></div></div>`;
  const dots = $$('.qz-prog i', panel);
  $$('.qz', panel).forEach((box) => {
    const qi = +box.dataset.q;
    const q = qs[qi];
    $$('button', box).forEach((b) =>
      b.addEventListener('click', () => {
        const k = +b.dataset.k;
        const ok = k === q.ok;
        $$('button', box).forEach((x) => (x.disabled = true));
        b.classList.add(ok ? 'ok' : 'ko');
        b.setAttribute('aria-label', `${b.textContent} — ${t(ok ? 'app.quiz.right' : 'app.quiz.wrong')}`);
        if (!ok) $$('button', box)[q.ok]?.classList.add('ok');
        dots[qi]?.classList.add(ok ? 'ok' : 'ko');
        const why = $('.qz-why', box);
        why.hidden = false;
        why.innerHTML = `<b>${t(ok ? 'app.quiz.right' : 'app.quiz.wrong')}</b> ${esc(q.why || '')}`;
        if (ok) good++;
        answered++;
        if (answered === qs.length) {
          const score = good / qs.length;
          const before = me.progress.xp;
          const r = S.recordLesson(me.id, l.id, { quiz: score });
          refreshMe();
          levelCheck(before);
          checkBadges(me);
          const xv = $('#xp-v');
          if (xv) xv.textContent = num(me.progress.xp);
          $('#qz-end', panel).innerHTML = `<div class="qz-score">${ring(score, { size: 58, sw: 11, track: l.module.track, label: `<b class="qz-sc">${num(good)}/${num(qs.length)}</b>` })}<div class="qz-msg"><b>${t(score === 1 ? 'app.quiz.perfect' : score >= 0.5 ? 'app.quiz.good' : 'app.quiz.retry')}</b>${r.gained > 0 ? `<span class="qz-xp">+${num(r.gained)} XP</span>` : ''}</div><button class="b b--s" type="button" id="qz-re">${icon('repeat', { size: 15 })} ${t('app.quiz.again')}</button></div>`;
          animateRings(panel);
          $('#qz-re', panel).addEventListener('click', () => renderQuiz(panel, l));
          if (score === 1) burst(t('app.quiz.perfect'));
          checkBadges(me);
        }
      }),
    );
  });
}

function burst(text) {
  const g = G();
  if (!g) return;
  const el = document.createElement('div');
  el.className = 'done-burst';
  el.setAttribute('aria-hidden', 'true');
  el.innerHTML = '<i></i><i></i><i></i><i></i><b></b>';
  el.querySelector('b').textContent = text;
  document.body.appendChild(el);
  const tl = g.timeline({ onComplete: () => el.remove() });
  tl.to($$('i', el), { scaleY: 1, duration: 0.35, ease: 'power3.in', stagger: 0.05 })
    .to($('b', el), { opacity: 1, scale: 1.1, duration: 0.3, ease: 'back.out(3)' }, 0.3)
    .set($$('i', el), { transformOrigin: '50% 0%' }, 0.95)
    .to($('b', el), { opacity: 0, duration: 0.2 }, 0.95)
    .to($$('i', el), { scaleY: 0, duration: 0.45, ease: 'power3.out', stagger: 0.05 }, 1);
}

/* ------------------------------------------------------------------ */
/* Bibliothèque : prompts et documents de l'équipe                     */
/* ------------------------------------------------------------------ */

const LIB = [
  ['hooks', 'p0'],
  ['scripts', 'p1'],
  ['scripts', 'p2'],
  ['images', 'p3'],
  ['images', 'p4'],
  ['videos', 'p5'],
  ['videos', 'p6'],
  ['clients', 'p7'],
  ['clients', 'p8'],
];

function viewRes() {
  setTitle(t('app.title.res'));
  const demo = S.isDemo(me);
  if (demo) {
    shell(
      'res',
      `<div class="ph-h"><div><h1>${t('app.lib.title')}</h1><p>${t('app.lib.lead')}</p></div><a class="b b--s" href="#/outils">${icon('sparkles', { size: 16 })} ${t('app.nav.tools')}</a></div>
      <div class="lib-lock">
        <div class="lib-sk" aria-hidden="true">${Array.from({ length: 4 }, () => '<div class="card"><i></i><i></i><i></i></div>').join('')}</div>
        <div class="card lib-lock-c"><span class="empty-ic">${icon('lock', { size: 26 })}</span><h2>${t('app.lock.members')}</h2><p>${t('app.lock.lib')}</p><a class="b b--or" href="${RESERVE}">${t('app.cta.reserve')}</a></div>
      </div>`,
    );
    enter('.ph-h, .lib-lock-c');
    return;
  }
  const mine = (l) => S.hasTrack(me, l.module.track) && S.canAccess(me, l.id);
  const base = LIB.map(([cat, k]) => ({ cat, title: t(`app.lib.${k}.t`), text: t(`app.lib.${k}.x`) }));
  // « Le prompt de la leçon » : sur cette page, il porte le titre de la leçon
  const own = (r, l) => (r.title === t('app.prompt.of') ? l.title : r.title);
  const fromLessons = LESSONS.filter(mine).flatMap((l) => (l.res || []).map((r) => ({ cat: l.module.track, title: own(r, l), text: r.text, lesson: l })));
  const teamAll = LESSONS.filter(mine).flatMap((l) => teamItems(l.id).map((it) => ({ ...it, lesson: l })));
  const teamPrompts = teamAll.filter((x) => x.kind === 'prompt').map((x) => ({ cat: x.lesson.module.track, title: x.title, text: x.text, href: x.href, lesson: x.lesson, team: true }));
  const prompts = [...base, ...fromLessons, ...teamPrompts];
  // Vrais documents : la bibliothèque (data/documents.js) et les fichiers déposés par l'équipe. Jamais de lien vers un site.
  const docs = myDocs();
  const known = new Set(docs.flatMap((d) => d.files.map((f) => f.href)));
  const added = teamAll
    .filter((x) => !x.fiche && ['pdf', 'image', 'file'].includes(x.kind) && !known.has(x.href))
    .map((x) => ({ id: x.href, cat: 'equipe', title: x.title, desc: x.lesson.title, files: [{ ex: ext(x).toLowerCase(), fmt: ext(x) || t('app.res.files'), href: x.href, size: x.size, save: '' }], thumb: x.kind === 'image' ? x.href : '' }));
  docs.push(...added);
  const sums = teamAll.filter((x) => x.fiche);
  const cats = ['all', 'hooks', 'scripts', 'images', 'videos', 'clients', ...TRACKS.map((x) => x.id).filter((id) => prompts.some((p) => p.cat === id))];
  const catLabel = (c) => (c === 'all' ? t('app.lib.cat.all') : TRK[c] ? trName(c) : t(`app.lib.cat.${c}`));
  shell(
    'res',
    `<div class="lib">
      <div class="ph-h"><div><h1>${t('app.lib.title')}</h1><p>${t('app.lib.lead')}</p></div><a class="b b--s" href="#/outils">${icon('sparkles', { size: 16 })} ${t('app.nav.tools')}</a></div>
      ${tabList('lib', [
        { k: 'docs', ic: 'doc', label: t('app.lib.tab.docs'), count: docs.length },
        { k: 'sums', ic: 'book', label: t('app.lib.tab.sums'), count: sums.length },
        { k: 'prompts', ic: 'chat', label: t('app.lib.tab.prompts'), count: prompts.length },
      ], 'ls-tabs lib-tabs')}
      <div id="lib-panel" role="tabpanel" class="lib-panel" tabindex="-1"></div>
    </div>`,
  );
  let cat = 'all';
  let q = '';
  const drawPrompts = (panel) => {
    panel.innerHTML = `<div class="lib-tools">
        <label class="search">${icon('search', { size: 18 })}<span class="sr-only">${t('app.lib.search')}</span><input class="in" id="q" type="search" value="${esc(q)}" placeholder="${esc(t('app.lib.search.ph'))}" autocomplete="off"></label>
        <div class="seg" id="cats" role="group" aria-label="${esc(t('app.lib.cats'))}">${cats.map((c) => `<button type="button" aria-pressed="${c === cat}" data-c="${c}">${esc(catLabel(c))}</button>`).join('')}</div>
      </div>
      <p class="lib-count muted" id="lib-n" aria-live="polite"></p>
      <div class="res lib-list" id="list"></div>`;
    const draw = () => {
      const s = q.trim().toLowerCase();
      const list = prompts.filter((r) => (cat === 'all' || r.cat === cat) && (!s || `${r.title} ${r.text}`.toLowerCase().includes(s)));
      $('#lib-n', panel).textContent = t('app.lib.count', { n: list.length });
      $('#list', panel).innerHTML = list.length
        ? list
            .map(
              (r, i) => `<article class="card res-i" ${r.lesson ? `data-track="${r.lesson.module.track}"` : ''}>
              <div class="res-h"><div><p class="card-k">${r.lesson ? `<a href="#/lecon/${r.lesson.id}">${bdi(lessonTag(r.lesson, r.lesson.module))}</a>${r.team ? ` · ${t('app.prompt.team')}` : ''}` : esc(catLabel(r.cat))}</p><b>${esc(r.title)}</b></div>
              ${r.text ? `<button class="b b--s" type="button" data-i="${i}">${icon('copy', { size: 15 })} ${t('app.copy')}</button>` : `<a class="b b--s" href="${esc(r.href)}" target="_blank" rel="noopener">${t('app.file.open')}</a>`}</div>
              ${r.text ? `<pre dir="auto">${esc(r.text)}</pre>` : ''}
            </article>`,
            )
            .join('')
        : emptyState('search', t('app.lib.none.t'), t('app.lib.none.x'));
      $$('#list [data-i]', panel).forEach((b) => b.addEventListener('click', () => copy(list[+b.dataset.i].text)));
    };
    $('#q', panel).addEventListener('input', (e) => {
      q = e.target.value;
      draw();
    });
    $$('#cats button', panel).forEach((b) =>
      b.addEventListener('click', () => {
        cat = b.dataset.c;
        $$('#cats button', panel).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        draw();
      }),
    );
    draw();
  };
  const norm = (x) => String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\u064b-\u0652]/g, '');
  const searchBox = (id, ph) => `<label class="search">${icon('search', { size: 18 })}<span class="sr-only">${t('app.lib.search')}</span><input class="in" id="${id}" type="search" placeholder="${esc(ph)}" autocomplete="off"></label>`;
  // Documents : par rubrique ; élève Sites & Apps seulement : sa rubrique d'abord
  const RUB = DOCS?.RUBRIQUES || {};
  const order = Object.keys(RUB);
  if (!S.hasTrack(me, 'creative') && !S.hasTrack(me, 'ia')) order.sort((a, b) => (b === 'sites') - (a === 'sites'));
  const rubs = [...order, 'equipe'].filter((c) => docs.some((d) => d.cat === c));
  const rubName = (c) => (c === 'all' ? t('app.lib.cat.all') : c === 'equipe' ? t('app.lib.docs.team') : RUB[c][lang] || RUB[c].fr);
  const docCard = (d) => {
    const f = d.files[0];
    const see = f.ex === 'pdf' || d.cat === 'equipe';
    const info = [d.files.map((x) => x.fmt).join(' + '), f.pages ? t('app.lib.pages', { n: f.pages }) : '', d.fr ? t('app.lib.docs.fr') : ''].filter(Boolean).map((x) => `<bdi>${esc(x)}</bdi>`).join(' · ');
    // Une ligne de boutons : ouvrir le PDF, télécharger la version à remplir (ou le PDF s'il est seul)
    const down = see && d.files.length > 1 ? d.files.slice(1) : d.files;
    const go = see ? 'target="_blank" rel="noopener"' : `download="${esc(f.save)}"`;
    return `<article class="card doc">
      <a class="doc-v" href="${esc(f.href)}" ${go} tabindex="-1" aria-hidden="true">${d.thumb ? `<img src="${esc(d.thumb)}" alt="" loading="lazy" decoding="async">` : `<span>${esc(f.fmt)}</span>`}</a>
      <div class="doc-b"><h3>${esc(d.title)}</h3><p>${esc(d.desc)}</p><small>${info}</small></div>
      <div class="doc-a">${see ? `<a class="b b--s" href="${esc(f.href)}" ${go} aria-label="${esc(`${t('app.file.open')} : ${d.title}`)}">${icon('eye', { size: 15 })} ${t('app.file.open')}</a>` : ''}${down
        .map((x) => `<a class="b b--s" href="${esc(x.href)}" download="${esc(x.save)}" aria-label="${esc(`${t('app.file.download')} : ${d.title} (${x.fmt})`)}">${icon('download', { size: 15 })} ${esc(x.fmt)}</a>`)
        .join('')}</div>
    </article>`;
  };
  let rub = 'all';
  const drawDocs = (panel) => {
    if (!docs.length) {
      panel.innerHTML = `<div class="card">${emptyState('doc', t('app.lib.docs.none.t'), t('app.lib.docs.none.x'))}</div>`;
      return;
    }
    panel.innerHTML = `<div class="lib-tools">${searchBox('dq', t('app.lib.docs.ph'))}
        <div class="seg seg--fil" id="rubs" role="group" aria-label="${esc(t('app.lib.cats'))}">${['all', ...rubs].map((c) => `<button type="button" aria-pressed="${c === rub}" data-c="${c}">${esc(rubName(c))}</button>`).join('')}</div>
      </div><div id="docs-l" class="docs-l" aria-live="polite"></div>`;
    const draw = () => {
      const s = norm($('#dq', panel).value.trim());
      const list = docs.filter((d) => (rub === 'all' || d.cat === rub) && (!s || norm(`${d.title} ${d.desc} ${d.files.map((f) => f.fmt).join(' ')}`).includes(s)));
      $('#docs-l', panel).innerHTML = list.length
        ? rubs
            .map((c) => [c, list.filter((d) => d.cat === c)])
            .filter(([, l]) => l.length)
            .map(([c, l]) => `<section><h2 class="sec-t">${esc(rubName(c))} <em>${num(l.length)}</em></h2><div class="docs">${l.map(docCard).join('')}</div></section>`)
            .join('')
        : emptyState('search', t('app.lib.none.t'), t('app.lib.none.x'));
    };
    $('#dq', panel).addEventListener('input', draw);
    $$('#rubs button', panel).forEach((b) =>
      b.addEventListener('click', () => {
        rub = b.dataset.c;
        $$('#rubs button', panel).forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
        draw();
      }),
    );
    draw();
  };
  // Résumés de cours : par formation et module, chacun au nom de sa vidéo
  const drawSums = (panel) => {
    if (!sums.length) {
      panel.innerHTML = `<div class="card">${emptyState('book', t('app.lib.sums.none.t'), t('app.lib.sums.none.x'))}</div>`;
      return;
    }
    panel.innerHTML = `<p class="muted lib-x">${t('app.lib.sums.x')}</p><div class="lib-tools">${searchBox('sq', t('app.lib.sums.ph'))}</div><div id="sums-l" class="sums-l"></div>`;
    const trks = TRACKS.filter((tr) => sums.some((x) => x.lesson.module.track === tr.id));
    const draw = () => {
      const s = norm($('#sq', panel).value.trim());
      const list = sums.filter((x) => !s || norm(`${x.lesson.title} ${x.lesson.module.title}`).includes(s));
      let first = true;
      $('#sums-l', panel).innerHTML = list.length
        ? trks
            .map((tr) => {
              const mods = [...new Set(list.filter((x) => x.lesson.module.track === tr.id).map((x) => x.lesson.module))];
              if (!mods.length) return '';
              return `<section class="lib-trk" data-track="${tr.id}">${trks.length > 1 ? `<h2 class="sec-t">${icon(tr.icon, { size: 18 })} ${trName(tr.id)}</h2>` : ''}${mods
                .map((m) => {
                  const rows = list.filter((x) => x.lesson.module === m);
                  const open = !!s || first;
                  first = false;
                  return `<details class="card sum-m"${open ? ' open' : ''}><summary><span><small>${m.intro ? '' : bdi(modName(m))}</small><b>${esc(m.title)}</b></span><em>${num(rows.length)}</em><i aria-hidden="true"></i></summary><ul>${rows
                    .map((x) => `<li><a class="sum-t" href="${esc(x.href)}" target="_blank" rel="noopener"><span class="file-ic file-ic--pdf" aria-hidden="true">PDF</span><b>${esc(x.lesson.title)}</b></a><a class="b b--s b--i" href="${esc(x.href)}" download="${esc(x.save)}" aria-label="${esc(`${t('app.file.download')} : ${x.title}`)}" title="${esc(t('app.file.download'))}">${icon('download', { size: 16 })}</a></li>`)
                    .join('')}</ul></details>`;
                })
                .join('')}</section>`;
            })
            .join('')
        : emptyState('search', t('app.lib.none.t'), t('app.lib.none.x'));
    };
    $('#sq', panel).addEventListener('input', draw);
    draw();
  };
  bindTabs('lib', (k, panel) => ({ docs: drawDocs, sums: drawSums, prompts: drawPrompts })[k](panel), 'docs');
  enter('.ph-h');
}

/* ------------------------------------------------------------------ */
/* Profil                                                              */
/* ------------------------------------------------------------------ */

function prefsCard({ demo = false } = {}) {
  return `<section class="card prefs">
    <p class="card-k">${icon('globe', { size: 14 })} ${t('app.prefs.lang')}</p>
    <p class="muted">${t('app.prefs.lang.text')}</p>
    ${switcher('lang-sw lang-sw--l')}
    <hr><p class="card-k">${icon('sun', { size: 14 })} ${t('app.theme.k')}</p><p class="muted">${t('app.theme.text')}</p>
    <div class="seg th-seg" role="group" aria-label="${esc(t('app.theme.k'))}">${['dark', 'light'].map((v) => `<button type="button" data-theme-set="${v}" aria-pressed="${getTheme() === v}">${icon(v === 'light' ? 'sun' : 'moon', { size: 15 })} ${t(`app.theme.${v}`)}</button>`).join('')}</div>
    <div data-pwa-install ${installable() ? '' : 'hidden'}><hr><p class="card-k">${icon('download', { size: 14 })} ${t('app.pwa.k')}</p><p class="muted">${t('app.pwa.text')}</p><button class="b b--or" type="button">${icon('download', { size: 16 })} ${t('pwa.install')}</button></div>
    ${demo ? `<hr><p class="card-k">${icon('repeat', { size: 14 })} ${t('app.demo.reset.k')}</p><p class="muted">${t('app.demo.reset.text')}</p><button class="b b--s b--danger" id="rst" type="button">${t('app.demo.reset')}</button>` : ''}
  </section>`;
}

/** Profil : accès à l'espace équipe, pour le formateur ou une session équipe ouverte sur cet appareil. */
function teamCard() {
  return `<section class="card team-card" data-team ${isTeam() ? '' : 'hidden'}>
    <p class="card-k">${icon('shield', { size: 14 })} ${t('app.team.k')}</p>
    <p class="muted">${t('app.team.text')}</p>
    <a class="b b--or" href="../admin/">${icon('shield', { size: 16 })} ${t('app.team.open')}${arrow(16)}</a>
  </section>`;
}

/** Profil : choisir son mot de passe (avec le code d'accès reçu), puis le changer (avec l'actuel). */
function pwCard() {
  const has = !!me.hasPassword;
  const f = (id, label, ac) => `<div class="fld"><label class="lbl" for="${id}">${label}</label><input class="in in--ltr" id="${id}" type="password" autocomplete="${ac}" autocapitalize="off" spellcheck="false" required></div>`;
  return `<section class="card pw-card">
    <p class="card-k">${icon('key', { size: 14 })} ${t(has ? 'app.pw.k.change' : 'app.pw.k.create')}</p>
    <p class="muted">${t(has ? 'app.pw.text.change' : 'app.pw.text.create')}</p>
    <form class="pw-f" id="pwf" novalidate>
      ${f('pw-cur', t(has ? 'app.pw.current' : 'app.pw.code'), has ? 'current-password' : 'one-time-code')}
      ${f('pw-new', t('app.pw.new'), 'new-password')}
      ${f('pw-new2', t('app.pw.new2'), 'new-password')}
      <p class="fld-h">${t('app.pw.rule')}</p>
      <p class="login-err" id="pw-err" role="alert" aria-live="assertive"></p>
      <button class="b b--or" id="pw-sub" type="submit"><span class="spin" aria-hidden="true"></span><span class="b-t">${t(has ? 'app.pw.save.change' : 'app.pw.save.create')}</span></button>
    </form>
  </section>`;
}
function bindPw() {
  const f = $('#pwf');
  if (!f) return;
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = $('#pw-err');
    const [cur, a, b] = ['#pw-cur', '#pw-new', '#pw-new2'].map((q) => $(q).value.trim());
    err.textContent = '';
    if (!cur) return (err.textContent = t(me.hasPassword ? 'app.pw.err.current' : 'app.pw.err.code'));
    if (a.length < 8) return (err.textContent = t('app.pw.err.short'));
    if (a !== b) return (err.textContent = t('app.pw.err.same'));
    const btn = $('#pw-sub');
    const busy = (on) => {
      btn.disabled = on;
      btn.classList.toggle('is-busy', on);
      btn.setAttribute('aria-busy', String(on));
    };
    busy(true);
    const r = await S.setPassword(cur, a);
    busy(false);
    if (r.error) {
      err.textContent = t(r.error === 'bad' ? (me.hasPassword ? 'app.pw.err.current' : 'app.pw.err.code') : r.error === 'rate' ? 'app.pw.err.rate' : 'app.pw.err.offline');
      return;
    }
    refreshMe();
    toast(`${icon('check', { size: 18 })} ${t('app.pw.ok')}`, 3600);
    route();
  });
}

/** Profil : formations du pack et date de fin d'accès. */
function packCard() {
  const bought = S.accessOf(me);
  // La formation à proposer : une formation terminée à renouveler, sinon une formation à ajouter
  const missing = TRACKS.find((x) => S.trackExpired(me, x.id)) || TRACKS.find((x) => notOwned(x.id));
  const dates = TRACKS.filter((x) => bought.includes(x.id) && S.trackUntil(me, x.id)).map((x) => {
    const exp = S.trackExpired(me, x.id);
    return `<li class="${exp ? 'is-exp' : ''}" data-track="${x.id}"><b>${trName(x.id)}</b> <span>${t(exp ? 'app.pack.endedOn' : 'app.pack.until', { d: esc(fmtDate(S.trackUntil(me, x.id), { dateStyle: 'long' })) })}</span></li>`;
  });
  return `<section class="card pk-card">
    <p class="card-k">${icon('key', { size: 14 })} ${t('app.pack.k')}</p>
    <div class="pk-tr">${TRACKS.map((x) => `<span class="pk-chip${S.hasTrack(me, x.id) ? ' is-on' : ''}" data-track="${x.id}">${icon(S.hasTrack(me, x.id) ? 'check' : 'lock', { size: 14 })} ${trName(x.id)}</span>`).join('')}</div>
    ${dates.length ? `<ul class="pk-dates">${dates.join('')}</ul>` : ''}
    ${missing ? `<a class="b b--s" href="${waUpgrade(missing.id)}" target="_blank" rel="noopener">${icon('whatsapp', { size: 15 })} ${addLabel(missing.id)}</a>` : ''}
  </section>`;
}

function viewProfile() {
  setTitle(t('app.title.profile'));
  const demo = S.isDemo(me);
  const ident = me.protected ? `${icon('shield', { size: 14 })} ${t('app.profile.protected')}` : esc(me.email || me.phone || '');
  const name = demo ? t('app.demo.name') : esc(me.name || me.firstName || '');
  const initial = demo ? t('app.demo.initial') : esc(((me.firstName || me.name || 'H').trim()[0] || 'H').toUpperCase());
  // Raccourcis (sur téléphone, la barre du bas n'a pas la place pour tout)
  const links = `<nav class="card prof-links" aria-label="${esc(t('app.prof.links'))}">
      <a href="#/prompts">${icon('wand', { size: 18 })}<span>${t('app.nav.prompts')}</span>${arrow(14)}</a>
      <a href="#/outils">${icon('sparkles', { size: 18 })}<span>${t('app.nav.tools')}</span>${arrow(14)}</a>
      <a href="#/aide">${icon('help', { size: 18 })}<span>${t('app.nav.faq')}</span>${arrow(14)}</a>
      ${tgUrl() ? `<a href="${esc(tgUrl())}" target="_blank" rel="noopener">${icon('send', { size: 18 })}<span>${t('app.tg.nav')}</span>${arrow(14)}</a>` : ''}
    </nav>`;
  const head = `<header class="card prof-h">
      <span class="prof-av" aria-hidden="true">${initial}</span>
      <div class="prof-id"><h1>${name}</h1><p>${demo ? t('app.demo.limited') : `${ident}${cohortOf(me) ? ` <span class="dot" aria-hidden="true">·</span> ${esc(cohortOf(me))}` : ''}`}</p></div>
      <button class="b b--s" id="out" type="button">${icon('logout', { size: 16 })} ${t('app.logout')}</button>
    </header>`;
  if (demo) {
    shell(
      'profile',
      `<div class="prof">
        ${head}
        <section class="card demo-inc">
          <h2>${t('app.demo.inc.title')}</h2>
          <ul class="inc">
            <li class="ok">${icon('check', { size: 16, stroke: 2.4 })} ${t('app.demo.inc.1')}</li>
            <li class="ok">${icon('check', { size: 16, stroke: 2.4 })} ${t('app.demo.inc.2')}</li>
            <li class="no">${icon('lock', { size: 16 })} ${t('app.demo.inc.3')}</li>
            <li class="no">${icon('lock', { size: 16 })} ${t('app.demo.inc.4')}</li>
          </ul>
          <a class="b b--or" href="${RESERVE}">${t('app.cta.reserve')}</a>
        </section>
        ${links}
        ${teamCard()}
        ${prefsCard({ demo: true })}
      </div>`,
    );
  } else {
    const PP = progressAll(me);
    const lv = S.level(me.progress.xp);
    shell(
      'profile',
      `<div class="prof">
        ${head}
        ${statsRow(PP)}
        ${links}
        ${teamCard()}
        ${me.protected ? '' : packCard()}
        ${me.protected ? '' : pwCard()}
        <section class="card lvl-card">
          <p class="card-k">${icon('bolt', { size: 14 })} ${t('app.level.k')}</p>
          <h2>${t(`level.${lv.i}`)} <span class="lvl-xp"><bdi>${num(me.progress.xp)} XP</bdi></span></h2>
          <div class="lvl"><div class="lvl-top"><span class="muted">${lv.next ? t('app.level.next', { xp: num(me.progress.xp), need: num(lv.next.xp), name: esc(t(`level.${lv.i + 1}`)) }) : t('app.level.max')}</span></div><div class="lvl-bar"><i style="transform:scaleX(${lv.pct})"></i></div></div>
          <ol class="lvl-steps">${S.LEVELS.map((x, i) => `<li class="${i < lv.i ? 'is-past' : i === lv.i ? 'is-cur' : ''}"><i></i><b>${t(`level.${i}`)}</b><small><bdi>${num(x.xp)} XP</bdi></small></li>`).join('')}</ol>
        </section>
        <div class="certs">${TRACKS.map((tr) => {
          const P = PP[tr.id];
          const quizOk = P.quizN > 0 && P.quizAvg >= 0.7;
          return `<section class="card cert" data-track="${tr.id}">
            <p class="card-k">${icon(tr.icon, { size: 14 })} ${t('app.cert.k', { track: trName(tr.id) })}</p>
            <div class="cert-b">${ring(P.pct, { size: 84, sw: 9, track: tr.id, title: pc(P.pct), label: `<b>${pc(P.pct)}</b>` })}
              <ul class="cert-req">
                <li class="${P.complete ? 'ok' : ''}">${icon(P.complete ? 'check' : 'clock', { size: 15, stroke: 2.2 })} ${t('app.cert.lessons', { d: num(P.done), n: num(P.total) })}</li>
                <li class="${quizOk ? 'ok' : ''}">${icon(quizOk ? 'check' : 'clock', { size: 15, stroke: 2.2 })} ${t('app.cert.quiz', { s: P.quizN ? pc(P.quizAvg) : '—' })}</li>
                <li>${icon('doc', { size: 15 })} ${t('app.cert.project')}</li>
              </ul>
            </div>
            ${P.complete ? `<p class="cert-msg">${t(`app.end.${tr.id}.short`)}</p>` : ''}
          </section>`;
        }).join('')}</div>
        <section class="bdg-sec">
          <div class="sec-h"><div><h2>${t('app.badges.title')}</h2><p>${t('app.badges.count', { d: num(me.progress.badges.length), n: num(Object.keys(S.BADGES).length) })}</p></div></div>
          <div class="badges">${Object.keys(S.BADGES)
            .map((k) => badgeHTML(k))
            .join('')}</div>
        </section>
        ${prefsCard()}
      </div>`,
    );
  }
  bindPw();
  $('#out').addEventListener('click', () => {
    S.logout();
    oublierCours();
    me = null;
    bot();
    const u = new URL(location.href);
    u.searchParams.delete('demo');
    u.hash = '';
    history.replaceState(null, '', u.pathname + u.search);
    route();
  });
  $('#rst')?.addEventListener('click', () => {
    S.resetProgress();
    refreshMe();
    toast(`${icon('repeat', { size: 18 })} ${t('app.demo.reset.done')}`);
  });
  enter('.prof > *');
}

/* ------------------------------------------------------------------ */
/* Outils IA (#/outils) — à quoi sert chaque outil, ce qu'il coûte,    */
/* sa leçon atelier ; le générateur de prompts a sa page (#/prompts)   */
/* ------------------------------------------------------------------ */

const pickT = (o) => (o && typeof o === 'object' ? o[lang] || o.fr : o || '');
const usd = (n) => t('app.tools.usd', { n: num(n) });

/** Lien vers un outil : le lien partenaire du formateur quand il existe (mention claire), sinon le site. */
const toolLink = (o, cls = 'b b--s') =>
  o.ref
    ? `<a class="${cls} b--ref" href="${esc(o.ref)}" target="_blank" rel="noopener sponsored">${t('app.tools.ref')}${icon('arrow', { size: 14, cls: 'i-ext' })}</a>`
    : `<a class="${cls}" href="${esc(o.url)}" target="_blank" rel="noopener">${t('app.tools.open')}${icon('arrow', { size: 14, cls: 'i-ext' })}</a>`;

/** Outils à lien partenaire utilisés dans une leçon (cités dans son titre ou ses scènes), deux au plus. */
function lessonPartners(l) {
  const txt = `${l.title} ${JSON.stringify(l.scenes || [])} ${(l.todo || []).join(' ')}`.toLowerCase();
  return OUTILS.filter((o) => o.ref && (o.lesson === l.id || txt.includes(o.name.toLowerCase()))).slice(0, 2);
}
function partnerCard(l) {
  const list = lessonPartners(l);
  if (!list.length) return '';
  return `<section class="card ptn" aria-labelledby="ptn-h">
    <p class="card-k" id="ptn-h">${icon('gift', { size: 14 })} ${t('app.ptn.k')}</p>
    ${list.map((o) => `<div class="ptn-i"><div><b>${esc(o.name)}</b><small>${esc(o.perk ? pickT(o.perk) : pickT(o.use))}</small></div>${toolLink(o, 'b b--s')}</div>`).join('')}
    <p class="ptn-x muted">${t('app.ptn.x')}</p>
  </section>`;
}

const moreBtn = (n) => (n ? `<button class="b b--s tl-more" type="button">${t(n > 1 ? 'app.ps.more' : 'app.ps.more1', { n })}</button>` : '');

function viewTools() {
  setTitle(t('app.title.tools'));
  const byId = Object.fromEntries(OUTILS.map((o) => [o.id, o]));
  const cats = Object.keys(TOOL_CATS);
  const [y, mo] = TOOLS_CHECKED.split('-').map(Number);
  const checked = fmtDate(new Date(y, mo - 1, 1), { month: 'long', year: 'numeric' });
  const budgetPrice = (b) => (!b.max ? t('app.tools.free') : b.min === b.max ? usd(b.max) : t('app.tools.range', { a: usd(b.min), b: usd(b.max) }));
  const price = (o) => (o.price === null ? t('app.tools.varies') : o.price ? t('app.tools.from', { p: usd(o.price) }) : t('app.tools.free'));
  const lessonLink = (o) => {
    const f = o.lesson && findLesson(o.lesson);
    if (!f) return '';
    const open = S.canAccess(me, o.lesson);
    return `<a class="tl-ls${open ? '' : ' is-lock'}" href="#/lecon/${o.lesson}">${icon(open ? 'play' : 'lock', { size: 13 })}<span>${esc(f.lesson.title)}</span></a>`;
  };
  const row = (k, v) => `<div><dt>${t(k)}</dt><dd>${esc(pickT(v))}</dd></div>`;
  const card = (o) => `<article class="card tl${o.start ? ' is-start' : ''}">
      <header class="tl-hd"><span class="tl-ic" aria-hidden="true">${icon(TOOL_CATS[o.cat].icon, { size: 20 })}</span><div><h4>${esc(o.name)}</h4><span class="tl-pr">${price(o)}</span></div>${o.start ? `<span class="tl-st">${t('app.tools.start')}</span>` : ''}</header>
      <p class="tl-use">${esc(pickT(o.use))}</p>
      <dl class="tl-dl">${row('app.tools.freeL', o.free)}${row('app.tools.paidL', o.paid)}${o.know ? row('app.tools.know', o.know) : ''}</dl>
      ${o.perk ? `<p class="tl-perk">${icon('gift', { size: 14 })}<span>${esc(pickT(o.perk))}</span></p>` : ''}
      ${lessonLink(o)}
      <footer class="tl-ft">${toolLink(o)}${o.ref ? `<small class="muted">${t('app.tools.refChip')}</small>` : ''}</footer>
    </article>`;
  shell(
    'tools',
    `<div class="tools">
      <div class="ph-h"><div><p class="card-k">${icon('sparkles', { size: 14 })} ${t('app.tools.k')}</p><h1>${t('app.tools.title')}</h1><p>${t('app.tools.lead')}</p></div></div>

      <section class="tl-sec" aria-labelledby="tl-b-h">
        <h2 class="tl-h" id="tl-b-h">${t('app.tools.budget.title')}</h2>
        <div class="tl-budgets">${BUDGETS.map(
          (b, i) => `<article class="card tl-bud${i === 0 ? ' is-free' : ''}">
            <h3 class="card-k">${esc(pickT(b.title))}</h3>
            <p class="tl-bud-p"><b>${budgetPrice(b)}</b>${b.max ? `<small>${t('app.tools.perMonth')}</small>` : ''}</p>
            <p class="tl-bud-x">${esc(pickT(b.text))}</p>
            <ul class="tl-kit">${b.kit
              .map((k) => `<li><b>${esc(byId[k.id].name)}</b><span>${k.price ? `${esc(pickT(k.plan))}${k.opt ? ` · ${t('app.tools.opt')}` : ''}` : ''}</span><i>${k.price ? usd(k.price) : t('app.tools.free')}</i></li>`)
              .join('')}</ul>
          </article>`,
        ).join('')}</div>
        <p class="tl-note muted">${icon('info', { size: 14 })}<span>${t('app.tools.checked', { d: esc(checked) })}${findLesson('ia0-l2') ? ` <a href="#/lecon/ia0-l2">${t('app.tools.pay')}</a>` : ''}</span></p>
      </section>

      <section class="tl-sec" aria-labelledby="tl-l-h">
        <h2 class="tl-h" id="tl-l-h">${t('app.tools.list.title')}</h2>
        <div class="seg ps-gs" id="tcats" role="group" aria-label="${esc(t('app.lib.cats'))}">${['all', ...cats].map((c, i) => `<button type="button" aria-pressed="${i === 0}" data-c="${c}">${c === 'all' ? esc(t('app.lib.cat.all')) : `${icon(TOOL_CATS[c].icon, { size: 15 })} ${esc(pickT(TOOL_CATS[c]))}`}</button>`).join('')}</div>
        ${cats
          .map(
            (c) => `<section class="tl-need" data-cat="${c}" style="--c:${TOOL_CATS[c].c}" aria-labelledby="tl-${c}">
          <div class="tl-need-h"><h3 id="tl-${c}">${esc(pickT(TOOL_CATS[c]))}</h3><p class="muted">${esc(pickT(TOOL_CATS[c].tip))}</p></div>
          <div class="tl-grid">${OUTILS.filter((o) => o.cat === c).map(card).join('')}</div>
          ${moreBtn(OUTILS.filter((o) => o.cat === c && !o.start).length)}
        </section>`,
          )
          .join('')}
        <p class="tl-note muted">${icon('gift', { size: 14 })}<span>${t('app.tools.partners')}</span></p>
      </section>

      <a class="card tl-ps" href="#/prompts">
        <span class="ps-promo-ic">${icon('wand', { size: 26 })}</span>
        <span class="ps-promo-t"><b>${t('app.tools.ps.t')}</b><span class="muted">${t('app.tools.ps.x')}</span></span>
        <span class="ps-promo-go">${t('app.ps.promo.cta')} ${arrow(16)}</span>
      </a>
    </div>`,
  );

  // Téléphone : l'outil conseillé d'abord ; un besoin choisi montre tous ses outils
  $$('.tl-more').forEach((b) => b.addEventListener('click', () => b.closest('.tl-need').classList.add('is-all')));
  // Filtre par besoin
  $('#tcats').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-c]');
    if (!b) return;
    $$('#tcats button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    $$('.tl-need').forEach((c) => {
      c.hidden = b.dataset.c !== 'all' && c.dataset.cat !== b.dataset.c;
      c.classList.toggle('is-all', b.dataset.c !== 'all');
    });
    b.scrollIntoView({ block: 'nearest', inline: 'center' });
  });

  enter('.tools .ph-h, .tl-bud, .tl-need, .tl-ps');
}

/* ------------------------------------------------------------------ */
/* Questions fréquentes (#/aide) — liste gérée par l'équipe (faq.js)   */
/* ------------------------------------------------------------------ */

// Réponse en texte brut : paragraphes séparés par une ligne vide, retours à la ligne conservés.
const faqText = (s) =>
  String(s || '')
    .split(/\n\s*\n/)
    .map((p) => `<p>${esc(p.trim()).replace(/\n/g, '<br>')}</p>`)
    .join('');

const faqLesson = (x) => {
  const l = lessonLink(x.les);
  return l ? `<a class="b b--s faq-ls" href="${l.href}">${icon('play', { size: 14 })} <span dir="auto">${esc(l.title)}</span></a>` : '';
};
async function viewHelp() {
  setTitle(t('app.title.help'));
  const ticket = routing;
  await FAQ.ready();
  if (ticket !== routing) return;
  const all = (S.isDemo(me) ? FAQ.list() : FAQ.memberList()).filter((x) => FAQ.pickLang(x.q, lang) && FAQ.pickLang(x.a, lang));
  const cats = ['all', ...FAQ.CATS.filter((c) => all.some((x) => x.cat === c))];
  const catLabel = (c) => t(c === 'all' ? 'app.lib.cat.all' : `faq.cat.${c}`);
  let wa = '';
  try {
    wa = String(S.settings().whatsapp || '').replace(/\D/g, '');
  } catch {}
  shell(
    'help',
    `<div class="faq">
      <div class="ph-h"><div><p class="card-k">${icon('help', { size: 14 })} ${t('app.faq.k')}</p><h1>${t('app.faq.title')}</h1><p>${t('app.faq.lead')}</p></div></div>
      ${tgCard()}
      <div class="lib-tools">
        <label class="search">${icon('search', { size: 18 })}<span class="sr-only">${t('app.lib.search')}</span><input class="in" id="fq" type="search" placeholder="${esc(t('app.faq.search.ph'))}" autocomplete="off"></label>
        ${cats.length > 2 ? `<div class="seg" id="fcats" role="group" aria-label="${esc(t('app.lib.cats'))}">${cats.map((c, i) => `<button type="button" aria-pressed="${i === 0}" data-c="${c}">${esc(catLabel(c))}</button>`).join('')}</div>` : ''}
      </div>
      <p class="lib-count muted" id="faq-n" aria-live="polite"></p>
      <div class="faq-list" id="faq-list"></div>
      <div class="faq-next" id="faq-more"></div>
      <section class="card faq-more">
        <span class="empty-ic">${icon('whatsapp', { size: 24 })}</span>
        <div><h2>${t('app.faq.more.t')}</h2><p>${t('app.faq.more.x')}</p></div>
        ${wa ? `<a class="b b--or b--s" href="https://wa.me/${wa}" target="_blank" rel="noopener">${icon('whatsapp', { size: 16 })} ${t('app.faq.more.cta')}</a>` : ''}
      </section>
    </div>`,
  );
  let cat = 'all';
  const PAGE = 20;
  let shown = PAGE;
  // Recherche sans les accents ; sans mot exact, les questions les plus proches (comme l'assistant)
  const text = new Map(all.map((x) => [x, normText(`${FAQ.pickLang(x.q, lang)} ${FAQ.pickLang(x.a, lang)}`)]));
  const search = (list, s) => {
    const words = normText(s).split(' ').filter(Boolean);
    if (!words.length) return list;
    const rank = new Map(match(s, all).map((r, i) => [r.e, { i, score: r.score }]));
    return list
      .filter((x) => words.every((w) => text.get(x).includes(w)) || rank.get(x)?.score >= MAYBE)
      .sort((a, b) => (rank.get(a)?.i ?? 1e4) - (rank.get(b)?.i ?? 1e4));
  };
  const draw = () => {
    const s = $('#fq').value.trim();
    const items = search(all.filter((x) => cat === 'all' || x.cat === cat), s);
    const left = items.length - shown;
    $('#faq-n').textContent = t('app.faq.count', { n: items.length });
    $('#faq-more').innerHTML = left > 0 ? `<button class="b b--s" type="button">${t('app.faq.next')} (${num(left)})</button>` : '';
    $('#faq-list').innerHTML = items.length
      ? items
          .slice(0, shown)
          .map(
            (x) => `<details class="card faq-i" ${s && items.length < 4 ? 'open' : ''}>
              <summary><span class="faq-c">${esc(catLabel(x.cat))}</span><b>${esc(FAQ.pickLang(x.q, lang))}</b><span class="faq-pm" aria-hidden="true"></span></summary>
              <div class="faq-a">${faqText(FAQ.pickLang(x.a, lang))}${faqLesson(x)}</div>
            </details>`,
          )
          .join('')
      : emptyState('search', t('app.lib.none.t'), t('app.faq.none.x'));
  };
  const restart = () => {
    shown = PAGE;
    draw();
  };
  $('#fq').addEventListener('input', restart);
  $('#faq-more').addEventListener('click', (e) => {
    if (!e.target.closest('button')) return;
    const from = shown;
    shown += PAGE;
    draw();
    $$('#faq-list summary')[from]?.focus({ preventScroll: true });
  });
  $('#fcats')?.addEventListener('click', (e) => {
    const b = e.target.closest('button[data-c]');
    if (!b) return;
    cat = b.dataset.c;
    $$('#fcats button').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    restart();
  });
  draw();
  enter('.faq .ph-h, .faq .lib-tools, .faq-i, .faq-more');
}

/* ------------------------------------------------------------------ */
/* Routeur                                                             */
/* ------------------------------------------------------------------ */

let demoTried = false;
let routing = 0;
async function route() {
  const ticket = ++routing;
  stop.forEach((f) => {
    try {
      f();
    } catch {}
  });
  stop = [];
  closeMenus();
  refreshMe();
  const h = location.hash || '#/';
  const sp = new URLSearchParams(location.search);
  // Démo de 24 h ouverte par l'équipe : app/?essai=<clé>
  if (sp.get('essai') && !demoTried) {
    demoTried = true;
    return openTrial(sp.get('essai'));
  }
  // Ancien compte démo en libre-service (?demo=1, #/essai) : fermé, retour à la landing. Une démo en cours continue.
  if ((sp.has('demo') || h === '#/essai') && (!me || (S.isDemo(me) && !me.trial))) return toLanding();
  if (me && !TRACKS.length && !(me.trial && S.trialLeft(me) <= 0)) {
    if (COURS.status === 'auth') {
      S.logout();
      me = null;
    }
    return viewLogin();
  }
  if (!me) return viewLogin();
  if (ticket !== routing) return;
  // Essai terminé : seulement l'écran de fin (confirmer sur WhatsApp)
  if (me.trial && S.trialLeft(me) <= 0) return viewTrialEnd();
  tickTrial();
  const tm = h.match(/^#\/parcours(?:\/([a-z]+))?\/?$/);
  if (tm) {
    const id = TRK[tm[1]] ? tm[1] : lastTrack();
    if (tm[1] !== id) history.replaceState(null, '', `#/parcours/${id}`);
    return viewTrack(id);
  }
  if (h.startsWith('#/lecon/')) return viewLesson(decodeURIComponent(h.slice(8)));
  if (h === '#/ressources') return viewRes();
  if (h === '#/aide') return viewHelp();
  if (h === '#/outils') return viewTools();
  const pm = h.match(/^#\/prompts(?:\/([a-z]+))?\/?$/);
  if (pm && viewStudio) return viewStudio({ shell, setTitle, me, demo: S.isDemo(me), reserve: RESERVE, toast, enter, tplId: pm[1] });
  if (h === '#/profil') return viewProfile();
  return viewHome();
}

addEventListener('hashchange', route);

// Thème sombre / clair : bouton de la barre du haut et réglage du profil
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-theme-toggle], [data-theme-set]');
  if (!b) return;
  const th = setTheme(b.dataset.themeSet || (getTheme() === 'light' ? 'dark' : 'light'));
  const label = t(th === 'light' ? 'app.theme.toDark' : 'app.theme.toLight');
  $$('[data-theme-toggle]').forEach((x) => {
    x.setAttribute('aria-label', label);
    x.title = label;
  });
  $$('[data-theme-set]').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.themeSet === th)));
});

// Vidéos finales (voix off montée) publiées par le rendu : video/manifest.json
async function loadVideos() {
  try {
    const r = await fetch('../video/manifest.json', { cache: 'no-cache' });
    if (!r.ok) return;
    const m = await r.json();
    // Une leçon passée à la voix clonée garde le lecteur animé (son ancien MP4 est ignoré)
    LESSONS.forEach((l) => m[l.id] && !l.clone && Object.assign(l, m[l.id]));
    MODULES.forEach((mod) => mod.lessons.forEach((l) => m[l.id] && !l.clone && Object.assign(l, m[l.id])));
  } catch {}
}
// Fichiers déposés par l'équipe (PDF, prompts, liens…) : ressources/manifest.json, facultatif
async function loadTeam() {
  try {
    const r = await fetch('../ressources/manifest.json', { cache: 'no-cache' });
    // Réservé aux comptes connectés : sans session, la réponse (non lue) est fermée
    if (!r.ok) return void r.body?.cancel().catch(() => {});
    const m = await r.json();
    if (m && typeof m.lessons === 'object' && m.lessons) TEAM = m;
  } catch {}
}
// Assistant (bot) : répond à partir de la FAQ de l'équipe ; ses réponses renvoient vers les pages utiles.
// Membre connecté : assistant pro (questions pro en plus). Remonté à chaque connexion / déconnexion.
/** Leçon liée à une réponse : lien et titre, seulement si l'étudiant peut l'ouvrir. */
function lessonLink(id) {
  const f = id && me ? findLesson(id) : null;
  return f && S.canAccess(me, f.lesson.id) ? { href: `#/lecon/${f.lesson.id}`, title: f.lesson.title } : null;
}
function bot() {
  document.querySelector('.hb')?.remove();
  const pro = !!me && !S.isDemo(me) && FAQ.hasPro();
  let wa = '';
  try {
    wa = String(S.settings().whatsapp || '').replace(/\D/g, '');
  } catch {}
  const go = (href, k) => ({ href, label: t(k) });
  mountAssistant({
    whatsapp: wa,
    faqHref: '#/aide',
    bottom: 'var(--hb-app-bottom)',
    pro,
    filter: (e) => ['commencer', 'pratique', 'acces', 'outils', 'code', 'certificat'].includes(e.id),
    // Membres : leçon liée (si elle est ouverte à l'étudiant), leçon à l'écran, questions proposées à l'ouverture
    top: pro ? ['commencer', 'hook-idees', 'payer-algerie', 'pro-premiers-clients'] : [],
    here: () => (pro && location.hash.match(/^#\/lecon\/([\w-]+)/)?.[1]) || '',
    lesson: (id) => lessonLink(id),
    links: {
      outils: go('#/outils', 'app.nav.tools'),
      partenaires: go('#/outils', 'app.nav.tools'),
      ressources: go('#/ressources', 'app.nav.resources'),
      certificat: go('#/profil', 'app.nav.profile'),
      acces: go('#/profil', 'app.nav.profile'),
      pack: go('#/profil', 'app.nav.profile'),
      langue: go('#/profil', 'app.nav.profile'),
      commencer: go('#/parcours', 'app.nav.path'),
      pratique: go('#/parcours', 'app.nav.path'),
      aide: go('#/aide', 'app.nav.faq'),
      ...(me && tgUrl() ? { 'groupe-telegram': { href: tgUrl(), label: t('app.tg.cta') } } : {}),
    },
  });
}
/**
 * Compte à jour depuis le serveur (accès, date de fin, ressources, FAQ pro). Session fermée ou accès suspendu :
 * retour à la connexion. Hors ligne : on continue avec la copie de cet appareil.
 */
async function syncMe() {
  if (!me || S.isDemo(me)) return;
  const sign = () => JSON.stringify([me.access, me.expiresAt, me.active, S.member().telegram || '']);
  const before = sign();
  const r = await S.refresh();
  if (r === 'out') {
    me = null;
    bot();
    route();
    toast(`${icon('lock', { size: 18 })} ${t('app.session.out')}`, 4200);
    return;
  }
  if (r !== 'ok') return;
  FAQ.setPro(S.member().faq);
  bot();
  refreshMe();
  // Accès changé par l'équipe (formation ajoutée, prolongation…) : la page se met à jour
  if (sign() !== before && !location.hash.startsWith('#/lecon/')) location.reload();
}
FAQ.setPro(S.member().faq);
initPWA('../sw.js');
const start = () =>
  Promise.all([document.fonts?.ready, loadVideos(), loadTeam()])
    .then(route)
    .then(bot)
    .then(syncMe)
    .then(checkTeam);
if (window.gsap || document.readyState === 'complete') start();
else addEventListener('load', start, { once: true });

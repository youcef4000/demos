// Assistant Hooked : répond aux questions fréquentes à partir de la FAQ gérée par l'équipe (faq.js),
// sans serveur ni IA. La question est comparée aux questions, mots-clés et réponses de chaque entrée
// (dans les trois langues) ; sans réponse assez sûre, l'assistant propose d'écrire à l'équipe sur WhatsApp.
// mountAssistant({ links, whatsapp, faqHref, extra, bottom… }) : bouton flottant + fenêtre de discussion.
// match(question, entries) : utilisé aussi par l'espace équipe pour tester les mots-clés.

import { add, t, lang } from './i18n.js';
import { icon } from './icons.js';
import * as FAQ from './faq.js';
import { OFFRES } from '../../data/offres.js';

add({
  fr: {
    'bot.fab': 'Une question ?',
    'bot.name': 'Assistant Hooked',
    'bot.sub': 'Réponses de l’équipe, en direct',
    'bot.namePro': 'Assistant Hooked Pro',
    'bot.subPro': 'Réservé aux membres de la formation',
    'bot.helloPro': 'Salam ! Je suis l’assistant pro de Hooked Academy : hooks, vidéos, IA, clients… Pose ta question sur la formation, ou choisis-en une :',
    'bot.close': 'Fermer l’assistant',
    'bot.hello': 'Salam ! Je suis l’assistant de Hooked Academy. Pose ta question, ou choisis-en une :',
    'bot.ph': 'Écris ta question…',
    'bot.send': 'Envoyer',
    'bot.near': 'Questions proches',
    'bot.maybe': 'Je ne suis pas sûr d’avoir bien compris. Tu cherches peut-être :',
    'bot.orTeam': 'Sinon, l’équipe te répond sur WhatsApp :',
    'bot.themes': 'Ou choisis un thème :',
    'bot.more': 'Voir plus',
    'bot.here': 'Questions sur cette leçon :',
    'bot.lesson': 'Voir la leçon : {t}',
    'bot.none': 'Je n’ai pas trouvé de réponse sûre à ta question. L’équipe te répond sur WhatsApp :',
    'bot.wa': 'Écrire à l’équipe',
    'bot.waMsg': 'Salam ! J’ai une question sur Hooked Academy : {q}',
    'bot.all': 'Voir toutes les questions',
    'bot.typing': 'L’assistant écrit…',
    'bot.useful': 'Autre chose ? Écris ta question ci-dessous.',
    'bot.l.tarifs': 'Voir les tarifs',
    'bot.l.signup': 'Réserver ma place',
    'bot.l.courses': 'Voir les formations',
  },
  en: {
    'bot.fab': 'Got a question?',
    'bot.name': 'Hooked assistant',
    'bot.sub': 'The team’s answers, instantly',
    'bot.namePro': 'Hooked Pro assistant',
    'bot.subPro': 'Course questions, members only',
    'bot.helloPro': 'Salam! I’m the Hooked Academy pro assistant: hooks, videos, AI, clients… Ask your course question, or pick one:',
    'bot.close': 'Close the assistant',
    'bot.hello': 'Salam! I’m the Hooked Academy assistant. Ask your question, or pick one:',
    'bot.ph': 'Type your question…',
    'bot.send': 'Send',
    'bot.near': 'Related questions',
    'bot.maybe': 'I’m not sure I understood. Maybe you’re looking for:',
    'bot.orTeam': 'Otherwise, the team answers you on WhatsApp:',
    'bot.themes': 'Or pick a topic:',
    'bot.more': 'See more',
    'bot.here': 'Questions about this lesson:',
    'bot.lesson': 'See the lesson: {t}',
    'bot.none': 'I couldn’t find a reliable answer to your question. The team answers you on WhatsApp:',
    'bot.wa': 'Message the team',
    'bot.waMsg': 'Salam! I have a question about Hooked Academy: {q}',
    'bot.all': 'See all questions',
    'bot.typing': 'The assistant is typing…',
    'bot.useful': 'Anything else? Type your question below.',
    'bot.l.tarifs': 'See the prices',
    'bot.l.signup': 'Save my spot',
    'bot.l.courses': 'See the courses',
  },
  ar: {
    'bot.fab': 'لديك سؤال؟',
    'bot.name': 'مساعد Hooked',
    'bot.sub': 'إجابات الفريق، فورًا',
    'bot.namePro': 'مساعد Hooked Pro',
    'bot.subPro': 'أسئلة حول التكوين، للأعضاء فقط',
    'bot.helloPro': 'السلام عليكم! أنا المساعد المحترف لـ Hooked Academy: الهوك، الفيديو، الذكاء الاصطناعي، العملاء… اطرح سؤالك عن التكوين، أو اختر واحدًا:',
    'bot.close': 'إغلاق المساعد',
    'bot.hello': 'السلام عليكم! أنا مساعد Hooked Academy. اطرح سؤالك، أو اختر واحدًا:',
    'bot.ph': 'اكتب سؤالك…',
    'bot.send': 'إرسال',
    'bot.near': 'أسئلة قريبة',
    'bot.maybe': 'لست متأكدًا أنني فهمت سؤالك. ربما تبحث عن:',
    'bot.orTeam': 'وإلا، يجيبك الفريق عبر واتساب:',
    'bot.themes': 'أو اختر موضوعًا:',
    'bot.more': 'عرض المزيد',
    'bot.here': 'أسئلة حول هذا الدرس:',
    'bot.lesson': 'شاهد الدرس: {t}',
    'bot.none': 'لم أجد إجابة مؤكَّدة لسؤالك. يجيبك الفريق عبر واتساب:',
    'bot.wa': 'راسل الفريق',
    'bot.waMsg': 'السلام عليكم! لديّ سؤال عن Hooked Academy: {q}',
    'bot.all': 'عرض كل الأسئلة',
    'bot.typing': 'المساعد يكتب…',
    'bot.useful': 'شيء آخر؟ اكتب سؤالك في الأسفل.',
    'bot.l.tarifs': 'عرض الأسعار',
    'bot.l.signup': 'احجز مكانك',
    'bot.l.courses': 'عرض التكوينات',
  },
});

/* ------------------------------------------------------------------ */
/* Recherche de la meilleure réponse                                   */
/* ------------------------------------------------------------------ */

const STOP = new Set(
  (
    'le la les un une des de du d l et ou au aux en est ce ces cet cette mon ma mes ton ta tes son sa ses je j tu il elle on nous vous ils elles qui que qu quoi ' +
    'quel quelle quels quelles est-ce pour par sur dans avec sans pas ne n plus y faut faire fait peux peut puis veux veut suis es ai as a c s me te se si oui non bien tres ' +
    'sont ils etre avoir ' +
    'the an of to is are do does did i you my your it in on for and or what how why can could with be am me we our there this that have has will would should ' +
    'من في على الى عن ما ماذا هل كيف لماذا كم ان و او هذا هذه ذلك التي الذي لي لك انا انت هو هي مع كان يمكن ' +
    'donne donner dis moi toi fair koi truc chose besoin svp comment pourquoi est cest jai suis ya good best get need want me please ' +
    'واش كاش لازم راني راك نقدر باش تاع ديال كيفاش وين علاش نحب احصل اريد عندي كي اي اذا قبل بعد كل عند به فيه لا لم لن قد ثم يجب ' +
    // Darija écrite en lettres latines
    'wach wech wash kifach kifech kifesh rani rak raki nqder nakder n9der n9derch nahab nhab n7eb n7ab ta3 taa dial li ki had hada hadi hna ana nta nti w fi f 3la ala m3a men mn bach bech 3andi andi lazem lazm kayen kach khouya khoya stp ndir dir ndiro'
  ).split(' '),
);
/** Minuscules, sans accents ni signes, arabe unifié (alif, ta marbouta, alif maqsoura). */
export const normText = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/ـ/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim();
// Darija en lettres latines : les chiffres remplacent des lettres (ch7al = chhal, 3arboun = aarboun)
const LAT = { 2: 'a', 3: 'a', 5: 'kh', 7: 'h', 9: 'k' };
const stem = (w) => {
  if (/^(?=.*[a-z])(?=.*[23579])[a-z23579]+$/.test(w)) w = w.replace(/[23579]/g, (c) => LAT[c]);
  if (/^[a-z]/.test(w)) {
    if (w.length > 4) w = w.replace(/(es|s|x)$/, '');
    return w.length > 5 ? w.replace(/(er|ez|ent|e)$/, '') : w;
  }
  if (/^[؀-ۿ]/.test(w)) return w.length > 4 ? w.replace(/^(وال|بال|كال|فال|لل|ال)/, '').replace(/(?<=.{3})(ها|هم|ني)$/, '') : w;
  return w;
};

// Mots de même sens, dans les trois langues et en darija : une ligne = un seul mot pour l'assistant
const SYN = new Map(
  `montage monter monte monté editing edit مونتاج تركيب nmonti
filmer filme filmé tournage tourner shoot film filming تصوير اصور صور nsewer nsawer tsawer
payer paye paie paiement payé pay paying payment دفع ادفع ندفع نخلص nkhales khlas nkhalas
prix tarif cout coute coutent price cost pricing سعر ثمن اسعر تسعير soma
vendre vente ventes vends vend sell selling sales بيع ابيع مبيعات nbi3 tbi3 mabi3at
acheter achat achete buy buying شراء اشتري nechri
client cliente customer customers acheteur زبون زبائن عملاء عميل klyan
telephone smartphone portable mobile tel phone هاتف تيليفون tilifoun tilifone telifoun
ordinateur ordi pc laptop computer حاسوب كمبيوتر بيسي
gratuit gratuite gratuitement free مجاني مجانا batel batal
voix voice صوت صوتي sawt sawti
visage face figure وجه وجهي wajh wajhi wejh
image photo visuel picture صورة taswira tswira
commencer debuter debut debute commence demarrer start starting begin بداية ابدا نبدا nebda nabda
finir fin termine terminer fini finish end نهاية
changer change changé modifier change تغيير بدل nbedel nbeddel
enlever supprimer retirer effacer remove delete حذف ازالة nehi n7i
ajouter ajoute rajouter mettre add اضافة اضيف nzid
renouveler prolonger renew تجديد
abonnement abonnements subscription forfait اشتراك
certificat diplome attestation certificate diploma شهادة certif
concurrent concurrence concurrents competitor competition منافس منافسة منافسين
refuser refuse refusé rejete rejetée rejected declined مرفوض رفض
publier poster poste publication post posting نشر انشر nposter npubli
argent money drahem flous دراهم مال
gagner gagne gagné revenu earn income ربح اربح nerba7
temps wa9t lwa9t time وقت
oublier oublié perdu forgot lost نسيت nsit nensa
code lcode رمز
abonnés followers متابعين
bug probleme problem marche fonctionne working work مشكل مشكلة يعمل tmchich temchi
appli application app تطبيق
reponse repond repondre repondent reply answer رد يرد jawab yjawb
etranger international abroad الخارج
trouver trouve chercher cherche find ايجاد اجد نلقى nal9a nelga
magasin boutique store shop محل متجر hanout
creer cree fabriquer produire create make making انشاء اصنع
apprendre apprends learn تعلم net3alem
fond arriere background خلفية
annonce publicite publicites pub pubs ads ad اعلان اعلانات
ecrire ecris ecrit write writing كتابة اكتب nekteb
musique chanson music song موسيقى ghna
langue language لغة
equipe team فريق
contacter joindre contact تواصل
aide aider help مساعدة 3awnouni`
    .split('\n')
    .flatMap((l) => {
      const m = [...new Set(l.split(' ').map((w) => stem(normText(w))))];
      return m.map((w) => [w, m[0]]);
    }),
);
const tokens = (s) => [...new Set(normText(s).split(' ').filter((w) => w.length > 1 && !STOP.has(w)).map(stem).map((w) => SYN.get(w) || w))];

const all = (o) => (o && typeof o === 'object' ? Object.values(o).join(' ') : String(o || ''));
/** Une seule faute de frappe (lettre changée, ajoutée, oubliée ou deux lettres inversées). Mots arabes courts : trop de sosies. */
function oneTypo(a, b) {
  if (Math.abs(a.length - b.length) > 1 || (/^[\u0600-\u06ff]/.test(a) && a.length < 6)) return false;
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length === b.length) return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
  return a.length > b.length ? a.slice(i + 1) === b.slice(i) : a.slice(i) === b.slice(i + 1);
}
/** Mot proche dans la liste : même début (monter / monte) ou une faute de frappe. 0 = aucun. */
function near(set, w) {
  if (w.length < 4) return 0;
  let v = 0;
  for (const x of set) {
    if (x.length < 4) continue;
    const d = Math.abs(x.length - w.length);
    if (d <= 3 && (x.startsWith(w) || w.startsWith(x))) v = Math.max(v, d <= 2 ? 0.75 : 0.4);
    else if (w.length >= 5 && oneTypo(x, w)) v = Math.max(v, 0.7);
  }
  return v;
}

// Index des questions, gardé tant que la liste ne change pas
const INDEX = new WeakMap();
function indexOf(entries) {
  let I = INDEX.get(entries);
  if (I && I.n === entries.length) return I;
  const df = new Map();
  const rows = entries.map((e) => {
    const titles = (e.q && typeof e.q === 'object' ? Object.values(e.q) : [e.q]).map(tokens).filter((x) => x.length);
    const title = new Set(titles.flat());
    const phrases = String(e.kw || '')
      .split(/[,،;]/)
      .map((p) => ({ raw: normText(p), tk: tokens(p) }))
      .filter((p) => p.raw);
    const kw = new Set(phrases.flatMap((p) => p.tk));
    for (const w of new Set([...title, ...kw])) df.set(w, (df.get(w) || 0) + 1);
    return { e, titles, title, kw, phrases, weak: new Set(tokens(all(e.a))) };
  });
  // Mot rare = mot qui compte : « filigrane » dit plus que « vidéo »
  const N = entries.length;
  const top = Math.log(1 + N);
  const weight = (w) => (df.has(w) ? Math.max(0.12, Math.log(1 + N / df.get(w)) / top) : 0.9);
  // Mot inconnu à une faute près d'un mot connu (« soutitres », « certifica ») : corrigé, vers le plus courant
  const fixed = new Map();
  const correct = (w) => {
    if (df.has(w) || w.length < 5) return w;
    if (!fixed.has(w)) {
      let best = w;
      let n = 0;
      for (const [x, k] of df) if (k > n && x.length >= 4 && oneTypo(x, w)) [best, n] = [x, k];
      fixed.set(w, best);
    }
    return fixed.get(w);
  };
  I = { n: entries.length, rows, weight, correct };
  INDEX.set(entries, I);
  return I;
}

/**
 * Entrées triées par pertinence : [{ e, score }]. Score : moyenne par mot de la question (0 à 3, un mot rare compte plus),
 * plus un bonus quand une expression des mots-clés s'y trouve ou que la question ressemble à celle de l'entrée.
 */
export function match(question, entries) {
  const qn = normText(question);
  const { rows, weight, correct } = indexOf(entries);
  const q = [...new Set(tokens(question).map(correct))];
  if (!q.length) {
    // Que des petits mots (« comment », « كم ») : seulement une expression identique
    return qn ? rows.filter((r) => r.phrases.some((p) => p.raw === qn)).map((r) => ({ e: r.e, score: 3 })) : [];
  }
  const has = new Set(q);
  const W = q.map(weight);
  const sum = W.reduce((a, b) => a + b, 0);
  return rows
    .map(({ e, titles, title, kw, phrases, weak }) => {
      let s = 0;
      let hit = 0;
      const ok = new Set();
      q.forEach((w, i) => {
        const v = title.has(w) ? 3 : kw.has(w) ? 2.8 : Math.max(near(title, w), near(kw, w)) * 3 || (weak.has(w) ? 0.8 : near(weak, w) * 0.5);
        if (v >= 1.2) hit++;
        if (v >= 2) ok.add(w);
        s += v * W[i];
      });
      let bonus = 0;
      for (const p of phrases) {
        if (p.raw === qn) bonus = Math.max(bonus, 1.4);
        // La question se réduit à ce mot-clé (« comment faire un hook » → « hook »)
        else if (p.tk.length && p.tk.length === has.size && p.tk.every((w) => has.has(w))) bonus = Math.max(bonus, 1.2);
        // Expression faite de petits mots (« pas de son ») : reconnue telle quelle
        else if (!p.tk.length && p.raw.split(' ').length > 2 && ` ${qn} `.includes(` ${p.raw} `)) bonus = Math.max(bonus, 2.6);
        else if (p.tk.length > 1 && p.tk.every((w) => has.has(w))) bonus = Math.max(bonus, 0.35 + 0.15 * p.tk.length);
      }
      if (!hit && !bonus) return { e, score: 0 };
      const like = Math.max(0, ...titles.map((tk) => tk.filter((w) => ok.has(w)).length / tk.length));
      return { e, score: s / sum + bonus + 0.6 * like };
    })
    .filter((x) => x.score > 0)
    // À égalité, les réponses intégrées (tarifs) d'abord
    .sort((a, b) => b.score - a.score || (b.e.id[0] === '_') - (a.e.id[0] === '_'));
}
/** Seuil d'une réponse « sûre » ; en dessous, l'assistant renvoie vers l'équipe. */
export const SURE = 1.6;
/** En dessous de SURE mais au-dessus de ce seuil : proposée comme question proche. */
export const MAYBE = 1;

/** Réponses intégrées, en plus de la FAQ : les tarifs (data/offres.js) et les salutations. Jamais proposées en suggestion. */
const da = (n) => `${new Intl.NumberFormat(lang === 'en' ? 'en-GB' : 'fr-FR').format(n)} ${{ fr: 'DA', en: 'DZD', ar: 'دج' }[lang] || 'DA'}`;
export function builtins() {
  const p = { c: da(OFFRES.creative), i: da(OFFRES.ia), d: da(OFFRES.dev), b: da(OFFRES.both), a: da(OFFRES.all) };
  return [
    {
      id: '_prix',
      kw: 'prix, tarif, tarifs, coût, combien, cher, dinar, dinars, da, dzd, pack, packs, price, cost, how much, fee, سعر, الثمن, ثمن, كم, تكلفة, دينار, شحال, بشحال, chhal, bchhal, ch7al, chhal la formation, prix de la formation, tarif formation, soma',
      q: { fr: 'Combien coûte la formation ?', en: 'How much does the course cost?', ar: 'كم يكلّف التكوين؟' },
      a: {
        fr: `Une formation au choix : Créative ${p.c} · IA ${p.i}.\nPack complet (Créative + IA) : ${p.b}.\nFormation Sites & Apps : bientôt disponible.\n\nChaque formule donne un an d’accès à la plateforme. Paiement main à main, par CCP ou par BaridiMob, après ton inscription et l’appel de l’équipe sur WhatsApp.`,
        en: `One course of your choice: Creative ${p.c} · AI ${p.i}.\nComplete Pack (Creative + AI): ${p.b}.\nSites & Apps Course: coming soon.\n\nEach plan gives one year of access to the platform. You pay in person, by CCP or by BaridiMob, after you sign up and the team calls you on WhatsApp.`,
        ar: `تكوين واحد تختاره: الكرياتيف ${p.c} · الذكاء الاصطناعي ${p.i}.\nالباقة الكاملة (الكرياتيف + الذكاء الاصطناعي): ${p.b}.\nتكوين المواقع والتطبيقات: قريبًا.\n\nتمنحك كل صيغة وصولًا إلى المنصة لمدة سنة. الدفع يدًا بيد أو عبر CCP أو بريدي موب، بعد تسجيلك ومكالمة الفريق عبر واتساب.`,
      },
    },
    {
      id: '_salut',
      kw: 'bonjour, bonsoir, salut, salam, slt, coucou, merci, hello, hi, hey, thanks, thank, السلام, سلام, مرحبا, اهلا, شكرا, صحيت, صحة',
      q: { fr: 'Salam', en: 'Salam', ar: 'السلام عليكم' },
      a: {
        fr: 'Salam ! Pose-moi ta question sur les formations, l’inscription ou la plateforme : je te réponds avec les réponses de l’équipe.',
        en: 'Salam! Ask me about the courses, signing up or the platform: I answer with the team’s answers.',
        ar: 'وعليكم السلام! اسألني عن التكوينات أو التسجيل أو المنصة: أجيبك بإجابات الفريق.',
      },
    },
  ];
}

/* ------------------------------------------------------------------ */
/* Interface                                                           */
/* ------------------------------------------------------------------ */

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const para = (s) =>
  String(s || '')
    .split(/\n\s*\n/)
    .map((p) => `<p>${esc(p.trim()).replace(/\n/g, '<br>')}</p>`)
    .join('');
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Monte l'assistant dans la page.
 * links    : { <id d'entrée>: { href, label } } — bouton sous la réponse (ex. outils → #/outils)
 * whatsapp : numéro de l'équipe (chiffres), pour la réponse de secours
 * faqHref  : lien « toutes les questions »
 * extra    : entrées en plus de la FAQ (même forme que la FAQ, textes { fr, en, ar })
 * filter   : (entrée) => bool, entrées proposées en suggestion à l'ouverture
 * bottom   : décalage du bouton (ex. au-dessus d'une barre d'onglets mobile)
 * pro      : assistant des membres (questions publiques + questions pro reçues à la connexion)
 */
/**
 * lesson(id) → { href, title } de la leçon liée à une réponse (null si l'étudiant n'y a pas accès) ;
 * here() → leçon ouverte à l'écran, dont les questions passent en premier ; top : questions proposées à l'ouverture.
 */
export function mountAssistant({ links = {}, whatsapp = '', faqHref = '', extra = [], filter = () => true, bottom = '', pro = false, lesson = () => null, here = () => '', top = [] } = {}) {
  if (document.getElementById('ha-bot')) return;
  if (!document.querySelector('link[data-hb]')) {
    const css = document.createElement('link');
    css.rel = 'stylesheet';
    css.href = new URL('../css/assistant.css', import.meta.url).href;
    css.dataset.hb = '';
    document.head.appendChild(css);
  }
  const wrap = document.createElement('div');
  wrap.className = 'hb';
  if (bottom) wrap.style.setProperty('--hb-bottom', bottom);
  wrap.innerHTML = `<section class="hb-win" id="ha-bot" role="dialog" aria-modal="false" aria-labelledby="hb-name" hidden>
      <header class="hb-h"><span class="hb-av">${icon('bot', { size: 20 })}</span><div><b id="hb-name">${t(pro ? 'bot.namePro' : 'bot.name')}</b><small>${t(pro ? 'bot.subPro' : 'bot.sub')}</small></div><button class="hb-x" type="button" aria-label="${esc(t('bot.close'))}">${icon('x', { size: 18 })}</button></header>
      <div class="hb-log" role="log" aria-live="polite"></div>
      <form class="hb-f"><label class="sr-only" for="hb-in">${t('bot.ph')}</label><input class="hb-in" id="hb-in" type="text" maxlength="200" autocomplete="off" placeholder="${esc(t('bot.ph'))}" dir="auto"><button class="hb-send" type="submit" aria-label="${esc(t('bot.send'))}">${icon('send', { size: 18 })}</button></form>
    </section>
    <button class="hb-fab" type="button" aria-expanded="false" aria-controls="ha-bot">${icon('bot', { size: 22 })}<span class="hb-fab-t">${t('bot.fab')}</span></button>`;
  document.body.appendChild(wrap);
  const fab = wrap.querySelector('.hb-fab');
  const win = wrap.querySelector('.hb-win');
  const log = wrap.querySelector('.hb-log');
  const input = wrap.querySelector('.hb-in');
  let entries = [];
  let started = false;

  const pickL = (o) => FAQ.pickLang(o, lang);
  // Réponse plus haute que la fenêtre : on montre son début, pas sa fin
  const scroll = (m) => (log.scrollTop = m && m.offsetHeight > log.clientHeight - 60 ? m.offsetTop - log.offsetTop - 10 : log.scrollHeight);
  const say = (html, who = 'bot') => {
    const m = document.createElement('div');
    m.className = `hb-m is-${who}`;
    m.innerHTML = html;
    log.appendChild(m);
    scroll(m);
    return m;
  };
  const chips = (list) => `<div class="hb-chips">${list.map((e) => `<button type="button" class="hb-chip" data-q="${esc(e.id)}" dir="auto">${esc(pickL(e.q))}</button>`).join('')}</div>`;
  const waLink = (q) => (whatsapp ? `https://wa.me/${whatsapp}?text=${encodeURIComponent(t('bot.waMsg', { q }))}` : '');

  const linkOf = (ln) => `<a class="hb-link" href="${esc(ln.href)}"${/^https?:/.test(ln.href) ? ' target="_blank" rel="noopener"' : ''}><span dir="auto">${esc(ln.label)}</span> ${icon('arrow', { size: 14 })}</a>`;
  const answer = (e, others = []) => {
    const ls = e.les && lesson(e.les);
    const ln = links[e.id] || (ls && { href: ls.href, label: t('bot.lesson', { t: ls.title }) });
    say(`<b dir="auto">${esc(pickL(e.q))}</b>${para(pickL(e.a))}${ln ? linkOf(ln) : ''}${others.length ? `<p class="hb-k">${t('bot.near')}</p>${chips(others)}` : ''}`);
  };
  /** Pas de réponse sûre : les questions les plus proches s'il y en a, et toujours l'équipe. */
  const fallback = (q, close = []) => {
    const wa = waLink(q);
    say(
      `${close.length ? `<p>${t('bot.maybe')}</p>${chips(close)}<p class="hb-k">${t('bot.orTeam')}</p>` : `<p>${t('bot.none')}</p>`}<div class="hb-acts">${wa ? `<a class="hb-link is-wa" href="${esc(wa)}" target="_blank" rel="noopener">${icon('whatsapp', { size: 16 })} ${t('bot.wa')}</a>` : ''}${faqHref ? `<a class="hb-link" href="${esc(faqHref)}">${t('bot.all')}</a>` : ''}</div>`,
    );
  };
  // Thèmes (membres) : une catégorie, puis ses questions six par six
  const PAGE = 6;
  const themes = () => {
    const cats = FAQ.CATS.filter((c) => entries.some((e) => e.cat === c && e.aud !== 'public'));
    return cats.length > 1 ? `<p class="hb-k">${t('bot.themes')}</p><div class="hb-chips">${cats.map((c) => `<button type="button" class="hb-chip is-cat" data-cat="${c}">${esc(t(`faq.cat.${c}`))}</button>`).join('')}</div>` : '';
  };
  const theme = (cat, from = 0) => {
    const list = entries.filter((e) => e.cat === cat && !e.id.startsWith('_'));
    const left = list.length - from - PAGE;
    say(`<b>${esc(t(`faq.cat.${cat}`))}</b>${chips(list.slice(from, from + PAGE))}${left > 0 ? `<div class="hb-chips"><button type="button" class="hb-chip is-cat" data-cat="${cat}" data-from="${from + PAGE}">${esc(t('bot.more'))} (${left})</button></div>` : ''}`);
  };
  // Leçon ouverte à l'écran : ses questions d'abord (proposées une fois par leçon)
  let seenAt = '';
  const lessonQs = () => {
    const id = here();
    if (!id || id === seenAt) return [];
    seenAt = id;
    return entries.filter((e) => e.les === id).slice(0, 4);
  };
  const reply = (fn) => {
    if (reduce) return fn();
    const dots = say(`<span class="hb-dots" aria-label="${esc(t('bot.typing'))}"><i></i><i></i><i></i></span>`);
    setTimeout(() => {
      dots.remove();
      fn();
    }, 420);
  };

  const ask = (text) => {
    const q = text.trim();
    if (!q) return;
    say(`<p dir="auto">${esc(q)}</p>`, 'me');
    const found = match(q, entries);
    const close = (x) => x.score >= MAYBE && x.e.id !== '_salut';
    reply(() => {
      const best = found[0];
      if (!best || best.score < SURE) return fallback(q, found.filter(close).slice(0, 3).map((x) => x.e));
      answer(
        best.e,
        found.slice(1, 4).filter(close).map((x) => x.e),
      );
    });
  };

  const start = async () => {
    if (started) return;
    started = true;
    await FAQ.ready();
    entries = [...(pro ? FAQ.memberList() : FAQ.list()), ...extra, ...builtins()].filter((e) => pickL(e.q) && pickL(e.a));
    const mine = lessonQs();
    const sug = top.length ? top.map((id) => entries.find((e) => e.id === id)).filter(Boolean) : entries.filter((e) => !e.id.startsWith('_') && filter(e));
    say(`<p>${t(pro ? 'bot.helloPro' : 'bot.hello')}</p>${mine.length ? `<p class="hb-k">${t('bot.here')}</p>${chips(mine)}` : chips(sug.slice(0, 4))}${pro ? themes() : ''}`);
    log.scrollTop = 0;
  };

  const open = (v) => {
    win.hidden = !v;
    fab.setAttribute('aria-expanded', String(v));
    wrap.classList.toggle('is-open', v);
    if (v) {
      if (!started) start();
      else {
        const mine = lessonQs();
        if (mine.length) say(`<p>${t('bot.here')}</p>${chips(mine)}`);
      }
      setTimeout(() => input.focus(), 30);
    } else fab.focus();
  };
  fab.addEventListener('click', () => open(win.hidden));
  wrap.querySelector('.hb-x').addEventListener('click', () => open(false));
  wrap.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !win.hidden) open(false);
  });
  wrap.querySelector('.hb-f').addEventListener('submit', (e) => {
    e.preventDefault();
    ask(input.value);
    input.value = '';
  });
  log.addEventListener('click', (e) => {
    const c = e.target.closest('.hb-chip');
    if (c?.dataset.cat) {
      const { cat, from = 0 } = c.dataset;
      if (from) c.closest('.hb-chips').remove();
      else say(`<p>${esc(t(`faq.cat.${cat}`))}</p>`, 'me');
      reply(() => theme(cat, +from));
      return;
    }
    if (c) {
      const it = entries.find((x) => x.id === c.dataset.q);
      if (!it) return;
      say(`<p dir="auto">${esc(pickL(it.q))}</p>`, 'me');
      reply(() => answer(it));
      return;
    }
    // Un lien interne (#/outils…) referme la fenêtre pour laisser voir la page
    const a = e.target.closest('a.hb-link');
    if (a && a.getAttribute('href')?.startsWith('#')) open(false);
  });
  return { open: () => open(true) };
}

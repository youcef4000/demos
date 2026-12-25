// « Chhal yekfini ? » : une somme, des jours, des bouches à nourrir.
import { PAR_ID } from '../catalogue.js';
import { nouvelId } from '../depot.js';
import { aAcheter, autres, calculer, coutRecette, portions } from '../planifier.js';
import { PLACARD, RECETTE } from '../recettes.js';
import { bulle, champ, da, daT, dessin, feuille, h, ic, jours, nb, nom, num, partager, pasAPas, personnes, puce, qte, t, T } from '../ui.js';
import { source } from './accueil.js';

const MOMENT = { matin: ['Matin', 'الصباح'], midi: ['Midi', 'الغداء'], soir: ['Soir', 'العشاء'] }, SANS = { viande: ['Viande et poulet', 'اللحم والدجاج'], poisson: ['Poisson et thon', 'السمك والتونة'], oeuf: ['Œufs', 'البيض'], four: ['Plats au four', 'أطباق الفرن'] };
const demande = (e) => ({ budget: e.somme, jours: e.duree, adultes: e.foyer.adultes, enfants: e.foyer.enfants, w: e.w, chezMoi: e.chezMoi, sans: e.sans, repas: e.repas.length ? e.repas : ['matin', 'midi', 'soir'] });

const phrase = (e) => `<p class="phrase">${t('J’ai', 'عندي')} <label class="invisible" for="somme">${t('La somme', 'المبلغ')}</label><input id="somme" data-i="somme" inputmode="numeric" autocomplete="off" value="${nb(e.somme)}"> ${t('DA', 'دج')}<br>${t('pour', 'لمدة')} <label class="invisible" for="duree">${t('Nombre de jours', 'عدد الأيام')}</label><input id="duree" class="jours" data-i="duree" inputmode="numeric" autocomplete="off" value="${e.duree}"> ${t('jours.', 'أيام.')}</p>`;
export const entetePhrase = (c, carte = false) => `<form data-s="yekfini">${carte ? `<h2 style="font-size:18px;color:var(--gris)">${t('Chhal yekfini ?', 'شحال يكفيني؟')}</h2>` : ''}${phrase(c.e)}<p class="${carte ? 'petit' : 'sous'}">${t(`Qu’est-ce que j’achète pour tenir, à ${personnes(c.e.foyer)} ?`, `واش نشري باش يكفيني، ${personnes(c.e.foyer)}؟`)}</p><button class="bouton mandarine" ${carte ? 'style="margin-top:14px"' : ''}>${t('Chhal yekfini ?', 'شحال يكفيني؟')}</button></form>`;
let attente; const plusTard = (c, f) => { clearTimeout(attente); attente = setTimeout(f, 380); };
export const reglerPhrase = {
  champs: { somme: (c, i) => { c.e.somme = Math.min(1e6, num(i.value)); c.e.plan = null; c.garder(); }, duree: (c, i) => { c.e.duree = Math.min(30, Math.max(1, Math.round(num(i.value)) || 1)); c.e.plan = null; c.garder(); } },
  gestes: { yekfini: (c) => { c.e.plan = null; c.garder(); c.aller('yekfini'); } },
};
function trouver(c, neuf) { const e = c.e, cle = JSON.stringify([demande(e), c.donnees.maj, e.miens.length]); if (!neuf && e.plan?.cle === cle && e.plan.jours) return e.plan; if (!(e.somme > 0)) return null; const graine = neuf ? ((e.plan?.graine || 1) % 50) + 1 : 1; e.plan = { ...calculer(c.prix, { ...demande(e), graine }), graine, cle }; e.coche = []; c.garder(); return e.plan; }

const trio = (r) => { const l = Object.entries(r.ing).filter(([id]) => !['huile', 'sucre', 'ail', 'cafe', 'the', 'levure', 'pain', 'tomate-concentree'].includes(id)).sort((a, b) => b[1] - a[1]).map(([id]) => id), x = [...l, ...Object.keys(r.ing).filter((i) => !l.includes(i))]; return `<span class="trio">${x.slice(0, 3).map((id) => dessin(id, '')).join('')}</span>`; };
const verdict = (c, p) => {
  const e = c.e; if (p.verdict === 'vide') return `<div class="verdict non"><h2>${t('Aucun menu possible', 'لا توجد قائمة ممكنة')}</h2><p>${t('Tu as écarté trop de choses. Enlève une exclusion.', 'استبعدت أشياء كثيرة. احذف واحدة منها.')}</p></div>`;
  if (p.verdict === 'non') return `<div class="verdict non"><h2>${p.tientJours ? t(`${daT(e.somme)} tiennent ${jours(p.tientJours)}, pas ${p.joursVoulus}`, `${daT(e.somme)} تكفي ${jours(p.tientJours)} وليس ${p.joursVoulus}`) : t(`${daT(e.somme)}, c’est trop juste`, `${daT(e.somme)} لا تكفي`)}</h2><p>${p.ilFaut ? t(`Pour ${jours(e.duree)} à ${personnes(e.foyer)}, compte environ ${daT(p.ilFaut)} en cuisinant au plus économique.`, `لـ ${jours(e.duree)} (${personnes(e.foyer)})، يلزمك حوالي ${daT(p.ilFaut)} بأرخص طبخ ممكن.`) : ''} ${t(e.chezMoi.length ? 'Chaque chose que tu as déjà à la maison fait durer la somme.' : 'Tu as déjà de l’huile, du sucre, de la semoule ? Coche-les : la somme ira plus loin.', e.chezMoi.length ? 'كل ما هو موجود عندك في الدار يجعل المبلغ يدوم أكثر.' : 'عندك زيت، سكر، سميد؟ أشّر عليها: المبلغ يكفي أكثر.')}</p>${p.tientJours ? faits(p) : ''}</div>`;
  return `<div class="verdict"><h2>${t('Oui, ça tient', 'نعم، يكفي')}</h2><p>${t(`${jours(e.duree)} de repas pour ${personnes(e.foyer)}${p.verdict === 'large' ? ', et il te reste de la marge.' : '.'}`, `وجبات ${jours(e.duree)} لـ ${personnes(e.foyer)}${p.verdict === 'large' ? '، ويبقى لك فائض.' : '.'}`)}</p>${faits(p)}</div>`;
};
const faits = (p) => `<dl class="faits"><div><dt>${t('Les courses', 'القضيان')}</dt><dd>${da(p.cout)}</dd></div><div><dt>${t('Il te reste', 'يبقى لك')}</dt><dd>${da(p.reste)}</dd></div><div><dt>${t('Par personne, par jour', 'للشخص في اليوم')}</dt><dd>${da(p.parPersonneJour)}</dd></div></dl>`;
const lignesTicket = (c, p) => p.liste.filter((x) => !x.chezMoi).map((x) => `<li class="${c.e.coche.includes(x.id) ? 'fait' : ''}"><label><input type="checkbox" data-i="coche" value="${x.id}" ${c.e.coche.includes(x.id) ? 'checked' : ''}>${dessin(x.id, 'dessin menu')}<span class="corps"><b class="fort">${h(nom(x.id))}</b> <span class="mini">${qte(x.id, x.q)}${x.extra ? `, ${t('avec ce qui reste', 'بما بقي')}` : ''}</span></span></label>${da(x.total)}</li>`).join('');
const texteListe = (c, p) => `${t(`J’ai ${daT(c.e.somme)} pour ${jours(p.jours.length)}, à ${personnes(c.e.foyer)} :`, `عندي ${daT(c.e.somme)} لـ ${jours(p.jours.length)}، ${personnes(c.e.foyer)}:`)}\n${p.liste.filter((x) => !x.chezMoi).map((x) => `• ${nom(x.id)} ${qte(x.id, x.q)} : ${daT(x.total)}`).join('\n')}\n${t('Total', 'المجموع')} : ${daT(p.cout)}\n\n${p.jours.map((j, i) => `${t('Jour', 'اليوم')} ${i + 1} : ${Object.values(j).map((id) => T([RECETTE[id].fr, RECETTE[id].ar])).join(', ')}`).join('\n')}`;

function resultat(c) {
  const p = trouver(c); if (!p) return `<p class="petit">${t('Écris une somme pour commencer.', 'أدخل مبلغا للبدء.')}</p>`; if (!p.jours.length) return verdict(c, p); const chez = p.liste.filter((x) => x.chezMoi);
  return `${verdict(c, p)}
  <section><div class="titre"><h2>${t('À acheter', 'القضيان')}</h2><span class="petit">${t('Coche au fur et à mesure', 'أشّر عند الشراء')}</span></div><div class="ticket"><ul>${lignesTicket(c, p)}<li class="total"><span class="corps">${t('Total', 'المجموع')}</span>${da(p.cout)}</li></ul></div>${chez.length ? `<p class="petit">${t('Déjà chez toi', 'موجود عندك')} : ${chez.map((x) => `${h(nom(x.id))} (${qte(x.id, Math.max(x.besoin, 0.01))})`).join(', ')}.</p>` : ''}
  <div class="cote" style="margin-top:14px"><button class="bouton" data-g="envoyer">${ic('partage')}${t('Envoyer la liste', 'إرسال القائمة')}</button><button class="bouton clair" data-g="caddie">${ic('caddie')}${t('Aller au marché avec', 'خذها معك إلى السوق')}</button></div></section>
  <section><div class="titre"><h2>${t('À manger', 'الوجبات')}</h2><button class="lien" data-g="autre">${ic('change')}${t('Un autre menu', 'قائمة أخرى')}</button></div>${p.jours.map((j, i) => `<div class="jour"><h3>${t('Jour', 'اليوم')} ${i + 1}</h3>${Object.entries(j).map(([q, id]) => { const r = RECETTE[id]; return `<div class="repas">${trio(r)}<button class="corps" data-g="recette" data-v="${id}"><span class="mini">${T(MOMENT[q])}, ${r.min} min</span><b>${h(T([r.fr, r.ar]))}</b></button><button class="rond" data-g="changer" data-j="${i}" data-q="${q}" aria-label="${t('Changer ce repas', 'تغيير هذه الوجبة')}">${ic('change')}</button></div>`; }).join('')}</div>`).join('')}</section>
  <p class="note">${t(`Environ ${nb(p.kcal)} kcal et ${p.prot} g de protéines par adulte et par jour, d’après les tables de composition des aliments. C’est un repère, pas un avis médical. Les restes (huile, sucre, café) serviront après.`, `حوالي ${nb(p.kcal)} سعرة و${p.prot} غ بروتين للبالغ في اليوم حسب جداول تركيب الأغذية. هذا مؤشر وليس رأيا طبيا. ما يبقى من زيت وسكر وقهوة يستعمل بعدها.`)}</p>${source(c)}`;
}
const recalculer = (c) => plusTard(c, () => c.zone('resultat', resultat(c)));
const bascule = (l, v) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]);
const reglages = (c) => { const e = c.e; return `<div class="pile"><div class="puces">${[1, 3, 5, 7, 15, 30].map((n) => puce('jours', n, jours(n), e.duree === n)).join('')}</div>
  <div class="entre"><span class="legende">${t('Adultes', 'البالغون')}</span>${pasAPas('adultes', e.foyer.adultes, 1, 12, t('Adultes', 'البالغون'))}</div><div class="entre"><span class="legende">${t('Enfants (moins de 12 ans)', 'الأطفال (أقل من 12 سنة)')}</span>${pasAPas('enfants', e.foyer.enfants, 0, 12, t('Enfants', 'الأطفال'))}</div>
  <details class="plus" ${e.chezMoi.length ? 'open' : ''}><summary>${t('J’ai déjà à la maison', 'عندي في الدار')}${e.chezMoi.length ? ` (${e.chezMoi.length})` : ''}</summary><div class="pile"><div class="puces">${PLACARD.map((id) => puce('chez', id, `${dessin(id)}${h(nom(id))}`, e.chezMoi.includes(id))).join('')}</div></div></details>
  <details class="plus" ${e.sans.length || e.repas.length < 3 ? 'open' : ''}><summary>${t('Sans, et quels repas', 'بدون، وأي وجبات')}</summary><div class="pile"><p class="petit">${t('Je ne veux pas de :', 'لا أريد:')}</p><div class="puces">${Object.entries(SANS).map(([k, x]) => puce('sans', k, T(x), e.sans.includes(k))).join('')}</div><p class="petit">${t('Compter ces repas :', 'احسب هذه الوجبات:')}</p><div class="puces">${Object.entries(MOMENT).map(([k, x]) => puce('repas', k, T(x), e.repas.includes(k))).join('')}</div></div></details></div>`; };
const regler = (f) => (c, b) => { f(c.e, b.dataset.v); c.e.plan = null; c.garder(); c.zone('reglages', reglages(c)); const d = document.getElementById('duree'); if (d) d.value = c.e.duree; recalculer(c); };

export default {
  titre: () => t('Chhal yekfini ?', 'شحال يكفيني؟'),
  tete: (c) => `<h1 class="fort" style="font-size:20px;letter-spacing:0">${t('Chhal yekfini ?', 'شحال يكفيني؟')}</h1>${phrase(c.e)}`,
  corps: (c) => `<div class="colonnes"><div class="colle"><section class="carte" id="reglages">${reglages(c)}</section></div><div class="pile" style="gap:26px" id="resultat" aria-live="polite">${resultat(c)}</div></div>`,
  champs: {
    somme: (c, i) => { reglerPhrase.champs.somme(c, i); recalculer(c); }, duree: (c, i) => { if (!i.value) return; reglerPhrase.champs.duree(c, i); c.zone('reglages', reglages(c)); recalculer(c); },
    coche: (c, i) => { c.e.coche = bascule(c.e.coche, i.value); c.garder(); i.closest('li').classList.toggle('fait', i.checked); },
  },
  gestes: {
    jours: regler((e, v) => { e.duree = Number(v); }), adultes: regler((e, v) => { e.foyer.adultes = Math.min(12, Math.max(1, e.foyer.adultes + Number(v))); }), enfants: regler((e, v) => { e.foyer.enfants = Math.min(12, Math.max(0, e.foyer.enfants + Number(v))); }),
    chez: regler((e, v) => { e.chezMoi = bascule(e.chezMoi, v); }), sans: regler((e, v) => { e.sans = bascule(e.sans, v); }), repas: regler((e, v) => { const l = bascule(e.repas, v); if (l.length) e.repas = l; }),
    autre: (c) => { trouver(c, true); c.zone('resultat', resultat(c)); bulle(t('Nouveau menu, même somme.', 'قائمة جديدة بنفس المبلغ.')); },
    envoyer: (c) => partager({ texte: `${texteListe(c, c.e.plan)}\n\n${t('Calculé avec Chhal', 'حُسب بتطبيق شحال')}`, url: new URL('../', location.href.split('#')[0].split('?')[0]).href }),
    caddie: (c) => { c.e.caddie = { budget: c.e.somme, l: c.e.plan.liste.filter((x) => !x.chezMoi).map((x) => ({ i: nouvelId(), p: x.id, q: x.q, prix: Math.round(x.total), pris: c.e.coche.includes(x.id) })) }; c.garder(); c.aller('caddie'); },
    recette: (c, b) => voirRecette(c, b.dataset.v),
    changer: (c, b) => {
      const p = c.e.plan, j = Number(b.dataset.j), q = b.dataset.q, d = { ...demande(c.e), jours: p.jours.length }, l = autres(c.prix, d, p, j, q); const ligne = (x) => { const r = RECETTE[x.id]; return `<button class="ligne" data-g="choisir" data-v="${x.id}">${trio(r)}<span class="corps"><span class="nom">${h(T([r.fr, r.ar]))}</span><span class="mini">${r.min} min${x.depasse ? `, ${t('dépasse la somme', 'يتجاوز المبلغ')}` : ''}</span></span><span class="mini fort">${x.ecart > 0 ? `+${daT(x.ecart)}` : x.ecart < 0 ? `−${daT(-x.ecart)}` : t('même prix', 'نفس السعر')}</span></button>`; };
      feuille(t(`Jour ${j + 1}, ${T(MOMENT[q]).toLowerCase()}`, `اليوم ${j + 1}، ${T(MOMENT[q])}`), `<p class="petit">${t('L’écart est calculé sur toute la liste de courses.', 'الفرق محسوب على كامل القائمة.')}</p><div class="lignes">${l.map(ligne).join('')}</div>`, { gestes: { choisir: (x, f) => {
        const verrous = {}; p.jours.forEach((a, k) => Object.entries(a).forEach(([m, id]) => { verrous[`${k}-${m}`] = id; })); verrous[`${j}-${q}`] = x.dataset.v; const n = calculer(c.prix, { ...d, budget: Math.max(c.e.somme, p.cout + 1e5), verrous, graine: p.graine }); const cout = n.liste.filter((y) => !y.extra).reduce((s, y) => s + y.total, 0), garde = n.liste.filter((y) => !y.extra);
        c.e.plan = { ...p, liste: garde, jours: n.jours, cout: Math.round(cout), reste: Math.round(c.e.somme - cout), kcal: n.kcal, prot: n.prot, parPersonneJour: Math.round(cout / ((c.e.foyer.adultes + c.e.foyer.enfants) * p.jours.length)) }; if (cout > c.e.somme) bulle(t(`Attention : la liste dépasse de ${daT(cout - c.e.somme)}.`, `انتبه: القائمة تتجاوز بـ ${daT(cout - c.e.somme)}.`)); c.garder(); f.fermer(); c.zone('resultat', resultat(c));
      } } });
    },
  },
};
export function voirRecette(c, id) {
  const r = RECETTE[id], n = portions(c.e.foyer), cout = coutRecette(c.prix, id, n, c.e.w);
  feuille(h(T([r.fr, r.ar])), `<p class="petit">${r.min} min, ${t(`pour ${personnes(c.e.foyer)}`, `لـ ${personnes(c.e.foyer)}`)}${cout ? `, ${t(`environ ${daT(cout)} d’ingrédients`, `حوالي ${daT(cout)} من المكونات`)}` : ''}</p><p>${h(T(r.faire))}</p><ul class="lignes">${Object.entries(r.ing).map(([i, q]) => { const x = q * n, p = PAR_ID[i]; return `<li class="ligne" style="min-height:52px;padding-inline:0">${dessin(i, 'dessin menu')}<span class="corps">${h(nom(i))}</span><span class="fort">${p.base === 'u' ? qte(i, Math.max(1, Math.round(x * 2) / 2)) : x < 1 ? qte(i, Math.max(0.005, Math.round(x * 200) / 200)) : qte(i, Math.round(x * 10) / 10)}</span></li>`; }).join('')}</ul>`);
}

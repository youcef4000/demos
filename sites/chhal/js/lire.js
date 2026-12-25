// Lire ce que les gens écrivent : une publication Facebook, une ardoise, une ligne de dépense. En français, en darja, en arabe, en dinars ou en centimes.
// Aucun service en ligne : tout se passe dans le téléphone. Ce qui n'est pas sûr est signalé, et c'est toujours la personne qui valide.
import { PAR_ID, PRODUITS, sansAccents } from './catalogue.js';

const LETTRE = 'a-z\\u0600-\\u06ff', chiffres = (s) => s.replace(/[٠-٩]/g, (c) => String(c.charCodeAt(0) - 0x660)).replace(/٫/g, '.').replace(/٬/g, ' ');
const echap = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Les noms les plus longs d'abord : « tomate concentrée » avant « tomate ».
const NOMS = PRODUITS.flatMap((p) => [...new Set([...p.mots.split('|'), p.fr, p.ar].map((m) => sansAccents(m)))].map((m) => ({ id: p.id, m }))).sort((a, b) => b.m.length - a.m.length);
const CHERCHE = NOMS.map(({ id, m }) => ({ id, m, r: new RegExp(`(?<![${LETTRE}])${echap(m)}(?![${LETTRE}])`, 'g') }));
const UNITES = [[/^(kg|kilo|kilos|kilogrammes?|كغ|كلغ|كيلو|كيلوغرام|كغم)$/, 'kg', 1], [/^(g|gr|grs|grammes?|غ|غرام|غرامات)$/, 'kg', 0.001], [/^(l|litres?|ل|لتر|ليتر)$/, 'L', 1], [/^(cl)$/, 'L', 0.01], [/^(ml|مل)$/, 'L', 0.001], [/^(plateaux?|plaques?|بلاطو|صفيحه|طبق)$/, 'plateau', 30]];
const U = 'kilogrammes?|kilos?|kg|grammes?|grs?|g|litres?|l|cl|ml|plateaux?|كيلوغرام|كيلو|كلغ|كغم|كغ|غرامات|غرام|غ|ليتر|لتر|ل|مل|بلاطو|صفيحه';
const uniteDe = (s) => { const x = UNITES.find(([r]) => r.test(s)); return x ? { u: x[1], f: x[2] } : null; };
const NOMBRE = '(\\d{1,3}(?:[ \\u00a0\\u202f.]\\d{3})+(?!\\d)|\\d+(?:[.,]\\d+)?)', nb = (s) => Number(/^\d{1,3}([ \u00a0\u202f.]\d{3})+$/.test(s) ? s.replace(/[^\d]/g, '') : s.replace(',', '.'));
const DA = 'da|dzd|dinars?|دج|دينار|دنانير|د\\.ج', MILLE = 'alf|mille|الف|الاف|آلاف';

export function trouverProduits(texte) {
  const t = sansAccents(chiffres(texte)), pris = [], l = []; for (const { id, m, r } of CHERCHE) for (const x of t.matchAll(r)) { const a = x.index, b = a + m.length; if (pris.some(([c, d]) => a < d && b > c)) continue; pris.push([a, b]); l.push({ id, a, b }); }
  return { t, l: l.sort((x, y) => x.a - y.a) };
}
// « 35 ألف » se dit pour 350 DA (35 000 centimes) ; « 65000 » écrit pour 650 DA. On choisit la lecture la plus proche du prix connu.
function enDinars(n, mot, attendu) {
  const l = mot && new RegExp(`^(${MILLE})$`).test(mot) ? [{ v: n * 10, centimes: true }, { v: n * 1000 }] : [{ v: n }, ...(!mot && n >= 1000 && n % 100 === 0 ? [{ v: n / 100, centimes: true }] : [])]; if (l.length === 1 || !attendu) return l[0];
  const loin = (x) => Math.abs(Math.log(x.v / attendu)); return l.sort((a, b) => loin(a) - loin(b))[0];
}
const quantites = (s) => [...s.matchAll(new RegExp(`(?<![\\d.,])(?:(\\d+)\\s*[x×*]\\s*)?${NOMBRE}?\\s*(${U})(?![${LETTRE}])`, 'g'))].map((m) => { const x = uniteDe(m[3]); return x && { u: x.u, q: (m[1] ? Number(m[1]) : 1) * (m[2] ? nb(m[2]) : 1) * x.f, dit: !!m[2], a: m.index, b: m.index + m[0].length }; }).filter((x) => x && x.q > 0);
const MOIS = { janvier: 1, جانفي: 1, fevrier: 2, فيفري: 2, mars: 3, مارس: 3, avril: 4, افريل: 4, mai: 5, ماي: 5, juin: 6, جوان: 6, juillet: 7, جويليه: 7, aout: 8, اوت: 8, septembre: 9, سبتمبر: 9, octobre: 10, اكتوبر: 10, novembre: 11, نوفمبر: 11, decembre: 12, ديسمبر: 12 };
export function lireFin(texte, maintenant = Date.now()) {
  const t = sansAccents(chiffres(texte)), avant = "(?:jusqu'?au|jusqu’au|valable au|fin le|الي غايه|لغايه|حتي|الي)\\s*(?:يوم\\s*)?", d = new Date(maintenant); let m = new RegExp(`${avant}(\\d{1,2})\\s*[/.-]\\s*(\\d{1,2})(?:\\s*[/.-]\\s*(20\\d\\d))?`).exec(t), j, mo, a; if (m) [j, mo, a] = [Number(m[1]), Number(m[2]), m[3] && Number(m[3])];
  else { m = new RegExp(`${avant}(\\d{1,2})\\s+(${Object.keys(MOIS).join('|')})`).exec(t); if (m) [j, mo] = [Number(m[1]), MOIS[m[2]]]; } if (!m || mo < 1 || mo > 12 || j < 1 || j > 31) return null;
  if (!a) { a = d.getUTCFullYear(); if (Date.UTC(a, mo - 1, j + 1) < maintenant - 30 * 864e5) a++; } return `${a}-${String(mo).padStart(2, '0')}-${String(j).padStart(2, '0')}`;
}
// Toutes les offres d'un texte : [{ id, q, u (unité de base), prix payé, unitaire, ancien, centimes, sur }]
export function lirePrix(texte, refDe = () => null) {
  const r = [], vus = new Set();
  for (const brute of String(texte).split(/[\n•●▪✅🔴🟢👉]|\s[-–]\s|(?<=[^\d]);/)) {
    const { t, l } = trouverProduits(brute); if (!l.length) continue;
    l.forEach((p, i) => {
      const suivant = l[i + 1]?.a ?? t.length, debut = i ? l[i - 1].fin ?? l[i - 1].b : 0, avant = t.slice(debut, p.a), apres = t.slice(p.b, suivant), P = PAR_ID[p.id]; let zone = apres, decale = p.b;
      const lire = (s) => [...s.matchAll(new RegExp(`(?<![\\d.,/])${NOMBRE}\\s*(${DA}|${MILLE})?(?![\\d${LETTRE}%/])`, 'g'))].map((m) => ({ n: nb(m[1]), mot: m[2], a: m.index, b: m.index + m[0].length })).filter((x) => x.n >= 5);
      const qa = quantites(avant), qb = quantites(zone), q = qb.find((x) => x.dit) || (qa.at(-1)?.dit ? qa.at(-1) : null) || qb[0] || qa.at(-1) || null, dansQ = (x, l) => l.some((k) => k.dit && x.a < k.b && x.b > k.a);
      let nombres = lire(zone).filter((x) => !dansQ(x, qb)); if (!nombres.length && i === 0) { nombres = lire(avant).filter((x) => !dansQ(x, qa)); zone = avant; decale = 0; } if (!nombres.length) return;
      const avecDA = nombres.filter((x) => x.mot && new RegExp(`^(${DA})$`).test(x.mot)), choisi = avecDA[0] || nombres[0];
      let base = P.vente, dite = false; if (q) { if (q.u === 'plateau') { if (P.base === 'u') { base = 30 * (q.q / 30); dite = true; } } else if (q.u === P.base) { base = q.q; dite = true; } } else if (P.base === 'u' && zone === apres && /(?:^|\s)(\d{1,2})\s*$/.test(avant)) { base = Number(/(\d{1,2})\s*$/.exec(avant)[1]) || 1; dite = true; } else if (P.id === 'oeuf') { const u = refDe(p.id); base = u && choisi.n < u * 6 ? 1 : 30; }
      const ref = refDe(p.id), lu = enDinars(choisi.n, choisi.mot, ref ? ref * base : null); let ancien = null; const au = /(?:au lieu de|avant|بدل(?:ا من)?|بعدما كان|كان)\s*:?\s*/.exec(zone);
      if (au) { const x = lire(zone.slice(au.index + au[0].length))[0]; if (x) { ancien = enDinars(x.n, x.mot, ref ? ref * base : null).v; if (Math.abs(ancien - lu.v) < 0.5) { const autre = nombres.find((k) => Math.abs(k.n - x.n) > 0.5); if (autre) lu.v = enDinars(autre.n, autre.mot, ref ? ref * base : null).v; } } }
      p.fin = decale + choisi.b; const unitaire = lu.v / base, cle = `${p.id}|${base}|${lu.v}`; if (vus.has(cle) || !(unitaire > 0)) return; vus.add(cle); const x = ref ? unitaire / ref : 1;
      r.push({ id: p.id, q: base, prix: Math.round(lu.v * 100) / 100, unitaire: Math.round(unitaire * 100) / 100, ancien: ancien && ancien > lu.v ? ancien : null, centimes: !!lu.centimes, sur: dite && !lu.centimes && x > 0.35 && x < 2.2, ligne: brute.trim().slice(0, 160) });
    });
  }
  return r;
}
// Une dépense tapée d'un trait : « 2 kg batata 180 », « taxi 300 », « flexy 500 ».
export const CLES = { transport: 'taxi|bus|tram|tramway|metro|train|essence|gasoil|mazout|sirghaz|gpl|yassir|heetch|parking|vidange|طاكسي|حافله|بنزين|مازوت|سيرغاز|نقل', factures: 'sonelgaz|electricite|gaz|seaal|loyer|kra|adsl|idoom|internet|flexy|recharge|credit telephone|سونلغاز|كهرباء|غاز|كراء|فليكسي|انترنت|ماء الحنفيه', sante: 'pharmacie|medecin|docteur|analyse|dentiste|dwa|صيدليه|دواء|طبيب|تحاليل', maison: 'javel|lessive|savon|shampoing|couches|dentifrice|vaisselle|جافيل|صابون|شامبوان|حفاظات|مسحوق', ecole: 'ecole|cahier|stylo|cours|creche|cartable|مدرسه|كراس|دروس|روضه|محفظه', sorties: 'cafe dehors|cafeteria|pizza|fast food|resto|restaurant|gazelle|glace|chicha|مطعم|بيتزا|مقهي', habits: 'habits|chaussures|pantalon|robe|7wayedj|hwayedj|ملابس|حذاء|سروال', cadeaux: 'cadeau|sadaka|zakat|aide|هديه|صدقه|زكاه' };
export function lireDepense(texte, refDe) {
  const t = sansAccents(chiffres(texte)).trim(); if (!t) return null; const p = lirePrix(texte, refDe)[0]; if (p) return { cat: 'courses', montant: p.prix, p: p.id, q: p.q, note: texte.trim().slice(0, 60) };
  const n = [...t.matchAll(new RegExp(`${NOMBRE}\\s*(${DA}|${MILLE})?`, 'g'))].map((m) => ({ v: m[2] && new RegExp(`^(${MILLE})$`).test(m[2]) ? nb(m[1]) * 10 : nb(m[1]) })).at(-1); if (!n || !(n.v > 0)) return null;
  const cat = Object.entries(CLES).find(([, m]) => new RegExp(`(?<![${LETTRE}])(${m.split('|').map((x) => echap(sansAccents(x))).join('|')})(?![${LETTRE}])`).test(t))?.[0] || (trouverProduits(texte).l.length ? 'courses' : 'autre'); return { cat, montant: n.v, note: texte.trim().slice(0, 60) };
}

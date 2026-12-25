// Ce que montre une carte rangée dans Apple Wallet ou Google Wallet : le même contenu pour les deux, dans la langue du magasin.
import { dico, monnaieDe, nombre, somme } from '../../sites/zidli/js/langues.js';
import { menu, prochain, sommet } from '../../sites/zidli/js/regles.js';

export const POCHE = {
  carte: ['Carte de {nom}', 'بطاقة {nom}', '{nom} card'], passages: ['Passages', 'الزيارات', 'Visits'], points: ['Points', 'النقاط', 'Points'], cagnotte: ['Cagnotte', 'الرصيد', 'Balance'],
  prochain: ['Prochain cadeau', 'الهدية القادمة', 'Next gift'], choisir: ['À choisir dès maintenant', 'اختر الآن', 'Ready to choose'], des: ['Utilisable à partir de', 'يُستعمل ابتداءً من', 'Usable from'], pret: ['Utilisable maintenant', 'يمكن استعماله الآن', 'Ready to use'], attend: ['Un cadeau vous attend', 'هدية في انتظارك', 'A gift is waiting'],
  mot: ['Dernière nouvelle', 'آخر خبر', 'Latest news'], 'mot.vide': ['Votre carte est rangée ici. Elle se met à jour toute seule.', 'بطاقتك محفوظة هنا، وتتحدّث وحدها.', 'Your card lives here. It updates by itself.'], ouvrir: ['Toute la carte, vos cadeaux et vos données', 'البطاقة كاملة، هداياك وبياناتك', 'Your full card, gifts and data'], adresse: ['Adresse', 'العنوان', 'Address'], horaires: ['Horaires', 'المواقيت', 'Opening hours'], tel: ['Téléphone', 'الهاتف', 'Phone'],
};
const t = dico(POCHE);
export function contenu(b, c, cadeaux, adresse) {
  const L = b.langue, r = b.regles, x = (cle, v) => t(cle, v, L), prix = (n) => somme(n, monnaieDe(b.pays), L), but = prochain(r, c.points), total = sommet(r), atteint = r.mode === 'cagnotte' ? c.points >= r.objectif && c.points > 0 : c.points >= but.cout;
  return { L, titre: b.nom, carte: x('carte', { nom: b.nom }), code: c.code, qr: `ZIDLI:${c.code}`, lien: `${adresse}/c/?j=${encodeURIComponent(c.jeton)}`, mots: { mot: x('mot'), vide: x('mot.vide'), ouvrir: x('ouvrir'), attend: x('attend') },
    solde: { nom: x(r.mode === 'montant' ? 'points' : r.mode), dit: r.mode === 'cagnotte' ? prix(c.points) : r.mode === 'montant' ? nombre(c.points, L) : `${c.points} / ${total}` },
    suite: r.mode === 'cagnotte' ? { nom: x(atteint ? 'pret' : 'des'), dit: atteint ? prix(c.points) : prix(r.objectif) } : { nom: x(atteint ? 'choisir' : 'prochain'), dit: but.cadeau }, cadeau: cadeaux[0]?.texte || '',
    infos: [['adresse', b.infos.adresse], ['horaires', b.infos.horaires], ['tel', b.infos.tel]].filter(([, v]) => v).map(([k, v]) => ({ cle: k, nom: x(k), dit: v })), bande: dessin(r, c.points, L) };
}
// ce qu'il faut pour dessiner la bande ; une jauge se dessine par cinquantièmes, pour ne pas fabriquer mille images presque pareilles
export function dessin(r, points, langue) { const total = sommet(r), jauge = r.mode !== 'passages' || total > 20, k = total / 50; return { points: jauge ? Math.min(50, Math.floor(points / k)) : Math.min(total, points), total: jauge ? 50 : total, buts: menu(r).map((g) => (jauge ? Math.round(g.cout / k) : g.cout)), jauge, rtl: langue === 'ar' }; }

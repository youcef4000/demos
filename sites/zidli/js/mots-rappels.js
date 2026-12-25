// Les notifications d'une carte, dans la langue du magasin. Le serveur les envoie, l'application du commerçant les montre avant : ce sont les mêmes mots.
import { dansPhrase, dico, jourMois, monnaieDe, somme } from './langues.js';

const t = dico({
  anniversaire: ['Joyeux anniversaire ! Un cadeau vous attend : {cadeau}.', 'عيد ميلاد سعيد! هدية في انتظارك: {cadeau}.', 'Happy birthday! A gift is waiting for you: {cadeau}.'],
  expire: ['Votre cadeau vous attend jusqu’au {date} : {cadeau}.', 'هديتك في انتظارك إلى غاية {date}: {cadeau}.', 'Your gift is waiting until {date}: {cadeau}.'],
  reveil: ['On vous a gardé quelque chose : {cadeau}. Valable 14 jours.', 'خبّأنا لك شيئًا: {cadeau}. صالح لمدة 14 يومًا.', 'We kept something for you: {cadeau}. Good for 14 days.'],
  merci: ['Votre invitation a servi. Un cadeau vous attend : {cadeau}.', 'دعوتك أثمرت. هدية في انتظارك: {cadeau}.', 'Your invitation worked. A gift is waiting for you: {cadeau}.'],
  geste: ['Un cadeau pour vous : {cadeau}.', 'هدية لك: {cadeau}.', 'A gift for you: {cadeau}.'], pres: ['C’est tout près. Votre carte est là.', 'نحن قريبون منك. بطاقتك هنا.', 'You are close by. Here is your card.'],
  'reveil.sans': ['Votre carte est toujours là, avec ce que vous aviez déjà gagné.', 'بطاقتك ما زالت هنا، مع كل ما جمعته.', 'Your card is still here, with everything you had already earned.'],
  'proche.passages': ['Il vous manque un seul passage pour : {cadeau}.', 'بقيت لك زيارة واحدة للحصول على: {cadeau}.', 'You are one visit away from: {cadeau}.'],
  'proche.montant': ['Plus que {n} points avant : {cadeau}.', 'بقي لك {n} نقطة فقط للحصول على: {cadeau}.', 'Only {n} points to go until: {cadeau}.'],
  'passage.passages': ['Passage noté. Votre carte en compte {n}.', 'تم تسجيل زيارتك. رصيد بطاقتك {n}.', 'Visit added. Your card now shows {n}.'], 'passage.montant': ['+{gagne} points. Votre carte en compte {n}.', '+{gagne} نقطة. رصيد بطاقتك {n}.', '+{gagne} points. Your card now shows {n}.'], 'passage.cagnotte': ['+{gagne}. Votre cagnotte : {n}.', '+{gagne}. رصيدك: {n}.', '+{gagne}. Your balance: {n}.'],
});
export function rappel(b, r) {
  const L = b.langue, g = b.regles, c = (x) => dansPhrase(x || ''), dit = (cle, v) => ({ titre: b.nom, texte: t(cle, v, L) }), x = (n) => (g.mode === 'cagnotte' ? somme(n, monnaieDe(b.pays), L) : n);
  if (r.sorte === 'annonce') return { titre: b.nom, texte: r.texte };
  if (r.sorte === 'anniversaire') return dit('anniversaire', { cadeau: c(g.anniversaire.cadeau) });
  if (r.sorte === 'expire') return dit('expire', { cadeau: c(r.cadeau), date: jourMois(r.expire, L) });
  if (r.sorte === 'reveil') return g.reveil.cadeau ? dit('reveil', { cadeau: c(g.reveil.cadeau) }) : dit('reveil.sans');
  if (r.sorte === 'merci') return dit('merci', { cadeau: c(r.cadeau) }); if (r.sorte === 'geste') return dit('geste', { cadeau: c(r.cadeau) }); if (r.sorte === 'pres') return dit('pres');
  if (r.sorte === 'passage') return dit(`passage.${g.mode}`, { gagne: x(r.gagne), n: x(r.points) });
  return dit(`proche.${g.mode}`, { cadeau: c(r.cadeau), n: r.reste });
}

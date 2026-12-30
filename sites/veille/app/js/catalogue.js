// Catalogue des services reconnus, profil d'exemple et relevé d'exemple.
// Prix : prix courants indicatifs en France, relevés à la main en décembre 2026. Ils pré-remplissent
// le montant pour aller vite ; l'utilisateur les corrige, et le relevé bancaire les remplace.
// Les couleurs reprennent l'ambiance de chaque service, sans reproduire aucun logo.

import { iso, plusJours, aujourdhui, uid } from './outils.js';

export const CATEGORIES = {
  video: { nom: 'Vidéo', icone: 'i-ecran' },
  musique: { nom: 'Musique & audio', icone: 'i-note' },
  cloud: { nom: 'Stockage & cloud', icone: 'i-nuage' },
  logiciel: { nom: 'Logiciels & IA', icone: 'i-etincelle' },
  jeux: { nom: 'Jeux', icone: 'i-manette' },
  sport: { nom: 'Sport & bien-être', icone: 'i-coeur' },
  lecture: { nom: 'Presse & lecture', icone: 'i-livre' },
  telecom: { nom: 'Téléphone & internet', icone: 'i-antenne' },
  achats: { nom: 'Achats & livraison', icone: 'i-sac' },
  securite: { nom: 'Sécurité & assurance', icone: 'i-bouclier' },
  apprendre: { nom: 'Apprentissage', icone: 'i-chapeau' },
  autre: { nom: 'Autre', icone: 'i-point' },
};

const M = { n: 1, u: 'm' };
const A = { n: 1, u: 'a' };
const APPLE = 'https://apps.apple.com/account/subscriptions';

// id, nom, mono (lettres de la tuile), couleur, catégorie, prix indicatif, cycle, page du compte, mots du relevé
export const SERVICES = [
  { id: 'netflix', nom: 'Netflix', mono: 'N', couleur: '#D81F26', cat: 'video', prix: 14.99, cycle: M, url: 'https://www.netflix.com/account', mots: ['NETFLIX'] },
  { id: 'spotify', nom: 'Spotify', mono: 'S', couleur: '#1DB954', cat: 'musique', prix: 12.14, cycle: M, url: 'https://www.spotify.com/account/overview/', mots: ['SPOTIFY'] },
  { id: 'prime', nom: 'Amazon Prime', mono: 'P', couleur: '#1A98FF', cat: 'achats', prix: 69.9, cycle: A, url: 'https://www.amazon.fr/gp/primecentral', mots: ['AMAZON PRIME', 'AMZN PRIME', 'PRIME VIDEO', 'AMAZONPRIME'] },
  { id: 'icloud', nom: 'iCloud+', mono: 'iC', couleur: '#3C8CEB', cat: 'cloud', prix: 2.99, cycle: M, url: APPLE, mots: ['ICLOUD', 'APPLE.COM/BILL', 'APPLE.COM BILL'] },
  { id: 'disney', nom: 'Disney+', mono: 'D+', couleur: '#1B3FA8', cat: 'video', prix: 10.99, cycle: M, url: 'https://www.disneyplus.com/account', mots: ['DISNEY PLUS', 'DISNEYPLUS', 'DISNEY+'] },
  { id: 'youtube', nom: 'YouTube Premium', mono: 'YT', couleur: '#F2283A', cat: 'video', prix: 12.99, cycle: M, url: 'https://www.youtube.com/paid_memberships', mots: ['YOUTUBE', 'GOOGLE YOUTUBE', 'YOUTUBEPREMIUM'] },
  { id: 'chatgpt', nom: 'ChatGPT Plus', mono: 'AI', couleur: '#13A37F', cat: 'logiciel', prix: null, cycle: M, url: 'https://chatgpt.com/', mots: ['OPENAI', 'CHATGPT'] },
  { id: 'googleone', nom: 'Google One', mono: 'G', couleur: '#4F86EC', cat: 'cloud', prix: 1.99, cycle: M, url: 'https://one.google.com/', mots: ['GOOGLE ONE', 'GOOGLE STORAGE', 'GOOGLEONE'] },
  { id: 'canva', nom: 'Canva Pro', mono: 'C', couleur: '#7D2AE8', cat: 'logiciel', prix: 11.99, cycle: M, url: 'https://www.canva.com/', mots: ['CANVA'] },
  { id: 'applemusic', nom: 'Apple Music', mono: '♪', couleur: '#F2405B', cat: 'musique', prix: 11.99, cycle: M, url: APPLE, mots: ['APPLE MUSIC'] },
  { id: 'basicfit', nom: 'Basic-Fit', mono: 'BF', couleur: '#F07D1A', cat: 'sport', prix: 29.99, cycle: { n: 4, u: 's' }, url: null, mots: ['BASIC FIT', 'BASICFIT', 'BASIC-FIT'] },
  { id: 'microsoft365', nom: 'Microsoft 365', mono: 'M', couleur: '#E3531F', cat: 'logiciel', prix: null, cycle: A, url: 'https://account.microsoft.com/services', mots: ['MICROSOFT', 'MSFT'] },
  { id: 'deezer', nom: 'Deezer', mono: 'Dz', couleur: '#A238FF', cat: 'musique', prix: 11.99, cycle: M, url: null, mots: ['DEEZER'] },
  { id: 'psplus', nom: 'PlayStation Plus', mono: 'PS', couleur: '#1F5FCC', cat: 'jeux', prix: null, cycle: M, url: null, mots: ['PLAYSTATION', 'SONY INTERACTIVE', 'PSN'] },
  { id: 'audible', nom: 'Audible', mono: 'Au', couleur: '#F29A1F', cat: 'lecture', prix: 9.95, cycle: M, url: null, mots: ['AUDIBLE'] },
  { id: 'dropbox', nom: 'Dropbox', mono: 'Db', couleur: '#2B6CF6', cat: 'cloud', prix: 11.99, cycle: M, url: 'https://www.dropbox.com/account/plan', mots: ['DROPBOX'] },
  { id: 'appletv', nom: 'Apple TV+', mono: 'tv', couleur: '#2A2A33', cat: 'video', prix: 9.99, cycle: M, url: APPLE, mots: ['APPLE TV'] },
  { id: 'uberone', nom: 'Uber One', mono: 'U1', couleur: '#22232A', cat: 'achats', prix: 5.99, cycle: M, url: null, mots: ['UBER ONE', 'UBER *ONE'] },
  { id: 'duolingo', nom: 'Duolingo Super', mono: 'Du', couleur: '#58B91F', cat: 'apprendre', prix: null, cycle: A, url: null, mots: ['DUOLINGO'] },
  { id: 'nordvpn', nom: 'NordVPN', mono: 'VPN', couleur: '#3E5FE0', cat: 'securite', prix: null, cycle: A, url: null, mots: ['NORDVPN', 'NORD VPN', 'NORDSEC'] },
  { id: 'kindle', nom: 'Kindle Unlimited', mono: 'K', couleur: '#1D8FB8', cat: 'lecture', prix: 9.99, cycle: M, url: null, mots: ['KINDLE'] },
  { id: 'crunchyroll', nom: 'Crunchyroll', mono: 'Cr', couleur: '#F47521', cat: 'video', prix: null, cycle: M, url: null, mots: ['CRUNCHYROLL'] },
  { id: 'adobe', nom: 'Adobe', mono: 'Ad', couleur: '#E3342F', cat: 'logiciel', prix: null, cycle: M, url: 'https://account.adobe.com/plans', mots: ['ADOBE'] },
  { id: 'canalplus', nom: 'Canal+', mono: 'C+', couleur: '#2B2B2B', cat: 'video', prix: null, cycle: M, url: null, mots: ['CANAL+', 'CANAL PLUS', 'CANALPLUS'] },
  { id: 'max', nom: 'Max', mono: 'Mx', couleur: '#2F45D8', cat: 'video', prix: null, cycle: M, url: null, mots: ['HBO MAX', 'MAX.COM', 'WBD'] },
  { id: 'shahid', nom: 'Shahid VIP', mono: 'Sh', couleur: '#0FA37C', cat: 'video', prix: null, cycle: M, url: null, mots: ['SHAHID'] },
  { id: 'osn', nom: 'OSN+', mono: 'O+', couleur: '#6A2BD9', cat: 'video', prix: null, cycle: M, url: null, mots: ['OSN'] },
  { id: 'anghami', nom: 'Anghami Plus', mono: 'An', couleur: '#8E44EC', cat: 'musique', prix: null, cycle: M, url: null, mots: ['ANGHAMI'] },
  { id: 'linkedin', nom: 'LinkedIn Premium', mono: 'in', couleur: '#1B6CC2', cat: 'logiciel', prix: null, cycle: M, url: null, mots: ['LINKEDIN'] },
  { id: 'notion', nom: 'Notion', mono: 'No', couleur: '#37352F', cat: 'logiciel', prix: null, cycle: M, url: null, mots: ['NOTION'] },
  // Ce qu'on oublie le plus souvent : pas un service précis, une famille d'abonnements
  { id: 'mobile', nom: 'Forfait mobile', mono: '', icone: 'i-antenne', couleur: '#5B6BD6', cat: 'telecom', prix: null, cycle: M, url: null, generique: true, question: 'Un forfait mobile ?', mots: ['FREE MOBILE', 'SFR', 'ORANGE', 'BOUYGUES', 'SOSH', 'RED BY SFR', 'B&YOU', 'PROXIMUS', 'TELENET', 'SWISSCOM', 'SUNRISE', 'DJEZZY', 'MOBILIS', 'OOREDOO'] },
  { id: 'box', nom: 'Box internet', mono: '', icone: 'i-wifi', couleur: '#4C9AD6', cat: 'telecom', prix: null, cycle: M, url: null, generique: true, question: 'Une box internet ?', mots: ['FREEBOX', 'LIVEBOX', 'BBOX', 'SFR BOX'] },
  { id: 'assurance-tel', nom: 'Assurance téléphone', mono: '', icone: 'i-bouclier', couleur: '#5C7C8A', cat: 'securite', prix: null, cycle: M, url: null, generique: true, question: 'Une assurance pour ton téléphone ?', mots: ['ASSURANCE MOBILE', 'SFAM', 'HOMESERVE'] },
  { id: 'carte-premium', nom: 'Carte bancaire premium', mono: '', icone: 'i-carte', couleur: '#B08A3E', cat: 'autre', prix: null, cycle: A, url: null, generique: true, question: 'Une carte bancaire payante (cotisation) ?', mots: ['COTISATION CARTE', 'COTIS CARTE', 'FRAIS CARTE'] },
  { id: 'antivirus', nom: 'Antivirus', mono: '', icone: 'i-bouclier', couleur: '#3E9C6E', cat: 'securite', prix: null, cycle: A, url: null, generique: true, question: 'Un antivirus payant ?', mots: ['NORTON', 'MCAFEE', 'KASPERSKY', 'BITDEFENDER', 'AVAST'] },
  { id: 'rencontre', nom: 'Appli de rencontre', mono: '', icone: 'i-coeur', couleur: '#E5577A', cat: 'autre', prix: null, cycle: M, url: null, generique: true, question: 'Une appli de rencontre (option payante) ?', mots: ['TINDER', 'BUMBLE', 'HINGE', 'MEETIC', 'HAPPN'] },
  { id: 'presse', nom: 'Journal en ligne', mono: '', icone: 'i-livre', couleur: '#5A5F73', cat: 'lecture', prix: null, cycle: M, url: null, generique: true, question: 'Un journal ou magazine en ligne ?', mots: ['LE MONDE', 'LE FIGARO', 'LIBERATION', 'MEDIAPART', 'LES ECHOS', 'L EQUIPE'] },
  { id: 'box-repas', nom: 'Box repas ou beauté', mono: '', icone: 'i-sac', couleur: '#D9824B', cat: 'achats', prix: null, cycle: M, url: null, generique: true, question: 'Une box livrée chaque mois (repas, beauté…) ?', mots: ['HELLOFRESH', 'QUITOQUE', 'BIRCHBOX', 'MY LITTLE BOX'] },
];

export const service = (id) => SERVICES.find((s) => s.id === id) || null;

/** Les cartes du Radar, dans l'ordre : on alterne les familles pour garder le rythme. */
export const PAQUET = ['netflix', 'spotify', 'prime', 'icloud', 'mobile', 'disney', 'youtube', 'chatgpt', 'googleone', 'canva', 'assurance-tel', 'applemusic', 'basicfit', 'microsoft365', 'carte-premium', 'deezer', 'psplus', 'audible', 'box', 'dropbox', 'appletv', 'uberone', 'antivirus', 'duolingo', 'nordvpn', 'rencontre', 'kindle', 'crunchyroll', 'presse', 'adobe', 'canalplus', 'max', 'box-repas'];

/* ---------- Profil d'exemple (fictif, dates calculées à partir d'aujourd'hui) ---------- */

export function profilExemple() {
  const t = aujourdhui();
  const j = (n) => iso(plusJours(t, n));
  const paie = plusJours(t, 9).getDate();
  const abo = (o) => ({ id: uid(), statut: 'actif', devise: 'EUR', moyen: 'Visa •• 4821', source: 'exemple', ajoute: j(-120), historique: [], ...o });
  const abos = [
    abo({ service: 'netflix', nom: 'Netflix', plan: 'Standard', montant: 14.99, cycle: M, ancre: j(2), usage: 6 }),
    abo({ service: 'basicfit', nom: 'Basic-Fit', plan: 'Premium', montant: 29.99, cycle: { n: 4, u: 's' }, ancre: j(4), usage: 1, moyen: 'Prélèvement SEPA' }),
    abo({ service: 'spotify', nom: 'Spotify', plan: 'Premium', montant: 12.14, cycle: M, ancre: j(6), usage: 28 }),
    abo({ service: 'canva', nom: 'Canva Pro', montant: 11.99, cycle: M, ancre: j(3), statut: 'essai', essai: { debut: j(-27), fin: j(3) } }),
    abo({ service: 'chatgpt', nom: 'ChatGPT Plus', montant: 23, cycle: M, ancre: j(9), usage: 18 }),
    abo({ service: 'icloud', nom: 'iCloud+', plan: '200 Go', montant: 2.99, cycle: M, ancre: j(11), moyen: 'Apple Pay' }),
    abo({ service: 'adobe', nom: 'Adobe', plan: 'Lightroom', montant: 11.99, cycle: M, ancre: j(15), usage: 0 }),
    abo({ service: 'disney', nom: 'Disney+', plan: 'Standard', montant: 10.99, cycle: M, ancre: j(18), historique: [{ date: j(-43), montant: 9.99 }, { date: j(-12), montant: 10.99 }] }),
    abo({ service: 'youtube', nom: 'YouTube Premium', plan: 'Famille', montant: 25.99, cycle: M, ancre: j(20), partage: { personnes: 4 } }),
    abo({ service: 'prime', nom: 'Amazon Prime', plan: 'Annuel', montant: 69.9, cycle: A, ancre: j(24) }),
    abo({ service: 'mobile', nom: 'Forfait mobile', montant: 15.99, cycle: M, ancre: j(26), moyen: 'Prélèvement SEPA' }),
    abo({ service: 'deezer', nom: 'Deezer', plan: 'Premium', montant: 11.99, cycle: M, ancre: j(-70), statut: 'resilie', resilieLe: j(-64) }),
    abo({ service: 'audible', nom: 'Audible', montant: null, cycle: M, ancre: null, statut: 'a-verifier', source: 'radar' }),
    abo({ service: 'nordvpn', nom: 'NordVPN', montant: null, cycle: A, ancre: null, statut: 'a-verifier', source: 'radar' }),
  ];
  return {
    profil: { prenom: 'Léa', devise: 'EUR', paie, alertes: [3, 1], heure: 9, canaux: { push: false, agenda: false, email: false, whatsapp: false } },
    abos,
    exemple: true,
    accueilVu: true,
    radarFait: j(-120),
    journal: [
      { id: uid(), date: j(-1), titre: 'Hausse de prix chez Disney+', texte: 'Le dernier prélèvement est passé de 9,99 € à 10,99 €.', type: 'hausse' },
      { id: uid(), date: j(-64), titre: 'Deezer résilié', texte: 'Tu économises 11,99 € chaque mois.', type: 'economie' },
    ],
  };
}

/* ---------- Relevé d'exemple (fictif) : 4 mois d'opérations, au format CSV d'une banque française ---------- */

export function releveExemple() {
  const t = aujourdhui();
  const lignes = [];
  const ajoute = (n, libelle, montant) => {
    const d = plusJours(t, n);
    lignes.push([d, libelle, montant]);
  };
  // Mensuels
  for (const k of [0, 1, 2, 3]) {
    ajoute(-28 - 30 * k + 2, `PRLV CARTE NETFLIX.COM ${String(k + 1).padStart(2, '0')}/X4821`, -14.99);
    ajoute(-24 - 30 * k + 2, 'CB SPOTIFY P2B9F04A STOCKHOLM', -12.14);
    ajoute(-19 - 30 * k + 2, 'CB APPLE.COM/BILL ITUNES.COM', -2.99);
    ajoute(-15 - 30 * k + 2, 'PAYPAL *DROPBOX 35314369001', -11.99);
    ajoute(-4 - 30 * k, 'PRLV SEPA FREE MOBILE FACT ' + (8812 + k), -15.99);
    ajoute(-9 - 30 * k, 'CB CARREFOUR CITY LYON 7E', -(23.4 + k * 7.15));
    ajoute(-12 - 30 * k, 'VIR SEPA SALAIRE', 2140);
    ajoute(-6 - 30 * k, 'CB BOULANGERIE DU MARCHE', -(4.6 + k));
    ajoute(-21 - 30 * k, 'CB SNCF INTERNET', -(38 + k * 9));
  }
  // Toutes les 4 semaines
  for (const k of [0, 1, 2, 3]) ajoute(-24 - 28 * k, 'PRLV SEPA BASIC FIT FRANCE', -29.99);
  // Une seule fois : un achat annuel reconnu
  ajoute(-58, 'CB NORDVPN.COM NORDSEC', -59.88);
  ajoute(-33, 'CB AMAZON MKTPLACE PMTS', -27.9);
  ajoute(-47, 'CB UBER *TRIP HELP.UBER', -14.3);
  lignes.sort((a, b) => b[0] - a[0]);
  const f = (d) => `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}/${d.getFullYear()}`;
  const m = (v) => v.toFixed(2).replace('.', ',');
  return ['Date;Libellé;Montant', ...lignes.map(([d, l, v]) => `${f(d)};${l};${m(v)}`)].join('\n');
}

export const SMS_EXEMPLE = 'BANQUE: Paiement CB de 23,00 EUR chez OPENAI *CHATGPT SUBSCR le ' + (() => {
  const d = plusJours(aujourdhui(), -21);
  return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
})() + ' avec votre carte ****4821. Solde: 1 204,18 EUR';

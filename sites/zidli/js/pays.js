// Ce qui change d'un pays à l'autre : la monnaie, les numéros, la messagerie que les gens ouvrent vraiment.
export const PAYS = {
  DZ: { noms: ['Algérie', 'الجزائر', 'Algeria'], indicatif: '213', tronc: '0', longueurs: [9], monnaie: 'DZD', fuseau: 'Africa/Algiers', langue: 'fr', canal: 'whatsapp', exemple: '0550 12 34 56', zone: 'dz' },
  FR: { noms: ['France', 'فرنسا', 'France'], indicatif: '33', tronc: '0', longueurs: [9], monnaie: 'EUR', fuseau: 'Europe/Paris', langue: 'fr', canal: 'whatsapp', exemple: '06 12 34 56 78', zone: 'eu' },
  BE: { noms: ['Belgique', 'بلجيكا', 'Belgium'], indicatif: '32', tronc: '0', longueurs: [8, 9], monnaie: 'EUR', fuseau: 'Europe/Brussels', langue: 'fr', canal: 'whatsapp', exemple: '0470 12 34 56', zone: 'eu' },
  CH: { noms: ['Suisse', 'سويسرا', 'Switzerland'], indicatif: '41', tronc: '0', longueurs: [9], monnaie: 'CHF', fuseau: 'Europe/Zurich', langue: 'fr', canal: 'whatsapp', exemple: '079 123 45 67', zone: 'eu' },
  ES: { noms: ['Espagne', 'إسبانيا', 'Spain'], indicatif: '34', tronc: '', longueurs: [9], monnaie: 'EUR', fuseau: 'Europe/Madrid', langue: 'en', canal: 'whatsapp', exemple: '612 34 56 78', zone: 'eu' },
  DE: { noms: ['Allemagne', 'ألمانيا', 'Germany'], indicatif: '49', tronc: '0', longueurs: [10, 11], monnaie: 'EUR', fuseau: 'Europe/Berlin', langue: 'en', canal: 'whatsapp', exemple: '0151 23456789', zone: 'eu' },
  GB: { noms: ['Royaume-Uni', 'المملكة المتحدة', 'United Kingdom'], indicatif: '44', tronc: '0', longueurs: [10], monnaie: 'GBP', fuseau: 'Europe/London', langue: 'en', canal: 'whatsapp', exemple: '07400 123456', zone: 'eu' },
  MA: { noms: ['Maroc', 'المغرب', 'Morocco'], indicatif: '212', tronc: '0', longueurs: [9], monnaie: 'MAD', fuseau: 'Africa/Casablanca', langue: 'fr', canal: 'whatsapp', exemple: '0612 34 56 78', zone: 'eu' },
  TN: { noms: ['Tunisie', 'تونس', 'Tunisia'], indicatif: '216', tronc: '', longueurs: [8], monnaie: 'TND', fuseau: 'Africa/Tunis', langue: 'fr', canal: 'whatsapp', exemple: '20 123 456', zone: 'eu' },
  US: { noms: ['États-Unis', 'الولايات المتحدة', 'United States'], indicatif: '1', tronc: '', longueurs: [10], monnaie: 'USD', fuseau: 'America/New_York', langue: 'en', canal: 'sms', exemple: '(212) 555-0123', zone: 'us' },
  CA: { noms: ['Canada', 'كندا', 'Canada'], indicatif: '1', tronc: '', longueurs: [10], monnaie: 'CAD', fuseau: 'America/Toronto', langue: 'fr', canal: 'sms', exemple: '514 555-0123', zone: 'us' },
};

// « 0550 12 34 56 » → « 213550123456 ». null si ce n'est pas un numéro.
export function telephone(brut, pays) {
  const p = PAYS[pays] || PAYS.DZ, s = String(brut ?? '').replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 0x660).trim(); if (/[a-z]/i.test(s)) return null;
  let n = s.replace(/\D/g, ''); const plus = s.startsWith('+') || n.startsWith('00'); if (n.startsWith('00')) n = n.slice(2);
  if (plus) return n.length >= 8 && n.length <= 15 ? (n.startsWith(`${p.indicatif}0`) && p.tronc ? p.indicatif + n.slice(p.indicatif.length + 1) : n) : null;
  if (n.startsWith(p.indicatif) && p.longueurs.includes(n.length - p.indicatif.length)) return n;
  if (p.tronc && n.startsWith(p.tronc)) n = n.slice(p.tronc.length);
  return p.longueurs.includes(n.length) ? p.indicatif + n : null;
}
// « 213550123456 » → « 0550 12 34 56 », comme on l'écrit dans le pays.
export function joli(tel, pays) {
  const p = PAYS[pays] || PAYS.DZ, t = String(tel || ''); if (!t) return ''; if (t.startsWith('…')) return t; if (!t.startsWith(p.indicatif)) return `+${t}`;
  const n = p.tronc + t.slice(p.indicatif.length); if (p.indicatif === '1') return `(${n.slice(0, 3)}) ${n.slice(3, 6)}-${n.slice(6)}`;
  const tete = n.length % 2 ? 3 : pays === 'DZ' ? 4 : 2; return `${n.slice(0, tete)} ${n.slice(tete).replace(/(\d{2})(?=\d)/g, '$1 ')}`;
}

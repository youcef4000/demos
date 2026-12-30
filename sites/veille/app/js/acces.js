// L'accès à Veille : gratuit (rappels pour 3 abonnements) ou « à vie » (rappels pour tous, tri du mois, rotation).
// Après le paiement, Stripe donne un code à l'acheteur. Ici il n'y a que l'empreinte de ce code, jamais le code.
// Ce module n'importe rien : la page « merci » s'en sert aussi.

export const PRIX = '19 €';
export const GRATUITS = 3;
export const LIEN_ACHAT = 'https://buy.stripe.com/7sY7sMfyLaz10uR0BMbEA08';

const CLE = 'veille:acces';
const CLE_SOURCE = 'veille:source';
// Pour changer de code : ajouter la nouvelle empreinte ici, sans retirer les anciennes (les acheteurs gardent leur accès).
const EMPREINTES = ['50ce8becb8f8ad5277f15f3c5fa61a765703a2e9968c00d6fedff4ceb8ec090b'];

function lire() {
  try { return JSON.parse(localStorage.getItem(CLE)); } catch { return null; }
}
export const aVie = () => !!lire()?.ok;
export const monCode = () => lire()?.code || '';

async function empreinte(texte) {
  const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte));
  return [...new Uint8Array(h)].map((o) => o.toString(16).padStart(2, '0')).join('');
}

/** Accepte le code seul, ou le lien reçu après le paiement (…/merci/#k=…). Retourne vrai si l'accès est ouvert. */
export async function activer(saisie) {
  const t = String(saisie || '').trim();
  const code = (t.match(/[#&?]k=([A-Za-z0-9_-]+)/) || t.match(/^([A-Za-z0-9_-]{20,60})$/) || [])[1];
  if (!code || !EMPREINTES.includes(await empreinte(`veille:${code}`))) return false;
  try { localStorage.setItem(CLE, JSON.stringify({ ok: true, code, depuis: new Date().toISOString().slice(0, 10) })); } catch { return false; }
  garderDonnees();
  return true;
}

/** Demande au navigateur de ne pas effacer les données de Veille quand il fait du ménage. */
export function garderDonnees() {
  try { navigator.storage?.persist?.().catch(() => {}); } catch { /* non pris en charge */ }
}

/** D'où vient la visite (?s=tiktok sur la page de vente) : un simple mot, joint au paiement pour savoir ce qui marche. */
export function noterSource(s) {
  const mot = String(s || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 24);
  try { if (mot) localStorage.setItem(CLE_SOURCE, mot); } catch { /* stockage privé */ }
}
export function lienAchat(endroit = 'app') {
  let s = '';
  try { s = localStorage.getItem(CLE_SOURCE) || ''; } catch { /* stockage privé */ }
  return `${LIEN_ACHAT}?locale=fr&client_reference_id=${[s || 'direct', endroit].join('_')}`;
}

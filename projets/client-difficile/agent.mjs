// Parler à l'agent d'un client. Trois façons de le brancher, une seule méthode : repondre(echange) → texte.
//   consignes  : on nous donne les consignes et le modèle, on fait tourner l'agent ici
//   compatible : une adresse au format « chat/completions », avec sa clé
//   webhook    : n'importe quelle adresse qui reçoit du JSON et rend du JSON (n8n, Make, Voiceflow, code maison)
// L'adresse vient d'un inconnu : on n'appelle que des machines publiques, en HTTPS, sans jamais suivre une redirection.
import { request } from 'node:https';
import { lookup } from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';

export class AgentMuet extends Error {}

const INTERDITS = new BlockList();
for (const [a, n] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 4], ['240.0.0.0', 4]]) INTERDITS.addSubnet(a, n, 'ipv4');
// 2000::/3 est la seule plage publique en IPv6 ; on en retire les passerelles vers l'IPv4 et les adresses de documentation.
const PUBLIC6 = new BlockList(); PUBLIC6.addSubnet('2000::', 3, 'ipv6');
for (const [a, n] of [['2001::', 23], ['2001:db8::', 32], ['2002::', 16], ['3fff::', 20]]) INTERDITS.addSubnet(a, n, 'ipv6');
export function estPublique(ip) { const v = isIP(ip); return v === 4 ? !INTERDITS.check(ip, 'ipv4') : v === 6 ? PUBLIC6.check(ip, 'ipv6') && !INTERDITS.check(ip, 'ipv6') : false; }

export async function verifierAdresse(adresse, resoudre = lookup) {
  let u; try { u = new URL(String(adresse || '').trim()); } catch { throw new AgentMuet('Cette adresse est illisible.'); }
  if (u.protocol !== 'https:') throw new AgentMuet('L’adresse doit commencer par https://');
  if (u.username || u.password) throw new AgentMuet('Retirez l’identifiant et le mot de passe de l’adresse.');
  const hote = u.hostname.replace(/^\[|\]$/g, '');
  let l; try { l = isIP(hote) ? [{ address: hote, family: isIP(hote) }] : await resoudre(hote, { all: true }); } catch { throw new AgentMuet(`Le nom « ${hote} » est introuvable.`); }
  if (!l.length || !l.every((x) => estPublique(x.address))) throw new AgentMuet('Cette adresse n’est pas joignable depuis Internet.');
  return { url: u, ip: l[0] };
}
// On se connecte à l'adresse qui vient d'être vérifiée, pas à celle que le nom donnerait une seconde plus tard.
export async function poster(adresse, corps, entetes = {}, { resoudre, max = 200000, delai = 45000 } = {}) {
  const { url, ip } = await verifierAdresse(adresse, resoudre), envoi = Buffer.from(JSON.stringify(corps));
  return new Promise((ok, non) => {
    const r = request(url, { method: 'POST', lookup: (_h, o, f) => (o?.all ? f(null, [ip]) : f(null, ip.address, ip.family)), headers: { 'Content-Type': 'application/json', 'Content-Length': envoi.length, 'User-Agent': 'client-difficile/1', Accept: 'application/json, text/plain', ...entetes }, signal: AbortSignal.timeout(delai) }, (rep) => {
      const bouts = []; let n = 0;
      rep.on('data', (b) => { n += b.length; if (n > max) { r.destroy(new AgentMuet('Réponse trop longue.')); return; } bouts.push(b); });
      rep.on('end', () => ok({ statut: rep.statusCode, type: String(rep.headers['content-type'] || ''), texte: Buffer.concat(bouts).toString('utf8') }));
      rep.on('error', non);
    });
    r.on('error', (e) => non(e instanceof AgentMuet ? e : new AgentMuet(e.name === 'TimeoutError' || e.name === 'AbortError' ? 'L’agent n’a pas répondu en 45 secondes.' : `L’agent n’a pas répondu (${e.code || e.message}).`)));
    r.end(envoi);
  });
}

// Le corps envoyé au webhook est un modèle JSON : {{message}}, {{session}}, {{historique}}.
export function modeleJson(texte, { message, session, historique }) {
  let d; try { d = JSON.parse(texte || '{"message":"{{message}}","session":"{{session}}"}'); } catch { throw new AgentMuet('Le corps à envoyer n’est pas un JSON valide.'); }
  const pose = (v) => (typeof v === 'string' ? (v.trim() === '{{historique}}' ? historique : v.replace(/\{\{(message|session)\}\}/g, (_, c) => ({ message, session })[c])) : Array.isArray(v) ? v.map(pose) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, pose(x)])) : v);
  return pose(d);
}
const CHEMINS = ['reponse', 'reply', 'response', 'answer', 'output', 'text', 'message', 'content', 'result', 'choices.0.message.content', 'message.content', 'data.reply', 'data.output', 'data.text'];
const suivre = (d, chemin) => chemin.split('.').reduce((x, k) => (x === null || x === undefined ? undefined : x[k]), d);
export function lireReponse({ statut, texte }, chemin = '') {
  if (statut >= 300 && statut < 400) throw new AgentMuet('L’adresse redirige ailleurs : donnez l’adresse finale.');
  if (statut < 200 || statut >= 400) throw new AgentMuet(`L’agent a répondu par une erreur ${statut}.`);
  let d; try { d = JSON.parse(texte); } catch { if (texte.trim() && !/^\s*</.test(texte)) return texte.trim(); throw new AgentMuet('La réponse n’est ni du JSON ni du texte.'); }
  if (typeof d === 'string') return d;
  const racines = Array.isArray(d) ? [d[0], d] : [d], essais = chemin ? [chemin] : CHEMINS;
  for (const r of racines) for (const c of essais) { const v = suivre(r, c); if (typeof v === 'string' && v.trim()) return v.trim(); }
  throw new AgentMuet(chemin ? `Rien à l’endroit « ${chemin} » de la réponse.` : 'Je ne trouve pas le texte dans la réponse. Indiquez son emplacement, par exemple « data.reply ».');
}

const enMessages = (echange) => echange.map((m) => ({ role: m.de === 'client' ? 'user' : 'assistant', content: m.texte }));
// Les consignes partent telles quelles : pas un mot changé, pas un mot ajouté.
export function ouvrirAgent(b, { ia, session = '', resoudre, envoyer = poster } = {}) {
  if (b.type === 'consignes') return { async repondre(echange) { const r = await ia.penser({ modele: b.modele, max: 900, messages: [{ role: 'system', content: b.consignes }, ...enMessages(echange)] }); return { texte: r.texte, cout: r.cout }; } };
  if (b.type === 'compatible') return { async repondre(echange) { const base = String(b.adresse).replace(/\/+$/, ''), r = await envoyer(/\/chat\/completions$/.test(base) ? base : `${base}/chat/completions`, { ...(b.modele ? { model: b.modele } : {}), messages: enMessages(echange) }, b.cle ? { Authorization: `Bearer ${b.cle}` } : {}, { resoudre }); return { texte: lireReponse(r, 'choices.0.message.content'), cout: 0 }; } };
  if (b.type === 'webhook') return { async repondre(echange) { const r = await envoyer(b.adresse, modeleJson(b.corps, { message: echange.at(-1).texte, session, historique: enMessages(echange) }), b.cle ? { [b.entete || 'Authorization']: b.cle } : {}, { resoudre }); return { texte: lireReponse(r, b.chemin), cout: 0 }; } };
  throw new AgentMuet('Façon de brancher inconnue.');
}

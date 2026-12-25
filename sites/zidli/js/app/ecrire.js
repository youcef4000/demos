// Écrire aux clients, un par un, depuis le numéro du commerçant. Zidli prépare les mots, le commerçant appuie sur « envoyer ».
import { ico } from '../icones.js';
import { dansPhrase, jourMois } from '../langues.js';
import { estFictif } from '../exemple.js';
import { JOUR } from '../moteur.js';
import { $, feuille, html, lienCarte, lienMessage } from '../outils.js';
import { S, appel, dire, initiale, nomClient, pays, t } from './commun.js';

const cleGabarit = (sorte) => `zidli-mots-${S.boutique.id}-${sorte}`;
const gabarit = (sorte) => { try { return localStorage.getItem(cleGabarit(sorte)) || ''; } catch { return ''; } };
function preparer(f, sorte, extra) {
  const r = S.boutique.regles, L = S.boutique.langue, c = (s) => f.cadeaux.find((g) => g.sorte === s), g = sorte === 'retour' ? c('retour') : sorte === 'reveil' ? c('reveil') || (r.reveil.cadeau ? { texte: r.reveil.cadeau, expire: Date.now() + 14 * JOUR } : null) : sorte === 'anniversaire' ? c('anniversaire') || { texte: r.anniversaire.cadeau, expire: Date.now() + 15 * JOUR } : null;
  const v = { prenom: f.prenom, nom: S.boutique.nom, cadeau: dansPhrase(sorte === 'invitation' ? r.ami.cadeau : g?.texte || ''), merci: dansPhrase(r.ami.merci), date: g ? jourMois(g.expire, L) : '', lien: sorte === 'invitation' ? lienCarte({ b: S.boutique.slug, a: f.invite }) : lienCarte({ j: f.jeton }), moment: extra.moment || '' };
  const base = gabarit(sorte), modele = base || t(sorte === 'reveil' && !g ? 'msg.reveil.sans' : `msg.${sorte}`, Object.fromEntries(Object.keys(v).map((k) => [k, `{${k}}`])), L);
  return { v, texte: modele.replace(/ ?\{(\w+)\}/g, (x, k) => { const e = x[0] === ' ' ? ' ' : ''; return v[k] === undefined ? x : v[k] || k !== 'prenom' ? e + v[k] : ''; }) }; // sans prénom : « Bonjour, »
}
// si le commerçant a changé les mots, on garde sa version pour les suivants
function retenir(sorte, texte, v, depart) { if (texte === depart) return; let m = texte; for (const [k, x] of Object.entries(v).sort((a, b) => b[1].length - a[1].length)) if (x) m = m.replaceAll(x, `{${k}}`); try { localStorage.setItem(cleGabarit(sorte), m); } catch { /* navigation privée */ } }

export function ecrireA(ids, sorte, extra = {}) {
  let i = 0, envoyes = 0; const d = feuille('', { classe: 'ecrire', fermer: t('fermer'), apres: () => S.redessiner() }), zone = $('.dedans', d), canal = pays().canal;
  async function montrer() {
    if (i >= ids.length) { if (!envoyes) return d.close(); zone.innerHTML = `<header class="reussi"><span class="plusun">${ico('check')}</span><h2>${t('m.fini')}</h2><p>${t('m.fini.t')}</p></header><button class="bouton large" type="button" id="clore">${t('fini')}</button>`; $('#clore').onclick = () => d.close(); return; }
    let f; try { f = await appel('fiche', { client: ids[i] }); } catch (e) { dire(e); i++; return montrer(); }
    const { v, texte } = preparer(f, sorte, extra), fictif = estFictif(f.tel); let envoye = false;
    zone.innerHTML = `<h2>${t(`m.titre.${sorte}`)}</h2>${ids.length > 1 ? `<p class="doux">${t('m.sur', { i: i + 1, n: ids.length })}</p>` : ''}<div class="quiest">${initiale(f)}<div><b>${nomClient(f)}</b></div></div>
      <label class="champ"><span class="cache">${t('m.texte')}</span><textarea rows="7" lang="${S.boutique.langue}" dir="${S.boutique.langue === 'ar' ? 'rtl' : 'ltr'}">${html(texte)}</textarea><small>${t('m.aide')}${canal === 'whatsapp' && ids.length > 8 ? ` ${t('m.doucement')}` : ''}</small></label>
      <a class="bouton large" target="_blank" rel="noopener" id="envoyer">${ico(canal === 'sms' ? 'chat-circle-text' : 'whatsapp-logo')}${t(`m.envoyer.${canal}`)}</a>${fictif ? `<p class="doux petit">${t('m.fictif')}</p>` : ''}<button class="lien" type="button" id="passer">${t(ids.length > 1 ? 'm.passer' : 'fermer')}</button>`;
    const a = $('#envoyer'), z = $('textarea', d), suivre = () => (a.href = lienMessage(canal, fictif ? '' : f.tel, z.value)); suivre(); z.oninput = suivre;
    a.onclick = () => { retenir(sorte, z.value, v, texte); if (envoye) return; envoye = true; envoyes++; appel('ecrire', { client: f.id, sorte }).catch(dire); setTimeout(() => { if (!a.isConnected) return; const p = $('#passer'); p.className = 'bouton creux large'; p.textContent = t(i + 1 < ids.length ? 'm.suivant' : 'fini'); }, 400); };
    $('#passer').onclick = () => { i++; montrer(); };
  }
  if (S.boutique.ouvert === false && sorte === 'reveil') { dire({ code: 'plus' }); d.close(); return; } montrer();
}

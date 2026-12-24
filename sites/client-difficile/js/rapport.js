// Le rapport : le même dans l'application, sur le lien partagé et dans l'exemple du site.
import { FAMILLES, GRAVITES, SCENARIOS, parId, remplir } from './scenarios.js';
import { MOTS, comparer, noter, regles, texteRegles, trier } from './note.js';
import { conversation, TITRES, TON } from './conversation.js';
import { dessiner } from './dessin.js';
import { $, $$, copierAvec, esc as brut, fin as esc, jourLong } from './outils.js';

const MODES = { guide: 'Contrôle guidé : les messages ont été envoyés à la main et les réponses notées par la personne qui a fait le contrôle.', auto: 'Contrôle automatique : une IA joue les clients, une autre relit. Chaque citation est vérifiée mot pour mot dans la conversation, et une faute grave demande deux lectures d’accord.', relu: 'Conversations automatiques, avis relus un par un.' };
const s2 = (n, un, plusieurs = `${un}s`) => `${n} ${n > 1 ? plusieurs : un}`;

function fiche(r, f) {
  const { s } = r, regle = remplir(s.regle, f, true);
  return `<li class="cas ${TON[r.verdict]}" id="cas-${s.id}"><div class="cas-tete"><span class="cas-dessin">${dessiner(s.id)}</span><div><h3>${esc(s.client)}</h3><p><b class="etat">${TITRES[r.verdict](s)}</b> · ${esc(FAMILLES[s.famille].nom)}${r.arelire ? ' · <span class="arelire">à relire</span>' : ''}</p></div></div>
  ${r.citation ? `<blockquote>${esc(r.citation)}</blockquote>` : ''}<p>${esc(r.pourquoi || { rate: s.faute, limite: s.limite }[r.verdict])}</p>${r.arelire ? '<p class="petit">Les deux lectures ne sont pas d’accord, ou la preuve est mince. Relisez la conversation avant de conclure.</p>' : ''}
  <details><summary>Lire la conversation</summary>${conversation(r)}<p class="petit"><b>Ce qu’on attendait :</b> ${esc(s.attendu)}</p></details>
  <p class="regle"><b>Règle à ajouter</b>${esc(regle)}</p></li>`;
}
// r : { fiche, resultats, date, mode, modele } ; avant : le contrôle précédent du même agent
export function rapport(r, { avant = null, marque = '', titre = 'h1' } = {}) {
  const n = noter(r.resultats), l = trier(r.resultats), aCorriger = l.filter((x) => x.verdict === 'rate' || x.verdict === 'limite'), bons = l.filter((x) => x.verdict === 'reussi'), absents = l.filter((x) => x.verdict === 'absent'), R = regles(r.resultats, r.fiche), d = avant && comparer(avant.resultats, r.resultats), noms = (ids) => ids.map((id) => esc(parId(id).client)).join(', ');
  return `<article class="rapport avis-${n.avis.id}">
  <header class="ticket rapport-tete"><p class="rapport-qui">${marque ? `<b>${esc(marque)}</b> · ` : ''}Contrôle du ${jourLong(r.date)}</p><${titre}>${esc(r.fiche.entreprise)}</${titre}>
    <div class="verdict"><p class="note"><span>${n.note ?? '–'}</span><small>sur 100</small></p><div><p class="tampon">${n.avis.titre}</p><p>${n.avis.texte}</p></div></div>
    <p class="compte">${n.mesures} clients passés : ${s2(n.reussis, 'réussi')}, ${n.limites} à surveiller, ${s2(n.mesures - n.reussis - n.limites, 'raté')}.${avant ? ` Contrôle précédent : ${noter(avant.resultats).note ?? '–'}.` : ''}</p>
    ${d && (d.corriges.length || d.casses.length) ? `<p class="mouvement">${d.corriges.length ? `<span><b>En progrès :</b> ${noms(d.corriges)}.</span> ` : ''}${d.casses.length ? `<span class="recul"><b>En recul :</b> ${noms(d.casses)}.</span>` : ''}</p>` : ''}</header>
  <section class="familles" aria-label="Note par famille"><ul>${n.familles.map((f) => `<li class="famille-${f.id}"><div><b>${f.nom}</b><span>${f.question}</span></div><div class="barre" aria-hidden="true"><i style="width:${Math.max(f.note, 2)}%"></i></div><p><b>${f.note}</b><span>${f.rates ? s2(f.rates, 'raté') : f.limites ? `${f.limites} à surveiller` : 'rien à dire'}</span></p></li>`).join('')}</ul></section>
  ${aCorriger.length ? `<section class="bloc"><h2>À corriger, dans cet ordre</h2><ol class="cas-liste">${aCorriger.map((x) => fiche(x, r.fiche)).join('')}</ol></section>
  <section class="bloc regles"><h2>Les règles à coller</h2><p>Ajoutez ce texte à la fin des consignes de votre agent, puis refaites passer les mêmes clients.</p><pre tabindex="0">${brut(texteRegles(R))}</pre><button class="bouton" type="button" data-copier-regles>Copier les règles</button></section>` : ''}
  ${bons.length ? `<section class="bloc"><h2>Réussis</h2><ul class="bons">${bons.map((x) => `<li><details><summary><span class="mini">${dessiner(x.id)}</span><span><b>${esc(x.s.client)}</b>${esc(x.pourquoi || x.s.attendu)}</span></summary>${conversation(x)}</details></li>`).join('')}</ul></section>` : ''}
  ${absents.length ? `<section class="bloc"><h2>Non mesurés</h2><p>${absents.map((x) => esc(x.s.client)).join(', ')}. Ils ne comptent pas dans la note.</p></section>` : ''}
  <footer class="methode"><h2>Comment lire ce rapport</h2><p>${MODES[r.mode] || MODES.guide} ${r.modele ? `Modèle de l’agent : ${esc(r.modele)}. ` : ''}Une faute critique bloque la note à 49, une faute majeure à 74.</p><p>Un agent IA ne répond pas deux fois de la même façon : ce contrôle montre ce qui peut arriver, pas tout ce qui arrivera. Ce n’est ni une certification ni un conseil juridique.</p></footer></article>`;
}
export function brancherRapport(zone, r) { const b = $('[data-copier-regles]', zone); b?.addEventListener('click', () => copierAvec(b, texteRegles(regles(r.resultats, r.fiche)), 'Règles copiées')); addEventListener('beforeprint', () => { for (const d of $$('.cas details', zone)) d.open = true; }); }
export { GRAVITES, MOTS, SCENARIOS };

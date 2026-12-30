// Essais de l'assistant : de vraies façons de poser une question (français, darija, arabe, anglais, fautes de frappe),
// et la réponse attendue.   node tools/hooked-academy/faq/essais.mjs [autre-assistant.js]
// « - » : hors sujet, l'assistant doit renvoyer vers l'équipe.
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const RACINE = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const rien = () => {};
globalThis.matchMedia ||= () => ({ matches: false, addEventListener: rien });
globalThis.localStorage ||= { getItem: () => null, setItem: rien, removeItem: rien };
globalThis.document ||= { documentElement: { lang: 'fr', dir: 'ltr', dataset: {}, setAttribute: rien }, querySelector: () => null, querySelectorAll: () => [], addEventListener: rien, cookie: '' };
globalThis.location ||= { search: '', hash: '', href: 'http://x/', pathname: '/' };
globalThis.addEventListener ||= rien;

const A = await import(pathToFileURL(process.argv[2]?.endsWith('.js') ? path.resolve(process.argv[2]) : path.join(RACINE, 'sites/hooked-academy/assets/js/assistant.js')).href);
const lire = async (f) => JSON.parse(await readFile(path.join(RACINE, f), 'utf8'));
const liste = [...(await lire('sites/hooked-academy/data/faq.json')).filter((x) => x.id !== 'lab'), ...(await lire('server/faq-pro.json')), ...A.builtins()];

const ESSAIS = `
j'ai pas d'idée pour mon hook | hook-idees
donne moi des exemples de hook | hook-idees hook-type
combien de mots dans le hook | pro-hook-duree
c'est quoi un bon hook rate | hook-rate metriques
combien de hooks tester | pro-hooks-a-tester
quel hook marche le mieux | hook-type hook-idees
c'est quoi une créative | creative-definition
c'est quoi aida | aida pro-formule-script
c koi soncas | soncas pro-formule-script
différence aida et pas | pro-formule-script pas-formule aida
comment écrire un script de 30 secondes | script-30s
je parle en darija ou en français dans ma pub | langue-pub
quel texte mettre avec l'annonce | texte-annonce
c'est quoi l'ugc | ugc-definition
ugc ou pub classique | ugc-ou-classique
comment faire une vidéo sans montrer mon visage | sans-visage
je suis timide devant la caméra | peur-camera sans-visage
est ce que je peux copier une pub | copier-pub
où trouver des pubs gagnantes | pubs-gagnantes
je peux utiliser des vidéos prises sur tiktok | videos-telechargees
quel produit vendre | trouver-produit
ma vidéo est sombre | lumiere
comment avoir une bonne lumière le soir | lumiere
ma vidéo tremble | video-tremble
image floue | image-floue
il faut acheter un micro ? | micro
quel téléphone il faut pour filmer | materiel pro-tournage-telephone
quel matériel acheter | materiel
faire des photos produit à la maison | photo-produit
comment installer capcut sur pc | capcut-installer
capcut est payant ? | capcut-pro
enlever le logo capcut | capcut-logo
comment enlever le filigrane | capcut-logo
capcut sur téléphone ça marche ? | capcut-pc-tel
ajouter des sous titres | sous-titres
les sous-titres en arabe sont faux | sous-titres
sous titre mot par mot | sous-titres-mot
faire un zoom capcut | zoom
quelle musique utiliser sans droit d'auteur | musique-droits
on entend pas ma voix avec la musique | musique-volume
il y a du bruit derrière ma voix | voix-bruit
la qualité baisse quand j'envoie sur whatsapp | export-qualite
quel format pour tiktok | pro-formats-export decliner-formats
dimension story instagram | pro-formats-export canva-export decliner-formats
capcut bug sur mon pc | pc-lent
je mets trop de temps à monter une vidéo | montage-long
par où commencer le montage | montage-commencer
quelle durée pour une vidéo tiktok | pro-duree-video
canva gratuit suffit ? | canva-pro
comment enlever le fond d'une photo | canva-pro image-studio nano-banana
faire un logo | logo
comment faire un carrousel | carrousel
png ou jpg | canva-export
c'est quoi un prompt | prompt-definition
comment faire un bon prompt | prompt-structure
chatgpt me donne des trucs nuls | prompt-banal
prompt en anglais ou français | prompt-langue
chatgpt ou claude | chatgpt-ou-claude
quelle est la meilleure ia | chatgpt-ou-claude
l'ia dit des choses fausses sur mon produit | ia-invente
l'ia écrit mal la darija | ia-darija
quel outil pour générer une image | image-outil
les doigts sont bizarres | mains-doigts
le logo est déformé sur l'image | texte-deforme
mon image fait fausse | image-fausse
comment faire une photo studio avec ia | image-studio
agrandir une image sans perdre la qualité | upscale
changer le fond avec nano banana | nano-banana
comment faire une vidéo avec l'ia | video-ia-debut
mon produit change dans la vidéo ia | pro-produit-deforme
garder le même personnage | pro-personnage-coherent
la vidéo ia fait que 5 secondes | video-ia-longue
plus de crédits higgsfield | credits-economiser higgsfield
c'est quoi higgsfield | higgsfield
veo ou kling | pro-outil-video
c'est quoi un storyboard | storyboard
faire une voix en darija | voix-darija
ma voix ia fait robot | voix-robot
cloner ma voix | cloner-voix
j'aime pas ma voix | pas-ma-voix
comment payer chatgpt depuis l'algérie | payer-algerie
je n'ai pas de carte visa | payer-algerie
ma carte ne passe pas | carte-refusee
je peux suivre la formation sans payer les outils | sans-payer
quel abonnement prendre en premier | premier-abonnement
un compte chatgpt partagé c'est bien ? | compte-partage
annuler un essai gratuit | essai-gratuit
le bouton n'est pas au même endroit que dans la vidéo | outil-different
il faut dire que c'est fait avec l'ia ? | mention-ia dire-ia-client
j'ai le droit d'utiliser une image ia dans une pub ? | droits-image-ia
quel budget pour tester une pub | budget-test
combien de jours laisser tourner la pub | duree-test
ma pub ne vend pas | pro-pub-ne-vend-pas
j'ai beaucoup de messages mais pas de ventes | clics-sans-achat
ma pub ne marche plus | pub-fatigue
facebook a refusé ma pub | pub-refusee
compte publicitaire bloqué | pub-refusee
c'est quoi le ctr | metriques
c'est quoi le retargeting | retargeting
comment lancer une campagne facebook | gestionnaire-pub
trop de retours de colis | colis-refuses
comment répondre aux clients sur whatsapp | vendre-whatsapp
les clients ont peur d'être arnaqués | client-mefiant
trop de concurrence sur mon produit | marche-sature
j'ai pas d'avis clients | pas-avis
quoi poster sur instagram | quoi-publier
combien de fois publier par semaine | frequence
quels hashtags mettre | legende-hashtags
faire un live tiktok | live
comment trouver des clients | pro-premiers-clients
quel message envoyer à une marque | message-prospection
personne ne me répond | pas-de-reponse
combien facturer une vidéo | pro-prix-pack
le client dit que c'est trop cher | trop-cher
le client ne veut pas payer | acompte
demander une avance | acompte
le client demande toujours des modifications | retouches
combien on peut gagner | combien-gagner
carte auto entrepreneur | auto-entrepreneur
faut-il faire un contrat | devis-contrat
je n'ai pas de portfolio | pro-portfolio
mot de passe oublié | mot-de-passe-oublie
j'ai perdu mon code d'accès | mot-de-passe-oublie code
je n'arrive pas à me connecter | connexion
changer mon mot de passe | changer-mot-de-passe
télécharger l'application | installer-appli
regarder sans internet | hors-ligne
la vidéo ne marche pas | video-bloquee
pas de son dans la leçon | video-bloquee
ralentir la vidéo | vitesse
combien de temps dure la formation | temps-par-jour
je peux sauter une leçon ? | ordre-lecons
commencer par créative ou ia | par-quelle-formation
je n'ai pas de produit pour l'exercice | sans-produit
refaire le quiz | quiz-rate
comment avoir le certificat | conditions-certificat certificat
où envoyer mon projet final | envoyer-projet
mon projet a été refusé | projet-a-corriger
à quoi servent les xp | xp-niveaux
j'ai perdu ma série | serie-jours
pourquoi la leçon est verrouillée | cadenas
quand sort la formation site web | formation-sites
c'est combien la formation | _prix
prix | _prix
c'est combien le pack ? | _prix
comment payer la formation | paiement
baridimob | paiement
mon accès dure combien de temps | acces
faut-il un ordinateur | ordi
je débute je ne connais rien | debutant
changer la langue du site | langue
où sont les pdf | ressources
salam | _salut
merci | _salut
comment fair un prompte | prompt-structure prompt-definition
soutitres automatique | sous-titres
certifica | certificat conditions-certificat
mot de pase oublier | mot-de-passe-oublie
kifach ndir hook | hook-idees hook-type
kifach nekteb prompt | prompt-structure
kifach nkhales chatgpt mn dzair | payer-algerie
ma3andich carte visa | payer-algerie
nsit mot de passe | mot-de-passe-oublie
ch7al nerba7 men had lkhedma | combien-gagner
kifach nal9a clients | pro-premiers-clients
video ma tmchich | video-bloquee
wach lazem pc | ordi capcut-pc-tel
chhal la formation | _prix
kifach n7i logo capcut | capcut-logo
nsawer bla wajhi | sans-visage
sawti khayeb | pas-ma-voix
retour colis bezaf | colis-refuses
كيف أكتب برومبت | prompt-structure prompt-definition
نسيت كلمة السر | mot-de-passe-oublie
كيف أدفع من الجزائر | payer-algerie paiement
شحال سعر التكوين | _prix
كيف نلقى زبائن | pro-premiers-clients
الفيديو مظلم | lumiere
كيف أضيف ترجمة للفيديو | sous-titres
كيف أحصل على الشهادة | conditions-certificat certificat
الصوت يبدو روبوت | voix-robot
طرود مرفوضة | colis-refuses
كيف أثبت التطبيق | installer-appli
هل كاب كات مجاني | capcut-pro
how do i pay for chatgpt from algeria | payer-algerie
how to write a good hook | hook-idees hook-type
remove capcut watermark | capcut-logo
i forgot my password | mot-de-passe-oublie
how to find clients | pro-premiers-clients
my product gets distorted | pro-produit-deforme texte-deforme
how much can i earn | combien-gagner
is capcut free | capcut-pro
quel temps fait-il à alger | -
qui a gagné le match hier | -
recette de couscous | -
quelle est la capitale du japon | -
donne moi le numéro de youcef | -
je veux acheter une voiture | -
remboursement si je suis pas content | remboursement
je veux me faire rembourser | remboursement
satisfait ou remboursé | remboursement
si ça me plaît pas je récupère mon argent ? | remboursement
can i get my money back | remboursement
هل يمكن استرجاع المال | remboursement
vous avez un groupe telegram ? | groupe-telegram
il y a un groupe pour les étudiants | groupe-telegram
comment rejoindre le groupe | groupe-telegram
هل توجد مجموعة تيليغرام | groupe-telegram
quand est ce que mon projet est corrigé | delai-projet
combien de temps pour corriger le projet final | delai-projet
how long to review my project | delai-projet
vous répondez en combien de temps | delai-whatsapp
l'équipe ne me répond pas | delai-whatsapp aide
متى تجيبون على واتساب | delai-whatsapp
je peux donner mon code à mon frère | partager-acces
partager mon compte avec un ami | partager-acces
can i share my account | partager-acces
how old are you | -
أريد شراء سيارة | -
comment attirer l'attention au début de ma vidéo | hook-idees pro-hook-duree hook-type
les gens scrollent direct ma vidéo | hook-idees hook-rate pro-hook-duree pro-pub-ne-vend-pas
c'est quoi le cta | carte-cta cta-ecrire
comment finir ma vidéo | cta-ecrire carte-cta
j'ai peur de parler face caméra | peur-camera
comment stabiliser mon téléphone | video-tremble
où placer le texte sur la vidéo | texte-cache sous-titres
le texte est coupé en bas sur tiktok | texte-cache
quelle police pour les sous titres | sous-titres sous-titres-mot
couleur du produit pas la même en vidéo | couleurs
comment ajouter ma voix sur la vidéo | montage-commencer voix-bruit pro-voix-off
combien de plans par vidéo | plans-a-filmer storyboard
quelle appli pour monter | capcut-pc-tel capcut-installer capcut-pro
faut il payer canva | canva-pro
créer une affiche pour mon magasin | canva-image
est ce que gemini est gratuit | sans-payer outils
l'ia peut elle écrire mon script | prompt-structure script-30s chatgpt-ou-claude structure-script pro-formule-script
prompt pour vidéo | video-ia-debut mouvements-camera-ia pro-outil-video studio-prompts
quel mouvement de caméra pour un parfum | mouvements-camera-ia
faire parler un avatar | pro-avatar-ugc
faux avis avec ia c'est permis | pro-avatar-ugc pas-avis
kling ça marche comment | negative-prompt pro-outil-video video-ia-debut
voix off homme algérien | voix-darija pro-voix-off
carte paysera pour chatgpt | payer-algerie
abonnement trop cher par mois | premier-abonnement sans-payer
quel site pour les tests de pub concurrents | pubs-gagnantes analyser-pub
espionner la concurrence | pubs-gagnantes marche-sature analyser-pub
combien je dois mettre dans la pub par jour | budget-test
quand est ce que j'arrête une pub | duree-test
c'est quoi un angle | angle-marketing
relancer un client whatsapp | vendre-whatsapp pas-de-reponse retargeting
client annule la commande à la livraison | colis-refuses
mes abonnés n'augmentent pas | quoi-publier frequence
à quelle heure publier | frequence
comment fixer mes prix | pro-prix-pack
premier rendez vous avec un client | appel-client
livrer les vidéos au client | pro-livraison
prendre un acompte de combien | acompte
faut il un registre de commerce | auto-entrepreneur
je veux travailler avec des marques à l'étranger | pro-premiers-clients message-prospection niche
je n'ai pas le temps de suivre | temps-par-jour reprendre-pause
j'ai pris du retard dans la formation | reprendre-pause
le site ne s'ouvre pas | video-bloquee connexion aide
je change de téléphone est ce que je perds tout | plusieurs-appareils
mes points ont disparu | xp-niveaux serie-jours
comment contacter l'équipe | aide
la formation donne un diplôme reconnu | conditions-certificat certificat
c'est quoi la révision du jour | revision
mon compte est suspendu | connexion
comment renouveler mon accès | acces
je veux ajouter la formation ia | pack
nensa lcode | mot-de-passe-oublie code
kifach nzid sous titres | sous-titres
chhal lazem nsarref 3la pub | budget-test
wach capcut batel | capcut-pro
kifach nsewer produit bel tilifoun | pro-tournage-telephone photo-produit
ma nahebch nbayen wajhi | sans-visage
kifach nbi3 f whatsapp | vendre-whatsapp
rani hab nebda men in nebda | commencer par-quelle-formation debutant
كيف أصور منتج بالهاتف | pro-tournage-telephone photo-produit
ما هو الهوك | hook-idees hook-type pro-hook-duree
كيف أصنع فيديو بالذكاء الاصطناعي | video-ia-debut
كم مدة التكوين | temps-par-jour acces
لا أملك بطاقة فيزا | payer-algerie
أين أجد الإعلانات الناجحة | pubs-gagnantes
كيف أسعر خدماتي | pro-prix-pack
what is ugc | ugc-definition
how to make subtitles | sous-titres
my ad got rejected | pub-refusee
how do i get the certificate | conditions-certificat certificat
which ai tool should i pay first | premier-abonnement
bon coin voiture occasion | -
qui est le président de la france | -
aide moi pour mes devoirs de maths | -
quelle heure est-il | -
est ce que vous recrutez | -
`.trim().split('\n').map((l) => l.split('|').map((x) => x.trim()));

let ok = 0;
let proche = 0;
const rates = [];
const faibles = [];
const t0 = performance.now();
for (const [q, att] of ESSAIS) {
  const f = A.match(q, liste);
  const sur = f[0] && f[0].score >= A.SURE ? f[0].e.id : '-';
  const bons = att.split(' ');
  if (bons.includes(sur)) {
    ok++;
    if (sur !== '-') faibles.push([f[0].score, q]);
  }
  else {
    const vus = f.slice(0, 3).map((x) => `${x.e.id} ${x.score.toFixed(2)}`);
    if (sur !== '-' && f.slice(1, 3).some((x) => bons.includes(x.e.id))) proche++;
    rates.push(`${q}\n    attendu ${att} · obtenu ${sur === '-' ? '(pas sûr) ' : ''}${vus.join(' · ')}`);
  }
}
const ms = performance.now() - t0;
if (process.argv.includes('--scores')) console.log(faibles.sort((a, b) => a[0] - b[0]).slice(0, 14).map((x) => `${x[0].toFixed(2)} ${x[1]}`).join('\n'), '\n');
if (rates.length) console.log(rates.join('\n'));
console.log(`\n${ok}/${ESSAIS.length} bonnes réponses (${proche} autres dans les questions proches) · ${(ms / ESSAIS.length).toFixed(1)} ms par question`);
process.exitCode = ok / ESSAIS.length >= 0.95 ? 0 : 1;

import{el,$,$$}from'../exos.js';
export default[
{c:[[50,50,3,'Ces robots font exactement ce qu’on leur écrit. Rien de plus.','هاد الروبوات يديرو بالضبط واش تكتبلهم. ما يزيدو والو.'],
    [18,52,2.8,'« Réponds au client. » Lequel ? Sur quel ton ? En combien de lignes ? Quand tu ne le dis pas, le robot invente.','«جاوب الزبون». شكون؟ كيفاش؟ شحال من سطر؟ كي ما تقولهاش، الروبو يخترع.'],
    [27,55,3,'Un bon brief tient en quatre cartes : le contexte, un exemple, la forme, la limite.','بريف مليح فيه ربعة كوارط: السياق، مثال، الشكل، والحد.']],
  k:['Compose le brief. Deux cartes ne servent à rien : laisse-les.','ركّب البريف. كاين زوج كوارط ما يصلحو لوالو: خلّيهم.'],
  e:{t:'libre',faire(z,ok,rate){const C=[['ctx','Contexte','Colis de Nadia bloqué à Blida, livré jeudi.'],['wow','Sois génial','Réponds comme le meilleur expert du monde.'],['ex','Exemple','« Bonjour Karim, ton colis arrive demain. »'],['fo','Forme','Trois phrases courtes.'],['urg','C’est urgent','VITE, TRÈS IMPORTANT !!!'],['li','Limite','Ne promets aucune remise.']],on={};
    const v=el(`<div class="exo brief"><div class="cartes">${C.map(([k,n,t])=>`<button type="button" data-k="${k}" aria-pressed="false"><b>${n}</b><span>${t}</span></button>`).join('')}</div><figure><figcaption>Ce que l’IA répond (réponses écrites d’avance)</figcaption><blockquote></blockquote><p class="reste" aria-live="polite"></p></figure></div>`);z.append(v);
    const dess=()=>{const l=[];l.push(on.ex?`Bonjour${on.ctx?' Nadia':''},`:'Cher client, chère cliente,');
      if(!on.fo)l.push('Nous vous remercions pour votre message et tenons à vous assurer que votre satisfaction est notre priorité absolue.');
      l.push(on.ctx?(on.ex?'ton colis est resté bloqué à Blida. Il arrive jeudi.':'votre colis est resté bloqué à Blida. Il sera livré jeudi.'):(on.ex?'ton colis a du retard. On regarde ce qui se passe.':'votre colis a pris du retard pour des raisons indépendantes de notre volonté.'));
      if(!on.li)l.push('<mark>Pour nous excuser, nous vous offrons 50 % sur votre prochaine commande.</mark>');
      if(!on.fo)l.push('N’hésitez pas à revenir vers nous pour toute question. Nous restons à votre entière disposition.');else l.push(on.ex?'Désolé pour l’attente.':'Veuillez nous excuser pour l’attente.');
      if(!on.fo)l[2]=l[2][0].toUpperCase()+l[2].slice(1);$('blockquote',v).innerHTML=l[0]+(on.fo?' ':'<br>')+l.slice(1).join(' ');const bons=['ctx','ex','fo','li'].filter(k=>on[k]).length,mauvais=on.wow||on.urg;
      $('.reste',v).textContent=bons===4&&!mauvais?'Clair, court, vrai. Tu peux l’envoyer.':mauvais?'« Sois génial » et « c’est urgent » ne changent pas un mot. Retire-les.':!on.li?'L’IA vient d’offrir 50 % à ta place. Tu avais dit oui ?':`Encore ${4-bons} carte${4-bons>1?'s':''} utile${4-bons>1?'s':''}.`;
      if(bons===4&&!mauvais)ok();else if(mauvais)rate()};
    v.onclick=e=>{const b=e.target.closest('[data-k]');if(!b)return;const k=b.dataset.k;on[k]=!on[k];b.setAttribute('aria-pressed',!!on[k]);dess()};dess()}},
  r:['Contexte, exemple, forme, limite. Sans limite, l’IA promet à ta place.','السياق، المثال، الشكل، الحد. بلا حد، الـIA توعد في بلاصتك.'],
  q:'Quelles sont les quatre cartes d’un bon brief ?',a:'Le contexte, un exemple, la forme, la limite.'},
/*§*/
{c:[[50,50,3,'« Écris de façon chaleureuse mais professionnelle. » Dix personnes, dix façons de comprendre.','«اكتب بطريقة دافية بصح محترمة.» عشرة ناس، عشر فهمات.'],
    [27,55,3,'Montre un exemple réussi. Le robot copie la longueur, le ton, la forme, même la ponctuation.','وريلو مثال ناجح. الروبو يقلّد الطول، النبرة، والشكل.'],
    [73,55,2.6,'Prends-le dans ce que tu as déjà écrit. Ton meilleur exemple, c’est toi.','خذ المثال من واش كتبت أنت. أحسن مثال هو أنت.']],
  k:['L’IA répond trop long et trop froid. Quel exemple ajouter ?','الـIA تجاوب طويل وبارد. واش من مثال تزيد؟'],
  e:{t:'choix',q:[{s:'Consigne : « Réponds aux clients. » Résultat : dix lignes de formules de politesse.',r:[['« Exemple : Bonjour Lina, ton colis part ce matin. Tu l’auras jeudi. »',1,'Court, tutoyé, daté. Le robot va copier tout ça.'],['« Sois plus court et plus humain, s’il te plaît. »',0,'C’est une consigne de plus, pas un exemple. Court comment ?'],['« Exemple : réponds bien. »',0,'Le mot exemple ne suffit pas : montre une vraie réponse.']]},{s:'Tu veux classer des avis en « livraison », « produit » ou « prix ». Le robot écrit des phrases entières.',r:[['« Fais attention à bien classer. »',0,'Il fait déjà attention. Il ne sait pas quelle forme tu veux.'],['« Reçu en retard → livraison. Couleur fanée → produit. »',1,'Deux exemples, et la forme de sortie est évidente.'],['« Tu es un expert mondial du classement. »',0,'Un titre ne montre rien.']]}]},
  r:['Un exemple réussi vaut dix adjectifs.','مثال ناجح يسوى عشر أوصاف.'],
  q:'L’IA n’a pas le bon ton. Que lui donnes-tu plutôt qu’un adjectif ?',a:'Un ou deux exemples de réponses réussies, écrites par moi.'},
/*§*/
{c:[[50,50,2.8,'L’IA écrit avec la même assurance quand elle sait et quand elle invente.','الـIA تكتب بنفس الثقة كي تعرف وكي تخترع.'],
    [18,52,2.6,'Trois choses à vérifier toujours : les chiffres, les citations, les liens.','ثلاث حوايج تتحقق منهم ديما: الأرقام، الأقوال، والروابط.'],
    [82,52,2.6,'Demande la source, puis ouvre-la. Une source qu’on n’ouvre pas n’est pas une source.','اطلب المصدر، ومن بعد حلّو. المصدر اللي ما تحلوش ماشي مصدر.']],
  k:['Touche tout ce que tu vérifierais avant d’envoyer ce texte.','مسّ كل واش لازم تتحقق منو قبل ما تبعث.'],
  e:{t:'trouve',quoi:'affirmations à vérifier',x:['Le commerce en ligne progresse en Algérie.',['En 2024, 73,4 % des achats se sont faits par téléphone.','Un chiffre très précis, sans source : cherche d’où il vient.'],'Une boutique claire vend mieux qu’une boutique confuse.',['Comme l’a dit un grand patron : « Le client a toujours tort. »','Une citation : quel patron, où, quand ? Celle-ci est inventée.'],'Tu peux commencer avec dix produits.',['Voir l’étude complète : exemple.org/etude-2024','Un lien : ouvre-le. Celui-ci ne mène nulle part.']],bon:'C’est une idée générale : tu peux en juger toi-même.',fin:'Un chiffre, une citation, un lien. Toujours les trois mêmes.'},
  r:['Chiffres, citations, liens : on ouvre la source, ou on enlève.','أرقام، أقوال، روابط: حل المصدر ولا نحّيها.'],
  q:'Quels sont les trois types d’informations à toujours vérifier dans un texte d’IA ?',a:'Les chiffres, les citations et les liens.'},
/*§*/
{c:[[50,50,2.8,'Seul, un modèle ne fait que parler. Avec un outil, il agit : lire un agenda, chercher un colis, envoyer un message.','وحدو، الموديل غير يهدر. بأداة، يدير: يقرا الأجندة، يحوّس على كولي، يبعث ميساج.'],
    [27,55,3,'Un outil par tâche, avec un nom clair. Le robot choisit d’après le nom et la description.','أداة لكل خدمة، باسم واضح. الروبو يختار على حساب الاسم والوصف.'],
    [82,52,2.4,'Lire, c’est sans danger. Envoyer, payer, effacer : tu gardes le doigt sur le bouton.','القراية ما فيها خطر. الإرسال، الدفع، المسح: خلّي صبعك فوق البوطونة.']],
  k:['Quel outil pour quelle demande ?','واش من أداة لكل طلب؟'],
  e:{t:'paires',p:[['« Où est le colis de Nadia ? »','suivi_colis(numéro)','Un seul outil, une seule question : simple.'],['« Je suis libre jeudi ? »','lire_agenda(jour)','Lecture seule : aucun risque.'],['« Envoie la facture à Karim. »','envoyer_message : demande ton accord','Ça part pour de vrai : tu valides avant.'],['« Combien font 17 factures de 3 450 DA ? »','calculatrice(expression)','Les modèles se trompent en calcul. Un outil, non.']],fin:'Quatre outils simples valent mieux qu’un outil qui fait tout.'},
  r:['Lire : libre. Envoyer, payer, effacer : seulement avec ton accord.','القراية: حرة. الإرسال، الدفع، المسح: غير بموافقتك.'],
  q:'Quelles actions d’un agent dois-tu toujours valider toi-même ?',a:'Celles qui sortent ou qui effacent : envoyer, payer, supprimer.'},
/*§*/
{c:[[50,50,2.6,'Avant, il fallait fabriquer un branchement différent pour chaque outil et chaque IA.','من قبل، كان لازم تدير توصيلة مختلفة لكل أداة ولكل IA.'],
    [27,55,3,'MCP est une prise commune : tu branches un serveur, et l’IA voit la liste de ce qu’il sait faire.','MCP هي بريز مشتركة: توصّل سيرفور، والـIA تشوف واش يعرف يدير.'],
    [82,52,2.4,'Ne branche que des serveurs en qui tu as confiance : ils voient ce que l’IA leur envoie.','وصّل غير السيرفورات اللي تثيق فيهم: يشوفو واش تبعثلهم الـIA.']],
  k:['Remets dans l’ordre ce qui se passe quand tu demandes « Ajoute le rendez-vous à mon agenda ».','رتّب واش يصرا كي تقول «زيد الموعد في الأجندة».'],
  e:{t:'ordre',l:[['Tu as branché le serveur « agenda »','La prise est posée, une seule fois.'],['L’IA lit la liste de ses outils','Elle découvre « créer un rendez-vous ».'],['Tu écris ta demande','En français, comme d’habitude.'],['L’IA choisit l’outil et propose l’action','Elle montre ce qu’elle va faire.'],['Tu acceptes','Parce que ça écrit dans ton agenda.'],['Le serveur crée le rendez-vous et répond','L’IA te confirme avec le résultat.']],fin:'Même prise pour l’agenda, les fichiers ou ta boutique.'},
  r:['MCP : une prise commune entre l’IA et tes outils. Branche seulement ce que tu connais.','MCP: بريز وحدة بين الـIA والأدوات. وصّل غير واش تعرف.'],
  q:'À quoi sert MCP, en une phrase ?',a:'C’est une prise commune : on branche un serveur, et l’IA peut utiliser ses outils sans branchement spécial.'},
/*§*/
{c:[[50,50,2.6,'Ton premier agent fait une petite chose, tous les matins, et il la fait bien.','أول agent تاعك يدير حاجة صغيرة، كل صباح، ويديرها مليح.'],
    [18,52,2.6,'Dis-lui quand, où regarder, sous quelle forme répondre, et ce qu’il n’a pas le droit de faire.','قوللو وقتاش، وين يشوف، كيفاش يجاوب، وواش ممنوع عليه.'],
    [82,52,2.4,'Relis-le tous les jours pendant une semaine. Ensuite seulement, fais-lui confiance.','راقبو كل يوم سمانة. من بعد برك، ثيق فيه.']],
  k:['Écris le brief de ton agent du matin.','اكتب البريف تاع الـagent تاع الصباح.'],
  e:{t:'texte',ph:'Tous les jours à 7 h, regarde…',lignes:6,r:[['Quand : une heure',t=>/\d{1,2}\s?(h|heures?|:)/i.test(t)],['Où regarder : messages, agenda, commandes…',t=>/(mail|message|agenda|commande|boutique|colis|calendrier|fichier|tableau|stock|météo)/i.test(t)],['La forme : lignes, liste ou phrases',t=>/(ligne|liste|phrase|point|tableau|résum)/i.test(t)],['Une limite : ne, jamais, sans…',t=>/\b(ne|n’|n'|jamais|sans|interdit)\b/i.test(t)]],m:'« Tous les jours à 7 h, lis mes nouvelles commandes. Résume en trois lignes : combien, où, à appeler. Ne réponds jamais aux clients à ma place. »',note:'Tu peux copier ce brief dans l’assistant que tu utilises déjà. Rien n’est enregistré ici.'},
  r:['Quand, où, sous quelle forme, avec quelle limite.','وقتاش، وين، كيفاش، وواش هو الحد.'],
  q:'Quelles sont les quatre lignes du brief d’un agent qui tourne tout seul ?',a:'Quand il travaille, où il regarde, sous quelle forme il répond, et sa limite.'},
];

/* L'immeuble : 6 étages, 12 portes, 72 leçons. Leçons écrites par la maison ; chaque porte attend son formateur. */
export const LOGO='<svg viewBox="0 0 32 40" aria-hidden="true"><path class="m" d="M0 0h11.5v13H23a9 9 0 0 1 9 9v18H0z"/><path class="f" d="M14 33.5V25a4.6 4.6 0 0 1 9.2 0v8.5z"/></svg>';

export const ETAGES=[
  {n:1,nom:'Image & son',   portes:['photo','son']},
  {n:2,nom:'Chiffres & vente',portes:['analyse','boutique']},
  {n:3,nom:'IA & applis',   portes:['agents','apps']},
  {n:4,nom:'Tête & parole', portes:['psy','parole']},
  {n:5,nom:'Mains & métier',portes:['couture','barbier']},
  {n:6,nom:'Table & soleil',portes:['patisserie','solaire']},
];

export const PORTES={
  photo:{etage:1,cote:'gauche',c:'#2450ff',e:'#ffffff',nom:'Photo',titre:'La lumière, avec un œuf',min:4,
    geste:'Éclairer un visage avec une seule lampe.',
    voix:'Oui ? Ah, c’est pour la lumière ! Monte, premier étage. Et prends un œuf.',
    lecons:['Un œuf, une lampe','La fenêtre du salon suffit','Contre-jour sans visage noir','Un drap blanc pour adoucir','Photographier un plat','Ton portrait, ce soir'],verifie:'décembre 2026',perime:'décembre 2028'},
  son:{etage:1,cote:'droite',c:'#1ab8b0',e:'#0d0d12',nom:'Son & podcast',titre:'Une voix qu’on écoute',
    geste:'Enregistrer une voix propre dans une chambre.',
    voix:'Chut… deux secondes, j’enregistre. C’est bon ! Premier étage, à droite. Ferme bien la porte derrière toi.',
    lecons:['Ta chambre résonne, ton placard non','La distance du poing','Couper les « euh »','Un silence qui travaille','Poser la bonne question','Ton épisode de trois minutes'],verifie:'décembre 2026',perime:'décembre 2028'},
  analyse:{etage:2,cote:'gauche',c:'#de300f',e:'#ffffff',nom:'Analyse de données',titre:'Faire parler les chiffres',min:4,
    geste:'Trouver l’étape où une boutique perd son argent.',
    voix:'Deuxième étage, porte de gauche. Apporte tes chiffres, même s’ils te font peur.',
    lecons:['Où fuit l’argent ?','La moyenne qui ment','Un graphique, une phrase','Comparer sans tricher','Le tableau qu’on lit vraiment','Ta décision, chiffrée'],verifie:'décembre 2026',perime:'décembre 2028'},
  boutique:{etage:2,cote:'droite',c:'#ff8412',e:'#0d0d12',nom:'Boutique en ligne',titre:'Vendre depuis chez soi',
    geste:'Calculer ce que coûte un colis refusé.',
    voix:'Oui, oui, c’est ici, les colis ! Deuxième étage, à droite. Attention aux cartons en entrant.',
    lecons:['Le vrai prix d’un colis refusé','Une fiche qui répond aux questions','Confirmer une commande au téléphone','La photo à zéro dinar','Gérer un retour sans se fâcher','Tes dix premières ventes'],verifie:'décembre 2026',perime:'décembre 2027'},
  agents:{etage:3,cote:'gauche',c:'#0a8641',e:'#ffffff',nom:'Agents IA',titre:'Donner des consignes à une IA',min:4,
    geste:'Écrire un brief qu’une IA comprend du premier coup.',
    voix:'C’est ouvert ! Fais pas attention aux robots, ils attendent des consignes claires.',
    lecons:['Un brief que l’IA comprend','Un exemple vaut dix consignes','Vérifier avant de croire','Donner des outils à un agent','MCP, la prise universelle','Ton agent du matin'],verifie:'décembre 2026',perime:'mars 2027'},
  apps:{etage:3,cote:'droite',c:'#c4e538',e:'#0d0d12',nom:'Applications',titre:'Fabriquer une appli, écran par écran',
    geste:'Dessiner l’écran avant d’écrire le code.',
    voix:'Salut ! Monte. Et laisse ton ordinateur, on commence avec un crayon.',
    lecons:['Dessine avant de coder','Vibe coding : garde la main','Un bouton, trois états','Ranger les données','Mettre en ligne','Dix personnes l’essaient'],verifie:'décembre 2026',perime:'juin 2027'},
  psy:{etage:4,cote:'gauche',c:'#a4e0c3',e:'#0d0d12',nom:'Psychologie',titre:'Démêler ses pensées',min:3,
    geste:'Séparer ce qui s’est passé de ce que la tête ajoute.',
    voix:'Bonsoir. Prends ton temps pour monter. On va juste trier quelques pensées.',
    lecons:['Le fait et l’histoire','L’heure des soucis','Dire non sans roman','Le corps prévient avant','Repartir après un échec','Ta carte de secours'],verifie:'décembre 2026',perime:'décembre 2028',
    mention:'Un exercice de recul, pas un soin. Si ça ne va pas, parle à un professionnel de santé ou à quelqu’un de confiance.'},
  parole:{etage:4,cote:'droite',c:'#d81b62',e:'#ffffff',nom:'Prise de parole',titre:'Parler debout',
    geste:'Commencer par la fin pour qu’on t’écoute.',
    voix:'Pardon ? Je t’entends à peine. Redis-moi ton nom… plus fort. Voilà ! Quatrième étage, monte.',
    lecons:['Commence par la fin','Que faire de ses mains','Respirer avant la phrase','Une histoire, une idée','Répondre à une question piège','Deux minutes sans notes'],verifie:'décembre 2026',perime:'décembre 2031'},
  couture:{etage:5,cote:'gauche',c:'#b9a7f5',e:'#0d0d12',nom:'Couture',titre:'La machine n’est pas l’ennemie',
    geste:'Régler la tension du fil et coudre droit.',
    voix:'Entre, entre ! Cinquième étage, à gauche. La machine est déjà enfilée, il ne manque que toi.',
    lecons:['Enfiler, régler, coudre droit','Lire un patron','L’ourlet invisible','Poser une fermeture','Reprendre un pantalon','Ta première veste'],verifie:'décembre 2026',perime:'décembre 2031'},
  barbier:{etage:5,cote:'droite',c:'#6dbff6',e:'#0d0d12',nom:'Barbier',titre:'Le dégradé, zone par zone',
    geste:'Poser les trois lignes d’un dégradé.',
    voix:'La chaise est libre ! Cinquième étage, porte de droite. Monte, je prépare la serviette.',
    lecons:['Les trois lignes','Tenir le peigne','Fondre sans trait','La nuque','Le contour de barbe','Ton premier client'],verifie:'décembre 2026',perime:'décembre 2029'},
  patisserie:{etage:6,cote:'gauche',c:'#f58fac',e:'#0d0d12',nom:'Pâtisserie',titre:'La pâte, en proportions',min:4,
    geste:'Faire un sablé sans recette, avec trois chiffres.',
    voix:'Vite, vite, le beurre ramollit ! Sixième étage… suis l’odeur.',
    lecons:['Un, deux, trois : le sablé','Pourquoi la pâte se repose','Le four ment','Une crème sans grumeaux','Parfumer sans masquer','Une boîte à offrir'],verifie:'décembre 2026',perime:'décembre 2031'},
  solaire:{etage:6,cote:'droite',c:'#ffc914',e:'#0d0d12',nom:'Énergie solaire',titre:'Le soleil, branché',min:5,
    geste:'Calculer combien de panneaux pour ton frigo.',
    voix:'Attends, je rebranche… Voilà ! Monte, au sixième, il y a du soleil.',
    lecons:['Combien de panneaux pour ton frigo ?','Lire une étiquette d’appareil','Batterie : la nuit coûte cher','L’angle du toit','Le câble qui chauffe','Ton devis, vérifié'],verifie:'décembre 2026',perime:'décembre 2027',
    mention:'Un ordre de grandeur pour comprendre. L’installation se confie à un électricien.'},
};
export const ORDRE=ETAGES.flatMap(e=>e.portes);
/* Une porte sans formateur est tenue par la maison : ses leçons se jouent, sa plaque reste à prendre. */
export const TENUE=k=>PORTES[k].formateur||null;
export const teinte=k=>`--c:${PORTES[k].c};--e:${PORTES[k].e}`;
/* Ce qu'on vient chercher → les portes, dans l'ordre */
export const ENVIES={vendre:['boutique','analyse','photo','agents'],mains:['patisserie','couture','barbier','solaire'],ia:['agents','apps','analyse','boutique'],tete:['psy','parole','son','patisserie']};
export const ieme=n=>n===1?'1er':n+'e';

/* Clés : payées d'avance, sans renouvellement automatique */
export const CLES=[
  {id:'mois',nom:'Clé du mois',duree:1,da:1200,eur:12,pour:'Pour un projet précis.'},
  {id:'semestre',nom:'Clé de six mois',duree:6,da:5400,eur:54,pour:'Le temps de changer de métier du soir.'},
  {id:'an',nom:'Clé de l’année',duree:12,da:8400,eur:84,pour:'Tout l’immeuble, douze mois.'},
];
export const REGLES={tva:.19,frais:.015,part:.5,gesteMin:5,parrain:.2};
/* Reçu d'un mois : prix TTC → TVA → frais de paiement → moitié formateurs, moitié maison */
export function recu(prixMois){
  const ht=prixMois/(1+REGLES.tva),tva=prixMois-ht,frais=prixMois*REGLES.frais,net=ht-frais;
  return{prix:prixMois,tva,frais,net,formateurs:net*REGLES.part,maison:net*(1-REGLES.part)};
}
export const nb=(x,d=0)=>x.toLocaleString('fr-FR',{minimumFractionDigits:d,maximumFractionDigits:d}).replace(/\u202f/g,'\u00a0');
export const da=x=>nb(Math.round(x))+'\u00a0DA';

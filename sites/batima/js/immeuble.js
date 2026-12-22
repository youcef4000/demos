/* L'immeuble : 6 étages, 12 portes, 72 leçons. Contenus d'exemple rédigés pour la démonstration. */
export const LOGO='<svg viewBox="0 0 32 40" aria-hidden="true"><path class="m" d="M0 0h11.5v13H23a9 9 0 0 1 9 9v18H0z"/><path class="f" d="M14 33.5V25a4.6 4.6 0 0 1 9.2 0v8.5z"/></svg>';

export const ETAGES=[
  {n:1,nom:'Image & son',   portes:['photo','son'],        teinte:'#1c3f95'},
  {n:2,nom:'Chiffres & vente',portes:['analyse','boutique'],teinte:'#c4321c'},
  {n:3,nom:'IA & applis',   portes:['agents','apps'],      teinte:'#23704a'},
  {n:4,nom:'Tête & parole', portes:['psy','parole'],       teinte:'#b9606b'},
  {n:5,nom:'Mains & métier',portes:['couture','barbier'],  teinte:'#b47d12'},
  {n:6,nom:'Table & soleil',portes:['patisserie','solaire'],teinte:'#2f8f96'},
];

export const PORTES={
  photo:{etage:1,cote:'gauche',nom:'Photo',titre:'La lumière, avec un œuf',ouverte:true,min:4,
    geste:'Éclairer un visage avec une seule lampe.',
    voix:'Oui ? Ah, c’est pour la lumière ! Monte, premier étage. Et prends un œuf.',
    lecons:['Un œuf, une lampe','La fenêtre du salon suffit','Contre-jour sans visage noir','Un drap blanc pour adoucir','Photographier un plat','Ton portrait, ce soir'],verifie:'décembre 2026',perime:'décembre 2028'},
  son:{etage:1,cote:'droite',nom:'Son & podcast',titre:'Une voix qu’on écoute',
    geste:'Enregistrer une voix propre dans une chambre.',
    lecons:['Ta chambre résonne, ton placard non','La distance du poing','Couper les « euh »','Un silence qui travaille','Poser la bonne question','Ton épisode de trois minutes']},
  analyse:{etage:2,cote:'gauche',nom:'Analyse de données',titre:'Faire parler les chiffres',ouverte:true,min:4,
    geste:'Trouver l’étape où une boutique perd son argent.',
    voix:'Deuxième étage, porte de gauche. Apporte tes chiffres, même s’ils te font peur.',
    lecons:['Où fuit l’argent ?','La moyenne qui ment','Un graphique, une phrase','Comparer sans tricher','Le tableau qu’on lit vraiment','Ta décision, chiffrée'],verifie:'décembre 2026',perime:'décembre 2028'},
  boutique:{etage:2,cote:'droite',nom:'Boutique en ligne',titre:'Vendre depuis chez soi',
    geste:'Calculer ce que coûte un colis refusé.',
    lecons:['Le vrai prix d’un colis refusé','Une fiche qui répond aux questions','Confirmer une commande au téléphone','La photo à zéro dinar','Gérer un retour sans se fâcher','Tes dix premières ventes']},
  agents:{etage:3,cote:'gauche',nom:'Agents IA',titre:'Donner des consignes à une IA',ouverte:true,min:4,
    geste:'Écrire un brief qu’une IA comprend du premier coup.',
    voix:'C’est ouvert ! Fais pas attention aux robots, ils attendent des consignes claires.',
    lecons:['Un brief que l’IA comprend','Un exemple vaut dix consignes','Vérifier avant de croire','Donner des outils à un agent','MCP, la prise universelle','Ton agent du matin'],verifie:'décembre 2026',perime:'mars 2027'},
  apps:{etage:3,cote:'droite',nom:'Applications',titre:'Fabriquer une appli, écran par écran',
    geste:'Dessiner l’écran avant d’écrire le code.',
    lecons:['Dessine avant de coder','Vibe coding : garde la main','Un bouton, trois états','Ranger les données','Mettre en ligne','Dix personnes l’essaient']},
  psy:{etage:4,cote:'gauche',nom:'Psychologie',titre:'Démêler ses pensées',ouverte:true,min:3,
    geste:'Séparer ce qui s’est passé de ce que la tête ajoute.',
    voix:'Bonsoir. Prends ton temps pour monter. On va juste trier quelques pensées.',
    lecons:['Le fait et l’histoire','L’heure des soucis','Dire non sans roman','Le corps prévient avant','Repartir après un échec','Ta carte de secours'],verifie:'décembre 2026',perime:'décembre 2028',
    mention:'Un exercice de recul, pas un soin. Si ça ne va pas, parle à un professionnel de santé ou à quelqu’un de confiance.'},
  parole:{etage:4,cote:'droite',nom:'Prise de parole',titre:'Parler debout',
    geste:'Commencer par la fin pour qu’on t’écoute.',
    lecons:['Commence par la fin','Que faire de ses mains','Respirer avant la phrase','Une histoire, une idée','Répondre à une question piège','Deux minutes sans notes']},
  couture:{etage:5,cote:'gauche',nom:'Couture',titre:'La machine n’est pas l’ennemie',
    geste:'Régler la tension du fil et coudre droit.',
    lecons:['Enfiler, régler, coudre droit','Lire un patron','L’ourlet invisible','Poser une fermeture','Reprendre un pantalon','Ta première veste']},
  barbier:{etage:5,cote:'droite',nom:'Barbier',titre:'Le dégradé, zone par zone',
    geste:'Poser les trois lignes d’un dégradé.',
    lecons:['Les trois lignes','Tenir le peigne','Fondre sans trait','La nuque','Le contour de barbe','Ton premier client']},
  patisserie:{etage:6,cote:'gauche',nom:'Pâtisserie',titre:'La pâte, en proportions',ouverte:true,min:4,
    geste:'Faire un sablé sans recette, avec trois chiffres.',
    voix:'Vite, vite, le beurre ramollit ! Sixième étage… suis l’odeur.',
    lecons:['Un, deux, trois : le sablé','Pourquoi la pâte se repose','Le four ment','Une crème sans grumeaux','Parfumer sans masquer','Une boîte à offrir'],verifie:'décembre 2026',perime:'décembre 2031'},
  solaire:{etage:6,cote:'droite',nom:'Énergie solaire',titre:'Le soleil, branché',ouverte:true,min:5,
    geste:'Calculer combien de panneaux pour ton frigo.',
    voix:'Attends, je rebranche… Voilà ! Monte, au sixième, il y a du soleil.',
    lecons:['Combien de panneaux pour ton frigo ?','Lire une étiquette d’appareil','Batterie : la nuit coûte cher','L’angle du toit','Le câble qui chauffe','Ton devis, vérifié'],verifie:'décembre 2026',perime:'décembre 2027',
    mention:'Un ordre de grandeur pour comprendre. L’installation se confie à un électricien.'},
};
export const ORDRE=ETAGES.flatMap(e=>e.portes);
export const OUVERTES=ORDRE.filter(k=>PORTES[k].ouverte);
/* Ce qu'on vient chercher → les portes, dans l'ordre */
export const ENVIES={vendre:['analyse','boutique','photo','agents'],mains:['patisserie','couture','barbier','solaire'],ia:['agents','apps','analyse'],tete:['psy','parole','patisserie']};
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

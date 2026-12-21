// Tous les textes de l'application, en français et en arabe.
// Pluriels : formes séparées par « || ». Français : 0-1 || 2+. Arabe : 1 || 2 || 3-10 || 11+.
const FR = {
  // Entrée
  bienvenue: 'Salam, qu’est-ce qui vous amène ?',
  role_recrute: 'Je cherche quelqu’un', role_recrute_d: 'Un artisan, un employé, un coup de main',
  role_cherche: 'Je cherche du travail', role_cherche_d: 'Que mes contacts parlent de moi',
  ou_etes_vous: 'Où êtes-vous ?', wilaya: 'Wilaya', commune: 'Commune ou quartier', entrer: 'Entrer',
  note_demo: 'Version de démonstration : les personnes affichées sont des exemples inventés. Ce que vous écrivez reste dans votre téléphone.',
  // Navigation
  nav_trouver: 'Trouver', nav_accueil: 'Accueil', nav_demandes: 'Demandes', nav_reseau: 'Réseau', nav_equipe: 'Équipe', nav_moi: 'Moi',
  retour: 'Retour', fermer: 'Fermer', annuler: 'Annuler', enregistrer: 'Enregistrer', modifier: 'Modifier', supprimer: 'Supprimer', continuer: 'Continuer', tout_voir: 'Tout voir', voir_fiche: 'Voir la fiche',
  exemple: 'Exemple', bandeau_exemple: 'Les personnes affichées sont des exemples.', en_savoir: 'Comprendre',
  // Trouver
  besoin_titre: 'De qui avez-vous besoin ?', besoin_ph: 'Plombier, maçon, ménage…', chercher: 'Chercher',
  et_autour: '{w} et autour', changer: 'Changer',
  portee: 'Votre répertoire vous relie à <b>{n} personne</b> qui cherche du travail.||Votre répertoire vous relie à <b>{n} personnes</b> qui cherchent du travail.',
  portee_zero: 'Ajoutez des contacts : c’est par eux que vous trouverez quelqu’un.',
  par_metier: 'Tous les métiers', n_dispo: '{n} par vos contacts',
  resultats: '{n} personne reliée à vos contacts||{n} personnes reliées à vos contacts',
  f_dispo: 'Disponible', f_avis: 'Recommandé', f_wilaya: 'Dans ma wilaya',
  aucun_titre: 'Personne pour l’instant dans votre cercle', aucun_texte: 'Publiez une demande : vos contacts la feront passer aux leurs, comme au téléphone.',
  aucun_filtre: 'Aucun résultat avec ces filtres.', retirer_filtres: 'Retirer les filtres',
  plus_loin: 'Un cercle plus loin', plus_loin_d: 'Un de vos contacts connaît quelqu’un qui les connaît.',
  faire_passer: 'Aucun ne convient ? Faites passer le mot.', publier_demande: 'Publier une demande',
  metier_libre: 'Faire passer une demande pour « {q} »', aucun_metier: 'Ce métier n’est pas dans la liste.',
  vous: 'Vous', dispo_oui: 'Disponible', dispo_semaine: 'Cette semaine', dispo_non: 'Occupé', dispo_inconnue: 'À confirmer',
  experience: '{n} an de métier||{n} ans de métier', se_deplace: 'Se déplace',
  // Fil
  dans_repertoire: 'Déjà dans votre téléphone', via: 'Par {c}', via_n: 'Par {c} et {n} autre||Par {c} et {n} autres',
  recommande_par: 'Recommandé par {c}', connait_qqn: '{c} connaît quelqu’un qui connaît {p}',
  connaissez_tous_deux: 'Vous connaissez tous les deux {c}.',
  // Fiche
  relies: 'Comment vous êtes reliés', dit: '{c} dit :', pas_encore_dit: '{c} n’a pas encore donné son avis.',
  demander_avis: 'Demander à {c}', avis_demande_a: 'Question envoyée à {c}', appeler: 'Appeler', whatsapp: 'WhatsApp', passer_par: 'Passer par {c}',
  prefere_contact: '{p} préfère être contacté(e) par l’intermédiaire d’une connaissance commune. Son numéro n’est pas affiché.',
  confier: 'Confier un travail', garder: 'Garder dans mon équipe', garde: 'Dans votre équipe', signaler: 'Signaler un problème',
  pt_travaille: 'Ont déjà travaillé ensemble', pt_propre: 'Travail propre', pt_ponctuel: 'À l’heure', pt_honnete: 'Honnête', pt_prix: 'Prix correct',
  avis_comment: 'Poser la question', msg_avis: 'Salam {c}, est-ce que tu connais {p} ({m}, {l}) ? Son travail est bien ? Je pense lui confier quelque chose.',
  msg_contact: 'Salam {p}, on a {c} en commun. Je cherche {m} à {l}. Vous êtes disponible ?', msg_direct: 'Salam {p}, je cherche {m} à {l}. Vous êtes disponible ?',
  msg_passer: 'Salam {c}, je cherche {m} et j’ai vu que tu connais {p}. Tu peux nous mettre en contact ?',
  ex_appel_t: 'Ici, votre téléphone appellerait {p}', ex_appel: '{p} est un exemple inventé : il n’y a pas de vrai numéro derrière. Avec de vrais membres, l’appel part directement.',
  ex_msg_t: 'Le message qui partirait à {p}', ex_msg: '{p} est un exemple inventé, le message ne part pas.', ex_reponse: 'Voir une réponse d’exemple', compris: 'Compris',
  signaler_t: 'Signaler {p}', signaler_1: 'Demande d’argent avant le travail', signaler_2: 'N’est pas la personne annoncée', signaler_3: 'Comportement irrespectueux', signaler_4: 'Autre problème', signaler_ok: 'Merci. Cette personne ne vous sera plus proposée.',
  // Demandes
  demandes_t: 'Demandes', recues: 'Reçues', publiees: 'Publiées', nouvelle_demande: 'Nouvelle demande',
  recues_d: 'Les personnes que vos contacts connaissent cherchent quelqu’un.', aucune_recue: 'Aucune demande ne vous est encore parvenue.', aucune_publiee: 'Vous n’avez pas encore publié de demande.', aucune_publiee_d: 'Une demande passe de contact en contact. Chacun peut répondre « je connais quelqu’un ».',
  q_metier: 'Quel métier ?', q_nombre: 'Combien de personnes ?', q_quand: 'Pour quand ?', q_forme: 'Quel type de travail ?', q_lieu: 'Où ?', q_paie: 'Paie proposée (facultatif)', q_paie_ph: 'Ex. : à la journée, à convenir', q_note: 'Précisions (facultatif)', q_note_ph: 'Ex. : fuite sous l’évier, 2e étage',
  aujourdhui: 'Aujourd’hui', demain: 'Demain', semaine: 'Cette semaine', plustard: 'Plus tard',
  journee: 'À la journée', tache: 'À la tâche', contrat: 'Emploi avec contrat',
  rappel_contrat: 'Pour un emploi salarié, pensez aux formalités : offre transmise à l’ANEM ou à un organisme agréé, puis déclaration du salarié à la CNAS.',
  publier: 'Publier', cherche_n: 'Cherche : {m}||Cherche {n} personnes : {m}', cherche_msg: 'Salam, je cherche {m} à {l}, {q}.||Salam, je cherche {n} personnes ({m}) à {l}, {q}.', cherche_msg2: 'Vous connaissez quelqu’un ? Envoyez-moi sa carte Référini : {u}',
  partager_demande: 'Faire passer sur WhatsApp', personnes_referees: 'Personnes référées', attente: 'Personne encore. Faites passer la demande à vos contacts pour aller plus vite.', refere_par: 'Référé par {c}',
  interesse: 'Ça m’intéresse', connais_qqn: 'Je connais quelqu’un', reponse_envoyee: 'Réponse envoyée', cloturer: 'J’ai trouvé, clôturer', cloturee: 'Clôturée', de_via: '{d}, par {c}', par_contact: 'par {c}',
  qui_referer: 'Qui voulez-vous référer ?', referer_d: 'Choisissez une personne de votre équipe, ou envoyez la demande à quelqu’un.', envoyer_demande: 'Envoyer la demande à quelqu’un',
  // Réseau
  reseau_t: 'Mon réseau', n_contacts: '{n} contact||{n} contacts', ajouter: 'Ajouter des contacts',
  choisir_contacts: 'Choisir dans mon téléphone', importer_vcf: 'Importer un fichier de contacts (.vcf)', saisir_contact: 'Saisir un numéro',
  pourquoi_contacts: 'Vous choisissez qui ajouter. Référini ne lit jamais votre répertoire tout seul et n’envoie de message à personne à votre place.',
  sans_picker: 'Votre navigateur ne sait pas ouvrir le répertoire. Importez un fichier .vcf, ou saisissez un numéro.',
  portes_t: 'Qui vous ouvre le plus de portes', portes_d: 'Nombre de personnes en recherche de travail reliées à vous par chaque contact.', metiers_t: 'Les métiers à votre portée', metiers_d: 'Personnes joignables avec un contact en commun, par métier.',
  mes_contacts: 'Mes contacts', contact_ajoute: '{n} contact ajouté||{n} contacts ajoutés', contact_aucun: 'Aucun numéro valable trouvé.', nom: 'Nom', telephone: 'Téléphone', tel_invalide: 'Ce numéro n’est pas valable. Exemple : 0550 12 34 56.', nom_requis: 'Écrivez un nom.',
  ouvre: '{n} personne||{n} personnes', avis_attendus: 'On vous demande votre avis', connaissez_vous: '{c} demande : connaissez-vous {p} ({m}) ?', je_recommande: 'Je recommande', connais_pas: 'Je ne connais pas', merci_avis: 'Merci, {c} verra votre réponse.', recommander_t: 'Recommander {p}', recommander_d: 'Cochez seulement ce que vous savez.', envoyer: 'Envoyer', coche_un: 'Cochez au moins une case.',
  // Équipe
  equipe_t: 'Mon équipe', equipe_vide: 'Votre équipe est vide', equipe_vide_d: 'Gardez ici les personnes avec qui le travail s’est bien passé. Un geste suffit pour les rappeler.',
  a_venir: 'À venir', nouveau_travail: 'Nouveau travail', rappeler: 'Rappeler', termine: 'Terminé', deplacer: 'Changer la date', dernier: 'Dernier travail : {d}', jamais: 'Pas encore de travail noté',
  date: 'Date', revient: 'Revient', r_non: 'Une seule fois', r_semaine: 'Chaque semaine', r_mois: 'Chaque mois', r_saison: 'Tous les 6 mois', r_an: 'Chaque année', quel_travail: 'Quel travail ?', quel_travail_ph: 'Ex. : entretien du climatiseur',
  travail_note: 'Travail noté', prochain: 'Prochaine fois : {d}', msg_rappel: 'Salam {p}, vous êtes disponible le {d} pour {t} ?', bien_passe: 'Le travail s’est bien passé ?', bien_passe_d: 'Votre avis aidera {p} auprès de vos contacts.', plus_tard: 'Plus tard', en_retard: 'En retard', faits: '{n} travail||{n} travaux', demander_dispo: 'Qui est disponible ?', msg_dispo: 'Salam {p}, vous êtes disponible cette semaine ?', retirer: 'Retirer',
  // Accueil de la personne qui cherche
  cherche_titre: 'Faites parler de vous.', cherche_titre_nom: '{p}, faites parler de vous.', cherche_d: 'Dites que vous êtes disponible, puis demandez à vos contacts de faire passer votre carte.',
  ma_dispo: 'Êtes-vous disponible ?', dispo_valable: 'Valable 7 jours, jusqu’au {d}.', dispo_a_confirmer: 'À confirmer chaque semaine : une disponibilité à jour, c’est ce que les gens regardent en premier.',
  referini_btn: 'Demander qu’on parle de moi', msg_referini: 'Salam, je cherche du travail : {m}, {l}. Si tu connais quelqu’un qui a besoin, envoie-lui ma carte : {u}',
  creer_carte: 'Créer ma carte', creer_carte_d: 'Votre nom, votre métier, votre commune. Une minute suffit.', demandes_pour_vous: 'Demandes qui vous arrivent',
  // Carte
  ma_carte: 'Ma carte', carte_d: 'Envoyez-la à vos contacts. Chacun peut ajouter sa recommandation avant de la faire suivre.', envoyer_carte: 'Envoyer ma carte', copier_lien: 'Copier le lien', copie: 'Lien copié', scanner: 'À scanner avec l’appareil photo',
  carte_recue: '{c} vous réfère {p}', carte_recue_seul: '{p} vous envoie sa carte', carte_note: 'Une carte dit ce que son expéditeur a écrit. En cas de doute, appelez la personne qui vous l’a envoyée.', garder_carte: 'Garder cette carte', carte_gardee: 'Carte gardée', je_le_recommande: 'Je connais, je recommande', votre_prenom: 'Votre prénom', msg_suivre: 'Salam, je te réfère {p}, {m} à {l}. Voici sa carte : {u}', carte_illisible: 'Cette carte est illisible. Demandez à la personne de la renvoyer.', faire_suivre: 'Faire suivre', cartes_recues: 'Cartes reçues',
  // Moi
  moi_t: 'Moi', profil: 'Mon profil', profil_vide: 'Complétez votre profil', profil_vide_d: 'Il sert à remplir votre carte et vos demandes.', metiers: 'Métiers', choisir_metiers: 'Choisissez jusqu’à 3 métiers', q_experience: 'Années de métier', q_deplace: 'Je peux me déplacer dans d’autres wilayas', autre_metier: 'Autre métier', q_joindre: 'Comment vous joindre ?', j_direct: 'On m’appelle directement', j_contact: 'On passe d’abord par notre contact en commun',
  je_suis: 'J’utilise Référini pour', activite: 'Mon activité ce mois-ci', a_appels: 'appels et messages', a_travaux: 'travaux notés', a_avis: 'avis donnés',
  vie_privee: 'Vie privée', visible_par: 'Qui peut voir que je cherche du travail ?', v1: 'Mes contacts', v2: 'Les contacts de mes contacts', v3: 'Un cercle de plus', relais: 'Mes contacts peuvent passer par moi', relais_d: 'Si vous refusez, vous n’apparaissez jamais comme contact en commun.',
  reglages: 'Réglages', langue: 'Langue', afficher_exemples: 'Afficher les personnes d’exemple', installer: 'Installer l’application', installer_ios: 'Sur iPhone : touchez Partager, puis « Sur l’écran d’accueil ».', exporter: 'Télécharger mes données', effacer: 'Tout effacer', effacer_t: 'Tout effacer ?', effacer_d: 'Votre profil, vos contacts, votre équipe et vos demandes seront supprimés de ce téléphone. C’est définitif.', effacer_ok: 'Effacer', regles: 'Lire les règles de vie privée', site: 'Le site de Référini',
  demo_t: 'Ce qui marche, ce qui est un exemple', demo_1: '<b>Fonctionne vraiment :</b> votre carte et son lien, les recommandations ajoutées par vos contacts, vos demandes envoyées par WhatsApp, votre équipe, vos rappels, l’import de contacts.', demo_2: '<b>Exemple :</b> les personnes de la recherche, leurs contacts en commun et leurs recommandations. Elles montrent ce que vous verrez quand votre entourage sera inscrit.', demo_3: 'Rien n’est envoyé à un serveur : tout reste dans votre téléphone.', masquer_exemples: 'Masquer les exemples',
  // Connexion (avec le serveur)
  cx_tel: 'Votre numéro de téléphone', cx_tel_d: 'Il permet à vos contacts de vous reconnaître. Il n’est montré qu’aux personnes reliées à vous.', cx_code: 'Le code reçu', cx_code_d: 'Un code à 6 chiffres vient de partir au {t}.', recevoir_code: 'Recevoir le code', valider: 'Valider', accord: 'J’accepte que Référini utilise mon numéro et les contacts que je choisis pour trouver nos connaissances communes.', accord_requis: 'Votre accord est nécessaire pour continuer.', se_deconnecter: 'Se déconnecter',
  err_code_faux: 'Ce code n’est pas le bon.', err_code_expire: 'Ce code n’est plus valable. Demandez-en un nouveau.', err_trop: 'Trop de demandes pour l’instant. Réessayez un peu plus tard.', err_par_contact: 'Cette personne préfère que vous passiez par votre contact en commun.', err_sans_lien: 'Vous n’avez pas de contact en commun avec cette personne.', err_tel_invalide: 'Ce numéro ne semble pas complet.', err_pas_membre: 'Cette personne n’est pas encore sur Référini.',
  erreur: 'Quelque chose n’a pas marché. Réessayez.', hors_ligne: 'Pas de connexion. Réessayez quand le réseau revient.', enregistre: 'Enregistré', introuvable: 'Cette page n’existe plus.',
};

const AR = {
  bienvenue: 'سلام، واش تحوّس؟',
  role_recrute: 'أبحث عن عامل', role_recrute_d: 'حرفي، موظف، أو يد مساعدة',
  role_cherche: 'أبحث عن عمل', role_cherche_d: 'أريد أن يتكلم معارفي عني',
  ou_etes_vous: 'أين أنت؟', wilaya: 'الولاية', commune: 'البلدية أو الحي', entrer: 'دخول',
  note_demo: 'نسخة تجريبية: الأشخاص المعروضون أمثلة خيالية. كل ما تكتبه يبقى في هاتفك.',
  nav_trouver: 'بحث', nav_accueil: 'الرئيسية', nav_demandes: 'الطلبات', nav_reseau: 'معارفي', nav_equipe: 'فريقي', nav_moi: 'أنا',
  retour: 'رجوع', fermer: 'إغلاق', annuler: 'إلغاء', enregistrer: 'حفظ', modifier: 'تعديل', supprimer: 'حذف', continuer: 'متابعة', tout_voir: 'عرض الكل', voir_fiche: 'عرض الملف',
  exemple: 'مثال', bandeau_exemple: 'الأشخاص المعروضون مجرد أمثلة.', en_savoir: 'توضيح',
  besoin_titre: 'من تحتاج؟', besoin_ph: 'بلومبي، ماصو، تنظيف…', chercher: 'بحث',
  et_autour: '{w} وما حولها', changer: 'تغيير',
  portee: 'معارفك يوصلونك إلى <b>شخص واحد</b> يبحث عن عمل.||معارفك يوصلونك إلى <b>شخصين</b> يبحثان عن عمل.||معارفك يوصلونك إلى <b>{n} أشخاص</b> يبحثون عن عمل.||معارفك يوصلونك إلى <b>{n} شخصًا</b> يبحثون عن عمل.',
  portee_zero: 'أضف معارفك: عن طريقهم ستجد من تحتاج.',
  par_metier: 'كل المهن', n_dispo: '{n} عن طريق معارفك',
  resultats: 'شخص واحد مرتبط بمعارفك||شخصان مرتبطان بمعارفك||{n} أشخاص مرتبطون بمعارفك||{n} شخصًا مرتبطون بمعارفك',
  f_dispo: 'متاح', f_avis: 'مُزكّى', f_wilaya: 'في ولايتي',
  aucun_titre: 'لا أحد في دائرتك حاليًا', aucun_texte: 'انشر طلبًا: معارفك سيوصلونه إلى معارفهم، كما في الهاتف.',
  aucun_filtre: 'لا نتائج بهذه الخيارات.', retirer_filtres: 'إزالة الخيارات',
  plus_loin: 'دائرة أبعد', plus_loin_d: 'أحد معارفك يعرف شخصًا يعرفهم.',
  faire_passer: 'لم يناسبك أحد؟ أوصل الكلمة.', publier_demande: 'نشر طلب',
  metier_libre: 'نشر طلب عن «{q}»', aucun_metier: 'هذه المهنة غير موجودة في القائمة.',
  vous: 'أنت', dispo_oui: 'متاح', dispo_semaine: 'هذا الأسبوع', dispo_non: 'مشغول', dispo_inconnue: 'للتأكيد',
  experience: 'سنة خبرة||سنتا خبرة||{n} سنوات خبرة||{n} سنة خبرة', se_deplace: 'يتنقّل',
  dans_repertoire: 'موجود في هاتفك', via: 'عن طريق {c}', via_n: 'عن طريق {c} وشخص آخر||عن طريق {c} وشخصين آخرين||عن طريق {c} و{n} آخرين||عن طريق {c} و{n} آخرين',
  recommande_par: 'تزكية من {c}', connait_qqn: '{c} يعرف شخصًا يعرف {p}',
  connaissez_tous_deux: 'كلاكما تعرفان {c}.',
  relies: 'كيف ترتبطان', dit: 'شهادة {c}:', pas_encore_dit: 'لا توجد شهادة من {c} بعد.',
  demander_avis: 'اسأل {c}', avis_demande_a: 'أُرسل السؤال إلى {c}', appeler: 'اتصال', whatsapp: 'واتساب', passer_par: 'عن طريق {c}',
  prefere_contact: '{p} يفضّل التواصل عن طريق شخص تعرفانه معًا. رقم الهاتف غير معروض.',
  confier: 'تكليف بعمل', garder: 'إضافة إلى فريقي', garde: 'في فريقك', signaler: 'التبليغ عن مشكلة',
  pt_travaille: 'سبق أن عملا معًا', pt_propre: 'عمل متقن', pt_ponctuel: 'يحترم الوقت', pt_honnete: 'أمين', pt_prix: 'سعر معقول',
  avis_comment: 'اطرح السؤال', msg_avis: 'سلام {c}، هل تعرف {p} ({m}، {l})؟ هل عمله جيد؟ أفكر في تكليفه بعمل.',
  msg_contact: 'سلام {p}، نعرف كلانا {c}. أبحث عن {m} في {l}. هل أنت متاح؟', msg_direct: 'سلام {p}، أبحث عن {m} في {l}. هل أنت متاح؟',
  msg_passer: 'سلام {c}، أبحث عن {m} ورأيت أنك تعرف {p}. هل يمكنك أن توصلنا ببعض؟',
  ex_appel_t: 'هنا يتصل هاتفك بـ{p}', ex_appel: '{p} مثال خيالي ولا يوجد رقم حقيقي. مع الأعضاء الحقيقيين ينطلق الاتصال مباشرة.',
  ex_msg_t: 'الرسالة التي ستصل إلى {p}', ex_msg: '{p} مثال خيالي، لن تُرسل الرسالة.', ex_reponse: 'عرض مثال عن الرد', compris: 'فهمت',
  signaler_t: 'التبليغ عن {p}', signaler_1: 'طلب المال قبل العمل', signaler_2: 'ليس الشخص المذكور', signaler_3: 'سلوك غير محترم', signaler_4: 'مشكلة أخرى', signaler_ok: 'شكرًا. لن يُقترح عليك هذا الشخص مجددًا.',
  demandes_t: 'الطلبات', recues: 'الواردة', publiees: 'المنشورة', nouvelle_demande: 'طلب جديد',
  recues_d: 'أشخاص يعرفهم معارفك يبحثون عن عمّال.', aucune_recue: 'لم يصلك أي طلب بعد.', aucune_publiee: 'لم تنشر أي طلب بعد.', aucune_publiee_d: 'ينتقل الطلب من شخص إلى آخر. ويمكن لكل واحد أن يجيب «أعرف شخصًا».',
  q_metier: 'أي مهنة؟', q_nombre: 'كم شخصًا؟', q_quand: 'متى؟', q_forme: 'ما نوع العمل؟', q_lieu: 'أين؟', q_paie: 'الأجر المقترح (اختياري)', q_paie_ph: 'مثال: باليوم، حسب الاتفاق', q_note: 'توضيحات (اختياري)', q_note_ph: 'مثال: تسرّب تحت المغسلة، الطابق 2',
  aujourdhui: 'اليوم', demain: 'غدًا', semaine: 'هذا الأسبوع', plustard: 'لاحقًا',
  journee: 'باليوم', tache: 'بالمهمة', contrat: 'وظيفة بعقد',
  rappel_contrat: 'للتوظيف بأجر، لا تنس الإجراءات: إرسال العرض إلى الوكالة الوطنية للتشغيل أو هيئة معتمدة، ثم التصريح بالعامل لدى الضمان الاجتماعي.',
  publier: 'نشر', cherche_n: 'مطلوب: {m}||مطلوب شخصان: {m}||مطلوب {n} أشخاص: {m}||مطلوب {n} شخصًا: {m}', cherche_msg: 'سلام، أبحث عن {m} في {l}، {q}.||سلام، أبحث عن شخصين ({m}) في {l}، {q}.||سلام، أبحث عن {n} أشخاص ({m}) في {l}، {q}.||سلام، أبحث عن {n} شخصًا ({m}) في {l}، {q}.', cherche_msg2: 'هل تعرف أحدًا؟ أرسل لي بطاقته على ريفيريني: {u}',
  partager_demande: 'إرسال عبر واتساب', personnes_referees: 'الأشخاص المقترحون', attente: 'لا أحد بعد. أرسل الطلب إلى معارفك لتسريع البحث.', refere_par: 'اقترحه {c}',
  interesse: 'يهمّني', connais_qqn: 'أعرف شخصًا', reponse_envoyee: 'أُرسل الرد', cloturer: 'وجدت، إغلاق الطلب', cloturee: 'مغلق', de_via: '{d}، عن طريق {c}', par_contact: 'عن طريق {c}',
  qui_referer: 'من تريد أن تقترح؟', referer_d: 'اختر شخصًا من فريقك، أو أرسل الطلب إلى أحد.', envoyer_demande: 'إرسال الطلب إلى شخص',
  reseau_t: 'معارفي', n_contacts: 'جهة اتصال واحدة||جهتا اتصال||{n} جهات اتصال||{n} جهة اتصال', ajouter: 'إضافة معارف',
  choisir_contacts: 'الاختيار من هاتفي', importer_vcf: 'استيراد ملف جهات اتصال (.vcf)', saisir_contact: 'إدخال رقم',
  pourquoi_contacts: 'أنت من يختار من يضيف. ريفيريني لا يقرأ هاتفك وحده ولا يرسل أي رسالة مكانك.',
  sans_picker: 'متصفحك لا يستطيع فتح جهات الاتصال. استورد ملف .vcf أو أدخل رقمًا.',
  portes_t: 'من يفتح لك أكثر الأبواب', portes_d: 'عدد الباحثين عن عمل الذين يوصلك بهم كل واحد من معارفك.', metiers_t: 'المهن المتاحة لك', metiers_d: 'أشخاص يمكن الوصول إليهم عبر معرفة مشتركة، حسب المهنة.',
  mes_contacts: 'جهات الاتصال', contact_ajoute: 'أُضيفت جهة اتصال||أُضيفت جهتا اتصال||أُضيفت {n} جهات اتصال||أُضيفت {n} جهة اتصال', contact_aucun: 'لم يُعثر على رقم صالح.', nom: 'الاسم', telephone: 'الهاتف', tel_invalide: 'الرقم غير صالح. مثال: 0550 12 34 56.', nom_requis: 'اكتب اسمًا.',
  ouvre: 'شخص واحد||شخصان||{n} أشخاص||{n} شخصًا', avis_attendus: 'يسألونك عن رأيك', connaissez_vous: 'سؤال من {c}: هل تعرف {p} ({m})؟', je_recommande: 'أُزكّيه', connais_pas: 'لا أعرفه', merci_avis: 'شكرًا، سيصل ردك إلى {c}.', recommander_t: 'تزكية {p}', recommander_d: 'ضع علامة فقط على ما تعرفه.', envoyer: 'إرسال', coche_un: 'اختر خانة واحدة على الأقل.',
  equipe_t: 'فريقي', equipe_vide: 'فريقك فارغ', equipe_vide_d: 'احتفظ هنا بمن كان العمل معهم جيدًا. بلمسة واحدة تعاود الاتصال بهم.',
  a_venir: 'القادم', nouveau_travail: 'عمل جديد', rappeler: 'معاودة الاتصال', termine: 'انتهى', deplacer: 'تغيير التاريخ', dernier: 'آخر عمل: {d}', jamais: 'لا عمل مسجّل بعد',
  date: 'التاريخ', revient: 'التكرار', r_non: 'مرة واحدة', r_semaine: 'كل أسبوع', r_mois: 'كل شهر', r_saison: 'كل 6 أشهر', r_an: 'كل سنة', quel_travail: 'ما هو العمل؟', quel_travail_ph: 'مثال: صيانة المكيّف',
  travail_note: 'تم تسجيل العمل', prochain: 'المرة القادمة: {d}', msg_rappel: 'سلام {p}، هل أنت متاح يوم {d} من أجل {t}؟', bien_passe: 'هل مرّ العمل بخير؟', bien_passe_d: 'رأيك سيفيد {p} لدى معارفك.', plus_tard: 'لاحقًا', en_retard: 'متأخر', faits: 'عمل واحد||عملان||{n} أعمال||{n} عملًا', demander_dispo: 'من هو المتاح؟', msg_dispo: 'سلام {p}، هل أنت متاح هذا الأسبوع؟', retirer: 'إزالة',
  cherche_titre: 'خلّي معارفك يتكلمون عنك.', cherche_titre_nom: '{p}، خلّي معارفك يتكلمون عنك.', cherche_d: 'قل إنك متاح، ثم اطلب من معارفك أن يوصلوا بطاقتك.',
  ma_dispo: 'هل أنت متاح؟', dispo_valable: 'صالح 7 أيام، إلى غاية {d}.', dispo_a_confirmer: 'للتأكيد كل أسبوع: التوفر المحدّث هو أول ما ينظر إليه الناس.',
  referini_btn: 'اطلب أن يتكلموا عني', msg_referini: 'سلام، أبحث عن عمل: {m}، {l}. إذا تعرف من يحتاج، أرسل له بطاقتي: {u}',
  creer_carte: 'إنشاء بطاقتي', creer_carte_d: 'اسمك، مهنتك، بلديتك. دقيقة تكفي.', demandes_pour_vous: 'طلبات وصلتك',
  ma_carte: 'بطاقتي', carte_d: 'أرسلها إلى معارفك. يمكن لكل واحد أن يضيف تزكيته قبل أن يوصلها.', envoyer_carte: 'إرسال بطاقتي', copier_lien: 'نسخ الرابط', copie: 'نُسخ الرابط', scanner: 'للمسح بكاميرا الهاتف',
  carte_recue: '{c} يقترح عليك {p}', carte_recue_seul: '{p} يرسل لك بطاقته', carte_note: 'البطاقة تعرض ما كتبه مرسلها. عند الشك، اتصل بمن أرسلها إليك.', garder_carte: 'الاحتفاظ بالبطاقة', carte_gardee: 'تم الاحتفاظ بالبطاقة', je_le_recommande: 'أعرفه وأُزكّيه', votre_prenom: 'اسمك الأول', msg_suivre: 'سلام، أقترح عليك {p}، {m} في {l}. هذه بطاقته: {u}', carte_illisible: 'هذه البطاقة غير مقروءة. اطلب من صاحبها إعادة إرسالها.', faire_suivre: 'إعادة إرسال', cartes_recues: 'البطاقات المستلمة',
  moi_t: 'أنا', profil: 'ملفي', profil_vide: 'أكمل ملفك', profil_vide_d: 'يُستعمل لملء بطاقتك وطلباتك.', metiers: 'المهن', choisir_metiers: 'اختر حتى 3 مهن', q_experience: 'سنوات الخبرة', q_deplace: 'يمكنني التنقل إلى ولايات أخرى', autre_metier: 'مهنة أخرى', q_joindre: 'كيف نتواصل معك؟', j_direct: 'الاتصال بي مباشرة', j_contact: 'المرور أولًا عبر معرفتنا المشتركة',
  je_suis: 'أستعمل ريفيريني من أجل', activite: 'نشاطي هذا الشهر', a_appels: 'مكالمات ورسائل', a_travaux: 'أعمال مسجّلة', a_avis: 'تزكيات قدّمتها',
  vie_privee: 'الخصوصية', visible_par: 'من يرى أنني أبحث عن عمل؟', v1: 'معارفي', v2: 'معارف معارفي', v3: 'دائرة أبعد', relais: 'يمكن لمعارفي المرور عن طريقي', relais_d: 'إذا رفضت، فلن تظهر أبدًا كمعرفة مشتركة.',
  reglages: 'الإعدادات', langue: 'اللغة', afficher_exemples: 'إظهار الأشخاص الأمثلة', installer: 'تثبيت التطبيق', installer_ios: 'على آيفون: المس مشاركة، ثم «إضافة إلى الشاشة الرئيسية».', exporter: 'تنزيل بياناتي', effacer: 'محو كل شيء', effacer_t: 'محو كل شيء؟', effacer_d: 'سيُحذف ملفك ومعارفك وفريقك وطلباتك من هذا الهاتف. لا يمكن التراجع.', effacer_ok: 'محو', regles: 'قراءة قواعد الخصوصية', site: 'موقع ريفيريني',
  demo_t: 'ما يعمل فعلًا، وما هو مثال', demo_1: '<b>يعمل فعلًا:</b> بطاقتك ورابطها، التزكيات التي يضيفها معارفك، طلباتك المرسلة عبر واتساب، فريقك، تذكيراتك، استيراد جهات الاتصال.', demo_2: '<b>مثال:</b> الأشخاص في البحث ومعارفهم المشتركة وتزكياتهم. يعرضون ما ستراه عندما يسجّل محيطك.', demo_3: 'لا شيء يُرسل إلى خادم: كل شيء يبقى في هاتفك.', masquer_exemples: 'إخفاء الأمثلة',
  cx_tel: 'رقم هاتفك', cx_tel_d: 'يسمح لمعارفك بالتعرف عليك. لا يظهر إلا للأشخاص المرتبطين بك.', cx_code: 'الرمز المستلم', cx_code_d: 'أُرسل رمز من 6 أرقام إلى {t}.', recevoir_code: 'استلام الرمز', valider: 'تأكيد', accord: 'أوافق على أن يستعمل ريفيريني رقمي وجهات الاتصال التي أختارها لإيجاد معارفنا المشتركة.', accord_requis: 'موافقتك ضرورية للمتابعة.', se_deconnecter: 'تسجيل الخروج',
  err_code_faux: 'هذا الرمز غير صحيح.', err_code_expire: 'انتهت صلاحية الرمز. اطلب رمزًا جديدًا.', err_trop: 'طلبات كثيرة الآن. أعد المحاولة بعد قليل.', err_par_contact: 'يفضّل هذا الشخص أن تمر عبر المعرفة المشتركة.', err_sans_lien: 'لا توجد معرفة مشتركة مع هذا الشخص.', err_tel_invalide: 'يبدو أن هذا الرقم غير كامل.', err_pas_membre: 'هذا الشخص ليس على ريفيريني بعد.',
  erreur: 'حدث خطأ. أعد المحاولة.', hors_ligne: 'لا يوجد اتصال. أعد المحاولة عند عودة الشبكة.', enregistre: 'تم الحفظ', introuvable: 'هذه الصفحة لم تعد موجودة.',
};

export const DICOS = { fr: FR, ar: AR };
let courante = 'fr';
export const langue = () => courante;
export const definirLangue = (l) => { courante = l === 'ar' ? 'ar' : 'fr'; };

// Espaces insécables devant la ponctuation double, en français.
const fine = (s) => s.replace(/ ([?!:;»])/g, '\u00a0$1').replace(/« /g, '«\u00a0');

function forme(texte, n) {
  const f = texte.split('||');
  if (f.length === 1) return texte;
  if (courante === 'fr') return n < 2 ? f[0] : f[1];
  const r = n % 100;
  return f[Math.min(f.length - 1, n === 1 ? 0 : n === 2 ? 1 : r >= 3 && r <= 10 ? 2 : 3)];
}
// t('cle', { n, p… }) : valeurs insérées telles quelles, à échapper avant si elles viennent de quelqu'un.
export const existe = (cle) => cle in FR;
export function t(cle, v = {}) {
  const brut = DICOS[courante][cle] ?? FR[cle];
  if (brut === undefined) { console.warn('Texte manquant :', cle); return cle; }
  let s = forme(brut, Number(v.n ?? 1));
  if (courante === 'fr') s = fine(s);
  return s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '').replace(/\.\.$/, '.');
}

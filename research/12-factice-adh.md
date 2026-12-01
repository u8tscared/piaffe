# Vue adhérent : ce qui est faux ou pas encore réel (fichier demo/modules/80-adherent.js)

Relevé du 30/11/2026, corrections appliquées le 01/12/2026 dans demo/modules/80-adherent.js. Cette liste suit les règles de demo/HONNETE.md. Les numéros de ligne renvoient au fichier d'origine. Ce qui a été fait est indiqué après chaque partie, sous « Fait ».

## À améliorer (la fonction existe, mais l'affichage est faux ou trompeur)

### Hauteurs d'épreuves de concours
Repères retenus : Club 4 65 cm, Club 3 75, Club 2 85, Club 1 95, Club Élite 105 ; Poney 4 60, Poney 3 70, Poney 2 80, Poney 1 90, Poney Élite 100 ; Amateur 3 100, Amateur 2 105, Amateur 1 115, Amateur Élite 120.
- Accueil, Concours, Messages, assistant (l. 35, et donnée partagée `D.facts.leaRambouillet` dans core/data.js) : on lit « Club Élite · 115 cm ». C'est faux, le Club Élite est à 105 cm. À corriger dans core/data.js (hors de ce fichier) ou, dans ce fichier, avec une petite fonction qui recalcule la hauteur selon le niveau.
- Concours, onglet Résultats (l. 1050-1054) : « Amateur 2 · 110 cm » (il faut 105), « Club Élite · 115 cm » deux fois (105), « Club 1 · 105 cm » deux fois (95).
- Feuille « S'engager » (l. 1056) : « Club 1 · 105 cm » (95) et « Club Élite · 115 cm » (105). Le Hunter (Club 2 85, Club 1 95) est juste.
- Thème des séances et stages (accueil l. 383, feuille de reprise l. 343, stage st1) : « 1,10 m en vue de Rambouillet ». À ramener à 1,05 m pour rester cohérent avec un Club Élite.
- Partout où une hauteur s'affiche : ajouter la mention courte « hauteur du programme du concours ».

### Fédération française d'équitation (FFE)
- Concours, onglet Calendrier (l. 1093) : « Les engagements passent par le compte FFE du club : pas de ressaisie ». Faux : il n'y a aucune liaison FFE. Dire : « Stabl prépare la liste, le club saisit votre engagement sur FFE Compet. »
- Concours, bouton « Fiche FFE » (l. 1108) : un simple message « Ouverture de votre fiche FFE », rien ne s'ouvre. Ouvrir plutôt le vrai site FFE Compet dans un nouvel onglet.
- Profil, Licence et santé, carte « Renouvellement » (l. 1650) : « Stabl la renouvelle avec votre accord dès septembre, sans formulaire ». Faux. Dire que le club renouvelle la licence sur le site de la FFE et que Stabl envoie un rappel par e-mail.
- Mon arrivée, étape Licence (l. 2187-2189) : bouton « Vérifier » puis « Licence vérifiée auprès de la FFE ». Aucune vérification n'est possible. À remplacer par « Numéro de licence enregistré, le club le contrôle ».
- Assistant, question licence (l. 2280) : il affirme que la licence est « valide », comme s'il l'avait vérifiée. Dire « d'après le dossier du club ».
- Profil, bouton « Ajouter à Cartes » pour la licence (l. 1655) : il n'y a pas de carte Apple Wallet. À marquer « Bientôt » ou à retirer.

### Notifications sur le téléphone et SMS (seuls les e-mails marchent)
- Profil, onglet Notifications (l. 1653) : tableau avec trois colonnes Push, E-mail et SMS, présentées comme actives. Garder « E-mail » et « Dans Stabl », et mettre Push et SMS en « Bientôt ».
- Profil, ligne « Alertes de la caméra » dans ce tableau (l. 1652) : la caméra n'existe pas. À cacher si le club n'a pas choisi les caméras, sinon « Bientôt ».
- Réserver, feuille Liste d'attente (l. 518) : « Me prévenir par notification et SMS ». Remplacer par « par e-mail », SMS en « Bientôt ».
- Réserver, monture d'un enfant (l. 496) : « Vous recevez une notification ». Remplacer par « un e-mail ».
- Paiements, Préférences (l. 1294) : « Rappel 3 jours avant, notification ». Remplacer par « e-mail ».
- Profil, Sécurité (l. 1641) : « Validation en deux étapes, code par SMS ». Pas de SMS : code par e-mail, ou « Bientôt ».
- Mon arrivée, dernière étape (l. 2201) : choix Notification, E-mail, SMS. Garder E-mail, mettre les deux autres en « Bientôt ».
- Mon cheval, feuille Prestation (l. 724) : « Antoine reçoit la tâche sur son téléphone ». C'est vrai seulement dans l'application : la tâche apparaît dans sa journée Stabl, sans alerte sur le téléphone. Le dire comme ça.

### Agenda, navigation, messages
- Réserver, bouton « Synchroniser avec mon agenda » (l. 549) : un message dit « séances envoyées vers Google Agenda », alors qu'il n'y a aucun lien avec Google. Télécharger plutôt un vrai fichier .ics (la fonction `lessonIcs` existe déjà).
- Concours, bouton « Itinéraire » (l. 1101) : « Itinéraire envoyé vers votre application de navigation », rien n'est envoyé. Ouvrir un vrai lien de carte.
- Messages (l. 1554) : « Conversation chiffrée ». Pas de chiffrement de bout en bout : écrire « Conversation privée ».

### Blocs à cacher selon le type de club (P.feat)
- Accueil : la tuile « Ulysse en direct » (caméra), le texte d'en-tête « Ulysse va bien, votre cours… », la tuile « Mon prochain concours » et la tuile Progression s'affichent quel que soit le type de club. Dans le Poney-club (pas de pension), Léa reste propriétaire d'Ulysse et l'accueil parle de pension. Il faudrait ouvrir sur Jules (vue parent) quand il n'y a pas de pension, cacher le bloc cheval si pas de pension, le bloc concours si pas de concours, et la tuile progression ou réservation si l'écran est masqué.
- Écurie de propriétaires (pas de reprises) : Jules reste dans la famille sans aucune reprise ; la carte 10 séances et le forfait de Jules restent dans Paiements. À cacher si pas de reprises.
- Paiements : les factures (pension, demi-pension, ferrure, engagement, transport, forfait) et les « Prochaines échéances » ne tiennent pas compte du type de club. Filtrer selon pensions, reprises et concours, puis recalculer le solde.
- Coachs (l. 696) : bandeau « Pauline vous accompagne dimanche à Rambouillet » même sans concours. À cacher si pas de concours. Même chose pour l'objectif « Préparer Rambouillet » dans la réservation d'un coach.
- Palette de commandes (l. 1699) : « Voir la caméra du box d'Ulysse » est toujours proposé. À retirer sans caméras.

### Calculs à expliquer (bouton « Comment c'est calculé »)
- Paiements et Accueil, « À régler » : la somme des factures non payées, moins l'avoir de demi-pension (520 − 180 = 340 € le 1er décembre). Montrer le détail du calcul.
- Mon cheval, « Travail sur 7 jours : 8 h sur 10 h conseillées » et « Charge de travail équilibrée » : d'où vient le plafond de 10 h ? Il n'y a pas de source. En faire un réglage du club ou du propriétaire, avec la mention « repère à adapter avec votre vétérinaire ».
- Progression, « Galop 3 : 68 % » : il s'agit des compétences validées par le moniteur divisées par celles du programme (11 sur 16). Expliquer ce calcul et renvoyer au programme officiel de la FFE.
- Mon cheval, « État corporel 3 sur 5 » : c'est une note donnée à l'œil. Indiquer qui l'a notée et à quelle date.
- Réserver, liste d'attente : « une place se libère dans 6 reprises sur 10 ». C'est un chiffre inventé. Le retirer, ou le calculer sur l'historique réel.

## À créer (n'existe pas vraiment aujourd'hui)

### Capteurs (abreuvoir, selle, cardio)
Ces données n'existent pas. Si le club n'a pas choisi l'équipement connecté, rien ne doit en parler. S'il l'a choisi, afficher « Bientôt », sans chiffre.
- Mon cheval, vue 3D (l. 829) : « 38 bpm, au repos ». C'est exactement la question de Caliste. À retirer et à remplacer par l'âge, par exemple ; ou « Bientôt » avec les capteurs.
- Mon cheval, onglet Journal (l. 863) : « Capteur de selle hier : 52 minutes, dont 38 % au galop ».
- Mon cheval, onglet Ration et travail (l. 869-875) : « 28 L bus hier, normal » (abreuvoir) et la répartition 34 % pas, 28 % trot, 38 % galop (capteur). La remplacer par des chiffres tirés du journal : nombre de séances, jours de repos, séance la plus longue.
- Progression, détail d'une séance (l. 1199) : bloc « Capteur de selle » avec trois pourcentages d'allures.
- Assistant, question sur Ulysse (l. 1751) : « Eau bue hier : 28 L, normal ».

### Caméra du box
À cacher si le club n'a pas choisi les caméras ; sinon, un aperçu marqué « Bientôt », sans la mention « EN DIRECT ».
- Accueil, tuile « Ulysse en direct » avec la vidéo du box (l. 386, bloc « Mon cheval en direct » l. 324) : sans caméra, la remplacer par « Ulysse aujourd'hui » (journal du jour, soins).
- Mon cheval : le choix « Caméra du box / Vue 3D » (l. 827), la vidéo de « Sa journée », les boutons photo et plein écran.
- Feuille « Caméra du box B01 » (l. 737-743) : « Activité des 12 dernières heures, mouvements détectés par la caméra », « Couché 3 h 20, deux cycles de sommeil », « Abreuvoir : 4 litres », « Nuit calme ». Ce sont des mesures inventées : à retirer.
- Inviter un proche (l. 869) : choix « Caméra du box ». Le champ « e-mail ou numéro de téléphone » suppose un envoi par SMS : garder l'e-mail seulement.
- Déclaration d'un cheval (l. 1949) : « sa caméra de box s'ouvre ensuite ici ».
- Assistant (l. 1751) : action « Voir la caméra ».

### Liaison avec l'IFCE (fichier SIRE)
- Mon cheval et Profil, « Déclarer un cheval » (l. 1904-1925) : trois fausses fiches IFCE, la phrase « Stabl interroge le fichier de l'IFCE et préremplit sa fiche », « Fiche trouvée dans le fichier IFCE », le message « Fiche préremplie depuis l'IFCE », et la règle qui bloque la suite tant que le cheval n'a pas été « recherché dans le fichier IFCE ». Il faut une saisie à la main (nom, n° SIRE, n° de puce, race, robe, naissance, sexe) et un lien « Voir sa fiche sur infochevaux.ifce.fr » (https://infochevaux.ifce.fr) que la personne ouvre elle-même. Aucune vérification automatique ne doit être annoncée.
- Mon arrivée, étape Cheval (l. 2183) : « la fiche se remplit depuis l'IFCE ».
- Assistant (l. 2274) : « saisissez son numéro SIRE : la fiche se remplit depuis l'IFCE ».

### Suivi de balade et alerte d'immobilité
- Mon cheval, « Partir en balade » (l. 1962-1997) : suivi GPS, distance et allures, puis « Alerte envoyée à Marc Martin et à l'accueil, avec votre position GPS », « SMS et appel ». Rien de tout cela n'existe (ni GPS, ni SMS). Marquer la fonction « Bientôt » et présenter la simulation comme un aperçu.

### Écran verrouillé (Activité en direct de l'iPhone)
- Accueil sur téléphone (l. 2118-2121) : « Aperçu de votre écran verrouillé », avec le choix « Activité en direct sur l'écran verrouillé » et le message « le compte à rebours s'affichera sur votre écran verrouillé ». Il n'y a pas d'application native : à marquer « Bientôt ».

### Divers
- Demi-pension, « Publier hors du club » et « Tous les cavaliers Stabl à moins de 20 km » (l. 1036, 1037) : il n'existe pas d'annonces partagées entre clubs. À marquer « Bientôt ».
- Concours, « Revoir la vidéo du parcours » (l. 1110) et clips vidéo : aucune vidéo n'est enregistrée. À retirer, ou à remplacer par une vidéo que le coach dépose.

## Points vérifiés, sans problème
- Le quiz de théorie (28 à 40 battements par minute, 37,5 à 38,5 °C, grippe équine obligatoire en compétition FFE) : ce sont des connaissances justes, pas des mesures.
- « Engagement FFE de 26 € », « licence FFE 2027 », « Le club saisit votre engagement sur FFE Compet » (feuille S'engager) : c'est juste.
- Le relevé des diplômes : il renvoie bien à l'espace FFE pour le diplôme officiel.
- Les paiements par carte, SEPA, ANCV et Stripe, la signature électronique et les vrais téléchargements PDF, CSV et ICS sont hors du champ de ce relevé.
- La partie « Club réel » (P.real, fonctions lv…) n'a pas été modifiée.

## Fait (01/12/2026)

| Sujet | Ce qui a été fait |
|---|---|
| Hauteurs | P.coteCSO (module 70) avec un repli local identique. Rambouillet suit D.facts.leaRambouillet (Club Élite 105 cm). Le palmarès vient de D.facts.leaResults, la hauteur est recalculée selon le niveau. La feuille S'engager calcule les hauteurs. La mention « hauteur du programme du concours » est ajoutée (bandeau, calendrier, résultats, feuille d'un résultat, engagement). Les thèmes de séance passent à 1,05 m. |
| FFE | Calendrier : « le club saisit votre engagement sur FFE Compet ». Le bouton ouvre ffecompet.ffe.com. Renouvellement de licence : rappel seulement. Mon arrivée : la licence est « enregistrée », avec « Vérification automatique FFE » en Bientôt. Assistant : « d'après le dossier du club ». |
| Notifications | Notification sur le téléphone (application installée) et e-mail, aucun SMS. Le tableau du Profil a deux colonnes (Téléphone, E-mail). Les lignes sont filtrées selon le club (reprises, pension, concours ; la caméra est en Bientôt). La validation en deux étapes passe par e-mail. |
| Agenda et itinéraire | « Ajouter à mon agenda (.ics) » télécharge un vrai fichier. L'itinéraire ouvre une carte. Messages : « Conversation privée ». |
| Type de club | Accueil : raccourcis, blocs, sous-titre, annonces et météo selon le club. Poney-club sans pension : l'espace s'ouvre sur Jules. Jules disparaît s'il n'y a pas de reprises. Paiements : factures, solde, échéances, carte de séances et attestations selon le club. Concours : seulement le calendrier sans cheval en pension. Messages, coachs et réservation sont filtrés aussi. |
| Calculs | « Comment c'est calculé » sur le solde (factures ouvertes moins l'avoir), la charge de travail (maximum réglable, « règle du club », seuil d'alerte) et la progression du galop (compétences validées ÷ compétences du programme FFE). Le chiffre « 6 reprises sur 10 » est retiré. |
| Capteurs | 38 bpm, 28 L, capteur de selle et allures : visibles seulement si le club a l'équipement connecté, et alors en Bientôt sans chiffre. Sinon, l'âge du cheval, et des séances, jours de repos et séance la plus longue tirés du journal. |
| Caméra du box | Visible seulement si le club a choisi les caméras. Aperçu marqué Bientôt, « image de synthèse », sans « EN DIRECT » ni horloge. La feuille caméra explique ce qui est prévu, sans mesure inventée. Commande de la palette et invitation : Bientôt, seulement avec les caméras. Sans caméra, le bloc devient « Sa journée ». |
| IFCE | Saisie à la main (nom, SIRE, puce, race, robe, année, sexe) avec contrôle du format. Lien « Voir sa fiche sur infochevaux.ifce.fr » et « Vérification automatique auprès de l'IFCE » en Bientôt. Les fausses fiches sont retirées. |
| Balade, écran verrouillé, annonces, vidéos | Gardés en Bientôt. Balade et écran verrouillé seulement avec l'équipement connecté. L'aperçu de balade est dit « simulé » et n'ajoute plus rien au journal. « Publier hors du club » et l'option « 20 km » sont en Bientôt. La vidéo de parcours est en Bientôt avec les caméras. « Ajouter à Cartes » est en Bientôt. |

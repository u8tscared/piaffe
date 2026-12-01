# Factice et inventé : écrans écurie (lot « ecurie »)

Date : 30/11/2026. Fichiers relus : `demo/modules/10-cockpit.js`, `30-chevaux.js`, `40-ecurie.js`, `90-employe.js`, `97-pro.js`.

Liste écrite le 30/11, puis appliquée le 01/12/2026 (carte blanche du fondateur). Chaque point porte maintenant une ligne « Fait » qui dit ce qui a changé.

Repère : la règle de `demo/HONNETE.md`. On ne montre comme disponible que ce qui marche vraiment, ou qui marchera avec un simple réglage du club.

---

## Partie 1 : À améliorer (la fonction existe, mais l'écran en dit trop ou se trompe)

### Accueil du gérant « Aujourd'hui » (10-cockpit.js)

1. **Résumé du matin : « Xanthos boit 40 % de moins depuis hier soir »**
   - Ce qui est affiché : une phrase tirée du capteur d'abreuvoir `D.sensors` (z1, « Abreuvoir B23 »).
   - Pourquoi c'est faux : aucun abreuvoir n'est relié. La phrase s'affiche aussi pour un « Petit centre équestre », qui n'a pas d'équipement connecté.
   - À faire : écrire la phrase à partir du soin saisi (`D.care`, « Surveillance, colique légère, Antoine toutes les 2 h »), ce qui est vrai. Ne plus jamais lire `D.sensors` dans le résumé.
   - **Fait : la phrase vient du soin saisi (Surveillance, colique légère), plus aucune lecture de `D.sensors`.**
2. **« Relances envoyées par e-mail et SMS »** (bouton du résumé, toast, action ⌘K)
   - Pourquoi c'est faux : les SMS ne partent pas, seuls les e-mails fonctionnent.
   - À faire : écrire « par e-mail ».
   - **Fait : « par e-mail » partout.**
3. **« Commande de copeaux envoyée à [fournisseur], livraison jeudi »** (démo seulement)
   - Pourquoi c'est faux : Stabl n'envoie pas de commande au fournisseur. Le mode club réel le dit déjà (« Stabl ne l'envoie pas encore »), la démo non.
   - À faire : en démo aussi, « Commande notée, à passer auprès du fournisseur ».
   - **Fait : bouton « Commander » qui ouvre un e-mail de commande préparé, à relire et envoyer.**
4. **Tuiles qui n'ont pas de sens pour tous les clubs**
   - Ce qui est affiché : « Cavaliers en selle », « Remplissage de la semaine », « Chevaux de club disponibles », « Reprises du jour et pistes », le point « pluie, reprises au manège », et dans « À valider » les chevaux déclarés en pension.
   - Pourquoi c'est un problème : pour une « Écurie de propriétaires » (pas de reprises), la moitié de l'accueil est vide ou hors sujet. Rien ne lit `P.feat()`.
   - À faire : masquer selon `P.feat('reprises')` et `P.feat('pensions')`, et remplacer par des tuiles utiles (chevaux en pension, pistes réservées par les propriétaires, soins à refacturer) pour que l'écran reste plein.
   - **Fait : tuiles et points selon `P.feat('reprises')` et `P.feat('pensions')`, avec tuiles de remplacement (pension, boxes, soins, pistes) ; liens seulement vers des écrans ouverts.**
5. **Foin et litière : « 12 jours »** (stock divisé par la consommation par jour)
   - Pourquoi c'est à améliorer : le calcul est juste, mais rien n'explique d'où vient la consommation par jour.
   - À faire : bouton « Comment c'est calculé » (stock, consommation saisie, seuil d'alerte en jours réglable par le club).
   - **Fait : bouton « Calcul » (`P.how` « stock-jours », seuil réglable).**
6. **« +8,4 % sur un an »** (tuile Recettes, démo)
   - Ce qui est affiché : un chiffre écrit en dur, qui ne vient pas des données.
   - À faire : le calculer à partir de `D.revenue`, ou le retirer.
   - **Fait : chiffre retiré.**

### Liste et fiche des chevaux (30-chevaux.js)

7. **Ajouter un cheval : « Stabl interroge le fichier des équidés en open data de l'IFCE et remplit la fiche pour vous », « Fiche trouvée à l'IFCE », bouton « Chercher »**
   - Pourquoi c'est faux : aucune liaison avec l'IFCE. La fiche « trouvée » (Bohème du Verger, père Kannan…) est inventée.
   - À faire : saisie à la main du n° SIRE, du n° de puce, du nom, de la race, du sexe et de la robe, avec un lien « Voir la fiche sur infochevaux.ifce.fr » (https://infochevaux.ifce.fr) que la personne ouvre elle-même.
   - **Fait : saisie à la main (SIRE, puce, nom, race, sexe, robe), lien infochevaux.ifce.fr, « Vérifier auprès de l'IFCE » marqué Bientôt.**
8. **Ajouter un cheval : « Lire le transpondeur avec le téléphone » (« Puce 250259… lue sur l'encolure gauche »)**
   - Pourquoi c'est faux : un téléphone ne lit pas une puce d'équidé (134,2 kHz, il faut un lecteur dédié).
   - À faire : retirer, ou garder la saisie du numéro lu avec le lecteur du vétérinaire.
   - **Fait : champ « Numéro de puce, lu au lecteur ».**
9. **« Pensez à déclarer le nouveau lieu de détention au SIRE dans les 30 jours »**
   - Pourquoi c'est à vérifier : le délai de 30 jours n'a pas de source dans le code. C'est une règle légale présentée sans source.
   - À faire : vérifier le délai sur le site de l'IFCE et citer la source, ou écrire « pensez aux démarches SIRE de l'arrivée » sans délai. Le rappel doit partir par e-mail.
   - **Fait : délai retiré, rappel par e-mail.**
10. **Import en lot : « 11 retrouvés à l'IFCE par leur numéro SIRE, identité complétée », « Importée sans rapprochement »**
    - Pourquoi c'est faux : pas de rapprochement avec l'IFCE.
    - À faire : « numéros SIRE et de puce recopiés depuis votre fichier », et contrôler seulement le format du numéro.
    - **Fait : « recopiés depuis votre fichier ».**
11. **Chevaux déclarés : « Identité relue à l'IFCE », « Contrôle : Conforme »**
    - Pourquoi c'est faux : personne ne compare avec l'IFCE.
    - À faire : « Identité déclarée par le propriétaire », avec le lien infochevaux.ifce.fr pour vérifier soi-même.
    - **Fait : « Identité déclarée par le propriétaire », lien IFCE, Bientôt.**
12. **Fiche cheval, Identité : bouton « Comparer avec l'IFCE », toast « Identité conforme à la fiche de l'IFCE, vérifiée à l'instant », et la note « Le numéro SIRE, la robe et les origines viennent de l'IFCE et ne se modifient pas ici »**
    - Pourquoi c'est faux : aucune vérification n'a lieu, et le numéro vient de la saisie du club.
    - À faire : un bouton-lien « Fiche sur infochevaux.ifce.fr », et le SIRE et la puce modifiables dans « Modifier l'identité ».
    - **Fait : lien « Fiche IFCE » plus Bientôt ; SIRE et puce modifiables.**
13. **Fiche cheval, Santé : « Valable en concours FFE », « Rappel annuel. Obligatoire pour sortir en concours FFE »**
    - Pourquoi c'est à vérifier : la règle de vaccination exigée en concours FFE n'est pas sourcée et a pu changer (délais de rappel). Stabl n'est pas relié à la FFE.
    - À faire : « À jour selon votre règle (rappel tous les 12 mois) », réglable, avec un lien vers le règlement FFE à vérifier soi-même.
    - **Fait : « À jour » selon la règle du club, renvoi au règlement FFE.**
14. **Fiche cheval, Travail : « 16 h sur 16 h », « Seuil dépassé », « Stabl le retire des propositions de montoir », « Un jour de repos complet par semaine est garanti »**
    - Pourquoi c'est à améliorer : le seuil n'est pas une norme. C'est un choix du club, présenté comme une vérité.
    - À faire : présenter le chiffre comme « votre règle : 16 h par semaine au plus » avec « Comment c'est calculé » (heures des reprises, longe et balades de la semaine), seuil et jours de repos réglables. « Garanti » seulement si le planning bloque vraiment, sinon « vous êtes prévenu ».
    - **Fait : « Votre règle », boutons « Calcul » et « Votre règle », seuil et repos réglables.**
15. **Fiche cheval, Alimentation : « Estimation selon les tables de l'INRA » (UFC, MADC), « minimum conseillé 1,5 kg pour 100 kg »**
    - Ce qui est affiché : besoins d'entretien `0,0373 × poids^0,75` UFC, travail `h/7 × 0,55`, protéines `poids × 0,6 + …`, valeurs du foin et du grain (HAYV, GRV).
    - Pourquoi c'est à améliorer : les coefficients sont dans le code, sans source précise ni réglage. Le 1,5 kg pour 100 kg n'a pas de source.
    - À faire : bouton « Comment c'est calculé » avec chaque coefficient réglable, la référence exacte (INRA, Alimentation des chevaux, éd. Quæ 2012 ; IFCE Equipedia), ou « votre règle » si aucune source sûre. Ajouter : « repère indicatif, à vérifier avec votre vétérinaire ou votre nutritionniste ».
    - **Fait : `P.how` « ration » (coefficients réglables, sources Equipedia et INRA 2012) et « votre règle » pour les fibres.**
16. **Fiche cheval, note d'état corporel « Échelle de l'IFCE, de 0 à 5 »**
    - Pourquoi c'est à améliorer : la grille existe (IFCE/INRA), mais il manque le lien et la méthode, et les libellés (« Optimal », « En surpoids ») sont ceux du code.
    - À faire : « Comment c'est calculé » avec le lien IFCE Equipedia et les zones palpées. La note est saisie par l'équipe, jamais mesurée.
    - **Fait : bouton « Grille » (`P.how` « nec ») ; note saisie par l'équipe.**
17. **Fiche cheval, Coûts : « Coût de revient », main-d'œuvre « h de soins », « Box, eau, électricité » ; prix du foin 0,21 €/kg, granulés 0,52, floconnés 0,68**
    - Pourquoi c'est à améliorer : en démo, une partie du coût est déduite d'un total inventé (`costMonth`). Les prix ne sont réglables nulle part.
    - À faire : « Comment c'est calculé » avec les prix des aliments, de la litière et du maréchal comme réglages du club, et la mention « estimation, à rapprocher de votre comptabilité ».
    - **Fait : `P.how` « cout-cheval » (aliments, litière, maréchal, heures, box réglables).**
18. **Fiche cheval, Journal partagé : « Alerte immédiate en cas de soin : Notification et SMS » ; « relance envoyée par e-mail et SMS » ; « Demande envoyée par notification et e-mail » ; « Notification envoyée à… »**
    - Pourquoi c'est faux : pas de SMS, pas de notification sur le téléphone.
    - À faire : e-mail seulement ; « Notification sur le téléphone » avec la pastille « Bientôt ».
    - **Fait : e-mail seulement.**
19. **Fiche cheval, journal de Xanthos : « 02 h 55 : la caméra du box détecte un cheval couché et agité » (signé « Caméra B23 ») et « Il boit 40 % de moins »**
    - Pourquoi c'est faux : pas de caméra, pas d'abreuvoir relié.
    - À faire : « 02 h 55 : trouvé couché et agité pendant la ronde » (signé Antoine), et retirer le pourcentage.
    - **Fait : « trouvé couché et agité pendant la ronde de nuit », signé Antoine ; pourcentage retiré.**
20. **Soins et tournées (écran Soins) : « prévenu par notification », « Rappel envoyé par SMS avec la liste des chevaux », « Relance envoyée par SMS », « Notification, puis SMS 3 jours avant », « envoyez le lien invité par SMS »**
    - Pourquoi c'est faux : pas de SMS ni de notification.
    - À faire : remplacer par l'e-mail, le seul canal réel.
    - **Fait : e-mail partout.**
21. **Alimentation (tableau d'écurie, stocks) : « Granulés club : 38 % du silo », « capteur de niveau du silo »**
    - Pourquoi c'est faux : pas de sonde de silo. Ce stock s'affiche aussi pour un petit club.
    - À faire : stock en sacs ou en kg saisi à la main. La version « niveau du silo » seulement si `P.feat('capteurs')`, avec « Bientôt » et sans valeur.
    - **Fait : stock en sacs de 25 kg saisi ; niveau du silo marqué Bientôt si capteurs.**
22. **Stocks en jours** (alimentation)
    - À faire : « Comment c'est calculé » (quantité ÷ consommation par jour, délai de livraison et seuil réglables).
    - **Fait : bouton « Calcul » (`P.how` « stock-alim »).**

### Entretien et pistes (40-ecurie.js)

23. **Pistes : « Humidité du sol 18 % »**
    - Pourquoi c'est faux : un pourcentage d'humidité suppose une sonde. Personne ne le mesure à la main.
    - À faire : un état noté par l'équipe (« Souple », « Sec », « Profond »), qui existe déjà à côté, et retirer le pourcentage.
    - **Fait : pourcentage retiré (case « Arroseurs fixes ») ; « Lancer l'arrosage » devient « Noter un arrosage » ; commande de stock par e-mail préparé, « commande automatique » retirée.**
24. **Installations : « Compteur : 5 h 40 par jour en moyenne »** (marcheur)
    - À faire : préciser que c'est une saisie (relevé du compteur horaire), sinon ça laisse croire à une liaison.
    - **Fait : « Dernier relevé » ; « 3 abreuvoirs connectés » retiré.**
25. **Fonctions d'écurie pour tous les profils** (plan 3D, entretien)
    - À faire : faire lire `P.feat('cameras')` et `P.feat('capteurs')` au plan 3D (calque « Caméras ») : aujourd'hui il affiche « 6 caméras en ligne ».
    - **Fait : le plan lit `CAMS()` (vide tant que les caméras sont Bientôt) ; calque Caméras masqué, pastille « Caméras Bientôt » dans la légende si la fonction est activée.**

### Employé (90-employe.js)

26. **Pense-bête « rentrer Caramel au box à 16 h 30 »**
    - Ce qui existe : une tâche « 16:30 Rentrer les paddocks » (tous les paddocks), cochable dans « Ma journée ». Pas de tâche pour un cheval précis, et aucun rappel.
    - À faire : ajouter une tâche à heure fixe pour un cheval (« Rentrer Caramel au box, 16 h 30, Prairie du bas »), un réglage « Me rappeler par e-mail 15 min avant » (réel), et « Alerte sur le téléphone » avec la pastille « Bientôt ».
    - **Fait : tâche « Rentrer Caramel au box, 16 h 30 », cloche « Me le rappeler » (à l'heure ou 15 min avant), aperçu de l'écran verrouillé, « Rappels sur ce téléphone », autorisation une fois, ligne iPhone iOS 16.4+ et Android. Branché sur `PL.push.remind` / `cancel` / `sheet` en club réel (y compris l'écran du club réel), annulé quand la tâche est faite. Côté gérant : « Prévenir [prénom] sur son téléphone » dans une tâche, avec `user` et `source`.**
27. **Fiche cheval employé : « Abreuvoir connecté : 3,1 L par heure, en baisse de 40 % », « Eau bue (abreuvoir connecté : 3,1 L par heure) »**
    - Pourquoi c'est faux : pas d'abreuvoir connecté.
    - À faire : garder le choix « Normale / Peu / Rien » noté par le soigneur (vrai), sans le chiffre.
    - **Fait : chiffres retirés, choix Normale / Peu / Rien gardé.**
28. **Tour de 22 h : « Les caméras des boxes B23 et B04 vous envoient une alerte si un cheval reste couché plus de 40 minutes »**
    - Pourquoi c'est faux : pas de caméra, pas d'alerte.
    - À faire : retirer, ou garder seulement si `P.feat('cameras')`, avec « Bientôt ».
    - **Fait : affiché seulement si `P.feat('cameras')`, avec Bientôt.**
29. **Raccourci « Lire la puce » (le téléphone « lit » le transpondeur en deux secondes)**
    - Pourquoi c'est faux : un téléphone ne lit pas une puce d'équidé.
    - À faire : retirer, ou « Saisir le n° lu avec le lecteur ». Le scan du QR code d'un box peut rester, car la caméra du téléphone le fait vraiment, si c'est branché.
    - **Fait : « Retrouver un cheval par sa puce » : on tape le numéro lu au lecteur, Stabl trouve le cheval.**
30. **Pointage : « Sellerie, position vérifiée »**
    - À vérifier : si la géolocalisation n'est pas réellement contrôlée, écrire « Arrivée pointée » sans « position vérifiée ».
    - **Fait : « Depuis le téléphone » ; la vérification de position est marquée Bientôt.**
31. **Bienvenue employé : « Reçu par SMS et par e-mail », « vérifié par code SMS »**
    - À faire : e-mail seulement, sauf si l'envoi de codes SMS existe déjà côté serveur (à vérifier).
    - **Fait : e-mail seulement, plus de code SMS.**
32. **Signaler, accueil employé : la panne d'abreuvoir de B23 « débit faible »**
    - **Gardé.**
    - C'est vrai, puisque c'est un signalement fait par une personne. À garder.

### Espace praticien (97-pro.js)

33. Rien d'inventé côté capteurs ou IFCE. Le texte légal du certificat d'engagement cite l'article L. 211-10-1 du code rural (vrai). Un point à vérifier : les mentions de facture « Factur-X » et « paiement à réception ». Dire « Factur-X » seulement si le PDF produit est vraiment au format Factur-X, sinon « PDF ».
    - **Vérifié : le PDF Factur-X existe côté serveur (`app/api/src/pro/factures.ts`), la mention reste.**

---

## Partie 2 : À créer (n'existe pas vraiment aujourd'hui)

Pour chaque élément, en attendant : retirer quand `P.feat()` est faux ; quand il est vrai, montrer « Bientôt » (`P.soon` ou `P.soonBox`) sans aucun chiffre présenté comme mesuré.

| # | Écran | Ce qui est affiché | Ce qu'il faudrait créer | Fait |
|---|---|---|---|---|
| A | Fiche cheval, Travail : « Capteur de selle » (30) | « Connecté », durée 52 min, 6,4 km, symétrie 96 %, **fréquence cardiaque 112 bpm**, courbe cardio, « récupération en 2 min 40 », bouton « Associer un capteur » qui l'associe aussitôt | Liaison avec une sangle ou un capteur réel (Equisense, Seaver…) par leur API, si elle existe et avec leur accord. Sinon : saisie manuelle de la séance. Le bpm au repos ne peut venir que d'un capteur, ou d'une prise au stéthoscope notée par le vétérinaire. | Fait : carte Bientôt si capteurs, aucune valeur. |
| B | Caméras et capteurs (40, écran entier `cameras`) | Mur de 6 caméras « en ligne » avec DIRECT, détections (« Xanthos se roule 3 fois en 20 minutes », « SMS envoyé à Antoine »), extraits, lien vétérinaire 24 h, conservation, journal des accès | Liaison avec des caméras IP (RTSP ou ONVIF) par une passerelle, détection de comportement, stockage vidéo et respect du RGPD. Gros chantier : écran « Bientôt » complet en attendant. | Fait : écran remplacé par ce qui est prévu (Bientôt), ce qui marche déjà et les règles CNIL ; badge retiré. |
| C | Caméras et capteurs, onglet Capteurs (40) | Abreuvoir B23 3,1 L/h (−40 %), écurie 7,4 °C et 71 % d'humidité, sellerie 14,2 °C et 52 %, silo 38 % (« environ 11 jours »), clôture 6,8 kV, « LoRa, signal fort », piles à 91 % | Passerelle LoRaWAN ou API de fabricants (abreuvoirs, sondes, électrificateur, silo). Aucun matériel relié aujourd'hui. | Fait : capteurs listés sans valeur, Bientôt. |
| D | Règles d'alerte (40) | 9 règles (cheval couché, roulades, eau, gel, silo, clôture, portail, parking) avec « Déclenchée ce matin à 8 h 52 », canaux « SMS », « SMS la nuit », « Appel », bouton « Tester l'alerte » | Moteur d'alertes branché sur de vraies données, plus l'envoi de SMS ou d'appels (fournisseur à choisir). En attendant : alertes par e-mail sur des données saisies (soin en retard, stock bas). | Fait : règles d'alerte retirées de l'écran. |
| E | Ajouter un appareil (40) | « Stabl lit toute caméra IP compatible ONVIF ou RTSP et les capteurs LoRa », « Recherche de l'appareil sur le réseau » | Le connecteur lui-même. Aujourd'hui, c'est une promesse. | Fait : « Ajouter un appareil » retiré ; bouton « Ça m'intéresse ». |
| F | Surveillance de poulinage (30 Reproduction, 40 Caméras) | Caméra du box et ceinture de poulinage, « perte des eaux détectée », « appel puis SMS à l'astreinte », alerte de test « appel et SMS envoyés » | Liaison avec une ceinture de poulinage du marché et des caméras, plus l'appel ou le SMS d'astreinte. Seulement pour `P.feat('elevage')`. | Fait : carte Bientôt ; vraie « Rondes de nuit avant le terme ». |
| G | Fiche cheval, onglet « Caméra du box » (30) | Direct du box, « Parler dans le box » (haut-parleur), extrait de 30 s, partage du direct au propriétaire | Même chantier que B. L'onglet devrait être masqué si `!P.feat('cameras')`. | Fait : onglet masqué sans caméras, Bientôt sinon, aucun flux. |
| H | Fiche cheval, Alimentation, « Eau » (30) | « Abreuvoir automatique, 31 litres hier », « 3,1 litres par heure, en baisse de 40 % » | Abreuvoirs à compteur reliés (voir C). En attendant : rien, ou « Eau vérifiée à la tournée » noté par l'équipe. | Fait : « vérifié à la tournée du matin ». |
| I | Alimentation, silo (30) et règle « Silo bas » (40) | Niveau en % mesuré, « Commande proposée » | Sonde de niveau reliée, et commande au fournisseur par e-mail (faisable à court terme : un e-mail préparé que le gérant envoie). | Fait : sacs saisis, commande par e-mail préparé. |
| J | Liaison IFCE (30) | Recherche par SIRE, remplissage automatique, vérification d'identité, import « complété par l'IFCE » | L'IFCE publie des données ouvertes sur les équidés (à vérifier : licence, champs, fréquence de mise à jour). Un import réel serait possible seulement si ces données le permettent. En attendant : saisie manuelle et lien infochevaux.ifce.fr. | Fait : lien infochevaux.ifce.fr, Bientôt. |
| K | Lecture de puce par le téléphone (30, 90) | Le téléphone « lit » le transpondeur | Impossible sans lecteur RFID externe (134,2 kHz). À créer seulement avec un lecteur Bluetooth compatible. | Fait : saisie du numéro lu au lecteur. |
| L | Notifications push et SMS (30, 40, 90, 10) | « Notification », « SMS », « SMS la nuit », « Appel » partout comme canaux actifs | Application mobile ou web push, et fournisseur de SMS. Le canal réel aujourd'hui : l'e-mail. | Fait : e-mail partout ; seule la notification de rappel (web push) est réelle. |
| M | Pense-bête sur le téléphone de l'employé (90) | (absent) | Rappel à heure fixe pour une tâche : e-mail tout de suite (faisable), notification push plus tard. | Fait : rappel web push réel (voir 26). |
| N | Commande au fournisseur (10, 30) | « Commande envoyée, livraison jeudi » | E-mail de commande préparé et envoyé au fournisseur saisi (faisable). Aucune liaison avec un logiciel de fournisseur. | Fait : e-mail préparé (10, 30, 40). |
| O | « Dictée transcrite » (fiche cheval, employé) | Le texte s'écrit tout seul | Reconnaissance vocale du navigateur (Web Speech), à brancher. Sinon, marquer « Bientôt ». | Fait : reconnaissance vocale du navigateur en club réel, texte d'exemple en démo. |

---

## Ce que ce lot n'a pas vérifié

- Les écrans de 40-ecurie.js n'ont pas été relus ligne à ligne en dehors des recherches par mots-clés (3D, caméras, capteurs, entretien).
- Tests du 01/12 : `check.js` 0 problème sur ordinateur, tablette et téléphone ; Playwright sur les profils simple, poney, pension et domaine, tous les écrans et onglets, 0 débordement et 0 erreur.
- `D.sensors` et `D.cameras` sont dans `core/data.js` (hors de ce lot) : pour la correction, les écrans devront les filtrer selon `P.feat()`, ou le socle devra les vider pour les profils sans capteurs ni caméras.

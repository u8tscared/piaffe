# Ce qui est faux ou factice : prés, concours, certificats, météo (relevé du 30/11/2026)

Fichiers : `demo/modules/45-terrain.js`, `70-coach-compet.js`, `46-certificats.js`, `47-meteo.js`, `core/data.js`. Liste appliquée le 01/12/2026 (voir « Fait » sous chaque point). Règle suivie : ce qui n'existe pas encore reste visible avec « Bientôt », la partie réelle (saisie) marche.

---

# Partie 1 · À améliorer (existe, mais faux ou sans base)

## 1. Rotation des prés (gérant · Prés et paddocks · carte « Rotation et herbe »)

**Ce qui est affiché aujourd'hui** (`rotHtml`, ligne ~207 de 45-terrain.js) :
- par pré : « Pâturé depuis N jours · 9 cm · 3,3 chevaux/ha » ;
- un encadré « **Stabl AI conseille** de mettre X au repos trois semaines (12 jours de pâture, herbe moyenne) et d'envoyer ses chevaux en Y, qui a repoussé ».
- le bouton « Mettre au repos » met toujours 21 jours de repos, quelle que soit la saison.

**Pourquoi c'est faux** :
- la règle est inventée : « 10 jours de pâture et herbe pas bonne » → repos 3 semaines. Aucune source.
- la charge compte des **chevaux par hectare** : un poney pèse autant qu'un cheval de trait. C'est la remarque de Caliste.
- la hauteur d'herbe est saisie mais **ne sert à rien** dans le conseil.
- pas de saison : le 17 novembre, la démo conseille 3 semaines de repos comme au printemps.
- le type de sol n'existe pas.
- « Stabl AI » : c'est une règle, pas une IA.
- le Paddock d'hiver (sol stabilisé) et le Paddock de soins sont traités comme des prairies (« herbe rase, 2 cm »), donc tout conseil d'herbe y serait absurde.

**Nouvelle règle proposée** (sources IFCE, voir `research/11-paturage-ifce.md`). Tout dans `P.how.def('rotation-pres', …)`, chaque valeur modifiable par le club :

| Réglage | Valeur par défaut | Source |
|---|---|---|
| Poney adulte (~300 kg) | 0,38 UGB | INRA 2012, guide IFCE 2016 p.26 |
| Poney, jument suitée / poulain 13-24 mois | 0,64 / 0,56 UGB | idem |
| Cheval de selle adulte (~550 kg) | 0,71 UGB | idem |
| Cheval de selle, jument suitée / poulain | 1,2 / 0,89 UGB | idem |
| Trait adulte (~750 kg) | 0,87 UGB | idem |
| Trait, jument suitée / poulain | 1,62 / 1,00 UGB | idem |
| Surface au printemps | 50 ares par UGB (40 à 60) | webconf. IFCE 2019 p.11 ; guide 2016 p.17 |
| Surface en été et en arrière-saison | 90 ares par UGB (80 à 100) | poster 2017 ; webconf. 2019 |
| Hiver ou pâturage continu | 1 ha par cheval de selle | guide 2016 p.11 ; webconf. 2019 p.9 |
| Entrée dans la parcelle | 10 cm (10 à 15) | poster 2017 ; guide 2016 p.17 |
| Sortie de la parcelle | 5 cm (5 à 6), jamais sous 5 | idem |
| Séjour maximum | 7 jours (4 à 7) | poster 2017 ; webconf. 2019 p.11 |
| Repos printemps / été-automne / hiver | 21 j / 35 j / 75 j (2 à 3 mois) | poster 2017 ; guide 2016 p.21 |
| Nombre de parcelles conseillé | 4 à 6 | poster 2017 ; guide 2016 p.17 |
| Sol de chaque pré | sain et portant / humide, se marque | **réglage du club** (les sources ne donnent pas de chiffre) |
| Sol humide : sortir plus tôt | +1 cm au seuil de sortie (donc 6 cm) | **réglage de prudence**, présenté comme tel |
| Sol humide : pas de pâturage si pluie sur 3 jours ≥ | 20 mm (vient de la météo Open-Meteo) | **réglage de prudence** |

Données à ajouter à chaque pré : `kind` (prairie / paddock sans herbe), `sol` (portant / humide), `cmDate` (date de la mesure d'herbe, saisie à l'herbomètre ou à vue). Démo : Prairie du bas = humide ; Paddock d'hiver et Paddock de soins = paddock (pas de conseil d'herbe).

**Calcul, étape par étape** (affiché en clair avec les vraies valeurs) :
1. **Type de chaque cheval** : `h.pony` ou poids < 400 kg → poney ; race de trait (Percheron, Comtois, Breton, Ardennais, Boulonnais, Cob normand…) ou poids ≥ 700 kg → trait ; sinon cheval de selle. Jument suitée et poulain si la fiche le dit.
2. **Charge du pré** = somme des UGB des chevaux présents en même temps (créneau le plus chargé du jour). Ex. Prairie du bas : 8 chevaux de selle = 8 × 0,71 = 5,7 UGB sur 2,4 ha = 2,4 UGB/ha.
3. **Saison** d'après la date (mars-mai printemps, juin-août été, sept.-oct. arrière-saison, nov.-févr. hiver) ; le club peut la forcer.
4. **Surface conseillée** pour un pâturage à plein temps = UGB × ares par UGB de la saison (en hiver : UGB ÷ 0,71 × 1 ha). Ex. 5,7 UGB en hiver → 8 ha conseillés pour 2,4 ha : pré trop petit pour y laisser les chevaux à plein temps. Phrase à ajouter : « pour des sorties de quelques heures, la hauteur d'herbe et l'état du sol comptent plus que la surface ».
5. **Conseil du pré**, à partir de la hauteur mesurée :
   - chevaux dedans et herbe ≤ seuil de sortie (5 cm, 6 cm si sol humide) → « Sortir les chevaux : herbe à X cm » ;
   - chevaux dedans depuis plus de 7 jours → « Changer de parcelle » ;
   - pré vide, herbe ≥ 10 cm et repos fait → « Prêt à pâturer » ;
   - pré vide, herbe < 10 cm → « En repousse : X cm, entrée à 10 cm » ;
   - sol humide et ≥ 20 mm de pluie annoncés sur 3 jours → « Pas de pâturage : sol détrempé » ;
   - paddock sans herbe → pas de conseil d'herbe.
6. **Conseil du jour** (remplace « Stabl AI conseille ») : la parcelle à quitter en premier et la parcelle prête. **Le 17 novembre** : « Fin de saison : l'herbe ne repousse presque plus. Repère IFCE : laisser les prairies au repos 2 à 3 mois et sortir les chevaux sur une parcelle sacrifiée ou un paddock stabilisé (ici : Paddock d'hiver) ».
7. Le bouton « Mettre au repos » prend la durée de repos de la saison (hiver : 75 jours, donc jusqu'au 31 janvier).

**Sources (avec liens)** :
- IFCE, poster Equi-pâture, 2017 : https://www.ifce.fr/wp-content/uploads/2017/06/REC_EQUI-PATURE-posters.pdf
- IFCE, webconférence « Planifier la conduite de pâturage sur mes parcelles », 2019 : https://www.ifce.fr/wp-content/uploads/2019/05/Planifier_la_conduite_de_paturage_sur_mes_parcelles_23.pdf
- IFCE, « Le cheval à l'herbe, 10 bonnes pratiques », 2016 : https://www.ifce.fr/wp-content/uploads/2017/07/IFCE-Brochure_CHEVAL-A-LHERBE_Equi-pature_VF.pdf

Mention : « Repères indicatifs, à adapter à votre sol, votre climat et vos chevaux. »

**Où mettre le bouton `P.how.btn('rotation-pres')`** : en-tête de la carte « Rotation et herbe » ; feuille « Modifier le pré » (hauteur d'herbe, sol) ; bandeau d'un pré à quitter dans l'écran employé « Sorties au pré » ; réponse de l'assistant sur les prés (ligne ~956) ; suggestion météo « Prés détrempés » (47-meteo.js).

## 2. Hauteurs des épreuves de concours

**Ce qui est sûr** : règlement CSO FFE 2027, art. 4.1 « Amateur 3 (100 cm) », « Amateur 1 (115 cm) » ; art. 2.3 « Pro 3 Grand Prix 125 cm », « Pro 2 Grand Prix 130 cm et 135 cm » ; art. 2.1 : l'organisateur peut ajouter 5 cm ; la hauteur qui fait foi est celle du programme du concours sur FFE Compet. Le tableau officiel (art. 6.3) n'a pas pu être lu. Le reste vient d'une source secondaire (cheval-partage.net, avril 2025).

**Tableau corrigé proposé** (`P.how.def('cotes-cso', …)`, intitulé « Hauteurs des épreuves », modifiable) :

| Niveau | Hauteur repère |
|---|---|
| Poney A2 / A1 / A Élite | 40 / 50 / 60 cm |
| Poney 4 / 3 / 2 / 1 / Élite | 60 / 70 / 80 / 90 / 100 cm |
| Club 4 / 3 / 2 / 1 / Élite | 65 / 75 / 85 / 95 / 105 cm |
| Amateur 3 / 2 / 1 / Élite | 100 / 105 / 115 / 120 cm |
| Pro 3 / 2 / 1 | 125 / 130 / 140 cm |

Phrase : « La hauteur qui fait foi est celle du programme du concours sur FFE Compet ; l'organisateur peut l'augmenter de 5 cm. Source : règlement CSO FFE » (https://www.ffe.com/system/files/disciplines/reglement-cso-2027-applicable-au-01-09-2026-avec-rectificatif-au-04-01-2027.pdf).

À faire dans le code : une fonction unique (ex. `P.cso.label('Club 2')` → « Club 2 · 85 cm ») qui lit ce tableau ; plus aucune hauteur tapée à la main ; en démo, réécrire au chargement les libellés de `D.entries` et `D.facts.leaRambouillet.classe` à partir du tableau (pas pour un vrai club, dont le libellé peut porter la vraie hauteur du programme).

**Endroits faux** :

| Fichier · ligne | Écran | Affiché | Correct |
|---|---|---|---|
| core/data.js 149-153 (`D.entries`, concours k1) | Compétitions, Engagements ; Concours (adhérent) | Club 2 · 95 ; Club 1 · 105 ; Club 3 · 85 ; Club Élite · 115 ; Poney 2 · 85 ; Poney 1 · 95 | 85 ; 95 ; 75 ; 105 ; 80 ; 90 |
| core/data.js 254 (`D.facts.leaRambouillet.classe`) | Coach · Concours ; Adhérent · Concours (« Épreuve 7 ») | Club Élite · 115 cm | 105 cm |
| 70 · 398 (`D.entriesMore`, k5 Chantilly) | Compétitions, Résultats | Léa : « Amateur 2 Grand Prix · 115 cm » | Faux deux fois : Amateur 2 = 105, et Léa est Club Élite alors que le concours est « Club Élite et Amateur 3 ». Mettre « Club Élite Grand Prix · 105 cm » |
| 70 · 399-401 (k5) | idem | 3 cavaliers en « Amateur 2 · 110 cm » | hors niveau du concours : « Amateur 3 · 100 cm » |
| 70 · 832 (feuille « Engager un cavalier ») | Compétitions | Club 2 · 95 cm ; Club 1 · 105 cm | 85 ; 95 |
| 70 · 1594 (coach, Rambouillet) | Coach · Concours | Poney 1 · 95 cm ; Club Élite · 115 cm | 90 ; 105 |
| 70 · 1598 (coach, Fontainebleau) | Coach · Concours | « Amateur 1 Grand Prix · 125 cm » ; Léa « Amateur 2 · 115 cm » | Amateur 1 · 115 cm (+5 possible) ; Léa n'est pas Amateur : la remplacer par Filou (Amateur 3 · 100 cm) |
| 70 · 1600 (coach, Chantilly) | Coach · Concours | Amateur 2 Grand Prix · 115 ; Amateur 2 · 110 (×2) | Club Élite Grand Prix · 105 ; Amateur 3 · 100 |
| 70 · 1223 (journal de Léa) | Coach · Élèves | « 3e du Grand Prix à 115 cm » | « 3e du Grand Prix Club Élite (105 cm) » |
| 70 · 855-862 (`D.coachStudents`, hauteurs travaillées) | Coach · Élèves | Léa (Club Élite) jusqu'à 115 ; Camille « Grand Prix 125 » en Amateur 1 | Léa 95→105 ; Camille « Grand Prix Amateur 1 », 110→120 ; Filou « régularité sur 100 cm » |
| 70 · 404 (concours à domicile, **Hunter**) | Compétitions, Épreuves | Club 4 · 65 … Club 1 · 95 | Bonnes valeurs CSO, mais c'est un Hunter : vérifier le règlement Hunter, sinon ne pas afficher de hauteur |
| 70 · 733 (chrono) | Compétitions, Chronométrage | Club 2 · 85 cm | juste, mais à lire dans le tableau |
| **80-adherent.js · 1050** (`D.adhResults`) | Adhérent · Concours, palmarès | Chantilly « Amateur 2 · 110 cm », 3e sur 28 | Amateur 2 = 105, Léa n'est pas Amateur, et 70 dit « 3e sur 52 » : à aligner (Club Élite Grand Prix · 105, 3e sur 52) |
| **80 · 1051-1052** | idem | Club Élite · 115 cm (×2) | 105 cm |
| **80 · 1053-1054** | idem | Club 1 · 105 cm (×2) | 95 cm |
| **80 · 1056** (`engageSheet`, CSO) | Adhérent · S'engager | Club 1 · 105 ; Club Élite · 115 | 95 ; 105 (Hunter 85 / 95 : à vérifier) |
| **80 · 35** (valeur de secours de `RB`) | Adhérent · Concours | Club Élite · 115 cm | 105 cm |

## 3. Météo (gérant · Météo) : vraie, mais seuils non expliqués

Les prévisions Open-Meteo sont réelles (à garder). Les conseils viennent de seuils écrits en dur sans bouton : pluie ≥ 0,4 mm/h probable à 50 %, rafales 55 km/h (reprise) et 60 km/h (prés), sol gelé ≤ −2 °C, gel de nuit ≤ 0 °C, chaleur ≥ 30 °C, 20 mm sur 3 jours = « prés détrempés ». À faire : `P.how.def('meteo-seuils')` avec ces valeurs modifiables, source Open-Meteo (https://open-meteo.com/), mention « seuils proposés par Stabl, à adapter ; prévisions sans garantie ». La suggestion « Prés détrempés » doit aussi porter le bouton `rotation-pres` et utiliser le réglage de sol des prés.

## 4. Certificats d'engagement (46-certificats.js) : correct

Rien de faux. Le texte de loi est cité (code rural L. 211-10-1, D. 214-37-1, instruction DGAL 2023-284). Le message part de la messagerie du gérant (mailto). On pourrait ajouter des liens Légifrance vers les articles.

## 5. Petites phrases à corriger

| Fichier · ligne | Écran | Affiché | À faire |
|---|---|---|---|
| 70 · 592 | Envoyer les engagements | « Stabl a déjà vérifié que chaque licence autorise la compétition » | Faux, pas de lien FFE : « Vérifiez sur FFE Compet que la licence autorise la compétition » |
| 70 · 683 | Qui emmène qui | « Stabl a vérifié le certificat de transport… » | « Certificat de transport enregistré dans la fiche de Thomas, valable jusqu'en 2029 » |
| 70 · 755 (`importSheet`) | Compétitions, « Importer le calendrier » | « Stabl y a trouvé 4 concours… » (rien n'est lu) | « Bientôt », et garder « Ajouter un concours » à la main + lien FFE Compet |
| 45 · 238 | Prés | toast « l'équipe la voit sur son téléphone » | « l'équipe la voit dans ses sorties au pré » (dans l'appli, pas d'alerte) |
| 45 · 213 | Prés | « Stabl AI conseille » | « Conseil » (c'est une règle) |

---

# Partie 2 · À créer (n'existe pas vraiment, à retirer ou marquer « Bientôt »)

| Élément | Fichier · ligne | Écran | Ce qui est affiché | Pourquoi c'est faux | Ce qu'il faut faire |
|---|---|---|---|---|---|
| Fiche cheval remplie par l'IFCE | 70 · 1693-1694 | Coach · Profil, « Ajouter un cheval » | « Stabl remplit la fiche depuis le fichier de l'IFCE », « Trouvé dans le fichier SIRE » | Pas de liaison IFCE / SIRE | Saisie manuelle (nom, SIRE, puce, race, robe, naissance) + lien « Voir sa fiche sur infochevaux.ifce.fr » |
| Import des résultats FFE | 70 · 625-660, 777, 807 | Compétitions, concours terminé | Feuille « Importer les résultats FFE », « Résultats officiels importés de FFE Compet », rapprochement par licence et SIRE | La feuille fait semblant de lire un fichier (aucun fichier lu) | Saisie des résultats par le club ; import de fichier « Bientôt » (`P.soonBox`) |
| Import des engagés | 70 · 810, `engimp` | Compétitions, concours à domicile | « 22 engagés importés du fichier FFE Compet » | Rien n'est importé | Bouton « Bientôt » ; saisie ou copier-coller de la liste |
| Liste de départ importée | 70 · 1623, `imp` 1636 | Coach · Concours | « Importez le fichier de FFE Compet et votre journée se construit toute seule », « N de vos cavaliers retrouvés » | Le fichier n'est pas analysé, seules les lignes sont comptées | Saisie de l'heure de passage de chaque cavalier ; import « Bientôt » |
| SMS | 70 · 1750 | Coach · Profil, réglages | « Recevoir aussi les alertes par SMS » | Pas de SMS | Retirer, ou « Bientôt » sans interrupteur actif |
| SMS | 45 · 121 | Feuille « Sans réseau » | « E-mails et SMS aux familles » | Pas de SMS | « E-mails aux familles » |
| SMS (code) | 70 · 1722 | Coach · Profil | « Code 4 8 1 2 reçu au 06 … et vérifié » | Pas de SMS | Vérification par e-mail ou retirer |
| Notification push (propriétaire) | 45 · 364, 367 | Adhérent · Au pré | Interrupteur « Me prévenir à chaque sortie : une notification… » | Pas de push | `P.soon()` à la place de l'interrupteur (ou e-mail si ça marche) |
| Pense-bête employé (« rentrer Caramel à 16 h 30 ») | 45 · emp-pres | Employé · Sorties au pré | La rentrée apparaît dans « Rentrer X maintenant » à l'heure dite | Ça marche **dans l'appli ouverte** ; pas d'alerte sur le téléphone fermé | Dire : « la rentrée s'affiche ici à l'heure prévue ; l'alerte sur le téléphone arrive bientôt » + `P.soon()` |
| Itinéraire sur le téléphone | 70 · 757 (`gps`) | Qui emmène qui | « Itinéraire envoyé sur le téléphone de Thomas » | Pas de push | « Itinéraire envoyé par e-mail à Thomas » (ou lien Maps) |
| « Chacun coche depuis son téléphone » | 70 · matériel | Compétitions, Matériel | Liste partagée en direct | À vérifier : si c'est synchronisé par l'appli, garder | Garder si la synchro marche, sinon « Bientôt » |
| Concours affichés à un club sans concours | 70 (competitions, coach-concours), 45 | Menus | Écrans concours visibles | Le profil « Petit centre » coupe déjà `competitions`, mais pas le reste | Masquer tout bloc concours si `!P.feat('compet')` |
| Capteurs, rythme cardiaque | mes 4 fichiers | — | Rien trouvé (les abreuvoirs « automatiques » sont un type d'abreuvoir saisi, pas un capteur) | — | Rien à faire ici |
| Liaison FFE (engagements) | 70 · 588 | Envoyer les engagements | Texte déjà honnête : « FFE Compet n'ouvre pas d'accès direct… », copier les numéros | Correct | Garder ; seulement corriger la phrase « Stabl a déjà vérifié » (partie 1, §5) |


---

# Fait (01/12/2026)

| Point | Fait |
|---|---|
| 1. Rotation des prés | Règle IFCE appliquée dans `P.how.def('rotation-pres')` : 9 valeurs UGB (poney, selle, trait ; adulte, suitée, poulain), surface par saison, entrée 10 cm, sortie 5 cm (+1 cm sol humide), séjour 7 j, repos 21/35/75 j, pluie max 20 mm sur 3 j, saison forçable ; 3 sources IFCE avec liens ; mention « repères indicatifs ». Pré : type (prairie / paddock sans herbe), sol (portant / humide), hauteur relevée par le club avec sa date. Carte « Rotation et herbe » refaite : saison, conseil de saison (17 novembre : repos d'hiver, bouton « Mettre ces 3 prés au repos jusqu'au 31 janv. »), par pré jauge de hauteur avec seuils, charge en UGB et barre par rapport à la surface conseillée, conseil en clair. « Stabl AI conseille » et « Proposer avec Stabl AI » renommés (ce sont des règles). Bouton « Comment c'est calculé » : carte, feuille du pré, écran employé (pré à quitter), assistant, suggestion météo « prés détrempés ». `P.pastureAdvice(id)` exposé. |
| 2. Hauteurs | Tableau unique `P.how.def('cotes-cso')` « Hauteurs des épreuves », modifiable, phrase FFE Compet + 5 cm, lien vers le règlement. Global : `P.cotesCSO` (niveau → cm, suit les réglages), `P.coteCSO('Club 2')` → « 85 cm », `P.csoLabel(texte, discipline)`, `P.niveauCSO(texte)`. Tous les libellés d'épreuves de 70 passent par le tableau. `core/data.js` : hauteurs de Rambouillet corrigées, `D.facts.leaRambouillet.classe` = « Club Élite · 105 cm », nouvelle source unique `D.facts.leaResults` (Chantilly : Club Élite Grand Prix, 3e sur 52). Chantilly et Fontainebleau cohérents avec les niveaux, hauteurs travaillées des élèves corrigées. Hunter : nom de l'épreuve seul, sans hauteur. 80-adherent.js : non touché, à aligner sur `D.facts.leaResults` et `P.csoLabel`. |
| 3. Météo | `P.how.def('meteo-seuils')` : pluie, probabilité, rafales (reprise, prés), sol gelé, gel de nuit, chaleur, prés détrempés ; bouton dans la carte Suggestions, « Pourquoi » sur chaque suggestion, « Régler les seuils » en bas. Open-Meteo gardé. |
| 4. Certificats | Rien à changer. |
| 5. Phrases | Licence « vérifiée » par Stabl, certificat de transport, itinéraire (e-mail), horaires (e-mail), matériel, buvette, portail : corrigés. |
| FFE | Engagements : saisie assistée inchangée, phrase honnête. Résultats : saisie par le club qui marche (rang, sur, points), import du fichier « Bientôt ». Calendrier, engagés, listes de départ : boutons gardés avec « Bientôt », feuille explicative + lien FFE Compet. |
| IFCE | Fiche cheval de la coach : saisie (nom, SIRE contrôlé, puce, race, robe, année), lien infochevaux.ifce.fr, bouton « Vérifier auprès de l'IFCE » avec « Bientôt ». |
| SMS, notifications | Réglage SMS coach et code SMS de l'IBAN : « Bientôt ». Réglages par e-mail. Notification de sortie au pré du propriétaire : « Bientôt ». Pense-bête employé : la rentrée s'affiche dans l'appli à l'heure dite, alerte téléphone « Bientôt ». « SMS aux familles (bientôt) » dans la feuille Sans réseau. Pièces de la coach : « déposées », vérification auprès des organismes « Bientôt ». |
| Concours masqués | `competitions` et `coach-concours` cachés du menu si `!P.feat('compet')` (profil Petit centre), message « Concours non activés » si on y arrive par un lien. |
| Pages qui bougent | Trouvé sur téléphone : 8 écrans plus larges que la fenêtre (jusqu'à 1 132 px pour 390), invisibles pour check.js (Sorties au pré, Prés, Annonce, Cours, Météo, Coachs, Compétitions, Revenus et Concours du coach). Corrigé : `contain:inline-size` sur la vue de mes écrans, en-tête des Compétitions qui passe à la ligne. Contrôle : largeur de la vue = largeur de la fenêtre sur les 18 écrans, aux 3 tailles. |

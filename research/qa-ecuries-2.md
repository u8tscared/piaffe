# Recette « 7 écuries » (qa-ecuries-2), 2 décembre 2026

Sept structures réelles jouées de bout en bout dans le navigateur (Playwright), une inscription chacune, sur l'appli
locale (`wrangler dev`, e-mails lus dans `email_outbox`). Chaque robot vérifie en base ce que l'écran affirme, recharge
la page et repasse par les autres écrans. Robots : `app/api/scripts/qa-ecuries-2/` (`s1.mjs` à `s7.mjs`, `lib.mjs`,
`parcours.mjs`).

| Structure | Dernier passage | Ce qui casse encore |
|---|---|---|
| S1 Centre multi-activités (pensions + école) | 103 OK / 1 KO | pas de forfait trimestriel |
| S2 Écurie de dressage (propriétaires, demi-pension) | 29 OK / 0 KO | demi-pension et partage de frais non reliés (voir plus bas) |
| S3 Petit centre familial, gérante de 60 ans, téléphone 390 px | 40 OK / 0 KO | – |
| S4 Club venant de Kavalog (CSV, Excel, passerelle /migration) | 26 OK / 0 KO | doublons entre les deux voies d'import |
| S5 Deux sites en formule Domaine | 21 OK / 0 KO | « 3 sites » et « rôles sur mesure » non tenus |
| S6 Pony-games et stages de vacances | 19 OK / 4 KO | stages invisibles pour les familles, pas d'acompte ni de liste d'attente réels |
| S7 Pension au pré (prés, rotation, foin, stocks) | 27 OK / 0 KO | – |

## Ce qui marche (vérifié en base et après rechargement)

- Inscription, onboarding complet, comptable invité dès l'onboarding.
- Chevaux avec vraie photo (R2, webp), adhérents, familles.
- Invitations employé, coach, cavalier, propriétaire et comptable : lien reçu, espace propre, tous les écrans ouverts
  sans erreur ni NaN (84 à 86 écrans gérant, 11 écrans soigneur).
- Planning et réservation par le cavalier.
- Factures :
  - catégorie de TVA par ligne (5,5 % sur la carte, 0 % sur la licence) ;
  - PDF Factur-X d'environ 65 Ko, envoi par e-mail ;
  - encaissement partiel puis total, relance, avoir partiel ;
  - filtre « À encaisser » ;
  - brouillons de pension par « Facturer le mois ».
- Contrats : pension et demi-pension, signature au doigt depuis l'espace adhérent.
- Export ZIP complet, rapports justes après rechargement.
- Au téléphone (390 px) :
  - aucun des 84 écrans gérant ne déborde ;
  - la Facturation se trouve par « Tous les écrans » ;
  - facture, encaissement en espèces et impayés se font depuis le téléphone.
- Kavalog :
  - CSV : essai à blanc, puis import pour de bon ;
  - Excel (chevaux et propriétaires) ;
  - passerelle avec les 6 exports réels, essai puis confirmation. Totaux identiques à Kavalog : 180 cavaliers,
    45 chevaux, 665 factures, 402 085 € avoirs déduits, 19 630 € de reste dû (affiché aussi dans Facturation),
    898 règlements rattachés aux factures. L'export « retour vers Kavalog » fonctionne.
- Deux sites :
  - données isolées entre les sites ;
  - un employé du site B ne peut pas basculer sur le site A (403) et n'a pas accès aux factures (403) ;
  - le sélecteur de club ramène bien au site A.
- Prés : création d'un pré, plan de rotation proposé, sorties côté soigneur, « Au pré » côté propriétaire, stock de
  foin, tâches d'entretien, pension pré facturée.

## Bugs corrigés

Applis `app/web/live` et `demo/modules`, reconstruites. Tests serveur : `app/api/test/qa-ecuries-2.test.ts`.

### Factures

1. **Avoir impossible.** Le bouton « Établir un avoir » envoyait `{}` et le serveur répondait 400 (« Indiquez le
   motif »).
   - Correction : un petit formulaire demande le motif et le montant (partiel possible).
   - Fichier : `app/web/live/70-screens.js:317`.
2. **Relance sans bouton.** La route serveur existait, mais aucun bouton ne l'appelait.
   - Correction : bouton « Relancer » sur la fiche facture.
   - Fichier : `app/web/live/70-screens.js:305`.
3. **Catégorie de TVA cachée.** Le choix était masqué dans le formulaire de facture (`display:none` en conteneur
   étroit), donc toutes les lignes partaient en « cours » (5,5 %), y compris la licence, la pension et le matériel.
   - Fichiers : `app/web/live/lv.css:232`, catégories ajoutées dans `70-screens.js`.
4. **Avoirs ajoutés au chiffre d'affaires** au lieu d'en être déduits.
   - Fichier : `app/web/live/20-data.js:106`.
5. **SIREN manquant sans issue.** Avec un SIREN manquant, l'émission échouait sans solution. Le brouillon était créé à
   chaque nouvel essai.
   - Correction : un bouton « Renseigner le SIREN » mène aux réglages, et le nouvel essai reprend le même brouillon
     (PATCH) au lieu d'en recréer un.
   - Fichier : `app/web/live/70-screens.js:49` et `:290`.

### Réglages et inscription

6. **Identité du club non enregistrée.** Dans Réglages › Identité du club, « Enregistrer » ne faisait qu'afficher un
   message : on ne pouvait donc pas ajouter le SIRET après l'inscription. Les champs affichaient aussi « undefined ».
   - Correction : les champs sont réellement enregistrés (adresse découpée en rue, code postal et ville).
   - Fichiers : `demo/modules/95-plateforme.js:1860` et `:2039`, `app/web/live/99-boot.js:114`.
7. **Durée d'essai fausse.** La page d'inscription et le plan d'onboarding annonçaient « Trente jours d'essai », alors
   que `TRIAL_DAYS` vaut 14 (l'écran Abonnement affiche bien 14).
   - Fichiers : `app/web/live/50-auth.js:96`, `app/api/src/onboarding/plan.ts:300`.

### Import et passerelle Kavalog

8. **Excel refusé à l'import.** L'écran Importer promettait Excel mais n'acceptait que les CSV.
   - Correction : `.xlsx`, `.xls` et `.ods` passent par `/api/v1/import/fichier`, avec aperçu par type.
   - Fichier : `app/web/live/70-screens.js:223`.
9. **Impasse après l'essai à blanc.** Il n'y avait plus de bouton pour importer, et rechoisir le même fichier ne
   déclenchait rien.
   - Correction : avertissements détaillés et bouton « Importer pour de bon ».
   - Fichier : `app/web/live/70-screens.js:217` et `:231`.

### Contrats

10. **Nom d'un autre club dans les contrats.** Tous les contrats portaient « Écurie des Tilleuls » (en-tête et
    articles), quel que soit le club. Le ticket Z de caisse aussi.
    - Correction : les contrats et le ticket Z portent le vrai nom du club ; « n° SIRE undefined » devient
      « à compléter ».
    - Fichier : `demo/modules/50-club.js:1307`.
11. **Contrat « signé » trop tôt.** Un contrat passait « signé » dès que l'adhérent signait, même quand le
    propriétaire et le club devaient signer aussi (demi-pension).
    - Correction : les signataires sont fixés à la création, et le propriétaire voit le contrat dans son espace.
    - Fichier : `demo/modules/50-club.js:1384`.
12. **Numéros et identifiants de contrat.**
    - Avant : le numéro était factice (`CT-2026-0141`) et les identifiants pouvaient entrer en collision
      (écrasement de fiches). Concerne aussi les adhérents.
    - Correction : numéro réel `CT-<année>-<n°>` et identifiants `PL.uid`.
    - Fichiers : `demo/modules/50-club.js`, `20-planning.js`, `40-ecurie.js`, `70-coach-compet.js`.

### Adhérents et messagerie

13. **Données inventées sur les fiches adhérents.** Assiduité de 90 %, date de naissance, ville, chevaux, et un payeur
    « Stéphane Durand » pour les mineurs. Le payeur saisi est maintenant gardé.
    - Fichier : `demo/modules/50-club.js` (`X()`, assistant).
14. **« Première facture » annoncée mais jamais créée.** L'assistant d'inscription l'annonçait sans la créer.
    - Correction : un brouillon est réellement préparé.
    - Fichier : `demo/modules/50-club.js:591`.
15. **Messages du gérant perdus.** Les messages des adhérents et de l'équipe n'arrivaient pas dans Communication côté
    gérant, et ses réponses ne repartaient pas.
    - Correction : pont `TH()`.
    - Fichier : `demo/modules/20-planning.js:1363`.

### Stages, chevaux et entretien

16. **Stage jamais créé.** « Créer un stage » › « Créer et publier » n'enregistrait rien. Après rechargement, l'écran
    Boutique s'affichait vide, car l'erreur de rendu (moniteur absent) était masquée par l'état vide.
    - Fichiers : `demo/modules/50-club.js:1515` et `:1570`.
17. **Poids factice.** La tuile « Poids et état » affichait 550 kg comme s'il avait été pesé.
    - Fichier : `demo/modules/30-chevaux.js:1178`.
18. **Tâche d'entretien perdue.** Une tâche créée, terminée ou supprimée n'était pas enregistrée (copie locale de
    `D.tasks`).
    - Fichier : `demo/modules/40-ecurie.js:1111`.
19. **Météo factice.** « Pluie jeudi et vendredi, hersage samedi matin » s'affichait dans Entretien pour tous les clubs.
    - Fichier : `demo/modules/40-ecurie.js:1347`.

## Bugs ou manques non corrigés, à signaler

### Pédagogie, adhérents et facturation

- **Forfait trimestriel (S1)** : aucun forfait trimestriel. Réglages › Tarifs affiche une grille par âge (290, 540,
  680 €) qui ne correspond pas aux forfaits (720 €).
- **Ajout de cheval** : le bouton « Ajouter un cheval » de l'en-tête ouvre une recherche SIRE / puce, et non le
  formulaire rapide.
- **Tuile « Impayés » des Adhérents** : elle ne compte que les factures en retard, donc elle affiche 0 € alors qu'une
  facture de 160 € est à encaisser.
- **Rapports** : ils ne se mettent à jour qu'après rechargement.
- **Paiement en 10 fois** : « Payable en 10 prélèvements à partir du 5 décembre » a un mois écrit en dur. Le
  prélèvement SEPA n'est pas réel sans Stripe (hors périmètre : `billing`).
- **Années en dur** : les numéros de devis (`D-2026-00…`) et `F-2026-` dans `60-argent.js`.
- **Valeurs par défaut d'un cheval créé** : 550 kg, 1,65 m, hongre.

### Communication

- Messages factices « Appel lancé » ; les canaux SMS et WhatsApp ne sont pas branchés.

### Demi-pension et partage des frais (S2)

- Un contrat de demi-pension signé n'apparaît ni dans Pensions (« 0 demi-pension en cours ») ni dans l'espace
  demi-pension du cavalier (« Aucune demi-pension proposée »).
- Pas de partage des frais entre propriétaire et demi-pensionnaire depuis Pensions. Le seul copropriétaire « au
  prorata » existe dans la fiche adhérent.
- Libellé « Gérante, pour le club » quel que soit le gérant.

### Stages (S6)

- Les stages créés par le gérant (`camps`) n'apparaissent pas chez les familles. Les écrans « Boutique » et
  « Réserver » de l'adhérent lisent `adhStages`.
- L'acompte de 30 % et la liste d'attente sont seulement écrits dans les textes. Les inscrits d'un stage sont tirés au
  hasard dans les adhérents (`campList`, sans effet tant que `taken` vaut 0).
- « Inscrire un cavalier » n'est pas accessible depuis la fiche d'un stage vide.
- « Adresse de votre portail : tilleuls.stablapp.fr » et « Bienvenue aux Tilleuls » restent factices dans Réglages
  en production.

### Import Kavalog (S4)

- Importer d'abord l'Excel des chevaux par l'écran Importer, puis tout passer par la passerelle, crée environ 15
  propriétaires en double : les identifiants externes `csv:` et `kavalog:` ne se rapprochent pas, et la plupart de ces
  propriétaires n'ont pas d'e-mail.
- Choisir un mode (« Tout transférer » ou « Juste récupérer ») est obligatoire avant « Importer dans Stabl », mais le
  bouton grisé ne dit pas pourquoi.

### Formule Domaine (S5)

- « 3 sites » : un second site est un club entièrement séparé, avec son propre essai et son propre abonnement. Aucune
  vue consolidée.
- « Rôles sur mesure » : Réglages › Rôles et permissions est une maquette. `RIGHTS` reste local et n'est ni
  enregistré ni appliqué côté serveur, et « Créer un rôle » n'enregistre rien. Les vrais rôles sont fixes
  (gérant, salarié, coach, adhérent, comptable).
- Le bouton « Créer un autre club » n'est pas dans le DOM au démarrage : il n'apparaît qu'en ouvrant le menu du compte.

### Hors connexion

- `/api/onboarding/siret` répond 502 sans réseau (recherche d'entreprise).

### Qualité du code

- Une erreur de rendu d'écran s'affiche comme un écran « vide » sans trace hors `PL.debug` (voir le bug 16). Cela
  masque des pannes.

### Robots

- `app/api/scripts/parcours-qa.mjs` est périmé : il ne coche pas la case CGU, devenue obligatoire.
- Pendant la recette, j'ai écrasé par erreur un `scratchpad/qa/lib.mjs` utilisé par un autre agent. J'ai déplacé mon
  fichier dans `qe2/` et laissé `qa/LISEZMOI-lib-ecrasee.txt`. Si un autre robot échoue sur `lib.mjs`, c'est à
  restaurer de son côté.

## Tests

- `app/api/test/qa-ecuries-2.test.ts` (5 tests) :
  - SIREN saisi après coup, puis reprise du même brouillon et émission sans doublon ;
  - SIRET invalide refusé ;
  - avoir sans motif refusé, avoir partiel accepté ;
  - relance manuelle ;
  - stage `camps` enregistré et relu au démarrage.
- `npx vitest run` : 43 fichiers, 421 tests au vert. Un test du robot distant (`robot.test.ts`, screencast) a échoué
  une fois pendant que plusieurs navigateurs tournaient en parallèle ; il passe en relance seul.

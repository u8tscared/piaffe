# QA « écuries » n° 1 : sept structures jouées dans l'appli réelle

Branche `qa-ecuries-1`, décembre 2026. Appli réelle lancée en local (`wrangler dev`, port 8793, D1 et R2 locaux, e-mails en mode journal),
pilotée dans Chromium par Playwright. Chaque structure a son propre compte gérant, créé depuis l'écran d'inscription.

Les robots sont dans le dépôt, on peut les relancer :

```
cd app/api
node scripts/qa-ecuries.mjs --url=http://localhost:8793 [--only=poney,cso] [--out=r.json] [--shots=dossier]
node scripts/qa-boutons.mjs --url=http://localhost:8793 [--kind=centre] [--w=1440|390] [--out=b.json]
```

- `scripts/qa-lib.mjs` : outils communs (inscription, onboarding, formulaires, invitations, lecture de la base locale,
  relevé des erreurs console, des réponses 5xx, des exceptions et des textes « NaN / undefined / [object Object] »).
- `scripts/qa-ecuries.mjs` : le parcours complet, structure par structure (liste ci-dessous), avec vérification en base
  après chaque action (pas seulement à l'écran).
- `scripts/qa-boutons.mjs` : ouvre chaque écran du gérant et touche chaque bouton visible un par un ; relève les
  exceptions, les erreurs et les boutons qui ne font rien.

En local, `wrangler dev` impose `cf-connecting-ip = 127.0.0.1` : la limite de 10 inscriptions par heure et par adresse
bloque dès la 4e structure. `qa-lib.mjs` remet donc à zéro les compteurs `signup:ip` et `login:ip` de la base **locale**
avant chaque inscription (rien n'est changé côté serveur).

## Ce que le robot fait pour chaque structure

1. Inscription (case des CGU comprise), puis onboarding complet, piloté étape par étape (`data-step`) : type de structure,
   nom, tailles, activités, disciplines, outils, finances, notifications « plus tard ». Vérifié en base : type,
   adresse, régime de TVA.
2. Réglages › Identité : envoi d'un vrai logo PNG, SIRET, téléphone, e-mail. Vérifié en base : `clubs.logo_key`,
   fichier dans R2, SIRET, adresse structurée intacte.
3. Chevaux créés par le formulaire, puis une vraie photo envoyée depuis la fiche. Vérifié : ligne `media`, photo
   relue en 200, reliée à la fiche.
4. Adhérents et familles par l'assistant du module (parent payeur, enfants), plus une cavalière (Léa).
5. Moniteur, reprise, soins (véto, maréchal, vermifuge).
6. Factures :
   - trois factures encaissées (chèque, espèces, virement) ;
   - PDF téléchargé ;
   - une facture impayée relancée par e-mail (`email_outbox`) ;
   - une facture à un client qui n'est pas adhérent : particulier de passage, ou entreprise avec SIREN pour le grand
     centre et l'écurie CSO.
7. Selon la structure :
   - pensions facturées, avec la nature de ligne « pension » ;
   - élevage : jument, saillie, naissance, fiche du poulain reliée à sa mère, mise en vente ;
   - concours : engagement d'un cavalier, facturation des frais.
8. Contrats, communication.
9. Invitations d'un employé, d'un moniteur et d'une cavalière. Le lien est pris dans l'e-mail, chacun crée son mot
   de passe et arrive dans son espace (390 px).
10. Côté cavalière :
    - réservation d'une reprise, que le gérant voit sans recharger ;
    - ses factures ;
    - son cheval (propriétaire) ;
    - **messagerie** : elle écrit, le gérant voit le fil dans Communication et répond, elle lit la réponse.
11. Export complet (ZIP), import CSV, rechargement (tout est relu depuis la base), affichage à 390 px sans débordement.

## Résultat par structure (dernière série complète)

Dernière série, après toutes les corrections : **447 vérifications réussies, 0 problème**. Par structure : poney 65,
pension 67, grand centre 60, CSO 73, élevage 64, tourisme 59, moniteur indépendant 59. Aucune erreur console, aucune
réponse 5xx, aucun texte cassé.

Avant les corrections, la même série relevait notamment :

- le logo impossible à envoyer ;
- le SIRET impossible à saisir, donc aucune facture ne pouvait être émise ;
- la messagerie à sens unique ;
- l'engagement en concours qui plantait, et des frais de concours jamais facturés ;
- l'absence de saillie et de naissance en élevage ;
- l'impossibilité de facturer un client de passage ou une entreprise ;
- l'exception à l'onboarding ;
- les fiches adhérents remplies de données inventées.

| Structure | Ce qui marche | Ce qui manque ou casse encore |
|---|---|---|
| 1. Poney-club associatif | Onboarding (TVA d'association exonérée), familles avec parent payeur, réservation par la cavalière, factures et relance, messagerie, export | Pas de vente de **cartes de séances** (10 leçons) ni de décompte. Pas de prélèvement SEPA (masqué en réel). La licence FFE n'est pas transmise (le texte qui le promettait est corrigé). |
| 2. Écurie de propriétaires | Pension facturée pour le mois depuis Pensions, ligne « pension » au bon taux. La propriétaire voit son cheval. | Les **suppléments** (pré, tonte, ferrure refacturée) ne sont pas proposés dans la facturation mensuelle. Les Réglages disent « la pension reste à 20 % », alors que le catalogue propose aussi 5,5 % (pension avec activité équestre) : à trancher. |
| 3. Grand centre | Onboarding avec 80 chevaux, SIRET, facture B2B avec SIREN (canal « b2b ») | Les Réglages des pistes et installations restent factices (« B01 à B46 », « Votre formule en inclut 60 »). L'import n'a été testé que sur 2 lignes CSV. « Générer la semaine type » reposait sur les moniteurs et les pistes de la démo (masqué en réel). |
| 4. Écurie de compétition CSO | Concours créé, cavalier engagé, frais refacturés en brouillons de facture (un par cavalier) | **Résultats** (classement, gains) impossibles à saisir en réel. Aucun véhicule (camion, van) à déclarer, donc pas de plan de transport. Pas de lien avec la FFE. |
| 5. Élevage | Jument, saillie (étalon, mode, calendrier des vaccins), naissance (fiche du poulain reliée à la mère), mise en vente (annonce enregistrée) | Pas de suivi des échographies ni de déclaration au SIRE. Page publique des annonces non vérifiée. Prix de 6 500 € pré-rempli dans l'annonce. |
| 6. Tourisme équestre | Facture à un client de passage (particulier) | **Aucune réservation de balade** pour un client sans compte (pas de page publique de réservation ni de paiement en ligne). |
| 7. Moniteur indépendant | Onboarding, élèves, factures | Dans l'espace coach, « Ajouter un cours » est codé en dur (« Mercredi 18 novembre », élèves d'exemple) : non corrigé. |

## Robot « tous les boutons » (centre équestre, 1440 px et 390 px)

Le robot ouvre 46 écrans du gérant et touche environ 370 boutons à 1440 px, 340 à 390 px.

Exceptions trouvées et corrigées :

- Planning et accueil : une reprise sans moniteur, ou confiée à un coach plutôt qu'à un salarié, faisait planter la
  fiche de la reprise, l'agenda des pistes (Coachs) et le générateur de semaine (`D.staffer(l.coach).first`).
- Boutique › Caisse : le panier d'exemple de la démo (p09, p11, p14) faisait planter la caisse d'un vrai club.
- Adhérents › Préparer la campagne : la campagne de réinscription plantait quand la cible était vide.
- Coachs : chiffres inventés, dont « NaN % du coaching », « Coaching encaissé en novembre », « 140 cours donnés »
  et « 4,85 / 600 avis vérifiés ».
- Concours :
  - tout concours créé était « organisé chez nous » (km 0), donc sans onglet Engagements ni Frais ;
  - un concours en déplacement plantait faute de camion (`D.vans[0]`) ;
  - l'écran plantait aussi sur un engagement sans coach.

Restent (non corrigés) :

- « Choisir Essentiel / Club / Domaine » (`lv-abonnement`) et « Activer avec Stripe » (`lv-paiements`) répondent 409
  en local, car Stripe n'est pas configuré. Le code Stripe est hors de mon périmètre : **signalé seulement**.
- « Copier » dans Connecteurs : le navigateur sans tête refuse le presse-papiers. Ce n'est pas un bug en usage
  réel, mais l'erreur n'est pas attrapée : aucun message n'apparaît si la copie échoue.
- 19 boutons ne changent rien de visible. Certains sont normaux avec un club vide (0 €), d'autres sont des boutons
  morts à revoir un par un :
  - « 12 mois » (accueil) ;
  - « Vermifuge non daté », « Ostéo non daté » (fiche cheval) ;
  - « Augmenter » (soins) ;
  - « Plan de rationnement » ;
  - « Démarrer le cours en direct » ;
  - « Impayés 0 € », « Pensions de décembre 0 € » ;
  - « Modèles » (contrats) ;
  - « Pass'Sport » (aides) ;
  - « Voir la page », « Cartes cadeaux » (cadeaux) ;
  - « Réserver » (aperçu du site) ;
  - « Discussion » (assistant) ;
  - « Claude » (connecteurs) ;
  - « Lancer la récupération » (import).

## Bugs corrigés (fichier:ligne)

Serveur :

- `app/api/src/onboarding/routes.ts:150` : l'appli réelle n'avait **aucun moyen d'envoyer le logo du club**. Ajout
  de `POST /api/onboarding/logo` et `DELETE /api/onboarding/logo` :
  - PNG ou JPEG vérifiés par leurs octets, 1 Mo au plus ;
  - l'ancien fichier est supprimé de R2 ;
  - chaque changement est audité.

  Tests : `app/api/test/club-logo.test.ts`.

Appli (couche live) :

- `app/web/live/20-data.js:51` : le logo du serveur est repris dans `D.club` (`logo_url`). L'adresse et le code postal
  sont séparés.
- `app/web/live/20-data.js:195` : `D.staffer` et `D.person` cherchent aussi parmi les coachs. Une reprise sans
  moniteur affiche « Moniteur à choisir » au lieu de planter.
- `app/web/live/99-boot.js:111` : `PL.saveClubLegal` écrasait l'adresse structurée du serveur par une adresse sur une
  seule ligne. Les erreurs remontent maintenant à l'écran.
- `app/web/live/70-screens.js:268` : facture à un **client qui n'est pas adhérent** (particulier de passage,
  entreprise, association ou collectivité, avec SIREN et adresse).
- `app/web/live/70-screens.js:307` : bouton « Relancer par e-mail » sur une facture impayée.
- `app/web/live/80-forms.js:29` : la fiche cheval demande le sexe (jument, hongre, entier) et le n° SIRE ou de puce.
- `app/web/live/80-forms.js:71` : un concours peut être « à l'extérieur » (avec la distance) ou « chez nous ».

Démo partagée (`demo/`). Le comportement de la vitrine ne change pas : toutes les corrections sont sous `P.real()`.

- `demo/core/engine.js:182` et `:306` : `P.isMobile` et `P.sheet` plantaient quand une fiche s'ouvrait pendant
  l'onboarding (bouton « Activer » des notifications).
- `demo/modules/95-plateforme.js` :
  - `:1857` Réglages › Identité était factice. Nom, adresse, SIRET, FFE, téléphone, e-mail et logo sont maintenant
    enregistrés ;
  - `:1879` Réglages › Tarifs : les forfaits se créent et se modifient pour de vrai ;
  - les autres rubriques disent qu'elles ne sont pas encore enregistrées, au lieu d'afficher « Enregistré ».
- `demo/modules/50-club.js` :
  - `:96` la fiche adhérent inventait la ville, la date de naissance, un payeur `@exemple.fr`, l'assiduité, la santé
    et les chevaux ;
  - `:614` le parent payeur saisi est gardé sur la fiche ;
  - `:1137` la facturation des pensions prend la bonne nature de ligne (taux de TVA du forfait de pension) ;
  - `:1496` caisse de la boutique ;
  - `:662` campagne de réinscription sans adhérent ;
  - contrats : liste complète des adhérents (avant : les 60 premiers) et identifiants uniques.
- `demo/modules/70-coach-compet.js` :
  - `:800` « Engager un cavalier » était codé en dur (m019, m044) et plantait ;
  - `:864` « Facturer les cavaliers » ne créait aucune facture ;
  - `:587`, `:680`, `:821` un concours en déplacement plantait sans véhicule ou sans coach ;
  - `:364` les statistiques des coachs étaient inventées ;
  - `:608` 20 € de coaching étaient ajoutés d'office.
- `demo/modules/30-chevaux.js:1237` et `:1242` : en élevage, « Noter la saillie » et « Déclarer la naissance »
  n'existaient pas. La naissance crée maintenant la fiche du poulain, reliée à sa mère.
- `demo/modules/20-planning.js` :
  - `:1343` et `:1362` : **la messagerie était coupée en deux**. La cavalière écrivait dans `D.threads`, le gérant
    lisait `D.comThreads`, donc il ne voyait jamais ses messages. La Communication du gérant lit maintenant les fils
    des adhérents et y répond, sans faux « Lu » ni heure « 09:41 » ;
  - `:479` le générateur de semaine type est masqué en réel ;
  - `:600` la fiche d'une reprise sans moniteur ne plante plus.
- Dans `demo/modules/20-planning.js`, `30-chevaux.js`, `40-ecurie.js` et `50-club.js`, les identifiants « m900+ »,
  « h… », « cp », « pn », « po » et « cam » étaient calculés en local : deux appareils pouvaient créer le même. Ils
  sont remplacés par `PL.uid`.

## Bugs vus, non corrigés

- `PATCH /api/onboarding/club` ignore `vat_number` : le n° de TVA intracommunautaire n'est jamais enregistré.
- Communication :
  - dans une conversation, les canaux SMS et WhatsApp, « Appeler » et « Joindre un fichier » ne font qu'afficher un
    message, sans effet en réel ;
  - la réponse du gérant n'arrive que dans l'appli de l'adhérent, sans e-mail de notification.
- Espace coach : « Ajouter un cours » est codé en dur (date, élèves).
- Aperçu des envois groupés : `{cheval}` est remplacé par « Quiétude », le cheval de la démo.
- Réglages des pistes, des installations, de la réservation et des notifications : écrans de la démo, rien n'est
  enregistré (le bouton le dit maintenant).
- Abonnement et paiements en ligne : 409 sans Stripe configuré (code Stripe : signalé seulement).
- Facture électronique : les factures B2B partent en canal `b2b` au statut `pending`, les B2C en `ereporting`. Rien
  n'a été vérifié au-delà (`invoicing/pa` et `einvoice.ts` sont hors de mon périmètre : signalé seulement).

## Fonctions manquantes importantes

1. **Cartes de séances** (10 leçons, carte de balades) : ni vente, ni décompte à la réservation. C'est le mode de
   paiement le plus courant en poney-club et en centre équestre.
2. **Réservation publique** pour un client de passage (balade, baptême, stage), avec paiement. Indispensable au
   tourisme équestre.
3. **Suppléments de pension** facturés avec la pension du mois (pré, tonte, maréchal refacturé, fournitures).
4. **Résultats de concours** et véhicules du club (plan de transport) en réel.
5. **Prélèvement SEPA** des forfaits et des pensions.
6. Élevage : échographies, déclaration de naissance au SIRE, suivi d'une vente jusqu'à la facture.
7. Messagerie : notification par e-mail ou push quand le club répond, pièces jointes.

## Tests

- `npx vitest run` dans `app/api` : 43 fichiers, 418 tests, tous verts. Dans une première série lancée pendant que les
  robots tournaient, `test/robot.test.ts` (capture d'écran CDP) a échoué une fois ; relancé seul, puis dans la série
  complète, il passe : c'est un test sensible à la charge de la machine, sans lien avec ces changements.
- Nouveau fichier : `app/api/test/club-logo.test.ts`. Il couvre l'envoi, le remplacement et la suppression du logo,
  ainsi que trois refus : un SVG, un fichier de plus de 1 Mo, une demande d'adhérent.

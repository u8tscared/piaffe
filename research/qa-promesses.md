# QA des promesses du site — décembre 2026

Branche `qa-promesses`. Les promesses sont tirées de `site/contenu.js` (FONCTIONS, PROFILS, STRUCTURES, FAQ, OFFRES, DETAIL), `site/src/landing.js` et `app/api/src/billing/plans.ts`. Chacune a été vérifiée dans le vrai logiciel lancé en local : `wrangler dev` sur le port 8796, un vrai club (`P.real()` vrai), pas la démo.

Verdicts : **Marche** · **À moitié** · **Factice** (l’écran fait semblant) · **Absent**.

## Outils de preuve (dans le dépôt)

| Script | Ce qu’il vérifie | Résultat |
|---|---|---|
| `app/api/scripts/qa-promesses.mjs [--clubs=20]` | Une à une, par l’API, les promesses côté serveur : factures, Factur-X, avoir, paiements, relances, FEC, ICS, API, MCP, limites, import, photos… Avec 20 clubs créés en parallèle. | 35/38. Les 3 échecs sont attendus : paiement carte (409 `connect_not_ready`, Stripe non configuré en local), push (`enabled:false`, pas de VAPID), webhooks sortants (absents). 20/20 clubs OK. |
| `app/api/scripts/qa-ecrans.mjs` | Ouvre chaque écran de chaque rôle (gérant, employé, coach, adhérent) dans un vrai club, invitations comprises. | Aucun écran en erreur, aucune donnée de démo (Tilleuls, faux noms) qui fuit. |
| `app/api/scripts/parcours-qa.mjs` | Parcours complet d’inscription et de premier usage (corrigé : cases CGU/CGV). | Passe. Seul échec : recherche SIRET en 502 (service externe). |
| `app/api/test/billing-limits.test.ts` | Limites Essentiel côté serveur. | 7/7. |

## Limites de la formule Essentiel (25 chevaux, 2 comptes)

| Chemin | Avant | Après |
|---|---|---|
| Ajout d’un cheval (`/api/records/batch`) | Refusé au 26e, `plan_limit`, message qui cite Club | Inchangé, OK |
| Import CSV de chevaux | **Contournement** : l’import créait sans limite | Coupé à 25, lignes en trop en erreur `plan_limit` (`app/api/src/import/engine.ts:216`) |
| Invitation d’un membre d’équipe | Refusée au-delà de 2, cavaliers non comptés | Inchangé, OK |
| Passer un adhérent en employé ou coach (PATCH rôle) | **Contournement** | Refusé, `plan_limit` (`app/api/src/auth/club.ts:233`) |
| Réactiver un compte d’équipe suspendu | **Contournement** | Refusé si la place est prise (même endroit) |
| Explication à l’écran | Erreur brute au moment de l’enregistrement | Fenêtre « Limite de la formule Essentiel » avant la saisie, avec un bouton « Voir les formules » (`app/web/live/80-forms.js:26-32`) |
| Pendant l’essai | Pas de limite (voulu) | Inchangé |

L’essai dure bien 14 jours côté serveur (`TRIAL_DAYS = 14`). Deux textes de l’appli disaient « trente jours » et ont été corrigés.

## Tableau des promesses

### Planning et réservations

| Promesse | Verdict | Preuve |
|---|---|---|
| Reprises, stages, balades, cours particuliers | Marche | Création et réservation par la sonde ; écran planning du vrai club |
| Réservation et annulation en ligne par le cavalier | Marche | Rôle adhérent, `qa-ecrans` |
| « Annule dans le délai que vous fixez » / FAQ « Puis-je bloquer les annulations tardives ? Oui » | **Absent** | Aucun délai d’annulation côté serveur. Dans Réglages › Réservation (vrai club), c’est maintenant marqué « Bientôt » |
| Rappel la veille | À moitié | Envoyé par le cron `mail/reminders.ts` si `settings.mail.lesson_reminder` est activé, **désactivé par défaut**. Il est maintenant réglable dans Réglages › Notifications |
| Agendas synchronisés (Google, Apple, Outlook) | Marche | Flux ICS renvoyé et valide (`qa-promesses`) |
| Montoir composé automatiquement | Marche | Écrit `l.horses` ; charge du cheval prise en compte |
| Rattrapages | Marche | `credits.ts`, test API |
| Liste d’attente automatique | Marche | E-mail `waitlist_spot` dans `email_outbox` |

### Chevaux et soins

| Promesse | Verdict | Preuve |
|---|---|---|
| Fiche complète, photos, documents | Marche | Envoi d’une photo de cheval (R2 local) par la sonde |
| Vétérinaire, maréchal, échéances | Marche | `parcours-qa` |
| Vérification IFCE « bientôt » | Conforme (le site dit bientôt) | — |

### Adhérents, communication, contrats

| Promesse | Verdict | Preuve |
|---|---|---|
| Fiches cavaliers et familles, un payeur | Marche | — |
| Espace cavalier sur téléphone | Marche | Rôle adhérent, `qa-ecrans` |
| Inscriptions en ligne (formulaire de rentrée, certificat, droit à l’image) | **À moitié** | Il n’existe que l’invitation par e-mail, pas de formulaire public. L’écran affichait un faux lien `tilleuls.stablapp.fr/inscription`. **Corrigé** : il affiche maintenant « Formulaire public d’inscription : bientôt » (`demo/modules/50-club.js:626`, `:768`) |
| Messages et e-mails à un groupe | Marche | E-mails dans `email_outbox` |
| « En notification sur le téléphone » | **Absent en production** | Le code push existe, mais la production n’a pas de clés VAPID, donc `enabled:false`. Voir plus bas |
| Contrats signés sur téléphone / signés en ligne par le propriétaire | **À moitié** | Signature possible sur l’écran du club seulement. Aucun e-mail « document à signer » envoyé au propriétaire. Le texte du contrat portait « Écurie des Tilleuls » ; **corrigé** pour utiliser le nom du vrai club et le gérant comme signataire (`demo/modules/50-club.js:1507`) |
| Organisation de concours avec bénévoles (Domaine) | Non vérifié en détail | — |

### Pensions

| Promesse | Verdict | Preuve |
|---|---|---|
| Factures des pensions préparées seules | Marche « en un geste » | Brouillons créés à la demande. **Pas de cron** : rien ne part seul chaque mois |
| Prestations en plus notées par l’employé et reprises sur la facture du mois | **À moitié** | Les prestations sont notées, mais pas reprises sur la facture du mois en vrai club |
| Prélèvement SEPA | Non vérifiable en local | Stripe est en mode test et non configuré en local (`connect_not_ready`) |
| Espace propriétaire | Marche | Rôle adhérent |

### Facturation et comptabilité

| Promesse | Verdict | Preuve |
|---|---|---|
| Factures numérotées, facture électronique 2027 | Marche | F-2026-00001 ; PDF Factur-X avec XML EN16931 embarqué ; plateforme agréée en sandbox ; e-reporting |
| Avoir | Marche | `qa-promesses` |
| Paiement en ligne par carte | Non vérifiable en local | 409 `connect_not_ready`. **Stripe est en mode test en production** |
| Chèque, chèques-vacances (ANCV) | Marche | Paiements manuels par l’API |
| Relances des impayés | Marche | Relance manuelle, plus relances automatiques par cron à J+3, J+15 et J+30 |
| TVA, FEC, journal des ventes, export ZIP | Marche | Fichiers générés par `qa-promesses` |
| Import du relevé bancaire (CSV, OFX) | **Absent, maintenant ajouté** | Nouveau `app/web/live/72-releve.js` : lit le CSV ou l’OFX, propose la facture correspondante et enregistre le virement. Testé : F-2026-00001 passée en payée. Bouton dans Compta (`app/web/live/70-screens.js:357`, `demo/modules/60-argent.js:921`) |
| Facturation automatique des forfaits | À moitié | Pas de cron pour les forfaits |
| Comptes séparés par activité, 3 sites (Domaine) | **Absent** | Un club = une seule comptabilité |
| Rapports par activité et budget (Domaine) | Absent ou non vérifié | Aucun écran réel trouvé |
| Boutique et site internet du club | **Factice → rendu honnête** | « Publier » et « Bloc WordPress » faisaient semblant. Maintenant : « Mise en ligne : bientôt », site téléchargeable (`demo/modules/55-croissance.js:927`) |

### Équipe

| Promesse | Verdict | Preuve |
|---|---|---|
| Journée de l’employé, tournée, soins, consignes | Marche | Rôle employé, `qa-ecrans` |
| Hors ligne | Marche | File d’attente locale synchronisée au retour |
| Signalement en photo, « le gérant est prévenu » | **Factice** | Compteur de photos seulement, pas d’envoi réel ni d’alerte au gérant |
| Pointage, congés, heures pour la paie | Marche | — |
| Rôles et droits sur mesure (Domaine) | **Absent** | Rôles fixes. Réglages › Rôles (vrai club) montre les vrais rôles et « sur mesure : bientôt » |
| Stagiaires « accès limité dans le temps qui se ferme tout seul » | **Absent** | Pas d’expiration de compte |

### Coach et concours

| Promesse | Verdict | Preuve |
|---|---|---|
| Agenda et créneaux du coach | Marche | Rôle coach |
| « Les cavaliers paient en ligne, l’écurie perçoit sa part » | **Absent** | Pas de paiement au coach ni de partage |
| Revenus du mois | À moitié | Affichés, sans paiement derrière |

### Stabl AI, intégrations

| Promesse | Verdict | Preuve |
|---|---|---|
| Stabl AI lit vos chiffres et prépare l’action | À moitié | Recherche et quelques réponses chiffrées ; en vrai club, « réponses rédigées : bientôt » |
| API (lecture, écriture) | Marche | Clé d’API, lecture et écriture par `qa-promesses` |
| Claude et ChatGPT (MCP) | Marche | 18 outils listés et appelés |
| Webhooks | **Absent** | Pas de webhooks sortants |
| Import Excel/CSV | Marche | Avec la limite Essentiel, maintenant appliquée |
| Export complet ZIP | Marche | — |
| RGPD : export et effacement par adhérent | À moitié | Export global seulement ; Réglages › Sécurité indique « effacement en un geste : bientôt » |

### Réglages (non annoncés en détail sur le site, mais visibles)

Toutes les sections des Réglages en vrai club étaient **factices**. Elles affichaient l’Écurie des Tilleuls et des enregistrements sans effet, et plusieurs plantaient (`null.onclick`). Elles sont maintenant branchées sur le vrai club ou marquées « Bientôt » : identité, établissement, rôles, installations, réservation, tarifs, sécurité, abonnement, notifications (`demo/modules/95-plateforme.js:1889`, `:2011`, `:2043`, `:2056`). L’adresse structurée du club n’est plus écrasée à l’enregistrement (`app/web/live/20-data.js:50`, `app/web/live/99-boot.js:114`).

## Points de production à signaler

1. **Notifications push éteintes en production** faute de clés VAPID. Pourtant le site répond « Oui, en notification » (FAQ, Messages). Il faut générer les clés (`npx web-push generate-vapid-keys`), les mettre en secrets (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`, `VAPID_SUBJECT`), puis tester sur un iPhone en iOS 16.4 ou plus. À défaut, appliquer les textes ci-dessous.
2. **Stripe en mode test** : paiement par carte, SEPA et abonnements ne débitent rien. Il faut passer les clés en mode live et vérifier Connect pour chaque club avant d’annoncer le paiement en ligne.

## Corrections faites

| Fichier:ligne | Correction |
|---|---|
| `app/api/src/import/engine.ts:216` | Import CSV limité à 25 chevaux en Essentiel (`plan_limit`) |
| `app/api/src/auth/club.ts:233` | Changement de rôle ou réactivation vers l’équipe soumis à la limite de 2 comptes |
| `app/api/src/onboarding/routes.ts:138` | `PATCH /api/onboarding/club` accepte `mail.lesson_reminder` et `mail.care_reminder` |
| `app/api/src/onboarding/plan.ts:300`, `app/web/live/50-auth.js:96`, `app/ARCHITECTURE.md` | Essai : 30 jours → 14 jours |
| `app/web/live/80-forms.js:26-32` | Fenêtre d’explication de la limite de chevaux, avec un lien vers les formules |
| `app/web/live/20-data.js:50`, `app/web/live/99-boot.js:114` | Adresse du club non écrasée |
| `app/web/live/72-releve.js` (nouveau) | Import du relevé bancaire CSV/OFX et rapprochement des virements |
| `app/web/live/70-screens.js:357`, `demo/modules/60-argent.js:921` | Accès à l’import du relevé depuis Compta |
| `demo/modules/95-plateforme.js:1889-2056` | Réglages réels en vrai club ; notifications e-mail réglables ; « La veille à 18 h » → « La veille » |
| `demo/modules/55-croissance.js:927` | Site du club : plus de fausse publication |
| `demo/modules/50-club.js:626`, `:768`, `:1507` | Plus de faux lien d’inscription ; vrai nom du club dans les contrats |
| `app/api/test/billing-limits.test.ts` | Tests : import limité, changement de rôle, réactivation |
| `app/api/scripts/*.mjs` | Scripts de QA (nouveaux) et `parcours-qa` réparé |

## Textes du site à changer (`site/contenu.js`, non modifié ici)

1. **Ligne 27** (Réservation et annulation en ligne)
   - Ancien : `'Le cavalier voit les créneaux de son niveau, réserve, annule dans le délai que vous fixez, et reçoit un rappel la veille.'`
   - Nouveau : `'Le cavalier voit les créneaux de son niveau, réserve, annule depuis son téléphone et reçoit un rappel par e-mail la veille, si vous l’activez.'`

2. **Ligne 36** (FAQ annulations tardives)
   - Ancien : `['Puis-je bloquer les annulations tardives ?', 'Oui. Vous fixez le délai d’annulation : passé ce délai, la séance est due et aucun crédit de rattrapage n’est donné.']`
   - Nouveau : `['Puis-je bloquer les annulations tardives ?', 'Pas encore automatiquement : le délai d’annulation réglable arrive bientôt. En attendant, vous voyez qui a annulé et quand, et vous décidez du rattrapage.']`

3. **Ligne 79** (Messages)
   - Ancien : `'Écrivez à une reprise, un niveau ou tout le club, par e-mail et en notification sur le téléphone. Les réponses arrivent au même endroit.'`
   - Nouveau, tant que VAPID n’est pas en place : `'Écrivez à une reprise, un niveau ou tout le club, par e-mail. Les réponses arrivent au même endroit. Notifications sur le téléphone : bientôt.'`

4. **Ligne 86** (FAQ SMS)
   - Ancien : `'Pas encore. Les messages partent par e-mail, et en notification sur le téléphone des cavaliers qui ont installé l’appli (iPhone avec iOS 16.4 ou plus, Android).'`
   - Nouveau : `'Pas encore. Les messages partent par e-mail. Les notifications sur le téléphone arrivent bientôt.'`

5. **Ligne 354** (FAQ rappels sur le téléphone)
   - Ancien : `['Les rappels arrivent-ils sur le téléphone ?', 'Oui, en notification, pour ceux qui ont installé l’appli depuis le navigateur (iPhone avec iOS 16.4 ou plus, Android). Les autres les reçoivent par e-mail. Il n’y a pas de SMS pour l’instant.']`
   - Nouveau : `['Les rappels arrivent-ils sur le téléphone ?', 'Par e-mail aujourd’hui. Les notifications sur le téléphone arrivent bientôt. Il n’y a pas de SMS pour l’instant.']`

6. **Ligne 77** (Inscriptions en ligne)
   - Ancien : `'Le formulaire de rentrée avec certificat, droit à l’image et autorisation parentale. Vous validez d’un geste.'`
   - Nouveau : `'Invitez chaque cavalier par e-mail : il crée son compte et complète sa fiche. Formulaire public de rentrée : bientôt.'`

7. **Ligne 80** (Contrats)
   - Ancien : `['Contrats signés sur téléphone', 'Demi-pension, location, travail du cheval : modèle rempli, signé et archivé.', '{C}']`
   - Nouveau : `['Contrats signés à l’écurie', 'Demi-pension, location, travail du cheval : modèle rempli, signé sur l’écran et archivé. Envoi pour signature à distance : bientôt.', '{C}']`

8. **Lignes 97 et 99** (pensions « signés en ligne »)
   - Ancien : `'Pension, demi-pension, location : signés en ligne et archivés.'`
   - Nouveau : `'Pension, demi-pension, location : signés et archivés.'`
   - Ancien : `'…, signés en ligne par le propriétaire.'`
   - Nouveau : `'…, signés par le propriétaire.'`

9. **Ligne 101** (Prestations en plus)
   - Ancien : `'Sortie au paddock, douche, couverture, travail monté : l’employé les note, elles arrivent sur la facture du mois.'`
   - Nouveau : `'Sortie au paddock, douche, couverture, travail monté : l’employé les note, et vous les retrouvez au moment de facturer.'`
   - (Lignes 93 et 322 sur le même sujet : retirer « prestations en plus comprises » / « arrive sur la facture du mois » jusqu’à la correction.)

10. **Ligne 129 et OFFRES l. 366 / DETAIL l. 373** (comptes par activité)
    - Ancien : `['Comptes séparés par activité', 'Club, pension, élevage, commerce : factures et rapports séparés.', '{D}']`
    - Nouveau : `['Comptes séparés par activité', 'Club, pension, élevage, commerce : factures et rapports séparés. Bientôt.', '{D}']`
    - Même ajout de « (bientôt) » pour `'Jusqu’à 3 sites ou activités, comptes séparés'` et `'Rapports par activité et budget'`.

11. **Ligne 149 et lignes 258 / 260** (signalement en photo)
    - Ancien : `'Un fer perdu, une clôture cassée : une photo, et le gérant est prévenu.'`
    - Nouveau : `'Un fer perdu, une clôture cassée : l’employé le signale, le gérant le voit dans la journée de l’écurie. Envoi de la photo : bientôt.'`
    - Ligne 258 : `'Le gérant est prévenu tout de suite.'` → `'Le gérant le voit dans la journée.'`

12. **Ligne 153 et DETAIL l. 374, OFFRES l. 366** (rôles sur mesure)
    - Ancien : `'Chef d’écurie, moniteur, palefrenier, stagiaire : chacun voit ce qu’il doit voir.'`
    - Nouveau : `'Gérant, employé, coach, cavalier : chacun voit ce qu’il doit voir. Rôles sur mesure : bientôt.'`

13. **Ligne 157** (stagiaires)
    - Ancien : `'Oui, avec un accès limité dans le temps qui se ferme tout seul.'`
    - Nouveau : `'Oui, avec un compte employé. Vous suspendez l’accès en un geste à la fin du stage ; la fermeture automatique à date arrive bientôt.'`

14. **Lignes 165, 178, 275** (coach)
    - Ancien (165) : `'Les coachs ont leur agenda : les cavaliers réservent et paient en ligne, l’écurie perçoit sa part.'`
    - Nouveau : `'Les coachs ont leur agenda : les cavaliers réservent en ligne. Paiement au coach et part de l’écurie : bientôt.'`
    - Ancien (178) : `'Le coach ouvre ses créneaux, les cavaliers réservent et paient.'`
    - Nouveau : `'Le coach ouvre ses créneaux, les cavaliers réservent.'`
    - Ancien (275) : `'…, réservations et paiements en ligne, …, revenus du mois et part de l’écurie.'`
    - Nouveau : `'…, réservations en ligne, …, revenus du mois.'`

15. **Ligne 221** (API et webhooks)
    - Ancien : `['API et webhooks', 'Pour vos développeurs ou votre site : lecture et écriture selon les droits accordés.', '{D}']`
    - Nouveau : `['API', 'Pour vos développeurs ou votre site : lecture et écriture selon les droits accordés. Webhooks : bientôt.', '{D}']`

16. **OFFRES l. 364 et DETAIL l. 373** (site du club)
    - Ancien : `'Stabl AI, site du club, compta'` / `'Boutique et site internet du club'`
    - Nouveau : `'Stabl AI, compta, site du club (bientôt)'` / `'Boutique et site internet du club (bientôt)'`

17. **Lignes 187 et 185** (Stabl AI)
    - Ancien (187) : `'Stabl AI lit vos factures, votre planning et vos chevaux, puis prépare l’action : relances, montoir, factures.'`
    - Nouveau : `'Stabl AI cherche dans vos factures, votre planning et vos chevaux et répond avec vos chiffres. Les actions préparées (relances, montoir, factures) arrivent bientôt.'`

18. **Lignes 91, 114, 116, 303** (facturation « automatique » ou « seule »)
    - Ancien : `'Forfaits, cartes, pensions et prestations se facturent seuls'`
    - Nouveau : `'Forfaits, cartes et pensions se facturent en un geste'`
    - Même chose pour « facturation mensuelle automatique » → « facturation mensuelle en un geste ».

Restent exacts et sans changement : import du relevé (maintenant vrai), FEC, TVA, facture électronique, ICS, export ZIP, MCP, limites Essentiel, essai de 14 jours.

## Tests

- `cd app/api && npx vitest run` : **42 fichiers, 418/418 tests passent**.
- `node app/web/build.js` et `node demo/tools/build.js` relancés après les modifications ; `app/web/dist` et `demo/dist` sont commités.

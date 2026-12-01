# Factice et à vérifier : écrans du lot « club » (30/11/2026)

Périmètre : `demo/modules/50-club.js` (Adhérents, Fiche adhérent, Pensions, Contrats, Boutique et stages), `55-croissance.js` (Aides, TVA claire, Avis Google, Cadeaux, Satisfaction, Gains du mois, Site du club, Avantages), `60-argent.js` (Facturation, Comptabilité, Équipe), `95-plateforme.js` (Stabl AI, Connecteurs, Import, Réglages, Arrivée d'un nouveau club).

Ce document était la liste de travail. Il est maintenant suivi d'un état « Fait » : la colonne du tableau de la partie 2 et une ligne « Fait » sous chaque rubrique de la partie 1 (mise à jour du 01/12/2026). Règle appliquée : ce qui n'existe pas encore reste visible avec « Bientôt » (`P.soon`, `P.soonBox`), à côté de la partie réelle.

Référence de ce qui existe vraiment, vérifié dans `app/api/src` et `app/ARCHITECTURE.md` :
- Branché : Stripe (Checkout carte et SEPA, Stripe Connect, liens de paiement, mandat SEPA), factures avec numérotation légale et PDF Factur-X, avoirs, paiements saisis à la main (chèque, espèces, virement, ANCV, Pass'Sport), aides déduites de la facture (`invoicing/aids.ts`), plateforme agréée de facture électronique (`invoicing/pa/` : bac à sable par défaut, SUPER PDP), accès comptable (FEC, journal des ventes CSV, encaissements CSV, ZIP des PDF du mois), e-mails (Resend ou Brevo, e-mails seulement), agendas par abonnement ICS (Google, Apple, Outlook, sens unique), import (Kavalog, Equimondo, CSV, Excel, HelloAsso, FEC) et robot de migration, clés d'API pour l'import seulement (`/api/v1/import`), serveur MCP (18 outils), connexion Google, cartes cadeaux, page d'avis (renvoi vers le lien Google du club), sondages.
- Branché depuis : notifications sur le téléphone (Web Push, `app/web/live/18-push.js`, `PL.push.sheet()`).
- Pas branché : SMS, WhatsApp, banque reliée ou rapprochement automatique, paie (PayFit, Silae…), signature par un prestataire (Yousign, Docusign), GoCardless, SumUp, Chorus Pro, webhooks sortants, API de lecture (adhérents, chevaux, factures), caméras, capteurs, FFE, IFCE.

---

## Partie 1 · À améliorer (la fonction existe, l'écran en dit trop ou mal)

### Connecteurs (95-plateforme.js, catalogue `K(...)` lignes 529 à 600, statuts `STL` ligne 604)
- **Fait** : catalogue appliqué (champ `av`, statuts Bientôt, Sur demande, Demande d'agrément en préparation, Par fichier), catégorie « Caméras et capteurs » seulement si le club en a, API d'import réelle documentée, lecture et webhooks en « Bientôt ». « Notifications sur le téléphone » passe en Disponible (en vrai, « Activer » ouvre `PL.push.sheet()`).
- Affiché : quatre statuts seulement : « Connecté », « Disponible », « Export assisté », « Agrément à obtenir ». « Disponible » s'applique à tout ce qui est `off`, donc aussi à des outils qui n'existent pas (Mollie, Zettle, Bridge, Powens, Tiime, Docusign, Lucca, Twilio, Zapier, Make, n8n, Equisense, Arioneo…). En plus, l'application réelle (`app/web/live/20-data.js` ligne 178) remet tous les statuts à `off`. Résultat : en vrai, tout le catalogue s'affiche « Disponible ».
- À faire : garder un statut figé à part (`av` : `soon`, `dem` ou `agr`) que ni la démo ni l'application ne peuvent écraser. Ajouter « Bientôt » (`P.soon`) et « Sur demande ». Ne garder « Disponible » que pour ce qui est branché. Le bouton « Connecter » devient « Me prévenir » ou « Demander à l'équipe ». Un brouillon complet du catalogue corrigé est prêt (voir la fin du document).
- Statut juste, connecteur par connecteur :
  - Connecté ou Disponible (réel) : Stripe ; Chèques, espèces et coupons ANCV (saisie manuelle) ; Export FEC ; Accès du comptable (à ajouter) ; Facture électronique Factur-X et plateforme agréée ; E-mails du club ; Google Agenda, Apple Calendrier, Outlook (abonnement ICS, sens unique : changer « Synchronisé » en « Depuis Stabl ») ; Excel et CSV ; Serveur MCP, Claude, ChatGPT ; API d'import.
  - Par fichier : Pass'Sport (codes déduits de la facture, remboursement demandé sur le portail de l'État) ; Pennylane, Tiime, Sage, Cegid, Quadra par le FEC (`invoicing/exports.ts` le dit, pas de liaison directe) ; Kavalog, Equimondo, HelloAsso et autres ; FFE, fichiers ; FFE Compet (liste préparée, l'engagement se fait sur FFE Compet).
  - Sur demande : Mollie, EBP, Isagri, QuickBooks, Docusign, Silae.
- Lignes qui sont fausses aujourd'hui :
  - « Pennylane » `on` : « Factures, encaissements et pièces envoyés à votre comptable en continu ». Aucune liaison Pennylane. Passer en « Par fichier (FEC) ».
  - « Google Agenda » `B` (synchronisé) : c'est un flux ICS en lecture. Écrire « Abonnement à un agenda ».
  - « Outlook et Microsoft 365 » `off` : le flux ICS marche aussi dans Outlook. Passer en réel.
  - « Plateforme agréée de facturation » : la phrase « Émission en Factur-X prête pour septembre 2027 » est à aligner sur `invoicing/REGLES.md` (Factur-X déjà émis ; réception et e-reporting par la plateforme agréée).
  - « API REST publique » : « 32 ressources, bac à sable ». Seule l'API d'import existe. Renommer « API d'import ».
  - « Chèques et coupons sport » : « Bordereaux PDF » n'existe pas côté serveur. Retirer la ligne bordereau.
- Onglet « API et webhooks » (`tabAPI`, `endpoints()`, `D.webhooks`, `D.webhookLog` lignes 650 à 680 et 913 à 1000) : la documentation montre `GET /adherents`, `GET /chevaux/{id}`, `POST /inscriptions`, `GET /factures`, `POST /mesures`, « OpenAPI 3.1 · 32 ressources », des limites de débit et un journal de webhooks avec des taux de réussite. Rien de cela n'existe sauf les clés. À faire : garder les clés (portée `import`), afficher la vraie API d'import (`/api/v1/import/jobs`, `/items`, `/commit`, `/rollback`, `/csv`), passer la documentation de lecture et les webhooks en « Bientôt » sans journal inventé. Retirer `POST /mesures` et la clé « Abreuvoirs connectés » quand `!P.feat('capteurs')`.
- Fiche d'un connecteur connecté (`connSheet`, ligne 867) : « Synchronisation automatique toutes les 15 minutes » et « M'alerter : notification et e-mail ». Retirer « notification » (pas de push) ; la synchronisation n'a de sens que pour Stripe.
- Bandeau « Il vous manque un outil ? Notre équipe ajoute un connecteur en moins de trois semaines. » : promesse de délai à retirer.
- En-tête : « Reliez l'écurie à votre IA, à votre banque et à vos outils ». Pas de banque reliée : écrire « à votre IA, à votre comptable et à vos outils ».

### Réglages (95-plateforme.js, `renderSet`)
- **Fait** : carte « Fonctions de mon club » (`featCard`) ; Notifications : Téléphone réel (en vrai, ouvre `PL.push.sheet()` et affiche l'état de l'appareil ; en démo « Disponible »), e-mail réel, SMS et WhatsApp visibles mais non cochables avec « Bientôt », compteur de SMS et nom d'expéditeur remplacés par un encadré « Bientôt » ; « Alerte d'un capteur » seulement si `P.feat('capteurs')` ; textes IFCE corrigés.
- Ligne 1205 : « … à partir du numéro SIRE grâce aux données ouvertes de l'IFCE ». Faux. Écrire : saisie du n° SIRE et de la puce, lien vers la fiche publique sur infochevaux.ifce.fr.
- Lignes 1517 à 1520, onglet Notifications : grille avec quatre canaux « Appli, E-mail, SMS, WhatsApp » cochables. Seul l'e-mail marche. Garder l'e-mail ; « Appli », « SMS », « WhatsApp » avec la pastille « Bientôt » et non cochables.
- Ligne 1458 : règle « Alerte santé ou capteur » : n'afficher « capteur » que si `P.feat('capteurs')`.
- Manque : une carte « Fonctions de mon club » en haut (type de club `P.profiles` avec bouton `P.profileSheet(false)`, un interrupteur par fonction de `P.FEATS`, `P.soon()` pour caméras et capteurs, phrase « Chaque club choisit ce qu'il utilise. Ce qui est désactivé disparaît des menus, des résumés et des alertes, sans perte de données. »). C'est la réponse directe au retour « trop complet ».

### Arrivée d'un nouveau club (95-plateforme.js lignes 1260 à 1300, `NTY`, `NDEF`, `newClubSheet`)
- **Fait** : parcours en 3 étapes branché sur `P.profiles`, question sur le matériel connecté, questions pratiques (chevaux, pensions, boutique, salariés, rôles), choix écran par écran et rôle par rôle (`P.setup`), modules « Bientôt » sélectionnables en « me prévenir », menu masqué réellement (`P.prefs.setOff`). Même sélecteur dans l'onboarding réel (`app/web/live/60-onboarding.js`, étape « Vos écrans », envoyé à `PUT /api/onboarding/modules`), plus une étape facultative « Recevoir les rappels sur ce téléphone » (`PL.push.sheet()`).
- Affiché : sa propre liste de types (Centre équestre, Écurie de propriétaires, Élevage, Mixte) et sa propre liste de modules à cocher, sans lien avec `P.profiles` ni `P.feat`. Le choix n'a donc aucun effet sur les cartes, résumés et alertes.
- À faire : proposer les types de `P.profiles` (Petit centre, Poney-club, Écurie de propriétaires, Grand centre équipé, Tout voir) et appeler `P.applyProfile`. Ajouter la question « Avez-vous du matériel connecté (caméras, capteurs) ? » qui règle `cameras` et `capteurs`.
- Prix des formules (59, 149, 289 € HT) : à vérifier avec la grille réelle de `billing/plans.ts`.
- `NOPT` propose « cameras » comme module ordinaire : à masquer ou marquer « Bientôt ».

### Import (95-plateforme.js)
- **Fait** : « Chevaux » sans IFCE dans le rapport ; « Photos et PDF » en « Sur demande, notre équipe le saisit ».
- Ligne 1348 : rapport d'import « Chevaux, complétés par l'IFCE ». Faux. Écrire « Chevaux ».
- Source « Photos et PDF » (`photos-et-pdf`) : « Photo d'un tableau : Stabl le transforme en données ». Le serveur accepte des captures pour le robot, pas une lecture automatique de photos par le client. Passer en « Sur demande, notre équipe s'en charge » ou retirer.

### Adhérents et fiche adhérent (50-club.js)
- **Fait** : messages par e-mail, SMS visible avec « Bientôt » ; textes FFE (« saisie sur FFE Club SIF ») ; segment « Propriétaires » seulement si `P.feat('pensions')`. Nouveau panneau « Licences FFE et galops » : statuts à jour / à renouveler / manquante / mineur sans autorisation, n° de licence saisi avec contrôle de format, échéance, « Préparer la liste pour la FFE » (CSV dans l'ordre des champs FFE Club SIF) et impression, guide en 3 étapes avec lien ffe.com, « Marquer comme saisi », galops pareil, bandeau « Liaison directe avec la FFE : demande d'agrément en préparation ».
- Ligne 374 (envoyer un message) : en démo, choix « Notification et e-mail » ou « SMS » (en mode réel, la phrase est déjà honnête). En démo, mettre la même phrase ou SMS et notification en « Bientôt ».
- Ligne 379, modèle « Licence FFE à renouveler » : « nous la transmettons à la fédération dans la journée ». Faux. Écrire « nous la saisissons sur l'espace FFE du club ».
- Ligne 430 : toast « Demande de pièce envoyée par e-mail et SMS ». Écrire « par e-mail ».
- Lignes 582 et 605, relances de réinscription : « À J+21, par SMS et e-mail », « puis par SMS le 8 décembre ». Garder l'e-mail seulement.
- Ligne 588 : « Messages envoyés par notification et e-mail ». Écrire « par e-mail ».
- Ligne 650 : « Lien d'inscription envoyé par SMS ». Écrire « par e-mail » ou « lien copié ».
- Ligne 749 : action « Envoyer un message : Notification, e-mail ou SMS ». Écrire « Par e-mail ».
- Ligne 895 : fil de conversation « Notification, e-mail et SMS réunis ». Écrire « E-mails et messages du club ».
- Ligne 861 : note de fiche « Préfère être prévenue par SMS » : sans objet tant qu'il n'y a pas de SMS.
- Ligne 403, export « Fichier FFE, licences et galops » : c'est un fichier à saisir sur FFE Club SIF ; le libellé doit dire « à saisir sur FFE Club SIF », pas « à envoyer à la FFE ».
- Ligne 1558 : « Rien à transmettre à la fédération » : sous-entend une transmission automatique. Écrire « Toutes saisies sur FFE Club SIF ».

### Contrats (50-club.js lignes 1218 à 1265)
- **Fait** : partout « Signature en ligne avec date, heure et empreinte du document » ; « Signature avancée par un prestataire » et « À distance » visibles avec « Bientôt » ; plus de eIDAS, Yousign, code SMS ni horodatage qualifié.
- Affiché : pastilles « eIDAS simple / avancée », « Signature électronique avancée (eIDAS) : identité vérifiée par pièce d'identité et code reçu par SMS », « Prestataire de confiance de type Yousign », « Archivé 10 ans, horodatage qualifié ». Ligne 410 : dossier de preuve « Électronique simple, eIDAS ».
- Pourquoi c'est faux : aucun prestataire de signature n'est relié, pas de SMS, pas d'horodatage qualifié. La ligne 1263 contient déjà la phrase honnête (« Ce n'est pas une signature électronique certifiée eIDAS… ») mais seulement dans une branche.
- À faire : partout, « Accepté en ligne dans Stabl, avec la date, l'heure et l'empreinte du document ». « Signature avancée par un prestataire » en « Bientôt ». Retirer « horodatage qualifié » et « Archivé 10 ans » sauf si la durée de conservation est vraiment garantie côté serveur.

### Facturation (60-argent.js)
- **Fait** : renouvellement « E-mail avec lien de paiement » ; e-reporting « par la plateforme agréée » ; relances et liens par e-mail, SMS « bientôt ».
- Ligne 592 : « Notification avec paiement en un geste » (renouvellement de carte). Écrire « E-mail avec lien de paiement ».
- Ligne 601 : « Stabl transmettra les montants globalisés » (e-reporting des ventes aux particuliers). Conforme à `invoicing/REGLES.md` si la plateforme agréée est activée ; ajouter « par la plateforme agréée, à partir de l'obligation ».
- Le reste (Factur-X, avoirs, relances par e-mail, Stripe) correspond au serveur.

### Comptabilité (60-argent.js, écran `compta` lignes 879 et suivantes)
- **Fait** : banque reliée en « Bientôt » (`P.soonBox`), import d'un relevé et pointage gardés ; solde du compte « saisi par vous » ; résultat et bilan marqués « Exemple » avec renvoi à l'expert-comptable ; logiciels comptables « par le FEC », plus de « Connecter » Pennylane ; note de régularisation TVA adoucie.
- Onglet « Banque » : carte « Solde du compte courant 48 320 €, +4 210 € ce matin », compteur « Opérations à rapprocher », bouton « Rapprochée », « 124 opérations ». Il n'y a pas de banque reliée : ce solde et ces opérations sont inventés.
- À faire : « Banque reliée » en « Bientôt » (`P.soonBox`). En attendant, ce qui est réel : le pointage des factures payées (Stripe et paiements saisis). Ou bien un solde saisi à la main par le gérant, présenté comme tel.
- Onglet « Justificatifs » : sources « Photo », « PDF par e-mail », « Facture électronique ». La réception de factures fournisseurs électroniques existe (plateforme agréée) ; la photo et l'e-mail entrant sont à vérifier (`media/routes.ts` stocke des fichiers, pas de lecture automatique).
- Onglet « TVA » ligne 826 : « Transmettre à l'expert-comptable » : réel si c'est un envoi d'e-mail ou d'export ; ajouter « repère indicatif, à valider avec votre expert-comptable ».
- Onglet « Résultat et bilan » ligne 816 à 818 : bilan avec chiffres en dur (installations 312 400 €, trésorerie 73 632 €…). À présenter comme exemple, ou à calculer à partir des factures, avec l'avertissement comptable.
- Ligne 1250 : action d'assistant « Rapprocher la banque ». À retirer avec la banque.

### Trésorerie prévisionnelle (60-argent.js lignes 742 à 810)
- **Fait** : `P.how('treso')` : solde de départ saisi, encaissements au comptoir, salaires, cotisations, loyer, prêt, TVA, fourrage, autres dépenses et seuil réglables ; factures non payées et prélèvements SEPA viennent des données ; « prévision indicative, à valider avec votre expert-comptable » ; conseil « livret » retiré ; résumé du lundi et banque reliée en « Bientôt ».
- Affiché : « Trésorerie prévisionnelle à 90 jours. Solde du compte courant, calculé avec vos factures, vos prélèvements et vos charges récurrentes », trois scénarios, « Placer l'excédent sur le livret au-dessus de 60 000 € ».
- Pourquoi c'est faux : la fonction `flow()` invente les encaissements et les charges (montants fixes en dur : 14 200 € en fin de mois, 5 120 € le 15…). Il n'y a ni solde bancaire ni charges récurrentes saisies.
- À faire : bouton `P.how` « Comment c'est calculé » avec réglages (solde de départ saisi, charges fixes du mois, salaires, loyer, part des clients qui paient à l'heure, marge d'incertitude) ; seules les factures à venir et les mandats SEPA viennent des données. Ajouter « repère indicatif ». Retirer le conseil « livret ».

### TVA claire (55-croissance.js lignes 526 à 605)
- **Fait** : `P.how('tva')` avec les règles de `REGLES.md`, lien BOFiP complet, licence FFE en débours, « Repère indicatif, à valider avec votre expert-comptable ».
- Déjà bien sourcé (BOFiP BOI-TVA-SECT-80-10-30-50). Points à vérifier :
  - La règle à suivre est celle de `invoicing/REGLES.md` : 5,5 % pour l'enseignement, l'accès aux installations, la mise à disposition d'équidés, les engagements et la pension en établissement équestre quand elle est accessoire à la pratique ; 20 % pour une pension sans lien avec la pratique (valorisation commerciale, chevaux de course), le transport, la sellerie, la boutique ; 10 % la buvette ; licence FFE reversée hors TVA (débours). L'écran et le serveur doivent dire la même chose.
  - Ajouter partout « Repère indicatif, à valider avec votre expert-comptable » et `P.how.def` pour le bouton « Comment c'est calculé ».
  - Le lien BOFiP pointe vers la racine `9265-PGP.html` ; mettre l'adresse complète déjà utilisée dans `REGLES.md`.

### Aides et Pass'Sport (55-croissance.js lignes 137, 380 à 520)
- **Fait** : `P.how('passsport')` : montant et âges réglables (50 €, 6 à 17 ans par défaut), sources sports.gouv.fr et Le Compte Asso, « à vérifier chaque saison » ; contrôle d'âge et montant déduit suivent les réglages.
- Affiché : « Pass'Sport, 50 € par enfant de 6 à 17 ans », contrôle d'âge sur 6 à 17 ans.
- Pourquoi c'est à vérifier : les conditions changent chaque année (montant, âges, publics). Je ne peux pas confirmer les règles de la saison 2026-2027 sans consulter sports.gouv.fr.
- À faire : rendre le montant et les âges réglables (`P.how` avec paramètres), source sports.gouv.fr (page Pass'Sport), phrase « Conditions de la saison en cours à vérifier sur sports.gouv.fr ». Le reste (aide enregistrée comme un règlement, pas comme une remise, base de TVA inchangée) est juste et correspond à `invoicing/aids.ts`.

### Gains du mois, « rapporté » (55-croissance.js lignes 795 à 875)
- **Fait** : temps gagné marqué « estimation », réglages des durées gardés ; envoi mensuel par e-mail en « Bientôt ». Non fait : part attribuée à la relance et au parrainage (lignes laissées, calcul écrit dessous).
- Affiché : total « rapporté grâce à Stabl » et heures gagnées, avec le calcul écrit sous chaque ligne et réglages `RPCFG` (25 € de l'heure, 3 min par facture, 5 par relance, 15 par contrat, 2 par réservation…).
- Problèmes : (1) « Factures payées après la relance automatique » compte tout le montant comme gagné grâce à Stabl, alors qu'une partie aurait été payée de toute façon ; (2) « Nouveaux cavaliers venus par parrainage » compte un forfait sur l'année ; (3) « Places revendues grâce à la liste d'attente » ; (4) les minutes gagnées par tâche sont des hypothèses sans source ; (5) « x fois le prix de la formule ».
- À faire : `P.how.def` qui montre chaque hypothèse et la rend réglable (part attribuée à la relance, durée par tâche, taux horaire) ; écrire « estimation » au lieu de « rapporté » ; ou retirer les lignes (1) et (2). L'écran est masqué pour le Petit centre, le Poney-club et l'Écurie de propriétaires.

### Avis Google (55-croissance.js lignes 609 à 680)
- **Fait** : « A reçu le lien vers Google » (KPI, filtre, pastille) ; envoi par e-mail, SMS « Bientôt ».
- Affiché : « Les contents publient sur Google », KPI « Publiés sur Google », note Google.
- Ce qui est réel : la page d'avis propose le lien Google du club aux notes 4 et 5 ; Stabl ne sait pas si l'avis a été publié et ne lit pas la note Google.
- À faire : « A reçu le lien vers Google » au lieu de « Publiés sur Google » ; note Google saisie à la main (l'écran le propose déjà quand elle manque).

### Équipe (60-argent.js lignes 1060 à 1120)
- **Fait** : « planning enregistré » ; rappel de pointage sur le téléphone en « Bientôt » ; DPAE « à faire vous-même sur net-entreprises.fr » ; envoi direct à la paie en « Bientôt », tableur pour la paie gardé ; carte DSN « par votre paie » ; aide « Caméras et capteurs » seulement si le club en a.
- Ligne 1060 : toast « notification envoyée » quand on change un poste. Écrire « e-mail envoyé » ou « planning enregistré ».
- Ligne 1114 : « Rappel en cas d'oubli : notification 15 minutes après la fin du poste ». Passer en « Bientôt » ou par e-mail.
- Ligne 1065 : embauche « Préparer la déclaration préalable à l'embauche », « Créer le contrat… signature électronique » : Stabl ne transmet pas la DPAE à l'Urssaf ; écrire « liste de ce qu'il faut faire » et lien vers net-entreprises.
- Ligne 1073 : rubrique d'aide « Équipe, heures et paie » et « Caméras et capteurs » : Stabl ne fait pas la paie (écrire « heures à transmettre pour la paie ») ; « Caméras et capteurs » seulement si `P.feat`.
- Retour de la cavalière : le pense-bête d'un employé (« rentrer Caramel au box à 16 h 30 ») existe comme tâche dans sa journée ; l'alerte sur le téléphone n'existe pas. Le dire dans le texte.

### Masquer selon le type de club (P.feat)
- **Fait en partie** : catalogue (caméras et capteurs), Réglages (capteurs), segment Propriétaires, aide de l'Équipe. Le reste du masquage passe par le choix des écrans (`P.setup`, menus par rôle).
- Aucun de mes quatre fichiers n'appelle encore `P.feat` ni `P.soon` ni `P.how` (vérifié par recherche). Conséquence : les blocs pensions, poneys, concours, reprises restent visibles même pour un club qui n'en a pas, dès que l'écran lui-même est ouvert.
- À faire : Adhérents (galops, reprises, relances de réinscription aux reprises) si `P.feat('reprises')` ; Pensions et pastilles pension dans Facturation si `P.feat('pensions')` ; parents et stages si `P.feat('poneys')` ; engagements et transport si `P.feat('compet')`.

---

## Partie 2 · À créer (n'existe pas vraiment aujourd'hui)

| Fonction | Où l'écran la montre | Ce qu'il faut construire | Solution d'attente honnête | Fait |
|---|---|---|---|---|
| SMS | Adhérents, relances, Réglages › Notifications, catalogue (Brevo « E-mails et SMS », Twilio) | Fournisseur SMS (Brevo SMS ou autre), consentement, coût par message | E-mail seulement, SMS « Bientôt » | Fait : e-mail partout, SMS visible avec « Bientôt » |
| Notifications sur le téléphone | Messages, Équipe, Facturation, Réglages, catalogue « Notifications push » (`on`) | Notifications Web Push depuis le service worker (`sw.js` existe déjà), puis appli mobile | Tâche dans la journée de l'employé + rappel par e-mail | Réel depuis le 01/12 (Web Push) : Réglages et onboarding branchés sur `PL.push` |
| WhatsApp Business | Catalogue (`on`), webhook « groupe WhatsApp » | API WhatsApp Business (Meta), modèles validés | Retirer, ou « Bientôt » | Fait : « Bientôt » |
| Liaison FFE (licences, galops, engagements) | Modèle de message, export, catalogue | Agrément « solution technique » FFE (demande en cours), puis connexion FFE Club SIF et FFE Compet | Liste préparée par Stabl, saisie sur FFE Club SIF ; dire « demande d'agrément en cours », jamais « agréé » | Fait : panneau licences et galops, liste CSV, guide, « demande d'agrément en préparation » |
| FFE Connect (connexion des cavaliers) | Catalogue (« demande déposée ») | Accord de la FFE | « Bientôt », sans promesse | Fait : « Bientôt » |
| Liaison IFCE / SIRE | Réglages ligne 1205, catalogue « IFCE, données ouvertes » (`on`), Import « complétés par l'IFCE » | Accès aux données IFCE (pas d'API publique connue pour le remplissage) | Saisie SIRE et puce, lien vers infochevaux.ifce.fr | Fait : textes corrigés, IFCE « Bientôt » |
| Banque reliée, rapprochement automatique | Comptabilité › Banque, solde du compte, catalogue Qonto (`on`), Bridge, Powens, relevés en fichier | Agrégateur agréé (Bridge, Powens) ou import de relevés OFX/CSV/CAMT.053, moteur de rapprochement | Pointage des factures payées ; solde saisi à la main | Fait : « Bientôt », solde saisi, import de relevé |
| Remise SEPA en fichier (pain.008) | Catalogue (`on`) | Génération du fichier pain.008 | Prélèvement SEPA par Stripe (réel) | Fait (catalogue) |
| GoCardless, SumUp, Chèque-Vacances Connect, Mollie, Zettle | Catalogue (GoCardless, SumUp, ANCV Connect en `on`) | Chaque intégration | Stripe et saisie manuelle | Fait (catalogue) |
| Paie | Catalogue PayFit (`on`), Silae, Lucca, Combo, Skello ; Équipe | Export au format du gestionnaire de paie, puis API PayFit | Export des heures en tableur (réel côté écran) | Fait : tableur réel, envoi direct « Bientôt » |
| Signature par un prestataire (Yousign, Docusign) | Contrats (« eIDAS avancée », « code SMS », « horodatage qualifié »), catalogue Yousign (`on`) | Contrat avec un prestataire de signature, API, dossier de preuve | Acceptation en ligne dans Stabl, avec date, heure et empreinte | Fait : « Bientôt », signature en ligne réelle |
| Chorus Pro | Catalogue | Dépôt des factures aux collectivités | « Bientôt » | Fait (catalogue) |
| Liaison directe Pennylane et autres logiciels comptables | Catalogue Pennylane (`on`) | API Pennylane | FEC et journal des ventes (réels) | Fait : « par le FEC » |
| API de lecture et webhooks sortants | Connecteurs › API et webhooks (documentation, journal, 18 événements, 32 ressources) | Routes `/api/v1/...` de lecture, file d'événements sortants signés, Zapier et Make | Clés d'API pour l'import (réel) | Fait : API d'import réelle, lecture et webhooks « Bientôt » |
| Caméras | Catalogue « Caméras ONVIF et RTSP, 8 caméras reliées » (`on`) | Passerelle vidéo, stockage, droits | Catégorie visible seulement si `P.feat('cameras')`, en « Bientôt » | Fait |
| Capteurs (abreuvoirs, silo, sondes, balances, ceintures cardio) | Catalogue « Capteurs par MQTT, 6 capteurs reliés », endpoint `POST /mesures`, clé « Abreuvoirs connectés » | Réception de mesures, seuils, alertes | Visible seulement si `P.feat('capteurs')`, en « Bientôt », sans valeur inventée | Fait |
| Contrôle d'accès, domotique, Nightwatch | Catalogue | Intégrations matérielles | Retirer ou « Sur demande » | Fait (catalogue) |
| Lecture automatique de photos et PDF | Import « Photos et PDF », Justificatifs « Photo » | Reconnaissance des documents | « Sur demande, notre équipe le fait » | Fait : « Sur demande » |
| Avis Google publiés et note lue automatiquement | Avis Google | API Google Business Profile | Lien vers Google, note saisie à la main | Fait |
| Trésorerie calculée sur de vraies données | Comptabilité › Trésorerie | Solde de départ, charges récurrentes saisies, factures à venir, mandats | Courbe avec `P.how` et réglages, « repère indicatif » | Fait |
| Fonctions de mon club et arrivée adaptée | Réglages, Arrivée d'un nouveau club | Carte « Fonctions de mon club » (`P.FEATS`, `P.setFeat`), parcours d'arrivée branché sur `P.profiles` et `P.applyProfile`, question sur le matériel connecté | Le sélecteur « Type de club » de la barre de démo existe déjà (`core/honnete.js`) | Fait |

---

## Contrôles (01/12/2026)

- `node tools/build.js --out=club --only=50,55,60,95` : OK.
- `PREVIEW=preview-club node tools/check.js desktop`, `tablet`, `phone` : 21 écrans, 0 problème pour chaque taille.
- Playwright sur les profils simple, poney, pension, domaine et tout : Adhérents, panneau Licences et galops, Contrats, Comptabilité (tous les onglets), TVA, Aides, Gains du mois, Réglages › Notifications, Connecteurs, Import, arrivée d'un nouveau club, à 1440, 820 et 390 px : aucune erreur, aucun débordement.
- `node app/web/build.js` et `node app/web/demo-onboarding/build.js` : OK. Étapes « Vos écrans » et « Recevoir les rappels sur ce téléphone » vérifiées à 1440 et 390 px.
- Serveur non modifié. À signaler : `billing/plans.ts` annonce « 8 caméras d'écurie incluses », ce qui est faux (fichier serveur, hors de mon lot).

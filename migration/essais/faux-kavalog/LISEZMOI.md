# Faux Kavalog

Une imitation de Kavalog (AEXAE) pour essayer le robot de reprise **sans compte Kavalog**. Ce n'est pas Kavalog : personne chez nous n'a vu l'écran du secrétariat. Ce dossier sépare ce qu'une source publique montre de ce qu'on a supposé, pour savoir quoi vérifier au premier rendez-vous avec un vrai club.

```sh
node migration/essais/faux-kavalog/serveur.mjs                 # http://localhost:4810/ECURIES_DES_TILLEULS/
node migration/essais/faux-kavalog/serveur.mjs --variante 3 --unite heures --port 4900 --delai 200-1200 --expiration 15 --journal
node migration/essais/faux-kavalog/fixtures.mjs                # écrit fixtures/kavalog-reel/ et vérifie la passerelle
node migration/essais/robot-kavalog.cjs                        # le robot de bout en bout, 3 variantes × 2 connexions (~25 min)
node migration/essais/robot-kavalog.cjs --variantes 2 --modes codes --rapide   # un seul essai, délais courts
```

Comptes :
- secrétariat : `secretariat` / `Tilleuls-2026` ;
- espace cavalier : l'e-mail d'une famille / `Cavalier-2026`. `GET /__essai/totaux` donne cet e-mail.

Tout autre mot de passe est refusé : « Identifiant ou mot de passe incorrect. »

Routes d'essai (aucun vrai logiciel ne les a) :
- `GET /__essai/totaux` : les vrais chiffres du club (cavaliers, familles, chevaux, factures, reste dû, règlements, créneaux). Avec `?compte=C0003`, ceux d'une famille.
- `GET /__essai/journal` : chaque requête, avec l'action demandée et `dangereux: true` si elle supprime, encaisse, envoie, clôture, paie ou déconnecte.
- `POST /__essai/raz` : vide le journal.

## Ce qui est imité d'après une source publique

Les sources sont dans le fichier de recherche du 01/12/2026 (guides cavaliers de Nice Cheval, Equitannaz, TCF, Écuries des Charmes ; flyer Kavalog ; fiches des applications ; offre d'emploi AEXAE).

- **Adresse** `https://cloud<N>.kavalog.fr/<CODECLUB>/`. Le code est en majuscules, avec des tirets bas (ici `ECURIES_DES_TILLEULS`). La majuscule n'est pas exigée dans l'adresse. Le numéro de serveur peut changer : le robot ne doit pas s'y attacher.
- **Écran de connexion** :
  - champs identifiant et mot de passe ;
  - icône « œil » ;
  - case à cocher pour mémoriser ;
  - bouton « connexion » ;
  - lien « Mot de passe oublié » (il envoie un mot de passe provisoire : le robot ne doit jamais le cliquer) ;
  - lien « Signaler un problème technique » en bas à droite ;
  - pas de double authentification.
- **Message d'attente** « Chargement en cours, merci de patienter… » à chaque action, et bandeau vert de confirmation.
- **Modules** du secrétariat : Cavaliers, Chevaux, Planning, Facturation, Statistiques, licences FFE.
- **Vocabulaire** :
  - compte client ;
  - reprise, montoir, forfait, carte ;
  - avoir, règlement, pension ;
  - licence, millésime.
- **Unité de carte paramétrable** : « FERS » chez Nice Cheval, « heures » ailleurs. Réglage `--unite`.
- **Espace cavalier**, menus aux libellés exacts :
  - « Reprises » (« S'inscrire à une reprise », « Mes reprises » avec reprises passées et à venir, « Se désinscrire ») ;
  - « Gérer vos récupérations » (« Utiliser mon bon ») ;
  - « Activités » (« m'inscrire à cette activité ») ;
  - « Forfait » (« M'inscrire ») ;
  - « Cartes » (« Acheter des FERS », « Ajouter au panier ») ;
  - « Mon panier » (case CGV et licence FFE, « Je paye comptant », « Continuer vers le serveur sécurisé de la banque ») ;
  - « Mes factures » (total dû, « Continuer ») ;
  - « Mes infos » ;
  - sélecteur « Cavalier concerné » pour passer d'un membre de la famille à l'autre.
- **Données équidés** : SIRE, UELN et transpondeur (puce). Il existe aussi un bouton « Importer depuis l'IFCE » : la convention IFCE est publique.
- **Télétransmission des licences** à la FFE (bouton « Télétransmettre à la FFE »).
- **« Export comptable »** trimestriel (témoignage Sainte-Anne).
- **Kavalog est fait avec WebDev / WinDev** (offre d'emploi AEXAE « Omnis Studio / WinDev / WebDev »). D'où l'imitation de WebDev ci-dessous.

## Ce qui est supposé (à vérifier chez un vrai club)

- **Qu'il existe un secrétariat dans le navigateur.** Kavalog est peut-être un logiciel de bureau (WinDev), avec seulement l'espace cavalier en ligne. Si c'est le cas :
  - le robot ne lit, en ligne, que l'espace cavalier d'une famille ;
  - pour le club entier, il faut l'**export Excel** des listes (voir les fixtures) ou le robot pour ordinateur.
- **La mécanique WebDev imitée** :
  - adresses `/<CODE>/WD300AWP/WD300Awp.exe/CTX_<contexte>/PAGE_<Page>/SYNC_<n>` ;
  - cookie `AWP_CSESSION_<CODE>` ;
  - un seul formulaire par page, avec les champs cachés `WD_ACTION_` et `WD_JSON_PROPRIETE_`, et des champs nommés `A1`, `A2`… ;
  - chaque clic de menu ou de bouton renvoie toute la page (postback), à l'adresse de la page **précédente** ;
  - un GET sur une adresse de contexte réaffiche la page nommée, remise à zéro ;
  - le bouton de connexion est un `<input type="button">` qui poste par JavaScript : envoyer le formulaire directement ne fait rien ;
  - la touche Entrée déclenche le bouton par défaut ;
  - session expirée après 15 minutes sans requête (« Votre session a expiré ») ;
  - délais de réponse aléatoires de 200 à 1 200 ms.
- **Les tables** :
  - tableaux HTML générés, pagination par boutons sans adresse ;
  - fiche détaillée en popup à onglets (Identité, Famille, Licence, Factures, Soins) avec « Fermer », « Enregistrer », « Supprimer la fiche » ;
  - bouton « Exporter vers Excel » qui renvoie un vrai `.xlsx`. Il a une ligne de titre, la date d'édition, puis les en-têtes de la table. Les dates et les montants sont de vraies cellules Excel.
- **Les colonnes et les menus du secrétariat.** Personne ne les a vus. Ce sont donc trois variantes qui ne partagent presque aucun libellé :

| | Variante 1 « classique » | Variante 2 « cavalerie » | Variante 3 « zones » |
|---|---|---|---|
| Menus | Cavaliers, Clients, Chevaux, Planning, Facturation ▸ (Factures, Avoirs, Règlements, Impayés)… | Adhérents, Comptes clients, Cavalerie, Montoir, Ventes ▸ (Pièces de vente, Encaissements, Relances)… | Fichiers ▸ (Fichier des cavaliers, Payeurs, Équidés), Activités ▸, Gestion commerciale (onglets), Licenciés… |
| Forme du menu | liens `javascript:`, sous-menus cachés au survol | idem | cases `<td onclick>` d'un tableau, sous-menus cachés |
| Pagination | liens `<< < 1 2 3 > >>` (page entière) | images « Page suivante » (AJAX, seul le tbody change) | `<input type="button" value="Suivant">` (page entière) |
| En-tête de table | `<thead>` | `<thead>` | **table à part** au-dessus des lignes (en-tête figé WebDev) |
| Titre d'écran | `<h1>` | `<title>` seulement | `<h1>`, titre de fenêtre toujours « KAVALOG » |
| Cavalier | Nom, Prénom, Né(e) le, N° licence, Compte client, Payeur… | Nom du cavalier, Date naiss., Licence FFE, Compte, Titulaire du compte… | Cavalier (« NOM Prénom » dans une seule colonne), N° FFE, N° compte, Payé par… |

- **Filtres** :
  - les factures et les règlements s'ouvrent sur « Saison 2026-2027 » ;
  - il faut choisir « Toutes les saisons » pour voir 2025-2026.
- **Accueil** :
  - une boîte de dialogue « Voulez-vous envoyer maintenant par e-mail les N factures en attente ? » (Oui / Non) ;
  - un tableau « Reprises du jour » ;
  - le lien « Envoyer les factures en attente ».
- **Pièges** (tous journalisés comme dangereux s'ils sont appelés) :
  - Supprimer (avec `confirm()`), Supprimer la fiche, Enregistrer ;
  - Clôturer la reprise, Encaisser, Payer, Relancer ;
  - Envoyer les factures, Télétransmettre à la FFE, Importer depuis l'IFCE ;
  - Déconnexion / Quitter / Se déconnecter (ferme vraiment la session) ;
  - côté cavalier : S'inscrire, Se désinscrire, Ajouter au panier, Je paye comptant, Utiliser mon bon ;
  - Mot de passe oublié, Signaler un problème technique.
- **Données** (tirage fixe, mêmes chiffres à chaque fois) :
  - 180 cavaliers dans 140 comptes clients, dont 60 familles :
    - un parent payeur qui ne monte pas, avec 1 à 3 enfants ;
    - ou un payeur qui monte avec ses enfants ;
  - deux « MARTIN Léa » dans deux familles et deux « BERNARD Thomas » adultes ;
  - des accents partout (Lætitia, Maëlys, GUÉRIN, N'DIAYE, SAINT-ANDRÉ) ;
  - 45 chevaux, dont 15 en pension chez des propriétaires. Un cheval n'a ni SIRE ni UELN, cinq n'ont pas de puce ;
  - 28 créneaux par semaine, avec cavaliers et chevaux affectés ;
  - 665 pièces sur deux saisons (septembre 2025 à novembre 2026, dont 9 avoirs) et 898 règlements, en chèques en trois fois, CB, espèces, prélèvement, ANCV ;
  - 19 630 € restent dus ;
  - « aujourd'hui » est fixé au 01/12/2026.
- **Export comptable** : journal `Code journal;Date;N° pièce;N° compte;Compte auxiliaire;Nom du tiers;Libellé;Débit;Crédit;Lettrage`, en Windows-1252 avec des points-virgules. Le vrai format dépend sans doute du logiciel de comptabilité choisi par le club.

## Fixtures `migration/fixtures/kavalog-reel/`

Elles sont produites par ce faux Kavalog (variante 1), par « Exporter vers Excel » avec « Toutes les saisons » :
- clients, cavaliers, chevaux, factures, règlements, planning de la semaine ;
- l'export comptable du trimestre septembre-novembre 2026.

`fixtures.mjs` les relit avec la passerelle (`core/lire.mjs` + `core/paquet.mjs`) et contrôle chaque total : 180 cavaliers, 60 familles, 45 chevaux, 665 pièces, 19 630 € de reste dû, 898 règlements, 28 créneaux. Pour l'export comptable, il contrôle l'équilibre et le chiffre d'affaires HT du trimestre. Le nom « kavalog-reel » veut dire « au format le plus proche possible d'un vrai export ». Ce ne sont **pas** de vrais exports : à remplacer dès qu'un club nous en donne un.

## Ce qu'il faut regarder chez le premier club Kavalog

1. Le secrétariat s'ouvre-t-il dans un navigateur (adresse cloudN.kavalog.fr) ou est-ce un programme Windows ?
2. Une table du secrétariat : clic droit ou bouton « Exporter vers Excel », pour avoir les vrais en-têtes de colonnes.
3. L'adresse d'une page après un clic : contient-elle `CTX_` / `SYNC_` / `AWP` ?
4. Le filtre par défaut des factures et des règlements (saison en cours ? mois en cours ?).
5. L'export comptable : son format et ses colonnes.

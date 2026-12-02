# QA écuries 3 : six structures jouées depuis les comptes autres que le gérant

Branche `qa-ecuries-3`, partie de `origin/main` (17c1c77). Appli réelle lancée en local (`wrangler dev --port 8795`, D1 locale, e-mails en mode log lus dans `email_outbox`), parcours rejoués par l'API et au doigt dans Chromium (Playwright, 390 × 844, tactile) depuis les comptes : cavalière adulte propriétaire, parent de 4 enfants, moniteur salarié, monitrice indépendante, palefrenier, vétérinaire, maréchal, comptable, gérant d'un second club, gros club importé.

Deux jeux de comptes : l'un avec les ids de la démo (`m001`, `s05`, `c01`…), que l'import attribue aussi aux vrais clubs, l'autre avec des ids neutres, pour séparer ce qui vient de la collision d'ids.

## Par profil

### Cavalière adulte propriétaire
- Marche : réservation (reprise pleine → liste d'attente), contrat signé, factures et PDF, suivi des soins de son cheval, rappels e-mail de cours, champs protégés (solde, forfait, montant du contrat, coût et propriétaire du cheval) refusés à l'écriture, ne voit aucun autre cavalier.
- Limites : ne peut pas ajouter un soin ni un rappel (réservé à l'équipe) ; ne peut pas déposer son certificat médical (la collection `declarations` existe, rien dans l'écran) ; `POST /api/pay/invoice` répond 409 `connect_not_ready` avant même de vérifier que la facture existe.

### Parent de plusieurs enfants
- Était cassé, corrigé : le parent (person_ref « e1,e2,e3 ») ne voyait **aucune** facture de ses enfants, ni leurs reprises dans son calendrier ICS, et ne recevait **aucun** e-mail pour eux (confirmation, place libérée en liste d'attente, rappel de cours, facture), puisque les enfants n'ont pas d'e-mail.
- Marche après correction : factures et PDF des seuls enfants (404 sur celles des autres), e-mails au parent avec le prénom de l'enfant dans l'objet, adresse du foyer sur la facture.

### Moniteurs
- Salarié (Hugo) : « Ouvrir un créneau » et « Ma présentation » ne gardaient rien. Sans fiche `coaches`, l'écran écrivait sur sa fiche `staff`, ce que le serveur refuse : le créneau disparaissait sans message. Corrigé (voir plus bas).
- Indépendante (Pauline) : agenda, élèves, réservations, tarif fixé par le club (protégé). Comme son id `c01` est aussi celui de la démo, son espace montrait les données de la démo (« Mardi 17 novembre », « Rambouillet »). Corrigé.
- Facture du moniteur indépendant au club : **la fonction n'existe pas** (collection `coachInvoices` inconnue, écran Revenus vide). À concevoir.
- Écran Coachs du gérant : « novembre / 140 cours / 4,85 · 600 avis » écrit en dur et NaN %. Corrigé.

### Palefrenier, employé (au téléphone)
- Marche : tournée et validation d'un soin **hors connexion**, envoyée au retour du réseau (vérifié en base), pointage, demande de congé (3 jours, « en attente »).
- Était cassé, corrigé : l'employé pouvait pointer pour un collègue, lire les congés, les messages et les fiches de paie des autres, et valider son propre congé.
- Avec l'id `s05` de la démo, il voyait la colique de Xanthos de la démo. Corrigé.

### Vétérinaire et maréchal (espace pro)
- Était cassé, corrigé : le praticien recevait le nom, le téléphone et l'e-mail des propriétaires de **tous** les chevaux du club. Il ne reçoit plus que les propriétaires des chevaux qu'il suit (soin, acte ou demande à son nom).
- Corrigé : une adresse envoyée en objet dans le profil pro devenait « [object Object] » sur ses factures. Chip « undefined » sur une demande de visite sans statut.
- Reste : il voit encore l'état de santé et tous les soins de tous les chevaux (choix produit à trancher), et ne peut pas ajouter de photo (403).

### Comptable
- Marche : lecture seule (toute écriture 403), FEC aux colonnes cohérentes, exports CSV et zip.

## Cas limites

| Cas | Résultat |
|---|---|
| Import de 300 chevaux et 1 500 cavaliers (API d'import) | commit en ~1 s, refs `ext:` traduites |
| Bootstrap du gros club | 41 ms, 337 Ko ; un cavalier du gros club ne charge que sa fiche |
| Recherche et pagination des factures, caractères SQL | 200, pas d'injection |
| Écrans Chevaux et Écurie 3D à 300 chevaux | ~3,5 s ; « 120 boxes occupés sur 120 » avec 300 chevaux |
| Parcourir la liste des chevaux | **écrivait 300 coûts estimés** (« Envoi de 108 changements »). Corrigé |
| Accents, apostrophes, « », Œ, Ø, Ñ, Ş | OK partout, XSS échappé (HTML, XML Factur-X) |
| Modifications simultanées | fusion champ par champ, `op_id` dédupliqué |
| Hors ligne puis reconnexion | OK |
| Suppression puis restauration | OK |
| Changement de rôle, suspension, retrait d'un employé | 403 immédiat, flux ICS en 404, accès MCP retirés |
| Ids d'un autre club dans les requêtes (bootstrap, records, factures, médias, FEC, export, invitations) | 403 ou 404, **aucune fuite entre clubs** |
| Un cavalier lit les données d'un autre | refusé |

## Bugs corrigés

Serveur (tests dans `app/api/test/qa-ecuries-3.test.ts`, 8 cas) :
- `app/api/src/invoicing/invoices.ts:139` `familyRefs` découpe un person_ref à plusieurs fiches. `:237` facture d'un enfant sans e-mail envoyée au parent.
- `app/api/src/records/contact.ts` (nouveau) : `contactFor`, l'e-mail de la fiche, sinon d'un adulte du foyer, sinon du compte relié.
- `app/api/src/records/triggers.ts:92,104` confirmation et liste d'attente envoyées au parent. `app/api/src/mail/reminders.ts:55,69` rappels de cours aussi.
- `app/api/src/ics/feeds.ts:51` calendrier du parent avec les reprises de chaque enfant.
- `app/api/src/records/policy.ts:100-102,173-175,341-355` l'employé ne lit et n'écrit que ses congés, pointages, messages et documents, et ne valide pas son congé. `:60-68` le praticien ne voit les propriétaires que des chevaux qu'il suit. `:391` un moniteur salarié peut créer **sa** fiche coaches (liée à sa fiche staff, tarif, note et `ext` imposés par le serveur, une seule).
- `app/api/src/pro/factures.ts:47` adresse objet mise à plat.
- `app/api/test/pro.test.ts` adapté à la règle praticien.

Front (`demo/modules`, dists reconstruits) :
- 11 modules : `D.me.X==='m001'|'s05'|'c01'|'s01'` ne déclenche plus la démo pour un vrai compte (`&&!(window.PL&&PL.personIds)`).
- `30-chevaux.js:108,122` le coût estimé est calculé (`CM(h)`), plus écrit sur le cheval ; un coût saisi est gardé.
- `70-coach-compet.js:356` mois courant et stats réelles sur l'écran Coachs. `:1858` `lcCoachRec` crée la fiche coaches du salarié à la première écriture (créneaux, présentation).
- `97-pro.js:380` pas de chip « undefined ».

## Non corrigés (à trancher ou hors périmètre)
- Facture d'un moniteur indépendant au club : fonction absente.
- Le praticien voit la santé et les soins de tous les chevaux.
- Lenteur des écrans Chevaux et Écurie 3D à 300 chevaux ; compteur de boxes plafonné à 120.
- `PL.make` enregistre des valeurs par défaut (« Hongre », 550 kg) sur les chevaux importés.
- L'adhérent ne peut ni ajouter un soin, ni un rappel, ni déposer son certificat.
- `POST /api/pay/invoice` : 409 avant le contrôle d'existence (zone `billing` : signalé seulement).
- Deux e-mails à l'invitation d'un membre (`welcome_member` et `invitation`).
- Le praticien ne peut pas ajouter de photo (403).
- Les ids d'import (`m001`, `s05`, `c01`) restent identiques à ceux de la démo : le front est protégé, mais changer `ID_FORMAT` (`src/import/schema.ts`) éviterait le piège.
- Erreurs tsc existantes dans `src/pro/routes.ts` (antérieures).

## Tests
`npx vitest run` : 43 fichiers, 424 tests, tous verts.

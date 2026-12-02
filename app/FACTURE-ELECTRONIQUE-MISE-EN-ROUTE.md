# Facture électronique : mise en route

Aujourd'hui, Stabl tourne en **mode essai** (`EINVOICE_PROVIDER=sandbox`). Les clubs peuvent tout essayer, mais rien ne part à l'administration ni à leurs clients. L'écran le leur dit clairement.

Pour passer en réel, il faut relier Stabl à **SUPER PDP**, la plateforme agréée par l'État que nous avons choisie. Cela prend environ une heure, en quatre étapes.

## Ce que fait Stabl, une fois branché

- **Factures aux professionnels** (propriétaire en société, haras, autre club) : Stabl envoie la facture Factur-X à SUPER PDP dès son émission. SUPER PDP la remet au client, puis Stabl affiche ce qui se passe : « Déposée », « Mise à disposition », « Approuvée », « Refusée »…
- **Ventes aux particuliers** (cours, forfaits, stages) : la facture part aussi chez SUPER PDP, marquée « B2C ». SUPER PDP calcule les totaux et les transmet à l'administration : c'est l'e-reporting. Aucun nom de cavalier ne part.
- **Encaissements** : quand une facture de prestation est payée, Stabl prévient SUPER PDP (statut « Encaissée »). Cela alimente l'e-reporting des paiements.
- **Factures fournisseurs** (foin, maréchal, vétérinaire) : elles arrivent toutes seules dans Facture électronique et dans les achats. Le gérant les valide, les conteste ou les refuse, et le fournisseur est prévenu.
- **Annuaire** : au raccordement, Stabl inscrit le SIREN du club dans l'annuaire national. Ses fournisseurs savent ainsi où lui envoyer ses factures.

Chaque club a **son propre compte SUPER PDP**, gratuit jusqu'à 1 000 factures par mois. Stabl n'agit pour le club qu'avec son autorisation.

## Étape 1 : ouvrir le compte Stabl chez SUPER PDP

1. Allez sur **superpdp.tech** et créez un compte au nom de votre société.
2. Dans votre espace, créez une **application** (on parle aussi d'« application OAuth »). C'est ce qui permet à Stabl d'agir pour vos clubs. Remplissez :
   - nom : **Stabl** ;
   - adresse de retour : **`https://app.stablapp.fr/api/einvoicing/callback`** (à recopier exactement).
3. SUPER PDP vous donne deux codes : un **identifiant** (client_id) et un **secret** (client_secret). Gardez-les dans votre gestionnaire de mots de passe. Le secret ne doit jamais circuler par e-mail.

Conseil : créez d'abord une application de **test**, rattachée à une entreprise de test (bac à sable). Faites l'étape 4 avec elle, puis recommencez avec l'application réelle.

## Étape 2 : donner la clé à Stabl

La clé, c'est les deux codes collés ensemble, séparés par deux-points : `identifiant:secret`.

Depuis le dossier du projet, au moment du déploiement :

```
export EINVOICE_API_KEY="identifiant:secret"
export EINVOICE_PROVIDER=superpdp
APP_URL=https://app.stablapp.fr bash app/api/scripts/deployer.sh
```

Le script enregistre la clé sans l'afficher, puis met Stabl en ligne avec SUPER PDP.

Autre possibilité, à la main :
- `cd app/api && npx wrangler secret put EINVOICE_API_KEY`, puis collez `identifiant:secret` ;
- remplacez `"EINVOICE_PROVIDER": "sandbox"` par `"EINVOICE_PROVIDER": "superpdp"` dans `app/api/wrangler.jsonc` ;
- `npx wrangler deploy`.

Pour vérifier, ouvrez l'admin Stabl, rubrique Réglages. La ligne « Facture électronique » doit être verte : plateforme agréée oui, clé d'API oui.

## Étape 3 : ce qui change pour les clubs

- Les clubs qui s'étaient raccordés en mode essai voient : « Votre structure était raccordée au mode essai. Raccordez-la maintenant à la plateforme agréée. » Leurs anciennes factures d'essai ne partent pas.
- Chaque gérant ouvre **Finances › Facture électronique** :
  1. il vérifie son SIREN ;
  2. il laisse l'interrupteur activé ;
  3. il clique sur **Raccorder**.

  Il arrive chez SUPER PDP, où il crée son compte gratuit (ou se connecte) et autorise Stabl. Il revient ensuite tout seul sur Stabl, avec le message « Votre structure est raccordée ».
- Si le gérant se connecte chez SUPER PDP avec le compte d'une **autre** entreprise que son club, Stabl refuse le raccordement et lui explique pourquoi (les SIREN ne correspondent pas).
- Au raccordement, les factures aux professionnels restées « en attente » partent. Stabl ne renvoie pas le reste de l'historique : ni les ventes aux particuliers d'avant le raccordement, ni ce qui est passé par le mode essai.

## Étape 4 : le premier essai, à faire vous-même

Faites-le avec l'application de test et un club de démonstration :

1. Raccordez le club : vous devez voir « Inscrite à l'annuaire » ou « Inscription à l'annuaire en cours ».
2. Dans Facturation, créez une **Nouvelle facture**, choisissez **Professionnel**, saisissez un vrai SIREN de test, puis émettez-la. Dans les minutes qui suivent, l'état passe à « Déposée », puis « Mise à disposition ».
3. Créez une facture **Autre particulier**. Elle doit apparaître comme « Vente à un particulier : comptée dans l'e-reporting ».
4. Encaissez la facture du particulier, puis cliquez sur **Synchroniser maintenant**.
5. Depuis l'espace SUPER PDP de l'entreprise de test, envoyez une facture au club. Elle arrive dans « Factures de vos fournisseurs ». Refusez-la avec un motif, puis vérifiez chez SUPER PDP que le refus est arrivé.

Deux points à regarder de près pendant cet essai, car la documentation de SUPER PDP ne les détaille pas entièrement :
- **Paiement partiel** : le statut « Encaissée » envoyé pour un acompte (montant et taux de TVA). Un paiement complet est sans risque.
- **Facture refusée par la plateforme** : si SUPER PDP refuse un fichier, le message s'affiche en clair sur la facture. Envoyez-le-nous : cela voudra dire qu'une règle de contrôle a changé.

Si un problème survient, revenez en mode essai : remettez `EINVOICE_PROVIDER=sandbox` et redéployez. Rien n'est perdu.

## Déjà vérifié de notre côté

- Les factures Factur-X (profil EN 16931) passent sans erreur le validateur officiel **Mustang**, règles françaises comprises : 10 cas sur 10. Les cas testés : TVA multitaux, particulier, avoir, acompte et facture finale, franchise en base 293 B, association exonérée.
- Les mentions obligatoires sont présentes : SIREN du client, adresse de livraison, catégorie d'opération (biens, services ou les deux), option pour la TVA sur les débits, mention 293 B, numérotation continue sans trou, pénalités de retard et indemnité de 40 €.
- Le dialogue avec SUPER PDP est couvert par des tests automatiques qui rejouent les réponses de leur documentation : autorisation, envoi, statuts, réception, annuaire, refus et jeton expiré.
- Un parcours complet est rejoué dans un vrai navigateur : `node app/api/scripts/parcours-facture-electronique.mjs`.

## Ce qui reste à faire

- Faire valider le plan de comptes et les mentions par un expert-comptable (voir COMPTES-A-CREER.md, section 5).
- Inscrire votre propre entreprise sur une plateforme agréée, pour recevoir vos factures fournisseurs. Le compte gratuit SUPER PDP suffit.

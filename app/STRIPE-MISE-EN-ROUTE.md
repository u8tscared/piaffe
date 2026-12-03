# Stripe : mise en route (ce que vous seul pouvez faire)

Tout le reste est déjà programmé et testé. Comptez une heure. Les noms des menus sont ceux du tableau de bord Stripe en anglais (entre parenthèses, le libellé français quand le tableau de bord est en français).

État au 03/12/2026 : clé de **test** posée. Depuis le 03/12, **l'appli crée elle-même les deux webhooks et le catalogue** dans les 10 minutes qui suivent la pose d'une clé (test ou réelle) : il n'y a plus de secret `whsec_…` à copier ni de script à lancer. L'état se lit dans l'admin, Réglages, carte Stripe.

---

## 1. Passer le compte en mode réel

1. Sur dashboard.stripe.com, cliquez **Activate payments** (Activer les paiements) en haut de l'écran.
2. Remplissez : entrepreneur individuel, SIREN 934 733 122, adresse, IBAN professionnel, nom affiché sur les relevés : **STABL**.
3. **Settings › Payment methods** (Paramètres › Moyens de paiement) : laissez **Cartes** et activez **SEPA Direct Debit** (Prélèvement SEPA).
4. **Settings › Billing › Customer portal** (Portail client) : activez-le ; cochez « changer d'offre », « mettre à jour le moyen de paiement », « résilier à la fin de la période », « voir les factures ». Enregistrez.
5. Ne touchez pas à **Stripe Tax** (franchise de TVA).

## 2. Activer Connect (pour que les clubs encaissent leurs adhérents)

1. Menu **Connect** › **Get started** (Commencer).
2. Choisissez **Platform** (Plateforme) : « les clubs encaissent eux-mêmes, avec leur propre tableau de bord Stripe ».
3. Quand Stripe demande qui paie les frais : **the connected account** (le compte connecté). Qui gère les pertes : **Stripe**.
4. **Settings › Connect › Platform profile** puis **Branding** (Image de marque) : nom **Stabl**, logo, couleur. C'est ce que verront les gérants pendant l'activation.

Rien d'autre : chaque club crée son compte depuis l'appli (écran « Paiements en ligne »).

## 3. Créer la clé secrète du mode réel

1. Passez le tableau de bord en mode réel (interrupteur « Test mode » / bac à sable désactivé).
2. **Developers › API keys** (Développeurs › Clés API) › **Create restricted key** (Créer une clé restreinte), nom « Stabl serveur ». Mettez en **Write** (écriture) : Customers, Checkout Sessions, Customer portal, Products, Prices, Coupons, Promotion codes, Tax rates, Subscriptions, Payment Intents, Setup Intents, Payment Methods, Refunds, Accounts, Account Links, Customer balance transactions, **Webhook Endpoints**. Laissez le reste à **None**.
   Si un jour Stripe refuse une action « au nom d'un compte connecté », remplacez simplement cette clé par la clé secrète standard (`sk_live_…`) de la même page.
3. Copiez la clé (`rk_live_…`) et enregistrez-la sur le serveur, depuis `app/api` :
   ```
   npx wrangler secret put STRIPE_SECRET_KEY
   ```

## 4. Webhooks et offres : automatiques

Rien à faire. Dans les 10 minutes qui suivent la pose de la clé, le serveur :
- crée le webhook « plateforme » (`https://app.stablapp.fr/webhooks/stripe`) et le webhook « Connect » (`https://app.stablapp.fr/webhooks/stripe-connect`) avec exactement les bons événements, et garde leurs secrets de signature en base ;
- crée les produits Essentiel, Club et Domaine, leurs prix mensuels et annuels et les coupons (sans doublon).

Un webhook qui existe déjà à la bonne adresse n'est pas recréé. En cas d'échec (clé sans le droit Webhook Endpoints, par exemple), le serveur réessaie toutes les heures. Les variables `STRIPE_WEBHOOK_SECRET` et `STRIPE_CONNECT_WEBHOOK_SECRET` restent acceptées si elles sont posées.

Sans le webhook Connect, l'argent arriverait bien chez le club, mais Stabl ne le saurait pas : c'est pour cela qu'il est maintenant créé tout seul.

## 5. Facultatif

- **Secret d'administration** (accorder un tarif spécial à un club) : `npx wrangler secret put BILLING_ADMIN_SECRET` avec 24 caractères ou plus au hasard.
- **Codes promo** : **Product catalog › Coupons** (Catalogue de produits › Coupons), ouvrez « Lancement Stabl » › **Create promotion code** (Créer un code promotionnel).

## 6. Vérifier (5 minutes)

1. Dans l'appli, compte gérant d'essai : **Abonnement** › **Choisir Club** : la page Stripe s'ouvre, l'essai est repris (aucun débit avant sa fin).
2. **Paiements en ligne** › **Activer avec Stripe** : le formulaire Stripe s'ouvre ; au retour, l'écran affiche « En attente de vérification par Stripe », puis « Les paiements en ligne sont actifs ».
3. Émettez une facture de 1 € à votre propre adresse, payez-la par le bouton de l'e-mail, puis remboursez-la depuis la fiche de la facture.
4. Dans **Developers › Webhooks**, onglet **Event deliveries** des deux webhooks : tout doit être en « Delivered » (200).

Le robot `app/api/scripts/parcours-paiements.mjs` rejoue tous ces parcours en local avec un faux Stripe (`scripts/faux-stripe.mjs`) : aucune clé nécessaire.

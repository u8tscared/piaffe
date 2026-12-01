# Démo honnête et adaptée au club (30/11/2026)

Retour d'une cavalière (Caliste, BTS agricole) après avoir vu la démo :
- trop chargée pour une écurie ordinaire, beaucoup de fonctions ne servent qu'aux écuries très équipées (litres bus aux abreuvoirs, température de l'écurie, niveau du silo, rythme cardiaque au repos) ;
- conseils de rotation des prés sans base (charge en UGB poney ou cheval, type de sol, hauteur de repousse) ;
- hauteurs d'épreuves de concours fausses ;
- « tu peux vraiment être relié à l'IFCE ? » ;
- un employé reçoit-il vraiment une alerte « rentrer Caramel au box à 16 h 30 » ?

Règle : **la démo ne montre comme disponible que ce qui marche vraiment ou marchera avec un simple réglage du club.** Tout le reste est retiré, ou marqué « Bientôt » sans faux chiffre.

## Outils du socle (`core/honnete.js`)

- `P.feat('capteurs')` : vrai si la fonction sert à ce club. Clés : `reprises`, `pensions`, `poneys`, `compet`, `elevage`, `cameras`, `capteurs`. Sans type de club choisi, tout est vrai.
  - `capteurs` = tout ce qui vient d'un équipement connecté (abreuvoirs, silo, sondes de température ou d'humidité, ceinture ou capteur cardio, compteur, balance connectée…). **Ces données n'existent pas encore** : quand `P.feat('capteurs')` est faux, rien ne doit en parler (ni carte, ni phrase, ni alerte, ni chiffre dans le résumé). Quand il est vrai, montrer la carte avec `P.soon()` et sans valeurs inventées présentées comme mesurées, ou avec `P.soonBox(titre, texte)`.
  - `cameras` : même règle (pas encore de caméra reliée).
  - `reprises`, `pensions`, `poneys`, `compet`, `elevage` : masquer les blocs qui n'ont pas de sens pour le club (ex. bloc « reprises du jour » si `!P.feat('reprises')`).
- `P.soon(texteInfobulle)` : pastille « Bientôt ». `P.soonBox(titre, texte)` : encadré « pas encore disponible ».
- `P.how` : bouton « Comment c'est calculé ».
  ```js
  P.how.def('rotation-pres',{title:'Rotation des prés : comment c’est calculé',
    intro:'…phrase simple…',
    params:[{k:'ugbCheval',l:'Cheval de selle adulte',unit:'UGB',v:0.71,help:'INRA 2012'},
            {k:'sol',l:'Type de sol',v:'portant',opts:[['portant','Sain, portant'],['humide','Humide, se marque vite']]}],
    steps:function(v){return ['Charge = '+…]},   // ou un tableau de lignes HTML
    sources:[['IFCE, Le cheval à l’herbe (2016)','https://…']],
    legal:'Repères indicatifs. …'});
  // dans le rendu :
  '<div class="ch"><h3>Rotation</h3>'+P.how.btn('rotation-pres')+'</div>'
  // et pour calculer :
  var v=P.how.vals('rotation-pres'); v.ugbCheval …
  ```
  Le club change les valeurs dans la feuille, elles sont gardées (`P.prefs`) et l'écran se redessine.
  Chaque calcul qui produit un conseil ou un chiffre qui engage (charge des prés, ration, charge de travail d'un cheval, marge, TVA, coût d'une pension, prix conseillé, prévisions…) doit avoir son bouton, des sources réelles (aucune source inventée), et un avertissement quand c'est utile (fiscal, vétérinaire, réglementaire : « repère indicatif, à vérifier avec votre comptable / vétérinaire »).
- `P.real()` : vrai club (application réelle). Ne pas casser ce qui existe déjà pour `P.real()`.

## Ce qui n'existe pas encore (vérité au 30/11/2026)

- Aucune liaison IFCE / SIRE : on ne « vérifie » ni ne « remplit » une fiche depuis l'IFCE. Ce qu'on peut dire honnêtement : saisie du n° SIRE et du n° de puce, lien vers la fiche publique du cheval sur infochevaux.ifce.fr pour la consulter soi-même. Retirer « Stabl interroge l'IFCE », « vérifiée à l'instant », « complétées par l'IFCE ».
- Aucune liaison FFE : pas d'envoi de licences, d'engagements ni de galops à la FFE. Stabl prépare la liste, le club la saisit sur FFE Club SIF / FFE Compet. Une demande d'agrément « solution technique » est en cours (dire « en cours de demande », jamais « agréé »).
- Pas de SMS (« Bientôt »). Les e-mails marchent. Depuis le 1/12/2026, les notifications sur le téléphone EXISTENT pour les rappels (Web Push, appli installée sur l'écran d'accueil, iOS 16.4+ ou Android) : `PL.push` dans app/web/live/18-push.js. Elles marchent une fois l'API déployée avec ses clés VAPID.
- Règle du 1/12 : ce qui n'existe pas encore reste visible avec « Bientôt », jamais retiré ; on garde la partie utile (ex. n° de puce saisi, vérification IFCE « Bientôt »).
- Pas de caméras, pas de capteurs, pas de ceinture cardio, pas de banque reliée, pas de paie.
- Stabl AI : en démo, réponses préparées. Ne pas prétendre plus.

## Méthode pour les sous-agents

- Chacun ne modifie **que ses fichiers** de `demo/modules/`. Ne touchez pas `core/`, ni les fichiers des autres.
- Construire et tester sans gêner les autres : `node tools/build.js --out=MONID --only=NN` (depuis `demo/`), puis ouvrir `dist/preview-MONID.html` avec Playwright (déjà installé : `require('playwright')`, `chromium.launch()` sans option). Avant les tests, dans la page : `P.applyProfile('simple',{silent:true})` ou un autre type, puis `P.go('ecran')`.
- Contrôle final : `PREVIEW=preview-MONID node tools/check.js desktop` (0 écran avec problème attendu) puis `phone`.
- Pas de commit : laissez les fichiers modifiés, le fil principal publie.
- Écrivez votre liste dans `research/12-factice-MONID.md` : pour chaque élément, l'écran, ce qui était affiché, ce que vous avez fait (retiré, Bientôt, rendu réglable, corrigé), en français simple.

# Essai contractuel isolé — mode d'emploi

> État historique du premier lot. Pour les PDF et les opérations TEST préparées
> ensuite, les limites actuelles et la procédure administrative manuelle,
> consulter [TEST_CONTRACT_OPERATIONS.md](TEST_CONTRACT_OPERATIONS.md).
> Les descriptions ci-dessous ne réécrivent pas le protocole immuable accepté.

## Portée exacte

Branche de destination : `warboost-free-account-preview-20261117`.
Point de départ distant constaté : `03395bcdf0ca6aa6df75e218d3614f3251cdb39c`.
Pas de fusion de la branche commerciale. Les trois pages modifiées à distance
après `2cdbc5c` sont conservées sans changement.

Les modules contractuels utiles de `d7a1837` sont portés et adaptés. Les fichiers
de paiement `commercial-pro.js`, `stripe-test.js`, `stripe-test-payment-flow.js`
et les contrôles pays existants ne sont pas remplacés. L'ancien Checkout
hébergé reste retiré ; le Payment Element TEST reste distinct.

La migration `migration_v2_5_34_test_contracts.sql` est déjà appliquée selon le
propriétaire. Elle n'est ni recopiée, ni réexécutée, ni remplacée. Aucun nouveau
schéma n'est requis par ce correctif.

## Déploiement manuel TEST seulement

Sur le projet Vercel **warboost-staging-isolated** uniquement, sélectionner le
commit vérifié de la branche TEST. Ne pas sélectionner le projet commercial.
`git.deploymentEnabled` est désormais explicitement `false` pour les branches
TEST et commerciale : ce push n'est pas une demande de déploiement.

Prérequis serveur :

- `WARBOOST_COMMERCIAL_MODE=test` ;
- `SUPABASE_URL=https://zaioadmbhqzeihkvdjsd.supabase.co` ;
- clés publiques/serveur du même Supabase TEST, jamais celles de production ;
- `WARBOOST_APP_URL=https://checkout-test.warboost.fr` ;
- variables Stripe TEST existantes pour le paiement, sans recréer produit/prix.

Le registre ne nécessite pas de nouveau booléen d'activation : les trois
conditions serveur exactes ci-dessus, l'authentification et un compte dédié
sont obligatoires. `WARBOOST_TEST_CONTRACTS_ENABLED=false` permet de le couper.
Aucune de ces conditions n'autorise LIVE.

Utiliser exclusivement un compte Auth fictif créé dans **WarBoost-Test**, avec
`app_metadata.warboost_contract_test=true` posé par l'administration serveur.
Ne pas modifier un compte réel ou transformer un profil de joueur existant.
Le marqueur n'est jamais accepté depuis un formulaire ou `user_metadata`.
Un compte connecté non marqué reçoit `TEST_SYNTHETIC_ACCOUNT_REQUIRED`.
Les comptes fictifs de l'intégration ont été créés avec ce protocole ;
leurs mots de passe aléatoires ne sont ni journalisés ni conservés.
Pour l'essai manuel, créer un compte fictif dédié dont le testeur définit le
mot de passe dans l'outil Auth de TEST, sans le publier dans le dépôt.

## Parcours utilisable après déploiement manuel

1. Se connecter au compte fictif dédié sur le domaine TEST.
2. Dans Compte WarBoost / section PRO, ouvrir **Protocole contractuel TEST**.
3. L'ouverture appelle explicitement `contract_test_initialize` : insertion
   idempotente d'un seul document synthétique français immuable, avec le
   bandeau **NON CONTRACTUEL / TEST**. Ce document n'est pas des CGV commerciales
   approuvées et n'est jamais publié comme une page légale.
4. Lire le texte, cocher explicitement puis accepter. Le serveur conserve le
   texte intégral, sa version, son SHA-256 et l'horodatage PostgreSQL.
5. Consulter/télécharger son document JSON. Le téléchargement ne crée aucun
   accusé de réception. L'accusé explicite d'un événement enregistré est une
   action distincte, sans prétention d'email ou de certification juridique.
6. Sur clic volontaire, reprendre le **paiement TEST existant**. Le panneau ne
   déclenche ni paiement, ni analyse IA. Ses contrôles pays/taxe/prix restent
   applicables ; aucun pays non autorisé n'est ajouté.
7. Après une facture réellement payée par le parcours applicatif TEST,
   utiliser la synchronisation de commande. Le serveur retrouve la facture
   depuis le client et l'abonnement du compte : pas de saisie d'identifiant
   arbitraire. Il vérifie TEST, 499 EUR centimes, ligne unique, prix inclusif,
   produit attendu et antériorité de l'acceptation.
8. La rétractation TEST utilise le contrat ainsi confirmé : prévisualiser,
   confirmer avec un jeton de 15 minutes, relire le reçu horodaté.
   Les doublons rendent le même reçu ; aucune annulation/remboursement n'est
   prétendue. Une demande tardive est conservée pour examen juridique.
9. **Gérer la facturation** conserve la résiliation via le portail existant,
   distincte de la rétractation.

Le panneau se vide à la déconnexion, au changement de compte et au passage
en arrière-plan. Les réponses périmées sont ignorées. Il ne stocke rien en
localStorage et n'envoie ni analyse IA ni données de scans.

Le protocole est explicitement **français et non contractuel** ; il n'est pas
présenté comme une traduction juridique des 23 locales. La localisation
existante de l'application n'est pas refaite. Les commandes, aides et statuts
du panneau sont désormais localisés dans les 23 variantes de l'interface ;
le texte original accepté et les téléchargements restent inchangés.

### Présentation du panneau et pays de facturation

Les étapes, boutons et statuts remplacent l'affichage principal de JSON,
d'empreintes et d'identifiants. Seul un code d'erreur au format borné peut
figurer dans un détail technique initialement replié. Les dates suivent la
locale choisie et le fuseau local de l'appareil.

À l'ouverture explicite, une lecture du document sélectionné recharge les
événements déjà enregistrés. Un paiement déjà confirmé désactive le raccourci
de paiement : aucun nouvel abonnement ni nouvelle acceptation n'est demandé
pour afficher ces preuves. La rétractation enregistrée reste distincte du
remboursement, de l'annulation et de l'email. Les paramètres de facture ne
sont jamais présentés comme un document de facture ou un PDF disponible.

Les pays restent exclusivement ceux renvoyés par la configuration serveur.
Leurs noms sont localisés avec `Intl.DisplayNames`, triés dans la locale,
sans changement des valeurs ISO ni des contrôles de paiement. L'aide précise
qu'un pays déclaré ne constitue pas une vérification Stripe.

Cette correction d'affichage n'a appelé ni Supabase ni Stripe et n'a modifié
aucun contrat ou abonnement existant. Les nouvelles vérifications sont
locales/simulées ; elles ne remplacent pas les preuves externes du propriétaire.

## Facture, remboursement, notifications : état réel

Le préparateur français refuse un pays/régime/prix non approuvé et la référence
juridique hors décembre 2026. Il retourne des paramètres candidats, dont la
mention 293 B, sans taux artificiel de 0 %. Il exige les preuves serveur de
la table dédiée, rattachées au contrat, pour la phase initiale ou renouvellement.
Il ne modifie pas le calcul Stripe Tax existant, ne crée/finalise/envoie pas
de facture et ne produit pas de PDF. L'objet manuel externe impayé fourni
antérieurement n'est ni réutilisé comme commande payée, ni recréé.

La rétractation retourne réellement `recorded=true`, `refunded=false`,
`email_sent=false` et `cancellation_status=not_executed`. La base conserve le
reçu ; un email n'est pas inventé. Aucun fournisseur de notification n'est
configuré dans Replit ; les variables distantes Vercel n'ont pas été lues.
Le compte fictif n'a aucun destinataire réel.

Les clés Stripe TEST sont annoncées présentes dans Vercel mais ne sont pas
disponibles dans cet espace Replit. Le connecteur Stripe n'y est pas connecté.
Ainsi aucune facture applicative payée, aucun PDF, remboursement ou résiliation
Stripe réel TEST n'a pu être vérifié depuis cette intervention. La nouvelle
version ne peut être éprouvée sur le domaine TEST avant son déploiement manuel,
explicitement laissé au propriétaire.

La collecte/validation juridique des preuves pays, leur réservation par
tentative et un verrou effectif avant chaque renouvellement restent absents.
Le nouvel évaluateur ne remplace pas ces mécanismes et ne désactive pas les
protections du Payment Element existant. `precharge_country_guard` reste faux.
Ne pas déclarer un contrôle de renouvellement réel démontré.

## Vérifications reproductibles

- `node scripts/verify-isolated-contract-db.mjs` : intégration réelle Supabase
  TEST, véritables Auth et `/api/pro`, exclusivement avec les secrets
  `WARBOOST_TEST_SUPABASE_*`. Crée des comptes fictifs et conserve leurs seules
  données d'essai ; aucun appel Stripe, migration, email ou suppression.
  Les noms/identifiants/mots de passe/tokens ne sont pas imprimés.
- `node --test scripts/verify-contract-test-integration.mjs` : tests serveur
  ciblés avec fournisseurs simulés, y compris commande et rétractation.
- `npm run test:stripe-setup-flow`, `npm run test:stripe-setup-ui` :
  non-régression ciblée du paiement TEST existant.
- `npm run check`, `npm run build:web`, `npm run test:web-build`.
- `WARBOOST_UI_FIXTURE=1 node scripts/serve-contract-ui-fixture.mjs` :
  fixture navigateur du **module UI seulement**, API simulée et aucun accès
  Auth/Stripe/base. Ce serveur de test n'est pas inclus dans le build web et
  ne contient aucune route API de l'application ou contournement d'auth.

Les résultats précis sont à lire dans le compte rendu de livraison : ne pas
assimiler la fixture UI à un achat réel, ni l'acceptation persistée réellement
dans Supabase à une confirmation de commande payée ou une remise légale certifiée.

### Résultats enregistrés dans cette intervention

- **12 contrôles PASS contre Supabase TEST réel**, dernier passage : 33 requêtes
  HTTP Supabase, aucun appel Stripe et aucune migration. Auth réel, compte
  dédié vérifié côté serveur, insertion idempotente du protocole, acceptation
  horodatée, relecture exacte, refus inter-comptes et accès direct RLS refusé.
  Sans commande payée, la prévisualisation de rétractation est bien refusée.
- **19 tests serveur ciblés PASS**, fournisseurs simulés ; commande de 499,
  rétractation et contrôles négatifs. Ce ne sont pas des transactions Stripe.
- Non-régression Payment Element : **17 cas serveur PASS**, **15 cas UI PASS**.
  Deux assertions structurelles trop strictes ont été adaptées au routage
  contractuel authentifié ajouté avant le contrôle bêta ; les contrôles métier
  existants ne sont pas retirés.
- `npm run check`, `npm run build:web`, `npm run test:web-build` : **PASS**.
  Sortie : 9 pages, 156 modules navigateur. Modules serveur, scripts et document
  interne exclus du web. Les pages téléversées par le propriétaire sont intactes.
- Navigateur mobile 402 × 874, **module avec API simulée** : acceptation,
  document, téléchargement sans accusé automatique, rétractation en deux temps,
  reçu sans faux remboursement/email, fermeture, déconnexion, erreur réseau et
  absence de débordement horizontal vérifiés. Un affichage d'événements périmé
  après synchronisation a été corrigé puis contrôlé de façon ciblée : accusé
  explicite présent, un seul appel ; absence de preuve pays affichée sans fausse
  facture. Ce n'est pas le parcours de paiement applicatif réel.
- Depuis Replit, le domaine TEST répond à la consultation HTTP de `/api/health`
  par une redirection vers la protection SSO Vercel. Aucun contournement tenté ;
  la nouvelle version n'y a pas été déployée ni testée authentifiée.
- **12 fonctions API**, protections LIVE conservées, auto-déploiement des deux
  branches explicitement désactivé.

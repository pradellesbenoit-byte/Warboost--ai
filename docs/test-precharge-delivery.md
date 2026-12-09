# Livraison : contrôles pays et taxes, TEST uniquement

## Destination vérifiée

- Branche demandée : `warboost-free-account-preview-20261117`.
- Base demandée conservée : `6ec236f83df718fe096c65dc939ca1b566093360`.
- État distant plus récent conservé : `2794e4c80bbb9d964e2766b517e82bb335159c0f`.
- Commit créé et poussé sans forcer :
  [`655235d68a134aad6e9b2cfe62e047ae09521eab`](https://github.com/pradellesbenoit-byte/Warboost--ai/commit/655235d68a134aad6e9b2cfe62e047ae09521eab).
- `git ls-remote` confirme ce commit sur la seule branche TEST.
- Aucun push de la branche commerciale, aucun déploiement. Le fichier Vercel
  existant conserve `deploymentEnabled=false` pour les deux branches.

Les modifications applicatives ont été réalisées dans le worktree TEST existant,
pas dans l'application commerciale de ce dossier racine. Le patch versionné
`deliveries/test-precharge-country-tax.patch` conserve les dix fichiers du
commit dans la livraison de cette tâche, sans dépendre du dossier local ignoré.
Ce patch est une archive, **pas** une migration ni une consigne de l'appliquer à
la branche commerciale.

## Résultat

Les pays manquants ou contradictoires restent refusés. Pour les autres cas,
la préparation d'un nouvel abonnement et la restitution d'un secret de paiement
sont bloquées tant que validation indépendante du pays, réservation des preuves
et contrôle de chaque renouvellement ne sont pas disponibles. Les SetupIntents
sans débit, le prix de 499 centimes EUR, les pays dynamiques/localisés et les
droits PRO gratuits des testeurs sont préservés.

Les évaluations de preuve et les paramètres de facture ne prétendent plus
autoriser un débit. Une preuve relue, modifiée ou révoquée est refusée avant
la lecture du catalogue. Les PDF, la rétractation, les emails, les pages légales
et la migration contractuelle existante n'ont pas été remplacés.

**Limites :** aucun contrôle rétroactif d'un secret déjà remis, aucun arrêt des
renouvellements Stripe existants, aucun test Stripe réel et aucun déploiement.
Le code distant en service ne change donc pas à la suite de ce seul push.
`precharge_country_guard=false`, aucune activation LIVE ou Managed Payments.

## Vérifications exécutées

Dans le worktree TEST :

- `npm run test:precharge-guard` : **6 groupes réussis**, données et HTTP simulés.
- `npm run test:stripe-setup-flow` : **7 cas réussis**, **10 anciens scénarios de
  création explicitement non exécutés**, sans contournement du verrou.
- `npm run test:stripe-setup-ui` : **15 cas réussis**, Stripe simulé.
- `npm run test:billing` : réussi, base locale PGlite et fournisseur simulé.
- `node --test scripts/verify-contract-test-integration.mjs` : **19 cas réussis**.
- `node --test scripts/verify-contract-test-ux.mjs` : réussi.
- `npm run check`, `npm run build:web`, `npm run test:web-build` : réussis,
  9 pages et 159 modules navigateur, sources serveur exclues.
- Démarrage local de l'application TEST sur 8080 : sans erreur de démarrage.
  Capture du chargement public uniquement ; **interface connectée non vérifiée
  visuellement**. Le refus du paiement est couvert côté serveur avec HTTP simulé.
  Serveur temporaire arrêté après vérification.
- `git diff --check` : réussi ; aucune modification des pages légales, du
  préparateur français, de l'interface contractuelle ou des migrations.

Les quatre pays du banc sont des données synthétiques ; la configuration
distante n'a été ni lue ni changée. Aucun paiement, abonnement, facture, email,
migration ou test-clock réel n'a été créé.

## Documentation officielle et option commerciale

L'étude datée du 2 décembre 2026, les limites de Tax/localisation/finalisation,
les sources Stripe et l'option Managed Payments sont dans
[`docs/TEST_PRECHARGE_COUNTRY_TAX.md` sur le commit TEST](https://github.com/pradellesbenoit-byte/Warboost--ai/blob/655235d68a134aad6e9b2cfe62e047ae09521eab/docs/TEST_PRECHARGE_COUNTRY_TAX.md).

Managed Payments reste une option soumise à éligibilité Stripe et décision
propriétaire : 3,5 % du total taxes incluses en sus du traitement, Billing à
0,7 % indiqué sur la page consultée et autres frais éventuels. Ce n'est pas
un devis, une activation ou une promesse de conformité mondiale.

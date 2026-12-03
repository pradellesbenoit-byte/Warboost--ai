# Réconciliation fournisseur — TEST uniquement

## Origine et périmètre

Le propriétaire a confirmé le 3 décembre 2026 un remboursement manuel intégral
de 499 centimes EUR et une annulation dans Stripe TEST. Ce sont des preuves
externes transmises, pas des appels fournisseur réalisés par cette intervention.
Le défaut était reproductible dans le code : retour anticipé de la commande
historique, lecture du seul registre local et refus des remboursements externes
dans l'exécuteur financier. Cet exécuteur reste strict et n'est pas contourné.

## Fonctionnement

- Ouverture du contrat et « Vérifier la commande » : relecture fournisseur,
  exclusivement GET. Le contrat authentifié détermine tous les identifiants.
- Contrôles existants du client, abonnement, facture TEST, métadonnées de
  propriétaire et paiement historique conservés. Contrôles supplémentaires :
  PaymentIntent, Charge, facture, client, devise EUR, paiement reçu 499,
  remboursement complet `succeeded`, total remboursé et liste exhaustive cohérents.
- Le champ `livemode` peut manquer sur un Refund de l'API épinglée. Son parent
  Charge et le PaymentIntent doivent explicitement être TEST. Un Refund LIVE
  est refusé. Aucun succès déduit du seul identifiant transmis par le propriétaire.
- Remboursements partiels, multiples, en attente, incohérents ou réseau
  indisponible : pas de nouvelle preuve positive ni de statut périmé affiché.
- Observation immuable, horodatée par SQL, dédupliquée par contrat/contenu,
  origine `external` ou `warboost` vérifiée contre l'identifiant d'opération local.
  Paiement et demande de rétractation originaux restent intacts.
- Même verrou transactionnel que l'exécution financière : refus d'un travailleur
  actif, d'une preuve régressive ou contradictoire. Un remboursement externe
  intégral vérifié clôt le registre si l'abonnement est annulé ; une reprise
  financière s'arrête avant tout DELETE/POST.
- L'abonnement TEST lié devient `canceled` localement. Le calcul PRO existant
  est relu dans l'interface ; les éventuels droits bêta indépendants sont conservés.
- Les webhooks existants signés relisant un abonnement TEST désormais annulé
  peuvent rapprocher ses contrats sur le site isolé. Les erreurs imposent une
  reprise webhook. Aucun nouvel événement Refund n'est ajouté à la configuration :
  l'ouverture/actualisation reste nécessaire si aucun nouvel événement n'arrive.

## Prérequis de déploiement manuel TEST

Appliquer **uniquement à WarBoost-Test**, après revue :
`supabase/migration_v2_5_36_test_settlement_observations.sql`.
Puis déployer manuellement le commit sur le projet Vercel TEST existant.
Les migrations v2_5_34/v2_5_35 ne sont pas rejouées.
La nouvelle migration n'a été exécutée que dans PGlite local, pas sur Supabase.
Pas de nouvelle clé, variable, fonction Vercel ou autorisation d'exécution
financière nécessaire pour la réconciliation. Sans cette migration, le panneau
signale le schéma indisponible, sans inventer de réussite.

## E-mails

Le mécanisme existant a été relu : journal idempotent, capacité d'envoi désactivée,
aucun adaptateur serveur autorisé. Aucun envoi à `example.invalid` ou à un client.
Il manque toujours le choix/autorisation du transport de la boîte professionnelle,
ses paramètres sécurisés (hôte/port/TLS et authentification selon fournisseur),
un expéditeur autorisé et un destinataire TEST contrôlé ; puis l'adaptateur avec
rapprochement des réponses ambiguës. Un simple paramètre ne crée pas ce transport.
La réception n'est jamais déduite de l'acceptation par un fournisseur.

## Validation

Tests nouveaux : lecture Stripe simulée, vraies fonctions SQL des migrations
v2_5_35/v2_5_36 dans PostgreSQL embarqué PGlite, concurrence, preuves immuables,
RLS, refus inter-comptes, clôture empêchant une seconde opération, conservation
des droits bêta et affichage dans les 23 locales. Aucun paiement, abonnement,
remboursement, annulation ou e-mail fournisseur exécuté.
L'état réel après déploiement restera à vérifier sur le compte TEST existant.
Les règles fiscales, le bouton facture validé, les prix et le LIVE sont inchangés.

Résultats de la passe finale ciblée :
- `node --test scripts/verify-test-settlement-reconciliation.mjs` : 30 cas PASS.
- Sélection `settlement|UI shows cancellation` dans
  `scripts/verify-test-contract-download-ui.mjs` : 25 cas PASS.
- Sélection `real HTTP auth routes|23 locale labels` dans
  `scripts/verify-test-contract-operations.mjs` : 2 cas PASS.
- Syntaxe, `git diff --check`, `npm run build:web` et
  `npm run test:web-build` : PASS ; 12 fonctions API, déploiement automatique OFF.
- Une première assertion de longueur minimale de traduction a été corrigée
  pour vérifier le contenu « PRO » plutôt qu'une longueur inadaptée au chinois.
  Aucun échec non corrigé dans la passe finale.

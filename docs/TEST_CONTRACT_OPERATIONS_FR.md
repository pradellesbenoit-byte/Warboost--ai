# Traitements contractuels TEST — état d’implémentation

Ces traitements sont **du code serveur TEST**, pas un parcours commercial
activé. Aucun document commercial incomplet n’est publié. Aucun bouton factice
n’est ajouté dans le compte. Le prix reste 499 centimes EUR/mois ; les scans
restent gratuits. Aucun droit PRO ni accès bêta n’est modifié.

## Capacités ajoutées

La route existante `/api/pro`, avec authentification Supabase et réponses
`no-store`, prend en charge :

| Méthode/action | Traitement |
| --- | --- |
| GET `contract_test`, `locale` | Offres TEST approuvées pour cette locale et contrats du seul compte authentifié |
| POST `contract_test_accept` | Acceptation explicite avec `request_id` UUID, `version`, `locale`, `sha256` et `confirmed:true` ; copie intégrale immuable des conditions |
| POST `contract_test_confirm_order` | `contract_id`, `invoice_id` ; lecture Stripe TEST d’une facture payée de 499 EUR centimes, liée au client et à l’abonnement déjà associés au même compte ; ce n’est pas la création d’une commande à partir d’un brouillon impayé |
| POST `contract_test_withdraw_preview` | Identification du contrat, confirmation de commande et jeton de confirmation valable 15 minutes |
| POST `contract_test_withdraw` | `contract_id`, `confirmation_token`, `confirmed:true` ; demande gratuite enregistrée atomiquement et reçu horodaté par PostgreSQL |
| GET `contract_test_document`, `contract_id` | Document JSON joint, conditions acceptées intégrales et événements immuables ; aucune prétention d’envoi email |
| POST `contract_test_ack` | Accusé explicite de réception par l’utilisateur d’un événement `order` ou `withdrawal` ; télécharger seul ne crée pas cet accusé |
| POST `contract_test_invoice_parameters` | `contract_id`, `phase` initial/renewal ; préparation **sans envoi** des paramètres d’une facture TEST française après lecture des preuves serveur |

Le numéro de contrat est une référence privée, pas un mécanisme
d’autorisation. Toute action vérifie son appartenance au compte authentifié.
Les identités client/abonnement, montant, date et contenu contractuel ne sont
jamais pris dans un formulaire libre.

Les documents restent enregistrés côté serveur ; le navigateur ne reçoit pas
de droit de modification de la base. Les doublons de demande de rétractation,
confirmation de commande et accusé sont empêchés par contraintes et verrou
transactionnel. Une perte de réponse HTTP ne fait pas doubler la demande.
Les tables n’enregistrent ni carte, ni scan, ni texte de formulaire libre.
La suppression explicite du compte Auth conserve son mécanisme de cascade ;
aucune modification des données des joueurs n’a été exécutée.

Le repère de 14 jours est indicatif : une demande ultérieure est enregistrée
pour examen, jamais automatiquement refusée, notamment en cas d’information
initiale insuffisante. La qualification juridique du délai et du support
durable reste à valider.

## Installation isolée nécessaire, NON effectuée

1. Faire relire la migration additive
   `supabase/migration_v2_5_34_test_contracts.sql`, puis l’appliquer uniquement
   dans une base TEST isolée. Aucune application automatique, aucune migration
   production dans cette intervention.
2. Introduire par administration serveur les seules versions TEST complètes et
   relues dans `warboost_test_terms` : une ligne par version/locale, texte
   intégral, SHA-256 UTF-8 exact, `approved_test=true`. Aucune copie des brouillons
   incomplets n’est fournie et aucun utilisateur ne peut approuver ses CGV.
   Une version insérée ne se modifie pas ; toute correction exige une nouvelle
   version.
3. Après validation des documents, activer uniquement en environnement TEST
   `WARBOOST_COMMERCIAL_MODE=test` et `WARBOOST_TEST_CONTRACTS_ENABLED=true`.
   Le second paramètre **n’active pas les paiements**, les remboursements ou
   le garde-fou LIVE.
4. Pour les lectures Stripe TEST : `STRIPE_SECRET_KEY` TEST,
   `STRIPE_WEBHOOK_SECRET`, `STRIPE_PRICE_PRO_MONTHLY`,
   `STRIPE_PRODUCT_PRO`, URL applicative et liaison du compte TEST existant.
   Ces moyens applicatifs ne sont pas fournis par une connexion externe à
   ChatGPT. Ne pas recopier de secret dans ce document.

## Remise, rétractation et remboursement : limites explicites

Le serveur conserve et restitue les documents et peut enregistrer un accusé
explicite du compte. Cela **ne prouve pas une remise email ni la qualification
juridique du support durable**. Il manque un canal de notification vérifié
(ou un dispositif alternatif juridiquement validé), son adresse professionnelle
d’expédition, la réception et la gestion des échecs/reprises. Aucun service
payant n’a été souscrit.

Une demande enregistrée renvoie `refund_status=pending_manual_test_review`,
`cancellation_status=not_executed`, `refunded=false`, `email_sent=false`.
Il n’existe pas d’appel automatique de remboursement ou d’annulation :
les moyens TEST et permissions sont absents et aucune facture payée liée
à l’application n’a été vérifiée réellement. Aucun faux remboursement ni
faux email n’est émis. Les crédits et remboursements éventuels devront conserver
un registre transactionnel et une réconciliation des réponses ambiguës avant
toute automatisation ; le simple délai d’idempotence Stripe ne suffit pas.

Le portail de résiliation existant est conservé et testé de façon simulée :
liaison du client au compte, mode TEST, URL Stripe, droit actif jusqu’à échéance.
Ce n’est pas une preuve de configuration réelle du portail, d’annulation Stripe
réelle, ni une fonctionnalité de rétractation complète dans l’interface.

**Le parcours utilisateur complet reste donc bloqué**, notamment le bouton
visible/localisé et la remise durable démontrée. Ajouter un bouton inaccessible
ou présentant un faux succès ne résoudrait pas ces blocages.

## Pays et encaissement

`test-precharge.js` lit uniquement des preuves enregistrées côté serveur avec
politique TEST revue, compte, phase initiale/renouvellement, durée de validité,
prix, régime fiscal et deux origines indépendantes concordantes.
Une déclaration, une IP seule et un webhook post-paiement sont refusés.
Les noms de catégories de preuve ne constituent pas une validation juridique :
il manque l’émetteur et la vérification réelle de ces preuves, la revue de la
politique et la réservation atomique par tentative.

Le Checkout TEST historique ne peut plus créer de client/session à partir du
seul pays déclaré. Même des preuves TEST administrativement approuvées ne
l’autorisent pas : `TEST_PRECHARGE_EXECUTION_ADAPTER_NOT_VALIDATED`.
Le portail de gestion reste distinct et inchangé.
`precharge_country_guard=false` et les paiements LIVE restent bloqués.

Architecture à éprouver avant toute activation : collecte sans paiement via un
parcours de préparation, revue serveur des preuves admises et du total accepté,
création seulement après validation ; pour chaque renouvellement, facture
brouillon tenue avec `auto_advance=false`, preuve actualisée, contrôle du total
et consentement requis avant toute finalisation/collecte. Il faut démontrer les
courses, les changements de résidence, les factures initiales et la conservation
du blocage chez Stripe, pas seulement dans un webhook reçu après paiement.
Le code ajouté n’installe pas ces blocages dans un abonnement Stripe externe
déjà existant et ne prétend pas contrôler ses renouvellements.

Sources consultées : documentation Stripe
`billing/subscriptions/pending-updates` (pas un verrou général de renouvellement),
`invoicing/overview` (brouillon/finalisation/collecte),
`api/checkout/sessions/create` et `api/refunds/create`.
Le transport existant utilise `2025-02-24.acacia` ; aucune montée de version
ni configuration LIVE n’a été faite.

## Facturation française

Le préparateur refuse tout pays/régime non approuvé, prix différent de 499 EUR
centimes inclusifs, produit/catégorie non conformes ou référence juridique hors
décembre 2026. Il propose des paramètres **de facture**, pas un champ
Checkout non supporté : footer « TVA non applicable, article 293 B du CGI »,
pas de taux artificiel de 0 %, aucune application à une opération étrangère.
Avant utilisation : vérifier la facture brouillon existante liée à l’abonnement
et au client, l’API et le PDF effectifs. Aucun objet n’est créé, finalisé,
envoyé ou payé par ce préparateur.

La nouvelle preuve externe fournie par le propriétaire valide un objet Stripe
TEST manuel de 499 centimes, impayé, sans taxes, footer présent, sans PDF et sans
finalisation automatique. Elle ne prouve ni une facture de l’application,
ni sa remise, ni la chaîne contractuelle. Client/facture/produit/prix externes
ne sont pas recréés et n’ont pas été appelés dans cette intervention.

## Vérifications

`node --test scripts/verify-test-contracts.mjs` utilise PostgreSQL isolé PGlite,
le véritable gestionnaire `/api/pro` et des réponses HTTP simulées.
Les 23 locales y sont des **identifiants de conservation de version/locale**,
avec documents synthétiques, pas une certification de traductions juridiques
ni un test de parcours navigateur.

Les tests couvrent séparation des comptes, session absente/expirée, mode LIVE
refusé, intégrité, idempotence, horodatage, immutabilité, fenêtre de confirmation,
droits potentiellement prolongés, erreurs réseau, absence de fausse remise,
prix et preuves pays contradictoires/périmées. Aucune transaction Stripe réelle.

Exécution locale du 2 décembre 2026 : **55 tests réussis, 0 échec** ;
`npm run build:web` et `npm run test:web-build` réussis ; contrôles syntaxiques
des modules modifiés et `git diff --check` réussis. Build : 9 pages, 232 modules
navigateur ; aucun nouveau module serveur, brouillon ou migration dans le web.
Le serveur de développement a redémarré ; capture mobile limitée à l’écran de
chargement public, pas une vérification d’un parcours contractuel authentifié.

Les anciennes suites IA/scans/internationales ne sont pas rejouées. La suite
historique `test:billing`, qui attend encore l’ouverture du Checkout TEST sur
un simple préfiltre de pays, n’a pas été rejouée ni déclarée verte : ses
scénarios d’encaissement devront être adaptés et revalidés avec l’adaptateur
avant réouverture. Le nouveau test ciblé vérifie explicitement le refus,
l’absence d’appel Stripe, et la conservation du portail et des droits existants.

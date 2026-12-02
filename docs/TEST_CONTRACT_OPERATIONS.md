# Documents et opérations contractuelles — TEST isolé uniquement

## Livré et limites

Base : `655235d68a134aad6e9b2cfe62e047ae09521eab`, descendant du point de départ
contractuel. Les nouveaux débits restent bloqués par `test-debit-readiness.js`.
Aucun paiement, abonnement, prix, produit, compte ou consentement n'est créé.
La branche commerciale et les pages légales existantes ne sont pas modifiées.
L'auto-déploiement reste désactivé. Le déploiement TEST est **manuel**.

Le compte connecté peut obtenir :

- son contrat accepté en PDF 1.7, texte Unicode avec police DejaVu embarquée et
  table ToUnicode, version, langue, horodatage original et bandeau
  **NON CONTRACTUEL / TEST** ;
- sa preuve JSON originale, inchangée ;
- le PDF officiel fourni par Stripe pour la facture de la commande enregistrée,
  après relecture serveur du contrat, propriétaire, client, abonnement, prix,
  montant, devise, statut payé et antériorité de l'acceptation.

Les PDF utilisent les actions GET authentifiées `contract_test_pdf` et
`contract_test_invoice_pdf` de `/api/pro`. Aucun identifiant de facture fourni
par le navigateur n'est utilisé. Le serveur ne suit aucune redirection de
téléchargement et n'accepte que les URL PDF d'invoice.stripe.com/pay.stripe.com.
Les jetons Auth restent dans l'en-tête Authorization. Le changement de compte,
la déconnexion ou la mise en arrière-plan empêchent une réponse périmée de
déclencher un téléchargement.

Le texte accepté n'est pas réécrit pour refléter les nouvelles capacités.
Le PDF en est une copie, pas une nouvelle acceptation. Seul le protocole
original français est approuvé pour le PDF ; les commandes de l'interface
restent disponibles dans les 23 locales. Un caractère absent de la police est
refusé explicitement plutôt que remplacé. Ce n'est pas une certification
juridique de support durable ni une traduction des CGV commerciales.

## Migration additive préparée, pas appliquée

`supabase/migration_v2_5_35_test_contract_operations.sql` ajoute uniquement :

- une réservation durable unique par rétractation/contrat, bail transactionnel
  avec jeton de clôture et états distincts ;
- des événements append-only séparés de la preuve d'acceptation et du reçu de
  rétractation d'origine ;
- une boîte de sortie persistante, fermée faute de transport autorisé.

La migration d'origine `migration_v2_5_34_test_contracts.sql` n'est pas
réappliquée, copiée ou remplacée. Le nouveau SQL n'est appelé ni au démarrage,
ni au build. Il faut examiner et autoriser son application **sur WarBoost-Test
uniquement**, jamais en production. Sans cette migration, les PDF restent
indépendants ; le statut d'opérations indique explicitement la migration
manquante et aucune annulation/remboursement ne peut commencer.

RLS et privilèges refusent les accès directs anon/authenticated. Les tables
d'opérations ne sont pas modifiables directement par service_role : la fonction
serveur, propriétaire du schéma, applique propriété, verrou, bail et preuves.

## Action manuelle d'annulation/remboursement après déploiement TEST

Le périmètre fictif exact autorisé est dans `lib/test-contract-scope.js`,
module **serveur uniquement**. Aucun de ces identifiants n'apparaît dans
l'interface principale ou le build navigateur. L'email fictif en `.invalid`
ne devient jamais un destinataire d'email.

Prérequis, à vérifier sans publier leurs valeurs :

1. Environnement isolé existant : mode TEST, URL d'application TEST et URL
   Supabase TEST exactes ; clés Stripe exclusivement TEST.
2. Migration additive autorisée/appliquée sur TEST, sans toucher à l'ancienne.
3. Compte fictif existant authentifié, marqué côté serveur
   `app_metadata.warboost_contract_test=true`.
4. `WARBOOST_TEST_WITHDRAWAL_OPERATOR_UUID` : UUID Auth vérifié de **ce même**
   compte fictif. Aucun UUID de joueur réel ou rôle fourni par le navigateur.
5. `WARBOOST_TEST_WITHDRAWAL_EXECUTION_ENABLED=true` : autorisation explicite
   d'exécuter ce seul périmètre après déploiement manuel. Par défaut : bloqué.

Le script `scripts/process-authorized-test-withdrawal.mjs` ne se connecte qu'à
`https://checkout-test.warboost.fr`, sans suivre de redirection SSO. Lui fournir
le JWT court du compte fictif via le mécanisme sécurisé de variables
`WARBOOST_TEST_OPERATOR_ACCESS_TOKEN` ; jamais dans la commande, un fichier
versionné ou un message. Il ne crée pas de connexion/compte et ne journalise
ni jeton, email, URL PDF signée ni réponse fournisseur brute.

```sh
node scripts/process-authorized-test-withdrawal.mjs --status
node scripts/process-authorized-test-withdrawal.mjs --execute-authorized-test-only
node scripts/process-authorized-test-withdrawal.mjs --status
```

La deuxième commande constitue l'action administrative volontaire. Elle appelle
POST `contract_test_execute_withdrawal`, avec confirmation explicite, via
l'authentification normale. Ne l'exécuter qu'après les prérequis ci-dessus.
La sortie ne confirme le remboursement que si Stripe retourne `succeeded` et
que la preuve est conservée. `pending`, `busy`, erreur réseau ou réponse
absente ne sont jamais des succès ; une exécution non terminée sort avec
un code non nul. Relire le statut et rapprocher plutôt que payer à nouveau.

### Résistance aux reprises et aux doublons

Avant toute écriture fournisseur : relecture exacte du périmètre autorisé et
de la charge de 499 centimes EUR, payée/capturée en TEST, liée au même client et
à la facture autorisée. Le verrou en base précède les mutations.

- Annulation : DELETE de l'abonnement avec `invoice_now=false`, `prorate=false`,
  puis GET pour prouver `canceled`. DELETE est intrinsèquement idempotent ;
  Stripe ne prend pas en compte une clé d'idempotence sur DELETE.
- Remboursement : liste **complète**, paginée et rattachée à la charge avant
  chaque POST possible. Tout remboursement externe/partiel/incohérent bloque
  pour examen. Une preuve `pending` ne vaut pas `succeeded`.
- Avant le POST, l'intention de remboursement est persistée. La clé Stripe est
  stable et rattachée à l'opération persistante, pas à la requête HTTP.
- Après perte de réponse, la même opération retrouve le remboursement par
  métadonnée dans la liste fournisseur. Ni nouveau reçu ni nouveau POST si
  l'objet existe déjà. Une liste incomplète bloque.
- Au-delà de 23 h après une première intention ambiguë, aucun nouveau POST,
  même avec une liste vide : les clés Stripe peuvent être purgées après 24 h.
  L'état devient `review_required`, sans faux succès.
- Le reçu original reste immuable ; annulation observée, remboursement
  demandé, remboursement observé et clôture sont des événements distincts.

## Mention française avant finalisation : portée exacte

L'action POST `contract_test_prepare_invoice` accepte `contract_id` et
`phase=initial|renewal`. Elle recharge les preuves pays/politique déjà
administrées côté serveur, leur validité, les liens au contrat, le produit et
le prix ; un pays déclaré par le navigateur ne peut pas les remplacer.

Elle dérive le dernier brouillon de l'abonnement du compte, refuse
explicitement **la facture historique autorisée**, et exige :

- nouveau brouillon TEST lié au même client/abonnement et postérieur au contrat ;
- `auto_advance=false` **déjà constaté avant toute écriture** ;
- France éligible, franchise confirmée, 499 centimes EUR, ligne/prix exacts ;
- aucune TVA calculée, aucun taux, y compris aucun taux artificiel de 0 %.

Seuls `footer` et `auto_advance=false` sont envoyés à **ce brouillon** via
l'API Update Invoice officielle ; relecture obligatoire du même brouillon et
du texte exact. Le footer vaut :
`TVA non applicable, article 293 B du CGI`.
Aucun paramètre global/client, aucune facture payée, aucun produit/taux n'est
modifié. L'action **ne finalise, n'envoie, ne paie et ne crée rien**.

Séquence démontrée localement avec fournisseur simulé :
preuves FR → GET abonnement → GET brouillon déjà retenu → POST footer local →
GET brouillon et mention identiques. Les tests refusent paid/open/LIVE,
auto-advance actif, mauvais client/pays/TVA et erreur de concurrence.

**Limite de l'architecture :** le parcours actuel de création d'abonnement
charge_automatically finalise la première facture dans la requête de création
elle-même, avant tout webhook. Il est donc **toujours bloqué**, et cette action
sur brouillon ne le réouvre pas. Elle ne garantit pas non plus la retenue de
tous les renouvellements autonomes existants. Aucun webhook tardif n'est
présenté comme un contrôle avant finalisation/débit.

`auto_advance=false` empêche la finalisation automatique Stripe mais pas
l'intervention d'un administrateur Stripe ou d'un autre système de
finalisation. Ces écrivains doivent rester désactivés pendant le traitement ;
l'API Update Invoice ne fournit pas de compare-and-set de statut à prétendre.
Une modification d'état pendant le traitement interdit toute déclaration de
réussite. Il ne faut jamais utiliser cette action pour « réparer » une facture
déjà payée.

Pour de futures créations/renouvellements, Stripe documente aussi les modèles
de rendu appliqués **avant la création de facture** ; leur création et leur
association à un abonnement sont gérées dans son Dashboard. Aucun modèle
nouveau n'est créé/associé ici. Il faudra démontrer le contrôle pays et la
retenue fournisseur avant de rouvrir le paiement, sans généraliser une
franchise française aux autres pays.

La référence 293 B n'est approuvée par le préparateur que pour décembre 2026.
Il ferme explicitement hors de cette période. La référence légale doit être
réexaminée sur les sources fiscales officielles avant toute extension temporelle,
étrangère ou commerciale ; aucune veille payante/activation LIVE n'est ajoutée.

## Email : fermé, envoi et réception distincts

Aucun transport mail serveur existant autorisé n'a été trouvé, et aucune clé
Stripe TEST n'est disponible dans cet espace de travail. Les configurations
Vercel distantes n'ont pas été consultées ou modifiées.

`contract_test_prepare_mail` est une action POST authentifiée pour préparer
idempotemment le journal du document, de la commande et du reçu de rétractation
existants. Les références sont dérivées côté serveur, sans nouvelle acceptation.
Chaque ligne reste `blocked_configuration`, `sent_at=null`, `received_at=null`.
Le statut indique séparément `email_sent=false` et `email_received=false`.

Il manque exactement :

- le nom et le raccordement d'un **transport serveur existant autorisé**,
  correspondant au contrat `WARBOOST_TEST_MAIL_TRANSPORT` ;
- l'authentification de ce transport et son expéditeur vérifié, à fournir
  exclusivement par le mécanisme sécurisé du fournisseur déjà autorisé ;
- une boîte de capture ou un destinataire contrôlé explicitement autorisé
  (`WARBOOST_TEST_MAIL_CAPTURE_TO`), jamais l'adresse fictive `.invalid` ;
- l'autorisation explicite d'un envoi TEST et la capacité fournisseur
  d'idempotence/rapprochement de l'envoi et de preuve de réception
  (`AUTHORIZED_TRANSPORT_IDEMPOTENCY_AND_DELIVERY_LOOKUP`).

Ces noms décrivent le raccordement attendu, pas un faux adaptateur activable
par un booléen. Définir une variable seule ne peut jamais ouvrir l'envoi.
Aucun nouveau service payant n'est demandé, aucun email réel envoyé, aucune
réception ou qualification juridique de remise durable inventée.

## Vérifications et preuves

Commande ciblée : `npm run test:contract-operations`, puis `npm run build:web`.
Les nouvelles vérifications couvrent les deux routes PDF, l'Unicode extrait
par Poppler, les liens officiels et refus SSRF, l'isolation, l'authentification,
les 23 locales du vrai composant UI, les déconnexions pendant téléchargement,
le SQL réel de la migration additive sous PGlite, les baux et privilèges,
la concurrence, la fermeture/réouverture du stockage, les réponses perdues,
les remboursements pending/partiels/externes, l'expiration des clés, le journal
mail bloqué et les brouillons français éligibles/non éligibles.

Il s'agit de **preuves locales et de fournisseurs simulés**, pas d'une
application de migration Supabase, d'une facture réellement modifiée, d'un
remboursement Stripe réel, d'un email réel ou d'un test du domaine déployé.
La fixture UI est explicitement synthétique et n'ajoute aucun contournement
d'authentification à l'application.

Résultat local de livraison : **53 nouveaux cas ciblés PASS** (28 serveur/SQL/
fournisseur et 25 UI), build web PASS (9 pages, 161 modules navigateur).
Le rendu mobile 402 × 874 de la fixture avec commande/rétractation enregistrées
a été contrôlé : les deux boutons PDF sont présents, aucun identifiant brut,
aucune fausse annulation, aucun faux remboursement ou email.
Les anciennes assertions de présentation ont seulement été adaptées au
nouveau statut et au téléchargement officiel ; aucune ancienne suite générale
n'a été exécutée.

### Documentation officielle consultée

- https://docs.stripe.com/api/invoices/update?api-version=2025-02-24.acacia
- https://docs.stripe.com/api/subscriptions/create?api-version=2025-02-24.acacia
- https://docs.stripe.com/invoicing/integration/automatic-advancement-collection
- https://docs.stripe.com/invoicing/invoice-rendering-template
- https://docs.stripe.com/api/idempotent_requests
- https://docs.stripe.com/api/refunds/create
- https://docs.stripe.com/api/subscriptions/cancel

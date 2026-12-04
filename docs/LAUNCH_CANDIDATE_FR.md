# Circuit candidat intégré — validation TEST uniquement

## Périmètre et acquis à ne pas rejouer

Cette correction complète `d1fd784966f94067736b34a6b5f5fbeb3cd7e291`, uniquement
sur `warboost-free-account-preview-20261117`. Les apports sélectifs précédents
restent inclus. Référence publique stable : `f5cc6391657ca9271768c0784732f4e92404a086` ;
branche commerciale distante : `d7a1837595619e40a12e6e442cc7de7d5bd85066`.
Aucune fusion globale, branche distante supplémentaire ou activation commerciale.

Acquis conservés : V39 et V40 (13 tables) appliquées sur TEST selon le contrôle
fourni par le propriétaire, profil fiscal TEST renseigné et carte par défaut ;
sauvegarde du 4 décembre, cinq courriels
OVH TEST reçus le 3 décembre, paiement/contrat/facture/annulation/remboursement et
synchronisation historiques, cinq déclenchements RPC fictifs déjà vérifiés.
Ni ces envois ni ces transactions ni V39/V40 ne sont rejoués. Le profil fiscal
et sa date de revue ne sont pas modifiés par la collecte de localisation.
Identité professionnelle, adresse autorisée, immatriculation, franchise française
micro-BIC, numéro intracommunautaire attribué, CM2C et support OVH sont acquis.
Les éléments absents du dépôt ne sont pas inventés ou redemandés comme si le régime
fiscal n'avait pas été confirmé. Prix total PRO : 4,99 EUR/mois ; scans gratuits.

## Choix d'architecture réellement codé

L'API Stripe reste **2025-02-24.acacia**. Le nouveau circuit ne crée aucun nouvel
abonnement Stripe ni aucune Invoice payable. Cela supprime le second chemin
d'encaissement qui pourrait résulter d'une facture ouverte/portail. Il utilise :

1. Le Customer et la carte enregistrée du titulaire, relus chez Stripe TEST ;
   appartenance par UID serveur, association de carte, produit/prix existants
   actifs, 499 centimes EUR mensuels, jamais une référence de paiement libre.
   Customer.name/address servent aux coordonnées déclarées, complétées par les
   champs PM disponibles ; tout chevauchement contradictoire est refusé. Ce
   résolveur est partagé avec la facture et les contrôles de renouvellement.
2. **Un PaymentIntent par période**, `confirmation_method=manual`,
   `capture_method=manual`, carte uniquement, consentement explicite récurrent.
3. Garde serveur avant création, confirmation et capture ; seules les écritures
   Stripe officielles `POST payment_intents`, `POST .../confirm`, `POST .../capture`
   sont utilisées. Jamais `Invoice.attach_payment` d'une autre version d'API.
4. Facture **WarBoost TEST acquittée**, PDF Unicode, séquence transactionnelle
   sans allocation consommée si rollback, émetteur déjà vérifié, client/adresse
   de facturation, période, total et mention de franchise conditionnelle.
   Ce n'est pas un PDF Invoice Stripe. Le bouton de facture Stripe historique
   et le PDF contractuel historique ne sont pas modifiés.

Ce choix de facturation applicative est à approuver avant toute mise en service
commerciale ; il n'est pas présenté comme une validation juridique/comptable.

### Reprise, SCA et paiements hors session

`launch_pay` passe par `launch-runtime.js` → `launch-payment-engine.js` →
`launch-stripe.js`, et non par l'ancien simulateur. L'interface Compte appelle
ce chemin après une confirmation explicite de 4,99 EUR, uniquement pour l'opérateur
TEST autorisé. `Stripe.js.handleNextAction` traite le challenge ; le serveur
reconfirme **le même PI**, refait les contrôles, puis capture. Un résultat SDK
seul n'accorde pas PRO et ne produit pas de facture.

Le bail, l'intention de création, l'ID du PI, les étapes et clés d'idempotence sont
persistants. Une réponse de création perdue bloque toute recréation, même après
expiration de l'idempotence Stripe : liaison explicite du PI exact déjà créé,
ou rapprochement par webhook signé avec métadonnées strictement concordantes.
Une opération occupée ne peut être reprise explicitement qu'après cinq minutes.
Une réponse de capture perdue est relue chez Stripe ; aucune compensation par
un nouveau paiement. Les signatures sont vérifiées sur les octets bruts.

Le worker ne prélève jamais automatiquement la première période. Les suivantes
exigent le mandat persistant actif et un drapeau TEST distinct. Un HTTP 402/SCA
met la période en attente d'authentification ; le retour connecté reprend le même
PI. Refus, changement de carte, état inconnu et incohérences restent bloqués
ou soumis à revue, sans nouvel objet de remplacement. La carte changée au milieu
d'une opération n'est pas automatiquement substituée.

La résiliation applicative arrête les périodes futures, pas les droits déjà
payés ; ce n'est ni un remboursement ni une annulation d'abonnement Stripe
historique. Les paiements réels vérifiés de ce circuit peuvent fournir un droit
PRO TEST jusqu'au terme, en union avec les droits existants sans les écraser.
La lecture d'un remboursement intégral unique vérifié peut archiver un avoir,
retirer ce droit candidat et suspendre le mandat. Un cas partiel/ambigu n'est
pas transformé en remboursement intégral. Aucune route financière de remboursement
ou d'annulation Stripe n'a été ajoutée.

Sources : [confirmation Acacia](https://docs.stripe.com/api/payment_intents/confirm?api-version=2025-02-24.acacia),
[capture Acacia](https://docs.stripe.com/api/payment_intents/capture?api-version=2025-02-24.acacia),
[approbation manuelle](https://docs.stripe.com/payments/custom/manual-approval),
[réutilisation hors session](https://docs.stripe.com/payments/save-and-reuse).
Ces sources ne remplacent pas une validation fournisseur isolée.

## Fiscalité : code de garde, pas activation de territoires

La franchise française et la réponse SIE des 25 novembre / 1er décembre sont
réutilisées. FR éligible : baseline global complet, N/N-1, marge et preuves ;
mention CIBS issue de F36244, pas de faux taux à 0 %. UE B2C : seuil **global**
10 000 EUR HT pour les opérations concernées en N et N-1, établissement unique
et absence d'option destination à confirmer comme faits, pas à présumer.
Au-delà/option destination : blocage, qualification OSS ou franchise européenne
sur demande nécessaire. Le plafond UE 100 000 EUR n'accorde aucune admission
automatique à un pays.

Hors UE : Royaume-Uni (obligation du non-établi), Canada (30 000 CAD/12 mois et
provinces), Australie (75 000 AUD et périmètre de CA), États-Unis/autres restent
fermés faute de qualification locale complète. Pas d'autorisation mondiale ni de
décision commerciale définitive « France seulement ». Les sources officielles
et raisons de refus sont conservées dans `launch-tax-policy.js`.

La sélection d'un pays n'est pas une preuve. Initial : banque Stripe + IP edge
Vercel + adresse cohérente. Le clic d'éligibilité envoie `refresh_location:true` :
collecte serveur en lecture seule chez Stripe, pas de paiement, pas de reprise
de la date fiscale. Carte/Customer vérifiés et réseau edge restent indépendants.
La qualification territoriale est une classification serveur versionnée, pas un
drapeau saisi en SQL. Règle `billing-vat-territory-2026-12-04-v1` :
FR codes postaux métropolitains 01–95 (Corse incluse), exclusion 97/98/99 et
mentions ultramarines contradictoires ; DE codes à cinq chiffres sauf Heligoland
27498/Büsingen 78266 et mentions contradictoires. Sources Commission européenne
et base postale La Poste/data.gouv indiquées dans chaque preuve. Ce n'est ni
validation de rue/commune, géocodage, preuve de résidence, ni AVS. Une adresse
fictive reste fictive ; la portée est exclusivement sandbox.
Les codes allemands d'exception sont également référencés aux administrations
officielles https://www.helgoland.de/rathaus (27498) et
https://www.buesingen.de/de/Gemeindeverwaltung (78266), consultées pour cette correction.
Les autres territoires restent bloqués faute de règle ajoutée ici : ce correctif
ne décide pas les futurs marchés et n'approuve aucun pays.
Les preuves expirent après quinze minutes ; les anciens booléens seuls sont
refusés. L'empreinte normalisée est celle de l'adresse exacte de facturation.
La V41 attribue atomiquement un identifiant d'audit et conserve l'observation
dans l'audit immuable existant ; sans cet identifiant la nouvelle collecte refuse
de confirmer une qualification. Aucun IP/adresse brut n'est ajouté à cet audit.
Renouvellement : jamais
l'IP du cron ; banque et adresse fraîchement relues, contrôles AVS ligne/code
postal positifs sur le PM lui-même avec adresse de carte suffisante, même empreinte
territoriale, requalification serveur fraîche et politique explicitement approuvée
`renewal_location_policy=bank-and-avs-address`. Si indisponible, le débit est bloqué.
Ce mécanisme n'est pas présenté comme une garantie fiscale mondiale de Stripe.

Réservations globales atomiques, année fiscale Europe/Paris, CA tous canaux
N/N-1 à fournir par le propriétaire, sans inventer zéro ni recompter dans le
baseline les périodes déjà réservées. Le baseline doit rester complet et revu
depuis moins de 24 h : sinon le renouvellement est volontairement bloqué.
L'ancien `precharge_country_guard=false` LIVE n'est pas changé ; ce nouveau
chemin TEST n'utilise pas `automatic_tax` artificiellement pour une franchise.
L'inscription fiscale et le produit/prix/webhooks LIVE ne sont ni recréés ni lus.

## Cinq notifications, vrai transport, traitement différé

Les cinq événements authentifiés créent leur outbox durable dans la transaction
serveur : document accepté, paiement vérifié, rétractation reçue, arrêt des
renouvellements, remboursement vérifié. Les nouveaux paiements alimentent l'événement
`order` par le règlement vérifié, et non par la fixture. Les messages financiers
refusent une preuve simulée/incomplète. Modèles `launch-fr-v1` ; archive contractuelle
exacte jointe, reçu selon événement, facture WarBoost jointe à la commande.

`launch-delivery.js` réutilise **submitOvh** déjà éprouvé : smtp.mail.ovh.net:587,
STARTTLS obligatoire avant authentification, validation de certificat, TLS ≥1.2.
Runtime Node Vercel, pas Edge. La compatibilité du transport de base est étayée
par les cinq envois TEST historiques ; le nouveau raccordement n'a pas fait d'envoi.

Réservation atomique par événement/type, Message-ID stable, empreintes et audit.
Un `250` SMTP donne `accepted`, jamais une réception prouvée. Un échec certain
autorise uniquement une reprise explicite ; résultat indéterminé ou mort après
réservation : pas de renvoi automatique, revue humaine. Même une perte du journal
après acceptation ne provoque pas de nouvel envoi. SMTP ne fournit pas d'idempotence
fournisseur garantie.

Le destinataire n'est jamais un champ du navigateur. Relecture de l'Auth confirmé,
de l'autorisation TEST et de l'email du contrat avant envoi. `capture` est le
défaut sans SMTP. `ovh_capture` réutilise uniquement la capture TEST existante ;
`ovh_owner` nécessite des paramètres distincts et un titulaire contrôlé explicitement
autorisé. Aucun secret TEST repris automatiquement dans un futur mode commercial.
Les adresses réservées invalid/test sont refusées pour l'envoi titulaire.
Un seuil temporel obligatoire exclut le rattrapage automatique de l'historique.

Le client ne fait pas de SMTP dans sa réponse de paiement : le worker existant
POST `/api/pro?action=launch_worker` traite la file après transaction, ou une
notification peut être demandée explicitement. Une invocation opérationnelle
traite un mail, sinon une échéance. Le script optionnel du même lot prévoit
un tick par minute, pg_cron + pg_net + Vault existants, token dédié et protection
Preview maintenue. Il ne crée aucun second job si le nom existe.
**Ordonnanceur non installé ni éprouvé à distance ici.**

## Documents et marchés

Trois pages publiques sont réellement liées à l'accueil et incluses dans le build.
Elles assemblent la version `lancement-fr-2026-12-04-v3` acceptée/archivée en texte
exact avec SHA-256 ; changement de texte = nouvelle version obligatoire.
CGV : précontractuel, prix mensuel total, résiliation et rétractation accessibles,
garanties continues et encadré adapté de l'annexe D.211-4, CM2C déjà acquis.
Mentions : données professionnelles autorisées existantes conservées.
Confidentialité : traitements applicatifs, factures et journal/transport précisés.

Ce sont des documents **à approbation du propriétaire**, pas « juridiquement
validés ». Un marché exige `market_approvals[ISO]` avec version, locale et
`owner_approved=true`, plus `legal_approved=true`. Les textes commerciaux sont
FR ; les langues légalement nécessaires aux autres marchés doivent être approuvées,
pas déduites des 23 locales d'interface préservées. Le panneau nouveau reste FR/EN.

## Lot d'installation unique proposé — rien exécuté à distance

**V40 déjà appliquée : fichier conservé strictement identique, ne pas la rejouer.**
Seul correctif proposé : `supabase/migration_v2_5_41_launch_location_audit.sql`.
Aucune table/politique ajoutée, aucune donnée historique ou fiscale réécrite.
Il remplace uniquement la fonction existante `wb_launch_store_evidence` pour
insérer l'observation immuable et actualiser la preuve courante dans la même
transaction, avec verrou par titulaire et déduplication de la même observation.
La raison du SQL est précise : V40 ne conservait que la dernière preuve écrasable ;
deux écritures REST indépendantes ne garantiraient pas la liaison atomique audit/preuve.
Préconditions : V40, sa table d'audit immuable, sa fonction et les rôles existants.
Le patch échoue si V40 manque ; il reste service_role seulement. Les tests sur
PGlite vérifient ce patch localement, pas le schéma distant. Aucun backfill.

Script optionnel du même lot : `supabase/schedule_launch_capture_worker.sql`,
**pas une migration appliquée**. Exige pg_cron, pg_net, Vault présents et accès
autorisé au Preview ; aucune extension installée automatiquement.
Vault : `warboost_launch_worker_url` =
`https://checkout-test.warboost.fr/api/pro?action=launch_worker`,
`warboost_launch_worker_token` = même token secret que Vercel Preview.
Conserver la sauvegarde manuelle acquise. Retour arrière : désactiver flags et
job si nécessaire, revenir à d1fd784 côté application ; conserver les preuves, ne supprimer
aucune table ni réessayer un traitement ambigu.

### Paramètres Vercel Preview uniquement

Conserver les paramètres Stripe TEST/Supabase TEST existants sans en extraire les
valeurs. Aucun changement SMTP Auth Supabase/DNS. Branche/URL/projet exacts
contrôlés côté serveur ; aucune autorisation LIVE.

| Variable | Valeur non secrète / geste |
|---|---|
| WARBOOST_LAUNCH_STRIPE_TEST_ENABLED | absent/false par défaut ; true seulement pour validation sandbox explicitement autorisée |
| WARBOOST_LAUNCH_TEST_OPERATOR_UUID | UID Auth du seul compte fictif autorisé, renseigné dans Vercel, pas un JWT |
| WARBOOST_LAUNCH_TEST_RENEWALS_ENABLED | absent/false ; true seulement après validation et mandat explicite |
| WARBOOST_LAUNCH_MAIL_MODE | capture par défaut ; ovh_capture pour réutiliser le transport TEST autorisé |
| WARBOOST_LAUNCH_MAIL_NOT_BEFORE | date ISO choisie à l'activation ; pas de rattrapage historique |
| WARBOOST_LAUNCH_WORKER_TOKEN | secret dédié ≥32 caractères ASCII ; uniquement Vercel/Vault, jamais chat/Git |
| WARBOOST_LAUNCH_SMTP_USER | ovh_owner seulement : support@warboost.fr |
| WARBOOST_LAUNCH_SMTP_PASSWORD | ovh_owner seulement : à saisir comme secret distinct, jamais copié automatiquement |
| WARBOOST_LAUNCH_TEST_ALLOWED_RECIPIENT | ovh_owner seulement : email confirmé du titulaire TEST réellement contrôlé, jamais example.invalid |

`ovh_capture` réemploie les variables TEST déjà éprouvées :
WARBOOST_TEST_MAIL_ENABLED=true, WARBOOST_TEST_MAIL_OPERATOR_UUID (même opérateur),
WARBOOST_TEST_MAIL_CAPTURE_TO (capture contrôlée), WARBOOST_TEST_SMTP_USER
(support@warboost.fr) et son secret existant. Ne pas les recopier dans une future
production. Pour le challenge navigateur, conserver la clé publiable Stripe TEST
existante ; aucune clé privée transmise au client.

### Dépendances et seuls gestes encore nécessaires

Le profil de configuration est `wb_launch_policy.profile`, jamais fourni par le
navigateur. Champs à renseigner avec des faits, sans valeurs fictives :
`year`, `fr_previous`, `fr_current`, `eu_previous`, `eu_current`,
`ledger_complete`, `ledger_reviewed_at`, `single_establishment_fr`,
`destination_option`, `renewal_location_policy` et `market_approvals`.
Les quatre montants `fr_*`/`eu_*` sont des entiers en **centimes EUR**, pas en euros.
La franchise française est déjà acquise (`franchise_fr=true`), pas à redemander.
Une approbation de marché lie ISO, `locale=fr`, la version v3 et `owner_approved`.
`legal_approved` est une approbation explicite du propriétaire, pas un avis juridique.
La qualification territoriale est calculée par le serveur sur l'adresse résolue
et réellement relue ; ne jamais fabriquer `territory_verified`, sa règle ou son
identifiant d'audit en SQL. Les champs du profil fiscal déjà renseignés restent
intacts ; la collecte n'actualise pas `ledger_reviewed_at`.
Nom/adresse de facturation complets et cohérents sont requis pour la facture :
si la carte TEST ne les fournit pas, aucune valeur n'est inventée et le débit bloque.

1. Approuver la version FR/architecture de facture WarBoost et les marchés/langues
   réellement retenus ; renseigner les chiffres/options non présumables et la
   classification territoriale automatique lorsqu'elle est documentée. Pas de nouvel accord général SIE,
   pas de recréation du numéro TVA/produit/prix/CM2C.
2. Après revue du correctif et des préconditions, appliquer **V41 TEST une fois**
   seulement ; V39/V40 sont déjà appliquées. Préserver les valeurs existantes et
   les paramètres Preview (paiements désactivés, transport capture), puis **un déploiement
   TEST manuel** de ce commit. Aucune installation/déploiement par Replit ici.
3. Réutiliser le webhook TEST existant ; si sa sélection ne les contient pas,
   prévoir les événements payment_intent.created/succeeded/payment_failed/requires_action
   et charge.refunded. Pas de nouveau webhook ni modification LIVE. Installer le
   job optionnel seulement après autorisation/configuration et contrôle HTTP.
4. Autoriser ensuite une validation fournisseur **nouvelle et ciblée** du nouveau
   chemin : SCA initiale/hors session, preuve/capture/facture, transport et tick
   réel avec destinataire contrôlé. Ne pas rejouer l'ancien paiement remboursé,
   les cinq anciens mails ou les cinq anciens RPC. Une simulation ne démontre
   ni acceptation Stripe de ces nouveaux paramètres ni fonctionnement du cron.
5. LIVE reste une décision/qualification séparée : langues, marchés, baselines,
   conformité documentaire et validations fournisseur. Les réglages LIVE déjà
   acquis ne sont pas refaits ; aucune ouverture n'est annoncée.

## Preuves et limites

Correction de coordonnées : `scripts/verify-launch-billing-regression.mjs`.
Contrôles nouveaux seulement : Customer complet/PM incomplet, contradictions,
territoires manquants/expirés et exceptions, collecte au vrai clic, refus lisibles,
profil fiscal inchangé, AVS insuffisante, audit atomique/doublons, absence de V41,
adresse modifiée avant débit, séparation TEST/LIVE et documents/packaging.
Stripe est strictement GET-only dans cette campagne simulée ; aucun SMTP.
V40 est vérifiée par son empreinte d'origine, pas rejouée à distance.
Les fixtures anciennes sont adaptées au format de qualification audité ; leurs
campagnes ne sont pas relancées. Les preuves qui suivent sont historiques.

`scripts/verify-launch-operational.mjs` appelle le vrai handler `/api/pro`, les
vrais adaptateurs/orchestrateurs et V40 sur PGlite avec Auth/Stripe/SMTP fictifs.
Aucune connexion externe ou socket SMTP réelle. Couvre unicité PI/facture,
concurrence, perte des réponses création/capture/base, SCA, hors session,
banque/AVS/autorisation, refus propriétaire/LIVE, numérotation/avoir, droits,
cinq événements/modèles, journal et absence de renvoi, accès SQL, UI appelante.
Le simulateur historique n'est pas le fournisseur du nouveau `launch_pay`.

Résultats exacts, horodatage, empreintes et SHA final : manifeste local
`generated-artifacts/launch-candidate/manifest.json` et traces dans ce dossier.
Build web + vérification des fichiers générés/configuration Vercel effectués sur
la livraison ; pas de build cloud ni validation Vercel distante revendiqués.
`includeFiles` reste une chaîne glob ; maximum **12 fonctions API** conservé.
Les verrous LIVE, le branchement Git de déploiement désactivé et tous les parcours
historiques joueurs/alliance demeurent. Aucun déploiement, migration distante,
transaction, facture payable, SMTP ou modification de production effectué.

**19 contrôles validés au livrable d1fd784**, en campagne puis reprise ciblée du fixture
d'abonnement historique (ses références de mode/catalogue ont été complétées,
pas le code de droits). Le PDF facture a aussi été relu avec pdftotext.
Les contrôles déjà passés ne sont pas répétés après cette correction de fixture.
Les 15 anciens contrôles du candidat et les anciennes campagnes financières/SMTP
ne sont pas relancés.

### Points restant réellement à approuver ou contrôler

- Les valeurs exactes du numéro TVA intra et du téléphone professionnel ne
  figurent pas dans les pages/pièces textuelles consultables de ce dépôt, ni les
  références publiques comparées : recopier seulement les valeurs déjà détenues
  et autorisées, sans recréer une attribution ou publier un téléphone personnel.
  Confirmer les coordonnées applicables de l'hébergeur depuis le contrat détenu.
- Approuver les textes v3 et leurs langues par marché ; les preuves déjà
  acceptées conservent leur texte/version. Aucune approbation v2 existante ni
  valeur du profil n'est réécrite automatiquement.
- Calendrier RGPD : les obligations légales ont des points de départ explicites ;
  délais opérationnels non légaux, purge/archivage, régions et garanties de
  transfert restent à décider/vérifier par service réellement utilisé. Aucun
  effacement automatique ni DPA effectif n'est certifié par le code.
- Faire appliquer uniquement le patch V41 TEST après revue, puis déployer
  manuellement le commit TEST. Paiement et renouvellement restent désactivés,
  transport capture ; le clic d'éligibilité n'effectue aucune mutation Stripe.
  L'AVS absente du PM ne peut pas être réparée par une adresse Customer : le
  renouvellement reste bloqué jusqu'à preuve bancaire suffisante.
- Les règles territoriales automatiques ajoutées couvrent FR métropolitaine
  et DE hors exceptions précitées, pas tous les territoires UE. Toute extension
  nécessite une règle documentée, jamais un booléen injecté en base. Les pays
  hors UE, marchés/langues non approuvés et LIVE restent fermés.

# Raccordement effectif TEST — sans activation commerciale

Base TEST : `fedf6e51d183f9530865964cda341c820674aa70`.
Sources sélectionnées : revue locale `a7fda99ea2c5bbdd7aa08e2f0be9f6480a1a8739`,
base publique de référence `f5cc6391657ca9271768c0784732f4e92404a086`.
Aucune fusion globale : les correctifs de la branche TEST et son stockage sont conservés.

## Raccordement au code applicatif, pas un adaptateur inutilisé

- Le handler authentifié existant `api/pro.js` dessert toujours le protocole TEST.
  L'initialisation charge désormais l'ensemble documentaire FR repris de la revue
  dans une nouvelle version synthétique, clairement NON CONTRACTUEL / TEST.
- Le lecteur serveur assemble les cinq fichiers exacts (CGV, mentions, confidentialité,
  précontractuel, garanties/rétractation/résiliation). La version/empreinte est
  contrôlée avant acceptation ; l'archive, le téléchargement PDF et les pièces
  jointes existants utilisent ensuite le texte accepté, pas les sources courantes.
- Le vieux protocole v1 et ses acceptations ne sont pas réécrits. Une nouvelle
  version disponible ne vaut ni nouvelle acceptation ni autorisation de payer.
  Toute modification ultérieure des sources doit incrémenter la version ; sinon
  le contrôle d'intégrité refuse la réutilisation d'une archive différente.
- Les triggers proposés alimentent le journal `warboost_test_contract_outbox`
  **dans la transaction des véritables insertions** de contrat, événement
  commande/rétractation et observation fournisseur vérifiée. Une erreur annule
  ensemble insertion et file. Aucun balayage historique.
- Les webhooks `invoice.paid` et `invoice.payment_succeeded`, après leurs vérifications
  de signature/mode/compte existantes, peuvent synchroniser la commande d'un unique
  nouveau contrat éligible. La facture est relue, puis client et abonnement avec
  métadonnées du titulaire ; une facture antérieure à l'acceptation est refusée
  explicitement dans le service, sans se reposer sur la seule RPC distante.
  Ambiguïté = refus. Pas de rattachement automatique de
  renouvellement à un ancien contrat.
- Les observations d'annulation/remboursement continuent de venir du rapprochement
  existant (actualisation authentifiée et webhook d'abonnement annulé déjà supporté).
  Les nouveaux triggers prennent ces observations comme sources. Aucun nouveau
  type de webhook Stripe n'est enregistré.

**Limite précise :** si un remboursement externe arrive après le dernier événement
d'abonnement, l'actualisation authentifiée déclenche son rapprochement. La réception
automatique d'un événement spécifique de remboursement n'est pas ajoutée à la
configuration du fournisseur. Ce dossier ne promet pas un email instantané sur
tout événement Stripe non souscrit.

## File durable et traitement séparé, capture exclusivement simulée

Une petite table de jobs référence le journal mail existant ; une table d'audit
append-only conserve réservation et résultat. Aucun remplacement du journal SMTP.
Les sources sont immuables ; unicité par contrat/type, réservation verrouillée et
token persistant. Un job interrompu reste indéterminé, sans récupération automatique.
Les messages déjà envoyés/acceptés/ambigus sont supprimés du traitement simulé
sans réinitialiser leur état réel. Une simulation ne positionne jamais SMTP accepté.

Le traitement séparé est disponible dans la **route existante**, pour le titulaire
authentifié marqué fictif par métadonnée serveur :

- GET `/api/pro?action=contract_test_notifications&contract_id=…` : statut propre au contrat.
- POST `/api/pro`, action `contract_test_simulate_notifications`, `contract_id`
  du titulaire et `confirmed:true` : traite au maximum cinq jobs dans une capture
  en mémoire, conserve résultat/digest et renvoie `simulation:true`,
  `email_sent:false`, `email_received:false`.

L'interface Compte affiche également « Tester les notifications sans envoyer »
quand la migration est présente et qu'un nouveau job est en attente, avec les
libellés des 23 locales et les styles existants. Aucun bouton sur l'historique
sans jobs ; aucun JSON ou identifiant supplémentaire dans l'affichage principal.
Le modèle de capture est lié à `isolated-notification-capture-v1` ; une version
inconnue est bloquée plutôt que rendue silencieusement avec un autre modèle.

Ces appels utilisent la session applicative habituelle, **pas de copie de JWT dans
un terminal**. Aucun bouton d'envoi réel nouveau. Le traitement n'est pas un
SMTP détaché en fin de requête. Il ne contient aucun appel au transport SMTP ;
activer l'ancien SMTP ne peut pas transformer ce worker en expéditeur réel.
Les corps/MIME/PDF ne sont ni renvoyés dans les statuts ni loggés.

La précédente commande d'envoi explicite SMTP demeure un chemin distinct déjà
validé ; elle n'est jamais appelée par cette intégration ni par les nouveaux tests.

## Migrations et condition de fonctionnement après déploiement manuel

**Une seule nouvelle migration proposée :**
`supabase/migration_v2_5_39_test_notification_integration.sql`.

Elle dépend des contrats v34, opérations v35, observations v36 et SMTP v37 déjà
signalés appliqués en TEST. Ne pas les réappliquer. Elle ajoute uniquement trois
tables protégées, RPC/contrôles et triggers ; aucune modification de profil,
ligne historique ou schéma production. Elle démarre une borne temporelle serveur :
les contrats acceptés avant cette borne, dont celui des cinq emails acquis, ne
génèrent aucun job automatique, même après nouveau rapprochement/rejeu.

Elle n'est pas appliquée par cette livraison. Avant application autorisée :
comparer les colonnes/définitions réelles au SQL connu, sauvegarder, vérifier
RLS/droits et restauration ; en cas de divergence, arrêter, ne pas réparer
automatiquement. En son absence, le statut expose `TEST_NOTIFICATION_MIGRATION_REQUIRED` ;
ne pas prétendre que la file est active sur le site.

Retour applicatif : revenir au commit précédent ; garder archives/audit et
réservations, ne pas supprimer les preuves ou réessayer un job ambigu.
Les trois migrations commerciales parallèles de la revue a7fda99 ne sont **pas**
portées : incompatibles/inutiles pour ce stockage TEST déjà présent.

## Fiscalité et observations LIVE du propriétaire

Le prix demeure 499 centimes EUR/mois et les scans gratuits. Le préparateur
conditionnel français déjà présent est réutilisé, jamais un footer global :
preuve FR éligible, draft arrêté dès création, total contrôlé, mention 293 B pour
la période applicable ; 2027 non validé reste bloqué. Aucun changement de facture
historique, paramètre fiscal ou inscription.

Les captures LIVE décrites par le propriétaire le 4 décembre attestent selon lui
produit/prix mensuel inclusif, catégorie txcd_10105001, suivi fiscal sans collecte
lancée, informations entreprise/support/fiscales saisies, moyens/virements actifs
et URLs juridiques encore à compléter. Ces observations sont **rapportées, pas un
audit Stripe LIVE réalisé ici**. Ne pas recréer ces objets ni en déduire une
franchise mondiale ou une garde applicative sûre.

Les études de pays/architecture sont reprises sans réactiver une décision :
restrictions pays et garde précharge fermées ; pas de nouveau paiement initial,
renouvellement ou inscription fiscale. La démonstration fournisseur d'une maîtrise
de tous les renouvellements reste absente. Le code des parcours financiers n'est
pas remplacé par le simulateur de revue.

## Validation externe courte

Textes FR/garanties/RGPD et modalités professionnelles/hébergeur à approuver,
traductions commerciales par langue, données CA/options/territorialité et transition
2027 à faire valider. Adresse, immatriculation, franchise FR, CM2C et contact OVH
sont acquis et ne sont pas redemandés. URLs juridiques LIVE après publication
approuvée seulement. Aucun de ces points n'autorise une vente aujourd'hui.

Le commit peut être revu puis déployé **manuellement en TEST uniquement**, après
accord distinct sur la migration. Auto-déploiement reste false. Aucune nouvelle
variable/clé/service nécessaire pour les captures simulées ; aucune configuration
SMTP ou Stripe du propriétaire n'a été lue ou modifiée.

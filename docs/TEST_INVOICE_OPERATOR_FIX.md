# Correctif facture et commande opérateur — TEST uniquement

Base : `52e10479597a9f33c57043cfc395d93b9c107b6c`.
Pas de déploiement automatique, de nouvelle transaction, de modification LIVE,
de facture historique modifiée ni de nouvelle migration.

## Facture et téléphone

Le contrat PDF accepté est conservé. Le proxy de facture refusait toute
redirection (`redirect:error`) ; ce refus est reproduit avec une réponse
synthétique. Aucun log fournisseur ni accès à la session Android n'établit
qu'il s'agissait de la cause exacte du clic sans effet observé.

Le proxy suit au plus trois redirections, contrôlées **avant chaque requête** :
HTTPS, hôtes exacts `pay.stripe.com` / `invoice.stripe.com`, chemins de PDF
autorisés, sans identifiants URL, port non standard ou fragment. Aucun bearer
Supabase n'est envoyé à Stripe. Un CDN inconnu est refusé, pas autorisé par
suffixe générique. La réponse doit être PDF ou octet-stream, contenir la
signature `%PDF-`, rester sous 5 Mio et respecter le délai global.
Les erreurs réseau sont remplacées par une erreur générique sans URL signée.

Si le PDF ne vient pas, un statut visible apparaît près du bouton. Une action
distincte prépare « Consulter ma facture Stripe », puis un **véritable lien à
toucher**, sans ouverture asynchrone de fenêtre. Le serveur relit la facture
liée au contrat authentifié et contrôle compte, client, abonnement, métadonnées,
mode TEST, prix et paiement avant de retourner son `hosted_invoice_url`.
Le navigateur revérifie hôte/chemin et utilise `noopener noreferrer`.
Le lien reste uniquement en mémoire/DOM et disparaît après fermeture, passage
en arrière-plan, changement de contrat ou de compte/déconnexion. Aucun stockage
local, log d'URL, ID de facture libre ou nouveau document n'est créé.
Le portail client existant est conservé comme autre accès.
Un clic/blob reçu n'est pas présenté comme preuve de fichier enregistré sur Android.

## Action opérateur TEST

Configuration **Vercel TEST uniquement**, jamais production :

- `WARBOOST_TEST_WITHDRAWAL_EXECUTION_ENABLED=true`
- `WARBOOST_TEST_WITHDRAWAL_OPERATOR_UUID` : UUID Auth Supabase du compte fictif
  déjà autorisé, lu dans l'administration TEST (pas le contrat, ni son email).

Ces paramètres sont absents/désactivés par défaut. Aucun JWT ou clé à copier.
Conserver les variables existantes de mode TEST, DB isolée, URL isolée et clés
Stripe TEST. La migration v2_5_35 déjà appliquée n'est pas rejouée.

Après configuration et déploiement manuel TEST, se connecter au compte fictif
autorisé, ouvrir son contrat et sa rétractation enregistrée. Le serveur ne
propose l'action qu'à l'UUID autorisé, avec marqueur Auth serveur et périmètre
synthétique exact. Cocher explicitement l'annulation de l'abonnement TEST et le
remboursement TEST de 4,99 €, puis appuyer sur le bouton sensible.

L'exécution réutilise sans remplacement le registre transactionnel, le bail,
le périmètre serveur, la lecture fournisseur, l'annulation sans prorata/facture,
la liste des remboursements et la clé d'idempotence persistante existants.
Une réponse perdue n'est ni un échec financier certain ni un succès : actualiser
pour relire le registre ; une reprise rapproche Stripe avant tout nouvel envoi.
L'état « terminé » n'est affiché qu'après preuves de remboursement et annulation.
Les actions terminées ou nécessitant revue manuelle ne sont plus proposées.

**Aucune annulation ni remboursement Stripe réel n'a été exécuté pendant cette
correction.** Il reste à déclencher cette seule opération autorisée sur Vercel
TEST après configuration et à vérifier le registre et Stripe. Aucune nouvelle
acceptation, facture ou souscription n'est nécessaire.

## Décisions restantes, sans fausse finalisation

1. **Facturation/pays** : le parcours actuel de première facture d'abonnement
   `charge_automatically` finalise immédiatement. Un webhook tardif ne garantit
   pas un footer avant finalisation. Stripe supporte la modification d'une
   facture encore brouillon et `auto_advance=false` ; le préparateur existant
   sait seulement traiter une facture **déjà retenue**, pas imposer la retenue
   de chaque futur cycle. Décision nécessaire sur une orchestration de
   facturation retenue avant toute finalisation/collecte, ou autre architecture
   fournisseur démontrée, et sur les sources indépendantes de pays admises.
   Un simple passage à `send_invoice` ou un délai de webhook ne suffit pas.
   Référence 293 B uniquement pour les opérations françaises éligibles de
   décembre 2026 ; référence ultérieure à faire valider, sans article inventé.
   Pas de changement de la facture déjà payée. `precharge_country_guard=false`
   et blocage des nouveaux achats conservés ; renouvellements existants non
   arrêtés par ce correctif.
2. **Email** : `WARBOOST_SUPPORT_EMAIL` n'est pas un transport. Identifier le
   fournisseur qui héberge la boîte professionnelle et confirmer si son offre
   actuelle autorise SMTP transactionnel sans coût additionnel. Paramètres à
   fournir ensuite dans les secrets Vercel TEST, jamais dans le chat : hôte,
   port, TLS, utilisateur SMTP et mot de passe applicatif (ou OAuth suivant le
   fournisseur), expéditeur autorisé et destinataire TEST contrôlé. Ce sont des
   **besoins de configuration**, pas des variables actuellement consommées par
   un adaptateur SMTP. Le journal existe déjà ; il manque l'adaptateur autorisé
   avec reprise et rapprochement des réponses ambiguës. SMTP seul ne prouve ni
   déduplication après réponse perdue ni réception. Aucun faux envoi/accusé.

Sources Stripe consultées pour la version API épinglée `2025-02-24.acacia` :
- https://docs.stripe.com/api/invoices/object?api-version=2025-02-24.acacia
- https://docs.stripe.com/api/invoices/update?api-version=2025-02-24.acacia
- https://docs.stripe.com/invoicing/hosted-invoice-page
- https://docs.stripe.com/billing/invoices/subscription

## Vérifications de cette correction

Tests Node ciblés uniquement, API/fournisseur simulés, registre PGlite local :
pas d'appel Supabase distant ou Stripe TEST réel. La facture/PDF consultée
précédemment par le propriétaire n'est pas comptée comme un téléchargement
réussi par cette version. Le rendu de contrôle est un banc visuel synthétique,
pas une session de compte réel. Résultats finaux consignés dans le compte rendu.

- `node --test scripts/verify-test-contract-download-ui.mjs` : **51 PASS**,
  dont affichage et confirmation opérateur dans les 23 locales, erreur PDF,
  lien explicite, absence de double clic et refus d'une réponse tardive.
- Sélection ciblée `official Stripe|hosted invoice|invoice PDF|operator|
  transactional withdrawal|lost refund|lost cancellation|expired ambiguity|
  HTTP|23 locale` dans `scripts/verify-test-contract-operations.mjs` :
  **24 cas PASS** (le conteneur Node externe n'est pas un 25e cas).
  Auth 401/403, autre compte, URL arbitraire/redirection inconnue, MIME,
  bail/concurrence, rapprochement après redémarrage et absence de double
  remboursement sont couverts localement.
- `node --check` sur les quatre modules JS de logique modifiés et
  `git diff --check` : PASS.
- `npm run build:web` et `npm run test:web-build` : PASS, 9 pages et
  161 modules navigateur, sources privées/serveur exclues.
- Capture à 390 px du banc synthétique : boutons et confirmation TEST lisibles,
  pas d'identifiants techniques dans la zone principale. Ni téléphone Android
  réel, ni connexion réelle, ni téléchargement Stripe réel vérifiés ici.

Les journaux de cette passe sont conservés localement sous
`generated-artifacts/invoice-operator-*.log` (hors Git et build).

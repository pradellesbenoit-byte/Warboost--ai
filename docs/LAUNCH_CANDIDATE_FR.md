# Candidat commercial intégré — 4 décembre 2026

## Références et limites de cette livraison

Base TEST `127e9aa467d6e5f81181bcee8d1b46eac21ebd53`.
Comparaison sélective : base publique `f5cc6391657ca9271768c0784732f4e92404a086`,
commerciale `d7a1837595619e40a12e6e442cc7de7d5bd85066`,
revue `a7fda99ea2c5bbdd7aa08e2f0be9f6480a1a8739`.
Aucune fusion globale ni reprise des migrations commerciales parallèles anciennes.
Le SHA final et les traces sont dans le manifeste local généré après commit.

Ce n'est plus un registre sans appelant : trois pages publiques sont incluses dans
`build:web`, accessibles avant connexion depuis l'accueil ; le panneau Compte
appelle les actions `launch_*` de `/api/pro`, après `requireUser`. Il est limité au
compte fictif marqué côté serveur dans l'exact Preview/branche/projet TEST connu.
Les clients ne choisissent ni titulaire, ni destinataire, ni preuve fournisseur.

**Ce n'est pas une activation commerciale.** Le candidat ne peut faire ni débit,
ni remboursement, ni annulation Stripe, ni SMTP. Les anciens parcours TEST et
droits réels restent distincts. `precharge_country_guard=false` et la fermeture
LIVE n'ont pas été modifiés. Aucune date d'ouverture.

## Documents réellement utilisés

- `conditions-commerciales.html` : informations précontractuelles, prix,
  périodicité, acceptation, copie, rétractation/formulaire, résiliation, garanties,
  médiation et clauses internationales.
- `mentions-commerciales.html` : identité/immatriculation déjà établies, adresse
  autorisée reprise de f5cc639, Vercel sourcé, contact et CM2C.
- `confidentialite-commerciale.html` : traitements existants/candidats séparés,
  fournisseurs, droits et limites de conservation/transferts réellement connus.

`launch-documents.js` assemble le texte de ces pages ; version/empreinte puis
texte exact sont archivés par le service. Le SQL interdit une nouvelle empreinte
sous une version déjà archivée. Une correction ultérieure impose une nouvelle
version. La copie PDF vient de l'archive ; son téléchargement ne prouve pas une
remise. Le générateur existant conserve son en-tête TEST par défaut.

Les pages sont des textes commerciaux **à approbation**, pas des CGV déclarées
juridiquement validées ni le document synthétique TEST. Les liens TEST historiques
restent disponibles. La fausse absence de CM2C de l'ancienne page CGV est corrigée.
Les documents français ne sont pas présentés comme traduits juridiquement en
23 langues. L'interface/les locales existantes sont conservées ; le panneau
candidat fournit ses explications en français/anglais, titres localisés et noms
de pays par `Intl.DisplayNames`. Les autres traductions commerciales restent à
approuver. Aucun téléphone, numéro TVA ou détail administratif absent n'est inventé.

## Circuit persistant et cinq sources

`launch_accept` crée contrat + événement document + file + première période dans
une transaction. Une commande simulée confirmée par le protocole crée l'événement
order avec une clé propre à la période ; un renouvellement n'écrase pas le premier.
`launch_withdraw` enregistre gratuitement la déclaration dans les 14 jours, avec
confirmation serveur et reçu téléchargeable. `launch_cancel` arrête les périodes
candidates non engagées ; une demande de rétractation ne prétend pas rembourser.
Ni l'une ni l'autre ne modifie l'abonnement Stripe historique.

`launch_verify_refund` est un lecteur fournisseur pour un paiement déjà lié à
une période : contrôle contrat/titulaire, facture/PI/client, dates, TEST,
499 EUR centimes et remboursement intégral unique succeeded. Aucun identifiant
de paiement passé par le navigateur n'est utilisé. Une liaison absente/ambiguë
ou un remboursement partiel ne confirme rien. Les seules liaisons créées par
le simulateur portent des IDs `sim_*`, jamais lus chez Stripe. Dans le test
local de cet observateur, la liaison fournisseur est une fixture SQL explicite,
pas une transaction réellement générée par l'application.

Les cinq sources alimentent `wb_launch_outbox` par trigger. Réservation avec
token persistant, pas d'expiration automatique/reprise ambiguë. Le destinataire
est celui de l'archive issue du courriel Auth confirmé ; sa confirmation actuelle
est recontrôlée côté serveur, un changement bloque le rendu. Le MIME réutilise
l'encodeur existant ; contrat PDF joint et reçu PDF selon événement, modèles FR
`launch-fr-v1`, Message-ID stable. Seul le digest/résultat est journalisé, jamais
corps SMTP, PDF, carte, adresse de localisation ou secret.

Le worker ne dispose d'**aucun appel SMTP**. `simulated` n'est ni `accepted`, ni
reçu. Un rendu ou résultat d'enregistrement ambigu est bloqué pour revue, sans
renvoi automatique. Les cinq messages OVH reçus antérieurement ne sont pas rejoués.

### Traitement automatique préparé, pas seulement bouton manuel

POST `/api/pro?action=launch_worker`, bearer dédié
`WARBOOST_LAUNCH_WORKER_TOKEN` (32 caractères ASCII sûrs minimum), exact Preview
TEST obligatoire. Une invocation traite au plus un contrat/cinq jobs, hors de la
requête initiale du client. Le panneau peut aussi capturer explicitement sa file.

`supabase/schedule_launch_capture_worker.sql` prépare un cron HTTP toutes les dix
minutes via **pg_cron + pg_net + Vault existants**. Aucun job/extension installé
par la migration. Il refuse doublon ou configuration absente ; surveiller à la
fois exécution cron ET réponse HTTP, pas seulement l'acceptation pg_net.
La disponibilité et le fonctionnement distants ne sont pas établis ici.
Si Vercel protège le Preview, le cron nécessite son accès autorisé ; ne pas
désactiver cette protection. Aucun service payant ou nouvel hébergeur proposé.

## Fiscalité exécutée avant première échéance et renouvellement simulés

Le circuit candidat ne dépend pas de l'ancien `automatic_tax=true` : pour une
opération française en franchise effectivement qualifiée il prépare un draft
privé, `auto_advance=false`, `send_invoice`, prix 499 EUR, pas de taux artificiel,
pas de lien hébergé ouvert avant décision, mention CIBS contrôlée. Puis
PaymentIntent à confirmation ET capture manuelles : garde avant confirmation,
nouvelle garde avant capture et relecture du draft. Un changement de pays, seuil,
année, consentement arrêté ou preuve expirée bloque. SCA ne signifie pas payé :
l'état reste réservé pour revue ; **la reprise SCA réelle n'est pas raccordée**.

Réservations globales sérialisées + jeton de profil/compteur de réservations :
deux contrats ne peuvent consommer simultanément la même marge au seuil.
Les montants sont des entiers en centimes ; les paiements virtuels restent dans
le budget candidat, jamais dans les droits PRO réels ou les statistiques joueurs.
Le profil doit contenir un CA global complet initial (tous canaux concernés),
N/N-1 et date de revue, pas seulement les ventes WarBoost. Ne pas réimporter dans
ce baseline les périodes déjà ajoutées par la file : cela doublerait leur compte.
Les seuils français encodés sont ceux de la source officielle consultée en 2026 ;
revue des règles nécessaire lors d'un changement d'année/régime.

Deux observations serveur distinctes (pays bancaire Stripe + pays IP Vercel),
cohérentes avec l'adresse de facturation, sont collectables en lecture seule.
Le territoire TVA exact doit en plus être revu et lié à l'empreinte de l'adresse ;
un simple pays ISO ne couvre pas les exceptions territoriales. Le code ne fait
ni de la sélection ni de l'IP seule une preuve suffisante. Pas de conservation
d'IP brute/adresse de carte, pas de saisie client d'une attestation validée.
Un renouvellement sans preuve fraîche est bloqué ; cela n'est pas encore une
solution fournisseur démontrée pour une collecte autonome hors session.

### Matrice des règles, pas une activation de pays

| Zone | Règle sourcée | Traitement candidat |
|---|---|---|
| France éligible | Franchise confirmée SIE ; source F36244 : services 37 500 EUR N-1, majoré 41 250 N | CIBS conditionnel ; baseline complet, preuve et marge exigés |
| Autres territoires TVA UE B2C | 10 000 EUR HT GLOBAL ventes à distance concernées + TBE transfrontières, N ET N-1 ; établissement dans un seul État et absence d'option destination | Autorisable dans le simulateur si toutes conditions/proves réunies, pas France seule définitive |
| UE au-delà/option destination | En principe taxe au lieu client, OSS possible ; franchise européenne sur demande 100 000 EUR UE N/N-1 + seuil/accord local | Fermé : aucun OSS/EX ou pays approuvé supposé ; décision de régime et admission réelle nécessaires |
| Royaume-Uni | HMRC : non-établi fournissant des services numériques B2C imposables au Royaume-Uni doit s'immatriculer | Fermé, pas de seuil domestique britannique présumé applicable |
| Canada | ARC : recettes applicables transfrontières >30 000 CAD sur toute période de 12 mois pour fournisseurs concernés ; obligations provinciales distinctes | Fermé tant que province, CA/période, change et obligations locales ne sont pas documentés |
| Australie | ATO : GST turnover pertinent connecté à l'Australie ≥75 000 AUD ; périmètre agrégé services/produits numériques et biens importés de faible valeur concernés | Fermé faute de CA AUD pertinent et traitement local établi |
| États-Unis / autres | Aucune règle nationale universelle documentée ici ; obligations état/locales à qualifier | Fermé, jamais ouverture mondiale par défaut |

Hors UE : la réponse SIE « généralement hors TVA française »/absence de DES B2C
ne tranche ni taxes locales ni référence française exacte du service électronique.
Aucun footer art. 259-1 n'est donc émis par hypothèse. B2B UE et DES hors offre de
lancement. Aucun nouvel avis sur les achats Replit, question séparée.

### Blocage fournisseur précis, non masqué par les fixtures

`runControlledPeriod` est appelé par l'API candidate, mais le seul adaptateur
activable ici est en mémoire et signale simulation. Il refuse un adaptateur réel.
Pour une véritable ouverture, restent à implémenter/démontrer le rattachement
atomiquement sûr du PI contrôlé à une facture Stripe et la reprise SCA/off-session.
La finalisation d'une facture ouverte peut exposer un second chemin de paiement
(portail/lien) : un webhook tardif ne le sécurise pas. Le protocole exige donc
`invoiceForPayment` après capture, vérifie la liaison, mais aucun mapping HTTP
Stripe fournisseur de cette étape n'est livré comme fonctionnel.

La version historique est `2025-02-24.acacia`. La documentation Basil du
31 mars 2025 change `Invoice.payment_intent` et le modèle de paiements de facture ;
ne pas simplement copier l'endpoint actuel `attach_payment` ou basculer toute
l'API. Une validation isolée de la stratégie facture/PI et des chemins portail
est nécessaire. Ce blocage demande encore du code/une preuve fournisseur,
**pas seulement une variable à cocher par le propriétaire**.

## Schéma proposé et configuration minimale

Une seule nouvelle migration commerciale séparée :
`supabase/migration_v2_5_40_launch_candidate.sql` : huit tables `wb_launch_*`,
RLS, RPC service_role, pas d'accès anon/authenticated, archives/audit immuables.
Préconditions : `auth.users(id,email,email_confirmed_at)`, `gen_random_uuid`,
noms absents (collision = arrêt/rollback transactionnel). V34..39 n'est ni requis
par cette migration séparée ni réappliqué. Aucune lecture/modification distante
de schéma ici ; les préconditions doivent être comparées avant accord d'application.

Réutiliser les sauvegardes existantes et le plan de restauration déjà connu ;
pas de nouveau test de sauvegarde lancé. Retour applicatif vers 127e9aa possible,
désactiver uniquement le cron candidat ; conserver archives, audit et réservations,
pas de suppression de preuves ou réessai automatique d'un cas ambigu.

Pour un déploiement TEST ultérieur : après accord sur V40 et comparaison du schéma,
application TEST seulement, déploiement manuel du commit, puis si souhaité
configuration du bearer Preview et des deux entrées Vault du script. Aucun secret
à donner au chat ; aucun secret TEST transféré à LIVE. Le `includeFiles` Vercel
reste une chaîne glob et inclut polices, documents FR historiques et trois pages.
Pas de treizième fonction, pas de `cron` Vercel supposé fonctionner en Preview.

## Acquis à ne pas refaire / seuls gestes restant au propriétaire

Acquis : identité/immatriculation, adresse autorisée, régime FR, CM2C, boîte OVH,
numéro intra attribué, prix 4,99, scans gratuits ; cinq réceptions SMTP TEST,
paiement/contrat/facture/annulation/remboursement/sync PRO historiques, sauvegarde,
V39 et contrôle des cinq triggers déjà réalisés par le propriétaire.
Produit/prix/webhook LIVE existants et réglages décrits : pas recréés ni audités ici.

1. Approuver les textes candidats ; recopier des pièces déjà détenues les seules
   valeurs non retrouvées (numéro intra exact, téléphone pro, rapprochement hébergeur),
   fixer conservation/transferts et finaliser traductions/encadrés réglementaires.
   Ce n'est pas redemander l'adresse ou la franchise au SIE.
2. Renseigner baseline CA pertinent N/N-1, options de territorialité et preuves/
   revue des territoires. Au-delà du seuil UE ou hors UE : régime/obligations réels,
   pas besoin d'une autorisation générale du SIE.
3. Autoriser, si voulu, uniquement V40 et le déploiement manuel TEST, puis le
   planificateur de capture avec paramètres privés dans Vercel/Vault.

Ces gestes ne résolvent pas à eux seuls le blocage fournisseur ci-dessus. Aucun
envoi commercial réel ni encaissement LIVE n'est prêt à activer avec ce commit.

## Paramètres d'isolation et contrôles enregistrés le 4 décembre 2026

Le garde exige `WARBOOST_COMMERCIAL_MODE=test`, `VERCEL_ENV=preview`, la branche
TEST exacte, `WARBOOST_APP_URL=https://checkout-test.warboost.fr` et l'URL DB TEST
déjà utilisée par le site. Le compte fictif doit porter le marqueur serveur
`app_metadata.warboost_contract_test=true`. Ne pas attribuer ce marqueur à des
joueurs réels ni modifier un profil pour contourner le refus.

- `node --test scripts/verify-launch-candidate.mjs` : **15/15 réussis**.
  Appels au vrai handler `api/pro.js`, vrai SQL V40 sur PostgreSQL embarqué PGlite,
  Supabase/Stripe/Auth HTTP remplacés par fixtures ; pas une validation distante.
- Après ajout du MIME/PDF : reprise ciblée des **4 scénarios concernés, 4/4 réussis**.
  Deux PDF réellement présents dans le MIME du reçu ; aucun appel SMTP.
- Après fermeture explicite hors mode TEST : scénario worker/token/destinataire/
  mode revérifié, **1/1 réussi**. Les suites historiques ne sont pas relancées.
- `npm run build:web` puis `npm run test:web-build` : réussis ; 12 pages,
  164 modules navigateur, aucune source privée/native exposée dans le bundle web.
- `node --check` et `git diff --check` : réussis.
- Schéma officiel `https://openapi.vercel.sh/vercel.json` consulté :
  type `includeFiles=string`, glob contrôlé : 2 fichiers polices/licence,
  5 documents FR existants et 3 nouvelles pages = **10 correspondances**.
  **12 fonctions API**, pas de nouveau point d'entrée serverless.
- Capture locale à 390×844 de la page de conditions : texte et navigation sans
  débordement visible. Seule requête manquante : favicon.ico du serveur statique ;
  page/CSS en HTTP 200. Le panneau authentifié n'a pas été parcouru sur Android.
- Aucun build Vercel distant, migration distante, tâche cron distante, transaction,
  email réel ou déploiement n'a été lancé.

Traces locales ignorées par Git dans `generated-artifacts/launch-candidate/` :
`tests-initial-15.log`, `mail-final.log`, `mode-guard-final.log`,
`build-final.log`, `web-build-final.log`, `vercel-check.json`,
`conditions-mobile.jpg`. Le manifeste final précise le SHA poussé et les fichiers.

## Sources consultées

- https://entreprendre.service-public.gouv.fr/vosdroits/F36244 :
  CIBS « art. L. 223 et s. », ancienne mention 293 B tolérée jusqu'au 31/12/2027.
- https://www.impots.gouv.fr/professionnel/suis-je-concerne-0 : seuil global UE,
  année courante/précédente, établissement unique.
- Réponses SIE 25/11 et 01/12/2026 : faits transmis par le propriétaire ; pas de
  copie privée publiée, pas de lecture d'un mémento/secret inventée.
- https://entreprendre.service-public.gouv.fr/vosdroits/F33527
- https://entreprendre.service-public.gouv.fr/vosdroits/F23455
- https://entreprendre.service-public.gouv.fr/vosdroits/F37351
- https://www.gov.uk/guidance/the-vat-rules-if-you-supply-digital-services-to-private-consumers
- https://www.canada.ca/en/revenue-agency/services/tax/businesses/topics/gst-hst-businesses/digital-economy-gsthst/find-out-need-register/cross-border-threshold-amounts.html
- https://www.ato.gov.au/businesses-and-organisations/international-tax-for-business/non-resident-businesses-and-gst
- https://docs.stripe.com/billing/collection-method
- https://docs.stripe.com/invoicing/integration/automatic-advancement-collection
- https://docs.stripe.com/api/payment_intents/create
- https://docs.stripe.com/changelog/basil/2025-03-31/add-support-for-multiple-partial-payments-on-invoices
- https://vercel.com/docs/headers/request-headers
- https://supabase.com/docs/guides/functions/schedule-functions
- https://vercel.com/legal/terms

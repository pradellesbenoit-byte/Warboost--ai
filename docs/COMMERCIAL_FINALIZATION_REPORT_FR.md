# Mise à jour Managed Payments — 5 décembre 2026

## Supplément — contrôle final demandé

Base examinée : `c94665b500f0a78374cb29f9065fb9c686e0c985`, branche `warboost-ai-preview-a2353d90-20261125`.

- L'offre reste un seul abonnement de **4,99 EUR/mois, prix inclusif**, avec scans gratuits et analyses IA PRO. Les événements `trialing` non payés ne donnent plus PRO ; un statut d'abonnement actif ne suffit pas sans un Checkout ou une facture payée vérifiée.
- Le contrôle beta signalé précédemment était un défaut de fixture temporelle : le code bêta a réellement expiré le 31 octobre 2026, tandis que le test attendait encore le cas « code invalide ». Le test emploie maintenant une horloge synthétique antérieure à l'échéance pour couvrir l'invalidation, sans prolonger le code en production ; le scénario d'expiration reste séparément couvert. `npm run test:beta-activation` passe.
- La documentation Stripe officielle confirme que le blocage natif ne s'applique qu'aux nouveaux Checkouts/Payment Links : il ne bloque pas une adresse modifiée après la commande, et le renouvellement peut alors sortir de la couverture fiscale. La documentation Managed Payments indique aussi que Link donne accès à la mise à jour d'adresse de facturation. Verrouiller les mises à jour du portail WarBoost ne suffit donc pas à prouver la sécurité des renouvellements.
- Le code LIVE exige désormais également la référence du dossier Stripe attendu et une confirmation distincte des contrôles de renouvellement. Ces valeurs sont des verrous manuels, pas une preuve de réponse Stripe. Aucun accès Stripe n'est connecté à cet environnement ; le dossier `sco_Vko05D0liEdFwK` et les réglages du compte n'ont pas été consultés. **Le blocage géographique n'est pas déclaré actif et aucun verrou n'a été renseigné.**
- Les seuls documents légaux disponibles dans le dépôt restent des brouillons avec champs manquants : identité EI, SIREN/SIRET, responsable de publication, contacts professionnels et coordonnées contractuelles de l'hébergeur. Aucune donnée n'a été déduite ou publiée. Le texte CM2C fourni et l'adresse déjà autorisée sont conservés.
- Le registre d'acceptation, l'accusé durable automatique et le remboursement réel ne sont pas en service pour les ventes LIVE. Les outils existants de contrats sont TEST uniquement : téléchargement authentifié et accusé utilisateur ne certifient ni une remise juridique sur support durable ni l'envoi sans délai. Aucune intégration d'e-mail n'est configurée. Le portail Stripe existant peut porter la résiliation si son paramétrage est validé ; cela ne remplace pas la rétractation.
- Aucun checkout réel TEST, 3DS, facture PDF, gestion Link d'adresse, changement de pays avant renouvellement, rétractation/remboursement ou accusé durable n'a été exécuté. Aucune migration Supabase n'a été appliquée. Aucun paiement, push de configuration Stripe, déploiement ou changement LIVE n'a eu lieu dans cette intervention.
- Vérifications ciblées de cette intervention : `npm run test:billing` — PASS, 31 scénarios simulés ; `npm run test:beta-activation` — PASS ; `npm run test:web-build` — PASS ; `git diff --check` — PASS. Aucun appel réseau à Stripe.

### Conditions et paramètres encore requis avant toute vente LIVE

**Variables d'environnement — noms exacts lus dans le code, aucune valeur LIVE configurée par cette intervention :**

`WARBOOST_COMMERCIAL_MODE=live`, `WARBOOST_LIVE_PAYMENTS_ENABLED=true`, `WARBOOST_LIVE_WEBHOOKS_ENABLED=true`, `WARBOOST_APP_URL`, `STRIPE_LIVE_SECRET_KEY`, `STRIPE_LIVE_WEBHOOK_SECRET`, `STRIPE_LIVE_PRICE_PRO_MONTHLY`, `STRIPE_LIVE_PRODUCT_PRO`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `WARBOOST_LEGAL_BUSINESS_NAME`, `WARBOOST_SUPPORT_EMAIL`, `WARBOOST_TERMS_URL`, `WARBOOST_PRIVACY_URL`, `WARBOOST_COMMERCIAL_DOCS_APPROVED=true`, `WARBOOST_LIVE_MANAGED_PAYMENTS_ENABLED=true`, `STRIPE_LIVE_TAX_CODE`, `WARBOOST_LIVE_TAX_READY=true`, `WARBOOST_LIVE_UNSUPPORTED_COUNTRY_BLOCK_CONFIRMED=true`, `WARBOOST_LIVE_COUNTRY_BLOCK_SUPPORT_CASE_ID=sco_Vko05D0liEdFwK`, `WARBOOST_LIVE_RENEWAL_COUNTRY_CONTROLS_CONFIRMED=true`, `WARBOOST_LIVE_PORTAL_ADDRESS_UPDATES_DISABLED=true`, `STRIPE_LIVE_BILLING_PORTAL_CONFIGURATION_ID=bpc_…`.

`WARBOOST_LIVE_SERBIA_VAT_UNREGISTERED_CONFIRMED=true` est une condition facultative pour inclure la Serbie uniquement si le vendeur confirme ne pas y être immatriculé à la TVA. Ne pas définir les verrous de pays/renouvellement avant la réponse officielle liée au dossier.

**Réglages et validations externes :**

1. Faire confirmer par Stripe Support, dans le dossier indiqué, l'activation effective du blocage natif et la manière de contrôler les changements d'adresse dans Link et leur effet avant les renouvellements. La documentation publique avertit que le blocage Checkout seul ne couvre pas ce cas ; ne pas le remplacer par une règle Radar payante.
2. Dans le Dashboard LIVE, confirmer Managed Payments, l'éligibilité Managed Payments du code fiscal existant, le prix déjà créé à 4,99 EUR inclusif, la configuration réelle du portail et le réglage de traitement des demandes de remboursement Link. Ne pas recréer le produit ou le prix.
3. Fournir puis faire valider l'identité/contact légal manquants, les mentions, les CGV et la politique de confidentialité ; valider avec un conseil la rétractation, le rôle contractuel Stripe/Link, la facturation et le géoblocage UE.
4. Mettre en place et vérifier une remise durable des conditions acceptées et des accusés de rétractation, avec reprise en cas d'échec. Le compte Stripe/API ne dispose pas ici d'un fournisseur d'e-mail configuré ; le téléchargement JSON TEST existant ne vaut pas cette preuve.
5. Après ces validations, exécuter en Stripe TEST les parcours de carte/3DS, achat payé, facture, portail, résiliation, changement d'adresse dans Link, renouvellement, rétractation et remboursement ; vérifier qu'aucun renouvellement ne peut sortir de la couverture fiscale. Ces essais restent à faire et ne sont pas remplacés par les fixtures.

## État

Préparation partielle sur la branche courante `warboost-ai-preview-a2353d90-20261125` ; **la commercialisation n'est pas finalisée et les paiements LIVE restent fermés**. Le propriétaire indique que le compte Stripe LIVE est prêt et que le produit est éligible ; ces deux éléments n'ont pas été vérifiés dans Stripe pendant cette intervention.

Aucun nouveau paiement, appel Stripe LIVE, déploiement, changement de production ou migration Supabase n'a été effectué. Les tests de facturation utilisent un fournisseur simulé et une base PostgreSQL en mémoire. Aucune branche supplémentaire n'a été créée et aucune fonction API n'a été ajoutée.

## Changements livrés

- `/api/pro` conserve sa route unique et accepte le Web Handler Vercel `Request`/`Response`. Il lit les octets avec `request.arrayBuffer()` avant toute interprétation. L'adaptateur Node historique reste disponible pour les appels internes existants.
- La signature Stripe est calculée sur les octets exacts du corps. L'activation PRO exige les preuves de paiement et les métadonnées Managed Payments attendues ; les journaux d'événements, verrous de compte, rejouabilité et déduplication restent en place.
- Le Checkout existant utilise la version API `2025-03-31.basil` et `managed_payments[enabled]=true`. Le montant reste 499 centimes EUR par mois, prix inclusif, sans `automatic_tax[enabled]`, paramètre `expires_at` non compatible ni facturation personnalisée parallèle pour ces abonnements. Les scans et droits de bêta restent indépendants.
- Le préfiltre correspond aux 82 destinations de couverture transfrontalière de la documentation Stripe consultée ; la Thaïlande et la Turquie ont été ajoutées. La Serbie est cachée sauf confirmation que le vendeur n'y est pas immatriculé à la TVA. Le préfiltre ne remplace pas le blocage natif Stripe.
- Le verrou LIVE exige explicitement la confirmation du réglage natif Stripe Support, la référence exacte du dossier demandé, la confirmation des contrôles de renouvellement après mise à jour d'adresse Link, la désactivation des changements d'adresse dans le portail, la configuration Managed Payments/taxe et l'approbation commerciale. Le portail LIVE est vérifié avant création Checkout ou portail.
- Le brouillon interne des CGV décrit le rôle de Stripe/Link comme marchand officiel, les factures, renouvellements, annulation et la séparation d'avec la rétractation. Il reste non publié et non validé ; la page légale publique n'a pas été modifiée.
- Les messages de commercialisation ont été répercutés dans les packs locaux existants. Les 23 variantes disponibles (français et 22 autres) ont été conservées.

## Vérifications ciblées

| Contrôle | Résultat | Limite |
|---|---|---|
| `npm run test:billing` | PASS, 31 scénarios | Stripe et ses transitions sont simulés ; aucune carte ni 3DS réels |
| `node --test scripts/verify-test-contracts.mjs` | PASS, 55 tests | Base PGlite isolée ; aucun déploiement Supabase |
| `npm run test:trust-international` | PASS, 50 tests | Pages et rendu localisés |
| `npm run test:web-build` | PASS | Brouillons internes exclus du build publié |
| `npm run test:translation-completion` | PASS, 4 238 traductions/21 locales non françaises | Ce contrôle ne certifie pas une relecture native |
| `npm run check` | PASS | Vérification syntaxique ciblée par le projet |
| `node scripts/verify-invite-admin-api-v2.5.26.mjs` | PASS | Compatibilité d'une fonction voisine |
| `node scripts/verify-beta-activation-atomic.mjs` | PASS après correction de la fixture | Horloge synthétique antérieure au cutoff ; le cutoff de production reste inchangé |

Une livraison signée avec espaces et retours de ligne a été vérifiée via le Web Handler, puis redélivrée pour confirmer la déduplication. Les contrôles simulés couvrent aussi le prix TTC inclusif, l'absence des paramètres incompatibles, la création TEST/LIVE simulée, le refus d'un prix exclusif, l'activation après événement signé payé, l'impayé, le renouvellement et la résiliation.

## Blocages restants avant toute vente LIVE

1. **Réglage natif Stripe à activer et confirmer par Stripe Support.** Stripe indique que ce blocage s'applique aux nouvelles sessions Checkout/Payment Links et ne bloque pas une adresse modifiée ensuite. La configuration réelle du compte n'a pas été consultée ni changée.
2. **Configuration LIVE à vérifier dans Stripe.** Confirmer Managed Payments activé, éligibilité réelle du produit et de son code fiscal, prix existant de 4,99 EUR inclusif, couverture fiscale, et portail avec mises à jour d'adresse désactivées. Le statut communiqué par le propriétaire n'est pas une preuve d'exécution.
3. **Serbie conditionnelle.** Confirmer que le vendeur n'est pas immatriculé à la TVA en Serbie avant de l'ajouter au préfiltre.
4. **Validation juridique, fiscale et géoblocage UE.** Le brouillon des CGV comporte encore des éléments à confirmer sur l'identité/contact professionnel, la répartition des responsabilités Stripe/WarBoost, la remise durable des conditions, les factures réelles et le traitement des droits consommateurs. L'annulation via portail n'est pas la rétractation. Le parcours de rétractation, accusé durable et remboursement n'est pas implémenté ou testé. Un juriste doit aussi examiner la restriction géographique au regard du règlement UE sur le géoblocage.
5. **Essais réels en mode TEST.** Aucune session Stripe réelle, carte, 3DS, portail, facture PDF ou renouvellement n'a été testé. La lisibilité du formulaire hébergé dépend du thème Stripe ; aucun réglage de marque Stripe n'a été modifié ou vérifié visuellement.

Sources Stripe consultées :

- [Mise à jour Checkout pour Managed Payments](https://docs.stripe.com/payments/managed-payments/update-checkout)
- [Couverture fiscale Managed Payments](https://docs.stripe.com/payments/managed-payments/tax-compliance)
- [Blocage natif des pays non couverts](https://support.stripe.com/questions/block-payments-from-tax-unsupported-countries?locale=en-GB)
- [Fonctionnement de Managed Payments et Link](https://docs.stripe.com/payments/managed-payments/how-it-works)
- [Remboursements et demandes client Managed Payments](https://support.stripe.com/questions/managed-payments-transaction-support-refunds-and-order-management)
- [Configuration du portail client](https://docs.stripe.com/customer-management/configure-portal)
- [Code de la consommation, article L221-21](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000053310520/2026-12-02)
- [Code de la consommation, article D221-5](https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000053303365/2026-11-16)

---

# Résultat de la finalisation commerciale — 1er décembre 2026

**PARTIEL — ouverture commerciale LIVE toujours bloquée.**

Base examinée : `f5cc6391657ca9271768c0784732f4e92404a086`, branche commerciale existante. Ce rapport distingue une présence de texte vérifiée d'un parcours commercial opérationnel. Aucun engagement de conformité mondiale ni d'ouverture le 8 décembre.

## Livré et vérifié localement

- Texte français CM2C fourni conservé mot pour mot dans les mentions publiques et les deux brouillons concernés ; lien de saisine actif dans le HTML.
- Traductions informatives des coordonnées et de la clause dans les 23 variantes. Notice précontractuelle dans la section PRO de l'application, mise à jour lors du changement de langue, sens RTL arabe respecté. Aucune case d'acceptation, renonciation, fonction de paiement ou donnée de compte n'est modifiée.
- Adhésion active jusqu'au 19/08/2029 **confirmée par le propriétaire**, pas par une connexion au portail effectuée ici. L'adhésion n'est plus un blocage. Aucun justificatif, contrat, numéro d'adhésion ou nouvelle inscription/paiement CM2C.
- État Stripe LIVE transmis reporté dans le dossier fiscal, sans appel aux API Stripe ni modification de paramètres : 499 centimes EUR/mois inclusif, code produit `txcd_10105001`, défaut global exclusif sans priorité sur le prix explicite, zéro inscription de collecte et zéro facture LIVE signalés, huit événements webhook, identifiants fiscaux par défaut non configurés dans les paramètres consultés.
- Documentation Stripe consultée sur la catégorie AIaaS cloud usage personnel, la priorité du comportement du prix et la différence preview/facture. Pas de reclassification automatique du produit.
- Préparation locale TEST de paramètres candidats pour une facture française éligible, **sans facture émise ni autorisation d'encaisser** : `lib/test-invoice-preparation.js`. Montant total 499 centimes, mention 293 B pour décembre 2026 seulement, aucun taux de TVA fictif, aucun paramètre d'augmentation du prix. Les opérations étrangères sont refusées par cette préparation spécialisée, pas couvertes par une exemption globale.
- Adresse de l'exploitant strictement inchangée ; brouillons toujours incomplets et hors publication web. Les autres coordonnées privées ne sont pas demandées/publiées.

## Dernière exécution des contrôles

| Commande | Résultat | Portée exacte |
|---|---|---|
| `node --test scripts/verify-commercial-finalization.mjs` | 42 PASS, 0 FAIL | 23 locales CM2C et DOM précontractuel simulé ; formulation française ; spécification de facture TEST et refus des cas incohérents ; vrai helper de portail existant avec HTTP simulé et isolation par compte ; échéance PRO ; protections inchangées |
| `npm run test:trust-international` | 50 PASS, 0 FAIL | Rendus DOM simulés des pages publiques, langues, avertissements, source française et liens, refus de traductions partielles, accès statiques |
| `npm run build:web` | PASS | 9 pages et graphe navigateur complet ; documents privés hors build |
| `npm run test:web-build` | PASS | Imports, sorties publiques, absence de documents/code privés et cache |

Ces résultats ne sont ni une facture Stripe TEST/PDF réelle, ni un passage utilisateur connecté sur son téléphone, ni une résiliation Stripe réellement effectuée. Le test de portail appelle le helper existant avec des réponses HTTP synthétiques ; il vérifie le client rattaché au compte, le refus d'URL non sûre et du mauvais mode. Le test d'échéance vérifie que l'accès reste actif avant la fin de période malgré `cancel_at_period_end`, sans supprimer de données. **Il ne prouve pas les réglages réels de résiliation du portail.**

Les suites lourdes IA/scans/Stripe et la base utilisateurs n'ont pas été relancées ou consultées. Les tests ciblés lisent le code de protection ; aucun secret réel n'est injecté dans leurs processus synthétiques.

## Non livré comme fonctionnalité opérationnelle

1. **Facture Stripe TEST émise, PDF et mention finale** : pas de credentials/identifiants TEST configurés dans ce Replit consulté, pas de client TEST lié ni d'identité émetteur complète. Le module ne fait aucun appel réseau, ne finalise/crée aucune facture et ne modifie aucun client Stripe. Sa sortie dit explicitement qu'il ne s'agit pas d'une facture émise. La mention réelle reste à vérifier ; pas de preuve remplacée par un spécimen.
2. **Rétractation électronique** : pas de chaîne transactionnelle réception → accusé durable horodaté → traitement/remboursement, ni de canal de notification vérifié raccordé. Aucune nouvelle interface prétendant réussir n'a été ajoutée. Le dossier décrit les dépendances et étapes exactes ; il faut encore implémenter puis tester identification/confirmation, isolation, copie immuable, remise durable, échecs, reprise et remboursements idempotents. L'absence d'information initiale correcte peut étendre le délai : ne pas figer un refus automatique après quatorze jours.
3. **Remise contractuelle** : les CGV restent incomplètes. Un lien vers une page et une version ne prouvent pas l'archivage d'une copie ni sa remise au consommateur. Canal durable, preuve d'acceptation, copie/version/hash et réception doivent être construits et prouvés.
4. **Pays/taxe/prix avant débit initial et renouvellement** : architecture actuelle Checkout hébergé toujours insuffisante pour cette preuve. Pas d'adaptateur validé de preuves admises, ni de contrôle avant encaissement démontré sur les changements/contradictions/expirations. Les refus du préparateur TEST sont des contrôles de paramètres, pas une preuve de résidence ni une intégration de préautorisation. **`precharge_country_guard=false` reste inchangé.**
5. **Données légales** : identité EI/SIREN/SIRET/responsable de publication, contact professionnel et voie hors connexion, coordonnées contractuelles d'hébergement, durées et transferts, conditions et garanties numériques exactes restent à compléter/valider. Adresse et médiateur connus ne sont plus à réinventer.

## Prochaine preuve nécessaire avant ouverture

Fournir la configuration TEST de manière sécurisée, les coordonnées professionnelles autorisées et des documents validés ; concevoir le stockage/accusé durable avec une délivrance prouvable ; implémenter les actions authentifiées dans les routes existantes seulement après cette conception, avec traitement d'erreurs distinct de l'acceptation de la demande ; démontrer le contrôle fiscal avant débit et les renouvellements. Faire ensuite des essais TEST isolés, sans données réelles ni paiement LIVE. La réception d'une demande, la résiliation et le remboursement doivent garder des états distincts et être récupérables sans double exécution.

**Aucune nouvelle fonction serveur, aucun service payant, aucune migration, aucune modification Stripe LIVE/production et aucun déploiement.** Les 12 fonctions et le refus LIVE sont conservés. Le code vérifié peut être soumis au contrôle du propriétaire ; la vente ne peut pas être déclarée prête.

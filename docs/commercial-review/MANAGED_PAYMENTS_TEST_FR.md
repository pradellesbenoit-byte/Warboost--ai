# WarBoost — rapport Managed Payments TEST

**Date :** 5 décembre 2026

**Branche visée :** `warboost-free-account-preview-20261117`
**État :** correctif préparé et vérifié localement. Aucune transaction Stripe, migration Supabase, activation LIVE, fusion de production ni publication n’a été effectuée.

## Changements livrés sur TEST

- Les nouvelles souscriptions PRO passent par le Checkout Stripe hébergé avec `managed_payments[enabled]=true`, version API `2025-03-31.basil`, prix récurrent de 4,99 EUR/mois et `tax_behavior=inclusive`. Les scans restent gratuits.
- La vérification serveur refuse un prix qui ne correspond pas au produit, à la devise, au montant, à la fréquence, au code fiscal attendu ou au traitement inclusif.
- Les paramètres incompatibles avec Managed Payments ne sont pas envoyés : `automatic_tax`, `tax_id_collection`, `adaptive_pricing`, `payment_method_types`, `payment_method_configuration`, `customer_update[address]`, `shipping_address_collection` et `invoice_creation`.
- La liste de préfiltrage TEST contient **79 marchés** de couverture fiscale documentés. La Serbie reste exclue tant que la condition d’inscription fiscale du vendeur n’est pas confirmée.
- Le Checkout recueille toutefois l’adresse finale et peut permettre au client de la modifier. Le sélecteur WarBoost n’est donc pas une restriction effective du pays au moment du paiement. **Tous les paiements LIVE restent bloqués**, y compris pour les marchés couverts, jusqu’à ce qu’un contrôle fiable du pays final soit démontré.
- Le parcours de carte personnalisé, les SetupIntent dédiés et les renouvellements prélevés par WarBoost sont désactivés pour les nouvelles souscriptions. Les actions historiques concernées répondent `410`. Les nouvelles factures, moyens de paiement, renouvellements, résiliations et remboursements passent par Stripe/Link ; aucun prélèvement ou document de paiement WarBoost parallèle n’est créé pour un nouvel abonnement Managed Payments.
- PRO n’est accordé qu’après événement Stripe signé et preuve serveur de paiement. Les protections cryptographiques, le journal idempotent, les réessais sûrs, l’isolation TEST/LIVE et les droits bêta indépendants sont conservés.
- L’API Vercel utilise `request.arrayBuffer()` pour obtenir les octets originaux avant toute interprétation du corps. Le webhook passe toujours par le même gestionnaire et le même contrôle de signature. Le nombre de fonctions Vercel reste **12**.
- Les CGV candidates décrivent le rôle de Stripe/Link, le prix taxes comprises, les factures, le renouvellement, la résiliation et la rétractation. Elles restent explicitement en brouillon et ne constituent pas une validation juridique.
- Le Checkout hébergé remplace le formulaire de carte WarBoost : Stripe contrôle son rendu et son accessibilité. Le formulaire hébergé n’a pas été ouvert dans une session Stripe réelle.

## Vérifications locales réussies

| Vérification | Résultat |
|---|---|
| `npm run test:billing` | **33 scénarios réussis** : requêtes Checkout simulées, marchés, prix, consentement, activation et révocation PRO, renouvellements, isolation de compte et LIVE fermé. |
| Signature webhook locale | Événement synthétique signé avec HMAC ; octets originaux lus par `Request.arrayBuffer()` ; doublons et livraisons concurrentes sans double traitement ; signatures invalides et expirées refusées. |
| `npm run test:contract-operations` | **102 tests réussis**, y compris les factures historiques, le parcours PDF officiel, les demandes de rétractation et les garde-fous de remboursement sur 23 variantes de locale. |
| Garde des anciens parcours | `test:stripe-setup-flow`, `test:precharge-guard` et `test:stripe-setup-ui` réussis ; 12 fonctions Vercel, aucun parcours de débit personnalisé parallèle. |
| `npm run check` | Réussi. |
| `npm run build:web` et `npm run test:web-build` | Réussis : 12 pages, 164 modules navigateur, configuration Vercel vérifiée. |
| `npm run test:roster-diagnostic` | Réussi : 12 fonctions Vercel. |
| Langues | Contrôle de traduction réussi : 4 238 traductions complétées dans 21 locales non anglaises ; 23 variantes de locale conservées (anglais US/UK compris). |
| Données et dépenses | Aucun appel réseau Stripe, aucun paiement ou objet Stripe créé, aucune écriture Supabase distante, aucune migration distante et aucune dépense supplémentaire. Les migrations existantes ne sont jouées que dans les tests PostgreSQL isolés. |

## Blocages avant toute vente LIVE

1. **Pays final :** la documentation Checkout consultée ne documente pas de liste d’autorisation pour restreindre l’adresse de facturation finale. Le préfiltre client ne suffit pas. Il faut prouver un contrôle côté Stripe ou une autre solution autorisée avant d’ouvrir un seul marché.
2. **Fiscalité du vendeur :** Managed Payments couvre les taxes des transactions dans ses marchés pris en charge, mais les obligations propres à la relation entre WarBoost et Stripe/Link et les justificatifs comptables doivent être confirmés.
3. **Validation juridique :** les CGV restent un brouillon. L’identité commerciale complète, les obligations par pays, le canal de rétractation et le fonctionnement contractuel des factures/avoirs nécessitent une revue avant vente.
4. **Validation Stripe réelle :** les essais utilisent un fournisseur simulé. Aucune session Checkout réelle en TEST n’a été créée ; les montants de taxe, la facture Stripe/Link, le portail client et le rendu du formulaire hébergé ne sont donc pas vérifiés auprès du compte Stripe.
5. **Abonnements existants :** les abonnements existants ne sont pas convertis automatiquement vers Managed Payments. Ils restent historiques et n’ont été ni modifiés ni migrés.
6. **Fusion avec `warboost.fr` :** aucune branche de production ni fichier de `warboost.fr` n’a été modifié. Ce changement reste limité à la branche TEST demandée ; aucune fusion globale ni publication n’est incluse.

## Documentation Stripe consultée

- [Mettre à jour le Checkout pour Managed Payments](https://docs.stripe.com/payments/managed-payments/update-checkout)
- [Configurer Managed Payments](https://docs.stripe.com/payments/managed-payments/set-up)
- [Couverture et conformité fiscales](https://docs.stripe.com/payments/managed-payments/tax-compliance)
- [Éligibilité Managed Payments](https://docs.stripe.com/payments/managed-payments/eligibility)
- [Fonctionnement de Managed Payments](https://docs.stripe.com/payments/managed-payments/how-it-works)

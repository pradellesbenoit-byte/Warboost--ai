# Pays, taxe et encaissement — TEST seulement

Vérification documentaire : **2 décembre 2026**. Aucune autorisation commerciale,
fiscale ou LIVE. Aucun déploiement, achat de service, changement de modèle,
nouvelle API, migration ou écriture Stripe réelle.

## Décision appliquée

Le serveur conserve le SetupIntent sans débit et la liste des pays TEST configurée
dynamiquement, avec ses libellés localisés. Mais il **refuse la préparation de
l'abonnement et la remise d'un nouveau secret de paiement**, même si le pays
déclaré correspond au moyen de paiement, faute de validation indépendante,
de réservation des preuves par tentative et de maîtrise des renouvellements.
Ce n'est pas une simple alerte : erreur serveur
`TEST_PRECHARGE_VALIDATION_UNAVAILABLE`, avant réservation/création d'abonnement.
Les reprises de tentative sont également fermées. Le retour d'un secret de
paiement dispose d'un second verrou défensif.

Ces capacités ne sont pas des variables activables. Ajouter un booléen, fournir
des « preuves » dans le navigateur ou activer Stripe Tax ne les débloque pas.
`precharge_country_guard` reste **false**, et les territoires LIVE sont inchangés.
Prix conservé : **499 centimes EUR par mois**. Aucun nouveau prix ni produit.

Conséquence volontaire : il n'est plus possible de préparer un nouvel achat via
ce parcours TEST tant que ces dépendances ne sont pas résolues. Ce changement
ne retire pas PRO aux testeurs et ne remplace pas le registre contractuel.
L'ancien Checkout hébergé reste refusé par l'API publique (410). Sa fonction
historique, utilisée par les fixtures de facturation, n'est pas une route activée
et ne doit pas être réintroduite comme moyen de contourner le verrou.

**Limite importante :** ce code n'annule ni ne modifie les abonnements/factures
existants chez Stripe. Il ne révoque pas des secrets déjà remis par une ancienne
version, et ne peut pas arrêter un renouvellement autonome existant. Le pousser
sans le déployer ne modifie pas non plus le serveur distant. Aucune de ces
protections n'est présentée comme une preuve rétroactive.

## Ce que Stripe garantit, et ce que cela ne prouve pas

| Mécanisme officiel | Garantie utile | Limite pour WarBoost |
| --- | --- | --- |
| `Customer.tax.validate_location=immediately` | Refuse une localisation insuffisante au calcul fiscal lors de création/mise à jour client | Ce n'est pas une preuve indépendante de résidence, ni une approbation de vendre dans le pays |
| Hiérarchie des adresses Stripe Tax | Utilise l'adresse prioritaire disponible ; une adresse de livraison/client peut primer sur le moyen de paiement | Comparer seulement `payment_method.billing_details.address.country` ne prouve pas le pays réellement utilisé pour la taxe ; l'IP seule ne suffit pas |
| `automatic_tax.enabled=true`, statut `complete` | Calcul Stripe terminé avec les paramètres et immatriculations fournis | Un calcul à zéro peut refléter une absence d'immatriculation, pas une franchise française ni une conformité globale |
| `default_incomplete` | Le premier paiement nécessitant un règlement reste à confirmer | Ce n'est pas un verrou de chaque cycle ultérieur ; une facture sans paiement requis peut rendre l'abonnement actif |
| Vérification facture/PaymentIntent du parcours existant | Contrôle 499 EUR, état incomplet, taxe complète et catalogue avant remise du secret | Ne valide pas indépendamment le pays et ne maîtrise pas les tentatives après remise du secret |
| `auto_advance=false` sur une facture | Désactive l'avancement/recouvrement automatique de **cette facture** | Ne s'applique pas magiquement à toutes les futures factures ; ne prouve pas qu'un candidat de paramètres a été envoyé |
| `invoice.created`, délai de finalisation | Une facture de renouvellement reste normalement brouillon environ une heure, laissant une fenêtre d'intervention | Livraison asynchrone et délai ≠ verrou permanent ; un échec de webhook ne constitue pas une politique sûre d'autorisation |
| Webhook après paiement | Permet de rapprocher l'état fournisseur et les droits | Trop tard pour refuser le débit qui vient d'avoir lieu |

La documentation actuelle décrit aussi la désactivation automatique de Tax pour
certains renouvellements dont la localisation est invalide, puis le recouvrement
habituel. Ne pas supposer que Tax bloque toujours l'encaissement. La version API
existante est **2025-02-24.acacia**, inchangée : la documentation courante ne
constitue pas une preuve du comportement exact du compte/version épinglée.
Aucune mise à niveau API ni nouvel appel fournisseur n'est entrepris.

### Architecture nécessaire avant de rouvrir

Il faut une source de preuves validées, indépendantes, liées au compte/contrat,
au pays, au prix, au régime et à une tentative ; une réservation atomique avec
gestion des changements/révocations ; et une stratégie fournisseur démontrée
avant **chaque** finalisation/collecte/reprise de renouvellement. L'architecture
actuelle n'offre pas ces trois garanties. Les développer et les éprouver
nécessiterait une décision et une autorisation TEST distinctes.

L'évaluateur de la table de preuves reste **hors ligne** et français uniquement.
Il rejette notamment sources contradictoires, même origine normalisée, même
référence réutilisée, preuve périmée/révoquée et incohérence compte/prix/régime.
Son résultat expose `evaluation_only=true`, `debit_authorized=false` et
`renewal_collection_controlled=false`. Deux objets JSON ne prouvent pas
l'indépendance réelle de deux sources.

Le préparateur de facture conserve la mention 293 B sans taux artificiel à 0 %,
ses contrôles de décembre 2026 et son statut de paramètres **non envoyés**.
Leur préparation, même pour `phase=renewal`, n'envoie/finalise/paye aucune facture.
Une seconde lecture des preuves est réévaluée et liée au même contrat avant la
lecture du catalogue. Les fichiers PDF/rétractation/emails et la migration
contractuelle ne sont ni remplacés ni reconstruits.

## Managed Payments : option seulement, pas décision

Sources consultées le **2 décembre 2026**, tarifs indicatifs à reconfirmer auprès
de Stripe pour le compte du propriétaire avant toute décision :

- Stripe devient le merchant of record via « Sold through Link » pour les
  transactions prises en charge. Ce n'est pas une simple option de Stripe Tax :
  conditions de paiement, support transactionnel, reçus et traitement fiscal
  changent. L'intégration documentée passe par Checkout/Payment Links, pas par
  une activation implicite sur le parcours Payment Element actuel.
- Éligibilité soumise à l'examen Stripe du compte, de sa géographie, des produits,
  clients et transactions. Intégration directe uniquement, pas Connect/Express/
  compte contrôlé par une plateforme. Vérifier les pays professionnels et clients
  pris en charge au moment de la décision ; **éligibilité du compte non établie**.
- Produits numériques automatisés vendus directement, droits/licences nécessaires.
  Logiciels et certaines prestations numériques automatisées sont des catégories
  possibles ; les services professionnels ou coaching humain ne le sont pas.
  `txcd_10105001` apparaît dans les codes éligibles, sans que cela approuve à lui
  seul WarBoost ou son classement.
- Frais annoncés : **3,5 % du montant total, taxes incluses**, **en plus** des
  frais de traitement. La page tarifaire consultée indique aussi **Billing
  0,7 %** en paiement à l'usage pour les abonnements ; international, conversion,
  litiges et autres produits peuvent ajouter des frais. Sur 4,99 €, 3,5 %
  représente environ **0,175 €**, et 0,7 % environ **0,035 €**, avant traitement
  et autres frais éventuels : ce n'est ni un devis ni le revenu net.
- Couverture fiscale limitée aux transactions/territoires pris en charge ;
  obligations résiduelles du vendeur hors couverture. Aucune conformité mondiale
  promise. La documentation décrit aussi remboursements pouvant être décidés par
  Stripe, emails Link, et annulation d'abonnements lors de certaines suppressions
  de données client : effets contractuels à examiner.

**Décision propriétaire nécessaire** sur les conditions, l'éligibilité confirmée,
la marge à 4,99 €, l'expérience Link et l'adaptation contractuelle. Aucune
activation, inscription, acceptation de conditions ou demande payante effectuée.

## Preuves et vérification reproductible

- `npm run test:precharge-guard` : évaluateur local et HTTP/Stripe **simulés**,
  pays manquant/hors liste/contradictoire/modifié, compte différent, preuves
  périmées/révoquées/dupliquées, candidats de facture, refus initial et reprise,
  absence de création de facture/abonnement/PaymentIntent/Checkout.
- Les quatre pays du banc (`FR`, `DE`, `ES`, `IT`) sont **synthétiques** : ils
  démontrent que le serveur fournit la liste et que les 23 locales gardent les
  valeurs ISO. Ils ne prétendent pas identifier ni modifier les quatre valeurs
  distantes. Aucun territoire, variable distante ou secret n'a été changé.
- `npm run test:stripe-setup-flow` : SetupIntent/autorisation/isolation conservés
  et nouveau verrou exécuté. Les **10 scénarios historiques de création/débit**
  restent conservés mais explicitement **non exécutés**, car désormais
  inaccessibles sans validation. Ne pas les compter comme des réussites.
- `npm run test:stripe-setup-ui`, `npm run test:billing`,
  `node --test scripts/verify-contract-test-integration.mjs`,
  `node --test scripts/verify-contract-test-ux.mjs`, `npm run check`,
  `npm run build:web`, `npm run test:web-build` : non-régression locale.
- **Stripe TEST réel : aucun nouvel appel**. Ni paiement, ni nouvel abonnement,
  ni test-clock, ni reconstitution d'une transaction déjà validée. Les preuves
  externes antérieures ne sont ni invalidées ni transformées en preuve de ce
  changement. Aucun essai navigateur de paiement requis pour un refus serveur
  couvert par les requêtes simulées.

### Résultats locaux

Évaluateur/verrou : 6 groupes de tests ; SetupIntent : 7 cas réussis et 10
scénarios historiques non exécutés ; UI de paiement : 15 cas ; contrat serveur :
19 cas. Facturation, UX contractuelle, syntaxe, build web et contrôle de sortie
réussis. Le build comprend 9 pages et 159 modules navigateur ; les sources
serveur et le nouveau verrou n'y sont pas publiés.

## Sources officielles

1. [Localisation et erreurs de finalisation](https://docs.stripe.com/tax/customer-locations)
2. [Customer update : tax.validate_location](https://docs.stripe.com/api/customers/update)
3. [Factures d'abonnement, premier cycle et renouvellements](https://docs.stripe.com/billing/invoices/subscription)
4. [Avancement et recouvrement automatiques](https://docs.stripe.com/invoicing/integration/automatic-advancement-collection)
5. [Webhooks d'abonnement et finalisation](https://docs.stripe.com/billing/subscriptions/webhooks)
6. [Managed Payments : éligibilité](https://docs.stripe.com/payments/managed-payments/eligibility)
7. [Managed Payments : fonctionnement et limites](https://docs.stripe.com/payments/managed-payments/how-it-works)
8. [Managed Payments : tarifs](https://support.stripe.com/questions/managed-payments-pricing)

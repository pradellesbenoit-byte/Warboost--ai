# Architecture de facturation étudiée — aucune opération autorisée

## Constat documenté, 4 décembre 2026

Sources Stripe officielles relues :
- API Acacia de création d'abonnement :
  https://docs.stripe.com/api/subscriptions/create?api-version=2025-02-24.acacia.
- Cycle des factures : https://docs.stripe.com/billing/invoices/subscription.
- Avancement : https://docs.stripe.com/invoicing/integration/automatic-advancement-collection.
- Modification d'un brouillon : https://docs.stripe.com/api/invoices/update?api-version=2025-02-24.acacia.

**Ne pas confondre ces mécanismes :**

| Mécanisme | Propriété documentée | Ce qu'il ne démontre pas |
|---|---|---|
| `charge_automatically` à création | Première facture finalisée lors de la requête | Possibilité de poser un footer ou contrôler après création avant toute perception |
| `payment_behavior=default_incomplete` | Gestion du paiement initial et de l'authentification nécessaire | Verrou général de tous les renouvellements ou facture initiale toujours draft |
| Subscription schedule | La documentation propose ce mécanisme si la première facture doit commencer draft | Garantie d'arrêt avant chaque renouvellement sans autre mesure, ni API déjà intégrée/validée ici |
| `collection_method=send_invoice` | Facture finalisée/envoi ultérieur ; abonnement activé indépendamment du paiement initial | Suppression de tout accès au paiement ou nécessité d'attendre notre validation ; `active` ne prouve pas payé |
| `auto_advance=false` sur facture contrôlée | Arrêt de la plupart des automatismes ; transitions à gérer explicitement | Garantie qu'il a été posé à temps, absence d'un lien déjà transmis ou d'une autre route de paiement |
| `invoice.created` | Notification d'un brouillon, fenêtre usuelle de modification | Verrou permanent, livraison à temps ou absence de course |

## Candidat à décider, pas adopté

La solution la plus contrôlable dans le modèle de revue consiste à détenir une
facture **draft arrêtée dès sa création**, sans lien de paiement transmis et sans
collecte/retry autonome. Le serveur :

1. lie le contrat, le titulaire, la période, le moyen réel et une règle fiscale
   valide à une proposition de total de 499 centimes EUR pour le cas FR éligible ;
2. vérifie les preuves de pays, leur admissibilité, concordance et validité ;
3. écrit la mention conditionnelle sur le brouillon et relit total/devise/mention ;
4. effectue les transitions explicites seulement après autorisation de la
   décision et revalidation ; aucun montant additionnel non accepté ;
5. réévalue après authentification/3DS et après tout changement avant confirmation ;
6. recommence pour chaque facture de renouvellement, y compris toute reprise.

**Décision d'architecture non prise :** conserver Stripe Subscriptions avec
garanties effectives de mise en attente initiale ET récurrente à démontrer, ou
retenir une orchestration explicite de factures périodiques contrôlées. Cette
dernière change l'exploitation d'abonnement et ne doit pas être adoptée sans
décision du propriétaire. Ne pas convertir les abonnements existants ici.
`send_invoice` seul n'est pas une solution suffisante ; il peut exposer/envoyer
une facture et donne un état actif sans paiement.

## Démonstration exécutée, bornée

`commercial-review-invoice-protocol.js` est une machine locale sans SDK, réseau
ou opération financière. Elle refuse les factures déjà payées, non draft,
avancées automatiquement, ou ayant un lien/retry non contrôlé. Elle réutilise
le modèle fiscal et lie une empreinte complète à la décision.

Les étapes d'authentification de fixture incluent `requires_action`, succès,
échec et confirmation. Un changement de pays/preuve, moyen, montant, échéance ou
facture entre préparation et confirmation bloque. La réservation avant attente
évite deux confirmations simultanées ; erreur de lecture ou réponse perdue impose
revue, pas répétition automatique. L'état est volontairement en mémoire :
**ce n'est pas le registre durable d'un futur service de paiement**.

Une réussite ne produit que `would_finalize_and_pay`, `simulation=true`,
`charge_authorized=false`, `real_transactions=0`. Les appels décrits dans
`simulated_steps` ne sont pas effectués. Un état de fixture « held » n'est pas
une preuve Stripe. Les factures et opérations TEST réelles acquises restent intactes.

## Critères de sortie du blocage fournisseur

- Démontrer sur environnement isolé autorisé la création arrêtée et l'absence
  d'échappatoire avant premier paiement, tous renouvellements et retries.
- Vérifier la confirmation SCA avec les vrais objets/API et le changement de
  moyen/adresse après contrôle, sans livrer un secret client permettant contournement.
- Confirmer les paramètres de portail, liens et factures envoyées ; gérer la
  panne du serveur sans fenêtre de collecte non contrôlée.
- Autoriser et construire le registre durable/CAS de la décision avant opération ;
  le Map de démonstration n'est pas réutilisable pour encaisser.
- Autorisation distincte pour toute intégration TEST financière nouvelle, puis
  toute activation LIVE. **Aucune de ces autorisations n'est donnée par ce dossier.**

Le garde existant `precharge_country_guard=false` reste inchangé. Produit, prix
et webhook LIVE sont existants d'après les observations historiques : vérifier
plus tard leur état/configuration, ne pas les recréer.

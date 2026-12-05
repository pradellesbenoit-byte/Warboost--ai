# Cycle de vie candidat — TEST uniquement (V2.5.42)

Périmètre : branche TEST `warboost-free-account-preview-20261117`. Rien ici ne concerne
warboost.fr, le mode LIVE, la TVA, les archives existantes ni l’échéance du 4 janvier 2027.

## Ce qui est livré (code + fixtures locales)

- **Consentement récurrent versionné** (`launch-recurring-card-fr-v1`, SHA-256 épinglé dans
  la migration). Le paiement initial et la modification de carte exigent le SHA exact ; un simple
  booléen est refusé avant tout appel Stripe.
- **Modification du moyen de paiement** par SetupIntent `usage=off_session`, liée au contrat
  (nonce persisté avant création, clé d’idempotence dérivée). Aucun PaymentIntent, aucun
  débit, aucune modification de la carte par défaut du client Stripe.
- **Activation de la carte** uniquement après relecture serveur : SetupIntent `succeeded`,
  `livemode=false`, propriétaire exact, nom et adresse complets sur la carte, AVS ligne 1 et
  code postal à `pass`, pays de la carte = pays de l’adresse = pays du contrat. Sinon la
  tentative passe en `evidence_pending` et l’ancienne carte reste en place. Un webhook signé
  peut seulement rattacher un SetupIntent, jamais activer une carte.
- **Renouvellements** : jamais avant `due_at` côté serveur, uniquement avec la carte du
  contrat, empreinte d’adresse identique à celle validée. Refus avant appel Stripe → période
  `review_required` + notification, sans boucle. SCA hors session → `authentication_required`,
  aucun secret client renvoyé au worker, aucune capture, pas de nouvelle tentative automatique.
- **Notifications** : `renewal_paid` (preuve Stripe + facture obligatoires),
  `renewal_payment_failed`, `renewal_authentication_required`, `renewal_review_required`.
  Mode `capture` par défaut : aucun envoi réel. Trois tentatives d’envoi au maximum.

## Vérification locale

```
npm run test:launch-lifecycle   # PGlite + faux Stripe, réseau externe bloqué
npm run build
```

## Étapes nécessitant une autorisation séparée (non faites)

1. Appliquer `supabase/migration_v2_5_42_launch_lifecycle.sql` sur le projet Supabase TEST
   (après V40/V41), puis relire les droits des tables `wb_launch_cards` et
   `wb_launch_card_updates`.
2. Ajouter l’événement `setup_intent.succeeded` au webhook Stripe **TEST** existant.
3. Essai manuel Stripe TEST de modification de carte avec une carte AVS `pass`
   (ex. 4242…, adresse française complète), puis une carte AVS `fail` pour vérifier le refus.
4. Activer `WARBOOST_LAUNCH_TEST_RENEWALS_ENABLED=true` et un cron TEST : interdit sans
   accord explicite ; les drapeaux restent désactivés et le courrier en mode capture.

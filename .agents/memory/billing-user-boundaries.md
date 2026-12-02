---
name: WarBoost commercialisation — limites utilisateur
description: Gratuité des bêta-testeurs, indépendance des droits PRO/alliance et autorisation distincte pour LIVE.
---

Les bêta-testeurs actuels doivent conserver PRO gratuitement pendant la phase bêta. Un nouvel abonné payant ne doit pas dépendre d’un ancien code bêta pour accéder aux fonctions PRO.

**Why:** L’utilisateur exige cette séparation pour préparer la commercialisation sans retirer les droits des testeurs.

**How to apply:** Préserver le droit gratuit existant séparément de l’abonnement. Ne pas convertir une invitation d’alliance en abonnement et ne pas attribuer R4/R5 à partir d’un paiement.

Pour les factures sur Android/PWA, conserver une alternative explicite vers la
page hébergée officielle du fournisseur après vérification serveur du contrat.
Un blob reçu ou un clic programmatique ne prouve pas l'enregistrement du fichier.

**Why:** Le propriétaire a confirmé que le contrat PDF s'ouvrait sur Android
alors que le bouton de facture ne produisait aucun effet, malgré une facture
consultable dans le portail Stripe. La cause exacte sur son téléphone n'était
pas établie ; ne pas remplacer ce constat par une preuve synthétique.

**How to apply:** Garder les vérifications d'appartenance ; refuser un CDN inconnu
plutôt qu'élargir les hôtes arbitrairement, afficher l'erreur et proposer un vrai
lien nécessitant un appui utilisateur. Ne pas journaliser les liens signés.

La phase de préparation Stripe demandée est TEST uniquement : aucun paiement réel, aucune clé live, aucun basculement live. Les migrations doivent être versionnées sans application automatique en production.

**Why:** L’utilisateur a explicitement limité cette phase à TEST et interdit le push et le déploiement automatiques.

**How to apply:** Une réussite avec fournisseurs simulés ne prouve ni un paiement Stripe test réel ni une autorisation LIVE. Signaler séparément les résultats simulés, les essais Stripe encore nécessaires et la préparation LIVE.

Ne jamais déduire le régime fiscal ni l’autorisation de vendre de la seule forme juridique du marchand (y compris micro-entreprise). Garder LIVE désactivé tant que le pays fiscal explicite, les paramètres Stripe Tax et le code fiscal produit ne sont pas vérifiés, en plus des validations légales.

**Why:** L’utilisateur a explicitement interdit toute déduction fiscale à partir du statut de micro-entreprise et exige une fermeture par défaut.

**How to apply:** Exiger des paramètres fiscaux explicites et une vérification serveur en lecture seule avant toute écriture de consentement ou réservation d’abonnement LIVE.

Les essais contractuels utilisent exclusivement le site checkout-test.warboost.fr,
la base WarBoost-Test et la branche TEST existante. Ne pas fusionner globalement
la branche commerciale et la branche TEST, qui portent des correctifs distincts.

**Why:** Le propriétaire exige un essai isolé sans modification de warboost.fr,
et a confirmé l'application de la migration contractuelle uniquement dans TEST.

**How to apply:** Porter seulement les modules utiles, préserver les changements
locaux non commités, ne pas réappliquer la migration déjà présente et distinguer
acceptation persistée, simulation UI et véritable opération Stripe TEST.
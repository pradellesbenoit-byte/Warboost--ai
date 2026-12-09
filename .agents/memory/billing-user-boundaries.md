---
name: WarBoost commercialisation — limites utilisateur
description: Gratuité des bêta-testeurs, indépendance des droits PRO/alliance et autorisation distincte pour LIVE.
---

Les bêta-testeurs actuels doivent conserver PRO gratuitement pendant la phase bêta. Un nouvel abonné payant ne doit pas dépendre d’un ancien code bêta pour accéder aux fonctions PRO.
Les scans restent gratuits ; le diagnostic personnalisé relève de PRO, sans retirer l’accès PRO gratuit des bêta-testeurs.

**Why:** L’utilisateur exige cette séparation pour préparer la commercialisation sans retirer les droits des testeurs et a explicitement confirmé le choix « scans gratuits, diagnostic PRO payant ».

**How to apply:** Préserver le droit gratuit existant séparément de l’abonnement. Ne pas convertir une invitation d’alliance en abonnement et ne pas attribuer R4/R5 à partir d’un paiement.

La phase de préparation Stripe demandée est TEST uniquement : aucun paiement réel, aucune clé live, aucun basculement live. Les migrations doivent être versionnées sans application automatique en production.

**Why:** L’utilisateur a explicitement limité cette phase à TEST et interdit le push et le déploiement automatiques.

**How to apply:** Une réussite avec fournisseurs simulés ne prouve ni un paiement Stripe test réel ni une autorisation LIVE. Signaler séparément les résultats simulés, les essais Stripe encore nécessaires et la préparation LIVE.

Ne jamais déduire le régime fiscal ni l’autorisation de vendre de la seule forme juridique du marchand (y compris micro-entreprise). Les nouveaux abonnements utilisent Managed Payments, pas Stripe Tax ni un prélèvement personnalisé parallèle. Garder LIVE désactivé tant que le pays final couvert peut être imposé avant paiement et que les obligations propres de WarBoost sont vérifiées, en plus des validations légales.

**Why:** L’utilisateur a explicitement choisi Managed Payments et interdit toute déduction fiscale à partir du statut de micro-entreprise ; le Checkout hébergé peut permettre à l’acheteur de changer son pays.

**How to apply:** N’ouvrir aucun paiement LIVE tant qu’une restriction effective du pays final couvert et les obligations de WarBoost ne sont pas validées. Le sélecteur pays WarBoost seul ne suffit pas.

Ne pas assimiler un calcul Stripe Tax terminé, un pays déclaré ou une facture préparée à une validation indépendante du pays avant débit. Distinguer le premier débit contrôlé par l'application des renouvellements autonomes du fournisseur.

**Why:** Le propriétaire exige un refus avant encaissement des pays absents, non validés ou contradictoires, et interdit de présenter une simulation ou un webhook après paiement comme preuve de contrôle préalable.

**How to apply:** Tant que les capacités de validation/réservation et de maîtrise des renouvellements manquent, conserver la fermeture par défaut ; annoncer explicitement l'absence de contrôle sur les abonnements et secrets déjà existants. Une étude de Managed Payments n'autorise ni son activation ni un changement de modèle commercial.

Le propriétaire a explicitement confirmé la franchise française RFB pour l'activité EI micro-BIC d'édition de logiciels (APE 5829C). Pour la France éligible, 4,99 EUR/mois est le prix total consommateur sans TVA facturée, pas un taux zéro ; ne pas généraliser ce régime aux ventes étrangères.

**Why:** Le régime est déclaré à partir du mémento fiscal par le propriétaire, pas déduit du statut micro. Le propriétaire a ensuite expressément autorisé la publication de l'adresse de son activité dans les documents légaux uniquement ; cette autorisation remplace son précédent refus pour cette seule adresse.

**How to apply:** Conserver les pièces, identifiants et autres coordonnées personnelles hors dépôt. L'adresse autorisée se lit dans les mentions légales : ne pas la recopier en mémoire, dans les profils, les analyses IA ou les statistiques. Garder le verrou pays avant encaissement fermé tant que les preuves et le parcours réel ne sont pas démontrés ; une nouvelle doctrine fiscale ne vaut pas autorisation LIVE. La résiliation n'est pas la rétractation et aucun simple bouton ne prouve la réception sur support durable.

CM2C est le médiateur confirmé par le propriétaire depuis son espace adhérent ; ne plus présenter l'adhésion comme inexistante ni réinscrire/payer à nouveau. L'état et la validité transmis sont consignés dans le dossier fiscal, sans attestation ni identifiant.

**Why:** Le propriétaire a fourni une confirmation d'adhésion et le texte public à reproduire, mais pas une autorisation de publier ses pièces contractuelles.

**How to apply:** Conserver le libellé français fourni et ses coordonnées publiques, traduire les informations sans inventer de conditions. L'adhésion seule n'autorise ni vente LIVE ni affirmation que rétractation, facture et remise durable fonctionnent.

Le 5 décembre 2026, le propriétaire indique que le compte Stripe LIVE est prêt à l'emploi et que le produit est éligible à Managed Payments ; cette déclaration n'a pas été vérifiée dans Stripe au cours du travail.

**Why:** Le propriétaire a explicitement donné ce statut de compte, mais l'intégration ne possède aucune preuve indépendante de l'activation des réglages de compte.

**How to apply:** Traiter ce statut comme une information communiquée, pas comme une autorisation de vente. Vérifier le blocage natif des pays non couverts, le verrouillage d'adresse du portail, la fiscalité et les documents avant tout déverrouillage LIVE.
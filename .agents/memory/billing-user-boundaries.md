---
name: WarBoost commercialisation — limites utilisateur
description: Gratuité des bêta-testeurs, indépendance des droits PRO/alliance et autorisation distincte pour LIVE.
---

Les bêta-testeurs actuels doivent conserver PRO gratuitement pendant la phase bêta. Un nouvel abonné payant ne doit pas dépendre d’un ancien code bêta pour accéder aux fonctions PRO.

**Why:** L’utilisateur exige cette séparation pour préparer la commercialisation sans retirer les droits des testeurs.

**How to apply:** Préserver le droit gratuit existant séparément de l’abonnement. Ne pas convertir une invitation d’alliance en abonnement et ne pas attribuer R4/R5 à partir d’un paiement.

Pour les factures sur Android/PWA, privilégier une seule action vers la
page hébergée officielle du fournisseur après vérification serveur du contrat.
Un blob reçu ou un clic programmatique ne prouve pas l'enregistrement du fichier.

**Why:** Le 3 décembre 2026, le propriétaire a confirmé sur Android que le lien
officiel Stripe ouvrait la facture avec téléchargement et reçu disponibles,
tandis que le PDF direct restait indisponible. Il a demandé de conserver ce seul
parcours fonctionnel ; le contrat PDF distinct fonctionne et doit rester.

**How to apply:** Garder les vérifications d'appartenance ; refuser un CDN inconnu
plutôt qu'élargir les hôtes arbitrairement et proposer un vrai lien nécessitant
un appui utilisateur. En cas d'absence de lien officiel, expliquer l'indisponibilité
sans prétendre à un téléchargement réussi. Ne pas journaliser les liens signés.

La phase de préparation Stripe demandée est TEST uniquement : aucun paiement réel, aucune clé live, aucun basculement live. Les migrations doivent être versionnées sans application automatique en production.

**Why:** L’utilisateur a explicitement limité cette phase à TEST et interdit le push et le déploiement automatiques.

**How to apply:** Une réussite avec fournisseurs simulés ne prouve ni un paiement Stripe test réel ni une autorisation LIVE. Signaler séparément les résultats simulés, les essais Stripe encore nécessaires et la préparation LIVE.

Ne jamais déduire le régime fiscal ni l’autorisation de vendre de la seule forme juridique du marchand (y compris micro-entreprise). Garder LIVE désactivé tant que le pays fiscal explicite, les paramètres Stripe Tax et le code fiscal produit ne sont pas vérifiés, en plus des validations légales.

**Why:** L’utilisateur a explicitement interdit toute déduction fiscale à partir du statut de micro-entreprise et exige une fermeture par défaut.

**How to apply:** Exiger des paramètres fiscaux explicites et une vérification serveur en lecture seule avant toute écriture de consentement ou réservation d’abonnement LIVE.

La franchise française et l'absence de TVA aux particuliers français sont acquises :
le propriétaire a fourni les réponses officielles du SIE d'Albi des 25 novembre
et 1er décembre 2026. Le numéro intra est attribué et la demande clôturée.
Ne plus demander une autorisation générale du SIE ni les confirmations
administratives déjà établies (adresse autorisée, immatriculation, CM2C).
L'offre voulue reste internationale B2C, pas France seule par décision implicite.

**Why:** Le propriétaire l'a répété en fournissant la réponse officielle ; ces
confirmations ne doivent plus bloquer la préparation technique.

**How to apply:** Distinguer ces acquis des conditions du seuil UE, des options
réellement exercées, du CA global et des obligations locales hors UE. L'avis sur
les achats Replit n'est pas établi et doit rester une question séparée. Ne
conserver en mémoire ni coordonnées privées ni valeur du numéro fiscal.

Les essais contractuels utilisent exclusivement le site checkout-test.warboost.fr,
la base WarBoost-Test et la branche TEST existante. Ne pas fusionner globalement
la branche commerciale et la branche TEST, qui portent des correctifs distincts.

**Why:** Le propriétaire exige un essai isolé sans modification de warboost.fr,
et a confirmé l'application de la migration contractuelle uniquement dans TEST.

**How to apply:** Porter seulement les modules utiles, préserver les changements
locaux non commités, ne pas réappliquer la migration déjà présente et distinguer
acceptation persistée, simulation UI et véritable opération Stripe TEST.

Une rétractation remboursée manuellement chez Stripe doit pouvoir être reconnue
sans métadonnée d'exécution WarBoost ; observation et exécution sont distinctes.

**Why:** Le propriétaire a confirmé un remboursement TEST externe réussi alors
que WarBoost continuait à afficher une attente manuelle.

**How to apply:** Vérifier la chaîne de propriété et les preuves fournisseur
actuelles en lecture seule, conserver leur origine et l'historique, puis fermer
la possibilité de double remboursement. Ne pas assouplir l'exécuteur financier.

Les notifications contractuelles TEST doivent utiliser la boîte professionnelle
OVH existante, sans modifier SMTP Supabase Auth, les DNS ou souscrire un service
payant. Leur destinataire est une capture explicitement autorisée, jamais une
adresse déduite du profil joueur.

**Why:** Le propriétaire a autorisé uniquement ce canal et ce périmètre d'essai.

**How to apply:** Configurer les secrets uniquement dans Vercel Preview TEST ;
ne déclencher aucun rattrapage automatique de l'historique à l'activation.

Quand le propriétaire demande une intégration effective TEST, raccorder les
handlers et événements existants, pas seulement un adaptateur de revue inutilisé.
Ne pas recompter des tests acquis ni présenter des fixtures comme des preuves fournisseur.

**Why:** Le propriétaire a répété qu'il veut un parcours raccordé plutôt qu'une
nouvelle livraison de brouillons, en conservant les acquis et limitant les coûts.

**How to apply:** Vérifier les appels réels dans la branche cible, prolonger son
registre existant et annoncer séparément code raccordé, migration non appliquée,
transport simulé et validation réelle. Les nouveaux essais restent sans envoi ni
transaction lorsque telle est l'autorisation.
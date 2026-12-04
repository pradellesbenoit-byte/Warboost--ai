# Vérification du raccordement TEST — 4 décembre 2026

## Résultats effectivement exécutés

Passe finale à **14:59 UTC** :
`node --test scripts/verify-test-notification-integration.mjs` :
**13 scénarios, 13 réussites, 0 échec**, durée 25,263 secondes.
La ligne récapitulative Node supplémentaire compte le fichier de test, pas un
quatorzième scénario. Les passes de mise au point ne s'ajoutent pas au total.

Cas couverts :
1. Vrai handler authentifié : initialisation de la version intégrée, empreinte,
   acceptation et récupération d'archive exacte ; PDF réel généré localement ;
   ancienne acceptation v1 inchangée.
2. Anonyme, compte non marqué et autre titulaire refusés ; consentement/empreinte
   et destinataire non contrôlable ; mauvais domaine rejeté ; RLS/RPC privées.
3. Webhooks réellement vérifiés par HMAC dans le code et requête de rétractation
   créant les cinq sources/file automatiquement ; abonnement fictif annulé synchronisé.
4. Deux appels du handler de capture : une réservation et un résultat par job,
   aucune modification de l'acceptation SMTP ou réception ; rejeu sans nouvelle capture.
5. Cinq anciennes lignes SMTP acceptées préservées octet/logiquement, sans backfill.
6. Signature erronée, LIVE, métadonnée titulaire et montant incohérents refusés ;
   facture historique antérieure à l'acceptation refusée avant toute liaison.
7. Échec d'enqueue annulant contrat/file ensemble ; plusieurs contrats non liés
   refusés plutôt qu'une association arbitraire.
8. Migration absente explicitement indiquée, sans succès de file inventé.
9. Réservation persistante après résultat d'enregistrement perdu, sans réessai.
10. Capture en échec indéterminée, sans répétition ni faux envoi.
11. Remboursement partiel/ambigu ne produisant pas de confirmation.
12. Libellés de capture sur les 23 locales, marqueurs TEST, pays et LIVE fermés,
    auto-déploiement désactivé.
13. Ancien webhook TEST non concerné par un nouveau contrat conservant son parcours.

Contrôles syntaxiques : modules serveur/UI et fixtures modifiés, réussis.
`build:web` : **9 pages, 163 modules navigateur**.
`test:web-build` : réussi, brouillons et modules privés exclus.
**12 fonctions API**, helpers préfixés `_` exclus du décompte Vercel.
`git diff --check` réussi.

Les fichiers protégés comparés à la base TEST sont inchangés : `app.js`, gardes
Stripe, création de paiement TEST, préparateur fiscal conditionnel, droits PRO,
lien facture officiel et générateur PDF existants. Seuls leur document d'entrée
et les nouveaux raccordements décrits ont été ajoutés.

## Nature exacte des preuves

- Handler `api/pro.js`, contrôles d'accès applicatifs, service de contrat,
  vérificateur HMAC du webhook, lecteur de preuves et nouveau SQL : vrai code exécuté.
- HTTP Auth Supabase et Stripe : intercepté, réponses entièrement fictives,
  HMAC avec secret de fixture, aucun secret réel. Aucun appel sortant autorisé.
- PGlite : migrations v35/v36/v37/v39 réellement exécutées localement sur données
  fictives. **v34 est représentée par une interface locale de test**, pas une
  copie auditée du schéma distant. Comparaison distante nécessaire avant application.
- Le journal de webhook/facturation est une fixture pour ces scénarios ; ce n'est
  pas un nouveau test fournisseur de facturation ou d'attribution PRO.
- Capture MIME/PDF uniquement en mémoire. Ni SMTP, ni nouvelle réception réelle,
  ni nouvelle facture/paiement/remboursement/annulation fournisseur.
- Nouveau bouton testé par ses chaînes/imports et build ; **pas de nouveau test
  navigateur ou Android**. L'ancienne validation mobile n'est pas présentée comme
  une preuve du nouveau bouton.

Traces conservées hors Git :
`generated-artifacts/test-notification-integration/{date.txt,tests.log,build.log,web-build.log}`.

## État après livraison

Aucune migration appliquée à distance, aucune modification Stripe/Vercel/Supabase,
aucun envoi, transaction ou déploiement. Le commit est destiné à la seule branche
TEST existante et à une revue/déploiement TEST manuel. Les références finales de
commit sont fournies par le manifeste et le rapport de livraison, pas inventées ici.

La présence du code raccordé ne prouve pas que le domaine déjà déployé l'exécute :
il faut appliquer après revue la nouvelle migration à WarBoost-Test, puis déployer
manuellement le commit en TEST. Sans migration, le code indique précisément son absence.

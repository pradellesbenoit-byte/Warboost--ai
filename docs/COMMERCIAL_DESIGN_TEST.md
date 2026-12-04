# Design commercial — livraison TEST

Base : `6f57ba5ddf94246573e65c4df1b57c5fbfde4ff3`.
Branche autorisée : `warboost-free-account-preview-20261117`.
Aucun déploiement, migration distante, envoi, appel bancaire ou changement de secret.

## Ce qui est raccordé

- `launch_invoice_pdf` appelle le nouveau gabarit facture/avoir, après les mêmes
  contrôles du titulaire et de la période. Le numéro et le snapshot ne sont jamais
  réécrits. Les montants viennent de l’événement financier immuable concordant,
  car l’ancien snapshot ne les contenait pas. Sans preuve, « non archivé », jamais
  le prix du profil actuel. Une preuve incohérente est refusée.
- Le fournisseur et l’adresse client viennent exclusivement du snapshot ancien.
  Le bloc fournisseur V3 connu est compacté pour la lecture ; son texte complet
  reste dans le snapshot joint. La mention fiscale est celle de l’opération,
  sans taux artificiel ni franchise globale ajoutée.
- `launch_pdf` et la pièce jointe contractuelle des futurs traitements de
  notifications utilisent le nouveau rendu de contrat. L’original UTF-8 est joint,
  intégral et haché ; aucune archive V3 ni aucun courriel historique n’est réécrit
  ou réexpédié. Le générateur d’archive historique reste inchangé.
- Gabarit `warboost-documents-fr-2026-12-04-design-v1`, A4, Unicode embarqué,
  dates Europe/Paris, pagination, en-têtes et pieds TEST sur chaque page.
- L’espace candidat lit contrats, périodes et événements du serveur. Un arrêt
  de renouvellement ne supprime pas la période payée restante ; un droit agrégé
  ne rend pas actif un autre contrat impayé. Les droits de chaque contrat restent
  accessibles, y compris dans le panneau documents en cas de contrats multiples.
- Factures et avoirs se téléchargent sans lancer une réconciliation Stripe et
  sans dépendre du drapeau autorisant les paiements. Résiliation et rétractation
  restent distinctes, confirmées et traitées par les routes existantes.
- Les outils candidat TEST sont repliés et conditionnés par une capacité serveur
  calculée avec l’UUID opérateur déjà existant, indépendamment du drapeau paiement.
  Les routes techniques correspondantes refusent les autres comptes. Aucune
  capacité n’est déduite d’un rôle ou booléen envoyé par le navigateur.
- Le parcours Stripe historique reste dans son propre panneau replié, sans
  masquer ses documents/droits. Il n’est pas présenté comme gestionnaire de
  l’abonnement applicatif candidat. La mise à jour de carte n’est pas raccordée
  au nouveau panneau ; aucune fonction fictive n’est annoncée.

## Identité graphique

Le monogramme « W couronné » isolé n’a pas été trouvé dans les sources.
Le visuel couronné WarBoost existant est réutilisé, sans redessiner une marque :
`assets/warboost-loading-scene.webp` → recadrage reproductible
`scripts/build-warboost-document-mark.mjs` → `assets/warboost-document-mark.jpg`.
Le logo est inclus explicitement dans `includeFiles`, qui reste une chaîne glob.

## Copie future, distincte du V3

`docs/commercial-review/future/DOCUMENTS_FUTURS_FR.html` prépare une copie client
sans commentaires de développement. Le générateur d’exemples reprend l’identité
et l’adresse professionnelles du document officiel déjà présent ; les réserves
de revue restent dans un encadré hors copie client. La copie remplie est dans
`generated-artifacts/commercial-design/documents-futurs-a-approuver.html`.

Cette présentation n’est ni un nouveau contrat accepté, ni une page publiée, ni
une approbation juridique. Les trois pages sources V3 et leur assemblage/hash
restent inchangés. Aucun marché/langue ni régime fiscal n’est approuvé ici.

À finaliser sur pièces : valeurs exactes encore absentes des sources consultables
(numéro de TVA déjà attribué, éventuel téléphone professionnel et identification
de l’hébergeur selon obligations), choix de
conservation opérationnelle, garanties/régions de transfert, informations/encadrés
réglementaires et traductions nécessaires. Ne pas redemander les acquis.

## Vérifications nouvelles seulement

Commande reproductible : `node --test scripts/verify-launch-commercial-design.mjs`.
Fixtures fictives, PGlite, DOM local, extraction PDF avec Poppler ; aucun fournisseur.
Exemples reproductibles : `node scripts/render-launch-design-examples.mjs`.

Build : `npm run build:web` puis `npm run test:web-build`.
Pas de build ou déploiement Vercel cloud pendant cette intervention.
Manifeste, traces et captures 360/430 px :
`generated-artifacts/commercial-design/manifest.json`.

## Installation / validation

**Aucune migration : V40/V41 déjà appliquées, ne pas les rejouer.**
Après revue, déployer manuellement le commit TEST. Consulter les documents de
l’opération TEST déjà existante et l’interface, sans paiement ni autre opération.
Les exemples joints sont fictifs ; ils ne constituent pas une nouvelle preuve
Stripe, SMTP ou un nouveau test Android connecté.
Renouvellements, capture SMTP, verrous LIVE et approbations demeurent inchangés.

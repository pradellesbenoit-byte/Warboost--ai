# Faisabilité internationale B2C — décisions séparées, aucun pays activé

Revue générale, pas un avis fiscal personnalisé. Sources publiques relues le
4 décembre 2026, sans compte fiscal ni Stripe LIVE.

## France et UE : acquis et conditions

| Sujet | Règle vérifiable | Donnée/décision effectivement restante |
|---|---|---|
| Franchise FR | Régime acquis selon propriétaire ; FAQ DGFiP : services 37 500 EUR, majoration 41 250 EUR, conditions et prorata | Appliquer au CA/options et qualification réelle ; ne pas demander de nouveau l'existence de la RFB |
| Prix | 4,99 EUR mensuels total pour opération éligible, scans gratuits | Aucun changement de prix ; vérifier total avant engagement et facture |
| Décembre 2026 | Mention 293 B CGI pour opérations éligibles | Ne pas appliquer aux opérations étrangères taxables ni modifier l'historique |
| Janvier 2027 | FAQ DGFiP cite L.233-3 CIBS et entrée prévue 1er janvier 2027 | Confirmer texte en vigueur, date et tolérance éventuelle ; aucun article inventé ni remplacement automatique |
| B2C électronique UE | Destination en principe ; exception 10 000 EUR HT agrégés année en cours ET précédente, établissement dans un seul État membre et autres conditions/options | Propriétaire fournit les agrégats réels et options ; SIE/conseil confirme la qualification et territorialité, pas seulement un CA par pays |
| Franchise européenne | Demande puis bénéfice accordé dans les pays concernés ; 100 000 EUR UE N/N-1 et seuils nationaux/N-2 selon pays | Décider de solliciter ce régime si pertinent ; pas de bénéfice supposé ni d'inscription automatique |
| OSS | Simplification de déclaration/paiement si applicable, pas une exonération | Organiser seulement si le régime retenu l'exige ; le numéro intra ordinaire n'est pas une inscription OSS |

Sources :
- https://www.impots.gouv.fr/professionnel/questions/en-tant-que-micro-entrepreneur-puis-je-etre-redevable-de-la-tva
- https://www.impots.gouv.fr/professionnel/suis-je-concerne-0
- https://www.impots.gouv.fr/je-souhaite-adherer-la-franchise-en-base-tva-europeenne

Le numéro intra est attribué, sa valeur volontairement absente du livrable.
Il ne prouve aucune autorisation mondiale. Examiner séparément les achats de
services étrangers, l'autoliquidation sans déduction éventuelle et les obligations
de facturation électronique/e-reporting ; un PDF envoyé ne les remplace pas.

## Hors UE : analyse par territoire, pas une promesse mondiale

**Royaume-Uni :** HMRC indique que les services numériques à des consommateurs
britanniques sont soumis aux règles de TVA britanniques et qu'un fournisseur
établi hors UK doit s'enregistrer si ses prestations y sont imposables.
La qualification, la localisation et les éventuelles présomptions doivent être
analysées. Aucune franchise française exportée par hypothèse.
Source relue :
https://www.gov.uk/guidance/the-vat-rules-if-you-supply-digital-services-to-private-consumers.

**États-Unis :** pas de décision nationale suffisante. Exemple officiel étudié :
le Texas décrit un safe harbor de 500 000 USD de recettes Texas sur les douze mois
précédents pour certains remote sellers ; cela ne tranche ni la taxabilité du
service WarBoost ni le nexus physique ou les obligations des autres États.
Ne pas propager ce seuil à « US ». Source :
https://comptroller.texas.gov/taxes/sales/remote-sellers.php.

Autres territoires : aucune analyse individuelle fournie ; refus par défaut.
Le B2B est distinct du B2C et n'est pas ouvert par ce dossier.

## Décisions et preuves

Le propriétaire choisit le périmètre qu'il souhaite faire examiner. Un démarrage
limité à la France B2C éligible est une option de simplification, **pas une décision
déjà prise ni une autorisation technique**. Les inscriptions réellement nécessaires
ne sont créées qu'après décision fiscale et autorisation distincte.

Le SIE/conseil doit confirmer les points français/UE applicables ; une analyse
locale est nécessaire là où le SIE ne peut pas valider les obligations étrangères.
La matrice existante garde tous pays et renouvellements bloqués.

Les preuves admises, présomptions/exceptions et leur conservation sont à définir
par régime. Une sélection de pays, IP, pays de carte ou `not_collecting` isolé ne
constitue pas notre validation préalable. La règle conservatrice à deux sources
du simulateur ne prétend pas définir le droit de tous les pays.

L'architecture de blocage effectif est un problème technique distinct de la
qualification fiscale ; voir `ARCHITECTURE_FACTURATION_FR.md`. Une simulation
réussie, Stripe Tax actif ou une facture à taxe nulle ne résout pas ce problème.

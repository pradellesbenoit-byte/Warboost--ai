# Préparation fiscale et commerciale WarBoost — 1er décembre 2026

**Information générale et dossier de préparation, pas un avis juridique/fiscal personnalisé ni une certification. Validation du SIE/conseil fiscal et d'un juriste avant LIVE.**

## 1. Périmètre et preuves disponibles

- Branche commerciale existante `warboost-ai-preview-a2353d90-20261125`, base `782f7593ae0d45580dd9ad952d8516e3d9bcd9db`. Aucun changement du moteur IA, des scans, du coach QG35+, des statistiques, des droits ou des données joueurs.
- Régime explicitement communiqué par le propriétaire sur la base de son mémento : EI, micro-BIC, édition de logiciels applicatifs APE 5829C, franchise en base TVA RFB, numéro intracommunautaire attribué. **La pièce et ses identifiants ne sont ni copiés, ni publiés, ni nécessaires aux tests.**
- Inspection Stripe TEST transmise : un prix récurrent actif de 499 centimes EUR, `tax_behavior=inclusive`, produit Warboost pro, code fiscal produit renseigné, compte TEST FR, Tax settings actif, zéro inscription TEST. **Pas de nouvel appel Stripe ni vérification indépendante de ces objets ici.**
- Aucune preuve d'inscription OSS, de franchise européenne, de médiateur conventionné, de coordonnées professionnelles complètes ou de réception durable des documents.
- Le compte LIVE n'est pas connecté à l'outil conversationnel selon le propriétaire ; cela n'est ni une vérification des paramètres du compte ni une autorisation de connecter/modifier LIVE.

## 2. France, prix et facture

Pour l'opération France éligible à la franchise : **4,99 EUR/mois est le montant total payé par le consommateur**. TVA non facturée au titre de la franchise : ce n'est ni un taux de TVA à 0 %, ni une TVA récupérable. Le prix ne devient pas automatiquement « 4,99 + TVA ».

Mention française pour décembre 2026 : **« TVA non applicable, article 293 B du CGI »**. La réserver aux opérations relevant effectivement de ce régime : ne pas l'ajouter indistinctement aux factures étrangères taxables, aux opérations B2B d'autoliquidation ou aux autres régimes.

Le paramètre Stripe `inclusive` ne prouve pas le régime applicable, l'absence de TVA ou une inscription fiscale. « Tax settings actif » sans inscription ne prouve pas qu'une taxe sera calculée/collectée correctement. Ne pas créer de taux zéro, activer Tax partout, marquer tous les clients exemptés, ni recréer produit/prix. La génération et les mentions des factures doivent être testées dans chaque cas autorisé.

### Seuils et veille

Sources officielles consultées : pour les services, franchise domestique 2026 avec seuil de base **37 500 EUR** et seuil majoré **41 250 EUR**, selon année, début d'activité et règles applicables ; dépassement du majoré : sortie à compter du jour du dépassement. Ne pas confondre ces seuils avec les plafonds du régime micro-BIC. Suivi comptable des années civile courante et précédente et alerte avant dépassement ; ventilation des activités mixtes si nécessaire.

### Transition 2027 — validation requise, aucune tolérance présumée

La FAQ DGFiP modifiée le 18 novembre 2026 annonce la recodification au 1er janvier 2027 et cite **L.233-3 du CIBS** pour la mention future, sous les ordonnances 2025-1247 et 2026-671. La fiche Service Public F23208 consultée présente une formulation/date différentes (« L.223 et s. », septembre 2026). Cette divergence est conservée comme **point à résoudre auprès du SIE**, pas transformée en article inventé ou migration automatique.

Demander avant janvier : texte consolidé et date d'effet, libellé exact de facture, champ d'application et éventuelle tolérance (durée, support officiel, conditions). **Aucune tolérance 2027 n'a été établie par cette intervention.** Conserver la version de mention utilisée par facture et la date du fait générateur ; ne pas réécrire silencieusement les factures déjà émises.

## 3. International : qualification avant vente, pas d'exonération mondiale

| Cas | Traitement à qualifier et preuve attendue |
|---|---|
| B2C France éligible | Franchise française et facture correspondante si conditions toujours remplies. |
| Services électroniques B2C transfrontières UE | Sous conditions, notamment établissement dans un seul État membre, seuil agrégé de **10 000 EUR HT** des services électroniques/télécom/radiodiffusion transfrontières et ventes à distance intracommunautaires concernées, **année courante ET précédente**. Si conditions réunies et absence d'option contraire, territorialité France possible ; vérifier la qualification de WarBoost et les autres opérations agrégées. Pas une franchise TVA universelle. |
| Seuil dépassé, option ou conditions non remplies | Territorialité du consommateur selon règles applicables ; OSS ou immatriculation pertinente à organiser si taxe due. Le numéro intracommunautaire français n'est pas une inscription OSS. Pas d'encaissement tant que le territoire n'est pas autorisé et traité correctement. |
| Franchise PME UE | Régime sur démarche préalable et confirmation par territoire, pas automatique : CA annuel UE au plus **100 000 EUR en N et N-1**, seuils et périodes nationaux (parfois N-2), exclusions et obligations déclaratives. Vérifier notification/identification et rapports trimestriels. Aucune démarche ni inscription n'est attestée ici. Articulation avec OSS à valider par opérations, sans les confondre. |
| Hors UE | Examiner TVA/GST/sales tax, qualification, seuils, obligations d'immatriculation et droit consommateur par territoire. Bloquer chaque territoire non validé, sans supposer qu'une petite entreprise française en est dispensée. |
| B2B | Parcours et justificatifs professionnels distincts, validation du statut/numéro et territorialité, éventuelle autoliquidation et mentions spécifiques. Ni un numéro saisi ni une case « professionnel » ne suffisent à appliquer automatiquement la franchise B2C. |

**Achats de services étrangers** : l'entrepreneur en franchise reste un assujetti ; certaines acquisitions de services (hébergement, API, outils, etc.) auprès de prestataires étrangers peuvent imposer autoliquidation et déclaration/paiement de TVA en France, sans droit à déduction du fait de la franchise. Examiner chaque facture et l'entité fournisseuse avec le SIE ; ne pas confondre avec le seuil B2C de 10 000 EUR.

**Facturation électronique** : la fiche officielle indique réception obligatoire depuis le **1er septembre 2026**, y compris pour les assujettis franchisés ; émission pour microentreprises/PME à partir du **1er septembre 2027** dans le champ de la réforme. Préparer plateforme agréée, annuaire et données ; distinguer factures B2B domestiques, B2C/international et e-reporting. Un PDF ou une facture Stripe seule ne prouve pas la conformité à tous ces flux.

## 4. Audit du parcours actuel : ce qui existe et ce qui manque

- `api/pro.js` fournit les actions de souscription et de portail existantes. `createPortalForUser` recherche le client lié au compte authentifié, utilise le mode demandé et valide l'URL et le mode retournés. La résiliation effective dépend de la configuration du portail. **Aucune session portail ni résiliation Stripe n'a été effectuée dans cette intervention.**
- Le paiement réel exige `commercialConfig().live_enabled`, qui inclut le verrou **`precharge_country_guard=false`**. Il reste inchangé : aucune variable de production modifiée. La page de documentation n'active rien.
- Le préfiltre pays TEST utilise une déclaration ; l'adresse complète collectée durant Checkout hébergé ne fournit pas, dans cette architecture, une preuve indépendante contrôlable avant tout encaissement. Un webhook après paiement est trop tard pour bloquer avant perception.
- Un consentement versionné et des références de CGV ne constituent pas à eux seuls une copie contractuelle remise sur support durable. Aucun dispositif complet de remise et d'archivage des documents n'est démontré.
- **Rétractation distincte de la résiliation** : L221-21 et D221-5, versions applicables depuis le 19 juin 2026, imposent la fonctionnalité gratuite visible/directe pendant le délai, identification du contrat, confirmation puis accusé durable avec contenu, date et heure. Ni ticket support ni portail de résiliation ne suffisent à démontrer ce parcours.
- Aucun handler dédié ni chaîne complète rétractation → accusé durable → remboursement légal n'est trouvé dans l'API PRO actuelle. **Ne pas simuler sa disponibilité**. Aucun faux bouton, nouveau endpoint ou migration n'est ajouté.

## 5. Plan minimal TEST vérifiable — non implémenté, LIVE toujours bloqué

1. **Qualifier le champ vendu** avec le conseil compétent : service numérique, B2C/B2B, territoires, régime et prix total, calendrier des seuils. Faire approuver une matrice versionnée et des exemples de factures. Pays non validé : refus avant perception.
2. **Définir les preuves de localisation admises**, leur indépendance, concordance et conservation proportionnée. Une adresse autodéclarée, une IP/VPN ou le pays d'une carte, isolément, n'établissent pas nécessairement la résidence fiscale. Les présomptions/exceptions légales éventuelles doivent être documentées, pas inventées.
3. **Prouver une architecture de contrôle avant débit en TEST** : étudier une préparation de moyen de paiement sans débit puis une confirmation serveur contrôlée, via actions de l'API `/api/pro` existante (pas de treizième fonction). Étudier notamment la confirmation manuelle et les retours 3DS, sans annoncer leur faisabilité validée. Un secret client ou une modification de moyen/adresse ne doit pas permettre de contourner la dernière vérification.
4. Lier la décision serveur à utilisateur, contrat, moyen réellement utilisé, pays/preuves, régime, prix total/devise, période, version fiscale et durée de validité. Révérifier auprès du prestataire avant confirmation ; invalider en cas de modification, contradiction, expiration ou indisponibilité. **Ne jamais remplacer ce dispositif par un booléen forcé à true.**
5. **Renouvellements** : prouver comment suspendre/mettre en attente avant perception lorsque résidence/preuves/territoire changent, y compris hors session. Un ancien pays enregistré ou un webhook après débit n'est pas une protection suffisante. Le mécanisme exact de facture en attente/confirmation Stripe reste à démontrer ; tant qu'il ne l'est pas, pas d'ouverture LIVE fondée sur cette architecture.
6. **Droits contractuels** : ajouter dans les routes existantes seulement après conception validée la réception de rétractation idempotente et liée au bon contrat ; commande claire puis confirmation ; stockage minimal durable, date/heure serveur, accusé livré sur canal vérifié, relance sur échec et accès sans piège d'authentification. Ne pas conditionner le droit à la suppression du compte.
7. **Remboursements et résiliation** : procédures distinctes, autorisation adéquate, absence de double remboursement, suivi des délais de 14 jours et notifications ; preuve de configuration du portail et accusé durable. Pas de renonciation automatique à la rétractation pour ce service numérique.
8. **Preuves TEST à produire avant LIVE** : FR éligible total de 499 centimes d'euro sans taux zéro ; UE sous/sur seuil et option ; franchise UE refusée/non prouvée ; pays interdit et pays contradictoires ; changement d'adresse/moyen après précontrôle ; panne/expiration ; 3DS annulée ; reprise/rejeu/double clic ; renouvellement avec résidence modifiée ; rétractation dans le délai, réception durable/échec d'envoi, remboursement unique, isolation de deux comptes. Utiliser des comptes synthétiques et moyens de test uniquement. Ces essais d'intégration réels ne sont **pas exécutés** par la présente préparation.

## 6. Champs et étapes exacts avant le 8 décembre

### Données légales manquantes

- Identité officielle de l'EI (nom/prénom + EI), SIREN/SIRET et registre pertinent, responsable de publication.
- Adresse de l'éditeur / exploitant EI : renseignée dans les mentions et les brouillons sur autorisation explicite du propriétaire. Cette autorisation limitée à l'adresse de l'activité ne vaut pas autorisation de publier d'autres coordonnées privées.
- Courriel et téléphone professionnels autorisés, canal support/réclamation et exercice des droits accessible hors connexion.
- Entité contractante et coordonnées légales complètes de l'hébergeur, contrats, régions et transferts des prestataires.
- Médiateur effectivement conventionné : preuve, nom, adresse, coordonnées, site de saisine ; ne pas en inventer.
- Périmètre exact FREE/PRO et éventuels quotas à figer dans l'offre, compatibilité et mises à jour, textes et encadrés de garanties numériques validés.
- Durées de conservation, base légale par traitement, DPA/transferts, canal durable et preuve d'acceptation/remise des contrats.

### Stripe LIVE — liste de passage, pas une autorisation

1. Validation marchand/KYC et coordonnées professionnelles dans Stripe LIVE par le propriétaire ; aucun justificatif dans Git.
2. Qualification TVA et décision documentée par territoire ; inscriptions réellement nécessaires obtenues et justificatifs contrôlés ; pas d'activation mondiale de Tax.
3. Prix/produit LIVE existants à examiner avant toute création ; montant total de 499 centimes d'euro/mois attendu en France éligible, code fiscal et `tax_behavior` cohérents avec le régime. Ne pas recycler les identifiants TEST.
4. Mentions de facturation, numérotation, factures et seuils/2027/facturation électronique prêts ; validation écrite des points litigieux.
5. CGV, mentions et confidentialité complètes, médiateur conventionné, versions linguistiques à valider ; publication et remise durable seulement après accord.
6. Résiliation et rétractation opérationnelles et testées, chaîne d'accusé/remboursement sans double exécution.
7. Solution de localisation/prix/taxe avant débit et à chaque renouvellement **démontrée**, pas simplement déclarée.
8. Portail et destination webhook LIVE correctement configurés et signatures/idempotence/isolation vérifiées dans une phase expressément autorisée ; migrations éventuelles auditées, aucune application automatique.
9. Secrets et variables LIVE configurés séparément par procédure autorisée, aucun changement de production ici. **Le verrou actuel reste false** : aucune liste de coordonnées ne suffit à le lever.
10. Autorisation distincte d'ouverture et de déploiement par le propriétaire, puis contrôle surveillé expressément autorisé. Aucun paiement réel, activation ou déploiement ne fait partie de cette intervention.

## 7. Sources officielles consultées et limites

Consultation le 1er décembre 2026 ; conserver la date et vérifier de nouveau avant ouverture/2027. Les données du mémento et de Stripe sont rapportées par le propriétaire, sans republier les pièces ni les identifiants.

- Franchise 2026 : https://entreprendre.service-public.gouv.fr/vosdroits/F21746
- FAQ DGFiP micro-entreprise, modifiée le 18/11/2026, mention CGI/CIBS et entrée annoncée 2027 : https://www.impots.gouv.fr/professionnel/questions/en-tant-que-micro-entrepreneur-puis-je-etre-redevable-de-la-tva
- Territorialité/seuil UE : https://www.impots.gouv.fr/professionnel/suis-je-concerne-0
- Franchise européenne et démarches : https://www.impots.gouv.fr/je-souhaite-adherer-la-franchise-en-base-tva-europeenne
- Commerce électronique : https://entreprendre.service-public.gouv.fr/vosdroits/F23455
- Médiateur : https://entreprendre.service-public.gouv.fr/vosdroits/F33338
- Rétractation générale : https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000053310520 et https://www.legifrance.gouv.fr/codes/article_lc/LEGIARTI000053303365
- Informations consommateur : https://www.economie.gouv.fr/particuliers/mes-droits-conso/bien-consommer/vente-distance-tout-savoir-sur-votre-droit-de-retractation
- Facturation et calendrier électronique (avec divergence CIBS à résoudre) : https://entreprendre.service-public.gouv.fr/vosdroits/F23208

**Verdict : préparation documentaire livrable, vente LIVE non prête.** Un build réussi ne prouve ni un régime international correct, ni une rétractation opérationnelle, ni l'approbation d'un juriste/fiscaliste.

# Notifications SMTP OVH — TEST isolé uniquement

## Périmètre livré

Adaptateur serveur sans dépendance supplémentaire : soumission vers
`smtp.mail.ovh.net:587`, STARTTLS obligatoire, certificat vérifié, TLS 1.2 minimum,
AUTH PLAIN uniquement après TLS. Aucun SMTP Supabase Auth, DNS ou réglage Stripe
n'est modifié. Aucune connexion SMTP réelle n'est réalisée pendant les tests.

La route POST `/api/pro`, action existante `contract_test_prepare_mail`, accepte
une demande `send:true, confirmed:true, contract_id, kind, locale`. Les types
sont `document`, `order`, `withdrawal`, `cancellation`, `refund`. `retry:true`
autorise seulement une nouvelle tentative après un échec certain, au plus trois
tentatives au total. Un destinataire, hôte, sujet ou corps transmis par le
navigateur est refusé. Le serveur ne déduit jamais une adresse du profil.

L'interface authentifiée propose les notifications dont la source existe, après
chargement du contrat et vérification serveur. Chaque clic exige confirmation.
Aucun traitement de démarrage, webhook, activation du transport ou ouverture du
panneau n'envoie automatiquement les anciens événements. Le PDF du document
exactement accepté et un reçu JSON TEST sont joints. Les objets immuables ne
sont ni traduits ni actualisés ; l'enveloppe de notification est localisée dans
les 23 langues. Le protocole français archivé reste synthétique et non contractuel.
Sa phrase historique « Aucun email n'est envoyé » n'est pas réécrite après
acceptation ; l'enveloppe actuelle distingue la nouvelle notification TEST.

## Configuration minimale à saisir manuellement

Uniquement **Environment: Preview**, dans le projet Vercel
`warboost-staging-isolated`, pour la branche TEST existante :

| Variable | Valeur / rôle |
| --- | --- |
| `WARBOOST_TEST_MAIL_ENABLED` | `true` après autorisation explicite du destinataire de capture |
| `WARBOOST_TEST_MAIL_CAPTURE_TO` | Adresse de boîte TEST contrôlée et autorisée, par exemple la boîte support si son titulaire le valide |
| `WARBOOST_TEST_MAIL_OPERATOR_UUID` | UUID Auth exact du compte fictif autorisé, pas son adresse e-mail |
| `WARBOOST_TEST_SMTP_USER` | `support@warboost.fr` |
| `WARBOOST_TEST_SMTP_PASSWORD` | Mot de passe SMTP de cette boîte OVH, à saisir comme secret dans Vercel ; jamais dans le chat, le dépôt ou une commande |

Hôte, port, STARTTLS et expéditeur sont fixés côté serveur et ne sont pas
paramétrables par l'utilisateur. Le mot de passe n'est jamais retourné par
l'API ni journalisé. Aucun secret existant n'est récupéré.

Gardes existantes requises et conservées :
`WARBOOST_COMMERCIAL_MODE=test`,
`WARBOOST_APP_URL=https://checkout-test.warboost.fr`,
`SUPABASE_URL=https://zaioadmbhqzeihkvdjsd.supabase.co`.
`VERCEL_ENV=preview` est une variable **système Vercel**, ne pas la falsifier.
Le compte Auth doit aussi porter le marquage serveur synthétique existant
`app_metadata.warboost_contract_test=true`, et être propriétaire du contrat.

**Point bloquant possible :** un projet Vercel séparé peut malgré tout utiliser
un déploiement de type Production pour son domaine TEST. Si `VERCEL_ENV` vaut
`production`, le transport reste volontairement bloqué. Utiliser un véritable
déploiement Preview du projet isolé, avec le domaine TEST rattaché selon les
possibilités Vercel ; ne pas renseigner ces secrets en Production et ne pas
contourner le verrou. Le rattachement actuel n'a pas été inspecté ici.

## Migration additive et états

Après revue, appliquer manuellement **uniquement sur WarBoost-Test** :
`supabase/migration_v2_5_37_test_smtp_outbox.sql`.
Prérequis : migrations TEST v2_5_35 et v2_5_36 déjà présentes.
Cette intervention ne l'applique pas à distance. Aucun envoi ni modification
des contrats lors de la migration ; l'ancien journal est conservé et étendu.
Une table d'événements immuables retrace chaque réservation et son résultat.
RLS, absence d'accès anon/authenticated et RPC service_role uniquement.

- `blocked_configuration` : aucune tentative.
- `sending` : réservation durable préalable à tout réseau ; présentée comme
  indéterminée à la relecture, sans expiration ni reprise automatique.
- `accepted` : réponse SMTP positive après DATA enregistrée, **pas une réception**.
- `failed_certain` : rejet SMTP explicite, ou échec avant transmission du message.
  Une reprise exige un nouveau clic confirmé ; identifiant Message-ID conservé.
- `indeterminate` : message potentiellement accepté, mais réponse perdue ou
  ambiguë. Aucune reprise, même explicite, sans investigation manuelle.

Si le processus s'arrête après acceptation SMTP et avant enregistrement SQL,
`sending` persiste et bloque les doublons. Le fournisseur SMTP ne garantit pas
l'idempotence : Message-ID stable n'est pas une garantie de déduplication OVH.
Après réservation, un changement de destinataire est refusé.
`sent_at` et `received_at` restent NULL : aucune preuve de remise juridique,
ni réception en boîte, ni lecture n'est inventée. Un opérateur doit vérifier
la boîte de capture et les traces autorisées pour tout résultat ambigu.

## Validation et limites

Tests nouveaux seulement : SMTP simulé (TLS absent, certificat refusé,
authentification refusée, acceptation, rejet, timeout et déconnexion après DATA),
réservation SQL réelle dans PGlite local, concurrence, isolation, RLS, historique
immuable, reprises certaines/ambiguës, perte d'écriture après acceptation,
documents exacts et 23 langues, actions explicites et états de l'interface.

Pas de paiement, remboursement, annulation, e-mail réel, nouvelle facture,
modification fiscale, migration distante, configuration de secrets ou déploiement.
Les preuves Stripe TEST existantes ne sont pas rejouées. Les essais OVH réels et
la réception en capture restent à effectuer après configuration autorisée,
migration et déploiement manuels TEST.

Résultats de l'intervention :
- `node --test scripts/verify-test-smtp.mjs` : **37 cas réussis**.
- Sélection `SMTP UI` dans `verify-test-contract-download-ui.mjs` :
  **24 cas réussis**.
- Sélection `real HTTP auth routes|23 locale labels` dans
  `verify-test-contract-operations.mjs` : **2 cas réussis**.
- Régression ciblée `mail journal` dans le même fichier : **1 cas réussi**.
- Syntaxe, `git diff --check`, `npm run build:web`, `npm run test:web-build` :
  réussis. **12 fonctions API**, déploiements automatiques inchangés/désactivés.
- Contrôle explicite : adaptateur SMTP, paramètres serveur, migrations et
  documentation absents du build navigateur.
- Capture visuelle à 390 px : fixture synthétique uniquement, pas compte réel.

**64 cas ciblés réussis**, sans rejouer les suites financières existantes.
Les fichiers de fixtures de réconciliation ont seulement été adaptés à la
nouvelle RPC/migration pour les prochaines exécutions, sans relancer cette suite.

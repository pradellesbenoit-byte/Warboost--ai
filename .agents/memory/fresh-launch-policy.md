---
name: Fresh-launch privacy boundary
description: Product rule separating temporary UI/captures from confirmed profile and authentication.
---

À la fermeture complète puis réouverture de WarBoost, revenir à l’accueil :
aucune fenêtre précédente, sélection de captures ou vérification non confirmée
ne doit être restaurée. Conserver absolument le profil enregistré, les escouades
confirmées, les grades, la connexion et les droits bêta/PRO, y compris les données
validées qui attendent encore une synchronisation cloud.

**Why:** L’utilisateur a demandé un accueil neuf après fermeture, sans aucune
donnée temporaire en attente, mais sans perte de données enregistrées ni déconnexion.

**How to apply:** Une nouvelle ouverture de document reste sur Home. Pour un
document conservé par Android, un retour BFCache, une visibilité ou un focus :
avant 15 minutes sans activité, conserver la vue ; à partir de 15 minutes, fermer
la navigation et vérifier la session par la reprise existante. Ne pas remettre
l’absence à zéro au démarrage ou à la fin d’une opération.

Une saisie non confirmée, une photo choisie ou un traitement en cours prime sur
le nettoyage automatique : différer et avertir plutôt qu’effacer, envoyer ou
confirmer silencieusement. Ne pas traiter pagehide/pageshow comme une autorisation
de détruire ces éléments. Une perte réseau n’autorise pas à considérer un jeton
comme vérifié ; un refus définitif doit masquer le privé.

**Why:** L’utilisateur a précisé le délai de 15 minutes et interdit la perte
silencieuse des brouillons ou l’interruption des scans, sauvegardes et paiements.
Ces règles complètent la politique de démarrage neuf, sans effacer les données
validées ni déconnecter une session valide.

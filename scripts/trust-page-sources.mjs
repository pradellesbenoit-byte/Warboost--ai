import {readFile} from "node:fs/promises";
export const TRUST_PAGES=["privacy","security","legal","delete-account"];
export const TRUST_SELECTOR="title,nav,h1,h2,h3,h4,h5,h6,p,li,button,label,pre,footer";
export const TRUST_EXTRA_SELECTOR="strong,th,td,dt,dd,caption,summary";
export async function trustPageSources(){
  const pages={},messages={};
  for(const page of TRUST_PAGES){
    const html=await readFile(`${page}.html`,"utf8");
    pages[page]=[];
    const ranges=[];
    for(const match of html.matchAll(/<(title|nav|h[1-6]|p|li|button|label|pre|footer)(\s[^>]*)?>([\s\S]*?)<\/\1>/g)){
      const key=`${page}_${pages[page].length}`;
      pages[page].push(key);messages[key]=match[3];ranges.push([match.index,match.index+match[0].length]);
    }
    let extra=0;
    for(const match of html.matchAll(/<(strong|th|td|dt|dd|caption|summary)(\s[^>]*)?>([\s\S]*?)<\/\1>/g)){
      if(ranges.some(([start,end])=>match.index<end&&match.index+match[0].length>start))continue;
      const key=`${page}_extra_${extra++}`;
      pages[page].push(key);messages[key]=match[3];
    }
  }
  return {pages,messages};
}
export const TRUST_UI={
  notice:"Traduction informative assistée par IA, non certifiée et non validée juridiquement. Le texte français officiel reste la référence. Cette traduction ne remplace pas une relecture juridique qualifiée.",
  official:"Lire le texte français officiel",
  language:"Langue de lecture",
  navigation:"Navigation",
  unavailable:"La traduction complète de cette page n’est pas disponible. Consulte le texte français officiel ; aucune version partiellement traduite n’est présentée comme complète.",
  deletionDone:"Le parcours précédent a confirmé la suppression serveur. Pense aussi à effacer les données du site WarBoost sur tes autres appareils.",
  deletionCleanup:"Le parcours précédent a confirmé la suppression serveur. Le nettoyage local n’a pas pu être confirmé : efface les données du site WarBoost dans les paramètres du navigateur, y compris sur tes autres appareils."
};
export const SUPPORT_REVIEW_UI={
  total:"puissance totale",weapon:"arme exclusive",power:"puissance",
  heroField:"{field} du héros {slot}",hero:"Héros",unavailable:"non disponible",
  localComposition:"Composition locale",cloudComposition:"Composition cloud",
  oldConflict:"Réexaminer l’ancien conflit",squad:"Escouade",
  compared:"Comparaison authentifiée relue le",revision:"révision cloud",
  localTotal:"Puissance totale locale",cloud:"cloud",
  noDifference:"La comparaison ne trouve aucune différence. Vérifie les champs ci-dessous avant de confirmer manuellement. Aucune preuve de scan ne sera créée.",
  noProof:"Aucune preuve de champ ne sera ajoutée. Cette confirmation peut uniquement retirer l’ancien marqueur après vérification.",
  acknowledge:"Je confirme avoir vérifié ces informations et souhaite retirer uniquement l’ancien marqueur de cette escouade.",
  confirm:"Confirmer cette escouade",
  "delete.title":"Supprimer mon compte et mes données",
  "delete.consequences":"Cette action est irréversible. Elle supprime le compte et les sessions WarBoost, ton profil cloud, tes sauvegardes, ton lien d’alliance, tes tickets et captures de support, et ton accès personnel. Elle ne supprime pas ton compte Last War.",
  "delete.shared":"Les lignes de jeu et historiques partagés par l’alliance ne sont pas effacés : le lien privé vers ton compte est retiré. Les autres joueurs, leurs rôles, invitations et droits PRO restent inchangés. Si des références Stripe sont présentes, passe par le support ; aucun paiement n’est modifié ici.",
  "delete.local":"Les sauvegardes locales liées à ce compte sont effacées sur cet appareil. Les copies sur d’autres appareils et les sauvegardes techniques des fournisseurs ne peuvent pas être effacées instantanément par ce bouton.",
  "delete.details":"Détails et limites",
  "delete.understood":"J’ai compris ce qui sera supprimé et ce qui restera.",
  "delete.prepare":"Continuer vers la seconde confirmation",
  "delete.word":"Saisis SUPPRIMER",
  "delete.confirm":"Supprimer définitivement mon compte et mes données",
  "delete.support":"Contacter le Service client WarBoost",
  "delete.cancel":"Annuler / fermer",
  "delete.session":"Connecte-toi à ton compte WarBoost.",
  "delete.changed":"Le compte connecté a changé. Ferme et recommence.",
  "delete.expired":"La confirmation a expiré. Ferme et recommence.",
  "delete.unavailable":"Suppression indisponible. Utilise le Service client WarBoost.",
  "delete.check":"Coche la première confirmation après avoir lu les conséquences.",
  "delete.verifying":"Vérification de la suppression…",
  "delete.second":"Seconde confirmation : saisis SUPPRIMER. Valable 5 minutes.",
  "delete.exact":"Saisis exactement SUPPRIMER pour confirmer.",
  "delete.busy":"Suppression en cours. Ne ferme pas cette fenêtre.",
  "delete.unconfirmed":"La suppression n’est pas confirmée.",
  "delete.interrupted":"En cas d’interruption, reconnecte-toi pour vérifier ou contacte le support. Ne suppose pas que tout a été effacé."
};

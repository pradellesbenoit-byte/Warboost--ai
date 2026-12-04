import {createHash} from "node:crypto";
import {acceptedContractPdf} from "./test-contract-pdf.js";
import {mimeMessage} from "./test-contract-mail.js";
const names={document:"Document accepté",order:"Commande confirmée",withdrawal:"Rétractation reçue",
 cancellation:"Renouvellement candidat arrêté",refund:"Remboursement vérifié"};
export async function renderLaunchMail(contract,event,jobId){
 if(contract.locale!=="fr"||!names[event.kind])throw Error("LAUNCH_MAIL_LOCALE_OR_KIND_NOT_APPROVED");
 const pdf=await acceptedContractPdf({contract},{heading:"WarBoost — contrat candidat accepté\nSIMULATION ISOLÉE — PAS DE VENTE LIVE"});
 const text="SIMULATION CANDIDATE — AUCUN COURRIEL RÉEL ENVOYÉ\n"+names[event.kind]+"\n"+
  "Contrat candidat accepté le "+contract.accepted_at+".\nVersion : "+contract.terms_version+".\n"+
  "Événement serveur enregistré le "+event.created_at+".\n"+
  (event.kind==="withdrawal"?"Votre demande est enregistrée ; ce reçu n’annonce pas un remboursement exécuté.\n":
   event.kind==="cancellation"?"Les futures échéances candidates non engagées sont arrêtées. Aucun abonnement Stripe historique n’est modifié.\n":
   event.kind==="refund"?"L’observation correspond à une preuve Stripe TEST, jamais à un nouveau remboursement exécuté par ce message.\n":
   event.kind==="order"?"Échéance simulée de 4,99 EUR. Aucun paiement ni droit PRO réel n’est créé par cette simulation.\n":"")+
  "Le document PDF joint contient le texte exact archivé. Capture, acceptation SMTP et réception sont des états distincts.";
 const attachments=[{filename:"contrat-warboost-candidat.pdf",type:"application/pdf",content:pdf}];
 if(["withdrawal","cancellation","refund","order"].includes(event.kind)){
  const content=names[event.kind]+"\n"+text;
  const receipt={...contract,terms_content:content,terms_sha256:createHash("sha256").update(content).digest("hex")};
  attachments.push({filename:"recu-warboost-candidat.pdf",type:"application/pdf",
   content:await acceptedContractPdf({contract:receipt},{heading:"WarBoost — reçu candidat / SIMULATION"})});
 }
 const payload={subject:"SIMULATION — "+names[event.kind],text,attachments};
 // Reuse MIME encoding already validated with the existing SMTP transport,
 // without calling that transport or reusing its TEST destination/config.
 return mimeMessage(payload,{from:"support@warboost.fr",to:contract.user_email},
  "<wb-launch-"+jobId+"@warboost.fr>").replace(/^From: WarBoost TEST </,"From: WarBoost <");
}

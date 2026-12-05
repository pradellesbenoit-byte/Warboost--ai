import {createHash} from "node:crypto";
import {acceptedContractPdf} from "./test-contract-pdf.js";
import {mimeMessage} from "./test-contract-mail.js";
import {launchInvoicePdf} from "./launch-invoice.js";
import {launchContractPdf} from "./launch-contract-pdf.js";
const names={document:"Document accepté",order:"Commande confirmée",withdrawal:"Rétractation reçue",
 cancellation:"Renouvellement candidat arrêté",refund:"Remboursement vérifié",
 renewal_paid:"Renouvellement payé",renewal_payment_failed:"Échec du renouvellement",
 renewal_authentication_required:"Authentification requise pour le renouvellement",
 renewal_review_required:"Renouvellement en attente de vérification"};
const paidKinds=["order","refund","renewal_paid"];
export async function renderLaunchMail(contract,event,jobId,{delivery=false,to=contract.user_email,invoice=null}={}){
 if(contract.locale!=="fr"||!names[event.kind])throw Error("LAUNCH_MAIL_LOCALE_OR_KIND_NOT_APPROVED");
 if(delivery&&paidKinds.includes(event.kind)&&
  !(event.payload?.provider_verified===true&&event.payload?.source==="stripe_test"&&event.payload?.livemode===false&&
   event.payload?.amount===499&&event.payload?.currency==="eur"&&event.payload?.status==="succeeded"))
  throw Error("LAUNCH_MAIL_SUPPLIER_PROOF_REQUIRED");
 const pdf=await launchContractPdf({contract});
 const text=(delivery?"TEST — NON CONTRACTUEL\n":"SIMULATION CANDIDATE — AUCUN COURRIEL RÉEL ENVOYÉ\n")+names[event.kind]+"\n"+
  "Contrat candidat accepté le "+contract.accepted_at+".\nVersion : "+contract.terms_version+".\n"+
  "Événement serveur enregistré le "+event.created_at+".\n"+
  (event.kind==="withdrawal"?"Votre demande est enregistrée ; ce reçu n’annonce pas un remboursement exécuté.\n":
   event.kind==="cancellation"?"Les futures échéances candidates non engagées sont arrêtées. Aucun abonnement Stripe historique n’est modifié.\n":
   event.kind==="refund"?"Remboursement intégral de 4,99 EUR vérifié sur Stripe TEST. Ce message ne déclenche aucun nouveau remboursement.\n":
   event.kind==="renewal_paid"?(delivery?"Renouvellement mensuel Stripe TEST de 4,99 EUR confirmé. Facture WarBoost TEST acquittée jointe.\n":
    "Renouvellement simulé de 4,99 EUR. Aucun paiement réel.\n"):
   event.kind==="renewal_payment_failed"?"Le prélèvement mensuel de 4,99 EUR n’a pas abouti. Aucun nouveau débit automatique n’est tenté ; votre accès payé reste valable jusqu’au terme de la période réglée.\n":
   event.kind==="renewal_authentication_required"?"Votre banque demande une authentification. Aucun débit n’a été effectué ; connectez-vous à WarBoost pour confirmer vous-même ce paiement.\n":
   event.kind==="renewal_review_required"?"Le renouvellement est suspendu avant tout débit : une vérification ou une mise à jour de votre moyen de paiement est nécessaire depuis votre compte.\n":
   event.kind==="order"?(delivery?"Paiement Stripe TEST de 4,99 EUR confirmé. Facture WarBoost TEST acquittée jointe.\n":
    "Échéance simulée de 4,99 EUR. Aucun paiement ni droit PRO réel n’est créé par cette simulation.\n"):"")+
  "Le document PDF joint contient le texte exact archivé. Capture, acceptation SMTP et réception sont des états distincts.";
 const attachments=[{filename:"contrat-warboost-candidat.pdf",type:"application/pdf",content:pdf}];
 if(["withdrawal","cancellation","refund","order"].includes(event.kind)||event.kind.startsWith("renewal_")){
  const content=names[event.kind]+"\n"+text;
  const receipt={...contract,terms_content:content,terms_sha256:createHash("sha256").update(content).digest("hex")};
  attachments.push({filename:"recu-warboost-candidat.pdf",type:"application/pdf",
   content:await acceptedContractPdf({contract:receipt},{heading:delivery?"WarBoost — reçu TEST / NON CONTRACTUEL":"WarBoost — reçu candidat / SIMULATION"})});
 }
 if(delivery&&(event.kind==="order"||event.kind==="renewal_paid")){
  if(!invoice||invoice.number!==event.payload.invoice_number)throw Error("LAUNCH_MAIL_INVOICE_REQUIRED");
  attachments.push({filename:"facture-warboost-TEST.pdf",type:"application/pdf",content:await launchInvoicePdf(invoice,{paymentProof:event.payload})});
 }
 const payload={subject:(delivery?"TEST — NON CONTRACTUEL — ":"SIMULATION — ")+names[event.kind],text,attachments};
 // Reuse MIME encoding already validated with the existing SMTP transport,
 // without calling that transport or reusing its TEST destination/config.
 return mimeMessage(payload,{from:"support@warboost.fr",to},
  "<wb-launch-"+jobId+"@warboost.fr>").replace(/^From: WarBoost TEST </,"From: WarBoost <");
}

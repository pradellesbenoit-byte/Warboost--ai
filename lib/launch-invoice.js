import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {brandedPdf,frenchDate} from "./document-pdf-layout.js";
import {resolveLaunchBilling} from "./launch-billing-address.js";
const fail=code=>{throw Object.assign(Error(code),{code,status:409})};
export const canonical=x=>JSON.stringify(x,(_,v)=>v&&typeof v==="object"&&!Array.isArray(v)?
 Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0)):v);
export async function launchInvoiceIssuer(){
 const html=await readFile(new URL("../mentions-commerciales.html",import.meta.url),"utf8");
 const s=html.match(/<h2>Éditeur<\/h2>([\s\S]*?)<h2>/)?.[1]?.replace(/<\/p>/g,"\n").replace(/<[^>]*>/g,"").replace(/&amp;/g,"&").trim();
 if(!s||!s.includes("SIREN")||s.length<100)fail("LAUNCH_VERIFIED_ISSUER_REQUIRED");
 return s;
}
export function launchInvoiceBuyer(pm,customer,userId,options){
 return resolveLaunchBilling(customer,pm,userId,options).buyer;
}
export async function launchInvoicePdf(invoice,{paymentProof,refundProof}={}){
 const d=invoice.document;
 if(!d||invoice.sha256!==createHash("sha256").update(canonical(d)).digest("hex"))fail("LAUNCH_INVOICE_ARCHIVE_INVALID");
 const credit=d.kind==="credit_note";
 if(!/^WB-TEST-\d{4}-\d{8}$/.test(invoice.number||"")||!d.buyer?.address||typeof d.issuer!=="string")fail("LAUNCH_INVOICE_ARCHIVE_INVALID");
 const original=credit?d.original_number:invoice.number;
 const valid=p=>p?.provider_verified===true&&p.source==="stripe_test"&&p.livemode===false&&p.status==="succeeded"&&
  p.intent_id===d.intent_id&&p.invoice_number===original&&p.currency==="eur"&&Number.isSafeInteger(p.amount)&&p.amount>0;
 if(paymentProof&&!valid(paymentProof)||refundProof&&(!valid(refundProof)||
   paymentProof&&refundProof.amount!==paymentProof.amount||!/^re_[A-Za-z0-9]+$/.test(refundProof.refund_id||"")))
  fail("LAUNCH_INVOICE_FINANCIAL_EVIDENCE_MISMATCH");
 // Old snapshots did not contain an amount. Read the immutable related event;
 // NEVER fill an old invoice from a current profile, plan, Customer or price.
 const proven=valid(paymentProof)&&(!credit||valid(refundProof)&&refundProof.amount===paymentProof.amount);
 const amount=proven?(credit?-refundProof.amount:paymentProof.amount):null;
 const money=n=>n===null?"Non archivé":new Intl.NumberFormat("fr-FR",{style:"currency",currency:"EUR"}).format(n/100);
 const pdf=await brandedPdf({title:credit?"Avoir":"Facture acquittée",subtitle:`${invoice.number} · TEST`,
  attachment:canonical(d),attachmentName:"snapshot-original.json",digest:invoice.sha256});
 pdf.flow(`Émission : ${frenchDate(d.issued_at)}\nPaiement : ${frenchDate(d.paid_at)}`+
  (credit?`\nRemboursement : ${frenchDate(d.refunded_at)}\nFacture d’origine : ${d.original_number||"Non renseignée dans l’archive"}`:""),
  {size:9,color:"muted",gap:17});
 const a=d.buyer.address,locality=[a.postal_code,a.city].filter(Boolean).join(" ");
 const buyer=[d.buyer.name,a.line1,a.line2,locality,a.state,a.country].filter(Boolean).join("\n");
 // Compact the known V3 issuer protocol without consulting a mutable profile.
 // Full administrative commentary stays byte-for-byte in the attached snapshot.
 const identity=d.issuer.match(/^([\s\S]+?)\s*Responsable de publication\s*:/)?.[1];
 const address=d.issuer.match(/Adresse professionnelle(?: déjà autorisée)?\s*:\s*([\s\S]+?)(?=\s*Contact professionnel\s*:|$)/)?.[1];
 const contact=d.issuer.match(/Contact professionnel\s*:\s*([^\s]+@[^\s.]+(?:\.[^\s.]+)+)/)?.[1];
 const issuer=identity&&address&&contact?[identity,address,contact.replace(/\.$/,"")].join("\n"):d.issuer;
 const columnHeight=Math.max(pdf.height(issuer,{size:9,maxWidth:240}),pdf.height(buyer,{size:10,maxWidth:238}));
 if(columnHeight<290){
  pdf.ensure(columnHeight+40);const top=pdf.y;
  pdf.text("FOURNISSEUR",42,top,{size:10,color:"aqua",maxWidth:240});
  pdf.text("CLIENT",315,top,{size:10,color:"aqua",maxWidth:238});
  pdf.text(issuer,42,top+23,{size:9,maxWidth:240});pdf.text(buyer,315,top+23,{size:10,maxWidth:238});
  pdf.y=top+columnHeight+42;
 }else{
  pdf.flow("FOURNISSEUR",{size:10,color:"aqua",heading:true,gap:5});pdf.flow(issuer,{size:9,gap:15});
  pdf.flow("CLIENT",{size:10,color:"aqua",heading:true,gap:5});pdf.flow(buyer,{size:10,gap:15});
 }
 pdf.flow("PÉRIODE D’ABONNEMENT",{size:10,color:"aqua",heading:true,gap:5});
 pdf.flow(`${frenchDate(d.period_start,{time:false})} — ${frenchDate(d.period_end,{time:false})}`,{size:10,gap:18});
 pdf.ensure(140);
 let y=pdf.y;pdf.rect(42,y,511,28,"0.90 0.96 0.96");
 for(const [t,x,w] of [["Prestation",51,232],["Qté",301,35],["Prix unitaire",351,95],["Montant",466,79]])
  pdf.text(t,x,y+8,{size:9,maxWidth:w});
 y+=36;pdf.text(credit?"WarBoost PRO — remboursement":"WarBoost PRO — abonnement mensuel",51,y,{size:9,maxWidth:232});
 pdf.text("1",301,y,{size:10,maxWidth:35});pdf.text(money(amount),351,y,{size:10,maxWidth:100});
 pdf.text(money(amount),466,y,{size:10,maxWidth:80});
 y+=39;pdf.rect(42,y,511,1);y+=12;
 pdf.text(credit?"Total de l’avoir":"Total payé",310,y,{size:12,maxWidth:140});
 pdf.text(money(amount),456,y,{size:14,maxWidth:96,color:"aqua"});
 y+=28;pdf.text("Reste dû",310,y,{size:10,maxWidth:140});
 pdf.text(proven?"0,00 €":"Non vérifiable",456,y,{size:10,maxWidth:96});
 pdf.y=y+32;
 if(!proven)pdf.flow("Montant absent du snapshot et preuve financière archivée concordante indisponible. Aucun montant ni solde n’est reconstitué depuis les données actuelles.",{size:8,color:"muted"});
 pdf.flow(d.footer||"Mention fiscale absente du snapshot — document incomplet pour un usage commercial.",{size:9,color:"muted"});
 pdf.flow("Garantie légale de conformité du service numérique : pendant la période de fourniture continue. Ce rendu TEST ne constitue pas une validation juridique.",{size:8,color:"muted"});
 pdf.flow(`Référence de paiement : ${d.intent_id||"Non renseignée"}`+
  (credit&&proven?`\nRéférence de remboursement : ${refundProof.refund_id||"Non renseignée"}`:"")+
  `\nContrat : ${d.terms_version||"Non renseigné"}\nSHA-256 du contrat : ${d.terms_sha256||"Non renseigné"}\nSHA-256 du snapshot : ${invoice.sha256}`,
  {size:7.5,color:"muted"});
 pdf.flow("Rendu amélioré de l’archive immuable. Aucun nouveau numéro ni nouvelle facture payable. Le snapshot original est joint au PDF. Ceci n’est pas une facture Stripe.",{size:8,color:"muted",gap:0});
 return pdf.finish();
}

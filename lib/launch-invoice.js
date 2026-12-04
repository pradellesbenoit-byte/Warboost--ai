import {createHash} from "node:crypto";
import {readFile} from "node:fs/promises";
import {acceptedContractPdf} from "./test-contract-pdf.js";
const fail=code=>{throw Object.assign(Error(code),{code,status:409})};
export const canonical=x=>JSON.stringify(x,(_,v)=>v&&typeof v==="object"&&!Array.isArray(v)?
 Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0)):v);
export async function launchInvoiceIssuer(){
 const html=await readFile(new URL("../mentions-commerciales.html",import.meta.url),"utf8");
 const s=html.match(/<h2>Éditeur<\/h2>([\s\S]*?)<h2>/)?.[1]?.replace(/<\/p>/g,"\n").replace(/<[^>]*>/g,"").replace(/&amp;/g,"&").trim();
 if(!s||!s.includes("SIREN")||s.length<100)fail("LAUNCH_VERIFIED_ISSUER_REQUIRED");
 return s;
}
export function launchInvoiceBuyer(pm){
 const b=pm?.billing_details,a=b?.address;
 if(!b?.name||b.name.length>200||!a?.line1||!a.city||!a.postal_code||!/^[A-Z]{2}$/.test(a.country||""))
  fail("LAUNCH_INVOICE_BUYER_INCOMPLETE");
 return {name:b.name,address:{line1:a.line1,line2:a.line2||"",postal_code:a.postal_code,city:a.city,country:a.country}};
}
export async function launchInvoicePdf(invoice){
 const d=invoice.document;
 if(!d||invoice.sha256!==createHash("sha256").update(canonical(d)).digest("hex"))fail("LAUNCH_INVOICE_ARCHIVE_INVALID");
 const credit=d.kind==="credit_note";
 const text=`${credit?"AVOIR TEST":"FACTURE TEST ACQUITTÉE"} — ${invoice.number}\nÉmise : ${d.issued_at}\nPaiement constaté et vérifié : ${d.paid_at}\n`+
  `Fournisseur : ${d.issuer}\nClient : ${d.buyer.name}\n${Object.values(d.buyer.address).filter(Boolean).join(" — ")}\n`+
  `WarBoost PRO, période ${d.period_start} — ${d.period_end}\nQuantité : 1\n${credit?"Montant de l’avoir : -4,99 EUR\nFacture d’origine : "+d.original_number:"Prix total et payé : 4,99 EUR"}\n`+
  `${d.footer}\nAucune TVA facturée sous le régime retenu ; pas de taux artificiel de 0 %.\n`+
  `Reste à payer : 0,00 EUR\nPaiement Stripe TEST vérifié : ${d.intent_id}\n`+
  `Contrat ${d.terms_version}, empreinte ${d.terms_sha256}\n`+
  `Document émis par WarBoost après preuve du paiement ; ce n'est pas une facture Stripe ni un nouveau lien de paiement.`;
 return acceptedContractPdf({contract:{terms_content:text,terms_sha256:createHash("sha256").update(text).digest("hex"),
  terms_version:d.terms_version,accepted_at:d.issued_at,locale:"fr"}},{heading:"WarBoost — facture TEST acquittée"});
}

import {createHash} from "node:crypto";
export const hash=t=>createHash("sha256").update(t).digest("hex");
export const canonical=x=>JSON.stringify(x,(_,v)=>v&&typeof v==="object"&&!Array.isArray(v)?
 Object.fromEntries(Object.entries(v).sort(([a],[b])=>a<b?-1:a>b?1:0)):v);
// Intentionally fictitious. Never use the real historical contract, payment or customer.
const content="Conditions WarBoost PRO — fixture TEST fictive\n\n"+
 "1. Service et prix\n\nLes scans restent gratuits. WarBoost PRO : 4,99 EUR par mois. Aucun paiement dans cet exemple.\n\n"+
 "2. Rétractation et résiliation\n\nLa rétractation est distincte de la résiliation. Les droits légaux sont conservés.\n\n"+
 "3. Texte Unicode\n\nÉchéance, cœur, données protégées, garanties et médiation. Ce document est un exemple TEST fictif.\n\n";
export function designFixture(){
 const terms=content.repeat(7);
 const contract={id:"11111111-1111-4111-8111-111111111111",user_id:"22222222-2222-4222-8222-222222222222",
  terms_content:terms,terms_sha256:hash(terms),terms_version:"V3-FIXTURE-FICTIVE",locale:"fr",
  accepted_at:"2026-12-04T22:01:16.000Z",user_email:"fixture@example.invalid"};
 const doc={issuer:"WarBoost — FOURNISSEUR FICTIF TEST\nEntreprise individuelle — Identifiants réels volontairement absents\n1 voie Exemple\n75001 Ville TEST, France",
  buyer:{name:"Titulaire FICTIF TEST",address:{country:"FR",state:"",city:"Paris",postal_code:"75001",line2:"Appartement TEST",line1:"2 rue Fictive"}},
  intent_id:"pi_fixtureFictiveOnly",issued_at:"2026-12-04T22:05:00.000Z",paid_at:"2026-12-04T22:04:00.000Z",
  period_start:"2026-12-04T22:01:16.000Z",period_end:"2027-01-04T22:01:16.000Z",terms_version:contract.terms_version,
  terms_sha256:contract.terms_sha256,footer:"TVA non applicable, article 293 B du CGI — exemple FR TEST uniquement"};
 const invoice={number:"WB-TEST-2026-00000991",document:doc,sha256:hash(canonical(doc))};
 const creditDoc={...doc,kind:"credit_note",original_number:invoice.number,issued_at:"2026-12-05T09:00:00.000Z",refunded_at:"2026-12-05T08:55:00.000Z"};
 const credit={number:"WB-TEST-2026-00000992",document:creditDoc,sha256:hash(canonical(creditDoc))};
 const paymentProof={provider_verified:true,source:"stripe_test",livemode:false,status:"succeeded",amount:499,currency:"eur",intent_id:doc.intent_id,invoice_number:invoice.number};
 const refundProof={...paymentProof,refund_id:"re_fixtureFictiveOnly"};
 return {contract,invoice,credit,paymentProof,refundProof};
}

// Preview only; existing identity, billing buttons and TEST protocol unchanged.
const titles={fr:"Version candidate de lancement",en:"Launch candidate",de:"Startkandidat",es:"Versión candidata",
 it:"Versione candidata",pt:"Versão candidata",nl:"Kandidaatversie",pl:"Wersja kandydująca",tr:"Lansman adayı",
 ru:"Кандидат запуска",uk:"Кандидат запуску",ar:"نسخة مرشحة",ja:"公開候補版",ko:"출시 후보",zh:"发布候选版本",
 vi:"Bản ứng viên",th:"รุ่นทดสอบ",id:"Kandidat peluncuran",cs:"Kandidát vydání",ro:"Versiune candidată",
 hu:"Kiadásjelölt",sv:"Lanseringskandidat",da:"Udgivelseskandidat"};
export function createLaunchCandidateUi({host,getSession,getLocale,request,authenticate}){
 let account="",busy=false,state=null,message="",generation=0,selectedCountry="FR";
 const doc=host.ownerDocument;
 const french=()=>String(getLocale()).startsWith("fr");
 const s=(fr,en)=>french()?fr:en;
 function el(tag,text,parent=host){const n=doc.createElement(tag);if(text)n.textContent=text;parent.append(n);return n}
 function button(label,fn,parent=host){
  const b=el("button",label,parent);b.type="button";b.className="secondaryAction";b.disabled=busy;
  b.onclick=()=>run(fn);return b;
 }
 async function run(fn){
  if(busy)return;const mine=generation,owner=getSession()?.user?.id;busy=true;render();
  try{await fn()}catch{if(mine===generation)message=s("Action non confirmée. Aucun succès présumé.","Action not confirmed. No success assumed.")}
  finally{if(mine===generation&&owner===getSession()?.user?.id){busy=false;render()}}
 }
 const refresh=async()=>{const mine=generation;const x=await request("launch_status",{},"GET");if(mine===generation)state=x};
 function render(){
  host.replaceChildren();if(!account)return;
  host.className="panel";const code=String(getLocale()).split("-")[0];
  el("h3",titles[code]||titles.en);
  el("p",s("Candidat TEST isolé. Paiement sandbox et SMTP possibles uniquement après configuration et autorisation explicites. LIVE bloqué. Documents français à approbation.",
   "Isolated TEST candidate. Sandbox payment and SMTP require explicit configuration and authorization. LIVE blocked. French documents await approval."));
  const nav=el("nav");nav.setAttribute("aria-label",s("Documents commerciaux","Commercial documents"));
  for(const [url,fr,en] of [["conditions-commerciales.html","Conditions et rétractation","Terms and withdrawal"],
   ["mentions-commerciales.html","Mentions légales","Legal notice"],["confidentialite-commerciale.html","Confidentialité","Privacy"]]){
   const a=el("a",s(fr,en),nav);a.href="/"+url;a.target="_blank";a.rel="noopener";
   nav.append(doc.createTextNode(" · "));
  }
  const status=el("p",busy?s("Chargement…","Loading…"):message);status.setAttribute("role","status");
  if(!state){button(s("Ouvrir le candidat","Open candidate"),refresh);return}
  if(!state.schema_ready){el("p",s("Migration commerciale V40 non appliquée. Aucun nouveau parcours activé.",
   "Commercial migration V40 is not applied. No new flow is active."));return}
  const country=el("select");country.setAttribute("aria-label",s("Pays déclaré — pas une preuve fiscale","Declared country — not tax evidence"));
  const dn=new Intl.DisplayNames([getLocale()],{type:"region"});
  for(const c of ["AT","BE","BG","CY","CZ","DE","DK","EE","ES","FI","FR","GR","HR","HU","IE","IT","LT","LU","LV","MT","NL","PL","PT","RO","SE","SI","SK","GB","CA","AU","US"]
   .sort((a,b)=>dn.of(a).localeCompare(dn.of(b),getLocale()))){const o=el("option",dn.of(c),country);o.value=c}
  country.value=selectedCountry;country.onchange=()=>{selectedCountry=country.value};
  el("p",s("Liste d’étude fiscale du candidat, pas pays autorisés à acheter. La liste TEST validée existante est inchangée.",
   "Candidate tax-study list, not countries enabled for purchase. The existing validated TEST list is unchanged."));
  button(s("Vérifier l’éligibilité sans paiement","Check eligibility without payment"),async()=>{
   const r=await request("launch_preflight",{country:country.value});
   message=r.eligible?s("Conditions fiscales candidates réunies ; paiements toujours fermés.","Candidate tax conditions met; payments remain closed."):
    s("Vente bloquée : preuves de localisation ou données fiscales à vérifier.","Sale blocked: location evidence or tax baseline requires review.");
  });
  const consent=el("label");const checkbox=el("input","",consent);checkbox.type="checkbox";
  consent.append(doc.createTextNode(s(" J’ai lu les documents français ; j’accepte uniquement leur archivage candidat, sans commande payante.",
   " I read the French documents; I accept candidate archiving only, with no paid order.")));
  button(s("Conserver cette version candidate","Archive this candidate version"),async()=>{
   if(!checkbox.checked){message=s("Confirmation explicite requise.","Explicit confirmation required.");return}
   await request("launch_accept",{country:country.value,confirmed:true,candidate_only:true,
    request_id:crypto.randomUUID(),version:state.terms.version,sha256:state.terms.sha256});
   await refresh();message=s("Version candidate archivée. Aucun paiement.","Candidate archived. No payment.");
  });
  for(const c of state.contracts||[]){
   const periods=(state.periods||[]).filter(p=>p.contract_id===c.id);
   const pending=periods.find(p=>["authentication_required","payment_failed","review_required","reserved"].includes(p.state));
   const paid=periods.some(p=>p.state==="paid"),refunded=periods.some(p=>p.state==="refunded");
   const next=periods.find(p=>p.state==="due"&&Date.parse(p.due_at)>Date.now());
   const box=el("section");const when=new Intl.DateTimeFormat(getLocale(),{dateStyle:"medium",timeStyle:"short"}).format(new Date(c.accepted_at));
   el("h4",s("Contrat candidat du ","Candidate contract: ")+when,box);
   button(s("Télécharger mon contrat PDF","Download my contract PDF"),()=>request("launch_pdf",{contract_id:c.id},"PDF"),box);
   el("p",pending?s("Échéance non confirmée : authentification ou revue nécessaire. Aucun nouveau paiement supposé.",
    "Period not confirmed: authentication or review required. No new payment assumed."):
    refunded?s("Remboursement Stripe TEST de 4,99 € vérifié. Historique du paiement conservé.",
     "EUR 4.99 Stripe TEST refund verified. Payment history retained."):
    paid?s("Paiement Stripe TEST confirmé. Les autres droits sont conservés.","Stripe TEST payment confirmed. Other rights are retained."):
    s("Aucun paiement confirmé pour ce contrat candidat.","No confirmed payment for this candidate contract."),box);
   if(next)el("p",s("Prochaine échéance TEST : ","Next TEST period: ")+new Intl.DateTimeFormat(getLocale(),
    {dateStyle:"medium",timeStyle:"short"}).format(new Date(next.due_at)),box);
   button(s("Télécharger le reçu des événements","Download event receipt"),async()=>{
    const receipt=await request("launch_receipt",{contract_id:c.id},"GET");
    const url=URL.createObjectURL(new Blob([JSON.stringify(receipt,null,2)],{type:"application/json"}));
    const a=doc.createElement("a");a.href=url;a.download="warboost-recu-candidat.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
   },box);
   const within=Date.now()-Date.parse(c.accepted_at)<=14*86400000;
   if(within)button(s("Se rétracter","Withdraw"),async()=>{
    if(!doc.defaultView.confirm(s("Confirmer cette demande de rétractation candidate, sans opération Stripe ?",
      "Confirm this candidate withdrawal request without a Stripe operation?")))return;
    await request("launch_withdraw",{contract_id:c.id,confirmed:true});
    message=s("Rétractation enregistrée. Aucun remboursement Stripe exécuté.","Withdrawal recorded. No Stripe refund executed.");
   },box);
   button(s("Résilier le renouvellement","Cancel renewal"),async()=>{
    if(!doc.defaultView.confirm(s("Arrêter les futures échéances candidates ? Aucun remboursement n’est demandé.",
     "Stop future candidate periods? This is not a refund request.")))return;
    await request("launch_cancel",{contract_id:c.id,confirmed:true});
    message=s("Renouvellement candidat arrêté. Abonnement Stripe historique inchangé.",
     "Candidate renewal stopped. Historical Stripe subscription unchanged.");
   },box);
   button(s("Capturer les notifications sans envoyer","Capture notifications without sending"),async()=>{
    const r=await request("launch_capture_mail",{contract_id:c.id,confirmed:true});
    message=r.review_required?s("Résultat indéterminé : revue manuelle requise, pas de renvoi automatique.",
     "Indeterminate result: manual review required, no automatic resend."):
     s("Traitement simulé terminé. Aucun envoi ni réception de courriel confirmé.",
      "Simulation processed. No email sent or received confirmed.");
   },box);
   button(s("Vérifier un remboursement lié","Verify a linked refund"),async()=>{
    const r=await request("launch_verify_refund",{contract_id:c.id});
    message=r.verified?s("Remboursement Stripe TEST vérifié. Aucune nouvelle opération.",
     "Stripe TEST refund verified. No new operation."):
     s("Aucun remboursement fournisseur confirmé pour ce contrat candidat.",
      "No provider refund confirmed for this candidate contract.");
   },box);
   if(state.sandbox_payment_available){
    button(s("Autoriser le paiement Stripe TEST — 4,99 €","Authorize Stripe TEST payment — €4.99"),async()=>{
     if(!doc.defaultView.confirm(s("Autoriser explicitement 4,99 EUR en sandbox Stripe et les échéances mensuelles TEST contrôlées ? Aucun paiement LIVE.",
      "Explicitly authorize EUR 4.99 in Stripe sandbox and controlled monthly TEST periods? No LIVE payment.")))return;
     const {periods}=await request("launch_periods",{contract_id:c.id},"GET");
     const p=periods.find(x=>!["paid","refunded","simulated_paid","canceled"].includes(x.state)&&Date.parse(x.due_at)<=Date.now());
     if(!p){message=s("Aucune échéance à payer.","No period to pay.");return}
    const input={contract_id:c.id,period_id:p.id,confirmed:true,recurring_consent:true,retry:true,recover:true};
     let r=await request("launch_pay",input);
     if(r.state==="authentication_required"&&r.client_secret){
      await authenticate(r.client_secret);r=await request("launch_pay",input);
     }
     await refresh();
     message=r.state==="paid"?s("Paiement Stripe TEST vérifié. Facture WarBoost TEST disponible.",
      "Stripe TEST payment verified. WarBoost TEST invoice available."):
      s("Paiement non confirmé. Authentification ou revue requise ; aucun nouveau paiement supposé.",
       "Payment not confirmed. Authentication or review required; no new payment assumed.");
    },box);
    button(s("Vérifier le paiement et télécharger la facture WarBoost TEST","Verify payment and download WarBoost TEST invoice"),async()=>{
     const {periods}=await request("launch_periods",{contract_id:c.id},"GET");
     const p=periods.find(x=>["paid","refunded","reserved","authentication_required","review_required"].includes(x.state));
     if(!p){message=s("Aucune preuve de paiement disponible.","No payment evidence available.");return}
     const r=await request("launch_reconcile",{contract_id:c.id,period_id:p.id});
     await refresh();
     if(!["paid","refunded"].includes(r.state)){message=s("Paiement non confirmé ; aucune facture annoncée.","Payment not confirmed; no invoice claimed.");return}
     await request("launch_invoice_pdf",{contract_id:c.id,period_id:p.id,...(r.state==="refunded"?{credit:"true"}:{})},"PDF");
     message=s("Facture WarBoost TEST transmise au navigateur. Ce document n’est pas une facture Stripe.",
      "WarBoost TEST invoice passed to browser. This is not a Stripe invoice.");
    },box);
   }
   if(state.mail_mode&&state.mail_mode!=="capture")button(s("Envoyer une notification TEST autorisée","Send one authorized TEST notification"),async()=>{
    if(!doc.defaultView.confirm(s("Envoyer un seul message TEST via le transport serveur autorisé ?",
     "Send one TEST message through the authorized server transport?")))return;
    const r=await request("launch_send_mail",{contract_id:c.id,confirmed:true});
    message=r.smtp_accepted?s("Accepté par SMTP. Réception non prouvée.","Accepted by SMTP. Receipt not proven."):
     s("Aucun envoi confirmé ; consulter l’état avant toute reprise.","No sending confirmed; review status before retrying.");
   },box);
    const recovery=el("details","",box);el("summary",s("Reprise TEST encadrée","Controlled TEST recovery"),recovery);
    el("p",s("Seulement si le serveur n’a pas reçu la création Stripe. Utiliser l’identifiant du paiement déjà créé, jamais une clé ni un jeton. Une opération occupée reste verrouillée cinq minutes.",
     "Only if the server lost Stripe's creation response. Use the already-created payment identifier, never a key or token. A busy operation stays locked for five minutes."),recovery);
    const existing=el("input","",recovery);existing.placeholder="pi_…";existing.setAttribute("aria-label",s("Identifiant du paiement TEST existant","Existing TEST payment identifier"));
    button(s("Reprendre le paiement TEST existant — 4,99 €","Resume existing TEST payment — €4.99"),async()=>{
     if(!/^pi_[A-Za-z0-9]+$/.test(existing.value))return;
     if(!doc.defaultView.confirm(s("Autoriser au maximum 4,99 EUR sur ce paiement Stripe TEST existant après vérification ? Aucun nouvel objet paiement. S’il est déjà payé, aucun nouveau débit.",
      "Authorize up to EUR 4.99 on this verified existing Stripe TEST payment? No new payment object. If already paid, no new charge.")))return;
     const {periods}=await request("launch_periods",{contract_id:c.id},"GET");
     const p=periods.find(x=>["reserved","review_required","authentication_required"].includes(x.state));
     if(!p){message=s("Aucune reprise disponible.","No recovery available.");return}
     const r=await request("launch_pay",{contract_id:c.id,period_id:p.id,confirmed:true,recover:true,
      recurring_consent:true,bind_intent:existing.value});
     message=r.state==="paid"?s("Paiement TEST vérifié.","TEST payment verified."):
      s("Aucun paiement confirmé. Reprendre la vérification depuis le panneau.","No payment confirmed. Resume checking from the panel.");
    },recovery);
   button(s("Simuler une échéance sans débit","Simulate a period without charging"),async()=>{
    if(!doc.defaultView.confirm(s("Simuler 4,99 EUR sur données fictives uniquement ? Aucun appel financier Stripe.",
     "Simulate EUR 4.99 on fictional data only? No financial Stripe call.")))return;
    const {periods}=await request("launch_periods",{contract_id:c.id},"GET");
    // No direct financial action: the API also enforces simulation-only.
    const due=periods.filter(p=>p.state==="due"&&Date.parse(p.due_at)<=Date.now());
    if(!due.length){message=s("Aucune échéance candidate à traiter.","No candidate period is due.");return}
    const r=await request("launch_simulate_period",{contract_id:c.id,period_id:due[0].id,confirmed:true});
    message=r.state==="simulated_paid"?s("Échéance simulée uniquement. Aucun débit Stripe ni droit PRO réel.",
     "Simulated period only. No Stripe charge or real PRO grant."):s("Échéance non confirmée.","Period not confirmed.");
   },box);
  }
 }
 return {clear(){generation++;account="";busy=false;state=null;message="";selectedCountry="FR";host.replaceChildren()},
  sync(){const id=getSession()?.user?.id;if(id===account)return;generation++;account=id||"";state=null;busy=false;message="";selectedCountry="FR";render()}};
}

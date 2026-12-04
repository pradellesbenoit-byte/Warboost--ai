// Preview only; existing identity, billing buttons and TEST protocol unchanged.
const titles={fr:"Version candidate de lancement",en:"Launch candidate",de:"Startkandidat",es:"Versión candidata",
 it:"Versione candidata",pt:"Versão candidata",nl:"Kandidaatversie",pl:"Wersja kandydująca",tr:"Lansman adayı",
 ru:"Кандидат запуска",uk:"Кандидат запуску",ar:"نسخة مرشحة",ja:"公開候補版",ko:"출시 후보",zh:"发布候选版本",
 vi:"Bản ứng viên",th:"รุ่นทดสอบ",id:"Kandidat peluncuran",cs:"Kandidát vydání",ro:"Versiune candidată",
 hu:"Kiadásjelölt",sv:"Lanseringskandidat",da:"Udgivelseskandidat"};
export function createLaunchCandidateUi({host,getSession,getLocale,request}){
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
  el("p",s("Candidat isolé : aucun paiement, droit PRO réel ou courriel. Documents français à approbation.",
   "Isolated candidate: no payment, real PRO grant or email. French documents await approval."));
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
   const box=el("section");const when=new Intl.DateTimeFormat(getLocale(),{dateStyle:"medium",timeStyle:"short"}).format(new Date(c.accepted_at));
   el("h4",s("Contrat candidat du ","Candidate contract: ")+when,box);
   button(s("Télécharger mon contrat PDF","Download my contract PDF"),()=>request("launch_pdf",{contract_id:c.id},"PDF"),box);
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

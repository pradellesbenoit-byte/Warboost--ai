// WarBoost customer subscription account. TEST operations remain explicitly isolated below.
const titles={fr:"Mon compte WarBoost",en:"My WarBoost account",de:"Mein WarBoost-Konto",es:"Mi cuenta WarBoost",
 it:"Il mio account WarBoost",pt:"A minha conta WarBoost",nl:"Mijn WarBoost-account",pl:"Moje konto WarBoost",tr:"WarBoost hesabım",
 ru:"Мой аккаунт WarBoost",uk:"Мій обліковий запис WarBoost",ar:"حساب WarBoost",ja:"WarBoost アカウント",ko:"내 WarBoost 계정",zh:"我的 WarBoost 账户",
 vi:"Tài khoản WarBoost",th:"บัญชี WarBoost",id:"Akun WarBoost",cs:"Můj účet WarBoost",ro:"Contul meu WarBoost",
 hu:"WarBoost-fiókom",sv:"Mitt WarBoost-konto",da:"Min WarBoost-konto"};
const panelCss=`
.wb-launch-candidate{--wb-ink:#eaf8fa;--wb-muted:#a9c3cb;--wb-night:#081b2b;--wb-deep:#0c2638;--wb-line:#244657;--wb-aqua:#5be2d2;--wb-aqua-ink:#073538;--wb-warm:#e9c985;box-sizing:border-box;min-width:0;padding:clamp(16px,4vw,25px);border:1px solid #1b4355;border-radius:24px;background:linear-gradient(150deg,#0e293a 0%,#091c2b 52%,#0b2434 100%);color:var(--wb-ink);line-height:1.5;position:relative;overflow:hidden}
.wb-launch-candidate *{box-sizing:border-box}.wb-launch-candidate:before{content:"";position:absolute;inset:0 0 auto;height:3px;background:linear-gradient(90deg,#5be2d2 0%,#3bb8ae 48%,transparent 100%);pointer-events:none}
.wb-launch-candidate h3,.wb-launch-candidate h4,.wb-launch-candidate p{position:relative;margin-top:0}
.wb-launch-candidate h3{font:750 clamp(23px,6vw,30px)/1.15 system-ui,sans-serif;letter-spacing:-.035em;margin:8px 0 5px}
.wb-launch-candidate h4{font-size:16px;margin:0 0 8px}
.wb-launch-candidate p{color:var(--wb-muted);margin:7px 0 12px;overflow-wrap:anywhere}
.wb-launch-candidate .wb-account-head{display:flex;gap:13px;align-items:center;margin-bottom:17px}
.wb-launch-candidate .wb-mark{width:112px;height:47px;flex:0 0 112px;border-radius:7px;object-fit:contain}
.wb-launch-candidate .wb-eyebrow{color:var(--wb-aqua);font-size:11px;font-weight:800;letter-spacing:.12em;text-transform:uppercase}
.wb-launch-candidate .wb-plan{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:14px;align-items:center;padding:18px 17px;margin:17px 0 12px;border:1px solid #2b5b68;border-radius:18px;background:linear-gradient(130deg,rgba(24,75,83,.58),rgba(11,36,52,.86))}
.wb-launch-candidate .wb-plan strong{display:block;font-size:18px;letter-spacing:-.02em}
.wb-launch-candidate .wb-price{font-size:23px;font-weight:800;white-space:nowrap;color:var(--wb-ink)}
.wb-launch-candidate .wb-price small{font-size:12px;color:var(--wb-muted);font-weight:600}
.wb-launch-candidate .wb-pill{display:inline-flex;align-items:center;gap:7px;width:max-content;max-width:100%;margin:6px 0;padding:5px 10px;border:1px solid #456273;border-radius:999px;color:#d5e6eb;background:#102b3b;font-size:12px;font-weight:750}
.wb-launch-candidate .wb-pill:before{content:"";width:7px;height:7px;flex:none;border-radius:50%;background:#a4bbc3}
.wb-launch-candidate .wb-pill[data-kind="active"]{border-color:#327568;color:#b9f5e6;background:#103a37}.wb-launch-candidate .wb-pill[data-kind="active"]:before{background:#5be2d2}
.wb-launch-candidate .wb-pill[data-kind="warning"]{border-color:#766341;color:#f4dca8;background:#302917}.wb-launch-candidate .wb-pill[data-kind="warning"]:before{background:#e9c985}
.wb-launch-candidate .wb-info{padding:12px 14px;border-left:2px solid #4fbcae;background:rgba(14,46,60,.66);border-radius:0 12px 12px 0;font-size:13px}
.wb-launch-candidate .wb-quiet{font-size:12px;color:#9eb9c3}
.wb-launch-candidate .wb-actions{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,210px),1fr));gap:8px;margin:14px 0}
.wb-launch-candidate .wb-launch-action{display:flex;align-items:center;justify-content:center;box-sizing:border-box;min-height:46px;width:100%;margin:0;padding:11px 14px;border:1px solid #355768;border-radius:12px;background:#102b3c;color:var(--wb-ink);font:650 14px/1.4 system-ui,sans-serif;text-align:center;white-space:normal;overflow-wrap:anywhere;cursor:pointer;transition:transform .16s ease,background .16s ease}
.wb-launch-candidate .wb-launch-action:hover:not(:disabled){background:#16384a;transform:translateY(-1px)}
.wb-launch-candidate .wb-launch-action.is-primary{background:var(--wb-aqua);color:var(--wb-aqua-ink);border-color:var(--wb-aqua)}
.wb-launch-candidate .wb-launch-action.is-sensitive{background:#39282e;color:#ffdee2;border-color:#9e6b76}
.wb-launch-candidate .wb-launch-action:disabled{opacity:.58;cursor:wait}
.wb-launch-candidate :is(button,input,select,a,summary):focus-visible{outline:3px solid #9df4e7;outline-offset:3px}
.wb-launch-candidate .wb-details{margin:10px 0;border:1px solid var(--wb-line);border-radius:15px;background:rgba(7,25,39,.52);overflow:hidden}
.wb-launch-candidate .wb-details>summary{display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:52px;padding:14px 15px;cursor:pointer;color:#e6f5f7;font-weight:700;list-style:none}
.wb-launch-candidate .wb-details>summary::-webkit-details-marker{display:none}
.wb-launch-candidate .wb-details>summary:after{content:"+";color:var(--wb-aqua);font-size:20px;font-weight:400}
.wb-launch-candidate .wb-details[open]>summary:after{content:"−"}
.wb-launch-candidate .wb-detail-body{padding:0 15px 15px}
.wb-launch-candidate .wb-detail-body>p:first-child{margin-top:2px}
.wb-launch-candidate .wb-doc-row{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:12px 0;border-top:1px solid rgba(113,157,171,.2)}
.wb-launch-candidate .wb-doc-row:first-child{border-top:0}
.wb-launch-candidate .wb-doc-row>div{min-width:0}.wb-launch-candidate .wb-doc-row strong{display:block;font-size:13px}.wb-launch-candidate .wb-doc-row small{display:block;color:var(--wb-muted);margin-top:3px}
.wb-launch-candidate .wb-doc-row .wb-launch-action{width:auto;min-width:110px;flex:none}
.wb-launch-candidate .wb-legal-links{display:flex;gap:7px 16px;flex-wrap:wrap;margin:15px 0 0;padding-top:12px;border-top:1px solid rgba(113,157,171,.22)}
.wb-launch-candidate .wb-legal-links a{padding:5px 0;color:#8fe8dc;text-decoration:underline;text-underline-offset:3px;font-size:12px}
.wb-launch-candidate .wb-support{margin-top:15px;color:var(--wb-muted);font-size:13px}
.wb-launch-candidate .wb-support a{color:#9cebe1;text-underline-offset:3px}
.wb-launch-candidate .wb-contract{margin:14px 0;padding:15px;border:1px solid #294957;border-radius:15px;background:rgba(13,39,55,.66)}
.wb-launch-candidate .wb-contract+.wb-contract{margin-top:10px}
.wb-launch-candidate .wb-subhead{font-size:11px;text-transform:uppercase;letter-spacing:.1em;font-weight:800;color:#89b6c0;margin:17px 0 8px}
.wb-launch-candidate .wb-field{display:grid;gap:6px;margin:10px 0;color:var(--wb-muted);font-size:13px}
.wb-launch-candidate select,.wb-launch-candidate input:not([type=checkbox]){box-sizing:border-box;max-width:100%;width:100%;min-height:46px;padding:10px 12px;background:#0a2233;color:var(--wb-ink);border:1px solid #355768;border-radius:10px;font:inherit}
.wb-launch-candidate input[type=checkbox]{width:21px;height:21px;accent-color:#5be2d2;flex:0 0 21px}
.wb-launch-candidate .wb-consent{display:flex;align-items:flex-start;gap:10px;padding:12px;margin:11px 0;border:1px solid #355768;border-radius:12px;color:var(--wb-muted);font-size:13px}
.wb-launch-candidate [role=status]{min-height:0;padding:10px 12px;border-left:3px solid #5be2d2;background:rgba(19,55,64,.6);border-radius:0 10px 10px 0;overflow-wrap:anywhere;color:#d5ebee}
.wb-launch-candidate [role=status]:empty{display:none}
.wb-launch-candidate .wb-test-note{padding:10px;border:1px dashed #756640;border-radius:10px;color:#d9c99f;font-size:12px}
.wb-launch-candidate .wb-period{padding:10px 0;border-top:1px solid rgba(113,157,171,.2)}
.wb-launch-candidate .wb-period:first-child{border-top:0}
.wb-launch-candidate .wb-period .wb-actions{margin:8px 0 0}
.wb-launch-candidate [aria-busy="true"]{cursor:progress}
@media(max-width:460px){.wb-launch-candidate{padding:16px;border-radius:19px}.wb-launch-candidate .wb-plan{grid-template-columns:1fr;gap:4px}.wb-launch-candidate .wb-price{font-size:21px}.wb-launch-candidate .wb-doc-row{align-items:flex-start;flex-direction:column}.wb-launch-candidate .wb-doc-row .wb-launch-action{width:100%}.wb-launch-candidate .wb-actions{grid-template-columns:1fr}}
@media(prefers-reduced-motion:reduce){.wb-launch-candidate *{scroll-behavior:auto!important;transition:none!important}}
`;
const refusals={
 COMMERCIAL_NOT_READY:["La configuration de lecture Stripe TEST est incomplète. Aucun paiement.","Stripe TEST read configuration is incomplete. No payment."],
 LAUNCH_LOCATION_AUDIT_REQUIRED:["Le correctif de journalisation territoriale doit être installé sur TEST. Aucune éligibilité confirmée.","The territory audit patch must be installed on TEST. Eligibility not confirmed."],
 TRUSTED_EDGE_LOCATION_REQUIRED:["Localisation réseau indisponible. Ouvrez le site TEST en ligne puis réessayez.","Network location unavailable. Open the TEST website online and retry."],
 SERVER_CUSTOMER_REQUIRED:["Aucun client Stripe TEST associé à ce compte.","No Stripe TEST customer is linked to this account."],
 SAVED_CARD_EVIDENCE_REQUIRED:["Aucune carte TEST par défaut. Vérifiez le portail Stripe TEST.","No default TEST card. Check the Stripe TEST portal."],
 LAUNCH_INVOICE_BUYER_INCOMPLETE:["Nom ou adresse de facturation incomplets sur le client et la carte Stripe TEST.","Billing name or address is incomplete on the Stripe TEST customer and card."],
 LAUNCH_BILLING_DETAILS_CONFLICT:["Les coordonnées du client Stripe et de la carte se contredisent. Corrigez-les avant de réessayer.","Stripe customer and card billing details conflict. Correct them before retrying."],
 LOCATION_EVIDENCE_CONFLICT:["Le pays choisi, le pays de facturation, la carte et le réseau ne concordent pas.","Selected, billing, card and network countries do not agree."],
 LOCATION_EVIDENCE_MISSING_OR_EXPIRED:["Les preuves sont absentes ou expirées. Relancez la vérification sans paiement.","Evidence is missing or expired. Check again without payment."],
 VAT_TERRITORY_REVIEW_REQUIRED:["Ce territoire ne peut pas être qualifié automatiquement. Vente bloquée, sans paiement.","This territory cannot be classified automatically. Sale blocked without payment."],
 GLOBAL_TURNOVER_BASELINE_REQUIRED:["Le relevé fiscal global doit être complet et à jour. Cette vérification ne renouvelle pas sa date.","The global turnover baseline must be complete and current. This check does not refresh its date."],
 FR_FRANCHISE_THRESHOLD_REVIEW:["Seuil de franchise française à vérifier. Aucun paiement.","French exemption threshold needs review. No payment."],
 EU_TERRITORIALITY_CONDITIONS_REQUIRED:["Les conditions de territorialité UE ne sont pas toutes établies.","EU territoriality conditions are not all established."],
 EU_DESTINATION_REGIME_REQUIRED:["Seuil UE ou régime à destination à examiner avant toute vente.","EU threshold or destination regime needs review before selling."],
 LAUNCH_BILLING_CHANGED_REVIEW_REQUIRED:["Les coordonnées ont changé pendant la vérification. Aucun nouveau paiement confirmé.","Billing details changed during verification. No new payment confirmed."],
 LAUNCH_RENEWAL_LOCATION_UNVERIFIED:["Le renouvellement exige une adresse de carte complète et des contrôles bancaires AVS réussis.","Renewal requires a complete card address and successful bank AVS checks."],
 LAUNCH_RENEWAL_TERRITORY_CHANGED:["L’adresse ou sa qualification territoriale a changé. Renouvellement bloqué.","The address or territorial classification changed. Renewal blocked."],
 LOCATION_CUSTOMER_OWNER_MISMATCH:["Le titulaire Stripe TEST ne correspond pas au compte connecté.","Stripe TEST ownership does not match the signed-in account."],
 LOCATION_PAYMENT_METHOD_OWNER_MISMATCH:["La carte n’est pas rattachée au client TEST attendu.","The card is not attached to the expected TEST customer."],
 LAUNCH_RECURRING_CONSENT_REQUIRED:["Le consentement aux paiements récurrents doit être confirmé avec son texte exact.","Recurring-payment consent must be confirmed with its exact text."],
 LAUNCH_CARD_CONSENT_REQUIRED:["Cochez l’autorisation de paiements récurrents avant de modifier la carte.","Check the recurring-payment authorization before changing the card."],
 LAUNCH_PAID_CONTRACT_REQUIRED:["La carte ne peut être modifiée que pour un abonnement payé et non remboursé.","The card can only be changed for a paid, non-refunded subscription."],
 LAUNCH_CONTRACT_STOPPED:["Abonnement arrêté : aucune carte ni échéance à mettre à jour.","Subscription stopped: no card or period to update."],
 LAUNCH_SETUP_CREATE_AMBIGUOUS_REVIEW_REQUIRED:["L’enregistrement précédent n’a pas été confirmé. Revue nécessaire, aucune nouvelle demande créée.","The previous setup was not confirmed. Review required; no new request created."],
 LAUNCH_SETUP_BINDING_MISMATCH:["La demande Stripe ne correspond pas à ce contrat. Carte inchangée.","The Stripe request does not match this contract. Card unchanged."],
 LAUNCH_CONTRACT_CARD_REQUIRED:["Aucune carte confirmée pour ce contrat. Enregistrez une carte depuis « Gérer mon moyen de paiement ».","No confirmed card for this contract. Save one from “Manage my payment method”."],
 LAUNCH_CARD_EVIDENCE_CHANGED_UPDATE_REQUIRED:["L’adresse de la carte a changé depuis sa validation. Mettez à jour la carte ; aucun débit effectué.","The card address changed since validation. Update the card; no charge made."],
 LAUNCH_PERIOD_NOT_DUE:["Aucune échéance n’est due : aucun débit avant la date prévue.","Nothing is due: no charge before the scheduled date."],
 LAUNCH_CARD_OPERATOR_REQUIRED:["La modification de carte n’est pas disponible pour ce compte.","Card update is not available for this account."]
};
const cardReasons={
 LAUNCH_CARD_BILLING_DETAILS_INCOMPLETE:["Nom ou adresse de facturation de la carte incomplets.","Card billing name or address is incomplete."],
 LAUNCH_CARD_AVS_NOT_PASSED:["La banque n’a pas confirmé l’adresse (contrôle AVS absent ou négatif).","The bank did not confirm the address (AVS check missing or failed)."],
 LAUNCH_CARD_COUNTRY_MISMATCH:["Le pays de la carte et celui de l’adresse ne concordent pas.","Card country and address country do not match."],
 LAUNCH_CARD_CONTRACT_COUNTRY_CHANGED:["Le pays de facturation diffère de celui du contrat.","Billing country differs from the contract country."],
 LAUNCH_CARD_TERRITORY_UNQUALIFIED:["Ce territoire ne peut pas être qualifié automatiquement.","This territory cannot be classified automatically."]
};
export function createLaunchCandidateUi({host,getSession,getLocale,request,authenticate,setupCard}){
 let account="",busy=false,state=null,cards=new Map(),message="",generation=0,selectedCountry="FR",expanded=new Map(),focusKey="";
 const doc=host.ownerDocument;
 const french=()=>String(getLocale()).startsWith("fr");
 const s=(fr,en)=>french()?fr:en;
 const refusal=code=>{const pair=refusals[code];return pair?s(...pair):s("Vérification non confirmée. Aucun paiement ni succès présumé.","Check not confirmed. No payment or success assumed.")};
 const validDate=value=>{if(!value)return null;const n=Date.parse(value);return Number.isFinite(n)?new Date(n):null};
 const fmt=value=>{const d=validDate(value);return d?new Intl.DateTimeFormat(getLocale(),{dateStyle:"medium",timeStyle:"short"}).format(d):""};
 function el(tag,text,parent=host){const n=doc.createElement(tag);if(text!==undefined&&text!==null)n.textContent=text;parent.append(n);return n}
 function actionRow(parent){return el("div","",parent)}
 function button(label,fn,parent=host,variant="secondary",key){
  const b=el("button",label,parent);b.type="button";b.className="wb-launch-action is-"+variant;b.disabled=busy;
  if(key)b.dataset.wbFocus=key;b.onclick=()=>run(fn);return b;
 }
 function detail(label,key,parent=host){
  const d=el("details","",parent);d.className="wb-details";d.dataset.wbDetail=key;
  const summary=el("summary",label,d);summary.dataset.wbFocus="summary:"+key;
  if(expanded.has(key))d.open=expanded.get(key);return d;
 }
 function remember(){
  host.querySelectorAll("details[data-wb-detail]").forEach(x=>expanded.set(x.dataset.wbDetail,x.open));
  const focused=doc.activeElement;if(focused&&host.contains(focused))focusKey=focused.dataset.wbFocus||"";
 }
 function restore(){
  if(focusKey){const target=[...host.querySelectorAll("[data-wb-focus]")].find(x=>x.dataset.wbFocus===focusKey);if(target)target.focus({preventScroll:true})}
 }
 async function run(fn){
  if(busy)return;remember();const mine=generation,owner=getSession()?.user?.id;busy=true;render();
  try{await fn()}catch(e){if(mine===generation)message=refusal(e?.code||e?.message)}
  finally{if(mine===generation&&owner===getSession()?.user?.id){busy=false;render()}}
 }
 const refresh=async()=>{const mine=generation;const x=await request("launch_status",{},"GET");if(mine===generation)state=x};
 const testAllowed=()=>state?.test===true&&state?.operator_tools_available===true;
 function legalLinks(parent){
  const nav=el("nav","",parent);nav.className="wb-legal-links";nav.setAttribute("aria-label",s("Informations légales","Legal information"));
  for(const [url,fr,en] of [["conditions-commerciales.html","Conditions de vente","Terms of sale"],
    ["mentions-commerciales.html","Mentions légales","Legal notice"],["confidentialite-commerciale.html","Confidentialité","Privacy"]]){
   const a=el("a",s(fr,en),nav);a.href="/"+url;a.target="_blank";a.rel="noopener";
  }
 }
 function contractState(c,periods,entitlement,globalRenewalsEnabled){
  const now=Date.now(),status=String(c.status||c.state||"").toLowerCase();
  const events=Array.isArray(c.events)?c.events:[];
  const eventKind=e=>String(e?.kind||"").toLowerCase();
  const withdrawalEvent=events.find(e=>eventKind(e).includes("withdraw"));
  const cancellationEvent=events.find(e=>eventKind(e).includes("cancel"));
  const refundEvent=events.find(e=>eventKind(e).includes("refund"));
  const actualStop=!!cancellationEvent||!!withdrawalEvent||!!refundEvent||
    ["canceled","cancelled","withdrawn","refunded"].includes(status);
  const globalRenewalsOff=globalRenewalsEnabled===false;
  const renewalProcessingOff=globalRenewalsOff||c.renewal_enabled===false||c.cancel_at_period_end===true||actualStop;
  const activePeriod=periods.filter(p=>p.state==="paid").find(p=>{
   const end=validDate(p.period_end),start=validDate(p.period_start);
   return end&&end.getTime()>now&&(!start||start.getTime()<=now);
  });
  const refunded=periods.some(p=>p.state==="refunded");
  const pending=periods.some(p=>["authentication_required","payment_failed","review_required","reserved"].includes(p.state));
  let label=s("Aucun abonnement actif","No active subscription"),kind="neutral";
  // Aggregate account entitlement must never activate a DIFFERENT contract.
  const entitlementActive=entitlement?.active===true&&!!activePeriod;
  if(activePeriod||entitlementActive){label=s("WarBoost PRO actif","WarBoost PRO active");kind="active"}
  else if(withdrawalEvent||status==="withdrawn")label=s("Contrat rétracté","Contract withdrawn");
  else if(actualStop)label=s("Renouvellement arrêté","Renewal stopped");
  else if(refunded){label=s("Remboursement enregistré","Refund recorded");kind="warning"}
  else if(["expired","ended"].includes(status))label=s("Abonnement terminé","Subscription ended");
  else if(pending){label=s("Paiement à vérifier","Payment needs review");kind="warning"}
  else if(periods.some(p=>p.state==="paid"))label=s("Aucun abonnement actif","No active subscription");
  const active=!!activePeriod||entitlementActive;
  const upcoming=periods.filter(p=>p.state==="due").map(p=>({p,d:validDate(p.due_at)}))
   .filter(x=>x.d&&x.d.getTime()>now).sort((a,b)=>a.d-b.d)[0]?.p||null;
  const currentPeriodEnd=validDate(activePeriod?.period_end)||validDate(entitlement?.current_period_end);
  const next=active&&!renewalProcessingOff?(upcoming?.due_at||currentPeriodEnd?.toISOString()||null):null;
  return {label,kind,active,renewalProcessingOff,globalRenewalsOff,actualStop,next,activePeriod,withdrawalEvent,cancellationEvent,refundEvent};
 }
 function invoiceDownloads(contract,periods,parent){
  for(const p of periods.filter(x=>x.state==="paid"||x.state==="refunded")){
   const period=el("div","",parent);period.className="wb-period";
   const status=p.state==="refunded"?s("Remboursement enregistré","Refund recorded"):s("Paiement confirmé","Payment confirmed");
   el("strong",status,period);
   if(validDate(p.period_start)||validDate(p.period_end)||validDate(p.due_at)){
    const dateLabel=[validDate(p.period_start)&&fmt(p.period_start),validDate(p.period_end)&&fmt(p.period_end)].filter(Boolean).join(" – ")||fmt(p.due_at);
    el("small",dateLabel,period).className="wb-quiet";
   }
   const row=actionRow(period);row.className="wb-actions";
   button(s("Télécharger la facture","Download invoice"),async()=>{
    await request("launch_invoice_pdf",{contract_id:contract.id,period_id:p.id},"PDF");
    message=s("Facture transmise au navigateur.","Invoice sent to your browser.");
   },row,"secondary",`invoice:${contract.id}:${p.id}`);
   if(p.state==="refunded")button(s("Télécharger l’avoir","Download credit note"),async()=>{
    await request("launch_invoice_pdf",{contract_id:contract.id,period_id:p.id,credit:"true"},"PDF");
    message=s("Avoir transmis au navigateur.","Credit note sent to your browser.");
   },row,"secondary",`credit:${contract.id}:${p.id}`);
  }
 }
 function render(){
  remember();host.replaceChildren();if(!account)return;
  host.className="panel wb-launch-candidate";host.setAttribute("aria-busy",String(busy));el("style",panelCss);
  const code=String(getLocale()).split("-")[0];
  const head=el("header","");head.className="wb-account-head";
  const mark=el("img","",head);mark.className="wb-mark";mark.src="/assets/warboost-document-mark.jpg";mark.alt=s("Emblème WarBoost","WarBoost emblem");
  const titleBox=el("div","",head);el("div","WarBoost · COMPTE",titleBox).className="wb-eyebrow";el("h3",titles[code]||titles.en,titleBox);
  const status=el("p",busy?s("Mise à jour…","Updating…"):message);status.setAttribute("role","status");status.setAttribute("aria-live","polite");
  if(!state){
   el("p",s("Votre espace abonnement et vos documents, au même endroit.","Your subscription and account documents, together."));
   button(s("Charger mon compte","Load my account"),refresh,host,"primary","load-account");
   legalLinks(host);restore();return;
  }
  if(!state.schema_ready){
   el("p",s("Votre espace abonnement n’est pas encore disponible. Aucun nouveau parcours n’a été activé.","Your subscription account is not available yet. No new flow has been activated."));
   button(s("Réessayer","Try again"),refresh,host,"primary","load-account");legalLinks(host);restore();return;
  }
  const contracts=Array.isArray(state.contracts)?state.contracts:[];
  const allPeriods=Array.isArray(state.periods)?state.periods:[];
  const derived=contracts.map(c=>({c,periods:allPeriods.filter(p=>p.contract_id===c.id)})).map(x=>({...x,view:contractState(x.c,x.periods,state.entitlement,state.renewals_enabled)}));
  const active=derived.find(x=>x.view.active);
  const main=active||derived[0];
  const plan=el("div","",host);plan.className="wb-plan";
  const planText=el("div","",plan);el("strong","WarBoost PRO",planText);
  const pill=el("span",main?main.view.label:s("Aucun abonnement actif","No active subscription"));pill.className="wb-pill";pill.dataset.kind=main?.view.kind||"neutral";planText.append(pill);
  if(main?.view.active&&main.view.renewalProcessingOff){
   const renewal=el("span",main.view.actualStop?s("Renouvellement arrêté","Renewal stopped"):
    s("Renouvellements TEST désactivés","TEST renewals disabled"),planText);renewal.className="wb-pill";renewal.dataset.kind="warning";
  }
  const price=el("div","",plan);price.className="wb-price";
  if(french()){price.textContent="4,99 €";el("small"," / mois",price)}
  else{price.textContent="€4.99";el("small"," / month",price)}
  el("p",s("Votre assistant d’alliance. Les scans restent gratuits.","Your alliance assistant. Scans stay free."),host);
  el("p",s("Statut de cet abonnement TEST uniquement. Vos droits PRO bêta et autres accès ne sont pas modifiés.",
   "Status of this TEST subscription only. Beta PRO rights and other access remain unchanged."),host).className="wb-quiet";
  if(main?.view.active){
   const date=main.view.next;
   el("p",date?s("Prochaine échéance : ","Next renewal: ")+fmt(date):
    main.view.actualStop?s("Le renouvellement a été arrêté pour ce contrat.","Renewal has been stopped for this contract."):
    main.view.renewalProcessingOff?s("Le traitement des renouvellements TEST est désactivé. Aucune prochaine date n’est annoncée.","TEST renewal processing is disabled. No next date is shown."):
    s("Aucune prochaine échéance confirmée pour le moment.","No next renewal date is currently confirmed."),host).className="wb-info";
  }else if(main){
   const cstatus=String(main.c.status||main.c.state||"").toLowerCase();
   if(["canceled","cancelled","expired","withdrawn","refunded"].includes(cstatus))
    el("p",s("Aucune prochaine échéance n’est prévue pour ce contrat.","No next renewal is scheduled for this contract."),host).className="wb-info";
   else if(main.periods.some(p=>p.state==="paid"))
    el("p",s("Un paiement antérieur existe, mais aucune période payée en cours n’a été confirmée.","A previous payment exists, but no current paid period has been confirmed."),host).className="wb-info";
  }else{
   el("p",s("Pas encore d’abonnement PRO associé à ce compte. Vos scans gratuits restent disponibles.","No PRO subscription is linked to this account yet. Your free scans remain available."),host).className="wb-info";
  }
  const actionsFor=(main,parent)=>{
   if(!main)return;
   const planActions=actionRow(parent);planActions.className="wb-actions";
   if(!main.view.actualStop){
    button(s("Résilier mon abonnement","Cancel my subscription"),async()=>{
     if(!doc.defaultView.confirm(s("Arrêter les prochaines échéances de cet abonnement ? L’accès reste déterminé par la période payée. Aucun remboursement n’est demandé.",
      "Stop future renewals for this subscription? Access remains based on the paid period. This does not request a refund.")))return;
     await request("launch_cancel",{contract_id:main.c.id,confirmed:true});
     message=s("Demande d’arrêt du renouvellement enregistrée.","Renewal cancellation request recorded.");await refresh();
    },planActions,"sensitive",`cancel:${main.c.id}`);
   }
   const accepted=validDate(main.c.accepted_at),within=accepted&&Date.now()>=accepted.getTime()&&Date.now()-accepted.getTime()<=14*86400000;
   const cstatus=String(main.c.status||main.c.state||"").toLowerCase();
   const withdrawalEvent=main.view.withdrawalEvent;
   if(within&&!withdrawalEvent&&cstatus!=="withdrawn"){
    button(s("Exercer mon droit de rétractation","Exercise my withdrawal right"),async()=>{
     if(!doc.defaultView.confirm(s("Confirmer votre demande distincte de rétractation dans le délai de 14 jours ? Cette demande n’exécute pas de remboursement fournisseur.",
      "Confirm your separate withdrawal request within the 14-day period? This request does not execute a provider refund.")))return;
     await request("launch_withdraw",{contract_id:main.c.id,confirmed:true});
     message=s("Demande de rétractation enregistrée. Aucun remboursement fournisseur n’a été exécuté.","Withdrawal request recorded. No provider refund was executed.");await refresh();
    },planActions,"sensitive",`withdraw:${main.c.id}`);
   }else if(withdrawalEvent||cstatus==="withdrawn"){
    const happened=fmt(withdrawalEvent?.created_at||withdrawalEvent?.occurred_at);
    el("p",happened?s("Rétractation déjà enregistrée le ","Withdrawal already recorded on ")+happened:
     s("Votre rétractation est déjà enregistrée.","Your withdrawal has already been recorded."),planActions).className="wb-quiet";
   }
   if(main.view.cancellationEvent){
    const happened=fmt(main.view.cancellationEvent.created_at||main.view.cancellationEvent.occurred_at);
    el("p",happened?s("Arrêt du renouvellement enregistré le ","Renewal cancellation recorded on ")+happened:
     s("L’arrêt du renouvellement est enregistré.","Renewal cancellation is recorded."),planActions).className="wb-quiet";
   }
  };
  actionsFor(main,host);
  const invoiceDetails=detail(s("Mes factures","My invoices"),"invoices",host);
  const invoiceBody=el("div","",invoiceDetails);invoiceBody.className="wb-detail-body";
  const invoicePeriods=derived.flatMap(({c,periods})=>periods.filter(p=>p.state==="paid"||p.state==="refunded").map(p=>({c,p})));
  if(invoicePeriods.length)for(const {c,periods} of derived){
   const eligible=periods.filter(p=>p.state==="paid"||p.state==="refunded");if(!eligible.length)continue;
   const block=el("div","",invoiceBody);block.className="wb-period";
   if(derived.length>1)el("strong",s("Abonnement du ","Subscription from ")+(fmt(c.accepted_at)||s("date inconnue","unknown date")),block);
   invoiceDownloads(c,eligible,block);
  }else el("p",s("Vos factures apparaîtront ici après confirmation d’un paiement.","Invoices will appear here after a payment is confirmed."),invoiceBody).className="wb-quiet";
  const docs=detail(s("Mes documents contractuels","My contract documents"),"documents",host);
  const docsBody=el("div","",docs);docsBody.className="wb-detail-body";
  if(contracts.length){
   for(const c of contracts){
    const row=el("div","",docsBody);row.className="wb-doc-row";
    const text=el("div","",row);el("strong",s("Contrat WarBoost","WarBoost contract"),text);
    el("small",(validDate(c.accepted_at)?s("Accepté le ","Accepted ")+fmt(c.accepted_at):s("Date d’acceptation indisponible","Acceptance date unavailable")),text);
    button(s("Télécharger le PDF","Download PDF"),()=>request("launch_pdf",{contract_id:c.id},"PDF"),row,"secondary",`contract-pdf:${c.id}`);
    if(c.id!==main?.c.id)actionsFor(derived.find(x=>x.c.id===c.id),docsBody);
   }
  }else el("p",s("Aucun document contractuel associé à ce compte pour le moment.","No contract documents are linked to this account yet."),docsBody).className="wb-quiet";
  const payment=detail(s("Gérer mon moyen de paiement","Manage my payment method"),"payment",host);
  const paymentBody=el("div","",payment);paymentBody.className="wb-detail-body";
  if(state.card_update_available&&main&&setupCard)cardPanel(main.c,paymentBody);
  else el("p",s("La gestion de carte n’est pas disponible dans cet espace : aucune fonction de mise à jour du moyen de paiement n’est proposée ici. Le portail Stripe historique ne gère pas cet abonnement WarBoost.",
   "Card management is not available in this account: there is no payment-method update feature here. The legacy Stripe portal does not manage this WarBoost subscription."),paymentBody);
  const support=detail(s("Contacter le support","Contact support"),"support",host);
  const supportBody=el("div","",support);supportBody.className="wb-detail-body";
  el("p",s("Une question sur votre abonnement ou vos documents ? Écrivez-nous.","Questions about your subscription or documents? Get in touch."),supportBody);
  const email=el("a","support@warboost.fr",supportBody);email.href="mailto:support@warboost.fr";
  if(testAllowed())renderTestTools(host,derived);
  legalLinks(host);
  const footer=el("p",s("Prix : 4,99 € par mois. Les scans restent gratuits.","Price: €4.99 per month. Scans remain free."),host);footer.className="wb-support";
  restore();
 }
 function cardPanel(c,body){
  const info=cards.get(c.id);
  el("p",info?.state==="active"?s("Carte enregistrée pour cet abonnement : ","Card saved for this subscription: ")+
   [info.brand,info.last4?"•••• "+info.last4:null,info.exp_month&&info.exp_year?String(info.exp_month).padStart(2,"0")+"/"+info.exp_year:null].filter(Boolean).join(" · "):
   info?s("Aucune carte confirmée pour cet abonnement.","No confirmed card for this subscription."):
   s("Consultez la carte utilisée pour les prochaines échéances.","View the card used for upcoming periods."),body);
  if(info?.setup_pending)el("p",s("Une mise à jour précédente attend une preuve suffisante ; la carte confirmée reste inchangée.","A previous update is awaiting sufficient evidence; the confirmed card is unchanged."),body).className="wb-quiet";
  const row=actionRow(body);row.className="wb-actions";
  button(s("Afficher l’état de la carte","Show card status"),async()=>{
   cards.set(c.id,await request("launch_card_status",{contract_id:c.id},"GET"));message="";
  },row,"secondary",`card-status:${c.id}`);
  const consentText=state.recurring_consent?.text||"";
  const consent=el("label","",body);consent.className="wb-consent";const box=el("input","",consent);box.type="checkbox";box.disabled=busy||!consentText;
  consent.append(doc.createTextNode(consentText));
  el("p",s("Modifier la carte ne déclenche aucun paiement. Les données de carte sont saisies chez Stripe et ne transitent pas par WarBoost.",
   "Changing the card makes no payment. Card details are entered with Stripe and never pass through WarBoost."),body).className="wb-quiet";
  button(s("Modifier ma carte","Change my card"),async()=>{
   if(!box.checked){message=refusal("LAUNCH_CARD_CONSENT_REQUIRED");return}
   const input={contract_id:c.id,confirmed:true,recurring_consent:true,consent_sha:state.recurring_consent.sha256};
   let r=await request("launch_card_start",input);
   if(r.state==="setup_ready"){
    const done=await setupCard({publishable_key:r.publishable_key,client_secret:r.client_secret,locale:getLocale()});
    if(done!=="succeeded"){message=done==="canceled"?s("Modification annulée. Carte inchangée.","Update canceled. Card unchanged."):
     s("La banque n’a pas confirmé la carte. Carte inchangée, aucun débit.","The bank did not confirm the card. Card unchanged, no charge.");return}
    r=await request("launch_card_finish",{contract_id:c.id,confirmed:true});
   }
   cards.set(c.id,await request("launch_card_status",{contract_id:c.id},"GET"));
   message=r.state==="active"?s("Nouvelle carte confirmée pour les prochaines échéances. Aucun paiement effectué.","New card confirmed for upcoming periods. No payment made."):
    r.state==="evidence_pending"?(cardReasons[r.reason]?s(...cardReasons[r.reason]):refusal(r.reason))+" "+s("Carte précédente conservée, aucun débit.","Previous card kept, no charge."):
    r.state==="authentication_required"?s("Authentification bancaire non terminée. Carte inchangée.","Bank authentication not completed. Card unchanged."):
    s("Carte non confirmée. Aucun changement ni paiement.","Card not confirmed. No change or payment.");
  },row,"primary",`card-change:${c.id}`);
 }
 function renderTestTools(parent,derived){
  const tools=detail(s("Outils TEST","TEST tools"),"test-tools",parent);
  const body=el("div","",tools);body.className="wb-detail-body";
  el("p",s("Environnement TEST isolé, réservé à l’opérateur. Les nouvelles souscriptions et échéances personnalisées sont désactivées ; les abonnements PRO passent par Stripe Managed Payments Checkout. Aucune vente LIVE.",
   "Isolated TEST environment, operator only. New subscriptions and custom billing periods are disabled; PRO subscriptions use Stripe Managed Payments Checkout. No LIVE sales."),body).className="wb-test-note";
  if(state.managed_payments_required===true){
   el("p",s("Les anciens contrats et reçus restent consultables ci-dessous. Stripe/Link gère les paiements, factures, renouvellements et moyens de paiement des nouvelles souscriptions.",
    "Historical contracts and receipts remain available below. Stripe/Link manages payments, invoices, renewals and payment methods for new subscriptions."),body).className="wb-info";
  }else{
  const countryLabel=el("label",s("Pays déclaré (étude uniquement)","Declared country (study only)"),body);countryLabel.className="wb-field";
  const country=el("select","",countryLabel);country.setAttribute("aria-label",s("Pays déclaré — pas une preuve fiscale","Declared country — not tax evidence"));country.disabled=busy;
  const dn=new Intl.DisplayNames([getLocale()],{type:"region"});
  for(const c of ["AT","BE","BG","CY","CZ","DE","DK","EE","ES","FI","FR","GR","HR","HU","IE","IT","LT","LU","LV","MT","NL","PL","PT","RO","SE","SI","SK","GB","CA","AU","US"].sort((a,b)=>dn.of(a).localeCompare(dn.of(b),getLocale()))){const o=el("option",dn.of(c),country);o.value=c}
  country.value=selectedCountry;country.onchange=()=>{selectedCountry=country.value};
  el("p",s("La liste d’étude n’indique pas les pays autorisés à acheter.","The study list does not indicate countries enabled for purchase."),body).className="wb-quiet";
  const noPayment=el("p",s("Vérification en lecture seule : aucune autorisation ni aucun débit. Aucun paiement n’est effectué.","Read-only check: no authorization or charge. No payment is made."),body);noPayment.className="wb-quiet";
  button(s("Vérifier l’éligibilité sans paiement","Check eligibility without payment"),async()=>{
   if(!doc.defaultView.confirm(s("Relire les preuves TEST et journaliser la vérification, sans paiement ?","Read TEST evidence and record the check, without payment?")))return;
   const r=await request("launch_preflight",{country:country.value,refresh_location:true});
   message=r.eligible?s("Vérification TEST réussie pour les données contrôlées. Aucun paiement ni accès PRO activé.","TEST check passed for reviewed data. No payment or PRO access enabled."):refusal(r.reason);
  },body,"primary","test-eligibility");
  const consent=el("label","",body);consent.className="wb-consent";const checkbox=el("input","",consent);checkbox.type="checkbox";checkbox.disabled=busy;
  consent.append(doc.createTextNode(s("J’ai lu les documents français ; je confirme l’archivage candidat uniquement, sans commande payante.","I read the French documents; I confirm candidate archiving only, with no paid order.")));
  button(s("Archiver cette version candidate","Archive this candidate version"),async()=>{
   if(!checkbox.checked){message=s("Cochez la confirmation explicite avant l’archivage.","Check the explicit confirmation before archiving.");return}
   if(!doc.defaultView.confirm(s("Archiver les informations candidat ? Aucun paiement ne sera effectué.","Archive candidate information? No payment will be made.")))return;
   await request("launch_accept",{country:country.value,confirmed:true,candidate_only:true,
    request_id:crypto.randomUUID(),version:state.terms.version,sha256:state.terms.sha256});
   await refresh();message=s("Version candidate archivée. Aucun paiement.","Candidate archived. No payment.");
  },body,"secondary","test-archive");
  }
  for(const {c,periods} of derived){
   const group=el("section","",body);group.className="wb-contract";
   el("h4",s("Contrat TEST · ","TEST contract · ")+(fmt(c.accepted_at)||s("date inconnue","unknown date")),group);
   const p=periods.find(x=>["authentication_required","payment_failed","review_required","reserved"].includes(x.state));
   if(p)el("p",s("Échéance non confirmée. Aucun paiement supplémentaire n’est supposé.","Period not confirmed. No additional payment is assumed."),group);
   const receiptRow=actionRow(group);receiptRow.className="wb-actions";
   button(s("Télécharger le reçu d’événements","Download event receipt"),async()=>{
    const receipt=await request("launch_receipt",{contract_id:c.id},"GET");
    const url=URL.createObjectURL(new Blob([JSON.stringify(receipt,null,2)],{type:"application/json"}));
    const a=doc.createElement("a");a.href=url;a.download="warboost-recu-candidat.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
   },receiptRow,"secondary",`test-receipt:${c.id}`);
   if(state.sandbox_payment_available){
    const payments=actionRow(group);payments.className="wb-actions";
    button(s("Autoriser un paiement TEST · 4,99 €","Authorize TEST payment · €4.99"),async()=>{
     if(!state.recurring_consent?.sha256||!doc.defaultView.confirm(s("Autoriser explicitement 4,99 € en sandbox Stripe ? Aucun paiement LIVE.\n\n",
      "Explicitly authorize €4.99 in Stripe sandbox? No LIVE payment.\n\n")+state.recurring_consent.text))return;
     const {periods:current}=await request("launch_periods",{contract_id:c.id},"GET");
     const due=current.find(x=>!["paid","refunded","simulated_paid","canceled"].includes(x.state)&&Date.parse(x.due_at)<=Date.now());
     if(!due){message=s("Aucune échéance à payer.","No period to pay.");return}
     const input={contract_id:c.id,period_id:due.id,confirmed:true,recurring_consent:true,
      recurring_consent_sha:state.recurring_consent.sha256,retry:true,recover:true};
     let r=await request("launch_pay",input);
     if(r.state==="authentication_required"&&r.client_secret){await authenticate(r.client_secret);r=await request("launch_pay",input)}
     await refresh();
     message=r.state==="paid"?s("Paiement Stripe TEST vérifié.","Stripe TEST payment verified."):
      s("Paiement non confirmé. Authentification ou revue requise ; aucun nouveau paiement supposé.","Payment not confirmed. Authentication or review required; no new payment assumed.");
    },payments,"primary",`test-pay:${c.id}`);
    button(s("Vérifier et télécharger la facture TEST","Verify and download TEST invoice"),async()=>{
     const {periods:current}=await request("launch_periods",{contract_id:c.id},"GET");
     const paid=current.filter(x=>["paid","refunded"].includes(x.state));
     if(!paid.length){message=s("Aucune période payée ou remboursée à facturer.","No paid or refunded period to invoice.");return}
     for(const period of paid){
      await request("launch_invoice_pdf",{contract_id:c.id,period_id:period.id},"PDF");
      if(period.state==="refunded")await request("launch_invoice_pdf",{contract_id:c.id,period_id:period.id,credit:"true"},"PDF");
     }
     message=s("Facture(s) WarBoost TEST transmise(s) au navigateur. Ce ne sont pas des factures Stripe.","WarBoost TEST invoice(s) sent to browser. These are not Stripe invoices.");
    },payments,"secondary",`test-invoice:${c.id}`);
   }
   button(s("Vérifier un remboursement lié","Verify a linked refund"),async()=>{
    if(!doc.defaultView.confirm(s("Vérifier les preuves de remboursement TEST existantes et actualiser leur journal, sans effectuer de remboursement ?",
     "Check existing TEST refund evidence and update its record without issuing a refund?")))return;
    const r=await request("launch_verify_refund",{contract_id:c.id});
    message=r.verified?s("Remboursement Stripe TEST vérifié. Aucune nouvelle opération.","Stripe TEST refund verified. No new operation."):
     s("Aucun remboursement fournisseur confirmé pour ce contrat TEST.","No provider refund confirmed for this TEST contract.");
   },group,"secondary",`test-refund-check:${c.id}`);
   button(s("Vérifier le paiement TEST","Verify TEST payment"),async()=>{
    if(!doc.defaultView.confirm(s("Relire les paiements TEST déjà liés et synchroniser leur preuve, sans nouveau débit ?",
     "Read already-linked TEST payments and synchronize their evidence without a new charge?")))return;
    const {periods:current}=await request("launch_periods",{contract_id:c.id},"GET");
    const candidates=current.filter(p=>["paid","refunded","reserved","authentication_required","review_required","payment_failed"].includes(p.state));
    if(!candidates.length){message=s("Aucun paiement lié à vérifier.","No linked payment to verify.");return}
    let verified=false;
    for(const p of candidates){
     const r=await request("launch_reconcile",{contract_id:c.id,period_id:p.id});
     verified=verified||r.provider_verified===true;
    }
    await refresh();message=verified?s("Preuve Stripe TEST synchronisée. Aucun nouveau débit.",
     "Stripe TEST evidence synchronized. No new charge."):s("Aucune nouvelle confirmation fournisseur. Aucun débit effectué.",
     "No new provider confirmation. No charge made.");
   },group,"secondary",`test-payment-check:${c.id}`);
   button(s("Capturer les notifications sans envoyer","Capture notifications without sending"),async()=>{
    if(!doc.defaultView.confirm(s("Capturer les notifications de ce contrat TEST ? Cela écrit un état de capture mais n’envoie aucun courriel.",
     "Capture notifications for this TEST contract? This writes capture state but sends no email.")))return;
    const r=await request("launch_capture_mail",{contract_id:c.id,confirmed:true});
    message=r.review_required?s("Résultat indéterminé : revue manuelle requise, pas de renvoi automatique.","Indeterminate result: manual review required, no automatic resend."):
     s("Capture traitée. Aucun courriel envoyé ni reçu n’est confirmé.","Capture processed. No email sent or received is confirmed.");
   },group,"secondary",`test-capture:${c.id}`);
   if(state.mail_mode&&state.mail_mode!=="capture")button(s("Envoyer une notification TEST autorisée","Send one authorized TEST notification"),async()=>{
    if(!doc.defaultView.confirm(s("Envoyer un seul message TEST via le transport serveur autorisé ?","Send one TEST message through the authorized server transport?")))return;
    const r=await request("launch_send_mail",{contract_id:c.id,confirmed:true});
    message=r.smtp_accepted?s("Accepté par SMTP. Réception non prouvée.","Accepted by SMTP. Receipt not proven."):
     s("Aucun envoi confirmé ; consulter l’état avant toute reprise.","No sending confirmed; review status before retrying.");
   },group,"secondary",`test-send-mail:${c.id}`);
   const recovery=detail(s("Reprise TEST encadrée","Controlled TEST recovery"),`recovery:${c.id}`,group);
   const recoveryBody=el("div","",recovery);recoveryBody.className="wb-detail-body";
   el("p",s("Uniquement si le serveur n’a pas reçu la création Stripe. Utilisez l’identifiant du paiement déjà créé, jamais une clé ni un jeton. Une opération occupée reste verrouillée cinq minutes.",
    "Only if the server lost Stripe's creation response. Use the already-created payment identifier, never a key or token. A busy operation stays locked for five minutes."),recoveryBody);
   const input=el("input","",recoveryBody);input.placeholder="pi_…";input.setAttribute("aria-label",s("Identifiant du paiement TEST existant","Existing TEST payment identifier"));
   button(s("Reprendre le paiement TEST existant · 4,99 €","Resume existing TEST payment · €4.99"),async()=>{
    if(!/^pi_[A-Za-z0-9]+$/.test(input.value)){message=s("Saisissez un identifiant de paiement TEST existant valide.","Enter a valid existing TEST payment identifier.");return}
    if(!doc.defaultView.confirm(s("Autoriser au maximum 4,99 € sur ce paiement Stripe TEST existant après vérification ? Aucun nouvel objet paiement. S’il est déjà payé, aucun nouveau débit.",
     "Authorize up to €4.99 on this verified existing Stripe TEST payment? No new payment object. If already paid, no new charge.")))return;
    const {periods:current}=await request("launch_periods",{contract_id:c.id},"GET");
    const reserved=current.find(x=>["reserved","review_required","authentication_required"].includes(x.state));
    if(!reserved){message=s("Aucune reprise disponible.","No recovery available.");return}
    const r=await request("launch_pay",{contract_id:c.id,period_id:reserved.id,confirmed:true,recover:true,
     recurring_consent:true,recurring_consent_sha:state.recurring_consent?.sha256,bind_intent:input.value});
    message=r.state==="paid"?s("Paiement TEST vérifié.","TEST payment verified."):
     s("Aucun paiement confirmé. Reprenez la vérification depuis le panneau.","No payment confirmed. Resume checking from the panel.");
   },recoveryBody,"secondary",`test-resume:${c.id}`);
   button(s("Simuler une échéance sans débit","Simulate a period without charging"),async()=>{
    if(!doc.defaultView.confirm(s("Simuler 4,99 € sur des données fictives uniquement ? Aucun appel financier Stripe ne doit être effectué.",
     "Simulate €4.99 on fictional data only? No financial Stripe call should be made.")))return;
    const {periods:current}=await request("launch_periods",{contract_id:c.id},"GET");
    const due=current.filter(x=>x.state==="due"&&Date.parse(x.due_at)<=Date.now());
    if(!due.length){message=s("Aucune échéance candidate à traiter.","No candidate period is due.");return}
    const r=await request("launch_simulate_period",{contract_id:c.id,period_id:due[0].id,confirmed:true});
    message=r.state==="simulated_paid"?s("Échéance simulée uniquement. Aucun débit Stripe ni droit PRO réel.","Simulated period only. No Stripe charge or real PRO grant."):
     s("Échéance non confirmée.","Period not confirmed.");
   },group,"secondary",`test-simulate:${c.id}`);
  }
 }
 return {clear(){generation++;account="";busy=false;state=null;cards.clear();message="";selectedCountry="FR";expanded.clear();focusKey="";host.replaceChildren()},
  sync(){const id=getSession()?.user?.id;if(id===account)return;generation++;account=id||"";state=null;cards.clear();busy=false;message="";selectedCountry="FR";expanded.clear();focusKey="";render()}};
}

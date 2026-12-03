// Browser UI test fixture ONLY. No /api routes, database, authentication bypass,
// payment provider, credentials or production app entry point.
import http from "node:http";
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {acceptedContractPdf} from "../lib/test-contract-pdf.js";
if(process.env.WARBOOST_UI_FIXTURE!=="1")throw new Error("EXPLICIT_UI_FIXTURE_FLAG_REQUIRED");
const fixtureText="NON CONTRACTUEL / TEST — DOCUMENT SYNTHÉTIQUE POUR ESSAI DU PANNEAU. Aucun contrat réel. ".repeat(4);
const fixturePdf=await acceptedContractPdf({contract:{terms_content:fixtureText,
  terms_sha256:createHash("sha256").update(fixtureText).digest("hex"),
  terms_version:"fixture-v1",locale:"fr",accepted_at:"2026-12-02T10:00:00Z"}});
const html=`<!doctype html><html lang="fr"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>WarBoost — fixture UI synthétique</title>
<style>body{background:#101c30;color:#e6edf8;font:16px system-ui;margin:16px;max-width:700px}
button,select{font:inherit;padding:10px;max-width:100%;margin:4px;color:inherit;background:#243957;border:1px solid #6b8cac;border-radius:6px}
button:disabled{opacity:.5}.notice{padding:10px;background:#22364d}input{margin:10px}pre{font-size:12px}</style>
<h1>Fixture UI — API simulée</h1><p>Aucun compte réel, aucune connexion Stripe ni donnée privée.</p>
<button id="logout">Simuler déconnexion</button><button id="login">Simuler connexion</button>
<button id="fail">Simuler erreur réseau suivante</button>
<label>Langue de la fixture <select id="locale"><option>fr</option><option>en-GB</option><option>ja</option><option>zh</option><option>ar</option><option>de</option></select></label>
<label id="countriesLabel"></label><select id="countries"></select><p id="countryNote"></p><main id="host"></main>
<script type="module">
import {createTestContractUi} from "/lib/test-contract-ui.js";
import {billingCountryOptions,BILLING_COUNTRY_COPY} from "/lib/billing-country-labels.js";
const params=new URLSearchParams(location.search),saved=params.get("state")==="saved";
let language=params.get("lang")||"fr";
let session={user:{id:"fixture-owner"},access_token:"synthetic-not-a-token"},failure=false,accepted=saved,paid=saved,withdrawn=saved;
const id="10000000-0000-4000-8000-000000000001",event="20000000-0000-4000-8000-000000000001";
const offer={version:"fixture-v1",locale:"fr",sha256:"0".repeat(64),content:"NON CONTRACTUEL / TEST — DOCUMENT SYNTHÉTIQUE POUR ESSAI DU PANNEAU. Aucun contrat réel. ".repeat(4)};
const calls=[];window.fixtureCalls=calls;
const controller=createTestContractUi({host:document.querySelector("#host"),getSession:()=>session,getLocale:()=>language,
onManageBilling:()=>{document.title="Portail TEST simulé"},onStartPayment:()=>{document.title="Paiement TEST simulé"},
request:async(action,body,options)=>{
  calls.push(action);
  await new Promise(r=>setTimeout(r,Number(params.get("delay"))||80));
  if(failure){failure=false;throw new Error("TEST_NETWORK_FAILURE")}
  if(options?.binary){
    if(action==="contract_test_invoice_pdf"&&params.get("invoice")==="fail")throw new Error("TEST_PDF_DOWNLOAD_FAILED");
    return (await fetch("/fixture-document.pdf")).blob();
  }
  if(action==="contract_test_invoice_link")return {url:"https://invoice.stripe.com/i/acct_fixture/test_fixture"};
  if(action==="contract_test_execute_withdrawal")return {state:"pending",refunded:false,cancellation_verified:true};
  if(action==="contract_test_operations")return {schema_ready:true,withdrawal_execution_available:params.get("operator")==="1",
    mail_schema_ready:true,mail_capability:{send_available:params.get("mail")==="1"},mail:[],
    operation:params.get("settled")==="1"?
      {state:"completed",refunded:true,cancellation_verified:true,refund_source:"external"}:
      {state:"pending",refunded:false,cancellation_verified:false}};
  if(action==="contract_test_initialize")return {ok:true,test:true,offer,contracts:accepted?[{id,accepted_at:"2026-12-02T10:00:00Z",terms_version:offer.version}]:[],capabilities:{email:false,automatic_refund:false}};
  if(action==="contract_test_accept"){accepted=true;return {ok:true,test:true,contract_id:id,accepted_at:"2026-12-02T10:00:00Z"}}
  if(action==="contract_test_document")return {ok:true,test:true,contract:{id,terms_content:offer.content,terms_version:offer.version,accepted_at:"2026-12-02T10:00:00Z"},
    events:[...(paid?[{id:event,kind:"order",created_at:"2026-12-02T10:01:00Z",payload:{amount_paid:499,currency:"eur"}}]:[]),
      ...(withdrawn?[{id:"40000000-0000-4000-8000-000000000001",kind:"withdrawal",created_at:"2026-12-02T10:02:00Z",payload:{refund_status:"pending_manual_test_review",cancellation_status:"not_executed",email_sent:false}}]:[])],
    email_sent:false,medium:"authenticated_download"};
  if(action==="contract_test_sync_order"){paid=true;return {ok:true,test:true,order:{id:event,kind:"order",created_at:"2026-12-02T10:01:00Z",payload:{total:499,currency:"eur"}},delivery_confirmed:false}}
  if(action==="contract_test_withdraw_preview")return {ok:true,test:true,confirmation_token:"30000000-0000-4000-8000-000000000001",expires_at:new Date(Date.now()+900000).toISOString()};
  if(action==="contract_test_withdraw"){withdrawn=true;return {ok:true,test:true,recorded:true,refunded:false,email_sent:false,receipt:{id:event,created_at:"2026-12-02T10:02:00Z",payload:{refund_status:"pending_manual_test_review",cancellation_status:"not_executed"}}}}
  if(action==="contract_test_ack")return {ok:true,test:true,user_acknowledged:true,email_sent:false,legal_medium_qualification:"not_certified"};
  if(action==="contract_test_invoice_parameters")throw new Error("TEST_COUNTRY_EVIDENCE_REQUIRED");
  throw new Error("FIXTURE_UNKNOWN_ACTION");
}});
document.querySelector("#logout").onclick=()=>{session=null;controller.sync({mode:"test"})};
document.querySelector("#login").onclick=()=>{session={user:{id:"fixture-owner"},access_token:"synthetic-not-a-token"};controller.sync({mode:"test"})};
document.querySelector("#fail").onclick=()=>{failure=true};
function renderCountries(){
  const copy=BILLING_COUNTRY_COPY[language]||BILLING_COUNTRY_COPY.fr;
  document.querySelector("#countriesLabel").textContent=copy[0];
  document.querySelector("#countryNote").textContent=copy[1];
  document.querySelector("#countries").replaceChildren(...billingCountryOptions(["DE","FR","GB","US"],language).map(item=>{const option=document.createElement("option");option.value=item.value;option.textContent=item.label;return option}));
}
document.querySelector("#locale").value=language;
document.querySelector("#locale").onchange=e=>{language=e.target.value;controller.sync({mode:"test"});renderCountries()};
renderCountries();
controller.sync({mode:"test"});
if(params.get("open")==="1")document.querySelector(".wct-opener").click();
</script></html>`;
http.createServer(async(req,res)=>{
  res.setHeader("Cache-Control","no-store");
  const path=new URL(req.url,"http://fixture.invalid").pathname;
  if(path==="/favicon.ico"){res.statusCode=204;res.end();return}
  if(path==="/"){res.setHeader("Content-Type","text/html;charset=utf-8");res.end(html);return}
  if(path==="/fixture-document.pdf"){res.setHeader("Content-Type","application/pdf");res.end(fixturePdf);return}
  const modules=["test-contract-ui.js","test-contract-copy.js","test-contract-style.js","billing-country-labels.js","test-contract-operation-copy.js","test-mail-copy.js"];
  if(modules.some(name=>path==="/lib/"+name)){
    res.setHeader("Content-Type","text/javascript;charset=utf-8");
    res.end(await readFile(new URL(".."+path,import.meta.url)));return;
  }
  res.statusCode=404;res.end("Fixture only");
}).listen(Number(process.env.PORT)||5000,"0.0.0.0",()=>console.log("Synthetic contract UI fixture ready; no API/payment route"));

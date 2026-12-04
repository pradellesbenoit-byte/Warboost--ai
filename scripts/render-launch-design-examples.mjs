// Local examples only: all financial/person fixtures fictitious, no provider.
import {readFile,writeFile,mkdir} from "node:fs/promises";
import {launchInvoicePdf,launchInvoiceIssuer} from "../lib/launch-invoice.js";
import {launchContractPdf} from "../lib/launch-contract-pdf.js";
import {designFixture} from "./fixtures/launch-design.mjs";
const out="generated-artifacts/commercial-design";await mkdir(out,{recursive:true});
globalThis.fetch=()=>{throw Error("EXTERNAL_NETWORK_FORBIDDEN")};
const f=designFixture();
await writeFile(`${out}/facture-test.pdf`,await launchInvoicePdf(f.invoice,f));
await writeFile(`${out}/avoir-test.pdf`,await launchInvoicePdf(f.credit,f));
await writeFile(`${out}/contrat-test.pdf`,await launchContractPdf(f));
const mark="data:image/jpeg;base64,"+(await readFile("assets/warboost-document-mark.jpg")).toString("base64");
const issuer=await launchInvoiceIssuer(),identity=issuer.split("Responsable de publication :")[0].trim(),
 address=issuer.match(/Adresse professionnelle déjà autorisée\s*:\s*([\s\S]*?)(?=\s*Contact professionnel)/)?.[1];
if(!identity||!address)throw Error("VERIFIED_PROFESSIONAL_SOURCE_REQUIRED");
const escape=s=>s.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;");
const draft=await readFile("docs/commercial-review/future/DOCUMENTS_FUTURS_FR.html","utf8");
await writeFile(`${out}/documents-futurs-a-approuver.html`,draft
 .replace("{{WORDMARK_DATA_URI}}",mark)
 .replace("{{VERIFIED_ISSUER_BLOCK}}",`<p>${escape(identity)}<br>${escape(address)}</p>`));
const state={test:true,schema_ready:true,operator_tools_available:true,sandbox_payment_available:false,
 renewals_enabled:false,mail_mode:"capture",entitlement:{active:true,current_period_end:f.invoice.document.period_end},
 terms:{version:"V3-FIXTURE-FICTIVE",sha256:f.contract.terms_sha256},contracts:[{...f.contract,renewal_enabled:false,events:[]}],
 periods:[{id:"period_fixture",contract_id:f.contract.id,state:"paid",period_start:f.invoice.document.period_start,
 period_end:f.invoice.document.period_end,due_at:f.invoice.document.period_start}]};
// Open using the temporary static preview server, not as a customer account.
await writeFile(`${out}/preview.html`,`<!doctype html><html lang="fr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Aperçu fictif local WarBoost TEST</title><link rel="stylesheet" href="/styles.css"><style>body{margin:0;background:#07131f}.app{max-width:560px}aside{padding:12px;border:1px dashed #ddc585;border-radius:12px;margin:14px 0;color:#f3d993;font:13px/1.5 system-ui}</style>
<main class="app"><aside>APERÇU LOCAL FICTIF — aucune session, aucun fournisseur, aucune opération.</aside><div id="host"></div></main>
<script type="module">
import {createLaunchCandidateUi} from "/lib/launch-candidate-ui.js";
const state=${JSON.stringify(state).replace(/</g,"\\u003c")};
const mode=new URLSearchParams(location.search);
if(mode.has("expired")){state.entitlement.active=false;state.periods[0].period_end="2020-01-01";state.periods[0].period_start="2019-12-01";state.contracts[0].accepted_at="2019-12-01"}
if(mode.has("customer"))state.operator_tools_available=false;
const host=document.getElementById("host");
const ui=createLaunchCandidateUi({host,getSession:()=>({user:{id:"fixture_only"}}),getLocale:()=>"fr",request:async(action)=>{
 if(action==="launch_status")return structuredClone(state);
 throw Object.assign(Error("LOCAL_PREVIEW_READ_ONLY"),{code:"LOCAL_PREVIEW_READ_ONLY"});
},authenticate:()=>{throw Error("NO_PROVIDER_IN_LOCAL_PREVIEW")}});
ui.sync();host.querySelector("button").click();
</script></html>`);
console.log("Generated fictitious invoice / credit / contract and isolated mobile preview; future copy separate and unapproved.");

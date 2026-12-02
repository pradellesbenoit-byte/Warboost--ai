// Opt-in integration against WarBoost-Test ONLY. Never runs in build/startup.
// Creates dedicated fictitious Auth accounts, no email, card or Stripe write.
import assert from "node:assert/strict";
import {randomUUID,randomBytes} from "node:crypto";

const serviceKey=process.env.WARBOOST_TEST_SUPABASE_SERVICE_ROLE_KEY;
const anonKey=process.env.WARBOOST_TEST_SUPABASE_ANON_KEY;
if(!serviceKey||!anonKey){
  console.log("BLOCKED: TEST_SUPABASE_CREDENTIALS_UNAVAILABLE");process.exit(2);
}
const base="https://zaioadmbhqzeihkvdjsd.supabase.co";
const originalFetch=globalThis.fetch;
let requests=0,checks=0;
globalThis.fetch=(url,options={})=>{
  const u=new URL(url);
  assert.equal(u.origin,base,"Integration must never call production or Stripe");
  requests++;
  return originalFetch(url,{...options,signal:options.signal||AbortSignal.timeout(15000)});
};
const savedEnv=process.env;
// Do not inherit production aliases, keys or flags.
process.env={PATH:savedEnv.PATH,SUPABASE_URL:base,SUPABASE_SERVICE_ROLE_KEY:serviceKey,
  SUPABASE_ANON_KEY:anonKey,WARBOOST_APP_URL:"https://checkout-test.warboost.fr",
  WARBOOST_COMMERCIAL_MODE:"test",WARBOOST_TEST_CONTRACTS_ENABLED:"true",
  VERCEL_ENV:"preview",VERCEL_GIT_COMMIT_REF:"warboost-free-account-preview-20261117"};
const {default:handler}=await import("../api/pro.js");
async function auth(path,{key=serviceKey,token=key,method="GET",body}={}){
  const r=await fetch(base+"/auth/v1/"+path,{method,headers:{
    apikey:key,authorization:`Bearer ${token}`,"content-type":"application/json"},
    ...(body?{body:JSON.stringify(body)}:{})});
  if(!r.ok)throw new Error(`ISOLATED_AUTH_HTTP_${r.status}`);
  if(!r.headers.get("content-type")?.includes("json"))throw new Error(`ISOLATED_AUTH_NON_JSON_HTTP_${r.status}`);
  const data=await r.json().catch(()=>{throw new Error("ISOLATED_AUTH_INVALID_JSON")});
  return data;
}
async function createAccount(marked=true){
  const email=`wb-contract-${randomUUID()}@example.invalid`;
  const password=randomBytes(32).toString("hex");
  await auth("admin/users",{method:"POST",body:{email,password,email_confirm:true,
    app_metadata:{warboost_contract_test:marked,fixture_only:true}}});
  const result=await auth("token?grant_type=password",{method:"POST",key:anonKey,body:{email,password}});
  assert.ok(result.access_token);
  return result;
}
async function invoke(session,action,body={},method="POST"){
  let result,code=200;
  const headers={};
  await handler({method,query:method==="GET"?{action,...body}:{},
    headers:session?{authorization:`Bearer ${session.access_token}`}:{},body:{action,...body}},
  {setHeader(k,v){headers[k]=v},status(n){code=n;return this},json(data){result=data;return this}});
  return {code,data:result,headers};
}
function pass(label){checks++;console.log("PASS "+label)}
try{
  const a=await createAccount(),b=await createAccount(),other=await createAccount(false);
  pass("3 dedicated fictitious Auth accounts created in WarBoost-Test; no notification");
  const anon=await invoke(null,"contract_test");
  assert.equal(anon.code,401);pass("actual handler rejects anonymous");
  const unmarked=await invoke(other,"contract_test");
  assert.equal(unmarked.code,403);pass("actual handler rejects account without server TEST marker");
  const initialized=await invoke(a,"contract_test_initialize");
  assert.equal(initialized.code,200);assert.equal(initialized.data.offer.non_contractual,true);
  assert.match(initialized.data.offer.content,/NON CONTRACTUEL \/ TEST/);
  pass("actual handler + applied Supabase schema: synthetic document initialized");
  const offer=initialized.data.offer,request_id=randomUUID();
  const body={request_id,version:offer.version,locale:"fr",sha256:offer.sha256,confirmed:true};
  const accepted=await invoke(a,"contract_test_accept",body);
  assert.equal(accepted.code,200);assert.ok(accepted.data.accepted_at);
  const contract_id=accepted.data.contract_id;
  pass("actual acceptance persisted with server timestamp");
  const retry=await invoke(a,"contract_test_accept",body);
  assert.equal(retry.code,200);assert.equal(retry.data.contract_id,contract_id);
  pass("actual acceptance retry is idempotent");
  const document=await invoke(a,"contract_test_document",{contract_id},"GET");
  assert.equal(document.code,200);assert.equal(document.data.contract.terms_content,offer.content);
  assert.equal(document.data.email_sent,false);assert.equal(document.data.events.length,0);
  assert.match(document.headers["Cache-Control"],/no-store/);
  pass("actual durable DB retrieval, exact snapshot and no false delivery/order");
  const denied=await invoke(b,"contract_test_document",{contract_id},"GET");
  assert.ok(denied.code>=400);assert.equal(denied.data.contract,undefined);
  pass("actual cross-account document denied without content");
  const unpaid=await invoke(a,"contract_test_withdraw_preview",{contract_id});
  assert.ok(unpaid.code>=400);assert.equal(unpaid.data.confirmation_token,undefined);
  pass("actual unpaid synthetic contract cannot fabricate paid-order withdrawal");
  const direct=await fetch(base+"/rest/v1/warboost_test_contracts?select=id&limit=1",{
    headers:{apikey:anonKey,authorization:`Bearer ${a.access_token}`}});
  assert.ok([401,403].includes(direct.status));
  pass("actual authenticated browser role denied direct table read");
  const noEvidence=await invoke(a,"contract_test_invoice_parameters",{contract_id,phase:"initial"});
  assert.equal(noEvidence.code,403);
  pass("actual missing country proof rejected before any Stripe request");
  process.env.WARBOOST_COMMERCIAL_MODE="live";
  const live=await invoke(a,"contract_test");
  assert.equal(live.code,403);pass("actual handler blocks LIVE mode");
  console.log(`RESULT ${checks} PASS; isolated Supabase HTTP requests=${requests}; Stripe calls=0; migrations=0`);
  console.log("Fictitious accounts/acceptance retained in TEST only; no existing data deleted.");
}catch(error){
  // No upstream body, environment value, token, password or identifier in output.
  console.error("FAIL "+(error?.code==="ERR_ASSERTION"?"ASSERTION_FAILED":String(error?.message||"INTEGRATION_FAILED").replace(/[^A-Z0-9_]/g,"_").slice(0,100)));
  process.exitCode=1;
}finally{
  process.env=savedEnv;globalThis.fetch=originalFetch;
}

// Shared scan capacity: real migration SQL in isolated PGlite, mocked provider.
// SIMULATION ONLY: no OpenAI/paid provider call, no real Supabase, no network.
import assert from "node:assert/strict";
import {scanCapacityDb} from "./fixtures/scan-capacity-db.mjs";

Object.assign(process.env,{SUPABASE_URL:"https://capacity.test.invalid",SUPABASE_ANON_KEY:"anon-test",
  SUPABASE_SERVICE_ROLE_KEY:"service-test-key-for-digest-derivation",WARBOOST_BETA_EMAILS:"",WARBOOST_SUPPORT_ADMINS:"",
  WARBOOST_VISION_ENDPOINT:"https://vision.test.invalid/scan",WARBOOST_VISION_SECRET:"vision-test"});
delete process.env.OPENAI_API_KEY;delete process.env.WARBOOST_FREE_IP_HASH_SECRET;delete process.env.VERCEL;
const {BETA_CONSENT_VERSION}=await import("../lib/beta-access.js");
const {default:handler,validateScanImageBatch,MAX_SCAN_REQUEST_IMAGE_LENGTH,VERCEL_REQUEST_BODY_LIMIT}=await import("../api/scan.js");
const {MAX_FORMATION_BATCH_LENGTH}=await import("../lib/formation-batch.js");
const {scanNetworkDigest}=await import("../lib/scan-capacity.js");

let db=await scanCapacityDb();
const PRO_USER="pro-user";
let providerCalls=0,providerActive=0,providerPeak=0,providerDelay=0,providerFail=false,capacityMissing=false;
globalThis.fetch=async(input,init={})=>{
  const url=new URL(String(input));
  if(capacityMissing&&url.pathname.startsWith("/rest/v1/rpc/wb1_"))
    return new Response(JSON.stringify({code:"PGRST202"}),{status:404});
  const capacity=await db.handle(input,init);if(capacity)return capacity;
  if(url.pathname==="/auth/v1/user"){
    const token=String(init.headers?.authorization||"").replace(/^Bearer\s+/i,"");
    return new Response(JSON.stringify({id:token,email:`${token}@test.invalid`}),{status:200});
  }
  if(url.pathname.startsWith("/rest/v1/wb1_beta_invites"))return new Response("[]",{status:200});
  if(url.pathname==="/rest/v1/warboost_pro_grants"){
    const id=url.searchParams.get("user_id")?.slice(3);
    return new Response(JSON.stringify(id===PRO_USER?[{user_id:id,grant_type:"beta",source:"fixture",starts_at:"2026-01-01T00:00:00Z",expires_at:null,revoked_at:null}]:[]),{status:200});
  }
  if(url.pathname==="/rest/v1/warboost_subscriptions"||url.pathname==="/rest/v1/warboost_live_subscriptions")return new Response("[]",{status:200});
  if(url.pathname.startsWith("/rest/v1/rpc/warboost_"))return new Response("null",{status:200});
  if(url.href==="https://vision.test.invalid/scan"){
    providerCalls++;providerActive++;providerPeak=Math.max(providerPeak,providerActive);
    try{
      if(providerDelay)await new Promise(r=>setTimeout(r,providerDelay));
      if(providerFail)return new Response(JSON.stringify({message:"down"}),{status:502});
      return new Response(JSON.stringify({state:{player:{hq_level:35,power_m:200}}}),{status:200});
    }finally{providerActive--}
  }
  throw new Error(`Unexpected test fetch ${url.href}`);
};
let seq=0;
const img=()=>`data:image/jpeg;base64,${Buffer.from(`capture-${++seq}`).toString("base64")}`;
function request(token,{image=img(),ip="198.51.100.10",requestId,scanType="profile"}={}){
  return {method:"POST",headers:{authorization:`Bearer ${token}`,"x-warboost-beta-consent":BETA_CONSENT_VERSION},
    socket:{remoteAddress:ip},body:{scan_type:scanType,image_data_url:image,...(requestId?{request_id:requestId}:{})}};
}
async function call(req){
  let status=200,body=null;const headers={};
  const res={setHeader(n,v){headers[n.toLowerCase()]=String(v);return this},status(v){status=v;return this},json(v){body=v;return this}};
  await handler(req,res);return {status,body,headers};
}
const quiet=async work=>{const e=console.error,w=console.warn,l=console.log;console.error=console.warn=()=>{};console.log=(...a)=>{if(!String(a[0]).includes("timing"))l(...a)};try{return await work()}finally{console.error=e;console.warn=w;console.log=l}};
let passed=0;const test=async(name,work)=>{await quiet(work);passed++;console.log(`PASS ${name}`)};

await test("FREE: three analyses per account per day, the fourth is refused before any provider call",async()=>{
  const before=providerCalls;
  for(let i=0;i<3;i++)assert.equal((await call(request("free-a"))).status,200);
  const fourth=await call(request("free-a"));
  assert.equal(fourth.status,429);assert.equal(fourth.body.code,"FREE_ACCOUNT_LIMIT_REACHED");
  assert.match(fourth.body.message,/gratuites du jour/);assert.equal(fourth.body.capture_kept,true);
  assert.ok(Number(fourth.headers["retry-after"])>0);
  assert.equal(providerCalls,before+3);
  assert.equal((await call(request("free-b"))).status,200,"another player keeps their own quota");
});
await test("PRO/beta rights are not limited by the FREE daily quota",async()=>{
  for(let i=0;i<5;i++)assert.equal((await call(request(PRO_USER,{ip:"198.51.100.20"}))).status,200);
  assert.equal(await db.count(`select count(*) n from wb1_free_scan_usage where user_id='${PRO_USER}'`),0);
});
await test("provider outage refunds the FREE unit; a usable result is never refunded",async()=>{
  providerFail=true;
  const failed=await call(request("free-refund",{ip:"198.51.100.30"}));
  providerFail=false;
  assert.equal(failed.status,503);
  assert.equal(await db.count("select count(*) n from wb1_free_scan_usage where user_id='free-refund'"),0);
  assert.equal(await db.count("select count(*) n from wb1_scan_leases"),0,"lease released");
  assert.equal((await call(request("free-refund",{ip:"198.51.100.30"}))).status,200);
  assert.equal(await db.count("select count(*) n from wb1_free_scan_usage where user_id='free-refund'"),1);
});
await test("double analyses: same capture in flight is refused, replayed request id is refused",async()=>{
  providerDelay=40;
  const image=img();
  const [a,b]=await Promise.all([call(request("dup-user",{image,ip:"198.51.100.40"})),call(request("dup-user",{image,ip:"198.51.100.40"}))]);
  providerDelay=0;
  const statuses=[a.status,b.status].sort();
  assert.deepEqual(statuses,[200,429]);
  assert.equal([a,b].find(x=>x.status===429).body.code,"SCAN_ALREADY_RUNNING");
  const id="0f8fad5b-d9cb-469f-a165-70867728950e";
  assert.equal((await call(request("replay-user",{requestId:id,ip:"198.51.100.41"}))).status,200);
  const replay=await call(request("replay-user",{requestId:id,ip:"198.51.100.41"}));
  assert.equal(replay.status,409);assert.equal(replay.body.code,"SCAN_REQUEST_ALREADY_USED");
});
await test("missing migration or unknown network origin fails closed without calling the provider",async()=>{
  const before=providerCalls;
  capacityMissing=true;
  const missing=await call(request("fresh-user"));
  capacityMissing=false;
  assert.equal(missing.status,503);assert.equal(missing.body.code,"SCAN_CAPACITY_UNAVAILABLE");
  assert.match(missing.body.message,/momentanément indisponible/);
  const noIp=await call({...request("fresh-user"),socket:{}});
  assert.equal(noIp.status,503);
  assert.equal(providerCalls,before);
  assert.equal(scanNetworkDigest({socket:{remoteAddress:"::ffff:203.0.113.9"}}),scanNetworkDigest({socket:{remoteAddress:"203.0.113.9"}}));
  assert.equal(scanNetworkDigest({headers:{"x-forwarded-for":"1.2.3.4"},socket:{remoteAddress:"203.0.113.9"}},{vercel:true}),null,"spoofable header ignored on Vercel");
});
await test("FREE network and global daily budgets come from the database policy",async()=>{
  await db.setPolicy({per_ip:2});
  assert.equal((await call(request("net-1",{ip:"192.0.2.50"}))).status,200);
  assert.equal((await call(request("net-2",{ip:"192.0.2.50"}))).status,200);
  const third=await call(request("net-3",{ip:"192.0.2.50"}));
  assert.equal(third.body.code,"FREE_NETWORK_LIMIT_REACHED");
  await db.setPolicy({per_ip:1000,global_daily:await db.count("select coalesce(max(reserved),0) n from wb1_free_scan_daily")});
  const global=await call(request("net-4",{ip:"192.0.2.51"}));
  assert.equal(global.body.code,"FREE_GLOBAL_BUDGET_REACHED");
  assert.equal((await call(request(PRO_USER,{ip:"192.0.2.51"}))).status,200,"PRO continues when FREE budget is exhausted");
  await db.setPolicy({global_daily:100000});
});

// Load simulation: distinct players at once against a shared active-scan cap.
for(const users of [10,50,100]){
  await test(`simulated ${users} simultaneous players: shared cap holds, no server error, clear saturation message`,async()=>{
    db=await scanCapacityDb({policy:{per_account:3,global_daily:100000,per_ip:1000,max_active_scans:20,max_active_per_user:3}});
    providerPeak=0;providerDelay=25;
    const before=providerCalls;
    const results=await Promise.all(Array.from({length:users},(_,i)=>call(request(`load-${users}-${i}`,{ip:`10.0.${Math.floor(i/250)}.${i%250+1}`}))));
    providerDelay=0;
    const ok=results.filter(r=>r.status===200).length,busy=results.filter(r=>r.status===429);
    assert.equal(ok+busy.length,users,"only success or a bounded 429");
    assert.ok(busy.every(r=>["SCAN_SERVICE_BUSY"].includes(r.body.code)&&/Réessaie dans une minute/.test(r.body.message)&&Number(r.headers["retry-after"])>0));
    assert.ok(providerPeak<=20,`provider concurrency ${providerPeak} must stay <= 20`);
    assert.equal(providerCalls-before,ok,"every admitted scan called the provider exactly once");
    if(users<=20)assert.equal(ok,users);else assert.ok(ok>=20);
    assert.equal(await db.count("select count(*) n from wb1_scan_leases"),0,"all leases released");
    console.log(`  simulated ${users}: ${ok} analysed, ${busy.length} asked to retry, provider peak ${providerPeak}`);
  });
}

await test("request size: 6 squad / 3 technology captures stay under Vercel's 4.5 MB body limit",async()=>{
  const prefix="data:image/jpeg;base64,";
  const at=(len)=>prefix+"A".repeat(len-prefix.length);
  const state={player_id:"u",alliance:{tag:"ABC"}};
  for(const [type,count] of [["squad1",6],["technology",3],["profile",1]]){
    const per=Math.floor(MAX_FORMATION_BATCH_LENGTH/count),images=Array.from({length:count},()=>at(per));
    const batch=validateScanImageBatch(type,count>1||type==="technology"?{image_data_urls:images}:{image_data_url:images[0]});
    assert.equal(batch.ok,true,`${type} batch at client cap accepted`);
    const body=JSON.stringify({scan_type:type,locale:"fr",...(count>1||type==="technology"?{image_data_urls:images}:{image_data_url:images[0]}),
      current_state:state,request_id:"0f8fad5b-d9cb-469f-a165-70867728950e"});
    assert.ok(body.length<4_000_000&&body.length<VERCEL_REQUEST_BODY_LIMIT*0.9,`${type} body ${body.length}`);
    assert.ok(per>=600_000,"each capture keeps at least ~450 KB of JPEG detail");
  }
  assert.equal(validateScanImageBatch("profile",{image_data_url:at(MAX_SCAN_REQUEST_IMAGE_LENGTH+1)}).status,413);
  assert.equal(validateScanImageBatch("technology",{image_data_urls:[at(1_900_000),at(1_900_000),at(1_900_000)]}).status,413,"old 3 × 1.9 MB technology batch would exceed Vercel");
});
await test("saturation and FREE-limit messages are localized in every supported locale",async()=>{
  const {ANALYSIS_SCAN_TRANSLATIONS}=await import("../lib/analysis-copy.js");
  const {analysisFailureMessage}=await import("../lib/analysis-indicator.js");
  const {translator}=await import("../i18n.js");
  assert.equal(Object.keys(ANALYSIS_SCAN_TRANSLATIONS).length,23);
  for(const [code,copy] of Object.entries(ANALYSIS_SCAN_TRANSLATIONS))
    for(const key of ["scan_capacity_busy","scan_free_limit"])assert.ok(String(copy[key]||"").length>10,`${code}/${key}`);
  const fr=translator("fr"),en=translator("en-GB");
  assert.match(analysisFailureMessage({code:"SCAN_SERVICE_BUSY"},fr),/conservée/);
  assert.match(analysisFailureMessage({code:"FREE_ACCOUNT_LIMIT_REACHED"},en),/tomorrow/);
  assert.equal(analysisFailureMessage({code:"SCAN_CAPACITY_UNAVAILABLE"},fr),fr("scan_error"));
});
console.log(`Shared scan capacity: ${passed} checks passed (simulated, no paid AI call).`);

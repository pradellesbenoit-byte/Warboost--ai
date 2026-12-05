// Shared scan capacity: real migration SQL in isolated PGlite, mocked provider.
// Scans are free and have NO daily quota for FREE, PRO or beta users; only
// technical, non-discriminatory protections remain.
// SIMULATION ONLY: no OpenAI/paid provider call, no real Supabase, no network.
import assert from "node:assert/strict";
import {scanCapacityDb} from "./fixtures/scan-capacity-db.mjs";

Object.assign(process.env,{SUPABASE_URL:"https://capacity.test.invalid",SUPABASE_ANON_KEY:"anon-test",
  SUPABASE_SERVICE_ROLE_KEY:"service-test-key-for-digest-derivation",WARBOOST_BETA_EMAILS:"",WARBOOST_SUPPORT_ADMINS:"",
  WARBOOST_VISION_ENDPOINT:"https://vision.test.invalid/scan",WARBOOST_VISION_SECRET:"vision-test",
  STRIPE_LIVE_PRICE_PRO_MONTHLY:"price_live_fixture",STRIPE_LIVE_PRODUCT_PRO:"prod_live_fixture",WARBOOST_COMMERCIAL_MODE:"off"});
delete process.env.OPENAI_API_KEY;delete process.env.WARBOOST_FREE_IP_HASH_SECRET;delete process.env.VERCEL;
const {BETA_CONSENT_VERSION}=await import("../lib/beta-access.js");
const {default:handler,validateScanImageBatch,MAX_SCAN_REQUEST_IMAGE_LENGTH,VERCEL_REQUEST_BODY_LIMIT}=await import("../api/scan.js");
const {MAX_FORMATION_BATCH_LENGTH}=await import("../lib/formation-batch.js");

let db=await scanCapacityDb();
const PRO_USER="pro-user",BETA_USER="beta-user";
let paidAiCalls=0,providerCalls=0,providerActive=0,providerPeak=0,providerDelay=0,providerFail=false,capacityMissing=false;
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
    return new Response(JSON.stringify(id===BETA_USER?[{user_id:id,grant_type:"beta",source:"fixture",starts_at:"2026-01-01T00:00:00Z",expires_at:null,revoked_at:null}]:[]),{status:200});
  }
  if(url.pathname==="/rest/v1/warboost_subscriptions"){
    const id=url.searchParams.get("user_id")?.slice(3);
    return new Response(JSON.stringify(id===PRO_USER?[{user_id:id,stripe_subscription_id:"sub_live_fixture",stripe_price_id:"price_live_fixture",
      stripe_product_id:"prod_live_fixture",plan:"pro",status:"active",livemode:true,current_period_end:"2099-01-01T00:00:00Z",provider_event_created:1}]:[]),{status:200});
  }
  if(url.pathname==="/rest/v1/warboost_live_subscriptions")return new Response("[]",{status:200});
  if(url.href.startsWith("https://api.openai.com/")){paidAiCalls++;throw new Error("paid AI must never be called in this test")}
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

const freeCounters=async()=>({usage:await db.count("select count(*) n from wb1_free_scan_usage"),
  ip:await db.count("select coalesce(sum(reserved),0) n from wb1_free_scan_ip_daily")});
await test("no account quota: one FREE account runs 10 scans in a row (old limit was 3), all analysed",async()=>{
  const before=providerCalls;
  for(let i=0;i<10;i++){const r=await call(request("free-a"));assert.equal(r.status,200,`scan ${i+1}`)}
  assert.equal(providerCalls,before+10);
  assert.deepEqual(await freeCounters(),{usage:0,ip:0},"no FREE quota unit is reserved");
});
await test("no network quota: 25 accounts behind one IP all scan (old limit was 10)",async()=>{
  for(let i=0;i<25;i++)assert.equal((await call(request(`same-net-${i}`,{ip:"192.0.2.50"}))).status,200);
});
await test("no global daily quota: 40+ scans in the day succeed (old global budget was 30), counter kept as cost measure only",async()=>{
  const measured=await db.count("select coalesce(sum(reserved),0) n from wb1_free_scan_daily");
  assert.ok(measured>=35,`cost measure counts admitted scans (${measured})`);
  for(let i=0;i<10;i++)assert.equal((await call(request(`global-${i}`,{ip:`192.0.2.${100+i}`}))).status,200);
  assert.ok(await db.count("select coalesce(sum(reserved),0) n from wb1_free_scan_daily")>=45);
  await db.setPolicy({per_account:0,per_ip:0,global_daily:0,enabled:false});
  assert.equal((await call(request("historic-policy-ignored",{ip:"192.0.2.200"}))).status,200,"legacy daily policy values are never enforced");
});
await test("FREE, PRO and beta get identical scan treatment, with no subscription check",async()=>{
  for(const user of ["plain-free",PRO_USER,BETA_USER]){
    const r=await call(request(user,{ip:"198.51.100.20"}));
    assert.equal(r.status,200,user);
  }
  const busyFor=async user=>{
    await db.pg.query(`insert into wb1_scan_leases(request_id,user_id,fingerprint,lease_until) select gen_random_uuid(),'${user}',repeat('a',64),now()+interval '1 minute' from generate_series(1,3)`);
    const r=await call(request(user));await db.pg.query(`delete from wb1_scan_leases where user_id='${user}'`);return r.body.code;
  };
  assert.deepEqual([await busyFor("plain-free"),await busyFor(PRO_USER),await busyFor(BETA_USER)],["SCAN_USER_BUSY","SCAN_USER_BUSY","SCAN_USER_BUSY"]);
});
await test("burst guard against automated abuse, then recovery after the window (same rule for everyone)",async()=>{
  db=await scanCapacityDb({policy:{max_starts_per_user_per_minute:5}});
  for(let i=0;i<5;i++)assert.equal((await call(request("bot-like"))).status,200);
  const burst=await call(request("bot-like"));
  assert.equal(burst.status,429);assert.equal(burst.body.code,"SCAN_BURST_LIMIT");assert.equal(burst.body.capture_kept,true);
  assert.ok(Number(burst.headers["retry-after"])>0);assert.doesNotMatch(burst.body.message,/gratuit|\bjour\b|quota|abonnement|\bPRO\b/i);
  assert.equal((await call(request(PRO_USER))).status,200,"other users are unaffected");
  await db.pg.query("update wb1_scan_starts set started_at=now()-interval '2 minutes'");
  assert.equal((await call(request("bot-like"))).status,200,"retry succeeds once the minute has passed");
});
await test("provider outage releases the lease and the player can retry; nothing is billed",async()=>{
  providerFail=true;
  const failed=await call(request("outage-user",{ip:"198.51.100.30"}));
  providerFail=false;
  assert.equal(failed.status,503);
  assert.equal(await db.count("select count(*) n from wb1_scan_leases"),0,"lease released");
  assert.equal((await call(request("outage-user",{ip:"198.51.100.30"}))).status,200);
});
await test("double analyses: same capture in flight is refused, replayed request id is refused",async()=>{
  providerDelay=40;
  const image=img();
  const [a,b]=await Promise.all([call(request("dup-user",{image,ip:"198.51.100.40"})),call(request("dup-user",{image,ip:"198.51.100.40"}))]);
  providerDelay=0;
  const statuses=[a.status,b.status].sort();
  assert.deepEqual(statuses,[200,429]);
  assert.equal([a,b].find(x=>x.status===429).body.code,"SCAN_ALREADY_RUNNING");
  assert.equal((await call(request("dup-user",{image,ip:"198.51.100.40"}))).status,200,"same capture can be re-analysed once finished");
  const id="0f8fad5b-d9cb-469f-a165-70867728950e";
  assert.equal((await call(request("replay-user",{requestId:id,ip:"198.51.100.41"}))).status,200);
  const replay=await call(request("replay-user",{requestId:id,ip:"198.51.100.41"}));
  assert.equal(replay.status,409);assert.equal(replay.body.code,"SCAN_REQUEST_ALREADY_USED");
});
await test("missing migration fails closed without calling the provider; no IP needed",async()=>{
  const before=providerCalls;
  capacityMissing=true;
  const missing=await call(request("fresh-user"));
  capacityMissing=false;
  assert.equal(missing.status,503);assert.equal(missing.body.code,"SCAN_CAPACITY_UNAVAILABLE");
  assert.match(missing.body.message,/momentanément indisponible/);
  assert.equal(providerCalls,before);
  assert.equal((await call({...request("no-ip-user"),socket:{}})).status,200,"a missing network address no longer blocks a scan");
});
await test("with only v2_5_35 applied, the scan path still requests no daily quota",async()=>{
  db=await scanCapacityDb({migrations:["supabase/migration_v2_5_35_shared_scan_capacity.sql"],policy:{per_account:1,per_ip:1,global_daily:1}});
  for(let i=0;i<4;i++)assert.equal((await call(request("legacy-db-user",{ip:"203.0.113.5"}))).status,200);
  assert.equal(await db.count("select count(*) n from wb1_free_scan_usage"),0);
});
await test("PRO AI diagnostics stay paid: FREE is refused server-side, PRO and beta pass the paid gate",async()=>{
  const {default:advice}=await import("../api/advice.js");
  const ask=async user=>{let status=200,body=null;const res={setHeader(){return this},status(v){status=v;return this},json(v){body=v;return this},end(){return this}};
    await quiet(()=>advice({method:"POST",headers:{authorization:`Bearer ${user}`,"x-warboost-beta-consent":BETA_CONSENT_VERSION},body:{mode:"player",state:{}}},res));return {status,body}};
  const free=await ask("plain-free");
  assert.equal(free.status,403);assert.equal(free.body.error,"PRO_REQUIRED");
  for(const user of [PRO_USER,BETA_USER]){const r=await ask(user);assert.notEqual(r.body?.error,"PRO_REQUIRED",user)}
  assert.equal(paidAiCalls,0,"no paid AI call");
});

// Load simulation: distinct players at once against a shared active-scan cap.
for(const users of [10,50,100]){
  await test(`simulated ${users} simultaneous players: shared cap holds, no server error, clear saturation message`,async()=>{
    db=await scanCapacityDb({policy:{max_active_scans:20,max_active_per_user:3}});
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
    // Recovery after saturation: players told to retry succeed (fresh request ids, same captures kept).
    let recovered=0,pending=results.map((r,i)=>r.status===429?i:-1).filter(i=>i>=0);
    while(pending.length){
      const round=await Promise.all(pending.map(i=>call(request(`load-${users}-${i}`,{ip:`10.0.${Math.floor(i/250)}.${i%250+1}`}))));
      recovered+=round.filter(r=>r.status===200).length;
      assert.ok(round.every(r=>r.status===200||r.status===429));
      pending=pending.filter((_,k)=>round[k].status===429);
    }
    assert.equal(ok+recovered,users,"every player is eventually analysed");
    console.log(`  simulated ${users}: ${ok} analysed at once, ${busy.length} asked to retry, all ${users} analysed after retries, provider peak ${providerPeak}`);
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
await test("saturation message is localized in every locale and no scan-limit copy remains",async()=>{
  const {ANALYSIS_SCAN_TRANSLATIONS}=await import("../lib/analysis-copy.js");
  const {analysisFailureMessage}=await import("../lib/analysis-indicator.js");
  const {translator}=await import("../i18n.js");
  assert.equal(Object.keys(ANALYSIS_SCAN_TRANSLATIONS).length,23);
  for(const [code,copy] of Object.entries(ANALYSIS_SCAN_TRANSLATIONS))
    {assert.ok(String(copy.scan_capacity_busy||"").length>10,code);assert.equal(copy.scan_free_limit,undefined,code)}
  const fr=translator("fr"),en=translator("en-GB");
  assert.match(analysisFailureMessage({code:"SCAN_SERVICE_BUSY"},fr),/conservée/);
  assert.match(analysisFailureMessage({code:"SCAN_BURST_LIMIT"},en),/try again in a minute/);
  assert.equal(analysisFailureMessage({code:"FREE_ACCOUNT_LIMIT_REACHED"},en),en("scan_error"),"a legacy quota code is never presented as a limit");
  const {SCAN_CAPACITY_MESSAGES}=await import("../lib/scan-capacity.js");
  assert.ok(Object.values(SCAN_CAPACITY_MESSAGES).every(m=>!/gratuit|quota|par jour|demain|abonnement/i.test(m)));
  assert.equal(analysisFailureMessage({code:"SCAN_CAPACITY_UNAVAILABLE"},fr),fr("scan_error"));
});
console.log(`Shared scan capacity: ${passed} checks passed (simulated, no paid AI call).`);

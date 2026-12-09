import assert from "node:assert/strict";
import {readFile,readdir} from "node:fs/promises";
import vm from "node:vm";
import {execFileSync} from "node:child_process";
const read=file=>readFile(file,"utf8");
const moved=await read("server/admin-analytics.js");
const accessProbe="    if (req.query?.access_only === '1') return res.status(200).json({ ok: true, owner_verified: true });\n";
assert.equal(moved.replace(accessProbe,""),execFileSync("git",["--no-optional-locks","show","bd0399c268df06c770890411d53c4fd884a1fd6e:api/admin-analytics.js"],{encoding:"utf8"}),"keep the original analytics implementation except the owner-only access probe");
const routes=(await readdir("api")).filter(name=>name.endsWith(".js")&&!name.startsWith("_"));
assert.equal(routes.length,12);assert.ok(!routes.includes("admin-analytics.js"));
const config=JSON.parse(await read("vercel.json"));
assert.equal(config.git.deploymentEnabled["warboost-ai-preview-a2353d90-20261125"],false);
assert.deepEqual(config.rewrites.find(row=>row.source==="/api/admin-analytics"),{source:"/api/admin-analytics",destination:"/api/support?action=admin_analytics"});
assert.match(await read("admin-analytics.js"),/\/api\/support\?action=admin_analytics&days=/);
const alice="11111111-1111-4111-8111-111111111111",bob="22222222-2222-4222-8222-222222222222";
let calls=[],role="owner",authError=0,userId=alice,broken=false;
const requireUser=async req=>{
  if(authError)throw Object.assign(new Error("synthetic"),{status:authError});
  if(!req.headers?.authorization)throw Object.assign(new Error("synthetic"),{status:401});
  return {id:userId,email:"untrusted@example.invalid",role:"owner",rank:"R5"};
};
const fetchWithTimeout=async(url,options)=>{
  calls.push({url:new URL(url),options});
  assert.equal(options.method,"GET","analytics must never write");
  const table=new URL(url).pathname.split("/").pop();
  if(broken)return {ok:false};
  if(table==="warboost_admins"){
    assert.equal(new URL(url).searchParams.get("user_id"),`eq.${userId}`);
    assert.equal(new URL(url).searchParams.get("select"),"role");
    return {ok:true,json:async()=>role?[{role}]:[]};
  }
  assert.ok(["profiles","wb1_profiles","warboost_ai_usage","wb1_free_scan_daily"].includes(table));
  return {ok:true,json:async()=>[]};
};
const context={requireUser,fetchWithTimeout,URL,Date,process:{env:{SUPABASE_URL:"https://synthetic.invalid",SUPABASE_SERVICE_ROLE_KEY:"synthetic-not-a-secret"}}};
vm.createContext(context);
vm.runInContext(moved.replace(/^import .*;\n/gm,"").replaceAll("export default ","").replaceAll("export function ","function ")+"\nglobalThis.handler=handler;",context);
const dispatch={adminAnalyticsHandler:context.handler};vm.createContext(dispatch);
vm.runInContext((await read("api/support.js")).replace(/^import .*;\n/gm,"").replace("export default async function","async function")+"\nglobalThis.support=handler;",dispatch);
async function call({method="GET",auth=true,days="7",access_only}={}){
  const res={headers:{},setHeader(k,v){this.headers[k]=v;},status(n){this.code=n;return this;},json(v){this.value=v;return this;}};
  calls=[];await dispatch.support({method,query:{action:"admin_analytics",days,access_only},body:{},headers:auth?{authorization:"Bearer synthetic"}:{}},res);
  assert.match(res.headers["Cache-Control"],/private.*no-store/);
  return res;
}
assert.equal((await call({auth:false})).code,401);assert.equal(calls.length,0);
authError=401;assert.equal((await call()).code,401);authError=0;
for(const denied of ["admin","support","R5",""]){
  role=denied;assert.equal((await call()).code,403);assert.equal(calls.length,1,"no aggregate read before owner check");
}
role="owner";for(const days of ["7","30"]){
  const result=await call({days});assert.equal(result.code,200);assert.equal(result.value.period_days,Number(days));
  assert.equal(result.value.daily.length,Number(days));assert.equal(calls.length,5);
  assert.doesNotMatch(JSON.stringify(result.value),/11111111|untrusted@example|synthetic-not-a-secret/);
}
userId=bob;role="";assert.equal((await call()).code,403);assert.equal(calls.length,1);userId=alice;role="owner";
broken=true;assert.equal((await call()).code,503);broken=false;
assert.equal((await call({method:"POST"})).code,405);assert.equal(calls.length,0);
assert.equal((await call({access_only:"1",auth:false})).code,401);assert.equal(calls.length,0);
for(const denied of ["admin","support","R1","R2","R3","R4","R5",""]){
  role=denied;assert.equal((await call({access_only:"1"})).code,403);assert.equal(calls.length,1);
}
role="owner";
const probe=await call({access_only:"1"});
assert.equal(probe.code,200);assert.equal(JSON.stringify(probe.value),'{"ok":true,"owner_verified":true}');
assert.equal(calls.length,1,"lightweight probe reads owner role only, no player/analytics rows");
broken=true;assert.equal((await call({access_only:"1"})).code,503);broken=false;
authError=401;assert.equal((await call({access_only:"1"})).code,401);assert.equal(calls.length,0);authError=0;
console.log("PASS Hobby analytics: exactly 12 functions; unchanged aggregate implementation; owner-only server dispatch; 7/30 days; expired/no session; non-owner, R5 and other-account refusal; safe failures; GET-only; legacy rewrite; automatic deployment disabled.");
console.log("PASS owner menu probe: authenticated owner only; R1–R5/support/admin denied; 401/403/503 fail closed; one role read, no aggregates or writes.");

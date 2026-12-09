// New-player access without a legacy beta invitation (synthetic, no real DB).
// FREE personal and alliance routes are open to any authenticated, consenting
// account; a deliberate revocation still blocks; R4/R5 authority is unchanged.
import assert from "node:assert/strict";

Object.assign(process.env,{SUPABASE_URL:"https://access.test.invalid",SUPABASE_ANON_KEY:"anon-test",
  SUPABASE_SERVICE_ROLE_KEY:"service-test",WARBOOST_BETA_EMAILS:"",WARBOOST_SUPPORT_ADMINS:""});
const {BETA_CONSENT_VERSION,BETA_CODE_ACCEPT_UNTIL,betaAccessForUserAsync,requireAccountUser,accountAccessFromBeta}=await import("../lib/beta-access.js");
const {syncAllianceRoster}=await import("../lib/roster-import-sync.js");
const routes={join:(await import("../api/join.js")).default,invite:(await import("../api/invite.js")).default,
  role:(await import("../api/alliance-role.js")).default};

const invites={"revoked@test.invalid":{id:"inv-r",email:"revoked@test.invalid",status:"revoked",accepted_user_id:"revoked"}};
const restCalls=[];
globalThis.fetch=async(input,init={})=>{
  const url=new URL(String(input));
  if(url.hostname!=="access.test.invalid")throw new Error(`OUTBOUND_NETWORK_FORBIDDEN ${url.hostname}`);
  if(url.pathname==="/auth/v1/user"){
    const token=String(init.headers?.authorization||"").replace(/^Bearer\s+/i,"");
    return token?new Response(JSON.stringify({id:token,email:`${token}@test.invalid`}),{status:200}):new Response("{}",{status:401});
  }
  if(url.pathname==="/rest/v1/wb1_beta_invites"){
    const filter=[...url.searchParams.values()].join(" ");
    const row=Object.values(invites).find(r=>filter.includes(r.email)||filter.includes(String(r.accepted_user_id)));
    return new Response(JSON.stringify(row?[row]:[]),{status:200});
  }
  restCalls.push(url.pathname);
  return new Response("[]",{status:200});
};
const req=(token,body={})=>({method:"POST",headers:{authorization:`Bearer ${token}`,"x-warboost-beta-consent":BETA_CONSENT_VERSION},body});
async function call(handler,request){
  let status=200,body=null;
  const res={setHeader(){return this},status(v){status=v;return this},json(v){body=v;return this}};
  await handler(request,res);return {status,body};
}
let passed=0;const test=async(name,work)=>{await work();passed++;console.log(`PASS ${name}`)};

await test("a new account without invitation passes the account gate; a revoked one does not",async()=>{
  const fresh=await requireAccountUser(req("new-player"),{consent:true});
  assert.equal(fresh.access.allowed,true);assert.equal(fresh.beta.allowed,false,"no fake beta grant is created");
  await assert.rejects(requireAccountUser(req("revoked"),{consent:true}),e=>e.code==="BETA_INVITE_REVOKED"&&e.status===403);
  await assert.rejects(requireAccountUser({...req("new-player"),headers:{authorization:"Bearer new-player"}},{consent:true}),e=>e.status===428);
  await assert.rejects(requireAccountUser({headers:{}},{consent:true}),e=>e.status===401);
  assert.equal(accountAccessFromBeta({allowed:false,access_status:"invite-required"}).allowed,true);
  assert.equal(accountAccessFromBeta({allowed:false,access_status:"revoked"}).allowed,false);
});
await test("expired legacy beta code is no longer offered after its cutoff",async()=>{
  assert.ok(Date.now()>BETA_CODE_ACCEPT_UNTIL,"fixed historical cutoff (31 Oct 2026) is in the past");
  const beta=await betaAccessForUserAsync({id:"new-player",email:"new-player@test.invalid"});
  assert.equal(beta.code_eligible,false);
});
for(const [name,handler,body] of [["join",routes.join,{invite_code:"ABC123"}],["invite",routes.invite,{}],["alliance-role",routes.role,{target_player_id:"x",role:"R4"}]]){
  await test(`${name}: new player reaches alliance checks (no BETA_INVITE_REQUIRED); revoked stays blocked`,async()=>{
    const fresh=await call(handler,req("new-player",body));
    assert.notEqual(fresh.body?.error,"BETA_INVITE_REQUIRED",JSON.stringify(fresh.body));
    assert.notEqual(fresh.status,500,JSON.stringify(fresh.body));
    const revoked=await call(handler,req("revoked",body));
    assert.equal(revoked.status,403);assert.equal(revoked.body?.error,"BETA_INVITE_REVOKED");
  });
}
await test("roster import: a non-manager new player is refused by R4/R5 authority, not by the beta gate",async()=>{
  const services={configured:()=>true,userConfigured:()=>false,
    getProfile:async()=>({state:{player_id:"new-player",player:{name:"Newbie",server_id:"1"},alliance:{tag:"ABC",role:"R1"}}}),
    getProfileForUser:async()=>null,getAllianceRoster:async()=>({alliance:{id:"a1",server_id:"1",tag:"ABC",owner_player_id:"leader"},membership:{role:"R1"},roster:[]}),
    updateAllianceScopeRoster:async()=>{throw new Error("must not write")}};
  const result=await syncAllianceRoster({roster_patch:{members:[{name:"X"}]},base_roster_updated_at:null},
    {playerId:"new-player",access:"",betaAllowed:true},services);
  assert.notEqual(result.body?.error,"BETA_INVITE_REQUIRED");
  assert.equal(result.status,403,JSON.stringify(result.body));
  assert.equal(result.body.roster_confirmation.persisted,false);
});
console.log(`New-player access: ${passed} checks passed (synthetic).`);

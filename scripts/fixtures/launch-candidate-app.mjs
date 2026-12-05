import {PGlite} from "@electric-sql/pglite";
import {readFile} from "node:fs/promises";
import {randomUUID} from "node:crypto";
import {qualifyLaunchTerritory} from "../../lib/launch-territory.js";
export async function launchFixture({migration=true,locationAudit=true,lifecycle=false,stripeTransport=null,legacyRows=null}={}){
 const db=new PGlite();
 await db.exec(`create schema auth;create role anon;create role authenticated;
  create role service_role bypassrls;grant usage on schema public to anon,authenticated,service_role;
  create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz,raw_app_meta_data jsonb);
  create table public.warboost_test_contract_outbox(kind text,state text);
  insert into warboost_test_contract_outbox select x,'accepted' from unnest(array['document','order','withdrawal','cancellation','refund']) x;`);
 const user={id:randomUUID(),email:"holder@warboost.test",email_confirmed_at:new Date().toISOString(),
  app_metadata:{warboost_contract_test:true}};
 const other={...user,id:randomUUID(),email:"other@warboost.test"};
 const unmarked={...user,id:randomUUID(),app_metadata:{}};
 for(const u of [user,other,unmarked])await db.query("insert into auth.users values($1,$2,$3,$4)",[u.id,u.email,u.email_confirmed_at,JSON.stringify(u.app_metadata||{})]);
 if(migration)await db.exec(await readFile("supabase/migration_v2_5_40_launch_candidate.sql","utf8"));
 if(migration&&locationAudit)await db.exec(await readFile("supabase/migration_v2_5_41_launch_location_audit.sql","utf8"));
 if(migration&&locationAudit&&lifecycle)await db.exec(await readFile("supabase/migration_v2_5_42_launch_lifecycle.sql","utf8"));
 const previous=globalThis.fetch,network=[],provider=new Map();
 const users=new Map([user,other,unmarked].map(u=>[u.id,u]));
 async function rpc(name,p){
  const spec={
   wb_launch_action:[["p_user","p_action","p_input"],["uuid","text","jsonb"]],
   wb_launch_context:[["p_user","p_period"],["uuid","uuid"]],
   wb_launch_store_evidence:[["p_user","p_evidence"],["uuid","jsonb"]],
   wb_launch_work:[["p_limit"],["integer"]],
   wb_launch_recipient:[["p_user"],["uuid"]],
   wb_launch_refund_observed:[["p_user","p_contract","p_proof"],["uuid","uuid","jsonb"]],
   wb_launch_runtime:[["p_user","p_contract","p_action","p_input"],["uuid","uuid","text","jsonb"]],
   wb_launch_delivery:[["p_user","p_contract","p_action","p_input"],["uuid","uuid","text","jsonb"]],
   wb_launch_due:[[],[]],wb_launch_card:[["p_user","p_contract","p_action","p_input"],["uuid","uuid","text","jsonb"]],wb_launch_entitlement:[["p_user"],["uuid"]],
   wb_launch_delivery_work:[["p_not_before"],["timestamptz"]]
  }[name];
  if(!spec)throw Error("UNEXPECTED_RPC");
  const args=spec[0].map((k,i)=>spec[1][i]==="jsonb"?JSON.stringify(p[k]??{}):p[k]??null);
  return (await db.query(`select public.${name}(${spec[1].map((t,i)=>`$${i+1}::${t}`).join(",")}) r`,args)).rows[0].r;
 }
 globalThis.fetch=async(url,options={})=>{
  const u=new URL(url),method=options.method||"GET";
  network.push({host:u.hostname,path:u.pathname,method});
  const response=x=>new Response(JSON.stringify(x??null),{headers:{"content-type":"application/json"}});
  if(u.origin==="https://api.stripe.com"){
   if(stripeTransport)return response(await stripeTransport({path:u.pathname.replace("/v1/",""),method,
    params:Object.fromEntries(new URLSearchParams(options.body||"")),headers:options.headers,query:u.searchParams}));
   if(method!=="GET")throw Error("FINANCIAL_WRITE_FORBIDDEN");
   const item=provider.get(u.pathname.replace("/v1/",""));if(!item)throw Error("UNEXPECTED_PROVIDER_READ");
   return response(item);
  }
  if(u.origin!=="https://zaioadmbhqzeihkvdjsd.supabase.co")throw Error("EXTERNAL_NETWORK_FORBIDDEN");
  if(u.pathname==="/auth/v1/user")return users.has(options.headers.authorization?.slice(7))?
   response(users.get(options.headers.authorization.slice(7))):new Response("{}",{status:401});
  const body=options.body?JSON.parse(options.body):{};
  try{
   if(u.pathname.startsWith("/rest/v1/rpc/"))return response(await rpc(u.pathname.split("/").at(-1),body));
   const table=u.pathname.split("/").at(-1);
   if(legacyRows&&["warboost_pro_grants","warboost_subscriptions"].includes(table)&&method==="GET")
    return response((legacyRows[table]||[]).filter(r=>r.user_id===u.searchParams.get("user_id")?.slice(3)));
   if(table==="warboost_billing_accounts"&&stripeTransport&&method==="GET")
    return response([{user_id:u.searchParams.get("user_id")?.slice(3),stripe_customer_id:"cus_fixture"}]);
   if(!/^wb_launch_[a-z_]+$/.test(table)||method!=="GET")throw Error("UNEXPECTED_REST");
   const args=[],where=[];
   for(const [key,value]of u.searchParams){
    if(["select","order","limit"].includes(key))continue;
    if(!/^[a-z_]+$/.test(key)||!value.startsWith("eq."))throw Error("UNEXPECTED_FILTER");
    args.push(value.slice(3));where.push(key+"=$"+args.length);
   }
   return response((await db.query(`select * from ${table}${where.length?" where "+where.join(" and "):""}`,args)).rows);
  }catch(e){return new Response(JSON.stringify({code:!migration?"PGRST202":e.cause?.code||e.code||"P0001"}),
   {status:!migration?404:400,headers:{"content-type":"application/json"}})}
 };
 async function request(action,input={},who=user,method="POST"){
  const handler=(await import("../../api/pro.js")).default;
  const headers={};
  const req={method,query:method==="GET"||action==="launch_worker"?{action,...input}:{},body:method==="POST"?{action,...input}:undefined,
   headers:{...(who?{authorization:"Bearer "+who.id}:{}),host:"checkout-test.warboost.fr","x-vercel-ip-country":"FR"}};
  const result={status:200,headers};
  const res={setHeader(k,v){headers[k]=v},status(n){result.status=n;return res},
   json(x){result.data=x;return result},send(x){result.bytes=x;return result}};
  await handler(req,res);return result;
 }
 async function accept(who=user){
  const status=await request("launch_status",{},who,"GET");
  const t=status.data.terms,body={confirmed:true,candidate_only:true,request_id:randomUUID(),country:"FR",version:t.version,sha256:t.sha256};
  const r=await request("launch_accept",body,who);return {...r,body,terms:t};
 }
 async function eligible(who=user,country="FR",extra={}){
  const now=Date.now();
  const profile={year:new Date(now).getUTCFullYear(),franchise_fr:true,single_establishment_fr:true,
   destination_option:false,ledger_complete:true,ledger_reviewed_at:new Date(now).toISOString(),
   fr_previous:0,fr_current:0,eu_previous:0,eu_current:0,...extra};
  await db.query("update wb_launch_policy set profile=$1",[JSON.stringify(profile)]);
  const territory=qualifyLaunchTerritory({line1:"1 voie fictive",city:"Ville TEST",postal_code:"75001",country},now);
  await rpc("wb_launch_store_evidence",{p_user:who.id,p_evidence:{country,billing_country:country,network_country:country,
   issuer_country:country,verified_by:"stripe-card+vercel-edge",territory_verified:!!territory.zone,territory,audit_id:randomUUID(),
   territory_address_digest:territory.address_digest,valid_until:territory.valid_until}});
  return profile;
 }
 return {db,user,other,unmarked,provider,network,rpc,request,accept,eligible,
  async close(){globalThis.fetch=previous;await db.close()}};
}

import {PGlite} from "@electric-sql/pglite";
import {readFile} from "node:fs/promises";
import {randomUUID,createHmac} from "node:crypto";
import {contractInterfaceSchema} from "./test-notification-db.mjs";
export async function appFixture({migration=true,history=false}={}){
  const db=new PGlite();await db.exec(contractInterfaceSchema);
  for(const v of ["35_test_contract_operations","36_test_settlement_observations","37_test_smtp_outbox"])
    await db.exec(await readFile(`supabase/migration_v2_5_${v}.sql`,"utf8"));
  const user={id:randomUUID(),email:"holder@example.invalid",app_metadata:{warboost_contract_test:true}},
    other={id:randomUUID(),app_metadata:{warboost_contract_test:true}},unmarked={id:randomUUID(),app_metadata:{}};
  let old;
  if(history){
    old=randomUUID();
    await db.query("insert into warboost_test_contracts(id,user_id,accepted_at) values($1,$2,'2026-12-01')",[old,user.id]);
    for(const kind of ["document","order","withdrawal","cancellation","refund"])
      await db.query(`insert into warboost_test_contract_outbox(contract_id,kind,idempotency_key,state,attempt_count,accepted_at)
        values($1,$2,$3,'accepted',1,now())`,[old,kind,kind+old]);
  }
  if(migration)await db.exec(await readFile("supabase/migration_v2_5_39_test_notification_integration.sql","utf8"));
  await db.query("insert into warboost_billing_accounts values($1,'cus_localfixture')",[user.id]);
  await db.query("insert into warboost_subscriptions values($1,'sub_localfixture',false,'active',false,now())",[user.id]);
  const price={object:"price",id:"price_localfixture",product:"prod_localfixture",active:true,livemode:false,
    unit_amount:499,currency:"eur",tax_behavior:"inclusive",type:"recurring",billing_scheme:"per_unit",
    recurring:{interval:"month",interval_count:1,usage_type:"licensed"}};
  const provider=new Map([
    ["customers/cus_localfixture",{object:"customer",id:"cus_localfixture",livemode:false,metadata:{warboost_user_id:user.id}}],
    ["subscriptions/sub_localfixture",{object:"subscription",id:"sub_localfixture",customer:"cus_localfixture",livemode:false,
      metadata:{warboost_user_id:user.id},status:"active",latest_invoice:"in_localfixture",
      items:{has_more:false,data:[{quantity:1,price,current_period_end:1800000000}]}}],
    ["invoices/in_localfixture",{object:"invoice",id:"in_localfixture",customer:"cus_localfixture",subscription:"sub_localfixture",
      livemode:false,status:"paid",amount_paid:499,total:499,currency:"eur",created:Math.floor(Date.now()/1000)+2,
      charge:"ch_localfixture",payment_intent:"pi_localfixture",lines:{has_more:false,data:[{quantity:1,amount:499,price}]}}],
    ["charges/ch_localfixture",{object:"charge",id:"ch_localfixture",customer:"cus_localfixture",invoice:"in_localfixture",
      livemode:false,amount:499,currency:"eur",paid:true,captured:true,amount_refunded:0,refunded:false,payment_intent:"pi_localfixture"}],
    ["payment_intents/pi_localfixture",{object:"payment_intent",id:"pi_localfixture",customer:"cus_localfixture",
      invoice:"in_localfixture",latest_charge:"ch_localfixture",livemode:false,status:"succeeded",
      amount:499,amount_received:499,currency:"eur"}],
    ["refunds",{object:"list",has_more:false,data:[]}]
  ]);
  const events=new Map(),network=[];
  async function rpc(name,p){
    if(name==="warboost_begin_billing_event"){
      if(events.get(p.p_event_id)==="processed")return {state:"processed"};
      return {state:"claimed"};
    }
    if(name==="warboost_end_billing_event"){events.set(p.p_event_id,p.p_status);return true}
    if(["warboost_lock_billing_account","warboost_unlock_billing_account"].includes(name))return true;
    if(name==="warboost_apply_billing_snapshot"){
      await db.query("update warboost_subscriptions set status=$1 where user_id=$2",[p.p_status,p.p_user_id]);return true;
    }
    if(name==="warboost_test_notification_targets")
      return (await db.query("select warboost_test_notification_targets($1,$2) r",[p.p_user_id,p.p_subscription])).rows[0].r;
    if(name==="warboost_test_reconcile_settlement")
      return (await db.query("select warboost_test_reconcile_settlement($1,$2,$3) r",[p.p_user_id,p.p_contract_id,p.p_proof])).rows[0].r;
    if(name==="warboost_test_contract_action")
      return (await db.query("select warboost_test_contract_action($1,$2,$3) r",[p.p_user_id,p.p_action,p.p_input])).rows[0].r;
    return (await db.query(`select ${name}($1,$2,$3,$4) r`,
      [p.p_user_id,p.p_contract_id,p.p_action,p.p_input])).rows[0].r;
  }
  const tokens=new Map([[user.id,user],[other.id,other],[unmarked.id,unmarked]]);
  const previousFetch=globalThis.fetch;
  globalThis.fetch=async(url,options={})=>{
    const u=new URL(url),method=options.method||"GET";network.push({origin:u.origin,path:u.pathname,method});
    const response=x=>new Response(JSON.stringify(x),{status:200,headers:{"content-type":"application/json"}});
    if(u.origin==="https://api.stripe.com"){
      if(method!=="GET")throw Error("FINANCIAL_WRITE_FORBIDDEN");
      const path=u.pathname.replace("/v1/","");
      if(!provider.has(path))throw Error("UNEXPECTED_PROVIDER_READ");
      return response(provider.get(path));
    }
    if(u.origin!=="https://zaioadmbhqzeihkvdjsd.supabase.co")throw Error("EXTERNAL_NETWORK_FORBIDDEN");
    if(u.pathname==="/auth/v1/user"){
      const found=tokens.get(options.headers.authorization.replace("Bearer ",""));
      return found?response(found):new Response("{}",{status:401});
    }
    const body=options.body?JSON.parse(options.body):{};
    try{
      if(u.pathname.startsWith("/rest/v1/rpc/"))return response(await rpc(u.pathname.split("/").at(-1),body));
      const table=u.pathname.split("/").at(-1);
      if(table==="warboost_billing_events"&&method==="PATCH")return response([]);
      if(table==="warboost_test_contract_events"){
        return response((await db.query(`select contract_id from warboost_test_contract_events
          where kind='order' and payload->>'subscription_id'=$1`,
          [(u.searchParams.get("payload->>subscription_id")||"").replace(/^eq\./,"")])).rows);
      }
      if(table==="warboost_test_terms"&&method==="POST"){
        await db.query(`insert into warboost_test_terms(version,locale,content,sha256,approved_test)
          values($1,$2,$3,$4,$5) on conflict do nothing`,[body.version,body.locale,body.content,body.sha256,body.approved_test]);return response([]);
      }
      if(!["warboost_test_terms","warboost_test_contracts","warboost_billing_accounts","warboost_subscriptions"].includes(table))
        throw Error("UNEXPECTED_DATABASE_PATH");
      const clauses=[],args=[];
      for(const [key,value] of u.searchParams){
        if(["id","user_id","version","locale","approved_test","stripe_customer_id"].includes(key)){
          args.push(value.replace(/^eq\./,""));clauses.push(`${key}=$${args.length}`);
        }
      }
      const rows=(await db.query(`select * from ${table}${clauses.length?" where "+clauses.join(" and "):""}
        ${table==="warboost_test_terms"?"order by created_at desc":""}`,args)).rows;
      return response(rows);
    }catch(e){
      return new Response(JSON.stringify({code:e.message.includes("does not exist")?"PGRST202":"P0001",message:e.message}),{
        status:400,headers:{"content-type":"application/json"}});
    }
  };
  const {default:handler}=await import("../../api/pro.js");
  async function request(action,input={},actor=user,method="POST"){
    let result,status=200,bytes;const headers={};
    await handler({method,query:method==="GET"?{action,...input}:{},
      headers:actor?{authorization:"Bearer "+actor.id}:{},body:{action,...input}},
    {setHeader(k,v){headers[k]=v},status(n){status=n;return this},
      json(x){result=x;return this},send(x){bytes=x;return this}});
    return {status,data:result,bytes,headers};
  }
  async function accept(){
    const offer=(await request("contract_test_initialize")).data.offer;
    const body={request_id:randomUUID(),version:offer.version,locale:"fr",sha256:offer.sha256,confirmed:true};
    const accepted=await request("contract_test_accept",body);
    if(accepted.status!==200)throw Error("LOCAL_ACCEPT_FAILED_"+accepted.data?.error);
    return {contract_id:accepted.data.contract_id,offer,body};
  }
  async function webhook(type="invoice.paid",{signature=true,live=false}={}){
    const object=type==="customer.subscription.deleted"?
      provider.get("subscriptions/sub_localfixture"):provider.get("invoices/in_localfixture");
    const raw=JSON.stringify({id:"evt_"+randomUUID().replaceAll("-",""),type,created:Math.floor(Date.now()/1000),
      livemode:live,data:{object}});
    const t=Math.floor(Date.now()/1000);
    const v=createHmac("sha256","whsec_local_fixture_only").update(t+"."+raw).digest("hex");
    const {processWebhook}=await import("../../lib/commercial-pro.js");
    return processWebhook(raw,`t=${t},v1=${signature?v:"0".repeat(64)}`,"test");
  }
  function settled(){
    provider.get("subscriptions/sub_localfixture").status="canceled";
    Object.assign(provider.get("charges/ch_localfixture"),{refunded:true,amount_refunded:499});
    provider.get("refunds").data=[{object:"refund",id:"re_localfixture",charge:"ch_localfixture",
      payment_intent:"pi_localfixture",amount:499,currency:"eur",status:"succeeded",livemode:false}];
  }
  return {db,user,other,unmarked,old,provider,events,network,rpc,request,accept,webhook,settled,
    async close(){globalThis.fetch=previousFetch;await db.close()}};
}

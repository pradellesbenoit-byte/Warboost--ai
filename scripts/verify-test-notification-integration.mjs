import test from "node:test";
import assert from "node:assert/strict";
import {createHash,randomUUID} from "node:crypto";
import {readFile} from "node:fs/promises";
import {appFixture} from "./fixtures/test-notification-app.mjs";

// Replace, never inspect/copy real credentials. All HTTP calls are intercepted
// by the local fixture, which rejects financial writes and unknown hosts.
const fixtureKey=role=>Buffer.from(JSON.stringify({alg:"HS256"})).toString("base64url")+"."+
  Buffer.from(JSON.stringify({ref:"zaioadmbhqzeihkvdjsd",role})).toString("base64url")+".not_a_valid_signature";
process.env={WARBOOST_COMMERCIAL_MODE:"test",WARBOOST_TEST_CONTRACTS_ENABLED:"true",
  SUPABASE_URL:"https://zaioadmbhqzeihkvdjsd.supabase.co",SUPABASE_SERVICE_ROLE_KEY:fixtureKey("service_role"),
  SUPABASE_ANON_KEY:fixtureKey("anon"),WARBOOST_APP_URL:"https://checkout-test.warboost.fr",
  STRIPE_SECRET_KEY:"sk_test_local_fixture_not_a_credential",STRIPE_WEBHOOK_SECRET:"whsec_local_fixture_only",
  STRIPE_PRICE_PRO_MONTHLY:"price_localfixture",STRIPE_PRODUCT_PRO:"prod_localfixture",VERCEL_ENV:"preview",
  VERCEL_GIT_COMMIT_REF:"warboost-free-account-preview-20261117"};
const {loadReviewTerms,REVIEW_TERMS_VERSION}=await import("../lib/test-contract-review-document.js");
const {SYNTHETIC_TERMS,SYNTHETIC_TERMS_SHA}=await import("../lib/test-contracts.js");
const {createTestNotificationWorker}=await import("../lib/test-notification-integration.js");
const {notificationCopy}=await import("../lib/test-notification-copy.js");
const {commercialConfig}=await import("../lib/stripe-test.js");
const count=async(f,table,where="")=>Number((await f.db.query(`select count(*) n from ${table} ${where}`)).rows[0].n);
async function paid(f){
  const a=await f.accept();await f.webhook();return a;
}
async function allSources(f){
  const a=await paid(f);
  const w=await f.request("contract_test_withdraw",{contract_id:a.contract_id,confirmation_token:randomUUID(),confirmed:true});
  assert.equal(w.status,200);
  f.settled();await f.webhook("customer.subscription.deleted");
  return a;
}
test("actual authenticated route archives integrated version, exact legal text and PDF; old acceptance untouched",async()=>{
  const f=await appFixture();try{
    await f.db.query(`insert into warboost_test_terms(version,locale,content,sha256,approved_test)
      values($1,'fr',$2,$3,true)`,[SYNTHETIC_TERMS.version,SYNTHETIC_TERMS.content,SYNTHETIC_TERMS_SHA]);
    const old=await f.request("contract_test_accept",{request_id:randomUUID(),version:SYNTHETIC_TERMS.version,
      locale:"fr",sha256:SYNTHETIC_TERMS_SHA,confirmed:true});
    assert.equal(old.status,200);
    const a=await f.accept();assert.equal(a.offer.version,REVIEW_TERMS_VERSION);
    for(const t of ["NON CONTRACTUEL / TEST","CM2C","49 rue de Ponthieu","4,99","scans gratuits"])
      assert.ok(a.offer.content.includes(t),t);
    assert.equal(createHash("sha256").update(a.offer.content).digest("hex"),a.offer.sha256);
    const replay=await f.request("contract_test_accept",a.body);assert.equal(replay.data.contract_id,a.contract_id);
    const doc=await f.request("contract_test_document",{contract_id:a.contract_id},f.user,"GET");
    assert.equal(doc.data.contract.terms_content,a.offer.content);
    assert.equal((await f.db.query("select terms_sha256 from warboost_test_contracts where id=$1",[old.data.contract_id])).rows[0].terms_sha256,SYNTHETIC_TERMS_SHA);
    const pdf=await f.request("contract_test_pdf",{contract_id:a.contract_id},f.user,"GET");
    assert.equal(pdf.status,200);assert.equal(pdf.bytes.subarray(0,5).toString(),"%PDF-");
    assert.ok(pdf.bytes.length>10000);
    await assert.rejects(f.db.exec("update warboost_test_contracts set terms_content='changed'"),/IMMUTABLE/);
    assert.equal(f.network.filter(r=>r.origin==="https://api.stripe.com").length,0);
  }finally{await f.close()}
});
test("real route denies anonymous, unmarked and other holder; hashes/explicit consent and SQL RLS remain required",async()=>{
  const f=await appFixture();try{
    const a=await f.accept();
    for(const actor of [null,f.unmarked,f.other]){
      const r=await f.request("contract_test_notifications",{contract_id:a.contract_id},actor,"GET");
      assert.ok(r.status>=400);assert.equal(r.data.jobs,undefined);
    }
    for(const patch of [{sha256:"0".repeat(64)},{confirmed:false}])
      assert.ok((await f.request("contract_test_accept",{...a.body,...patch})).status>=400);
    const forbidden=await f.request("contract_test_simulate_notifications",
      {contract_id:a.contract_id,confirmed:true,to:"client@example.org"});
    assert.equal(forbidden.status,403);
    const app=process.env.WARBOOST_APP_URL;
    try{
      process.env.WARBOOST_APP_URL="https://warboost.fr";
      assert.equal((await f.request("contract_test_simulate_notifications",
        {contract_id:a.contract_id,confirmed:true})).status,403);
    }finally{process.env.WARBOOST_APP_URL=app}
    for(const role of ["anon","authenticated"]){
      for(const table of ["policy","jobs","events"])
        assert.equal((await f.db.query(`select has_table_privilege('${role}','warboost_test_notification_${table}','SELECT') x`)).rows[0].x,false);
      assert.equal((await f.db.query(`select has_function_privilege('${role}',
        'warboost_test_notification_action(uuid,uuid,text,jsonb)','EXECUTE') x`)).rows[0].x,false);
    }
  }finally{await f.close()}
});
test("signed existing webhook and authenticated withdrawal/observation enqueue all five notifications automatically",async()=>{
  const f=await appFixture();try{
    const a=await allSources(f);
    assert.equal(await count(f,"warboost_test_notification_jobs"),5);
    assert.equal(await count(f,"warboost_test_contract_outbox"),5);
    const status=await f.request("contract_test_notifications",{contract_id:a.contract_id},f.user,"GET");
    assert.equal(status.status,200);assert.equal(status.data.jobs.length,5);
    assert.ok(status.data.jobs.every(j=>j.state==="queued"));
    assert.equal((await f.db.query("select status from warboost_subscriptions")).rows[0].status,"canceled");
    await f.webhook();await f.request("contract_test_operations",{contract_id:a.contract_id},f.user,"GET");
    assert.equal(await count(f,"warboost_test_notification_jobs"),5);
    assert.ok(f.network.filter(n=>n.origin==="https://api.stripe.com").every(n=>n.method==="GET"));
  }finally{await f.close()}
});
test("separate route concurrently drains durable jobs once and never labels simulation SMTP accepted or received",async()=>{
  const f=await appFixture();try{
    const a=await allSources(f),input={contract_id:a.contract_id,confirmed:true};
    const responses=await Promise.all([f.request("contract_test_simulate_notifications",input),
      f.request("contract_test_simulate_notifications",input)]);
    assert.ok(responses.every(r=>r.status===200),JSON.stringify(responses.map(r=>r.data)));
    assert.equal(await count(f,"warboost_test_notification_jobs","where state='simulated'"),5);
    assert.equal(await count(f,"warboost_test_notification_events","where kind='claimed'"),5);
    assert.equal(await count(f,"warboost_test_notification_events","where kind='simulated'"),5);
    assert.equal(await count(f,"warboost_test_contract_outbox","where state='accepted' or attempt_count<>0"),0);
    assert.ok(responses.every(r=>r.data.email_sent===false&&r.data.email_received===false));
    const again=await f.request("contract_test_simulate_notifications",input);
    assert.equal(again.data.results.length,0);
    await assert.rejects(f.db.exec("update warboost_test_notification_jobs set source_payload='{}'"),/IMMUTABLE_NOTIFICATION/);
  }finally{await f.close()}
});
test("five historical accepted messages remain untouched even on new observations and worker activation",async()=>{
  const f=await appFixture({history:true});try{
    const before=(await f.db.query("select * from warboost_test_contract_outbox order by kind")).rows;
    await f.db.query(`insert into warboost_test_settlement_observations(contract_id,proof,source)
      values($1,$2,'external')`,[f.old,{livemode:false,amount:499,currency:"eur",
        refunded:true,refund_status:"succeeded",cancellation_verified:true}]);
    await f.request("contract_test_simulate_notifications",{contract_id:f.old,confirmed:true});
    assert.deepEqual((await f.db.query("select * from warboost_test_contract_outbox order by kind")).rows,before);
    assert.equal(await count(f,"warboost_test_notification_jobs"),0);
  }finally{await f.close()}
});
test("bad signatures, LIVE events, wrong owner and amount never produce an order source",async()=>{
  const f=await appFixture();try{
    await f.accept();
    await assert.rejects(f.webhook("invoice.paid",{signature:false}),{code:"INVALID_WEBHOOK_SIGNATURE"});
    await assert.rejects(f.webhook("invoice.paid",{live:true}),{code:"STRIPE_LIVE_EVENT_REJECTED"});
    const sub=f.provider.get("subscriptions/sub_localfixture"),owner=sub.metadata.warboost_user_id;
    sub.metadata.warboost_user_id=f.other.id;
    await assert.rejects(f.webhook(),{code:"TEST_ORDER_NOT_VERIFIED"});
    sub.metadata.warboost_user_id=owner;
    f.provider.get("invoices/in_localfixture").total=500;
    await assert.rejects(f.webhook(),{code:"TEST_ORDER_NOT_VERIFIED"});
    f.provider.get("invoices/in_localfixture").total=499;
    f.provider.get("invoices/in_localfixture").created=Math.floor(Date.now()/1000)-86400;
    await assert.rejects(f.webhook(),{code:"ORDER_PREDATES_ACCEPTANCE"});
    assert.equal(await count(f,"warboost_test_contract_events","where kind='order'"),0);
    assert.equal(await count(f,"warboost_test_notification_jobs","where kind='order'"),0);
  }finally{await f.close()}
});
test("source and outbox roll back together if enqueue fails; ambiguous contract never chosen at random",async()=>{
  const f=await appFixture();try{
    await f.db.exec(`create function local_fail_job() returns trigger language plpgsql as $$
      begin raise exception 'LOCAL_QUEUE_FAILURE';end $$;
      create trigger local_failure before insert on warboost_test_notification_jobs for each row execute function local_fail_job();`);
    await assert.rejects(f.accept(),/LOCAL_ACCEPT_FAILED/);
    assert.equal(await count(f,"warboost_test_contracts"),0);
    assert.equal(await count(f,"warboost_test_contract_outbox"),0);
    await f.db.exec("drop trigger local_failure on warboost_test_notification_jobs");
    await f.accept();await f.accept();
    await assert.rejects(f.webhook(),{code:"TEST_NOTIFICATION_CONTRACT_AMBIGUOUS"});
    assert.equal(await count(f,"warboost_test_contract_events","where kind='order'"),0);
  }finally{await f.close()}
});
test("missing new migration is reported, not disguised as an operational notification queue",async()=>{
  const f=await appFixture({migration:false});try{
    const a=await f.accept();
    const r=await f.request("contract_test_notifications",{contract_id:a.contract_id},f.user,"GET");
    assert.equal(r.status,200);assert.equal(r.data.schema_ready,false);
    assert.equal(r.data.error,"TEST_NOTIFICATION_MIGRATION_REQUIRED");
    await f.webhook();assert.equal(await count(f,"warboost_test_contract_events","where kind='order'"),0);
  }finally{await f.close()}
});
test("lost finish cannot replay a reserved job after recreating a worker",async()=>{
  const f=await appFixture();try{
    const a=await f.accept();let calls=0,lost=true;
    const options={rpc:async(n,p)=>{
      if(p.p_action==="finish"&&lost){lost=false;throw Error("LOCAL_FINISH_LOST")}return f.rpc(n,p)},
      document:async()=> (await f.request("contract_test_document",{contract_id:a.contract_id},f.user,"GET")).data,
      assertIsolation:()=>{},capture:async()=>{calls++}};
    await assert.rejects(createTestNotificationWorker(options)(f.user,{contract_id:a.contract_id,confirmed:true}),/LOCAL_FINISH_LOST/);
    await createTestNotificationWorker(options)(f.user,{contract_id:a.contract_id,confirmed:true});
    assert.equal(calls,1);
    const status=await f.request("contract_test_notifications",{contract_id:a.contract_id},f.user,"GET");
    assert.equal(status.data.jobs[0].state,"indeterminate");
  }finally{await f.close()}
});
test("capture failure becomes indeterminate and is never retried or marked sent",async()=>{
  const f=await appFixture();try{
    const a=await f.accept();let calls=0;
    const options={rpc:f.rpc,assertIsolation:()=>{},
      document:async()=>(await f.request("contract_test_document",{contract_id:a.contract_id},f.user,"GET")).data,
      capture:async()=>{calls++;throw Error("LOCAL_CAPTURE_FAILED")}};
    const input={contract_id:a.contract_id,confirmed:true};
    const result=await createTestNotificationWorker(options)(f.user,input);
    assert.equal(result.results[0].state,"indeterminate");
    assert.equal(result.email_sent,false);assert.equal(result.email_received,false);
    await createTestNotificationWorker(options)(f.user,input);assert.equal(calls,1);
  }finally{await f.close()}
});
test("partial/ambiguous provider refund never queues refund confirmation",async()=>{
  const f=await appFixture();try{
    const a=await paid(f);f.settled();
    f.provider.get("refunds").data[0].amount=250;
    const r=await f.request("contract_test_operations",{contract_id:a.contract_id},f.user,"GET");
    assert.ok(r.status>=400);assert.equal(await count(f,"warboost_test_notification_jobs","where kind='refund'"),0);
  }finally{await f.close()}
});
test("all existing locales have capture labels; no deployment, country, LIVE or financial flow unlocked",async()=>{
  const locales=["fr","en-GB","en-US","es","it","de","pt","nl","zh","ja","ru","ar","pl","tr","ko","vi","th","id","uk","ro","el","cs","sv"];
  for(const locale of locales)assert.ok(Object.values(notificationCopy(locale)).every(v=>typeof v==="string"&&v.length>5));
  const config=commercialConfig();assert.equal(config.live_payments_enabled,false);
  assert.equal(config.activation_requirements.live.precharge_country_guard,false);
  const v=JSON.parse(await readFile("vercel.json","utf8"));
  assert.equal(v.git.deploymentEnabled["warboost-free-account-preview-20261117"],false);
  const ui=await readFile("lib/test-contract-ui.js","utf8");
  assert.match(ui,/contract_test_simulate_notifications/);
  const terms=await loadReviewTerms();
  assert.equal(terms.approved_test,true);assert.match(terms.content,/NON CONTRACTUEL \/ TEST/);
  assert.ok(terms.content.includes("CM2C"));assert.ok(terms.content.length<200000);
});
test("unrelated legacy TEST invoice without a newly eligible contract keeps its original webhook flow",async()=>{
  const f=await appFixture();try{
    delete f.provider.get("subscriptions/sub_localfixture").metadata.warboost_user_id;
    const result=await f.webhook();assert.equal(result.processed,true);
    assert.equal(await count(f,"warboost_test_notification_jobs"),0);
  }finally{await f.close()}
});

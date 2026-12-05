// New targeted checks only. All provider traffic is simulated and bounded.
import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID,createHash} from "node:crypto";
import {readFile,writeFile,mkdtemp,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {execFileSync} from "node:child_process";
import {PGlite} from "@electric-sql/pglite";
import {acceptedContractPdf} from "../lib/test-contract-pdf.js";
import {verifiedInvoicePdfUrl,verifiedHostedInvoiceUrl,officialInvoicePdf} from "../lib/test-contract-documents.js";
import {createTestContractService,SYNTHETIC_TERMS,SYNTHETIC_TERMS_SHA,CONTRACT_LOCALES,requireTestContracts} from "../lib/test-contracts.js";
import {createWithdrawalProcessor,testMailCapability,withdrawalOperatorAvailable,requireWithdrawalOperator} from "../lib/test-contract-operations.js";
import {AUTHORIZED_TEST_OPERATION as scope} from "../lib/test-contract-scope.js";
import {getTestOperationCopy} from "../lib/test-contract-operation-copy.js";
import {fetchAuthenticatedTestPdf} from "../lib/test-contract-download.js";
import {providerRequest} from "../lib/stripe-test.js";
import handler from "../api/pro.js";

async function callApi({method="GET",query={},headers={},body}={}){
  const url=new URL("https://warboost.test/api/pro");
  for(const [key,value] of Object.entries(query))url.searchParams.set(key,String(value));
  const request=new Request(url,{method,headers,
    ...(method==="GET"?{}:{body:JSON.stringify(body||{})})});
  const response=await handler.fetch(request);
  const contentType=response.headers.get("content-type")||"";
  const result=contentType.includes("application/pdf")?
    Buffer.from(await response.arrayBuffer()):await response.json();
  return {response,result};
}

const owner={id:randomUUID(),email:scope.email,app_metadata:{warboost_contract_test:true}};
const other={id:randomUUID(),email:"other@example.invalid",app_metadata:{warboost_contract_test:true}};
const contract={id:scope.contract_id,user_id:owner.id,terms_version:SYNTHETIC_TERMS.version,
  locale:"fr",terms_content:SYNTHETIC_TERMS.content,terms_sha256:SYNTHETIC_TERMS_SHA,accepted_at:"2026-12-02T10:00:00.000Z"};
const price={id:"price_fixture",product:"prod_fixture",livemode:false,active:true,unit_amount:499,currency:"eur",
  type:"recurring",billing_scheme:"per_unit",tax_behavior:"inclusive",recurring:{interval:"month",interval_count:1,usage_type:"licensed"}};
const invoice=()=>({object:"invoice",id:scope.invoice_id,customer:scope.customer_id,subscription:scope.subscription_id,
  livemode:false,status:"paid",amount_paid:499,total:499,currency:"eur",created:1796205660,
  charge:"ch_fixture",invoice_pdf:"https://pay.stripe.com/invoice/acct_fixture/test_fixture/pdf?s=synthetic",
  hosted_invoice_url:"https://invoice.stripe.com/i/acct_fixture/test_fixture",
  lines:{has_more:false,data:[{quantity:1,amount:499,price}]}});
const subscription=()=>({object:"subscription",id:scope.subscription_id,customer:scope.customer_id,
  status:"active",livemode:false,metadata:{warboost_user_id:owner.id},latest_invoice:scope.invoice_id});
const customer=()=>({object:"customer",id:scope.customer_id,livemode:false,metadata:{warboost_user_id:owner.id}});
const events=[{id:scope.order_id,kind:"order",payload:{invoice_id:scope.invoice_id,customer_id:scope.customer_id,subscription_id:scope.subscription_id}},
  {id:scope.withdrawal_id,kind:"withdrawal",payload:{refund_status:"pending_manual_test_review"}}];
const document=()=>({contract:{...contract},events:structuredClone(events)});
const savedEnv=process.env,originalFetch=globalThis.fetch;
process.env={PATH:savedEnv.PATH,WARBOOST_COMMERCIAL_MODE:"test",WARBOOST_TEST_CONTRACTS_ENABLED:"true",
  SUPABASE_URL:"https://zaioadmbhqzeihkvdjsd.supabase.co",SUPABASE_SERVICE_ROLE_KEY:"synthetic",
  SUPABASE_ANON_KEY:"synthetic",WARBOOST_APP_URL:"https://checkout-test.warboost.fr",
  STRIPE_PRICE_PRO_MONTHLY:price.id,STRIPE_PRODUCT_PRO:"prod_fixture",
  STRIPE_SECRET_KEY:"sk_test_synthetic",STRIPE_WEBHOOK_SECRET:"synthetic",
  WARBOOST_TEST_WITHDRAWAL_EXECUTION_ENABLED:"true",WARBOOST_TEST_WITHDRAWAL_OPERATOR_UUID:owner.id};
globalThis.fetch=async()=>{throw new Error("UNEXPECTED_EXTERNAL_NETWORK")};
test.after(()=>{process.env=savedEnv;globalThis.fetch=originalFetch});

test("Unicode PDF embeds font, exact accepted text, metadata; original proof unchanged",async()=>{
  assert.equal(SYNTHETIC_TERMS_SHA,"2dc53fd8946cbf56715936345e40522a0f1a61b066ce7ddaa4f74c52df388e9a",
    "accepted protocol at the approved base must remain byte-identical");
  const doc=document(),before=JSON.stringify(doc),dir=await mkdtemp(join(tmpdir(),"wb-pdf-"));
  try{
    const bytes=await acceptedContractPdf(doc);
    assert.equal(bytes.subarray(0,8).toString(),"%PDF-1.7");
    assert.match(bytes.toString("latin1"),/FontFile2/);assert.match(bytes.toString("latin1"),/ToUnicode/);
    const path=join(dir,"contract.pdf");await writeFile(path,bytes);
    const extracted=execFileSync("pdftotext",["-raw",path,"-"],{encoding:"utf8"});
    const normalize=s=>s.replace(/\s+/gu," ").trim();
    assert.ok(normalize(extracted).includes(normalize(doc.contract.terms_content)));
    for(const s of ["NON CONTRACTUEL / TEST",contract.terms_version,"Langue : fr",contract.accepted_at,"rétractation","immuable"])
      assert.ok(extracted.includes(s),s);
    assert.equal(JSON.stringify(doc),before);
    const unicode="Été — € œ ç Ελληνικά Україна".repeat(8);
    const u={contract:{...contract,terms_content:unicode,terms_sha256:createHash("sha256").update(unicode).digest("hex")}};
    await writeFile(path,await acceptedContractPdf(u));
    assert.ok(normalize(execFileSync("pdftotext",["-raw",path,"-"],{encoding:"utf8"})).includes(normalize(unicode)));
  }finally{await rm(dir,{recursive:true,force:true})}
});
test("PDF refuses corrupted proof, missing timestamp, unapproved locale, missing glyph",async()=>{
  for(const patch of [{terms_content:contract.terms_content+"!"},{accepted_at:"bad"},{locale:"ar"}]){
    await assert.rejects(acceptedContractPdf({contract:{...contract,...patch}}));
  }
  const unsupported="漢".repeat(110);
  await assert.rejects(acceptedContractPdf({contract:{...contract,terms_content:unsupported,
    terms_sha256:createHash("sha256").update(unsupported).digest("hex")}}),{code:"TEST_PDF_GLYPH_UNSUPPORTED"});
});
test("official Stripe PDF URL denies arbitrary hosts, credentials and non-PDF bytes",async()=>{
  verifiedInvoicePdfUrl(invoice().invoice_pdf);
  for(const url of ["https://evil.invalid/invoice/a/b/pdf","https://pay.stripe.com.evil.invalid/invoice/a/b/pdf",
    "http://pay.stripe.com/invoice/a/b/pdf","https://a@pay.stripe.com/invoice/a/b/pdf","https://pay.stripe.com:444/invoice/a/b/pdf",
    "https://pay.stripe.com/invoice/a/b/pdf#x","https://pay.stripe.com/other"])
    assert.throws(()=>verifiedInvoicePdfUrl(url));
  const opts=[];
  const bytes=await officialInvoicePdf(invoice().invoice_pdf,{fetcher:async(u,o)=>{
    opts.push(o);return new Response("%PDF-1.7\nfixture",{headers:{"content-type":"application/pdf"}})}});
  assert.equal(bytes.subarray(0,5).toString(),"%PDF-");assert.equal(opts[0].redirect,"manual");
  for(const response of [new Response("html"),new Response("not a PDF",{headers:{"content-type":"application/pdf"}}),
    new Response("",{status:302,headers:{location:"https://evil.invalid"}}),
    new Response(new Uint8Array(5*1024*1024+1),{headers:{"content-type":"application/pdf"}})]){
    await assert.rejects(officialInvoicePdf(invoice().invoice_pdf,{fetcher:async()=>response}));
  }
});
test("official Stripe redirects are bounded, checked before fetch, MIME and network errors stay safe",async()=>{
  const calls=[];
  const pdf=await officialInvoicePdf(invoice().invoice_pdf,{fetcher:async(u,o)=>{
    calls.push(u);assert.equal(o.redirect,"manual");assert.equal(o.headers,undefined);
    return calls.length===1?new Response(null,{status:302,headers:{location:"https://invoice.stripe.com/i/acct_fixture/test_fixture/pdf?s=synthetic"}}):
      new Response("%PDF-1.7\nfixture",{headers:{"content-type":"application/octet-stream"}});
  }});
  assert.equal(calls.length,2);assert.equal(pdf.subarray(0,5).toString(),"%PDF-");
  for(const location of ["https://evil.invalid/invoice/a/b/pdf","http://pay.stripe.com/invoice/a/b/pdf",
    "https://pay.stripe.com@evil.invalid/invoice/a/b/pdf","https://files.stripe.com/unknown",
    "https://a@invoice.stripe.com/i/a/b/pdf","https://invoice.stripe.com/i/a/b/pdf#bad",
    "https://invoice.stripe.com:444/i/a/b/pdf"]){
    let fetched=0;
    await assert.rejects(officialInvoicePdf(invoice().invoice_pdf,{fetcher:async()=>{
      fetched++;return new Response(null,{status:302,headers:{location}});
    }}),{code:"TEST_INVOICE_PDF_UNAVAILABLE"});
    assert.equal(fetched,1);
  }
  let hops=0;
  await assert.rejects(officialInvoicePdf(invoice().invoice_pdf,{fetcher:async()=>{
    hops++;return new Response(null,{status:307,headers:{location:"/invoice/a/b/pdf"}});
  }}));assert.equal(hops,4);
  await assert.rejects(officialInvoicePdf(invoice().invoice_pdf,{fetcher:async()=>{
    throw Error("private signed URL must not be reflected");
  }}),e=>e.code==="TEST_INVOICE_PDF_UNAVAILABLE"&&!e.message.includes("signed"));
});
test("hosted invoice URL accepts only official invoice pages, never arbitrary URLs",()=>{
  for(const value of [invoice().hosted_invoice_url,"https://pay.stripe.com/invoice/acct_fixture/test_fixture?s=synthetic"])
    assert.equal(verifiedHostedInvoiceUrl(value),value);
  for(const value of [null,"https://evil.invalid/i/a","javascript:alert(1)","https://invoice.stripe.com.evil.invalid/i/a",
    "https://x@invoice.stripe.com/i/a","http://invoice.stripe.com/i/a","https://invoice.stripe.com:444/i/a",
    invoice().invoice_pdf,"https://invoice.stripe.com/i/a#x"])
    assert.throws(()=>verifiedHostedInvoiceUrl(value));
});

function serviceFixture({invoicePatch={},subPatch={},customerPatch={},docPatch={},rpc:overrideRpc}={}){
  const paths=[];
  const service=createTestContractService({
    db:async path=>path.startsWith("warboost_test_contracts")?(path.includes(owner.id)?[{id:scope.contract_id}]:[]):[],
    row:async table=>table==="warboost_billing_accounts"?{stripe_customer_id:scope.customer_id}:
      {stripe_subscription_id:scope.subscription_id,livemode:false},
    rpc:overrideRpc||(async(name,p)=>{assert.equal(name,"warboost_test_contract_action");assert.equal(p.p_action,"document");return {...document(),...docPatch}}),
    provider:async(path,options)=>{
      paths.push({path,options});
      if(path.startsWith("customers/"))return {...customer(),...customerPatch};
      if(path.startsWith("subscriptions/"))return {...subscription(),...subPatch};
      if(path.startsWith("invoices/"))return {...invoice(),...invoicePatch};
      throw new Error("UNEXPECTED_PROVIDER_PATH");
    }
  });return {service,paths};
}
test("invoice PDF derives links from stored order, ignores browser invoice and denies other owner before provider",async()=>{
  const {service,paths}=serviceFixture();
  let downloads=0;
  globalThis.fetch=async url=>{assert.equal(url,invoice().invoice_pdf);downloads++;return new Response("%PDF-1.7\nfixture",{headers:{"content-type":"application/pdf"}})};
  try{
    await assert.rejects(service.invoicePdf(other,{contract_id:scope.contract_id}),{code:"CONTRACT_NOT_FOUND"});
    assert.equal(paths.length,0);
    const pdf=await service.invoicePdf(owner,{contract_id:scope.contract_id,invoice_id:"in_attacker"});
    assert.equal(pdf.subarray(0,5).toString(),"%PDF-");
    assert.equal(downloads,1);assert.ok(!paths.some(p=>p.path.includes("attacker")));
  }finally{globalThis.fetch=async()=>{throw new Error("UNEXPECTED_EXTERNAL_NETWORK")}}
});
test("hosted invoice fallback reuses complete ownership chain and ignores arbitrary invoice input",async()=>{
  const f=serviceFixture();
  await assert.rejects(f.service.invoiceLink(other,{contract_id:scope.contract_id}),{code:"CONTRACT_NOT_FOUND"});
  assert.equal(f.paths.length,0);
  assert.deepEqual(await f.service.invoiceLink(owner,{contract_id:scope.contract_id,invoice_id:"in_attacker"}),
    {url:invoice().hosted_invoice_url});
  assert.ok(!f.paths.some(p=>p.path.includes("attacker")));
  for(const patch of [
    {invoicePatch:{livemode:true}},{invoicePatch:{customer:"cus_other"}},
    {invoicePatch:{subscription:"sub_other"}},{invoicePatch:{total:500}},
    {customerPatch:{metadata:{warboost_user_id:other.id}}},{subPatch:{metadata:{}}},
    {invoicePatch:{hosted_invoice_url:"https://evil.invalid/i/a"}}
  ])await assert.rejects(serviceFixture(patch).service.invoiceLink(owner,{contract_id:scope.contract_id}));
});
test("operator availability is server UUID scoped, disabled by default, and never performs an operation",()=>{
  const enabled=process.env.WARBOOST_TEST_WITHDRAWAL_EXECUTION_ENABLED,
    operator=process.env.WARBOOST_TEST_WITHDRAWAL_OPERATOR_UUID;
  const input={contract_id:scope.contract_id};
  try{
    assert.equal(withdrawalOperatorAvailable(owner,input),true);
    for(const user of [other,{...owner,app_metadata:{}},{...owner,email:"wrong@example.invalid"},null])
      assert.equal(withdrawalOperatorAvailable(user,input),false);
    assert.equal(withdrawalOperatorAvailable(owner,{contract_id:randomUUID()}),false);
    assert.throws(()=>requireWithdrawalOperator(owner,input));
    for(const value of ["", "false"]){
      process.env.WARBOOST_TEST_WITHDRAWAL_EXECUTION_ENABLED=value;
      assert.equal(withdrawalOperatorAvailable(owner,input),false);
    }
    process.env.WARBOOST_TEST_WITHDRAWAL_EXECUTION_ENABLED="true";
    process.env.WARBOOST_TEST_WITHDRAWAL_OPERATOR_UUID="not-a-uuid";
    assert.equal(withdrawalOperatorAvailable({...owner,id:"not-a-uuid"},input),false);
  }finally{
    process.env.WARBOOST_TEST_WITHDRAWAL_EXECUTION_ENABLED=enabled;
    process.env.WARBOOST_TEST_WITHDRAWAL_OPERATOR_UUID=operator;
  }
});
for(const [name,patch] of Object.entries({
  live:{invoicePatch:{livemode:true}},invoice:{invoicePatch:{id:"in_other"}},
  customer:{invoicePatch:{customer:"cus_other"}},subscription:{invoicePatch:{subscription:"sub_other"}},
  owner:{customerPatch:{metadata:{warboost_user_id:other.id}}},sub_owner:{subPatch:{metadata:{}}},
  unpaid:{invoicePatch:{status:"open"}},amount:{invoicePatch:{amount_paid:1}},
  time:{invoicePatch:{created:1}},url:{invoicePatch:{invoice_pdf:"https://evil.invalid/pdf"}}
})){
  test("invoice PDF refuses "+name,async()=>assert.rejects(serviceFixture(patch).service.invoicePdf(owner,{contract_id:scope.contract_id})));
}
test("browser binary download preserves bearer auth; logout, account switch and HTML cannot save stale evidence",async()=>{
  let session={user:{id:owner.id},access_token:"synthetic"},called=0;
  const params={action:"contract_test_pdf",contractId:scope.contract_id,getSession:()=>session};
  const good=()=>new Response("%PDF-1.7\nfixture",{headers:{"content-type":"application/pdf"}});
  const blob=await fetchAuthenticatedTestPdf({...params,fetcher:async(url,options)=>{
    called++;assert.ok(!url.includes("synthetic"));assert.equal(options.headers.Authorization,"Bearer synthetic");return good();
  }});
  assert.equal(blob.type,"application/pdf");assert.equal(called,1);
  for(const next of [null,{user:{id:other.id},access_token:"other"},{user:{id:owner.id},access_token:"refreshed"}]){
    session={user:{id:owner.id},access_token:"synthetic"};
    await assert.rejects(fetchAuthenticatedTestPdf({...params,fetcher:async()=>{session=next;return good()}}),/AUTH_CHANGED/);
  }
  session={user:{id:owner.id},access_token:"synthetic"};
  await assert.rejects(fetchAuthenticatedTestPdf({...params,fetcher:async()=>new Response("<html>login</html>")}));
});

// SQL fixtures use the audited v2_5_34 UUID ownership/event schema, not an
// invented substitute interface. No migration or network touches Supabase.
const fixtureSql=`
create role anon; create role authenticated; create role service_role;
create table warboost_test_contracts(id uuid primary key,user_id uuid not null);
create table warboost_test_contract_events(id uuid primary key,contract_id uuid not null references warboost_test_contracts(id),kind text not null,payload jsonb not null);
create function warboost_test_immutable() returns trigger language plpgsql as $$
begin raise exception 'TEST_CONTRACT_IMMUTABLE'; end $$;`;
async function createDb(path){
  const db=new PGlite(path);
  await db.exec(fixtureSql);
  await db.exec(await readFile("supabase/migration_v2_5_35_test_contract_operations.sql","utf8"));
  await db.query("insert into warboost_test_contracts values($1,$2)",[scope.contract_id,owner.id]);
  for(const e of events)await db.query("insert into warboost_test_contract_events values($1,$2,$3,$4)",[e.id,scope.contract_id,e.kind,e.payload]);
  return db;
}
const dbRpc=db=>async(name,p)=>{
  assert.equal(name,"warboost_test_contract_operation");
  const r=await db.query("select warboost_test_contract_operation($1,$2,$3,$4) as result",
    [p.p_user_id,p.p_contract_id,p.p_action,p.p_input]);
  return r.rows[0].result;
};
function withdrawalFixture(rpc,{lostRefund=false,pending=false,listFailure=false,cancelTimeout=false}={}){
  let canceled=false,refunds=[],refundPosts=0,cancels=0,lookupIncomplete=listFailure;
  const paths=[];
  const charge=()=>({object:"charge",id:"ch_fixture",livemode:false,customer:scope.customer_id,invoice:scope.invoice_id,
    amount:499,currency:"eur",paid:true,captured:true,amount_refunded:refunds.some(r=>r.status==="succeeded")?499:0});
  const provider=async(path,options={})=>{
    paths.push({path,options});
    if(path.startsWith("charges/"))return charge();
    if(path.startsWith("subscriptions/")){
      if(options.method==="DELETE"){canceled=true;cancels++;if(cancelTimeout){cancelTimeout=false;throw new Error("TIMEOUT")}}
      return {...subscription(),status:canceled?"canceled":"active"};
    }
    if(path.startsWith("refunds?")){
      if(lookupIncomplete)throw new Error("TIMEOUT");
      return {object:"list",data:structuredClone(refunds),has_more:false};
    }
    if(path==="refunds"&&options.method==="POST"){
      refundPosts++;
      const id=options.params["metadata[warboost_test_operation]"];
      const r={object:"refund",id:"re_fixture",charge:"ch_fixture",amount:499,currency:"eur",
        metadata:{warboost_test_operation:id},status:pending?"pending":"succeeded"};
      assert.equal(options.idempotencyKey,`wb-test-withdrawal-${id}`);
      assert.equal(options.params.amount,"499");refunds.push(r);
      if(lostRefund){lostRefund=false;throw new Error("LOST_RESPONSE")}
      return r;
    }
    throw new Error("UNEXPECTED_PROVIDER_MUTATION");
  };
  const create=()=>createWithdrawalProcessor({rpc,provider,loadLinked:async()=>({
    invoice:invoice(),subscription:{...subscription(),status:canceled?"canceled":"active"},customer:customer()}),document:async()=>document()});
  return {create,paths,stats:()=>({refundPosts,cancels}),setRefunds:r=>{refunds=r},
    completeRefund:()=>refunds.forEach(r=>r.status="succeeded"),fixList:()=>{lookupIncomplete=false}};
}
const input={contract_id:scope.contract_id,confirmed:true};
test("transactional withdrawal: concurrent calls, distinct proofs, idempotent replay, RLS and immutable audit",async()=>{
  const db=await createDb(),rpc=dbRpc(db),f=withdrawalFixture(rpc);
  try{
    const results=await Promise.all([f.create()(owner,input),f.create()(owner,input)]);
    assert.ok(results.some(r=>r.state==="busy"||r.state==="completed"));
    const replay=await f.create()(owner,input);
    assert.equal(replay.refunded,true);assert.equal(replay.cancellation_verified,true);
    assert.deepEqual(f.stats(),{refundPosts:1,cancels:1});
    const audit=await db.query("select kind from warboost_test_operation_events order by created_at,id");
    for(const kind of ["reserved","cancellation_verified","refund_dispatched","refund_observed","completed"])
      assert.ok(audit.rows.some(r=>r.kind===kind),kind);
    await assert.rejects(db.exec("update warboost_test_operation_events set kind='ambiguous'"),/TEST_CONTRACT_IMMUTABLE/);
    await db.exec("set role authenticated");
    await assert.rejects(db.exec("select * from warboost_test_contract_operations"),/permission denied/);
    await assert.rejects(db.query("select warboost_test_contract_operation($1,$2,'status','{}')",[owner.id,scope.contract_id]),/permission denied/);
  }finally{await db.close()}
});
test("lost refund response reconciles across actual database close/reopen without a second POST",async()=>{
  const dir=await mkdtemp(join(tmpdir(),"wb-ledger-"));let db=await createDb(dir);
  let currentRpc=(...args)=>dbRpc(db)(...args);
  const f=withdrawalFixture(currentRpc,{lostRefund:true});
  try{
    await assert.rejects(f.create()(owner,input),{code:"TEST_OPERATION_RECONCILIATION_REQUIRED"});
    await db.close();db=new PGlite(dir);
    assert.equal((await f.create()(owner,input)).refunded,true);
    assert.deepEqual(f.stats(),{refundPosts:1,cancels:1});
  }finally{await db.close();await rm(dir,{recursive:true,force:true})}
});
test("lost cancellation response reconciles; pending refund is never success then recovers by lookup",async()=>{
  const db=await createDb(),f=withdrawalFixture(dbRpc(db),{cancelTimeout:true,pending:true});
  try{
    await assert.rejects(f.create()(owner,input));
    const pending=await f.create()(owner,input);
    assert.equal(pending.refunded,false);assert.equal(pending.cancellation_verified,true);
    f.completeRefund();
    assert.equal((await f.create()(owner,input)).refunded,true);
    assert.deepEqual(f.stats(),{refundPosts:1,cancels:1});
  }finally{await db.close()}
});
test("expired ambiguity, partial/external refunds and incomplete provider list never cause new refund",async()=>{
  for(const kind of ["expired","external","incomplete"]){
    const db=await createDb(),rpc=dbRpc(db),f=withdrawalFixture(rpc,{listFailure:kind==="incomplete"});
    try{
      if(kind==="expired"){
        await rpc("warboost_test_contract_operation",{p_user_id:owner.id,p_contract_id:scope.contract_id,p_action:"reserve",p_input:{withdrawal_id:scope.withdrawal_id}});
        await db.exec("update warboost_test_contract_operations set lease_until=now()-interval '1 second',refund_started_at=now()-interval '24 hours'");
      }
      if(kind==="external")f.setRefunds([{object:"refund",id:"re_external",charge:"ch_fixture",amount:100,currency:"eur",metadata:{},status:"succeeded"}]);
      if(kind==="incomplete")await assert.rejects(f.create()(owner,input));
      else assert.equal((await f.create()(owner,input)).state,"review_required");
      assert.equal(f.stats().refundPosts,0);
    }finally{await db.close()}
  }
});
test("lease fencing rejects old workers; completion requires both independent proofs",async()=>{
  const db=await createDb(),rpc=dbRpc(db);
  const call=(action,extra={})=>rpc("warboost_test_contract_operation",{p_user_id:owner.id,p_contract_id:scope.contract_id,
    p_action:action,p_input:{withdrawal_id:scope.withdrawal_id,...extra}});
  try{
    const a=await call("reserve");
    await assert.rejects(call("completed",{lease_token:a.lease_token}),/PROVIDER_PROOF_REQUIRED/);
    await db.exec("update warboost_test_contract_operations set lease_until=now()-interval '1 second'");
    const b=await call("reserve");assert.notEqual(a.lease_token,b.lease_token);
    await assert.rejects(call("refund_dispatched",{lease_token:a.lease_token}),/OPERATION_LEASE_LOST/);
  }finally{await db.close()}
});
test("operator and scope guards deny before any provider mutation; all environment isolation stays closed",async()=>{
  const db=await createDb(),f=withdrawalFixture(dbRpc(db));
  try{
    await assert.rejects(f.create()(other,input));
    await assert.rejects(f.create()(owner,{...input,confirmed:false}));
    await assert.rejects(f.create()(owner,{...input,contract_id:randomUUID()}));
    assert.equal(f.paths.length,0);
    for(const [key,value] of [["WARBOOST_COMMERCIAL_MODE","live"],["SUPABASE_URL","https://production.invalid"],
      ["WARBOOST_APP_URL","https://warboost.fr"],["WARBOOST_TEST_CONTRACTS_ENABLED","false"]]){
      const before=process.env[key];process.env[key]=value;assert.throws(requireTestContracts);process.env[key]=before;
    }
    assert.equal(testMailCapability().enabled,false);
  }finally{await db.close()}
});
test("mail journal survives retries; no fake provider, send, delivery or reception",async()=>{
  const db=await createDb(),rpc=dbRpc(db);
  const args={p_user_id:owner.id,p_contract_id:scope.contract_id,p_action:"mail_prepare",p_input:{}};
  try{
    const a=await rpc("warboost_test_contract_operation",args),b=await rpc("warboost_test_contract_operation",args);
    assert.equal(a.mail.length,3);assert.deepEqual(a,b);
    for(const m of a.mail){assert.equal(m.state,"blocked_configuration");assert.equal(m.sent_at,null);assert.equal(m.received_at,null)}
    assert.equal((await db.query("select count(*)::integer as n from warboost_test_contract_outbox")).rows[0].n,3);
    assert.deepEqual(testMailCapability().missing,["WARBOOST_TEST_MAIL_ENABLED","WARBOOST_TEST_MAIL_CAPTURE_TO",
      "WARBOOST_TEST_MAIL_OPERATOR_UUID","WARBOOST_TEST_SMTP_USER","WARBOOST_TEST_SMTP_PASSWORD"]);
    await assert.rejects(rpc("warboost_test_contract_operation",{...args,p_user_id:other.id}),/CONTRACT_NOT_FOUND/);
  }finally{await db.close()}
});
test("23 locale labels remain real translations, no technical IDs in browser code; 12 APIs and deployments OFF",async()=>{
  for(const locale of CONTRACT_LOCALES){
    const copy=getTestOperationCopy(locale);assert.equal(Object.keys(copy).length,14);
    for(const s of Object.values(copy))assert.ok(typeof s==="string"&&s.length>4);
    if(locale!=="fr")assert.notEqual(copy.pdf,getTestOperationCopy("fr").pdf);
  }
  const {readdir}=await import("node:fs/promises");
  assert.equal((await readdir("api")).filter(f=>f.endsWith(".js")&&!f.startsWith("_")).length,12);
  const config=JSON.parse(await readFile("vercel.json","utf8"));
  assert.equal(config.git.deploymentEnabled["warboost-free-account-preview-20261117"],false);
  assert.equal(config.git.deploymentEnabled["warboost-ai-preview-a2353d90-20261125"],false);
  for(const file of ["app.js","lib/test-contract-ui.js","lib/test-contract-download.js","lib/test-contract-operation-copy.js"]){
    const source=await readFile(file,"utf8");
    for(const id of [scope.contract_id,scope.email,scope.invoice_id,scope.customer_id])assert.ok(!source.includes(id));
  }
});
test("real HTTP auth routes refuse PDF/operation requests without owner marker or credentials",async()=>{
  const saved=globalThis.fetch;
  globalThis.fetch=async url=>{
    assert.equal(url,"https://zaioadmbhqzeihkvdjsd.supabase.co/auth/v1/user");
    return new Response(JSON.stringify({...owner,app_metadata:{}}),{headers:{"content-type":"application/json"}});
  };
  async function http(token,action,method){
    const {response,result}=await callApi({method,query:{action,contract_id:scope.contract_id},
      body:{action,...input},headers:token?{authorization:`Bearer ${token}`}:{contact:"unused"}});
    return {status:response.status,result};
  }
  try{
    for(const action of ["contract_test_pdf","contract_test_invoice_pdf","contract_test_invoice_link","contract_test_operations"]){
      assert.equal((await http(null,action,"GET")).status,401);
      assert.equal((await http("synthetic",action,"GET")).status,403);
    }
    assert.equal((await http("synthetic","contract_test_execute_withdrawal","POST")).status,403);
  }finally{globalThis.fetch=saved}
});
test("pinned Stripe refund objects without livemode require a verified TEST parent Charge",async()=>{
  const saved=globalThis.fetch,requests=[];
  globalThis.fetch=async(url,options)=>{
    requests.push({url,options});
    if(url.endsWith("/charges/ch_fixture"))return new Response(JSON.stringify({
      object:"charge",id:"ch_fixture",livemode:false}),{headers:{"content-type":"application/json"}});
    return new Response(JSON.stringify({object:"refund",id:"re_fixture",charge:"ch_fixture",amount:499,currency:"eur",status:"succeeded"}),
      {headers:{"content-type":"application/json"}});
  };
  try{
    assert.equal((await providerRequest("refunds",{method:"POST",params:{charge:"ch_fixture",amount:"499"},idempotencyKey:"synthetic-key"})).id,"re_fixture");
    assert.equal(requests.length,2);assert.equal(requests[1].options.headers["Idempotency-Key"],"synthetic-key");
    await assert.rejects(providerRequest("refunds",{method:"POST",params:{charge:"not-a-charge"}}));
    globalThis.fetch=async()=>new Response(JSON.stringify({object:"charge",id:"ch_fixture",livemode:true}));
    await assert.rejects(providerRequest("refunds?charge=ch_fixture"));
  }finally{globalThis.fetch=saved}
});

function heldDraftFixture({patch={},country="FR",phase="initial",historical=false,race=false}={}){
  const policy={id:randomUUID(),mode:"test",status:"reviewed_test",country:"FR",
    tax_regime:"FR_FRANCHISE_CONFIRMED",price_id:price.id,review_sha256:"1".repeat(64)};
  const evidence={id:randomUUID(),user_id:owner.id,policy_id:policy.id,mode:"test",phase,
    subject_reference:scope.contract_id,country,tax_regime:"FR_FRANCHISE_CONFIRMED",total:499,currency:"eur",
    price_id:price.id,revoked:false,verified_at:new Date(Date.now()-1000).toISOString(),
    valid_until:new Date(Date.now()+60000).toISOString(),sources:[
      {kind:"verified_billing_address",country,independent_origin:"address-authority",reference_sha256:"2".repeat(64)},
      {kind:"payment_issuer_country",country,independent_origin:"issuer-authority",reference_sha256:"3".repeat(64)}]};
  const draftId=historical?scope.invoice_id:"in_futureheld",calls=[];
  let footer=null,reads=0;
  const service=createTestContractService({
    db:async path=>{
      if(path.startsWith("warboost_test_contracts"))return [{id:scope.contract_id}];
      if(path.startsWith("warboost_test_charge_evidence"))return [evidence];
      if(path.startsWith("warboost_test_charge_policies"))return [policy];
      throw new Error("UNEXPECTED_DB");
    },
    rpc:async()=>document(),
    row:async table=>table==="warboost_billing_accounts"?{stripe_customer_id:scope.customer_id}:
      {stripe_subscription_id:scope.subscription_id,livemode:false},
    provider:async(path,options={})=>{
      calls.push({path,options});
      if(path.startsWith("prices/"))return price;
      if(path.startsWith("products/"))return {id:"prod_fixture",active:true,livemode:false,tax_code:"txcd_10105001"};
      if(path.startsWith("subscriptions/"))return {...subscription(),latest_invoice:draftId};
      if(path.startsWith("invoices/")){
        if(options.method==="POST"){
          assert.equal(path,`invoices/${draftId}`);
          if(race)throw new Error("DRAFT_CHANGED_BEFORE_UPDATE");
          footer=options.params.footer;
          return {...invoice(),id:draftId,status:"draft",footer};
        }
        reads++;
        return {...invoice(),id:draftId,status:"draft",auto_advance:false,footer,
          customer_address:{country:"FR"},automatic_tax:{enabled:false},default_tax_rates:[],total_tax_amounts:[],...patch};
      }
      throw new Error("UNEXPECTED_PROVIDER");
    }
  });
  return {service,calls,reads:()=>reads};
}
test("eligible held FR drafts get only the invoice-local legal notice, initial and renewal; never finalize or pay",async()=>{
  for(const phase of ["initial","renewal"]){
    const f=heldDraftFixture({phase});
    const result=await f.service.prepareInvoice(owner,{contract_id:scope.contract_id,phase});
    assert.equal(result.status,"TEST_HELD_DRAFT_NOTICE_VERIFIED");
    assert.equal(result.finalized,false);assert.equal(result.debit_authorized,false);
    const writes=f.calls.filter(c=>c.options.method==="POST");
    assert.equal(writes.length,1);assert.match(writes[0].path,/^invoices\//);
    assert.deepEqual(writes[0].options.params,{footer:"TVA non applicable, article 293 B du CGI",auto_advance:"false"});
    assert.equal(f.reads(),2);
    assert.ok(!f.calls.some(c=>/finalize|\/pay|\/send|tax_rates/.test(c.path)));
  }
});
test("French mention refuses historical invoice, unheld/finalized drafts, foreign countries, VAT and stale/raced provider state",async()=>{
  for(const options of [{historical:true},{country:"DE"},{patch:{auto_advance:true}},
    {patch:{status:"paid"}},{patch:{livemode:true}},{patch:{customer:"cus_other"}},
    {patch:{customer_address:{country:"DE"}}},{patch:{automatic_tax:{enabled:true}}},
    {patch:{total_tax_amounts:[{amount:0,tax_rate:"txr_fakezero"}]}},{patch:{default_tax_rates:[{percentage:0}]}},{race:true}]){
    const f=heldDraftFixture(options);
    await assert.rejects(f.service.prepareInvoice(owner,{contract_id:scope.contract_id,phase:"initial"}));
    if(!options.race)assert.equal(f.calls.filter(c=>c.options.method==="POST").length,0);
  }
});
test("authenticated HTTP PDF routes send real PDF bytes, no-store headers and no arbitrary invoice lookup",async()=>{
  const saved=globalThis.fetch,seen=[];let actor=owner;
  globalThis.fetch=async(url,options={})=>{
    seen.push(String(url));
    const u=new URL(url);
    const json=value=>new Response(JSON.stringify(value),{headers:{"content-type":"application/json"}});
    if(u.origin==="https://zaioadmbhqzeihkvdjsd.supabase.co"){
      if(u.pathname==="/auth/v1/user")return json(actor);
      if(u.pathname.endsWith("/warboost_test_contracts"))
        return json(u.searchParams.get("user_id")==="eq."+owner.id?[{id:scope.contract_id}]:[]);
      if(u.pathname.endsWith("/rpc/warboost_test_contract_action"))return json(document());
      if(u.pathname.endsWith("/warboost_billing_accounts"))return json([{stripe_customer_id:scope.customer_id}]);
      if(u.pathname.endsWith("/warboost_subscriptions"))return json([{stripe_subscription_id:scope.subscription_id,livemode:false}]);
    }
    if(u.origin==="https://api.stripe.com"){
      if(u.pathname.includes("/customers/"))return json(customer());
      if(u.pathname.includes("/subscriptions/"))return json(subscription());
      if(u.pathname.includes("/invoices/"))return json(invoice());
    }
    if(String(url)===invoice().invoice_pdf)return new Response("%PDF-1.7\nfixture",{headers:{"content-type":"application/pdf"}});
    throw new Error("UNEXPECTED_EXTERNAL_NETWORK");
  };
  async function request(action){
    const {response,result:body}=await callApi({method:"GET",
      query:{action,contract_id:scope.contract_id,invoice_id:"in_attacker"},
      headers:{authorization:"Bearer synthetic"}});
    return {status:response.status,body,headers:response.headers};
  }
  try{
    for(const action of ["contract_test_pdf","contract_test_invoice_pdf"]){
      const result=await request(action);
      assert.equal(result.status,200);assert.equal(result.body.subarray(0,5).toString(),"%PDF-");
      assert.equal(result.headers.get("Content-Type"),"application/pdf");
      assert.match(result.headers.get("Content-Disposition"),/attachment; filename="[^"]+\.pdf"/);
      assert.match(result.headers.get("Cache-Control"),/no-store/);
      assert.equal(result.headers.get("X-Content-Type-Options"),"nosniff");
    }
    const hosted=await request("contract_test_invoice_link");
    assert.equal(hosted.status,200);assert.equal(hosted.body.url,invoice().hosted_invoice_url);
    assert.match(hosted.headers.get("Cache-Control"),/no-store/);
    assert.ok(!seen.some(u=>u.includes("in_attacker")));
    actor=other;const before=seen.filter(u=>u.startsWith("https://api.stripe.com")).length;
    assert.equal((await request("contract_test_invoice_pdf")).status,404);
    assert.equal((await request("contract_test_invoice_link")).status,404);
    assert.equal(seen.filter(u=>u.startsWith("https://api.stripe.com")).length,before);
  }finally{globalThis.fetch=saved}
});

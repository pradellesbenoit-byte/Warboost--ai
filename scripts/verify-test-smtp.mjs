import test from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {EventEmitter} from "node:events";
import {createHash,randomUUID} from "node:crypto";
import {PGlite} from "@electric-sql/pglite";
import {createTestMailer,smtpConfiguration,testSmtpCapability,mailPayload} from "../lib/test-contract-mail.js";
import {submitOvh} from "../lib/test-mail-smtp.js";
import {MAIL_KINDS,mailCopy} from "../lib/test-mail-copy.js";
import {CONTRACT_LOCALES,SYNTHETIC_TERMS} from "../lib/test-contracts.js";

const saved=process.env,oldFetch=globalThis.fetch,user={id:randomUUID(),app_metadata:{warboost_contract_test:true}},
  contract=randomUUID(),order=randomUUID(),withdrawal=randomUUID();
process.env={PATH:saved.PATH,VERCEL_ENV:"preview",WARBOOST_COMMERCIAL_MODE:"test",
  SUPABASE_URL:"https://zaioadmbhqzeihkvdjsd.supabase.co",WARBOOST_APP_URL:"https://checkout-test.warboost.fr",
  WARBOOST_TEST_MAIL_ENABLED:"true",WARBOOST_TEST_MAIL_CAPTURE_TO:"support@warboost.fr",
  WARBOOST_TEST_MAIL_OPERATOR_UUID:user.id,WARBOOST_TEST_SMTP_USER:"support@warboost.fr",
  WARBOOST_TEST_SMTP_PASSWORD:"synthetic-only-not-a-secret"};
globalThis.fetch=async()=>{throw Error("NO_EXTERNAL_NETWORK")};
test.after(()=>{process.env=saved;globalThis.fetch=oldFetch});
const document={contract:{id:contract,user_id:user.id,terms_content:SYNTHETIC_TERMS.content,
  terms_sha256:createHash("sha256").update(SYNTHETIC_TERMS.content).digest("hex"),
  terms_version:SYNTHETIC_TERMS.version,locale:"fr",accepted_at:"2026-12-02T10:00:00Z"},
  events:[{id:order,kind:"order",created_at:"2026-12-02T11:00:00Z",payload:{total:499,currency:"eur"}},
    {id:withdrawal,kind:"withdrawal",created_at:"2026-12-02T13:29:00Z",payload:{}}]};
const operation={cancellation_verified:true,refunded:true,refund_status:"succeeded"};
const schema=`
create role anon;create role authenticated;create role service_role;
create table warboost_test_contracts(id uuid primary key,user_id uuid not null);
create table warboost_test_contract_events(id uuid primary key,contract_id uuid references warboost_test_contracts(id),kind text,payload jsonb);
create function warboost_test_immutable() returns trigger language plpgsql as $$
begin raise exception 'IMMUTABLE';end $$;
create table warboost_billing_accounts(user_id uuid,stripe_customer_id text);
create table warboost_subscriptions(user_id uuid,stripe_subscription_id text,livemode boolean,status text,cancel_at_period_end boolean,updated_at timestamptz);
`;
async function fixture(){
  const db=new PGlite();await db.exec(schema);
  for(const v of ["35_test_contract_operations","36_test_settlement_observations","37_test_smtp_outbox"])
    await db.exec(await readFile(`supabase/migration_v2_5_${v}.sql`,"utf8"));
  await db.query("insert into warboost_test_contracts values($1,$2)",[contract,user.id]);
  for(const e of document.events)await db.query("insert into warboost_test_contract_events values($1,$2,$3,$4)",
    [e.id,contract,e.kind,e.payload]);
  await db.query("insert into warboost_test_settlement_observations(contract_id,proof,source) values($1,$2,'external')",
    [contract,{livemode:false,currency:"eur",amount:499,refunded:true,refund_status:"succeeded",cancellation_verified:true}]);
  const rpc=async(name,p)=>(await db.query(`select ${name}($1,$2,$3,$4) as r`,
    [p.p_user_id,p.p_contract_id,p.p_action,p.p_input])).rows[0].r;
  const load=async(u)=>{if(u.id!==user.id)throw Error("CONTRACT_NOT_FOUND");return document};
  let calls=0,state="accepted",recordFailure=false;
  const sent=[];
  const mail=createTestMailer({rpc:async(n,p)=>{
    if(recordFailure&&p.p_action==="finish")throw Error("DB_LOST");return rpc(n,p)},
    document:load,operations:async()=>({operation}),submit:async(message,config)=>{
      calls++;sent.push({message,config});await new Promise(r=>setTimeout(r,5));return {state}}});
  const input={contract_id:contract,send:true,confirmed:true,kind:"order",locale:"fr"};
  return {db,rpc,mail,input,sent,calls:()=>calls,setState:x=>{state=x},loseRecord:()=>{recordFailure=true}};
}
test("configuration TEST Preview only, explicit operator and capture; no password in capability",()=>{
  assert.ok(smtpConfiguration());assert.equal(testSmtpCapability(user).send_available,true);
  assert.equal(JSON.stringify(testSmtpCapability(user)).includes("synthetic-only"),false);
  for(const [key,value] of Object.entries({VERCEL_ENV:"production",WARBOOST_COMMERCIAL_MODE:"live",
    SUPABASE_URL:"https://production.invalid",WARBOOST_APP_URL:"https://warboost.fr",
    WARBOOST_TEST_MAIL_ENABLED:"false",WARBOOST_TEST_SMTP_USER:"other@warboost.fr",
    WARBOOST_TEST_MAIL_CAPTURE_TO:"example@example.invalid",WARBOOST_TEST_MAIL_OPERATOR_UUID:"not-uuid"})){
    const before=process.env[key];process.env[key]=value;assert.equal(smtpConfiguration(),null,key);process.env[key]=before;
  }
});
test("atomic reservation survives concurrency, acceptance and restart; never claims reception",async()=>{
  const f=await fixture();
  try{
    assert.equal(f.calls(),0);
    const results=await Promise.all([f.mail(user,f.input),f.mail(user,f.input),f.mail(user,f.input)]);
    assert.equal(f.calls(),1);assert.ok(results.some(x=>x.mail_result.state==="accepted"));
    assert.ok(results.every(x=>x.mail_result.received===false));
    await f.mail(user,f.input);assert.equal(f.calls(),1);
    const row=(await f.db.query("select * from warboost_test_contract_outbox")).rows[0];
    assert.equal(row.state,"accepted");assert.ok(row.accepted_at);assert.equal(row.received_at,null);assert.equal(row.sent_at,null);
    assert.match(f.sent[0].message,/Content-Type: application\/pdf/);assert.match(f.sent[0].message,/Content-Type: application\/json/);
    assert.ok(f.sent[0].message.includes(`Message-ID: ${row.provider_message_id}`));
    assert.equal(f.sent[0].message.includes(process.env.WARBOOST_TEST_SMTP_PASSWORD),false);
    assert.equal(f.sent[0].config.to,"support@warboost.fr");
    await assert.rejects(f.db.exec("delete from warboost_test_mail_events"),/IMMUTABLE/);
    for(const role of ["anon","authenticated"]){
      assert.equal((await f.db.query(`select has_table_privilege('${role}','warboost_test_mail_events','SELECT') x`)).rows[0].x,false);
      assert.equal((await f.db.query(`select has_function_privilege('${role}','warboost_test_mail_action(uuid,uuid,text,jsonb)','EXECUTE') x`)).rows[0].x,false);
    }
  }finally{await f.db.close()}
});
test("missing consent, wrong operator, wrong owner and arbitrary recipient cannot send",async()=>{
  const f=await fixture();
  try{
    for(const patch of [{confirmed:false},{to:"real@example.org"},{recipient:"real@example.org"},{host:"evil.invalid"}])
      await assert.rejects(f.mail(user,{...f.input,...patch}));
    await assert.rejects(f.mail({...user,id:randomUUID()},f.input));
    // Test SQL ownership independently of the server operator guard.
    await assert.rejects(f.rpc("warboost_test_mail_action",{p_user_id:randomUUID(),p_contract_id:contract,p_action:"status",p_input:{}}),/CONTRACT_NOT_FOUND/);
    assert.equal(f.calls(),0);
  }finally{await f.db.close()}
});
for(const state of ["indeterminate","failed_certain","record_lost"]){
  test(`${state}: no implicit retry, even after timeout/restart`,async()=>{
    const f=await fixture();
    try{
      if(state==="record_lost")f.loseRecord();else f.setState(state);
      if(state==="record_lost")await assert.rejects(f.mail(user,f.input),/DB_LOST/);
      else await f.mail(user,f.input);
      await f.mail(user,f.input);assert.equal(f.calls(),1);
      if(state==="failed_certain"){
        f.setState("accepted");await f.mail(user,{...f.input,retry:true});assert.equal(f.calls(),2);
      }else{await f.mail(user,{...f.input,retry:true});assert.equal(f.calls(),1)}
    }finally{await f.db.close()}
  });
}
test("cancellation/refund require persisted verified provider proof, no financial mutation",async()=>{
  const f=await fixture();
  try{
    for(const kind of ["cancellation","refund"])assert.equal((await f.mail(user,{...f.input,kind})).mail_result.state,"accepted");
    const empty=randomUUID();
    await f.db.query("insert into warboost_test_contracts values($1,$2)",[empty,user.id]);
    for(const kind of ["cancellation","refund","order","withdrawal"])
      await assert.rejects(f.rpc("warboost_test_mail_action",{p_user_id:user.id,p_contract_id:empty,p_action:"reserve",
        p_input:{kind,destination_hash:"a".repeat(64),message_sha256:"b".repeat(64)}}),
        /TEST_MAIL_PROVIDER_PROOF_REQUIRED|TEST_MAIL_SOURCE_REQUIRED/);
  }finally{await f.db.close()}
  for(const kind of ["cancellation","refund"])await assert.rejects(mailPayload(document,kind,{}, "fr"),/PROOF_REQUIRED/);
});
for(const locale of CONTRACT_LOCALES)test(`localized TEST payload and exact archived attachment: ${locale}`,async()=>{
  const copy=mailCopy(locale);assert.equal(Object.keys(copy).length,12);
  for(const kind of MAIL_KINDS)assert.ok(copy[kind].length>1);
  const p=await mailPayload(document,"refund",operation,locale);
  assert.ok(p.subject.includes("TEST"));assert.ok(p.subject.includes(copy.refund));
  assert.ok(p.text.includes(document.contract.terms_content));
  assert.equal(p.attachments[0].content.subarray(0,5).toString(),"%PDF-");
  assert.ok(p.attachments[1].content.toString().includes(document.contract.terms_sha256));
});

function smtpFixture({noTLS=false,badCertificate=false,rejectAuth=false,afterData="accept"}={}){
  let auth=false,body=false;const sockets=[];
  class Socket extends EventEmitter{
    constructor(secure=false){super();this.secure=secure;this.authorized=!badCertificate;sockets.push(this)}
    write(s){
      queueMicrotask(()=>{
        if(s.startsWith("EHLO"))this.emit("data",Buffer.from(`250-test\r\n${noTLS?"":"250-STARTTLS\r\n"}250 AUTH PLAIN LOGIN\r\n`));
        else if(s.startsWith("STARTTLS"))this.emit("data",Buffer.from("220 Ready\r\n"));
        else if(s.startsWith("AUTH")){auth=true;assert.equal(this.secure,true);this.emit("data",Buffer.from(rejectAuth?"535 Rejected\r\n":"235 OK\r\n"))}
        else if(s.startsWith("MAIL")||s.startsWith("RCPT"))this.emit("data",Buffer.from("250 OK\r\n"));
        else if(s==="DATA\r\n")this.emit("data",Buffer.from("354 Send\r\n"));
        else{
          body=true;
          if(afterData==="disconnect")this.emit("close");
          else if(afterData==="reject")this.emit("data",Buffer.from("550 Rejected\r\n"));
          else if(afterData==="timeout"){}
          else this.emit("data",Buffer.from("250 queued\r\n"));
        }
      });
    }
    destroy(e){if(e)this.emit("error",e);this.emit("close")}
  }
  return {connect:()=>{const s=new Socket();queueMicrotask(()=>s.emit("data",Buffer.from("220 TEST\r\n")));return s},
    upgrade:()=>{const s=new Socket(true);queueMicrotask(()=>s.emit("secureConnect"));return s},
    timeout:80,auth:()=>auth,body:()=>body};
}
for(const [name,options,state] of [
  ["STARTTLS accepted",{},"accepted"],["TLS unavailable",{noTLS:true},"failed_certain"],
  ["bad certificate",{badCertificate:true},"failed_certain"],["auth rejected",{rejectAuth:true},"failed_certain"],
  ["disconnect after DATA",{afterData:"disconnect"},"indeterminate"],
  ["timeout after DATA",{afterData:"timeout"},"indeterminate"],["explicit rejection",{afterData:"reject"},"failed_certain"]
])test(`SMTP protocol mock: ${name}`,async()=>{
  const f=smtpFixture(options),r=await submitOvh("Subject: TEST\r\n\r\nTEST",smtpConfiguration(),f);
  assert.equal(r.state,state);assert.equal(r.received,false);
  if(options.noTLS||options.badCertificate)assert.equal(f.auth(),false);
});

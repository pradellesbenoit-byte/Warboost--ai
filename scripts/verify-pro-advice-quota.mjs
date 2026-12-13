import test from "node:test";
import assert from "node:assert/strict";
import {reservePaidAdvice,admitPaidAdvice} from "../lib/pro-advice-quota.js";
import {createAdviceHandler} from "../api/advice.js";
const entitlement={source:"stripe",active:true}, user={id:"authenticated-account"}, reset_at="2099-01-01T00:00:00Z";
const allowed={limit:50,remaining:49,allowed:true,reset_at}, denied={limit:50,remaining:0,allowed:false,reset_at};
function response(){return {headers:{},setHeader(k,v){this.headers[k]=v},status(n){this.statusCode=n;return this},json(b){this.body=b;return this}}}
test("quota uses authenticated account UUID, never client input",async()=>{
  for(const id of ["account-a","account-b"])assert.deepEqual(await reservePaidAdvice({id},entitlement,{rpc:async(name,params)=>{
    assert.equal(name,"warboost_reserve_pro_advice");assert.deepEqual(params,{p_user_id:id});return allowed;
  }}),allowed);
});
test("existing beta grant unaffected",async()=>assert.equal(await reservePaidAdvice(user,{source:"beta",active:true},{rpc:async()=>assert.fail("no RPC")}),null));
test("missing and malformed results fail closed",async()=>{
  for(const result of [null,{}, {...allowed,remaining:50},{...denied,remaining:1}])await assert.rejects(reservePaidAdvice(user,entitlement,{rpc:async()=>result}),{code:"PRO_QUOTA_UNAVAILABLE"});
});
test("denied request returns 429 and remaining zero",async()=>{
  const r=response();assert.equal(await admitPaidAdvice(r,user,entitlement,async()=>denied),false);
  assert.equal(r.statusCode,429);assert.equal(r.body.error,"PRO_DAILY_ADVICE_LIMIT");assert.equal(r.headers["X-WarBoost-Advice-Remaining"],"0");
});
test("authenticated paid advice handler rejects over quota",async()=>{
  const r=response(),handler=createAdviceHandler({authenticate:async()=>({user,entitlement}),reserveQuota:async(u,e)=>{assert.equal(u,user);assert.equal(e,entitlement);return denied}});
  await handler({method:"POST",body:{scope:"season",state:{player:{id:"fake"}},locale:"fr"}},r);
  assert.equal(r.statusCode,429);
});
test("invalid scope is not counted",async()=>{
  const r=response(),handler=createAdviceHandler({authenticate:async()=>({user,entitlement}),reserveQuota:async()=>assert.fail("no quota")});
  await handler({method:"POST",body:{scope:"invalid",locale:"fr"}},r);assert.equal(r.statusCode,400);
});
test("database failure denies advice rather than bypassing quota",async()=>{
  const r=response();assert.equal(await admitPaidAdvice(r,user,entitlement,async()=>{throw Error("offline")}),false);assert.equal(r.statusCode,503);
});

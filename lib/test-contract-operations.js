import {billingError,env} from "./billing-store.js";
import {AUTHORIZED_TEST_OPERATION as scope} from "./test-contract-scope.js";

const idOf=x=>typeof x==="string"?x:x?.id;
const fail=(code,status=409)=>{throw billingError(code,code,status)};
export const TEST_MAIL_BLOCKERS=Object.freeze([
  "WARBOOST_TEST_MAIL_TRANSPORT",
  "WARBOOST_TEST_MAIL_CAPTURE_TO",
  "AUTHORIZED_TRANSPORT_IDEMPOTENCY_AND_DELIVERY_LOOKUP"
]);
export function testMailCapability(){
  // No existing authorized server transport was found. A flag or API key alone
  // cannot manufacture one. No email address is inferred from a player's data.
  return {enabled:false,email_sent:false,email_received:false,
    reason:"AUTHORIZED_TEST_MAIL_TRANSPORT_UNAVAILABLE",missing:TEST_MAIL_BLOCKERS};
}
export function requireWithdrawalOperator(user,input){
  if(env("WARBOOST_TEST_WITHDRAWAL_EXECUTION_ENABLED")!=="true"||
    !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(env("WARBOOST_TEST_WITHDRAWAL_OPERATOR_UUID"))||
    user?.id!==env("WARBOOST_TEST_WITHDRAWAL_OPERATOR_UUID")||
    user?.app_metadata?.warboost_contract_test!==true||
    user?.email!==scope.email||input?.contract_id!==scope.contract_id||input?.confirmed!==true)
    fail("TEST_WITHDRAWAL_OPERATOR_AUTHORIZATION_REQUIRED",403);
}
export function withdrawalOperatorAvailable(user,input){
  try{requireWithdrawalOperator(user,{...input,confirmed:true});return true}
  catch{return false}
}
function verifyScope(user,document,linked){
  const c=document.contract,orders=document.events?.filter(e=>e.kind==="order")||[],
    withdrawals=document.events?.filter(e=>e.kind==="withdrawal")||[];
  if(c?.id!==scope.contract_id||c.user_id!==user.id||user.email!==scope.email||
    orders.length!==1||withdrawals.length!==1||orders[0].id!==scope.order_id||
    withdrawals[0].id!==scope.withdrawal_id||orders[0].payload?.invoice_id!==scope.invoice_id||
    orders[0].payload?.customer_id!==scope.customer_id||
    orders[0].payload?.subscription_id!==scope.subscription_id||
    linked.invoice.id!==scope.invoice_id||linked.subscription.id!==scope.subscription_id||
    linked.customer.id!==scope.customer_id)fail("TEST_WITHDRAWAL_SCOPE_MISMATCH",403);
}
function verifyRefund(refund,charge,operationId){
  if(refund?.object!=="refund"||!/^re_[A-Za-z0-9]+$/.test(refund.id||"")||
    refund.livemode===true||idOf(refund.charge)!==charge.id||refund.amount!==499||
    refund.currency!=="eur"||refund.metadata?.warboost_test_operation!==operationId||
    !["succeeded","pending","requires_action","failed","canceled"].includes(refund.status))
    fail("TEST_REFUND_PROOF_INVALID");
  return refund;
}
export function createWithdrawalProcessor({rpc,provider,loadLinked,document:loadDocument,now=Date.now}){
  return async function execute(user,input){
    requireWithdrawalOperator(user,input);
    const document=await loadDocument(user,input),linked=await loadLinked(user,input);
    verifyScope(user,document,linked);
    const invoice=linked.invoice;
    const chargeId=idOf(invoice.charge);
    if(!/^ch_[A-Za-z0-9]+$/.test(chargeId||""))fail("TEST_REFUND_CHARGE_REQUIRED");
    const charge=await provider(`charges/${chargeId}`);
    if(charge.object!=="charge"||charge.id!==chargeId||charge.livemode!==false||
      idOf(charge.customer)!==scope.customer_id||idOf(charge.invoice)!==scope.invoice_id||
      charge.amount!==499||charge.currency!=="eur"||charge.paid!==true||charge.captured!==true||
      !Number.isInteger(charge.amount_refunded)||charge.amount_refunded<0||charge.amount_refunded>499)
      fail("TEST_REFUND_CHARGE_NOT_VERIFIED");
    const call=(action,data={})=>rpc("warboost_test_contract_operation",{
      p_user_id:user.id,p_contract_id:scope.contract_id,p_action:action,
      p_input:{withdrawal_id:scope.withdrawal_id,...data}});
    let op=await call("reserve");
    if(op.state==="busy")return {state:"busy",refunded:false,cancellation_verified:false};
    if(["completed","review_required"].includes(op.state)){
      const s=await call("status");return s.operation;
    }
    if(!op.id||!op.lease_token)fail("TEST_OPERATION_RESERVATION_REQUIRED",503);
    const lease=op.lease_token;
    const record=(action,data={})=>call(action,{lease_token:lease,...data});
    try{
      // Cancellation is intrinsically idempotent (DELETE); always reconcile the
      // current provider object, including after an HTTP timeout or restart.
      let sub=linked.subscription;
      if(sub.status!=="canceled"){
        await provider(`subscriptions/${scope.subscription_id}`,{
          method:"DELETE",params:{invoice_now:"false",prorate:"false"}});
        sub=await provider(`subscriptions/${scope.subscription_id}`);
      }
      if(sub.object!=="subscription"||sub.id!==scope.subscription_id||sub.livemode!==false||
        idOf(sub.customer)!==scope.customer_id||sub.status!=="canceled")
        fail("TEST_CANCELLATION_NOT_VERIFIED");
      await record("cancellation_verified",{provider_subscription_status:"canceled"});
      // A complete charge-scoped list must precede every possible POST, even if
      // Stripe's 24h idempotency cache or the HTTP response has been lost.
      const refunds=[];let cursor="",complete=false;
      for(let page=0;page<20;page++){
        const query=new URLSearchParams({charge:charge.id,limit:"100",...(cursor?{starting_after:cursor}:{})});
        const list=await provider(`refunds?${query}`);
        if(list?.object!=="list"||!Array.isArray(list.data)||typeof list.has_more!=="boolean")fail("TEST_REFUND_LOOKUP_INCOMPLETE");
        for(const r of list.data){
          if(r.livemode===true||idOf(r.charge)!==charge.id||refunds.some(x=>x.id===r.id))fail("TEST_REFUND_LOOKUP_INCOMPLETE");
          refunds.push(r);
        }
        if(!list.has_more){complete=true;break}
        const next=list.data.at(-1)?.id;
        if(!next||next===cursor)fail("TEST_REFUND_LOOKUP_INCOMPLETE");
        cursor=next;
      }
      if(!complete)fail("TEST_REFUND_LOOKUP_INCOMPLETE");
      if(refunds.length>1||refunds.some(r=>r.metadata?.warboost_test_operation!==op.id)){
        await record("review_required",{reason:"EXISTING_REFUND_REQUIRES_REVIEW"});
        return {state:"review_required",refunded:false,cancellation_verified:true};
      }
      let refund=refunds[0];
      if(!refund){
        // Never resend an ambiguous POST after the provider can prune its key.
        // No retry after 23h, including when the reconciled list is empty.
        if(charge.amount_refunded!==0||op.refund_id||
          op.refund_started_at&&now()-Date.parse(op.refund_started_at)>=23*3600000){
          await record("review_required",{reason:"REFUND_RECONCILIATION_REQUIRED"});
          return {state:"review_required",refunded:false,cancellation_verified:true};
        }
        op=await record("refund_dispatched",{amount:499,currency:"eur"});
        refund=await provider("refunds",{method:"POST",params:{charge:charge.id,amount:"499",
          reason:"requested_by_customer","metadata[warboost_test_operation]":op.id},
          idempotencyKey:`wb-test-withdrawal-${op.id}`});
      }
      verifyRefund(refund,charge,op.id);
      await record("refund_observed",{refund_id:refund.id,refund_status:refund.status});
      if(refund.status==="succeeded"){
        await record("completed");
        return {state:"completed",refunded:true,cancellation_verified:true};
      }
      await record(refund.status==="failed"||refund.status==="canceled"?"review_required":"ambiguous",
        {reason:"REFUND_NOT_SUCCEEDED"});
      return {state:["failed","canceled"].includes(refund.status)?"review_required":"pending",
        refunded:false,cancellation_verified:true,refund_status:refund.status};
    }catch{
      // A missing response is not a rejection or success. A retry reconciles.
      await record("ambiguous",{reason:"PROVIDER_OR_PERSISTENCE_RESPONSE_UNCERTAIN"}).catch(()=>{});
      throw billingError("TEST_OPERATION_RECONCILIATION_REQUIRED",
        "État fournisseur incertain. Relire et rapprocher avant toute nouvelle opération.",503);
    }
  };
}

// Provider observation only: this module must never cancel, collect or refund.
import {billingError} from "./billing-store.js";
const idOf=x=>typeof x==="string"?x:x?.id;
const fail=()=>{throw billingError("TEST_PROVIDER_RECONCILIATION_UNVERIFIED",
  "Statut fournisseur non vérifié. Aucun succès présumé.",409)};

export async function reconcileCanceledTestContracts({mode,userId,subscription},{db,reconcile,assertIsolation}){
  if(mode!=="test"||subscription?.status!=="canceled")return;
  assertIsolation();
  if(subscription.livemode!==false||!/^sub_[A-Za-z0-9]+$/.test(subscription.id||""))fail();
  const orders=await db(`warboost_test_contract_events?kind=eq.order&payload->>subscription_id=eq.${encodeURIComponent(subscription.id)}&select=contract_id&limit=21`);
  if(!Array.isArray(orders)||orders.length>20)fail();
  for(const id of new Set(orders.map(o=>o.contract_id))){
    const result=await reconcile({id:userId},{contract_id:id});
    if(result?.schema_ready!==true)
      throw billingError("TEST_SETTLEMENT_SCHEMA_REQUIRED","Migration TEST de réconciliation requise.",503);
  }
}

export async function observeTestSettlement(linked,provider){
  const {invoice,subscription,customer}=linked;
  if(invoice.livemode!==false||subscription.livemode!==false||customer.livemode!==false||
    invoice.amount_paid!==499||invoice.total!==499||invoice.currency!=="eur"||
    !["active","trialing","past_due","unpaid","paused","canceled","incomplete","incomplete_expired"].includes(subscription.status))
    fail();
  const chargeId=idOf(invoice.charge),paymentId=idOf(invoice.payment_intent);
  if(!/^ch_[A-Za-z0-9]+$/.test(chargeId||"")||!/^pi_[A-Za-z0-9]+$/.test(paymentId||""))fail();
  const charge=await provider(`charges/${chargeId}`);
  const payment=await provider(`payment_intents/${paymentId}`);
  if(charge.object!=="charge"||charge.id!==chargeId||charge.livemode!==false||
    idOf(charge.invoice)!==invoice.id||idOf(charge.customer)!==customer.id||
    idOf(charge.payment_intent)!==paymentId||charge.amount!==499||charge.currency!=="eur"||
    charge.paid!==true||charge.captured!==true||!Number.isInteger(charge.amount_refunded)||
    payment.object!=="payment_intent"||payment.id!==paymentId||payment.livemode!==false||
    idOf(payment.customer)!==customer.id||idOf(payment.invoice)!==invoice.id||
    idOf(payment.latest_charge)!==chargeId||payment.status!=="succeeded"||
    payment.amount!==499||payment.amount_received!==499||payment.currency!=="eur")fail();
  const refunds=[];let cursor="",complete=false;
  for(let page=0;page<20;page++){
    const query=new URLSearchParams({charge:chargeId,limit:"100",...(cursor?{starting_after:cursor}:{})});
    const list=await provider(`refunds?${query}`);
    if(list?.object!=="list"||!Array.isArray(list.data)||typeof list.has_more!=="boolean")fail();
    for(const r of list.data){
      if(r?.object!=="refund"||!/^re_[A-Za-z0-9]+$/.test(r.id||"")||
        r.livemode===true||idOf(r.charge)!==chargeId||idOf(r.payment_intent)!==paymentId||
        r.currency!=="eur"||!Number.isInteger(r.amount)||r.amount<=0||
        refunds.some(x=>x.id===r.id))fail();
      refunds.push(r);
    }
    if(!list.has_more){complete=true;break}
    const next=list.data.at(-1)?.id;if(!next||next===cursor)fail();cursor=next;
  }
  // Partial, multiple and pending/failed refunds require review, not success.
  if(!complete||refunds.length>1)fail();
  const refund=refunds[0];
  if(refund&&(refund.amount!==499||refund.status!=="succeeded")||
    charge.amount_refunded!==(refund?499:0)||charge.refunded!==Boolean(refund))fail();
  return {invoice_id:invoice.id,customer_id:customer.id,subscription_id:subscription.id,
    payment_id:paymentId,charge_id:chargeId,amount:499,currency:"eur",livemode:false,
    subscription_status:subscription.status,cancellation_verified:subscription.status==="canceled",
    refunded:Boolean(refund),refund_id:refund?.id||null,
    refund_status:refund?"succeeded":null,
    // The DB verifies this marker against its own operation ID.
    operation_marker:refund?.metadata?.warboost_test_operation||null};
}

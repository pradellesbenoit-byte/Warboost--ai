// Server-only TEST contract ledger. No Stripe mutation, email or LIVE fallback.
import {createHash} from "node:crypto";
import {billingDb,billingRpc,billingRow,billingError,env} from "./billing-store.js";
import {providerRequest,commercialConfig,priceMatches} from "./stripe-test.js";
import {loadTestPrecharge} from "./test-precharge.js";
import {prepareTestSubscriptionInvoice} from "./test-subscription-invoice.js";
import {acceptedContractPdf} from "./test-contract-pdf.js";
import {officialInvoicePdf} from "./test-contract-documents.js";

export const CONTRACT_LOCALES=Object.freeze(["fr","en-GB","en-US","es","it","de","pt","nl","zh","ja","ru","ar","pl","tr","ko","vi","th","id","uk","ro","el","cs","sv"]);
const hash=text=>createHash("sha256").update(text,"utf8").digest("hex");
const fail=(code,status=409)=>{throw billingError(code,code,status)};
const uuid=value=>typeof value==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value);
const idOf=value=>typeof value==="string"?value:value?.id;

export function requireTestContracts(){
  // Deliberately independent of the LIVE and payment-enable flags.
  if(commercialConfig().mode!=="test"||env("WARBOOST_TEST_CONTRACTS_ENABLED")!=="true")
    fail("TEST_CONTRACTS_DISABLED",403);
}
export function validateTestTerms(terms,locale){
  if(!CONTRACT_LOCALES.includes(locale)||terms?.locale!==locale||terms?.approved_test!==true||
    typeof terms.version!=="string"||typeof terms.content!=="string"||
    terms.content.length<100||terms.content.length>200000||hash(terms.content)!==terms.sha256||
    /\{\{|\[à compléter\]|\[to complete\]/i.test(terms.content))
    fail("TEST_TERMS_NOT_REVIEWED",503);
  return terms;
}
export function verifyTestOrder(invoice,subscription,account){
  const customer=account?.stripe_customer_id,sub=subscription?.stripe_subscription_id;
  const invoiceSub=idOf(invoice?.subscription||invoice?.parent?.subscription_details?.subscription);
  const lines=invoice?.lines?.data;
  if(!customer||!sub||subscription?.livemode!==false||invoice?.object!=="invoice"||
    !/^in_[a-zA-Z0-9]+$/.test(invoice?.id||"")||
    invoice.livemode!==false||idOf(invoice.customer)!==customer||invoiceSub!==sub||
    invoice.currency!=="eur"||invoice.total!==499||invoice.amount_paid!==499||
    invoice.status!=="paid"||invoice.lines?.has_more!==false||!Array.isArray(lines)||lines.length!==1||
    lines[0].quantity!==1||lines[0].amount!==499||lines[0].price?.tax_behavior!=="inclusive"||!priceMatches(lines[0].price,"test")||
    !Number.isSafeInteger(invoice.created)||invoice.created<=0)
    fail("TEST_ORDER_NOT_VERIFIED");
  return {invoice_id:invoice.id,subscription_id:sub,customer_id:customer,
    provider_created:invoice.created,total:499,currency:"eur",livemode:false};
}

// Dependencies are injectable for network-free security tests. Production always
// uses the existing authenticated DB and Stripe TEST-only transport.
export function createTestContractService({db=billingDb,rpc=billingRpc,row=billingRow,provider=providerRequest,invoicePdfFetcher=fetch}={}){
  async function call(user,action,params={}){
    if(!uuid(user?.id))fail("AUTH_REQUIRED",401);
    return rpc("warboost_test_contract_action",{p_user_id:user.id,p_action:action,p_input:params});
  }
  async function terms(locale,version){
    if(!CONTRACT_LOCALES.includes(locale))fail("CONTRACT_LOCALE_UNSUPPORTED",400);
    const rows=await db(`warboost_test_terms?locale=eq.${encodeURIComponent(locale)}&approved_test=eq.true${version?`&version=eq.${encodeURIComponent(version)}`:""}&order=created_at.desc&limit=1`);
    return validateTestTerms(rows?.[0],locale);
  }
  return {
    async list(user,locale="fr"){
      const result=await call(user,"list");
      // Existing contracts remain retrievable even when no new terms version
      // has been approved. Missing schema/DB errors never become empty success.
      let offer=null;
      try{const t=await terms(locale);offer={version:t.version,locale:t.locale,sha256:t.sha256,content:t.content};}
      catch(e){if(e.code!=="TEST_TERMS_NOT_REVIEWED")throw e;}
      return {...result,offer,test:true};
    },
    async accept(user,input){
      if(input.confirmed!==true||!uuid(input.request_id)||!/^[a-f0-9]{64}$/.test(input.sha256||"")||
        typeof input.version!=="string"||input.version.length>80)fail("CONTRACT_ACCEPTANCE_REQUIRED",428);
      const t=await terms(input.locale,input.version);
      if(t.sha256!==input.sha256)fail("CONTRACT_TERMS_CHANGED");
      return call(user,"accept",{request_id:input.request_id,version:t.version,locale:t.locale,sha256:t.sha256});
    },
    async confirmOrder(user,input){
      if(!uuid(input.contract_id)||!/^in_[a-zA-Z0-9]+$/.test(input.invoice_id||""))fail("CONTRACT_INPUT_INVALID",400);
      // Check ownership before making even a Stripe read.
      await call(user,"document",{contract_id:input.contract_id});
      const account=await row("warboost_billing_accounts","user_id",user.id);
      const sub=await row("warboost_subscriptions","user_id",user.id);
      if(!account?.stripe_customer_id||sub?.livemode!==false)fail("TEST_ORDER_NOT_VERIFIED");
      const invoice=await provider(`invoices/${encodeURIComponent(input.invoice_id)}?expand[]=lines.data.price`);
      if(invoice.id!==input.invoice_id)fail("TEST_ORDER_NOT_VERIFIED");
      const order=verifyTestOrder(invoice,sub,account);
      return call(user,"order",{contract_id:input.contract_id,...order});
    },
    async previewWithdrawal(user,input){
      if(!uuid(input.contract_id))fail("CONTRACT_INPUT_INVALID",400);
      return call(user,"withdraw_preview",{contract_id:input.contract_id});
    },
    async withdraw(user,input){
      if(!uuid(input.contract_id)||!uuid(input.confirmation_token)||input.confirmed!==true)
        fail("WITHDRAWAL_CONFIRMATION_REQUIRED",428);
      // No arbitrary reason/free text/amount/customer accepted from the browser.
      // Atomic storage precedes any later manual TEST cancellation/refund.
      return call(user,"withdraw",{contract_id:input.contract_id,confirmation_token:input.confirmation_token});
    },
    async document(user,input){
      if(!uuid(input.contract_id))fail("CONTRACT_INPUT_INVALID",400);
      return call(user,"document",{contract_id:input.contract_id});
    },
    async documentPdf(user,input){
      if(!uuid(input.contract_id))fail("CONTRACT_INPUT_INVALID",400);
      const document=await call(user,"document",{contract_id:input.contract_id});
      if(document.contract?.user_id!==user.id||document.contract?.id!==input.contract_id)fail("CONTRACT_NOT_FOUND",404);
      return acceptedContractPdf(document);
    },
    async invoicePdf(user,input){
      if(!uuid(input.contract_id))fail("CONTRACT_INPUT_INVALID",400);
      const document=await call(user,"document",{contract_id:input.contract_id});
      const orders=document.events?.filter(e=>e.kind==="order")||[];
      if(orders.length!==1||document.contract?.user_id!==user.id||document.contract?.id!==input.contract_id)fail("TEST_PAID_ORDER_REQUIRED");
      const order=orders[0].payload;
      const account=await row("warboost_billing_accounts","user_id",user.id);
      const sub=await row("warboost_subscriptions","user_id",user.id);
      if(!/^in_[A-Za-z0-9]+$/.test(order?.invoice_id||"")||
        !/^sub_[A-Za-z0-9]+$/.test(order?.subscription_id||"")||
        !/^cus_[A-Za-z0-9]+$/.test(order?.customer_id||"")||
        account?.stripe_customer_id!==order.customer_id||
        sub?.stripe_subscription_id!==order.subscription_id||sub?.livemode!==false)fail("TEST_ORDER_NOT_VERIFIED");
      const invoice=await provider(`invoices/${order.invoice_id}?expand[]=lines.data.price`);
      if(invoice.id!==order.invoice_id||invoice.created*1000<Date.parse(document.contract.accepted_at)||
        !Number.isFinite(Date.parse(document.contract.accepted_at)))fail("TEST_ORDER_NOT_VERIFIED");
      verifyTestOrder(invoice,sub,account);
      return officialInvoicePdf(invoice.invoice_pdf,{fetcher:invoicePdfFetcher});
    },
    async syncOrder(user,input){
      if(!uuid(input.contract_id))fail("CONTRACT_INPUT_INVALID",400);
      const document=await call(user,"document",{contract_id:input.contract_id});
      if(document.contract?.user_id!==user.id||document.contract?.id!==input.contract_id)fail("CONTRACT_NOT_FOUND",404);
      const recorded=document.events?.find(e=>e.kind==="order");
      if(recorded)return {order:recorded,delivery_confirmed:false};
      const account=await row("warboost_billing_accounts","user_id",user.id);
      const sub=await row("warboost_subscriptions","user_id",user.id);
      if(!/^cus_[A-Za-z0-9]+$/.test(account?.stripe_customer_id||"")||!/^sub_[A-Za-z0-9]+$/.test(sub?.stripe_subscription_id||"")||sub?.livemode!==false)
        return {order:null,delivery_confirmed:false};
      const subscription=await provider(`subscriptions/${sub.stripe_subscription_id}`);
      if(subscription.object!=="subscription"||subscription.id!==sub.stripe_subscription_id||
        subscription.livemode!==false||idOf(subscription.customer)!==account.stripe_customer_id)fail("TEST_ORDER_NOT_VERIFIED");
      const invoiceId=idOf(subscription.latest_invoice);
      if(!/^in_[A-Za-z0-9]+$/.test(invoiceId||""))return {order:null,delivery_confirmed:false};
      const invoice=await provider(`invoices/${invoiceId}?expand[]=lines.data.price`);
      if(invoice.id!==invoiceId||invoice.billing_reason!=="subscription_create"||!Number.isFinite(Date.parse(document.contract.accepted_at))||
        invoice.created*1000<Date.parse(document.contract.accepted_at))fail("TEST_ORDER_NOT_VERIFIED");
      const order=verifyTestOrder(invoice,sub,account);
      return call(user,"order",{contract_id:input.contract_id,...order});
    },
    async acknowledge(user,input){
      if(!uuid(input.contract_id)||!uuid(input.event_id)||input.received!==true)
        fail("DOCUMENT_RECEIPT_CONFIRMATION_REQUIRED",428);
      // Explicit user acknowledgement, not a claim of email delivery or legal
      // qualification of the medium. Download alone never creates this event.
      return call(user,"ack",{contract_id:input.contract_id,event_id:input.event_id});
    },
    async invoiceParameters(user,input){
      if(!uuid(input.contract_id)||!["initial","renewal"].includes(input.phase))fail("CONTRACT_INPUT_INVALID",400);
      await call(user,"document",{contract_id:input.contract_id});
      // Read-only preparation; no caller-supplied location proof or tax regime.
      const permit=await loadTestPrecharge(user.id,input.phase,{db});
      if(permit.subject_reference!==input.contract_id)fail("TEST_EVIDENCE_CONTRACT_MISMATCH");
      const records=await db(`warboost_test_charge_evidence?id=eq.${encodeURIComponent(permit.evidence_id)}&limit=1`);
      const evidence=records?.[0];
      const policies=await db(`warboost_test_charge_policies?id=eq.${encodeURIComponent(evidence?.policy_id)}&limit=1`);
      const price=await provider(`prices/${encodeURIComponent(permit.price_id)}`);
      const product=await provider(`products/${encodeURIComponent(idOf(price.product)||"")}`);
      return prepareTestSubscriptionInvoice({price,product,evidence,policy:policies?.[0],userId:user.id,phase:input.phase});
    }
  };
}
export const testContracts=createTestContractService();

export async function handleTestContractRequest(req,res,user,body={}){
  requireTestContracts();
  const action=req.method==="GET"?String(req.query?.action||""):String(body.action||"");
  const get=req.method==="GET";
  let result;
  if(get&&action==="contract_test")result=await testContracts.list(user,String(req.query?.locale||"fr"));
  else if(get&&action==="contract_test_document"){
    result=await testContracts.document(user,{contract_id:req.query?.contract_id});
    res.setHeader("Content-Disposition",'attachment; filename="warboost-test-contract.json"');
    res.setHeader("X-Content-Type-Options","nosniff");
    res.setHeader("Content-Security-Policy","default-src 'none'; sandbox");
  }else if(get&&["contract_test_pdf","contract_test_invoice_pdf"].includes(action)){
    const bytes=await testContracts[action==="contract_test_pdf"?"documentPdf":"invoicePdf"](user,{contract_id:req.query?.contract_id});
    res.setHeader("Content-Type","application/pdf");
    res.setHeader("Content-Disposition",`attachment; filename="${action==="contract_test_pdf"?"warboost-contract-test":"stripe-invoice-test"}.pdf"`);
    res.setHeader("X-Content-Type-Options","nosniff");
    res.setHeader("Content-Security-Policy","default-src 'none'; sandbox");
    return res.status(200).send(bytes);
  }else if(!get&&action==="contract_test_sync_order")result=await testContracts.syncOrder(user,body);
  else if(!get&&action==="contract_test_accept")result=await testContracts.accept(user,body);
  else if(!get&&action==="contract_test_confirm_order")result=await testContracts.confirmOrder(user,body);
  else if(!get&&action==="contract_test_withdraw_preview")result=await testContracts.previewWithdrawal(user,body);
  else if(!get&&action==="contract_test_withdraw")result=await testContracts.withdraw(user,body);
  else if(!get&&action==="contract_test_ack")result=await testContracts.acknowledge(user,body);
  else if(!get&&action==="contract_test_invoice_parameters")result=await testContracts.invoiceParameters(user,body);
  else fail("CONTRACT_ACTION_UNKNOWN",400);
  return res.status(200).json({ok:true,test:true,...result});
}

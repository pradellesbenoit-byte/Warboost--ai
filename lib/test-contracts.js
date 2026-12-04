// Isolated TEST only. Explicit fenced operations; never payment creation.
import {createHash} from "node:crypto";
import {billingDb,billingRpc,billingRow,billingError,env} from "./billing-store.js";
import {providerRequest,commercialConfig,priceMatches} from "./stripe-test.js";
import {loadTestPrecharge,evaluateTestPrecharge} from "./test-precharge.js";
import {prepareTestSubscriptionInvoice} from "./test-subscription-invoice.js";
import {acceptedContractPdf} from "./test-contract-pdf.js";
import {officialInvoicePdf,verifiedHostedInvoiceUrl} from "./test-contract-documents.js";
import {createWithdrawalProcessor,testMailCapability,withdrawalOperatorAvailable} from "./test-contract-operations.js";
import {AUTHORIZED_TEST_OPERATION} from "./test-contract-scope.js";
import {observeTestSettlement} from "./test-contract-reconciliation.js";
import {createTestMailer} from "./test-contract-mail.js";
import {loadReviewTerms,REVIEW_TERMS_VERSION} from "./test-contract-review-document.js";
import {createTestNotificationWorker} from "./test-notification-integration.js";

export const CONTRACT_LOCALES=Object.freeze(["fr","en-GB","en-US","es","it","de","pt","nl","zh","ja","ru","ar","pl","tr","ko","vi","th","id","uk","ro","el","cs","sv"]);
const hash=text=>createHash("sha256").update(text,"utf8").digest("hex");
const fail=(code,status=409)=>{throw billingError(code,code,status)};
const uuid=value=>typeof value==="string"&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(value);
const idOf=value=>typeof value==="string"?value:value?.id;
export const SYNTHETIC_TERMS=Object.freeze({
  version:"isolated-synthetic-contract-v1",locale:"fr",approved_test:true,
  content:"NON CONTRACTUEL / TEST — WarBoost, protocole synthétique v1.\n\n"+
    "Ce document n'est ni une offre commerciale, ni les CGV de WarBoost. Il sert exclusivement à éprouver le parcours "+
    "sur checkout-test.warboost.fr, avec un compte fictif dans la base WarBoost-Test. Ne saisissez aucune carte réelle ni donnée personnelle réelle.\n\n"+
    "L'essai de l'abonnement PRO est de 499 centimes EUR par mois en mode Stripe TEST uniquement, sous réserve des contrôles serveur. "+
    "Les scans restent gratuits. L'acceptation de ce document ne déclenche aucun paiement, aucune analyse IA et aucun droit commercial. "+
    "Le formulaire de paiement TEST existant reste une étape distincte, volontaire, avec ses vérifications pays et montant avant confirmation.\n\n"+
    "Le serveur conserve une copie immuable du document accepté, son empreinte et l'horodatage. Un téléchargement JSON est disponible. "+
    "Un accusé explicite peut être enregistré après consultation ; cela ne prouve pas un envoi email ni la qualification juridique d'un support durable.\n\n"+
    "Une commande ne peut être confirmée qu'après lecture d'une facture Stripe TEST payée de 499 centimes, liée au même compte et postérieure à cette acceptation. "+
    "La demande de rétractation d'essai est gratuite, identifie le contrat et nécessite une confirmation. Le reçu est conservé côté serveur. "+
    "Aucun remboursement ni annulation n'est exécuté automatiquement : leur état réel reste en attente d'examen manuel TEST. "+
    "La résiliation par le portail de facturation est distincte de la rétractation.\n\n"+
    "Les paiements LIVE sont interdits. Ce protocole ne certifie ni la conformité fiscale internationale, ni la maîtrise effective des renouvellements Stripe. "+
    "Aucun email n'est envoyé. Les CGV commerciales incomplètes ne sont pas utilisées."
});
export const SYNTHETIC_TERMS_SHA=hash(SYNTHETIC_TERMS.content);

export function requireTestContracts(){
  // Configuration serveur exacte, jamais une URL ou un rôle transmis par le navigateur.
  // The user's isolated TEST deployment is opt-in through its exact server
  // DB + application URL + mode. An explicit false remains an emergency stop.
  if(commercialConfig().mode!=="test"||env("WARBOOST_TEST_CONTRACTS_ENABLED")==="false")
    fail("TEST_CONTRACTS_DISABLED",403);
  if(env("SUPABASE_URL").replace(/\/+$/,"")!=="https://zaioadmbhqzeihkvdjsd.supabase.co"||
    env("WARBOOST_APP_URL").replace(/\/+$/,"")!=="https://checkout-test.warboost.fr")
    fail("TEST_CONTRACT_ISOLATION_REQUIRED",403);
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
export function createTestContractService({db=billingDb,rpc=billingRpc,row=billingRow,provider=providerRequest}={}){
  async function call(user,action,params={}){
    if(!uuid(user?.id))fail("AUTH_REQUIRED",401);
    if(!["list","accept"].includes(action)){
      if(!uuid(params.contract_id))fail("CONTRACT_INPUT_INVALID",400);
      const owned=await db(`warboost_test_contracts?id=eq.${encodeURIComponent(params.contract_id)}&user_id=eq.${encodeURIComponent(user.id)}&select=id&limit=1`);
      if(!owned?.length)fail("CONTRACT_NOT_FOUND",404);
    }
    return rpc("warboost_test_contract_action",{p_user_id:user.id,p_action:action,p_input:params});
  }
  async function terms(locale,version){
    if(!CONTRACT_LOCALES.includes(locale))fail("CONTRACT_LOCALE_UNSUPPORTED",400);
    const rows=await db(`warboost_test_terms?locale=eq.${encodeURIComponent(locale)}&approved_test=eq.true${version?`&version=eq.${encodeURIComponent(version)}`:""}&order=created_at.desc&limit=1`);
    return validateTestTerms(rows?.[0],locale);
  }
  async function linkedOrder(user,input){
    const document=await call(user,"document",{contract_id:input.contract_id});
    const orders=document.events?.filter(e=>e.kind==="order")||[];
    if(orders.length!==1||document.contract?.user_id!==user.id)fail("TEST_PAID_ORDER_REQUIRED");
    const order=orders[0].payload;
    const account=await row("warboost_billing_accounts","user_id",user.id);
    const sub=await row("warboost_subscriptions","user_id",user.id);
    if(!/^in_[A-Za-z0-9]+$/.test(order?.invoice_id||"")||
      !/^sub_[A-Za-z0-9]+$/.test(order?.subscription_id||"")||
      !/^cus_[A-Za-z0-9]+$/.test(order?.customer_id||"")||
      account?.stripe_customer_id!==order.customer_id||
      sub?.stripe_subscription_id!==order.subscription_id||sub?.livemode!==false)
      fail("TEST_ORDER_NOT_VERIFIED");
    const customer=await provider(`customers/${order.customer_id}`);
    const subscription=await provider(`subscriptions/${order.subscription_id}`);
    const invoice=await provider(`invoices/${order.invoice_id}?expand[]=lines.data.price`);
    if(customer.object!=="customer"||customer.id!==order.customer_id||customer.livemode!==false||
      customer.metadata?.warboost_user_id!==user.id||subscription.object!=="subscription"||
      subscription.id!==order.subscription_id||subscription.livemode!==false||
      idOf(subscription.customer)!==customer.id||subscription.metadata?.warboost_user_id!==user.id||
      invoice.id!==order.invoice_id)fail("TEST_ORDER_NOT_VERIFIED");
    verifyTestOrder(invoice,sub,account);
    if(invoice.created*1000<Date.parse(document.contract.accepted_at)||
      !Number.isFinite(Date.parse(document.contract.accepted_at)))fail("ORDER_PREDATES_ACCEPTANCE");
    return {document,customer,subscription,invoice};
  }
  const processWithdrawal=createWithdrawalProcessor({rpc,provider,loadLinked:linkedOrder,
    document:(user,input)=>call(user,"document",{contract_id:input.contract_id})});
  const service={
    async list(user,locale="fr"){
      const result=await call(user,"list");
      let offer=null;
      try{const t=await terms(locale);offer={version:t.version,locale:t.locale,sha256:t.sha256,content:t.content};}
      catch(e){if(e.code!=="TEST_TERMS_NOT_REVIEWED")throw e;}
      return {...result,offer,test:true};
    },
    async syntheticOffer(user){
      // Archive the selectively integrated legal set as a NON-CONTRACTUAL TEST
      // version. Never overwrite the old synthetic v1 or its acceptances.
      await call(user,"list");
      const review=await loadReviewTerms();
      await db("warboost_test_terms?on_conflict=version,locale",{
        method:"POST",headers:{Prefer:"resolution=ignore-duplicates"},
        body:JSON.stringify(review)
      });
      const result=await service.list(user,"fr");
      const t=await terms("fr",review.version);
      if(t.sha256!==review.sha256)fail("SYNTHETIC_TERMS_INTEGRITY_ERROR");
      return {...result,offer:{...t,non_contractual:true,legal_approval:false},capabilities:{
        durable_storage:true,download:true,explicit_receipt:true,email:false,
        automatic_refund:false,automatic_cancellation:false,automatic_invoice:false,
        renewal_control:false,commercial_terms:false}};
    },
    async accept(user,input){
      if(input.confirmed!==true||!uuid(input.request_id)||!/^[a-f0-9]{64}$/.test(input.sha256||"")||
        typeof input.version!=="string"||input.version.length>80)fail("CONTRACT_ACCEPTANCE_REQUIRED",428);
      const review=input.version===REVIEW_TERMS_VERSION?await loadReviewTerms():SYNTHETIC_TERMS;
      const expectedHash=review.sha256||SYNTHETIC_TERMS_SHA;
      if(input.version!==review.version||input.locale!=="fr"||input.sha256!==expectedHash)
        fail("SYNTHETIC_TERMS_REQUIRED",428);
      const t=await terms(input.locale,input.version);
      if(t.sha256!==input.sha256)fail("CONTRACT_TERMS_CHANGED");
      return call(user,"accept",{request_id:input.request_id,version:t.version,locale:t.locale,sha256:t.sha256});
    },
    async confirmOrder(user,input){
      if(!uuid(input.contract_id)||!/^in_[a-zA-Z0-9]+$/.test(input.invoice_id||""))fail("CONTRACT_INPUT_INVALID",400);
      const document=await call(user,"document",{contract_id:input.contract_id});
      const account=await row("warboost_billing_accounts","user_id",user.id);
      const sub=await row("warboost_subscriptions","user_id",user.id);
      if(!account?.stripe_customer_id||sub?.livemode!==false)fail("TEST_ORDER_NOT_VERIFIED");
      const invoice=await provider(`invoices/${encodeURIComponent(input.invoice_id)}?expand[]=lines.data.price`);
      if(invoice.id!==input.invoice_id)fail("TEST_ORDER_NOT_VERIFIED");
      const order=verifyTestOrder(invoice,sub,account);
      if(!Number.isFinite(Date.parse(document.contract?.accepted_at))||
        invoice.created*1000<Date.parse(document.contract.accepted_at))
        fail("ORDER_PREDATES_ACCEPTANCE");
      const customer=await provider(`customers/${order.customer_id}`);
      const current=await provider(`subscriptions/${order.subscription_id}`);
      if(customer.id!==order.customer_id||customer.object!=="customer"||customer.livemode!==false||
        customer.metadata?.warboost_user_id!==user.id||current.id!==order.subscription_id||
        current.object!=="subscription"||current.livemode!==false||
        idOf(current.customer)!==customer.id||current.metadata?.warboost_user_id!==user.id)
        fail("TEST_ORDER_NOT_VERIFIED");
      return call(user,"order",{contract_id:input.contract_id,...order});
    },
    async syncOrder(user,input){
      if(!uuid(input.contract_id))fail("CONTRACT_INPUT_INVALID",400);
      const document=await call(user,"document",{contract_id:input.contract_id});
      // Idempotent replay does not bind a renewal invoice to an old contract.
      const existing=document.events?.find(e=>e.kind==="order");
      if(existing)return {order:existing,delivery_confirmed:false,
        operations:await service.operations(user,input)};
      const sub=await row("warboost_subscriptions","user_id",user.id);
      const account=await row("warboost_billing_accounts","user_id",user.id);
      if(sub?.livemode!==false||!/^sub_[a-zA-Z0-9]+$/.test(sub?.stripe_subscription_id||"")||
        !account?.stripe_customer_id)fail("TEST_PAID_ORDER_REQUIRED",409);
      const subscription=await provider(`subscriptions/${encodeURIComponent(sub.stripe_subscription_id)}`);
      if(subscription.id!==sub.stripe_subscription_id||subscription.livemode!==false||
        idOf(subscription.customer)!==account.stripe_customer_id)fail("TEST_ORDER_NOT_VERIFIED");
      return service.confirmOrder(user,{contract_id:input.contract_id,invoice_id:idOf(subscription.latest_invoice)});
    },
    async syncNotificationOrder(user,input){
      requireTestContracts();
      let candidates;
      try{candidates=await rpc("warboost_test_notification_targets",{p_user_id:user.id,p_subscription:input.subscription_id})}
      catch(e){if(e.code==="COMMERCIAL_SCHEMA_MISSING")return {state:"TEST_NOTIFICATION_MIGRATION_REQUIRED"};throw e}
      const bound=candidates.filter(c=>c.bound);
      if(bound.length)return {state:"ALREADY_BOUND_NO_RENEWAL_REBIND"};
      if(!candidates.length)return {state:"NO_NEW_CONTRACT_NO_BACKFILL"};
      if(candidates.length!==1)fail("TEST_NOTIFICATION_CONTRACT_AMBIGUOUS");
      return service.confirmOrder(user,{contract_id:candidates[0].id,invoice_id:input.invoice_id});
    },
    async notificationStatus(user,input){
      await service.document(user,input);
      try{return await rpc("warboost_test_notification_action",{p_user_id:user.id,p_contract_id:input.contract_id,
        p_action:"status",p_input:{}})}
      catch(e){if(e.code!=="COMMERCIAL_SCHEMA_MISSING")throw e;
        return {schema_ready:false,simulation:true,email_sent:false,error:"TEST_NOTIFICATION_MIGRATION_REQUIRED"}}
    },
    async simulateNotifications(user,input){
      return createTestNotificationWorker({rpc,document:service.document,assertIsolation:requireTestContracts})(user,input);
    },
    async previewWithdrawal(user,input){
      if(!uuid(input.contract_id))fail("CONTRACT_INPUT_INVALID",400);
      return call(user,"withdraw_preview",{contract_id:input.contract_id});
    },
    async withdraw(user,input){
      if(!uuid(input.contract_id)||!uuid(input.confirmation_token)||input.confirmed!==true)
        fail("WITHDRAWAL_CONFIRMATION_REQUIRED",428);
      return call(user,"withdraw",{contract_id:input.contract_id,confirmation_token:input.confirmation_token});
    },
    async document(user,input){
      if(!uuid(input.contract_id))fail("CONTRACT_INPUT_INVALID",400);
      return call(user,"document",{contract_id:input.contract_id});
    },
    async documentPdf(user,input){
      return acceptedContractPdf(await service.document(user,input));
    },
    async invoicePdf(user,input){
      const {invoice}=await linkedOrder(user,input);
      return officialInvoicePdf(invoice.invoice_pdf);
    },
    async invoiceLink(user,input){
      const {invoice}=await linkedOrder(user,input);
      return {url:verifiedHostedInvoiceUrl(invoice.hosted_invoice_url)};
    },
    async operations(user,input){
      const document=await service.document(user,input);
      try{
        let observed=null;
        if(document.events?.some(e=>e.kind==="order")){
          const linked=await linkedOrder(user,input);
          const proof=await observeTestSettlement(linked,provider);
          observed=await rpc("warboost_test_reconcile_settlement",{
            p_user_id:user.id,p_contract_id:input.contract_id,p_proof:proof});
        }
        let mailStatus={mail_schema_ready:true};
        try{mailStatus={...mailStatus,...await rpc("warboost_test_mail_action",{
          p_user_id:user.id,p_contract_id:input.contract_id,p_action:"status",p_input:{}})}}
        catch(e){if(e.code!=="COMMERCIAL_SCHEMA_MISSING")throw e;mailStatus={mail_schema_ready:false}}
        return {...await rpc("warboost_test_contract_operation",{p_user_id:user.id,
          p_contract_id:input.contract_id,p_action:"status",p_input:{}}),
          ...mailStatus,
          notifications:await service.notificationStatus(user,input),
          ...(observed?{operation:observed}:{}),
          schema_ready:true,mail_capability:testMailCapability(user),
          withdrawal_execution_available:withdrawalOperatorAvailable(user,input)};
      }catch(e){
        if(e.code!=="COMMERCIAL_SCHEMA_MISSING")throw e;
        return {schema_ready:false,operation:null,mail:[],error:"TEST_OPERATIONS_MIGRATION_REQUIRED",
          mail_capability:testMailCapability()};
      }
    },
    async prepareMail(user,input){
      if(input.send===true){
        requireTestContracts();
        return createTestMailer({rpc,document:service.document,operations:service.operations})(user,input);
      }
      await service.document(user,input);
      return {...await rpc("warboost_test_contract_operation",{p_user_id:user.id,
        p_contract_id:input.contract_id,p_action:"mail_prepare",p_input:{}}),
        mail_capability:testMailCapability()};
    },
    async executeWithdrawal(user,input){
      requireTestContracts();
      return processWithdrawal(user,input);
    },
    async prepareInvoice(user,input){
      // The newer debit guard stays CLOSED. This action can decorate only an
      // already held draft; it never creates, finalizes, sends or pays an invoice.
      const parameters=await service.invoiceParameters(user,input);
      const account=await row("warboost_billing_accounts","user_id",user.id),
        local=await row("warboost_subscriptions","user_id",user.id);
      if(local?.livemode!==false||!/^sub_[A-Za-z0-9]+$/.test(local?.stripe_subscription_id||"")||
        !/^cus_[A-Za-z0-9]+$/.test(account?.stripe_customer_id||""))fail("TEST_ORDER_NOT_VERIFIED");
      const sub=await provider(`subscriptions/${local.stripe_subscription_id}`);
      if(sub.object!=="subscription"||sub.livemode!==false||sub.id!==local.stripe_subscription_id||
        sub.metadata?.warboost_user_id!==user.id||idOf(sub.customer)!==account.stripe_customer_id)
        fail("TEST_ORDER_NOT_VERIFIED");
      const invoiceId=idOf(sub.latest_invoice);
      if(!/^in_[A-Za-z0-9]+$/.test(invoiceId||""))fail("TEST_INVOICE_DRAFT_REQUIRED");
      if(invoiceId===AUTHORIZED_TEST_OPERATION.invoice_id)fail("TEST_HISTORICAL_INVOICE_PROTECTED");
      const invoice=await provider(`invoices/${invoiceId}?expand[]=lines.data.price`);
      const c=(await service.document(user,input)).contract;
      const check=d=>{
        if(d.object!=="invoice"||d.id!==invoiceId||d.livemode!==false||d.status!=="draft"||
          d.auto_advance!==false||idOf(d.customer)!==account.stripe_customer_id||
          idOf(d.subscription)!==sub.id||d.customer_address?.country!=="FR"||
          d.created*1000<Date.parse(c?.accepted_at)||!Number.isFinite(Date.parse(c?.accepted_at))||
          d.currency!=="eur"||d.total!==499||d.lines?.has_more!==false||d.lines?.data?.length!==1||
          d.automatic_tax?.enabled!==false||!Array.isArray(d.default_tax_rates)||d.default_tax_rates.length!==0||
          !Array.isArray(d.total_tax_amounts)||d.total_tax_amounts.length!==0||
          d.lines.data[0].quantity!==1||d.lines.data[0].amount!==499||
          d.lines.data[0].tax_rates?.length||d.lines.data[0].tax_amounts?.length||
          !priceMatches(d.lines.data[0].price,"test"))fail("TEST_INVOICE_DRAFT_REQUIRED");
      };
      check(invoice);
      const footer=parameters.invoice_update.footer;
      // Stripe documents footer updates on drafts. auto_advance=false must
      // ALREADY be true at first read: a late webhook cannot establish a hold.
      await provider(`invoices/${invoiceId}`,{method:"POST",params:{
        footer,auto_advance:"false"},idempotencyKey:`wb-test-footer-${invoiceId}-${parameters.country_evidence_id}`});
      const updated=await provider(`invoices/${invoiceId}?expand[]=lines.data.price`);
      check(updated);
      if(updated.footer!==footer)fail("TEST_INVOICE_FOOTER_NOT_VERIFIED");
      return {status:"TEST_HELD_DRAFT_NOTICE_VERIFIED",finalized:false,
        debit_authorized:false,renewal_collection_controlled:false,live_authorized:false};
    },
    async acknowledge(user,input){
      if(!uuid(input.contract_id)||!uuid(input.event_id)||input.received!==true)
        fail("DOCUMENT_RECEIPT_CONFIRMATION_REQUIRED",428);
      return call(user,"ack",{contract_id:input.contract_id,event_id:input.event_id});
    },
    async invoiceParameters(user,input){
      if(!uuid(input.contract_id)||!["initial","renewal"].includes(input.phase))fail("CONTRACT_INPUT_INVALID",400);
      await call(user,"document",{contract_id:input.contract_id});
      const permit=await loadTestPrecharge(user.id,input.phase,{db});
      if(permit.subject_reference!==input.contract_id)fail("TEST_EVIDENCE_CONTRACT_MISMATCH");
      const records=await db(`warboost_test_charge_evidence?id=eq.${encodeURIComponent(permit.evidence_id)}&limit=1`);
      const evidence=records?.[0];
      const policies=await db(`warboost_test_charge_policies?id=eq.${encodeURIComponent(evidence?.policy_id)}&limit=1`);
      // The evidence may have changed between the first evaluation and re-read.
      // Bind this candidate to the same contract before any provider request.
      if(evidence?.id!==permit.evidence_id||evidence?.subject_reference!==input.contract_id||
        evidence?.policy_id!==policies?.[0]?.id)fail("TEST_EVIDENCE_CONTRACT_MISMATCH");
      const current=evaluateTestPrecharge({evidence,policy:policies?.[0],userId:user.id,phase:input.phase});
      if(current.price_id!==permit.price_id)fail("TEST_INVOICE_PRICE_MISMATCH");
      const price=await provider(`prices/${encodeURIComponent(permit.price_id)}`);
      const product=await provider(`products/${encodeURIComponent(idOf(price.product)||"")}`);
      return prepareTestSubscriptionInvoice({price,product,evidence,policy:policies?.[0],userId:user.id,phase:input.phase});
    }
  };
  return service;
}
export const testContracts=createTestContractService();
export async function handleTestContractRequest(req,res,user,body={}){
  requireTestContracts();
  if(user?.app_metadata?.warboost_contract_test!==true)
    fail("TEST_SYNTHETIC_ACCOUNT_REQUIRED",403);
  const action=req.method==="GET"?String(req.query?.action||""):String(body.action||"");
  const get=req.method==="GET";
  let result;
  if(get&&action==="contract_test")result=await testContracts.list(user,"fr");
  else if(!get&&action==="contract_test_initialize")result=await testContracts.syntheticOffer(user);
  else if(get&&action==="contract_test_document"){
    result=await testContracts.document(user,{contract_id:req.query?.contract_id});
    res.setHeader("Content-Disposition",'attachment; filename="warboost-test-contract.json"');
    res.setHeader("X-Content-Type-Options","nosniff");
    res.setHeader("Content-Security-Policy","default-src 'none'; sandbox");
  }else if(get&&["contract_test_pdf","contract_test_invoice_pdf"].includes(action)){
    const bytes=await testContracts[action==="contract_test_pdf"?"documentPdf":"invoicePdf"](
      user,{contract_id:req.query?.contract_id});
    res.setHeader("Content-Type","application/pdf");
    res.setHeader("Content-Disposition",`attachment; filename="${action==="contract_test_pdf"?"warboost-contract-test":"stripe-invoice-test"}.pdf"`);
    res.setHeader("X-Content-Type-Options","nosniff");
    res.setHeader("Content-Security-Policy","default-src 'none'; sandbox");
    return res.status(200).send(bytes);
  }else if(get&&action==="contract_test_operations")result=await testContracts.operations(user,{contract_id:req.query?.contract_id});
  else if(get&&action==="contract_test_notifications")result=await testContracts.notificationStatus(user,{contract_id:req.query?.contract_id});
  else if(!get&&action==="contract_test_simulate_notifications")result=await testContracts.simulateNotifications(user,body);
  else if(get&&action==="contract_test_invoice_link")result=await testContracts.invoiceLink(user,{contract_id:req.query?.contract_id});
  else if(!get&&action==="contract_test_prepare_mail")result=await testContracts.prepareMail(user,body);
  else if(!get&&action==="contract_test_execute_withdrawal")result=await testContracts.executeWithdrawal(user,body);
  else if(!get&&action==="contract_test_prepare_invoice")result=await testContracts.prepareInvoice(user,body);
  else if(!get&&action==="contract_test_accept")result=await testContracts.accept(user,body);
  else if(!get&&action==="contract_test_sync_order")result=await testContracts.syncOrder(user,body);
  else if(!get&&action==="contract_test_confirm_order")result=await testContracts.confirmOrder(user,body);
  else if(!get&&action==="contract_test_withdraw_preview")result=await testContracts.previewWithdrawal(user,body);
  else if(!get&&action==="contract_test_withdraw")result=await testContracts.withdraw(user,body);
  else if(!get&&action==="contract_test_ack")result=await testContracts.acknowledge(user,body);
  else if(!get&&action==="contract_test_invoice_parameters")result=await testContracts.invoiceParameters(user,body);
  else fail("CONTRACT_ACTION_UNKNOWN",400);
  return res.status(200).json({ok:true,test:true,...result});
}

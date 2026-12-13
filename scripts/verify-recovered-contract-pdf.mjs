import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {execFileSync} from 'node:child_process';
import {createTestContractService,requireTestContracts} from '../lib/test-contracts.js';
import {acceptedContractPdf} from '../lib/test-contract-pdf.js';
import {officialInvoicePdf,verifiedInvoicePdfUrl} from '../lib/test-contract-documents.js';
import {fetchAuthenticatedTestPdf} from '../lib/test-contract-download.js';
const user={id:'11111111-1111-4111-8111-111111111111'},contractId='22222222-2222-4222-8222-222222222222';
const stamp='2026-12-01T10:00:00Z',terms='Texte synthétique de rétractation, résiliation, échéance, abonnement et preuve. '.repeat(5);
const contract={id:contractId,user_id:user.id,locale:'fr',terms_content:terms,terms_version:'fixture-v1',terms_sha256:createHash('sha256').update(terms).digest('hex'),accepted_at:stamp};
const doc={contract,events:[]};
process.env.STRIPE_PRICE_PRO_MONTHLY='price_Example';process.env.STRIPE_PRODUCT_PRO='prod_Example';
const price={id:'price_Example',product:'prod_Example',livemode:false,unit_amount:499,currency:'eur',tax_behavior:'inclusive',type:'recurring',billing_scheme:'per_unit',recurring:{interval:'month',interval_count:1,usage_type:'licensed'}};
const invoice={id:'in_Example',object:'invoice',livemode:false,customer:'cus_Example',subscription:'sub_Example',currency:'eur',total:499,amount_paid:499,status:'paid',billing_reason:'subscription_create',created:Date.parse(stamp)/1000+5,lines:{has_more:false,data:[{quantity:1,amount:499,price}]},invoice_pdf:'https://pay.stripe.com/invoice/test/pdf'};
const order={kind:'order',payload:{invoice_id:invoice.id,subscription_id:invoice.subscription,customer_id:invoice.customer}};
function fixture({document=doc,providerInvoice=invoice}={}){
 let calls=[];
 const s=createTestContractService({rpc:async(_,x)=>{calls.push(x.p_action);if(x.p_action==='document')return document;if(x.p_action==='order')return {order:{payload:x.p_input}};throw Error('unexpected RPC')},
 row:async(table)=>table==='warboost_billing_accounts'?{stripe_customer_id:invoice.customer}:{stripe_subscription_id:invoice.subscription,livemode:false},
 provider:async(path)=>{calls.push(path);return path.startsWith('subscriptions/')?{id:invoice.subscription,object:'subscription',livemode:false,customer:invoice.customer,latest_invoice:invoice.id}:providerInvoice},
 invoicePdfFetcher:async()=>{calls.push('PDF');return new Response('%PDF-1.7\ntest',{headers:{'content-type':'application/pdf'}})}});
 return {s,calls};
}
test('real PDF preserves French accents and TEST watermark',async()=>{let b=await acceptedContractPdf(doc);assert.equal(b.subarray(0,5).toString(),'%PDF-');let dir=await mkdtemp(join(tmpdir(),'wb-pdf-'));try{let path=join(dir,'t.pdf');await writeFile(path,b);let text=execFileSync('pdftotext',[path,'-'],{encoding:'utf8'});assert.match(text,/NON CONTRACTUEL \/ TEST/);assert.match(text,/rétractation/);assert.match(text,/échéance/);}finally{await rm(dir,{recursive:true,force:true})}});
test('reject altered immutable content and unapproved locale',async()=>{await assert.rejects(acceptedContractPdf({contract:{...contract,terms_content:terms+'x'}}));await assert.rejects(acceptedContractPdf({contract:{...contract,locale:'zh'}}),e=>e.code==='TEST_PDF_LOCALE_NOT_APPROVED')});
test('auth-scoped contract PDF, no provider calls',async()=>{const {s,calls}=fixture();assert.equal((await s.documentPdf(user,{contract_id:contractId})).subarray(0,5).toString(),'%PDF-');assert.deepEqual(calls,['document'])});
test('another account rejected before provider',async()=>{const {s,calls}=fixture({document:{...doc,contract:{...contract,user_id:'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'}}});await assert.rejects(s.documentPdf(user,{contract_id:contractId}));await assert.rejects(s.invoicePdf(user,{contract_id:contractId}));assert.deepEqual(calls,['document','document'])});
test('invoice PDF requires recorded paid order and same TEST invoice',async()=>{const no=fixture();await assert.rejects(no.s.invoicePdf(user,{contract_id:contractId}));assert.ok(!no.calls.includes('PDF'));const yes=fixture({document:{...doc,events:[order]}});assert.equal((await yes.s.invoicePdf(user,{contract_id:contractId})).subarray(0,5).toString(),'%PDF-');assert.equal(yes.calls.at(-1),'PDF')});
for(const [name,v] of [['live',{livemode:true}],['wrong customer',{customer:'cus_Other'}],['wrong amount',{total:599}],['unpaid',{status:'open'}]])test('reject '+name+' invoice',async()=>{let {s,calls}=fixture({document:{...doc,events:[order]},providerInvoice:{...invoice,...v}});await assert.rejects(s.invoicePdf(user,{contract_id:contractId}));assert.ok(!calls.includes('PDF'))});
test('read-only Stripe lookup and only confirmed initial invoice creates local order proof',async()=>{const {s,calls}=fixture();let result=await s.syncOrder(user,{contract_id:contractId});assert.equal(result.order.payload.invoice_id,invoice.id);assert.deepEqual(calls,['document','subscriptions/sub_Example','invoices/in_Example?expand[]=lines.data.price','order'])});
test('renewal cannot become newly accepted contract order',async()=>{let {s,calls}=fixture({providerInvoice:{...invoice,billing_reason:'subscription_cycle'}});await assert.rejects(s.syncOrder(user,{contract_id:contractId}));assert.ok(!calls.includes('order'))});
test('strict Stripe PDF download origin and no redirect',async()=>{for(const u of ['http://pay.stripe.com/invoice/a/pdf','https://pay.stripe.com.evil.example/invoice/a/pdf','https://pay.stripe.com:8080/invoice/a/pdf','https://pay.stripe.com/invoice/a/pdf#x'])assert.throws(()=>verifiedInvoicePdfUrl(u));await assert.rejects(officialInvoicePdf(invoice.invoice_pdf,{fetcher:async(_,opt)=>{assert.equal(opt.redirect,'error');return new Response('not PDF',{headers:{'content-type':'application/pdf'}})}}))});
test('client download rejects session switch during fetch',async()=>{let session={user:{id:user.id},access_token:'testtoken'};await assert.rejects(fetchAuthenticatedTestPdf({action:'contract_test_pdf',contractId,getSession:()=>session,fetcher:async(_,o)=>{assert.equal(o.headers.Authorization,'Bearer testtoken');session={user:{id:'other'},access_token:'other'};return new Response('%PDF-1.7',{headers:{'content-type':'application/pdf'}})}}),/AUTH_CHANGED/)});
test('contract operations stay disabled in LIVE/OFF',()=>{process.env.WARBOOST_TEST_CONTRACTS_ENABLED='true';for(const mode of ['live','off']){process.env.WARBOOST_COMMERCIAL_MODE=mode;assert.throws(()=>requireTestContracts())}});

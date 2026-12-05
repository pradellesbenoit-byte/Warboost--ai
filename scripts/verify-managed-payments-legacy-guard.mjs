import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const read=file=>fs.readFileSync(file,"utf8");
const api=read("api/pro.js");
const checkout=read("lib/commercial-pro.js");
const stripeConfig=read("lib/stripe-test.js");
const legacy=read("lib/launch-candidate.js");
const legacyUi=read("lib/launch-candidate-ui.js");
const app=read("app.js");
const sw=read("sw.js");

assert.equal(fs.readdirSync("api").filter(file=>file.endsWith(".js")&&!file.startsWith("_")).length,12,
  "Managed Payments must reuse the existing twelve public Vercel functions");
assert.match(api,/async fetch\(request\)/);
assert.match(api,/Buffer\.from\(await request\.arrayBuffer\(\)\)/);
assert.ok(api.indexOf("Buffer.from(await request.arrayBuffer())")<api.indexOf("const returned=await handleApiRequest(req,res)"),
  "Vercel request bytes must be acquired before the existing API handler");
assert.ok(api.indexOf('String(req.query?.action||"")==="webhook"')<api.indexOf("const parsedBody=req.method"),
  "the webhook branch must run before any ordinary JSON request-body parsing");
assert.match(api,/CUSTOM_TEST_BILLING_RETIRED/);
assert.match(api,/TEST_CHECKOUT_ACTION_RETIRED/);
for(const action of ["test_setup_intent","prepare_test_subscription","cancel_test_pending","checkout_test_beta"])
  assert.ok(api.includes(action),`legacy action ${action} remains explicitly retired`);

assert.match(checkout,/managed_payments\[enabled\]/);
assert.match(stripeConfig,/2025-03-31\.basil/);
for(const parameter of ["automatic_tax","tax_id_collection","adaptive_pricing","payment_method_types",
  "payment_method_configuration","customer_update","shipping_address_collection","invoice_creation"])
  assert.doesNotMatch(checkout,new RegExp(parameter),
    `${parameter} must not be reintroduced into Managed Payments Checkout`);
assert.match(legacy,/managed_payments_required:true/);
assert.match(legacy,/MANAGED_PAYMENTS_REQUIRED/);
assert.match(legacy,/handleLaunchVerifiedWebhook=\(\)=>\{fail\("MANAGED_PAYMENTS_REQUIRED",410\)\}/);
assert.match(legacyUi,/state\.managed_payments_required===true/);
assert.match(app,/test_managed_checkout_enabled/);
assert.doesNotMatch(app,/await beginProTestSetup\(country\)/);
assert.match(sw,/managed-payments-r1/);

console.log("Managed Payments legacy guard PASS: raw Vercel request first, 12 functions, custom billing retired, no parallel charge path.");

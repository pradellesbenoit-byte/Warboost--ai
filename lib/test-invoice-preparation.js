// Offline TEST-only preparation, not a payment authorization or a Stripe invoice.
// No network, customer write, subscription mutation, invoice creation or refund.
export const FR_DECEMBER_2026_VAT_NOTICE="TVA non applicable, article 293 B du CGI";
export const WARBOOST_PERSONAL_AI_TAX_CODE="txcd_10105001";
function reject(code){throw Object.assign(new Error(code),{code});}
export function prepareFrenchTestInvoice({mode,price,product,country,taxRegime,invoiceDate}={}){
  if(mode!=="test"||price?.livemode!==false||product?.livemode!==false)reject("TEST_MODE_REQUIRED");
  if(country!=="FR"||taxRegime!=="FR_FRANCHISE_CONFIRMED")reject("FRENCH_FRANCHISE_SCOPE_REQUIRED");
  // The requested legal reference is limited to December 2026. A future
  // reference requires an explicitly reviewed update, never a silent fallback.
  if(!/^2026-12-\d\d$/.test(invoiceDate||"")||!Number.isFinite(Date.parse(invoiceDate+"T00:00:00Z"))||
      new Date(invoiceDate+"T00:00:00Z").toISOString().slice(0,10)!==invoiceDate)
    reject("INVOICE_LEGAL_REFERENCE_DATE_UNVALIDATED");
  const productId=typeof price.product==="string"?price.product:price.product?.id;
  if(!/^price_/.test(price.id||"")||!/^prod_/.test(product.id||"")||productId!==product.id||
      price.active!==true||product.active!==true||price.unit_amount!==499||price.currency!=="eur"||
      price.tax_behavior!=="inclusive"||price.type!=="recurring"||price.recurring?.interval!=="month"||
      price.recurring?.interval_count!==1||price.recurring?.usage_type!=="licensed")
    reject("TEST_PRICE_CONTRACT_MISMATCH");
  const code=typeof product.tax_code==="string"?product.tax_code:product.tax_code?.id;
  if(code!==WARBOOST_PERSONAL_AI_TAX_CODE)reject("TEST_PRODUCT_TAX_CODE_REVIEW_REQUIRED");
  return Object.freeze({
    status:"TEST_PARAMETERS_ONLY_NOT_AN_ISSUED_INVOICE",
    livemode:false,charge_authorized:false,provider_invoice_id:null,
    total_centimes:499,currency:"eur",interval:"month",
    vat_treatment:"franchise_no_vat_charged_not_zero_rate",
    tax_rate_id:null,legal_notice:FR_DECEMBER_2026_VAT_NOTICE,
    // A candidate set for a separately approved TEST draft only. Not sent by
    // this helper: customer, line linkage and provider-version checks still lack.
    candidate_draft_parameters:Object.freeze({
      auto_advance:false,automatic_tax:Object.freeze({enabled:false}),
      default_tax_rates:Object.freeze([]),footer:FR_DECEMBER_2026_VAT_NOTICE
    }),
    missing_before_issuance:Object.freeze([
      "VERIFIED_SERVER_COUNTRY_EVIDENCE",
      "COMPLETE_VALIDATED_ISSUER_AND_CUSTOMER_FIELDS",
      "TEST_CUSTOMER_AND_EXISTING_PRICE_LINKAGE",
      "STRIPE_TEST_DRAFT_AND_PDF_VERIFICATION",
      "DURABLE_CONTRACT_DELIVERY"
    ])
  });
}

// Candidate parameters only: no network or provider mutation.
export const FR_DECEMBER_2026_VAT_NOTICE="TVA non applicable, article 293 B du CGI";
export const WARBOOST_PERSONAL_AI_TAX_CODE="txcd_10105001";
const reject=code=>{throw Object.assign(new Error(code),{code})};
export function prepareFrenchTestInvoice({mode,price,product,country,taxRegime,invoiceDate}={}){
  if(mode!=="test"||price?.livemode!==false||product?.livemode!==false)reject("TEST_MODE_REQUIRED");
  if(country!=="FR"||taxRegime!=="FR_FRANCHISE_CONFIRMED")reject("FRENCH_FRANCHISE_SCOPE_REQUIRED");
  if(!/^2026-12-\d\d$/.test(invoiceDate||"")||!Number.isFinite(Date.parse(invoiceDate+"T00:00:00Z"))||
    new Date(invoiceDate+"T00:00:00Z").toISOString().slice(0,10)!==invoiceDate)reject("INVOICE_LEGAL_REFERENCE_DATE_UNVALIDATED");
  const productId=typeof price.product==="string"?price.product:price.product?.id;
  if(!/^price_/.test(price.id||"")||!/^prod_/.test(product.id||"")||productId!==product.id||
    price.active!==true||product.active!==true||price.unit_amount!==499||price.currency!=="eur"||
    price.tax_behavior!=="inclusive"||price.type!=="recurring"||price.recurring?.interval!=="month"||
    price.recurring?.interval_count!==1||price.recurring?.usage_type!=="licensed")reject("TEST_PRICE_CONTRACT_MISMATCH");
  if((typeof product.tax_code==="string"?product.tax_code:product.tax_code?.id)!==WARBOOST_PERSONAL_AI_TAX_CODE)
    reject("TEST_PRODUCT_TAX_CODE_REVIEW_REQUIRED");
  return Object.freeze({candidate_draft_parameters:Object.freeze({
    auto_advance:false,automatic_tax:Object.freeze({enabled:false}),default_tax_rates:Object.freeze([]),
    footer:FR_DECEMBER_2026_VAT_NOTICE})});
}

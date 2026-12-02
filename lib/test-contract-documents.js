import {billingError} from "./billing-store.js";
const fail=()=>{throw billingError("TEST_INVOICE_PDF_UNAVAILABLE","PDF officiel Stripe TEST indisponible.",409)};
export function verifiedInvoicePdfUrl(value){
  try{
    const u=new URL(value);
    if(u.protocol!=="https:"||u.username||u.password||u.port||u.hash||
      !["pay.stripe.com","invoice.stripe.com"].includes(u.hostname)||
      !/^\/invoice\/[A-Za-z0-9_/-]+\/pdf$/.test(u.pathname))fail();
    return u.href;
  }catch{fail()}
}
export function verifiedHostedInvoiceUrl(value){
  try{
    const u=new URL(value);
    if(u.protocol!=="https:"||u.username||u.password||u.port||u.hash||
      !(u.hostname==="invoice.stripe.com"&&/^\/i\/[A-Za-z0-9_/-]+$/.test(u.pathname)||
        u.hostname==="pay.stripe.com"&&/^\/invoice\/[A-Za-z0-9_/-]+$/.test(u.pathname))||
      u.pathname.endsWith("/pdf"))fail();
    return u.href;
  }catch{fail()}
}
export async function officialInvoicePdf(value,{fetcher=fetch}={}){
  let url=verifiedInvoicePdfUrl(value);
  const signal=AbortSignal.timeout(10000);
  try{
  let response;
  for(let hop=0;hop<=3;hop++){
    response=await fetcher(url,{redirect:"manual",signal,referrerPolicy:"no-referrer"});
    if(![301,302,303,307,308].includes(response.status))break;
    const location=response.headers.get("location");
    await response.body?.cancel().catch(()=>{});
    if(hop===3||!location)fail();
    const next=new URL(location,url);
    // Exact Stripe hosts only. Unknown CDN locations fail closed; the hosted
    // invoice alternative remains available. Never forward bearer credentials.
    if(next.hostname==="invoice.stripe.com"&&/^\/i\/[A-Za-z0-9_/-]+\/pdf$/.test(next.pathname)){
      const adapted=new URL(next);adapted.pathname="/invoice/"+next.pathname.slice(3);
      verifiedInvoicePdfUrl(adapted.href);
      url=next.href;
    }else url=verifiedInvoicePdfUrl(next.href);
  }
  const mime=response.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
  if(!response.ok||!["application/pdf","application/octet-stream"].includes(mime)){
    await response.body?.cancel().catch(()=>{});fail();
  }
  const max=5*1024*1024,reader=response.body?.getReader();
  if(!reader)fail();
  const chunks=[];let size=0;
  try{
    while(true){
      const {done,value}=await reader.read();if(done)break;
      size+=value.byteLength;if(size>max)fail();
      chunks.push(Buffer.from(value));
    }
  }finally{await reader.cancel().catch(()=>{})}
  const bytes=Buffer.concat(chunks);
  if(bytes.length<8||bytes.subarray(0,5).toString()!=="%PDF-")fail();
  return bytes;
  }catch{fail()}
}

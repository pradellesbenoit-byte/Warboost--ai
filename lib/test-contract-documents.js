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
export async function officialInvoicePdf(value,{fetcher=fetch}={}){
  const url=verifiedInvoicePdfUrl(value);
  const response=await fetcher(url,{redirect:"error",signal:AbortSignal.timeout(10000)});
  if(!response.ok||!response.headers.get("content-type")?.toLowerCase().startsWith("application/pdf"))fail();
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
}

// Browser only. Credentials stay in the Authorization header, never in URLs.
export async function fetchAuthenticatedTestPdf({action,contractId,getSession,fetcher=fetch}){
  const before=getSession();
  if(!before?.access_token||!before.user?.id)throw new Error("AUTH_REQUIRED");
  if(!["contract_test_pdf","contract_test_invoice_pdf"].includes(action))throw new Error("TEST_PDF_ACTION_INVALID");
  const query=new URLSearchParams({action,contract_id:contractId});
  const response=await fetcher(`/api/pro?${query}`,{
    headers:{Authorization:`Bearer ${before.access_token}`},cache:"no-store",signal:AbortSignal.timeout(20000)
  });
  if(!response.ok||!response.headers.get("content-type")?.startsWith("application/pdf"))
    throw new Error("TEST_PDF_DOWNLOAD_FAILED");
  const blob=await response.blob();
  const after=getSession();
  if(after?.user?.id!==before.user.id||after?.access_token!==before.access_token)throw new Error("AUTH_CHANGED");
  if(!blob.size||blob.size>5*1024*1024||
    new TextDecoder().decode(await blob.slice(0,5).arrayBuffer())!=="%PDF-")
    throw new Error("TEST_PDF_DOWNLOAD_FAILED");
  // The session might have changed while reading the Blob's signature as well.
  const final=getSession();
  if(final?.user?.id!==before.user.id||final?.access_token!==before.access_token)throw new Error("AUTH_CHANGED");
  return blob;
}

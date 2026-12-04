import {createHash} from "node:crypto";
import {brandedPdf,frenchDate} from "./document-pdf-layout.js";
export async function launchContractPdf({contract:c}){
 if(c?.locale!=="fr"||typeof c.terms_content!=="string"||c.terms_content.length<100||c.terms_content.length>200000||
  !/^[a-f0-9]{64}$/.test(c.terms_sha256||"")||typeof c.terms_version!=="string"||
  !Number.isFinite(Date.parse(c.accepted_at))||
  createHash("sha256").update(c.terms_content,"utf8").digest("hex")!==c.terms_sha256)
  throw Object.assign(Error("LAUNCH_CONTRACT_ARCHIVE_INVALID"),{status:409});
 const pdf=await brandedPdf({title:"Mon contrat WarBoost",subtitle:"Copie du texte accepté — archive TEST",
  attachment:c.terms_content,attachmentName:"texte-accepte-original.txt",digest:c.terms_sha256});
 pdf.flow(`Version : ${c.terms_version} · Langue : ${c.locale}\nAcceptation : ${frenchDate(c.accepted_at)}`,{color:"muted"});
 pdf.flow("SHA-256 du texte accepté\n"+c.terms_sha256,{size:8,color:"muted",gap:16});
 pdf.flow("Texte archivé intégral",{size:14,heading:true,gap:12});
 // No editing, filtering, or substitution of historical accepted content.
 for(const paragraph of c.terms_content.split(/\n\n/)){
  const heading=paragraph.length<110&&!paragraph.includes("\n");
  pdf.flow(paragraph,{size:heading?11:9.5,color:heading?"aqua":"ink",heading,gap:10});
 }
 pdf.flow("Le fichier joint texte-accepte-original.txt conserve les octets UTF-8 originaux. La présentation est améliorée ; texte, version, date d’acceptation et empreinte source restent inchangés.",{size:8,color:"muted",gap:0});
 return pdf.finish();
}

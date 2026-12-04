import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
export const LAUNCH_VERSION="lancement-fr-2026-12-04-v3";
export const LAUNCH_PAGES=["conditions-commerciales.html","mentions-commerciales.html","confidentialite-commerciale.html"];
export async function launchDocument(){
 const parts=await Promise.all(LAUNCH_PAGES.map(async p=>{
  const html=await readFile(new URL("../"+p,import.meta.url),"utf8");
  const main=html.match(/<main\b[^>]*id="launch-document"[^>]*>([\s\S]*?)<\/main>/)?.[1];
  if(!main)throw Error("LAUNCH_DOCUMENT_SOURCE_MISSING");
  return main.replace(/<nav[\s\S]*?<\/nav>/,"").replace(/<\/(?:p|h[1-6]|li)>/g,"\n\n")
   .replace(/<[^>]*>/g,"").replace(/&amp;/g,"&").trim();
 }));
 const content=parts.join("\n\n---\n\n");
 return {version:LAUNCH_VERSION,locale:"fr",content,sha256:createHash("sha256").update(content).digest("hex"),
  approved:false,pages:LAUNCH_PAGES};
}

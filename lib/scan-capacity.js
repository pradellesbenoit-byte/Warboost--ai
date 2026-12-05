import {createHash,randomUUID} from "node:crypto";
import {fetchWithTimeout} from "./http-timeout.js";

// Shared admission for provider-backed scans. Scans are free and have NO daily
// quota (per account, network or global) for any authorised user, FREE, PRO or
// beta alike. The only limits are technical and identical for everyone, enforced
// atomically in PostgreSQL so they hold across every Vercel instance:
// simultaneous analyses, identical captures in flight, replayed requests and a
// short per-minute burst guard against automated abuse. Missing configuration
// fails CLOSED: the paid OCR provider is never called without a confirmed lease.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const env=name=>String(process.env[name]||"").trim();
const sbUrl=()=>(env("SUPABASE_URL")||env("NEXT_PUBLIC_SUPABASE_URL")||env("VITE_SUPABASE_URL")).replace(/\/$/,"");
const serviceKey=()=>env("SUPABASE_SERVICE_ROLE_KEY");

export const SCAN_CAPACITY_MESSAGES={
  SCAN_SERVICE_BUSY:"Beaucoup de joueurs analysent en ce moment. Réessaie dans une minute, ta capture est conservée.",
  SCAN_USER_BUSY:"Tes analyses précédentes sont encore en cours. Attends qu’elles se terminent puis réessaie.",
  SCAN_ALREADY_RUNNING:"Cette capture est déjà en cours d’analyse. Attends le résultat avant de la relancer.",
  SCAN_REQUEST_ALREADY_USED:"Cette demande d’analyse a déjà été envoyée. Relance l’analyse si besoin.",
  SCAN_BURST_LIMIT:"Trop d’analyses rapprochées. Réessaie dans une minute, ta capture est conservée.",
  SCAN_CAPACITY_UNAVAILABLE:"Le service d’analyse est momentanément indisponible. Réessaie dans quelques minutes."
};
const RETRY_AFTER={SCAN_SERVICE_BUSY:30,SCAN_USER_BUSY:20,SCAN_ALREADY_RUNNING:20,SCAN_REQUEST_ALREADY_USED:5,SCAN_BURST_LIMIT:60};
const BUSY=new Set(["SCAN_SERVICE_BUSY","SCAN_USER_BUSY","SCAN_ALREADY_RUNNING","SCAN_BURST_LIMIT"]);

export function scanRequestId(value){const id=String(value||"").trim();return UUID.test(id)?id.toLowerCase():randomUUID()}
export function scanFingerprint(scanType,images){
  const hash=createHash("sha256").update(String(scanType||""));
  for(const image of images||[])hash.update("\n").update(String(image||""));
  return hash.digest("hex");
}
async function rpc(name,params){
  if(!sbUrl()||!serviceKey())throw Object.assign(new Error("scan capacity not configured"),{code:"SCAN_CAPACITY_NOT_CONFIGURED"});
  const r=await fetchWithTimeout(`${sbUrl()}/rest/v1/rpc/${name}`,{method:"POST",
    headers:{apikey:serviceKey(),authorization:`Bearer ${serviceKey()}`,"content-type":"application/json"},body:JSON.stringify(params)},
    5000,{code:"SCAN_CAPACITY_TIMEOUT",message:"scan capacity timed out"});
  const body=await r.json().catch(()=>null);
  if(!r.ok){
    const missing=["42P01","42883","PGRST202","PGRST205"].includes(body?.code);
    throw Object.assign(new Error("scan capacity rpc failed"),{code:missing?"SCAN_CAPACITY_MIGRATION_REQUIRED":"SCAN_CAPACITY_DATABASE_ERROR"});
  }
  return body;
}

function refused(reason,status){
  // Any other reason (including a legacy FREE_* quota answer) is never shown as a
  // scan limit: it is treated as a temporary technical unavailability.
  const code=SCAN_CAPACITY_MESSAGES[reason]?reason:"SCAN_CAPACITY_UNAVAILABLE";
  return {ok:false,status:status||(BUSY.has(code)?429:code==="SCAN_REQUEST_ALREADY_USED"?409:503),
    code,message:SCAN_CAPACITY_MESSAGES[code],retry_after_seconds:RETRY_AFTER[code]||60};
}

export async function beginSharedScan({userId,requestId,scanType,images}){
  let result;
  try{
    // p_ip_digest/p_free keep the v2_5_35 signature; no quota is ever requested.
    result=await rpc("wb1_begin_scan",{p_user_id:String(userId),p_request_id:requestId,p_ip_digest:null,
      p_fingerprint:scanFingerprint(scanType,images),p_free:false});
  }catch(error){
    console.error("WarBoost scan capacity unavailable",{code:String(error?.code||"SCAN_CAPACITY_ERROR")});
    return refused("SCAN_CAPACITY_UNAVAILABLE",503);
  }
  if(result?.reserved!==true)return refused(String(result?.reason||"SCAN_CAPACITY_UNAVAILABLE"));
  let finished=false;
  return {ok:true,
    async finish({refund=false}={}){
      if(finished)return;finished=true;
      try{await rpc("wb1_finish_scan",{p_request_id:requestId,p_refund:Boolean(refund)})}
      catch(error){console.warn("WarBoost scan lease release deferred",{code:String(error?.code||"SCAN_CAPACITY_ERROR")})}
    }};
}

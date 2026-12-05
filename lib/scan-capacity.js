import {createHash,createHmac,randomUUID} from "node:crypto";
import {isIP} from "node:net";
import {fetchWithTimeout} from "./http-timeout.js";

// Shared admission for provider-backed scans. The per-instance guard only sees
// one Vercel instance; these limits are enforced atomically in PostgreSQL so
// they hold across every instance. Missing configuration fails CLOSED: a scan
// is never sent to the paid provider without a confirmed reservation.
const UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
const env=name=>String(process.env[name]||"").trim();
const sbUrl=()=>(env("SUPABASE_URL")||env("NEXT_PUBLIC_SUPABASE_URL")||env("VITE_SUPABASE_URL")).replace(/\/$/,"");
const serviceKey=()=>env("SUPABASE_SERVICE_ROLE_KEY");

export const SCAN_CAPACITY_MESSAGES={
  SCAN_SERVICE_BUSY:"Beaucoup de joueurs analysent en ce moment. Réessaie dans une minute, ta capture est conservée.",
  SCAN_USER_BUSY:"Tes analyses précédentes sont encore en cours. Attends qu’elles se terminent puis réessaie.",
  SCAN_ALREADY_RUNNING:"Cette capture est déjà en cours d’analyse. Attends le résultat avant de la relancer.",
  SCAN_REQUEST_ALREADY_USED:"Cette demande d’analyse a déjà été envoyée. Relance l’analyse si besoin.",
  FREE_ACCOUNT_LIMIT_REACHED:"Tu as utilisé tes analyses gratuites du jour. Elles reviennent demain ; ta capture est conservée.",
  FREE_NETWORK_LIMIT_REACHED:"Limite d’analyses gratuites atteinte pour ce réseau aujourd’hui. Réessaie demain.",
  FREE_GLOBAL_BUDGET_REACHED:"Les analyses gratuites du jour sont toutes utilisées. Réessaie demain ; ta capture est conservée.",
  FREE_BUDGET_DISABLED:"Les analyses gratuites sont momentanément suspendues. Réessaie plus tard.",
  SCAN_CAPACITY_UNAVAILABLE:"Le service d’analyse est momentanément indisponible. Réessaie dans quelques minutes."
};
const RETRY_AFTER={SCAN_SERVICE_BUSY:30,SCAN_USER_BUSY:20,SCAN_ALREADY_RUNNING:20,SCAN_REQUEST_ALREADY_USED:5};

export function scanRequestId(value){const id=String(value||"").trim();return UUID.test(id)?id.toLowerCase():randomUUID()}
export function scanFingerprint(scanType,images){
  const hash=createHash("sha256").update(String(scanType||""));
  for(const image of images||[])hash.update("\n").update(String(image||""));
  return hash.digest("hex");
}
// Trust only the platform-overwritten header on Vercel, else the direct socket.
// The digest secret may be dedicated, otherwise it is derived from the server
// key so no raw address is ever stored.
export function scanNetworkDigest(req,{vercel=process.env.VERCEL==="1",now=Date.now()}={}){
  const dedicated=env("WARBOOST_FREE_IP_HASH_SECRET"),base=dedicated.length>=32?dedicated:serviceKey();
  if(!base)return null;
  const secret=dedicated.length>=32?dedicated:createHmac("sha256",base).update("warboost-free-ip-digest-v1").digest("hex");
  const raw=String(vercel?req.headers?.["x-vercel-forwarded-for"]||"":req.socket?.remoteAddress||"").split(",")[0].trim().toLowerCase();
  const ip=raw.startsWith("::ffff:")&&isIP(raw.slice(7))===4?raw.slice(7):raw;
  if(!isIP(ip))return null;
  return createHmac("sha256",secret).update(`${new Date(now).toISOString().slice(0,10)}|${ip}`).digest("hex");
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
  const code=SCAN_CAPACITY_MESSAGES[reason]?reason:"SCAN_CAPACITY_UNAVAILABLE";
  return {ok:false,status:status||(code.startsWith("FREE_")||code==="SCAN_SERVICE_BUSY"||code==="SCAN_USER_BUSY"||code==="SCAN_ALREADY_RUNNING"?429:code==="SCAN_REQUEST_ALREADY_USED"?409:503),
    code,message:SCAN_CAPACITY_MESSAGES[code],retry_after_seconds:RETRY_AFTER[code]||(code.startsWith("FREE_")?3600:60)};
}

export async function beginSharedScan({req,userId,requestId,scanType,images,free}){
  const ipDigest=free?scanNetworkDigest(req):null;
  if(free&&!ipDigest)return refused("SCAN_CAPACITY_UNAVAILABLE",503);
  let result;
  try{
    result=await rpc("wb1_begin_scan",{p_user_id:String(userId),p_request_id:requestId,p_ip_digest:ipDigest,
      p_fingerprint:scanFingerprint(scanType,images),p_free:Boolean(free)});
  }catch(error){
    console.error("WarBoost scan capacity unavailable",{code:String(error?.code||"SCAN_CAPACITY_ERROR")});
    return refused("SCAN_CAPACITY_UNAVAILABLE",503);
  }
  if(result?.reserved!==true)return refused(String(result?.reason||"SCAN_CAPACITY_UNAVAILABLE"));
  let finished=false;
  return {ok:true,free_counted:result.free_counted===true,
    async finish({refund=false}={}){
      if(finished)return;finished=true;
      try{await rpc("wb1_finish_scan",{p_request_id:requestId,p_refund:Boolean(refund)})}
      catch(error){console.warn("WarBoost scan lease release deferred",{code:String(error?.code||"SCAN_CAPACITY_ERROR")})}
    }};
}

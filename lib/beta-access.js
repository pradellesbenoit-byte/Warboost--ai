import {fetchWithTimeout} from "./http-timeout.js";
import {requireUser} from "./auth.js";

export const BETA_RELEASE=true;
export const BETA_CONSENT_VERSION="2026-09-05-safe-launch-v2";
// The historical beta code closed on this date. Existing grants stay valid; new
// players never need a code for FREE personal or alliance access.
export const BETA_CODE_ACCEPT_UNTIL=Date.parse("2026-10-31T23:59:59Z");

function pick(...names){
  for(const name of names){
    const value=process.env[name];
    if(typeof value==="string"&&value.trim())return value.trim();
  }
  return "";
}
function listEnv(name){
  return [...new Set(String(process.env[name]||"").split(/[;,\n]/).map(x=>x.trim().toLowerCase()).filter(Boolean))];
}
function emailOf(value){return String(value||"").trim().toLowerCase()}
function consentHeader(req){return String(req.headers?.["x-warboost-beta-consent"]||"").trim()}
function sbUrl(){return pick("SUPABASE_URL","NEXT_PUBLIC_SUPABASE_URL","VITE_SUPABASE_URL").replace(/\/$/,"")}
function serviceKey(){return pick("SUPABASE_SERVICE_ROLE_KEY")}
function databaseConfigured(){return Boolean(sbUrl()&&serviceKey())}
function traceStage(trace,stage,started,status="ok",error=null){
  if(typeof trace!=="function")return;
  try{trace({stage,ms:Math.max(0,Date.now()-started),status,error:error?String(error):null})}catch{}
}
function supportAdmins(){return listEnv("WARBOOST_SUPPORT_ADMINS")}
function legacyInvites(){return listEnv("WARBOOST_BETA_EMAILS")}
function missingInviteTable(body,status){
  const raw=`${status||""} ${body?.code||""} ${body?.message||""} ${typeof body==="string"?body:""}`.toLowerCase();
  return /42p01|pgrst205|could not find the table|relation .*wb1_beta_invites.* does not exist/.test(raw);
}
async function parseJson(r){const text=await r.text();try{return text?JSON.parse(text):null}catch{return text}}
async function inviteRest(path,options={},timeoutMs=4500){
  if(!databaseConfigured())return {available:false,rows:[],missing:false,error:"SUPABASE_SERVICE_ROLE_KEY_MISSING"};
  try{
    const r=await fetchWithTimeout(`${sbUrl()}/rest/v1/${path}`,{
      ...options,
      headers:{apikey:serviceKey(),authorization:`Bearer ${serviceKey()}`,"content-type":"application/json",...(options.headers||{})}
    },timeoutMs,{code:"BETA_INVITES_TIMEOUT",message:"Beta invitation registry timed out"});
    const body=await parseJson(r);
    if(!r.ok){
      if(missingInviteTable(body,r.status))return {available:false,rows:[],missing:true,error:"BETA_INVITES_SCHEMA_MISSING"};
      return {available:false,rows:[],missing:false,error:"BETA_INVITES_DATABASE_ERROR",status:r.status,body};
    }
    return {available:true,rows:Array.isArray(body)?body:[],missing:false,error:null};
  }catch(e){return {available:false,rows:[],missing:false,error:e?.code||"BETA_INVITES_DATABASE_UNREACHABLE",status:e?.status||null,message:e?.message||""}}
}
function inviteActive(row){
  if(!row||!["pending","accepted"].includes(String(row.status||"").toLowerCase()))return false;
  if(row.expires_at){const expiry=Date.parse(row.expires_at);if(Number.isFinite(expiry)&&expiry<=Date.now())return false;}
  return true;
}
async function findInvite(user,timeoutMs=4500){
  const safe=emailOf(user?.email);if(!safe)return {available:databaseConfigured(),row:null,missing:false,error:null};
  const q=`wb1_beta_invites?email=eq.${encodeURIComponent(safe)}&select=*&limit=1`,out=await inviteRest(q,{},timeoutMs);
  const row=out.rows?.[0]||null;
  if(!out.available||row?.accepted_user_id===String(user.id))return {...out,row};
  // A changed email must not lose an owned invitation or bypass its revocation.
  const owned=await inviteRest(`wb1_beta_invites?accepted_user_id=eq.${encodeURIComponent(user.id)}&select=*&limit=100`,{},timeoutMs);
  if(!owned.available)return {...owned,row:null};
  const ownRow=owned.rows.find(x=>x.status==="revoked")||owned.rows.find(inviteActive)||owned.rows[0];
  return {...out,row:ownRow||row};
}
async function markAccepted(row,user,timeoutMs=1800){
  if(!row?.id||row.accepted_user_id)return {available:true,rows:[row]};
  const now=new Date().toISOString(),payload={status:"accepted",accepted_at:row.accepted_at||now,accepted_user_id:String(user?.id||"")||null,updated_at:now};
  // CAS ownership + current status/expiry in the UPDATE itself, not just an earlier GET.
  // This changes no counted capacity: pending and accepted already consume the same slot.
  const path=`wb1_beta_invites?id=eq.${encodeURIComponent(row.id)}&accepted_user_id=is.null&status=in.(pending,accepted)&or=${encodeURIComponent(`(expires_at.is.null,expires_at.gt.${now})`)}`;
  return await inviteRest(path,{method:"PATCH",headers:{Prefer:"return=representation"},body:JSON.stringify(payload)},timeoutMs);
}

export function betaConfig(){
  const legacy=legacyInvites(),admins=supportAdmins();
  return {
    release:BETA_RELEASE,
    enforced:true,
    configured:Boolean(legacy.length||admins.length||databaseConfigured()),
    invited_count:legacy.length,
    consent_version:BETA_CONSENT_VERSION,
    payments_enabled:false,
    pro_included:true,
    invite_source:databaseConfigured()?"database+legacy":"legacy-env",
    database_invites_available:databaseConfigured(),
    legacy_allowlist_count:legacy.length
  };
}

export async function betaConfigAsync(){
  const cfg=betaConfig(),probe=await inviteRest("wb1_beta_invites?select=id,status&limit=1000"),activeRows=probe.available?probe.rows.filter(inviteActive):[];
  const legacy=new Set(legacyInvites()),admins=supportAdmins();
  return {
    ...cfg,
    configured:Boolean(probe.available||legacy.size||admins.length),
    invited_count:probe.available?activeRows.length:legacy.size,
    database_invites_available:probe.available,
    database_invites_schema_missing:Boolean(probe.missing),
    invite_source:probe.available?(legacy.size?"database+legacy":"database"):(legacy.size?"legacy-env":"not-configured")
  };
}

// Legacy synchronous helper retained for compatibility with older modules.
// V2.5.26 server routes should prefer betaAccessForUserAsync().
export function betaAccessForUser(user){
  const cfg=betaConfig(),email=emailOf(user?.email),admin=supportAdmins().includes(email),legacy=legacyInvites().includes(email),allowed=Boolean(email&&(admin||legacy));
  return {...cfg,allowed,access_status:allowed?(admin?"support-admin":"legacy-invited"):(cfg.configured?"invite-required":"invite-setup-required")};
}

export async function betaAccessForUserAsync(user,{trace,inviteTimeoutMs=4500,acceptTimeoutMs=1800}={}){
  // Per-user access deliberately avoids scanning the entire invite table.
  // Health/admin screens may use betaConfigAsync() for aggregate counts.
  const started=Date.now(),base=betaConfig(),email=emailOf(user?.email),admin=supportAdmins().includes(email),legacy=legacyInvites().includes(email);
  let lookup;
  try{lookup=await findInvite(user,inviteTimeoutMs);traceStage(trace,"BETA_INVITE",started,lookup?.error?"degraded":"ok",lookup?.error||null)}
  catch(error){traceStage(trace,"BETA_INVITE",started,"error",error?.code||error?.name);throw error}
  const row=lookup.row;
  const cfg={...base,database_invites_available:lookup.available,database_invites_schema_missing:Boolean(lookup.missing),invite_source:lookup.available?(legacyInvites().length?"database+legacy":"database"):(legacyInvites().length?"legacy-env":"not-configured")};
  let allowed=false,source="none",reason="invite-required";

  // Support admins are a bootstrap path so the invite manager can never lock itself out.
  if(admin){allowed=true;source="support-admin";reason="support-admin";}
  else if(row){
    if(row.accepted_user_id&&String(row.accepted_user_id)!==String(user.id)){source="database";reason="owner-mismatch";}
    else if(inviteActive(row)){allowed=true;source="database";reason=String(row.status||"pending");}
    else{allowed=false;source="database";reason=String(row.status||"revoked")==="revoked"?"revoked":"expired";}
  }else if(legacy){allowed=true;source="legacy-env";reason="legacy-invited";}

  // A database revocation/expiry deliberately overrides a legacy allowlist entry.
  if(row&&!inviteActive(row)&&!admin){allowed=false;source="database";}
  if(allowed&&row&&!row.accepted_user_id&&!admin){
    const acceptStarted=Date.now();
    try{
      const accepted=await markAccepted(row,user,acceptTimeoutMs);
      const confirmed=accepted.rows?.find(x=>x.id===row.id&&String(x.accepted_user_id)===String(user.id)&&inviteActive(x));
      allowed=Boolean(confirmed);reason=allowed?"accepted":accepted.error?"invite-check-unavailable":"owner-mismatch";
      traceStage(trace,"BETA_ACCEPT",acceptStarted,allowed?"ok":"degraded",accepted?.error||(!allowed?reason:null));
    }catch(error){allowed=false;reason="invite-check-unavailable";traceStage(trace,"BETA_ACCEPT",acceptStarted,"degraded",error?.code||error?.name)}
  }

  const configured=Boolean(cfg.configured||lookup.available||admin||legacy);
  return {
    ...cfg,
    configured,
    allowed,
    code_eligible:Boolean(!allowed&&reason==="invite-required"&&lookup.available&&Date.now()<=BETA_CODE_ACCEPT_UNTIL),
    invite_source:source,
    invite_status:row?.status||null,
    access_status:!configured?"invite-setup-required":allowed?(source==="database"?(row?.status==="pending"?"invited":"accepted"):reason):reason
  };
}

export async function requireBetaUser(req,{consent=false,trace}={}){
  const authStarted=Date.now();
  let user;
  try{user=await requireUser(req);traceStage(trace,"AUTH_USER",authStarted,"ok")}
  catch(error){traceStage(trace,"AUTH_USER",authStarted,"error",error?.code||error?.name);throw error}
  const beta=await betaAccessForUserAsync(user,{trace});
  if(!beta.configured)throw Object.assign(new Error("Le registre d’invitations WarBoost doit être configuré avant l’ouverture de la bêta."),{status:503,code:"BETA_INVITES_NOT_CONFIGURED"});
  if(!beta.allowed)throw Object.assign(new Error(beta.access_status==="revoked"?"Accès bêta WarBoost révoqué":beta.access_status==="expired"?"Invitation bêta WarBoost expirée":"Invitation bêta WarBoost requise"),{status:403,code:beta.access_status==="revoked"?"BETA_INVITE_REVOKED":beta.access_status==="expired"?"BETA_INVITE_EXPIRED":"BETA_INVITE_REQUIRED"});
  if(consent&&consentHeader(req)!==BETA_CONSENT_VERSION)throw Object.assign(new Error("Consentement bêta requis avant l'envoi de données"),{status:428,code:"BETA_CONSENT_REQUIRED"});
  return {user,beta};
}

// Account access is open to every authenticated, consenting player. A beta
// invitation is only historical PRO evidence; it no longer gates alliance
// routes. A deliberate revocation remains a block. Alliance authority (R4/R5,
// membership, ownership) is verified separately and canonically on each route.
export function accountAccessFromBeta(beta){
  const revoked=beta?.access_status==="revoked";
  return {allowed:!revoked,access_status:revoked?"revoked":"account",beta_invited:beta?.allowed===true};
}
export async function requireAccountUser(req,{consent=false,trace}={}){
  const authStarted=Date.now();
  let user;
  try{user=await requireUser(req);traceStage(trace,"AUTH_USER",authStarted,"ok")}
  catch(error){traceStage(trace,"AUTH_USER",authStarted,"error",error?.code||error?.name);throw error}
  if(consent&&consentHeader(req)!==BETA_CONSENT_VERSION)throw Object.assign(new Error("Consentement requis avant l'envoi de données"),{status:428,code:"BETA_CONSENT_REQUIRED"});
  const beta=await betaAccessForUserAsync(user,{trace});
  const access=accountAccessFromBeta(beta);
  if(!access.allowed)throw Object.assign(new Error("Accès WarBoost révoqué"),{status:403,code:"BETA_INVITE_REVOKED"});
  return {user,beta,access};
}

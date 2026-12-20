import {mergeFreshRecord} from "./field-freshness.js";
import {parseLocalServerStartDate} from "./season7-knowledge.js";

const CORE_FIELDS=["number","name","lifecycle","lifecycle_source","day","server_start_date","total_days","progress_pct",
  "profession","resistance","focus","ended_at","measured_hybrid_synergy","awakening_swap",
  "crystal_event_eligible","crystal_event_source","updated_at","field_updated_at","field_source",
  "source","server_id","record_key"];
const OPTIONAL_NUMBER_FIELDS=["day","progress_pct","resistance"];
const LIFECYCLES=new Set(["preseason","active","ended","interseason","unknown"]);
const num=value=>{
  if(value===null||value===undefined||String(value).trim()==="")return null;
  const parsed=Number(value);
  return Number.isFinite(parsed)?parsed:null;
};
const seasonNumber=value=>{
  if(value===null||value===undefined||String(value).trim()==="")return null;
  const parsed=Number(value);
  return Number.isSafeInteger(parsed)&&parsed>=0?parsed:null;
};
const cleanServerId=value=>String(value??"").trim().replace(/[^\w-]/g,"").slice(0,20);
const serverKey=serverId=>cleanServerId(serverId)||"profile";
const seasonKey=number=>{const parsed=seasonNumber(number);return parsed===null?"unknown":`s${parsed}`};
export function seasonProfileKey(serverId,number){return `${serverKey(serverId)}|${seasonKey(number)}`}
function cleanLifecycle(value){
  const lifecycle=String(value||"unknown").trim().toLowerCase();
  return LIFECYCLES.has(lifecycle)?lifecycle:"unknown";
}
function cleanRecord(record={},key=""){
  const out={};
  for(const field of CORE_FIELDS){
    if(!Object.hasOwn(record,field))continue;
    const value=record[field];
    if(OPTIONAL_NUMBER_FIELDS.includes(field))out[field]=num(value);
    else if(field==="server_start_date")out.server_start_date=parseLocalServerStartDate(value);
    else if(field==="number")out.number=seasonNumber(value);
    else if(field==="lifecycle")out.lifecycle=cleanLifecycle(value);
    else if(field==="profession"||field==="name"||field==="focus")out[field]=String(value??"").trim().slice(0,80);
    else if(field==="server_id")out.server_id=cleanServerId(value)||null;
    else if(field==="record_key")out.record_key=String(value||key).slice(0,80);
    else if(field==="field_updated_at"||field==="field_source")out[field]=value&&typeof value==="object"?{...value}:{};
    else out[field]=value;
  }
  out.number=out.number??null;
  out.lifecycle=cleanLifecycle(out.lifecycle);
  out.lifecycle_source=String(out.lifecycle_source||"").slice(0,40)||null;
  out.day=out.day??null;out.total_days=num(out.total_days);
  const progress=num(out.progress_pct),resistance=num(out.resistance);
  out.progress_pct=progress===null?null:Math.max(0,Math.min(100,progress));
  out.profession=out.profession||"";
  out.resistance=resistance===null?null:Math.max(0,resistance);
  out.server_id=out.server_id||null;
  out.record_key=out.record_key||key||null;
  return out;
}
export function normalizeSeasonProfileRecords(value){
  const records=value&&typeof value==="object"&&!Array.isArray(value)?value:{};
  return Object.fromEntries(Object.entries(records).slice(-64).map(([key,row])=>[
    String(key).slice(0,80),cleanRecord(row,key)
  ]));
}
export function normalizeSeasonProfileState(season={},serverId){
  const records=normalizeSeasonProfileRecords(season?.profile_records);
  const selectedByServer={...(season?.selected_by_server||{})};
  const existingServer=cleanServerId(season?.server_id)||cleanServerId(serverId)||null;
  const existingNumber=seasonNumber(season?.number);
  const hasLegacyValues=Boolean(season?.updated_at||existingNumber||season?.profession||season?.lifecycle_source);
  if(hasLegacyValues){
    const key=season?.record_key||seasonProfileKey(existingServer,existingNumber);
    const row=cleanRecord({...season,server_id:existingServer,record_key:key},key);
    if(!records[key])records[key]=row;
    const server=serverKey(existingServer);
    if(!selectedByServer[server])selectedByServer[server]=key;
  }
  return selectSeasonProfile({...season,profile_records:records,selected_by_server:selectedByServer},serverId);
}
export function seasonRecordForServer(season={},serverId,number=null){
  return selectSeasonProfile(season,serverId,number);
}
export function selectSeasonProfile(season={},serverId,number=null){
  const records=normalizeSeasonProfileRecords(season?.profile_records);
  const selectedByServer={...(season?.selected_by_server||{})};
  const server=serverKey(serverId),hasRequestedNumber=arguments.length>=3;
  const requestedKey=hasRequestedNumber?seasonProfileKey(serverId,number):null;
  const selectedKey=selectedByServer[server];
  let row=requestedKey&&records[requestedKey]?records[requestedKey]:
    !hasRequestedNumber&&selectedKey&&records[selectedKey]?records[selectedKey]:null;
  if(!row&&!hasRequestedNumber&&season?.record_key&&season.server_id===(cleanServerId(serverId)||null)&&records[season.record_key]){
    row=records[season.record_key];selectedByServer[server]=season.record_key;
  }
  if(!row&&hasRequestedNumber&&number!==null&&number!==undefined&&number!==""){
    const key=seasonProfileKey(serverId,number);
    row=records[key]||null;
  }
  const identity=row?.record_key||(hasRequestedNumber?requestedKey:null);
  if(identity)selectedByServer[server]=identity;
  return {...cleanRecord(row||{number:hasRequestedNumber&&number!=="other"?number:null,lifecycle:"unknown",server_id:cleanServerId(serverId)||null,record_key:identity},identity||""),
    profile_records:records,selected_by_server:selectedByServer,
    server_id:cleanServerId(serverId)||null,record_key:identity};
}
export function saveSeasonProfile(season={},draft={},serverId,{at=new Date().toISOString()}={}){
  const number=seasonNumber(draft.number);
  const lifecycle=cleanLifecycle(draft.lifecycle);
  const effectiveLifecycle=lifecycle;
  const key=seasonProfileKey(serverId,number),records=normalizeSeasonProfileRecords(season?.profile_records);
  const legacyServer=cleanServerId(season?.server_id),targetServer=cleanServerId(serverId);
  const legacyNumber=seasonNumber(season?.number);
  const legacyMatches=!legacyServer||legacyServer===targetServer;
  const sameRecord=records[key]||(
    legacyMatches&&legacyNumber===number?cleanRecord({...season,server_id:targetServer||null,record_key:key},key):{}
  );
  const updatedAt=String(at);
  const optionalNumber=field=>{
    const parsed=num(draft[field]);
    if(parsed===null)return null;
    if(field==="progress_pct")return Math.max(0,Math.min(100,parsed));
    return Math.max(0,parsed);
  };
  const profession=String(draft.profession??"").trim().slice(0,60);
  const row={
    ...sameRecord,number,name:number!==null?`S${number}`:"",server_id:cleanServerId(serverId)||null,record_key:key,
    lifecycle:effectiveLifecycle,lifecycle_source:"manual",
    day:optionalNumber("day"),
    server_start_date:Object.hasOwn(draft,"server_start_date")?parseLocalServerStartDate(draft.server_start_date):(sameRecord.server_start_date||null),
    progress_pct:optionalNumber("progress_pct"),
    profession,resistance:optionalNumber("resistance"),
    ended_at:["ended","interseason"].includes(effectiveLifecycle)?updatedAt:null,
    updated_at:updatedAt,source:"confirmed_manual",
    field_updated_at:{...(sameRecord.field_updated_at||{})},
    field_source:{...(sameRecord.field_source||{})}
  };
  for(const field of ["number","lifecycle","day","server_start_date","progress_pct","profession","resistance"]){
    row.field_updated_at[field]=updatedAt;row.field_source[field]="confirmed_manual";
  }
  records[key]=row;
  const selectedByServer={...(season?.selected_by_server||{}),[serverKey(serverId)]:key};
  return {...row,profile_records:records,selected_by_server:selectedByServer};
}
function sourceRank(record){
  const source=String(record?.source||record?.field_source?.lifecycle||"");
  return ["confirmed_manual","confirmed_scan","owner_confirmed_scan"].includes(source)?2:1;
}
function newerRecord(left,right){
  const rankLeft=sourceRank(left),rankRight=sourceRank(right);
  if(rankLeft!==rankRight)return rankRight>rankLeft?right:left;
  const leftAt=Date.parse(left?.updated_at||"")||0,rightAt=Date.parse(right?.updated_at||"")||0;
  return rightAt>=leftAt?right:left;
}
function selectedRecord(left,right){
  const leftRank=sourceRank(left),rightRank=sourceRank(right);
  if(leftRank!==rightRank)return rightRank>leftRank?right:left;
  const leftAt=Date.parse(left?.field_updated_at?.number||left?.updated_at||"")||0;
  const rightAt=Date.parse(right?.field_updated_at?.number||right?.updated_at||"")||0;
  return rightAt>=leftAt?right:left;
}
export function mergeSeasonProfileState(base={},incoming={},serverOverride=null){
  const records={...normalizeSeasonProfileRecords(base?.profile_records)};
  const serverId=cleanServerId(serverOverride)||cleanServerId(incoming?.server_id)||cleanServerId(base?.server_id)||null;
  const server=serverKey(serverId);
  const mergeRow=(previous,next)=>{
    if(!previous)return next;
    if(String(next?.source||"")==="confirmed_manual")return newerRecord(previous,next);
    return mergeFreshRecord(previous,next,CORE_FIELDS.filter(field=>!["field_updated_at","field_source","updated_at","source","server_id","record_key"].includes(field)),{
      baseFallbackAt:previous.updated_at,incomingFallbackAt:next.updated_at,
      baseSource:previous.source||"season",incomingSource:next.source||"season"
    });
  };
  for(const [key,row] of Object.entries(normalizeSeasonProfileRecords(incoming?.profile_records))){
    records[key]=mergeRow(records[key],row);
  }
  const selectedByServer={...(base?.selected_by_server||{})};
  for(const [server,key] of Object.entries(incoming?.selected_by_server||{})){
    const oldRecord=records[selectedByServer[server]],newRecord=records[key];
    if(newRecord&&(!oldRecord||selectedRecord(oldRecord,newRecord)===newRecord))selectedByServer[server]=key;
  }
  let key=selectedByServer[server]||null;
  const activeBase=cleanRecord(base,base?.record_key||"");
  const activeIncomingNumber=seasonNumber(incoming?.number);
  const incomingSource=String(incoming?.source||"");
  const incomingConfirmed=Boolean(incoming?.updated_at&&
    (["confirmed_manual","confirmed_scan","owner_confirmed_scan"].includes(incomingSource)||
      incoming?.lifecycle_source==="manual"||incoming?.record_key));
  const incomingKey=incoming?.record_key||(
    incomingConfirmed&&activeIncomingNumber?seasonProfileKey(serverId,activeIncomingNumber):null
  );
  const activeIncoming=cleanRecord({...incoming,server_id:incoming?.server_id||serverId,record_key:incomingKey||incoming?.record_key||""},incomingKey||"");
  if(incomingKey&&incomingConfirmed&&activeIncoming.server_id===(cleanServerId(serverId)||null)){
    const previous=records[incomingKey];
    records[incomingKey]=mergeRow(previous,activeIncoming);
    if(!key||selectedRecord(records[key],records[incomingKey])===records[incomingKey])key=incomingKey;
  }
  if(activeBase.record_key&&activeBase.server_id===(cleanServerId(serverId)||null)){
    const previous=records[activeBase.record_key];
    records[activeBase.record_key]=mergeRow(previous,activeBase);
    if(!key)key=activeBase.record_key;
  }
  if(key)selectedByServer[server]=key;
  const active=key&&records[key]||{number:null,lifecycle:"unknown",server_id:cleanServerId(serverId)||null};
  return {...cleanRecord(active,key||""),profile_records:records,selected_by_server:selectedByServer,
    server_id:cleanServerId(serverId)||null,record_key:key};
}
export function manualSeasonContext(season={},serverId,{now=Date.now()}={}){
  const row=selectSeasonProfile(season,serverId,season?.number);
  const updated=Date.parse(row.updated_at||"");
  return {...row,stale:!Number.isFinite(updated)||updated>now||now-updated>72*60*60*1000};
}

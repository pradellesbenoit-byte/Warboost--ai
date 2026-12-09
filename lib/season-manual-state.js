const CORE_FIELDS=["number","name","lifecycle","lifecycle_source","day","total_days","progress_pct",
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
const cleanServerId=value=>String(value??"").trim().replace(/[^\w-]/g,"").slice(0,20);
const serverKey=serverId=>cleanServerId(serverId)||"profile";
const seasonKey=number=>Number.isInteger(Number(number))&&Number(number)>=1&&Number(number)<=7?`s${Number(number)}`:"unknown";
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
    else if(field==="number")out.number=Number.isInteger(Number(value))&&Number(value)>=1&&Number(value)<=7?Number(value):null;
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
  out.progress_pct=out.progress_pct===null?null:Math.max(0,Math.min(100,num(out.progress_pct)??0));
  out.profession=out.profession||"";
  out.resistance=out.resistance===null?null:Math.max(0,num(out.resistance)??0);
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
  const existingNumber=Number.isInteger(Number(season?.number))&&Number(season.number)>=1&&Number(season.number)<=7?Number(season.number):null;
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
  const records=normalizeSeasonProfileRecords(season?.profile_records);
  const identity=seasonProfileKey(serverId,number);
  const selectedKey=season?.selected_by_server?.[serverKey(serverId)];
  const currentMatches=season?.record_key===identity&&
    (season?.server_id||"")=== (cleanServerId(serverId)||null);
  const key=selectedKey&&records[selectedKey]?selectedKey:
    currentMatches?identity:identity;
  const row=records[key];
  const fallback=cleanRecord({number,lifecycle:"unknown",server_id:cleanServerId(serverId)||null,
    record_key:key},key);
  return {...(row||fallback),profile_records:records,
    selected_by_server:{...(season?.selected_by_server||{})},
    server_id:cleanServerId(serverId)||null,record_key:key};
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
  if(!row&&number!==null&&number!==undefined&&number!==""){
    const key=seasonProfileKey(serverId,number);
    row=records[key]||null;
  }
  const identity=row?.record_key||null;
  if(identity)selectedByServer[server]=identity;
  return {...cleanRecord(row||{number:null,lifecycle:"unknown",server_id:cleanServerId(serverId)||null},identity||""),
    profile_records:records,selected_by_server:selectedByServer,
    server_id:cleanServerId(serverId)||null,record_key:identity};
}
export function saveSeasonProfile(season={},draft={},serverId,{at=new Date().toISOString()}={}){
  const number=Number.isInteger(Number(draft.number))&&Number(draft.number)>=1&&Number(draft.number)<=7?Number(draft.number):null;
  const lifecycle=cleanLifecycle(draft.lifecycle);
  const effectiveLifecycle=number===7?lifecycle:lifecycle==="preseason"?"unknown":lifecycle;
  const key=seasonProfileKey(serverId,number),records=normalizeSeasonProfileRecords(season?.profile_records);
  const sameRecord=records[key]||{};
  const updatedAt=String(at);
  const optionalNumber=field=>{
    const parsed=num(draft[field]);
    if(parsed===null)return null;
    if(field==="progress_pct")return Math.max(0,Math.min(100,parsed));
    return Math.max(0,parsed);
  };
  const profession=String(draft.profession??"").trim().slice(0,60);
  const row={
    ...sameRecord,number,name:number?`S${number}`:"",server_id:cleanServerId(serverId)||null,record_key:key,
    lifecycle:effectiveLifecycle,lifecycle_source:"manual",
    day:optionalNumber("day"),progress_pct:optionalNumber("progress_pct"),
    profession,resistance:optionalNumber("resistance"),
    ended_at:["ended","interseason"].includes(effectiveLifecycle)?updatedAt:null,
    updated_at:updatedAt,source:"confirmed_manual",
    field_updated_at:{...(sameRecord.field_updated_at||{})},
    field_source:{...(sameRecord.field_source||{})}
  };
  for(const field of ["number","lifecycle","day","progress_pct","profession","resistance"]){
    row.field_updated_at[field]=updatedAt;row.field_source[field]="confirmed_manual";
  }
  records[key]=row;
  const selectedByServer={...(season?.selected_by_server||{}),[serverKey(serverId)]:key};
  return {...row,profile_records:records,selected_by_server:selectedByServer};
}
function sourceRank(record){
  const source=String(record?.source||record?.field_source?.lifecycle||"");
  return source==="confirmed_manual"||source==="confirmed_scan"?2:1;
}
function newerRecord(left,right){
  const rankLeft=sourceRank(left),rankRight=sourceRank(right);
  if(rankLeft!==rankRight)return rankRight>rankLeft?right:left;
  const leftAt=Date.parse(left?.updated_at||"")||0,rightAt=Date.parse(right?.updated_at||"")||0;
  return rightAt>=leftAt?right:left;
}
export function mergeSeasonProfileState(base={},incoming={}){
  const records={...normalizeSeasonProfileRecords(base?.profile_records)};
  for(const [key,row] of Object.entries(normalizeSeasonProfileRecords(incoming?.profile_records))){
    records[key]=records[key]?newerRecord(records[key],row):row;
  }
  const selectedByServer={...(base?.selected_by_server||{})};
  for(const [server,key] of Object.entries(incoming?.selected_by_server||{})){
    const oldRecord=records[selectedByServer[server]],newRecord=records[key];
    if(newRecord&&(!oldRecord||newerRecord(oldRecord,newRecord)===newRecord))selectedByServer[server]=key;
  }
  const serverId=incoming?.server_id??base?.server_id??null,server=serverKey(serverId);
  let key=selectedByServer[server]||null;
  const activeIncoming=cleanRecord(incoming,incoming?.record_key||"");
  const activeBase=cleanRecord(base,base?.record_key||"");
  for(const row of [activeBase,activeIncoming]){
    if(row.record_key&&row.server_id===(cleanServerId(serverId)||null)){
      const previous=records[row.record_key];
      records[row.record_key]=previous?newerRecord(previous,row):row;
    }
  }
  if(!key&&activeIncoming.record_key&&activeIncoming.server_id===(cleanServerId(serverId)||null))key=activeIncoming.record_key;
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

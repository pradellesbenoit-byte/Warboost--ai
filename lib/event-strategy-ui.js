import {eventStrategyCopy} from "./public-ui-copy.js";
import {OBJECTIVES} from "./event-reserve-tactics.js";

const htmlEscape=v=>String(v??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;");
const roleLabel=(role,copy)=>copy.roles[role]||"";

const SPECIFIC_COVER_ROLES=new Set([
  "main_attack","objective_defense","objective_capture","objective_retake",
  "rapid_intervention","group_support","reinforce_offense","reinforce_defense",
  "main","anchor","capture","mobile","defense"
]);

// Resolve only curated objective identifiers/aliases, never translate player input.
function objectiveLabel(value,copy){
  for(const objectives of Object.values(OBJECTIVES)){
    for(const [id,labels]of Object.entries(objectives)){
      const known=value===id||typeof value==="string"&&Object.values(labels).includes(value)||
        value&&typeof value==="object"&&value.fr===labels.fr&&value.en===labels.en;
      if(known)return copy.objectives[id]||copy.ui.objectiveUnavailable;
    }
  }
  if(value&&typeof value==="object")return value[copy.locale]||value[copy.locale.split("-")[0]]||copy.ui.objectiveUnavailable;
  return isHumanText(value)?value:"";
}

const isHumanText=value=>{
  if(typeof value!=="string")return false;
  const text=value.trim();
  return Boolean(text)&&! /^[a-z][a-z0-9]*(?:[_:-][a-z0-9]+)+$/i.test(text);
};

export function eventStrategyOrders(plan,locale="en"){
  if(!plan)return "";
  const copy=eventStrategyCopy(locale),labels=copy.text;
  const battlefield=["desert_storm","canyon_storm"].includes(plan.event_type);
  const assignments=Array.isArray(plan.assignments)?plan.assignments:[];
  let lead=copy.ui.lead;
  if(battlefield)lead=copy.ui.battle;
  if(plan.event_type==="season")lead=copy.ui.season;
  if(plan.event_type==="vs")lead=plan.context?.day!==null&&Number(plan.context?.day)===0?
    copy.ui.vsPrep:
    plan.context?.refresh_required?copy.ui.vsRefresh:
    plan.context?.ended?copy.ui.vsEnded:copy.ui.vsTasks;
  const lines=[lead];
  if(battlefield){
    assignments.forEach(a=>{
      const role=roleLabel(a.role,copy);
      if(role&&a.name)lines.push(`${a.name}: ${role}`);
    });
  }
  if(battlefield)lines.push(`B · ${labels.planB[plan.plan_b?.mobile_action]||labels.planB.hold_and_reassess}`);
  return lines.join("\n");
}

const rosterDisclosureState=new Map();
function rosterGroupOpen(key){
  if(rosterDisclosureState.has(key))return rosterDisclosureState.get(key);
  try{return globalThis.sessionStorage?.getItem(`warboost:event-roster-ui:${key}`)==="open"}catch{return false}
}
export function toggleEventStrategyGroup(button){
  const key=button?.dataset?.eventRosterToggle;
  const body=button?.closest?.(".eventStrategyGroup")?.querySelector(".eventStrategyGroupBody");
  if(!key||!body)return false;
  const open=button.getAttribute("aria-expanded")!=="true";
  button.setAttribute("aria-expanded",String(open));
  body.hidden=!open;
  rosterDisclosureState.set(key,open);
  try{globalThis.sessionStorage?.setItem(`warboost:event-roster-ui:${key}`,open?"open":"closed")}catch{}
  return true;
}
export function renderEventStrategy(plan,{locale="en",escapeHtml=htmlEscape,renderMemberControl}={}){
  if(!plan)return "";
  const copy=eventStrategyCopy(locale),lang=copy.locale,t=copy.text,e=escapeHtml;
  const starters=Array.isArray(plan.assignments)?plan.assignments:[];
  const reserves=Array.isArray(plan.substitute_assignments)?plan.substitute_assignments:[];
  const suggestions=Array.isArray(plan.replacement_proposals)?plan.replacement_proposals:[];
  const replacementInfo=member=>{
    const suggestion=suggestions.find(item=>item.substitute_member_key===member.member_key);
    const target=member.replacement_for||{};
    const replacementRole=member.covers_role||target.role||suggestion?.role;
    const replacementName=target.name||suggestion?.departed_name||suggestion?.name;
    return {role:replacementRole,name:replacementName};
  };
  const taskFor=member=>{
    const task=member.task&&typeof member.task==="object"?member.task:{};
    const legacy=replacementInfo(member);
    const kind=task.kind||(legacy.name&&legacy.role?"cover_starter":"needs_plan");
    if(kind==="needs_plan")return e(copy.ui.needsPlan);
    if(kind==="cover_starter"){
      const targetCandidate=typeof task.target_name==="string"&&task.target_name.trim()
        ?task.target_name.trim():legacy.name;
      const targetName=typeof targetCandidate==="string"&&targetCandidate.trim()?targetCandidate.trim():"";
      const role=Object.hasOwn(task,"role")?task.role:legacy.role;
      const localizedRole=SPECIFIC_COVER_ROLES.has(role)?roleLabel(role,copy):"";
      if(targetName){
        const objective=objectiveLabel(task.objective,copy);
        const destination=isHumanText(objective)?` · ${e(objective)}`:"";
        return e(copy.ui.replace).replace("{name}",e(targetName))+
          (localizedRole?` · ${e(localizedRole)}`:"")+destination;
      }
      return e(copy.ui.needsPlan);
    }
    if(kind==="event_objective"&&task.objective){
      const eventLabel=({desert_storm:copy.ui.desert,canyon_storm:copy.ui.canyon,vs:copy.ui.vs,season:copy.ui.seasonLabel})[task.event_type]||"";
      return e(copy.ui.objective).replace("{event}",e(eventLabel)).replace("{objective}",e(objectiveLabel(task.objective,copy)));
    }
    return e(copy.ui.needsPlan);
  };
  const triggerFor=member=>{
    const trigger=member.task?.trigger||member.entry_trigger;
    return t.triggers[trigger]||copy.ui.called;
  };
  const reserveEntry=(member,index)=>{
    const priority=member.priority===""||member.priority==null?(index+1):member.priority;
    const slot=copy.ui.freeSlot;
    return `<small class="eventStrategyReserveEntry"><span>${e(t.priority)} ${e(priority)}</span><span>${taskFor(member)} · ${e(triggerFor(member))} · ${e(slot)}</span></small>`;
  };
  const memberRow=(member,isReserve,index)=>{
    const control=typeof renderMemberControl==="function"
      ?renderMemberControl(member,{isReserve,locale:lang}):"";
    return `<li class="eventStrategyMember"><div class="eventStrategyMemberTop"><button type="button" class="eventStrategyMemberName" data-alliance-player-key="${e(member.member_key)}">${e(member.name||"")}</button>${control||""}</div>${isReserve?reserveEntry(member,index):""}</li>`;
  };
  const renderGroup=(title,items,isReserve)=>{
    const key=`${String(plan.event_type||"event").replace(/[^a-z0-9_-]/gi,"")}:${isReserve?"reserves":"starters"}`;
    const id=`event-roster-${key.replace(":","-")}`,open=rosterGroupOpen(key);
    return `<section class="eventStrategyGroup"><button type="button" class="eventStrategyHeading" data-event-roster-toggle="${e(key)}" aria-expanded="${open}" aria-controls="${e(id)}"><span class="eventStrategyGroupTitle">${e(title)} · <span class="eventStrategyGroupCount">${items.length}</span></span><svg class="eventStrategyChevron" aria-hidden="true" viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></button><div id="${e(id)}" class="eventStrategyGroupBody"${open?"":" hidden"}>${items.length?`<ol class="eventStrategyRoster">${items.map((member,index)=>memberRow(member,isReserve,index)).join("")}</ol>`:`<p class="eventStrategyEmpty">${e(t.none)}</p>`}</div></section>`;
  };
  const battlefield=["desert_storm","canyon_storm"].includes(plan.event_type);
  const substitutesCapacity=Number(plan.capacity?.substitutes)>0;
  const planB= battlefield&&substitutesCapacity&&plan.plan_b?.mobile_action&&t.planB[plan.plan_b.mobile_action]
    ?`<p class="eventStrategyPlanB"><strong>${e(copy.ui.planB)}</strong> · ${e(t.planB[plan.plan_b.mobile_action])}.</p>`:"";
  return `<section class="eventStrategy" aria-label="${e(t.roster)}">${renderGroup(t.starters,starters,false)}${plan.capacity?.substitutes||reserves.length?renderGroup(t.reserves,reserves,true):""}${planB}</section>`;
}
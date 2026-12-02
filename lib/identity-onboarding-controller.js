import {mountIdentityOnboarding} from "./identity-onboarding-ui.js";
import {identityOnboardingRequired,validPlayerIdentity} from "./identity-onboarding.js";

const ERROR_COPY={
  IDENTITY_INVALID:"identity_onboarding_invalid",
  IDENTITY_DUPLICATE:"identity_onboarding_duplicate",
  IDENTITY_AMBIGUOUS:"identity_onboarding_duplicate",
  IDENTITY_AUTHORITY_CONFLICT:"identity_onboarding_conflict"
};

const DRAFT_KEY="warboost_identity_onboarding_draft:";
const DISMISSED_KEY="warboost_identity_onboarding_home:";
const IDENTITY_FIELDS=["name","server_id","alliance_tag"];

export function createIdentityOnboardingController({document,getContext,translate,request,onProfile,onExit=()=>{},getStorage=()=>null}){
  let view=null,owner="",generation=0,loading=false,saving=false,loaded=false,authority={},messageKey="",revision=null,dismissedOwner="";
  const t=key=>translate(getContext().locale)(key);
  const values=()=>Object.fromEntries(Object.entries(view.inputs).map(([key,input])=>[key,input.value.trim()]));
  function storage(){
    try{return getStorage()}catch{return null}
  }
  function stored(key){
    try{return storage()?.getItem(key)||""}catch{return ""}
  }
  function put(key,value){
    try{const target=storage();if(!target)return false;target.setItem(key,value);return true}catch{return false}
  }
  function remove(key){
    try{storage()?.removeItem(key)}catch{}
  }
  function draftKey(id=owner){return `${DRAFT_KEY}${encodeURIComponent(String(id||""))}`}
  function dismissedKey(id=owner){return `${DISMISSED_KEY}${encodeURIComponent(String(id||""))}`}
  function isDismissed(id=owner){return dismissedOwner===id||stored(dismissedKey(id))==="1"}
  function persistDraft(){
    if(!view||!owner)return false;
    const draft=Object.fromEntries(IDENTITY_FIELDS.map(key=>[key,String(view.inputs[key]?.value||"").slice(0,key==="name"?80:20)]));
    return put(draftKey(),JSON.stringify(draft));
  }
  function restoreDraft(id){
    try{
      const raw=stored(draftKey(id));
      if(!raw||raw.length>512)return null;
      const value=JSON.parse(raw);
      if(!value||typeof value!=="object"||Array.isArray(value))return null;
      return Object.fromEntries(IDENTITY_FIELDS.map(key=>[key,typeof value[key]==="string"?value[key].slice(0,key==="name"?80:20):""]));
    }catch{return null}
  }
  function clearAccountDraft(id){
    remove(draftKey(id));remove(dismissedKey(id));
    if(dismissedOwner===id)dismissedOwner="";
  }
  function paint(){
    if(!view)return;
    view.dialog.lang=getContext().locale||"en-GB";
    view.dialog.dir=view.dialog.lang==="ar"?"rtl":"ltr";
    view.dialog.querySelectorAll("[data-i18n]").forEach(node=>{node.textContent=t(node.dataset.i18n)});
    for(const [key,input] of Object.entries(view.inputs)){
      input.disabled=loading||saving||!loaded;
      input.readOnly=Boolean(authority[key]);
    }
    view.button.disabled=loading||saving||!loaded||!validPlayerIdentity(values());
    view.button.textContent=t(saving?"syncing":"identity_onboarding_continue");
    view.status.textContent=t(loading||!loaded&&!messageKey?"syncing":messageKey||(Object.keys(authority).length?"identity_onboarding_authoritative":""));
    if(!messageKey&&!loading&&loaded&&!Object.keys(authority).length)view.status.textContent="";
    view.retry.hidden=loading||saving||loaded||!messageKey;
    view.retry.textContent=t("identity_onboarding_retry");
    view.homeButton.disabled=loading||saving;
    view.homeButton.textContent=t("identity_onboarding_home");
  }
  function close({clearDraft=false}={}){
    const previousOwner=owner;
    const previousView=view;
    view=null;generation++;previousView?.dialog.close();previousView?.dialog.remove();
    owner="";loaded=false;loading=false;saving=false;authority={};messageKey="";
    if(clearDraft&&previousOwner)clearAccountDraft(previousOwner);
  }
  function exitToHome(){
    if(!view||loading||saving)return;
    if(!persistDraft()){messageKey="identity_onboarding_draft_storage_error";paint();return}
    if(!put(dismissedKey(), "1")){messageKey="identity_onboarding_draft_storage_error";paint();return}
    dismissedOwner=owner;
    onExit({ownerId:owner});
    view.dialog.close();
    paint();
  }
  async function load(){
    if(!view||loading||saving)return;
    const id=owner,version=++generation;
    loading=true;messageKey="";paint();
    try{
      const result=await request("GET");
      if(version!==generation||getContext().userId!==id)return;
      authority=result.authority||{};
      revision=result.updated_at||null;
      // Preserve this account's local partial identity; verified roster fields take precedence.
      for(const [key,input] of Object.entries(view.inputs))
        input.value=authority[key]||input.value||result.identity?.[key]||"";
      loaded=true;
      onProfile(result,{saved:false,ownerId:id});
      if(!view||version!==generation)return;
    }catch(error){
      if(version!==generation||getContext().userId!==id)return;
      loaded=false;messageKey=ERROR_COPY[error.code]||"identity_onboarding_error";
    }finally{
      if(version===generation){loading=false;paint()}
    }
  }
  async function submit(event){
    event.preventDefault();
    if(!view||saving||loading||!loaded||!validPlayerIdentity(values()))return;
    const id=owner,version=generation,candidate=values();
    saving=true;messageKey="";paint();
    try{
      const result=await request("POST",{identity:candidate,base_updated_at:revision});
      if(version!==generation||getContext().userId!==id)return;
      onProfile(result,{saved:true,ownerId:id});
      // Do not dismiss unless the current account really received a complete saved identity.
      sync();
    }catch(error){
      if(version!==generation||getContext().userId!==id)return;
      messageKey=ERROR_COPY[error.code]||"identity_onboarding_error";
      if(error.code==="profile_write_conflict"||error.code==="profile_revision_required")loaded=false;
      if(error.authority){
        authority=error.authority;
        for(const [key,value] of Object.entries(authority))if(view.inputs[key])view.inputs[key].value=value;
      }
    }finally{
      if(version===generation){saving=false;paint()}
    }
  }
  function sync({force=false}={}){
    const context=getContext();
    if(!identityOnboardingRequired(context)){
      if(validPlayerIdentity(context.identity)&&context.userId)clearAccountDraft(String(context.userId));
      if(view)close();
      return false;
    }
    if(view&&owner!==context.userId)close();
    const accountId=String(context.userId||"");
    if(isDismissed(accountId)&&!force)return true;
    if(force){dismissedOwner="";remove(dismissedKey(accountId))}
    if(!view){
      owner=context.userId;view=mountIdentityOnboarding(document);
      view.retry=document.createElement("button");view.retry.type="button";
      view.retry.className="secondaryBtn";view.retry.id="identityOnboardingRetry";
      view.retry.hidden=true;view.status.after(view.retry);
      for(const [key,input] of Object.entries(view.inputs))input.value=context.identity?.[key]||"";
      const draft=restoreDraft(owner);
      if(draft)for(const key of IDENTITY_FIELDS)view.inputs[key].value=draft[key];
      view.form.addEventListener("submit",submit);
      view.form.addEventListener("input",()=>{messageKey="";if(!persistDraft())messageKey="identity_onboarding_draft_storage_error";paint()});
      view.retry.addEventListener("click",load);
      view.homeButton.addEventListener("click",exitToHome);
      // Programmatic/external closure must not bypass the required identity.
      view.dialog.addEventListener("close",()=>{if(view&&!view.dialog.open&&identityOnboardingRequired(getContext())&&!isDismissed(owner))view.dialog.showModal()});
    }
    if(!view.dialog.open)view.dialog.showModal();
    paint();
    if(!loaded&&!loading&&!messageKey&&!context.hydrating)void load();
    return true;
  }
  return {sync,isRequired:()=>identityOnboardingRequired(getContext()),destroy:close};
}
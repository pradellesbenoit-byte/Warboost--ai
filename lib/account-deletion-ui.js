import {clearPendingSingleScan,clearPendingRosterFiles,clearPendingTechnologyFiles} from "./pending-scan-storage.js";
import {clearMobileSession} from "./mobile-runtime.js";
import {supportReviewCopy} from "./support-review-copy.js";

export function renderAccountDeletionCopy(root,locale){
  for(const node of root.querySelectorAll?.("[data-delete-copy]")||[]){
    node.textContent=supportReviewCopy(locale,"delete."+node.dataset.deleteCopy);
  }
  const status=root.getElementById("accountDeletionStatus");
  if(status?.dataset?.deletionMessage){
    status.textContent=supportReviewCopy(locale,"delete."+status.dataset.deletionMessage)+
      (status.dataset.deletionSuffix==="1"?" "+supportReviewCopy(locale,"delete.interrupted"):"");
  }
}

export async function clearDeletedAccountLocalData(userId,storage=localStorage){
  let secureCleared=true;
  try{await clearMobileSession(userId)}catch{secureCleared=false}
  storage.removeItem(`warboost_account_state:${userId}`);
  for(const key of ["warboost_v1_core_state","warboost_last_good_state"]){
    try{const value=JSON.parse(storage.getItem(key)||"null");if((value?.state||value)?.player_id===userId)storage.removeItem(key)}catch{}
  }
  storage.removeItem("warboost_v1_pending_email");
  const owner=`user:${userId}`;
  const cleared=await Promise.all([clearPendingSingleScan(owner),clearPendingRosterFiles(owner),clearPendingTechnologyFiles(owner)]);
  return secureCleared&&cleared.every(Boolean);
}

export function mountAccountDeletion({root=document,getSession,getLocale=()=>"fr",onDeleting=()=>{},onFailure=()=>{},onDeleted}){
  const dialog=root.getElementById("accountDeletionDialog");
  const status=root.getElementById("accountDeletionStatus");
  const first=root.getElementById("accountDeletionFirst");
  const second=root.getElementById("accountDeletionSecond");
  const button=root.getElementById("accountDeletionConfirm");
  let challenge="",owner="",busy=false;
  const say=(key,suffix=false)=>{
    if(status.dataset){status.dataset.deletionMessage=key;status.dataset.deletionSuffix=suffix?"1":"";}
    status.textContent=key?supportReviewCopy(getLocale(),"delete."+key)+(suffix?" "+supportReviewCopy(getLocale(),"delete.interrupted"):""):"";
  };
  const failure=code=>Object.assign(new Error(code),{code});
  const errorKey=error=>["session","changed","expired","unconfirmed"].includes(error?.code)?error.code:"unavailable";
  async function request(body){
    const session=getSession();
    if(!session?.access_token||!session?.user?.id)throw failure("session");
    if(owner&&session.user.id!==owner)throw failure("changed");
    const response=await fetch("/api/support",{method:"POST",headers:{"content-type":"application/json",authorization:`Bearer ${session.access_token}`},body:JSON.stringify({...body,action:body.action==="prepare"?"account_delete_prepare":"account_delete_confirm"})});
    const data=await response.json();
    if(!response.ok)throw failure(data.error==="CONFIRMATION_EXPIRED"?"expired":response.status===401?"session":"unavailable");
    return data;
  }
  root.getElementById("deleteAccountBtn")?.addEventListener("click",()=>{
    if(!getSession()?.user?.id)return;
    renderAccountDeletionCopy(root,getLocale());
    owner=getSession().user.id;challenge="";first.hidden=false;second.hidden=true;
    root.getElementById("accountDeletionUnderstood").checked=false;
    root.getElementById("accountDeletionWord").value="";say("");
    dialog.showModal();
  });
  root.getElementById("accountDeletionCancel")?.addEventListener("click",()=>{if(!busy)dialog.close()});
  dialog.addEventListener("cancel",event=>{if(busy)event.preventDefault()});
  root.getElementById("accountDeletionPrepare")?.addEventListener("click",async event=>{
    if(busy)return;
    if(!root.getElementById("accountDeletionUnderstood").checked)return say("check");
    busy=true;event.currentTarget.disabled=true;say("verifying");
    try{
      const data=await request({action:"prepare",understood:true});challenge=data.challenge;
      first.hidden=true;second.hidden=false;say("second");
      root.getElementById("accountDeletionWord").focus();
    }catch(error){say(errorKey(error))}finally{busy=false;root.getElementById("accountDeletionPrepare").disabled=false}
  });
  button.addEventListener("click",async()=>{
    if(busy||!challenge)return;
    if(root.getElementById("accountDeletionWord").value!=="SUPPRIMER")return say("exact");
    busy=true;button.disabled=true;onDeleting();say("busy");
    try{
      const data=await request({action:"delete",understood:true,confirmation:"SUPPRIMER",challenge});
      if(data.deleted!==true)throw failure("unconfirmed");
      const clean=await clearDeletedAccountLocalData(owner);
      await onDeleted(owner,clean);
    }catch(error){onFailure();say(errorKey(error),true)}
    finally{busy=false;button.disabled=false}
  });
}

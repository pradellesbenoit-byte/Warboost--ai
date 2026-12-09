const STORAGE_KEY="warboost:diagnostic-disclosures";
const SELECTOR="details[data-pro-disclosure]";

/** Only presentation preferences; never profile or diagnostic data. */
export function createDiagnosticDisclosures({root,storage}={}){
  const state={diagnostic:true,shop:false};
  const getStorage=()=>{
    try{return storage===undefined?root?.defaultView?.sessionStorage:storage}catch{return null}
  };
  try{
    const saved=JSON.parse(getStorage()?.getItem(STORAGE_KEY)||"null");
    for(const key of Object.keys(state))if(typeof saved?.[key]==="boolean")state[key]=saved[key];
  }catch{/* Disclosure controls must also work with storage disabled. */}
  const persist=()=>{try{getStorage()?.setItem(STORAGE_KEY,JSON.stringify(state))}catch{}};
  const nodes=scope=>Array.from((scope||root)?.querySelectorAll?.(SELECTOR)||[]);
  const keyFor=element=>element?.getAttribute?.("data-pro-disclosure");
  const capture=(scope=root)=>{
    for(const element of nodes(scope)){
      const key=keyFor(element);
      if(Object.hasOwn(state,key))state[key]=Boolean(element.open);
    }
    persist();
  };
  const restore=(scope=root)=>{
    for(const element of nodes(scope)){
      const key=keyFor(element);
      if(Object.hasOwn(state,key))element.open=state[key];
    }
  };
  // Native toggle does not bubble: capture also handles newly rendered shop details.
  const onToggle=event=>{
    const element=event.target,key=keyFor(element);
    if(!Object.hasOwn(state,key)||root?.contains&&!root.contains(element))return;
    state[key]=Boolean(element.open);persist();
  };
  root?.addEventListener?.("toggle",onToggle,true);
  restore();
  return {capture,restore,destroy(){root?.removeEventListener?.("toggle",onToggle,true)}};
}

/** Browser-only presentation preference, deliberately separate from saved plans. */
export function createUpgradePlanDisclosure({root,storage}={}){
  const key="warboost:upgrade-plan-open";
  const store=()=>{try{return storage===undefined?root?.defaultView?.localStorage:storage}catch{return null}};
  let preferred=true,element=null,labels={open:"Open plan",close:"Close plan"};
  try{const saved=JSON.parse(store()?.getItem(key)||"null");if(typeof saved==="boolean")preferred=saved}catch{}
  const sync=(persist=false)=>{
    if(!element)return;
    preferred=Boolean(element.open);
    const label=preferred?labels.close:labels.open;
    const summary=element.querySelector("summary");
    summary?.setAttribute("aria-label",label);
    summary?.setAttribute("aria-expanded",String(preferred));
    const hint=element.querySelector("#playerUpgradePlanToggleLabel");
    if(hint)hint.textContent=label;
    if(persist)try{store()?.setItem(key,JSON.stringify(preferred))}catch{}
  };
  const onToggle=()=>sync(true);
  const refresh=nextLabels=>{
    if(nextLabels)labels={...labels,...nextLabels};
    const current=root?.getElementById?.("playerUpgradePlan")||null;
    if(current!==element){
      // Capture a just-toggled node before a remount, even if its asynchronous
      // native toggle event has not fired yet.
      if(element){sync(true);element.removeEventListener("toggle",onToggle)}
      element=current;
      if(element){element.open=preferred;element.addEventListener("toggle",onToggle)}
    }
    sync();
  };
  const onPageHide=()=>sync(true);
  root?.defaultView?.addEventListener?.("pagehide",onPageHide);
  refresh();
  return {
    refresh,
    openResult(){refresh();if(element){element.open=true;sync(true)}},
    destroy(){sync(true);element?.removeEventListener("toggle",onToggle);root?.defaultView?.removeEventListener?.("pagehide",onPageHide);element=null}
  };
}
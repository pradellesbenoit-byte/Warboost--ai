export const WARBOOST_IDLE_TIMEOUT_MS=15*60*1000;
const DEFAULT_STORAGE_KEY="warboost-idle-v1";
const ACTIVITY_EVENTS=["touchstart","pointerdown","click","keydown","input","change","submit"];

function safeRead(storage,key){
  try{
    const value=JSON.parse(storage?.getItem?.(key)||"null");
    return value&&typeof value==="object"?value:{};
  }catch{return {}}
}

export function createIdleLifecycle({
  windowRef=globalThis.window,
  documentRef=globalThis.document,
  storage=(()=>{try{return globalThis.localStorage}catch{return null}})(),
  storageKey=DEFAULT_STORAGE_KEY,
  now=()=>Date.now(),
  setTimeoutFn=(fn,delay)=>setTimeout(fn,delay),
  clearTimeoutFn=id=>clearTimeout(id),
  idleMs=WARBOOST_IDLE_TIMEOUT_MS,
  scrollThrottleMs=5000,
  persistThrottleMs=10000,
  softReturnThrottleMs=2500,
  retryThrottleMs=5000,
  isOperationPending=()=>false,
  isDraftPending=()=>false,
  onSuspend=()=>{},
  onBackground=()=>{},
  onResume=async()=>({ok:true}),
  onRecentReturn=()=>{}
}={}){
  let started=false,suspended=false,busy=false,deferred=false,lastActivityAt=0,suspendedAt=null,lastScrollAt=0,lastPersistAt=0,lastSoftReturnAt=0,retryAfter=0,timer=null,resumeInFlight=null;
  const listeners=[];
  const operationPending=()=>busy||isOperationPending();
  function waitForSafeReturn(){
    if(timer!==null)clearTimeoutFn(timer);
    timer=setTimeoutFn(()=>{
      timer=null;
      if(!started)return;
      if(documentRef?.visibilityState==="hidden")return;
      if(operationPending()||(deferred&&isDraftPending())){
        waitForSafeReturn();return;
      }
      void returnFrom("safe-operation-complete",{bypassRetryThrottle:true});
    },1000);
  }

  function persist(force=false){
    const stamp=now();
    if(!force&&stamp-lastPersistAt<persistThrottleMs)return;
    lastPersistAt=stamp;
    try{storage?.setItem?.(storageKey,JSON.stringify({version:1,lastActivityAt,suspendedAt}))}catch{}
  }
  function schedule(){
    if(timer!==null){clearTimeoutFn(timer);timer=null}
    if(!started||suspended)return;
    const delay=Math.max(0,lastActivityAt+idleMs-now());
    timer=setTimeoutFn(checkDeadline,delay);
  }
  function enterSuspended(reason="idle-timeout"){
    if(suspended)return false;
    suspended=true;
    suspendedAt=Math.max(1,lastActivityAt+idleMs);
    persist(true);
    try{onSuspend({reason,lastActivityAt,suspendedAt})}catch{}
    if(timer!==null){clearTimeoutFn(timer);timer=null}
    return true;
  }
  function checkDeadline(){
    timer=null;
    if(!started||suspended)return;
    const remaining=lastActivityAt+idleMs-now();
    if(remaining>0){schedule();return}
    if(operationPending()){waitForSafeReturn();return}
    enterSuspended("idle-timeout");
    if(documentRef?.visibilityState!=="hidden")void resume("idle-timeout");
  }
  async function resume(reason="return",{bypassRetryThrottle=false}={}){
    if(resumeInFlight)return resumeInFlight;
    if(operationPending()){waitForSafeReturn();return {ok:false,deferred:true,reason:"operation-in-progress"}}
    if(deferred&&isDraftPending()){waitForSafeReturn();return {ok:false,deferred:true,reason:"draft-in-progress"}}
    const elapsed=Math.max(0,now()-lastActivityAt);
    if(!suspended&&elapsed<idleMs)return {ok:true,skipped:true,reason:"not-idle"};
    if(!suspended)enterSuspended("return-after-idle");
    if(!bypassRetryThrottle&&now()<retryAfter)return {ok:false,skipped:true,reason:"resume-retry-throttled"};
    const task=Promise.resolve().then(()=>onResume({reason,lastActivityAt,suspendedAt,elapsed})).then(result=>{
      if(result?.deferred){
        deferred=true;waitForSafeReturn();
      }else if(result?.ok!==false){
        deferred=false;
        suspended=false;suspendedAt=null;lastActivityAt=now();retryAfter=0;persist(true);schedule();
      }else{
        retryAfter=now()+retryThrottleMs;persist(true);
      }
      return result;
    }).catch(error=>{
      retryAfter=now()+retryThrottleMs;persist(true);
      return {ok:false,error};
    }).finally(()=>{if(resumeInFlight===task)resumeInFlight=null});
    resumeInFlight=task;
    return task;
  }
  function returnFrom(reason="return",options={}){
    if(!started)return Promise.resolve({ok:true,skipped:true,reason:"not-started"});
    if(documentRef?.visibilityState==="hidden"&&reason!=="online")return Promise.resolve({ok:true,skipped:true,reason:"document-hidden"});
    if(operationPending()){waitForSafeReturn();return Promise.resolve({ok:true,skipped:true,reason:"operation-in-progress"})}
    const elapsed=Math.max(0,now()-lastActivityAt);
    if(suspended||elapsed>=idleMs){
      if(!suspended)enterSuspended("return-after-idle");
      return resume(reason,options);
    }
    persist();schedule();
    if(now()-lastSoftReturnAt>=softReturnThrottleMs){
      lastSoftReturnAt=now();
      try{onRecentReturn({reason,elapsed,lastActivityAt})}catch{}
    }
    return Promise.resolve({ok:true,skipped:true,reason:"not-idle"});
  }
  function noteActivity(event={}){
    if(!started||event?.isTrusted===false)return false;
    if(event?.type==="operation-complete")return false;
    if(deferred){if(!isDraftPending())void resume("draft-complete",{bypassRetryThrottle:true});return true}
    const stamp=now();
    if(event?.type==="scroll"){
      if(stamp-lastScrollAt<scrollThrottleMs)return false;
      lastScrollAt=stamp;
    }
    const overdue=!operationPending()&&(suspended||stamp-lastActivityAt>=idleMs);
    if(overdue&&!suspended)enterSuspended("activity-after-idle");
    if(overdue){void resume("interaction");return true}
    lastActivityAt=stamp;persist(overdue);schedule();
    return true;
  }
  function setBusy(value){
    const next=Boolean(value);
    if(busy===next)return busy;
    busy=next;
    if(busy){
      if(timer!==null){clearTimeoutFn(timer);timer=null}
      return busy;
    }
    if(started){
      if(suspended||lastActivityAt+idleMs<=now()){
        if(!suspended)enterSuspended("idle-timeout-after-operation");
        if(documentRef?.visibilityState!=="hidden")void resume("operation-complete");
      }
      else schedule();
    }
    return busy;
  }
  function continueOffline(){
    if(!started)return false;
    deferred=false;suspended=false;suspendedAt=null;lastActivityAt=now();retryAfter=now()+retryThrottleMs;
    persist(true);schedule();
    return true;
  }
  function handleVisibilityChange(){
    if(!started)return Promise.resolve({ok:true,skipped:true,reason:"not-started"});
    if(documentRef?.visibilityState==="hidden"){
      persist(true);
      try{onBackground({at:now(),lastActivityAt,suspended})}catch{}
      return Promise.resolve({ok:true,skipped:true,reason:"hidden"});
    }
    return returnFrom("visibilitychange");
  }
  function handlePageHide(){
    if(started)persist(true);
  }
  function handleReturnEvent(event){
    if(event?.type==="pageshow"&&event.persisted)returnFrom("pageshow-bfcache");
    else returnFrom(event?.type||"focus");
  }
  function add(target,type,handler,options){
    if(!target?.addEventListener)return;
    target.addEventListener(type,handler,options);
    listeners.push(()=>target.removeEventListener?.(type,handler,options));
  }
  function start({markReady=false}={}){
    if(started)return {started:true,suspended};
    started=true;
    const saved=safeRead(storage,storageKey),stamp=now();
    lastActivityAt=Number.isFinite(Number(saved.lastActivityAt))&&Number(saved.lastActivityAt)>0?Math.min(stamp,Number(saved.lastActivityAt)):stamp;
    suspendedAt=Number.isFinite(Number(saved.suspendedAt))&&Number(saved.suspendedAt)>0?Number(saved.suspendedAt):null;
    suspended=Boolean(suspendedAt)||stamp-lastActivityAt>=idleMs;
    for(const type of ACTIVITY_EVENTS)add(documentRef,type,noteActivity,{capture:true,passive:true});
    add(documentRef,"scroll",noteActivity,{capture:true,passive:true});
    add(documentRef,"visibilitychange",handleVisibilityChange);
    add(windowRef,"focus",handleReturnEvent);
    add(windowRef,"pageshow",handleReturnEvent);
    add(windowRef,"pagehide",handlePageHide);
    if(documentRef?.visibilityState==="hidden"){
      try{onBackground({at:stamp,lastActivityAt,suspended})}catch{}
    }
    if(suspended){
      if(!suspendedAt)suspendedAt=lastActivityAt+idleMs;
      persist(true);
      try{onSuspend({reason:"startup-after-idle",lastActivityAt,suspendedAt})}catch{}
      if(documentRef?.visibilityState!=="hidden")void resume("startup-return");
    }else {if(markReady)persist(true);schedule()}
    return {started:true,suspended};
  }
  function stop(){
    if(!started)return;
    started=false;
    if(timer!==null){clearTimeoutFn(timer);timer=null}
    for(const remove of listeners.splice(0))remove();
    persist(true);
  }
  return {
    start,stop,noteActivity,setBusy,continueOffline,handleVisibilityChange,returnFrom,
    isSuspended:()=>suspended,
    isIdleDue:()=>started&&!busy&&(suspended||now()-lastActivityAt>=idleMs),
    isBusy:()=>busy,
    isResuming:()=>Boolean(resumeInFlight),
    getState:()=>({suspended,busy,lastActivityAt,suspendedAt,resuming:Boolean(resumeInFlight)})
  };
}
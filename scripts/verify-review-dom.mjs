// Run in a real browser on the development origin. All writes/requests below
// are isolated in memory; only public source modules are fetched.
export async function runReviewDomChecks(base=location.origin){
  const app=await (await fetch(base+"/app.js")).text();
  const comparison=await import(base+"/lib/squad-comparison.js");
  const resolution=await import(base+"/lib/squad-review-resolution.js");
  const {squadComparisonHtml}=await import(base+"/lib/squad-comparison-view.js");
  const {translator}=await import(base+"/i18n.js");
  const helpers=app.slice(app.indexOf("function squadReviewEscape("),app.indexOf("async function submitSquadConflictResolution("));
  const submit=app.slice(app.indexOf("async function submitSquadConflictResolution("),app.indexOf("\nfunction requireBetaAccess("));
  const frame=document.createElement("iframe");
  frame.title="Synthetic squad confirmation tests";frame.style="width:100%;height:820px;border:0";
  document.body.replaceChildren(frame);
  const execute=new Function("deps","frame",`return (async()=>{
    const {projectSquads,compareSquadProjections,isConfirmationDateOnlyReview,applySquadReviewReceipt,
      planSquadReview,squadComparisonHtml,translator}=deps;
    const document=frame.contentDocument;
    const accountTechnicalToolsAllowed=()=>true; // Isolated internal-tool regression fixture, not a public grant.
    const $=selector=>document.querySelector(selector);
    const esc=value=>String(value??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
    let lang="fr",locale="fr-FR",t=translator(lang);
    const revision="2026-11-29T14:00:00.000Z",nextRevision="2026-11-29T16:00:00.000Z";
    const localAt="2026-11-28T12:00:00.000Z",cloudAt="2026-11-26T12:00:00.000Z";
    const names=[["Carlie","Lucius","Morrison","DVA","Skyler"],["Murphy","Williams","Kimberly","Marshall","Stetmann"]];
    const initial={player_id:"fixture-owner",plans:{1:{title:"keep"},2:{title:"keep too"}},squads:names.map((row,i)=>({
      id:i+1,composition_source:"explicit_confirmation",composition_confirmed_at:localAt,last_confirmed_scan_at:localAt,
      confirmed_composition:row,power:31.44,needs_rescan:true,
      composition_conflict:{reason:"squad_freshness_ambiguous",status:"needs_verification",identity_history:[{keep:true}]},
      heroes:row.map((name,slot)=>({name,level:150,stars:5,power:slot===2?5.18669:4,exclusive:slot===2?19:7,
        field_source:{level:"confirmed_scan",stars:"confirmed_scan",...(slot===2?{}:{power:"confirmed_scan",exclusive:"confirmed_scan"})},
        field_updated_at:{level:localAt,stars:localAt,...(slot===2?{}:{power:localAt,exclusive:localAt})}}))
    })).concat([{id:3,heroes:[]},{id:4,heroes:[]}])};
    let state,cloud,cloudRevision,cloudDirty=false,squadReviewPending=false,squadReviewMessage="";
    let owner,session,allowed=true,currentView,requests=0,writes=0,pending,storageOk=true,readFails=false;
    let squadCompareLoading=null;
    const analysisIndicator={},gearRepairPreview={close(){}};
    const renderGearRepairControls=()=>{},beginLoadingButton=()=>()=>{};
    const STORE_KEY="synthetic-only",authHeaders=()=>({}),rememberLastGoodState=()=>{},rememberAccountState=()=>{};
    const safeLocalSet=()=>{if(!storageOk)return false;writes++;return true;};
    const squadReadContext=()=>({owner,session,allowed,revision:cloudRevision,local:state});
    function result(){
      const localProjection=projectSquads(state.squads),cloudProjection=projectSquads(cloud.squads);
      return {kind:"result",at:revision,cloudRevision,localProjection,cloudProjection,
        rows:compareSquadProjections(localProjection,cloudProjection)};
    }
    const squadComparison={view:()=>owner===state.player_id?currentView:{kind:"stale"},run:async()=>{
      currentView={kind:"busy"};renderSquadComparisonControls();
      currentView=readFails?{kind:"error",reason:"network"}:result();renderSquadComparisonControls();
    }};
    const render=()=>renderSquadComparisonControls();
    const fetchSessionCritical=async(url,init)=>{
      if(url!=="/api/state?action=squad_review_resolve"||init.method!=="POST")throw Error("unexpected request");
      requests++;const body=JSON.parse(init.body);
      if(body.squad_id!==2||body.review_mode!=="confirmation_date"||body.reviewed_fields.length)throw Error("invalid scope");
      return new Promise((resolve,reject)=>{pending={resolve,reject,body};});
    };
    ${helpers}
    ${submit}
    const assert=(value,why)=>{if(!value)throw Error(why);};
    const status=()=>document.querySelector('[data-squad-review-status="2"]');
    const pane=()=>document.querySelector('[data-squad-review-section="2"]');
    const checkbox=()=>pane().querySelector("input");
    const button=()=>pane().querySelector("button");
    const tick=()=>new Promise(resolve=>setTimeout(resolve,0));
    async function settled(){for(let i=0;i<30&&squadReviewPending;i++)await tick();assert(!squadReviewPending,"operation did not settle");}
    function reset(language="fr",oldNameAlerts=false){
      lang=language;locale=language==="fr"?"fr-FR":"en-GB";t=translator(language);
      state=structuredClone(initial);cloud=structuredClone(initial);
      cloud.squads.slice(0,2).forEach(s=>{s.composition_confirmed_at=cloudAt;});
      if(oldNameAlerts)for(const profile of [state,cloud]){
        const s=profile.squads[1];
        s.composition_conflict.scan_pending=[...[1,4,5].map(slot=>({slot,field:"name",reason:"uncertain"})),
          ...[1,4,5].map(slot=>({slot,field:"name",reason:"uncertain",value:s.heroes[slot-1].name}))];
        s.composition_conflict.scan_evidence={observed_at:"2026-10-20T10:00:00.000Z",reviewed_at:"2026-10-20T12:00:00.000Z"};
      }
      owner=state.player_id;session="fixture-session";allowed=true;cloudRevision=revision;
      requests=0;writes=0;storageOk=true;readFails=false;squadReviewPending=false;squadReviewMessage="";
      squadReviewUi={scope:null,view:null,acks:{},operations:{}};
      document.body.innerHTML='<main><h1>Synthetic account comparison</h1><div id="squadCompareControls"></div></main>';
      currentView=result();renderSquadComparisonControls();
    }
    function click(){
      checkbox().click();assert(!button().disabled,"agreement did not enable submit");
      button().click();
      assert(pane().getAttribute("aria-busy")==="true","missing immediate busy state");
      assert(status().textContent.includes(t("squad_review_busy")),"missing immediate local status");
      assert(button().disabled&&checkbox().disabled,"busy controls must be disabled");
      assert(document.querySelector('[data-squad-review-section="1"]').getAttribute("aria-busy")==="false","other squad marked busy");
    }
    function refuse(statusCode,error){
      pending.resolve({ok:false,status:statusCode,json:async()=>({error})});
    }
    function confirm(){
      const body=pending.body;
      const plan=planSquadReview({cloudState:cloud,owner,revision:cloudRevision,expectedRevision:body.expected_revision,
        squadId:2,localSquad:body.local_squad,reviewedFields:[],reviewMode:"confirmation_date",
        now:nextRevision,compare:(a,b,id)=>compareSquadProjections(projectSquads([a]),projectSquads([b]))[id-1]});
      cloud=structuredClone(plan.candidate);
      pending.resolve({ok:true,status:200,json:async()=>({ok:true,write_confirmed:true,squad_id:2,updated_at:nextRevision,
        squad:cloud.squads[1],confirmed_fields:[],review_mode:"confirmation_date",date_review:plan.dateReview})});
    }
    const passed=[];
    for(const language of ["fr","en-GB"]){
      reset(language);const before=JSON.stringify(state);
      checkbox().click();renderSquadComparisonControls();
      assert(checkbox().checked&&!button().disabled,"rerender lost explicit agreement");
      checkbox().click();click();button().click();renderSquadComparisonControls();button().click();
      assert(requests===1,"duplicate POST");assert(checkbox().checked,"busy repaint lost agreement");
      refuse(409,"review_revision_changed");await settled();
      assert(status().textContent===t("squad_review_error_revision"),"409 not visible at squad button");
      assert(JSON.stringify(state)===before&&writes===0,"409 mutated local data");
      renderSquadComparisonControls();assert(status().textContent===t("squad_review_error_revision"),"rerender lost error");
      await squadComparison.run();assert(!checkbox().checked,"new comparison needs fresh agreement");
      click();confirm();await settled();
      assert(status().textContent===t("squad_review_date_success",{id:2}),"verified success not retained beside squad 2");
      assert(writes===1&&requests===2,"wrong write/request count");
      assert(JSON.stringify(state.squads[0])===JSON.stringify(initial.squads[0]),"other squad changed");
      assert(JSON.stringify(state.squads.slice(2))===JSON.stringify(initial.squads.slice(2)),"squads 3/4 changed");
      assert(JSON.stringify(state.squads[1].heroes)===JSON.stringify(initial.squads[1].heroes),"hero data/evidence changed");
      assert(state.squads[1].composition_confirmed_at===localAt&&state.squads[1].last_confirmed_scan_at===localAt,"date refreshed");
      const record=state.squads[1].composition_conflict.identity_history.at(-1);
      assert(record.local.at===localAt&&record.cloud.at===cloudAt,"original dates missing");
      renderSquadComparisonControls();assert(status().textContent.includes(t("squad_review_date_success",{id:2})),"success lost on remount");
      passed.push(language+": native click, immediate busy, double click, checked rerender, 409/retry, verified receipt, preserved data");
    }
    for(const [code,key] of [[401,"auth"],[403,"forbidden"],[428,"consent"],[429,"rate_limit"],[503,"unavailable"]]){
      reset();click();refuse(code,"PRIVATE_BACKEND");await settled();
      assert(status().textContent===t("squad_review_error_"+key)&&writes===0,"unsafe/missing HTTP error "+code);
      passed.push("HTTP "+code+": safe inline error, no local write");
    }
    for(const mode of ["network","empty","timeout","storage","stale","owner","read"]){
      reset();click();
      if(mode==="network")pending.reject(new TypeError("private network message"));
      if(mode==="empty")pending.resolve({ok:true,status:200,json:async()=>{throw Error("empty body");}});
      if(mode==="timeout")pending.reject(Object.assign(new Error("private timeout"),{name:"AbortError"}));
      if(mode==="storage"){storageOk=false;confirm();}
      if(mode==="stale"){confirm();cloudRevision=nextRevision;}
      if(mode==="owner"){confirm();owner="different-owner";}
      if(mode==="read"){readFails=true;confirm();}
      await settled();
      if(mode==="owner")assert(!status(),"old owner operation leaked");
      else if(mode==="read")assert(status().textContent.includes(t("squad_review_refresh_failed"))&&writes===1,"verified receipt lost after read error");
      else assert(status().textContent&&!status().textContent.includes("private")&&writes===0,"failure mutated data or lost status: "+mode);
      passed.push(mode+": safe inline outcome and isolated data");
    }
    reset();checkbox().click();currentView={kind:"stale"};button().click();
    assert(requests===0&&status().textContent===t("squad_review_error_comparison"),"silent stale early return");
    passed.push("stale projection: visible instruction, zero POST");
    reset("fr",true);const previous=structuredClone(state);
    click();confirm();await settled();
    const oldAlerts=state.squads[1].composition_conflict.identity_history.at(-1).superseded_name_alerts;
    assert(oldAlerts.local.scan_pending.length===6&&oldAlerts.cloud.scan_pending.length===6,"lost historical name alerts");
    assert(state.squads[1].composition_conflict.scan_pending===undefined,"old alerts still active");
    assert(JSON.stringify(state.squads[1].heroes)===JSON.stringify(previous.squads[1].heroes),"archival attested missing hero fields");
    assert(state.squads[1].composition_confirmed_at===previous.squads[1].composition_confirmed_at,"archival refreshed composition date");
    button().click();assert(requests===1,"archival submitted twice");
    assert(status().textContent===t("squad_review_date_success",{id:2}),"archival receipt success missing");
    passed.push("old October name alerts: native click, verified archival receipt, six alerts per side preserved, no power/EX attestation");
    reset();click();readFails=true;confirm();await settled();
    return {passed,requests,writes};
  })()`);
  return execute({...comparison,...resolution,squadComparisonHtml,translator},frame);
}

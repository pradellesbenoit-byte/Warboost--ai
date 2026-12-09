import {LANGUAGES,resolveLanguage,dirFor} from "./i18n.js";
import {TRUST_PAGE_KEYS,TRUST_PAGE_SOURCE,TRUST_PAGE_COPY,TRUST_PAGE_UI} from "./lib/trust-page-copy-data.js";

const SELECTOR="title,nav,h1,h2,h3,h4,h5,h6,p,li,button,label,pre,footer";
const EXTRA="strong,th,td,dt,dd,caption,summary";
export function renderTrustPage({doc=document,locale,page,official=false,params=new URLSearchParams()}){
  const keys=TRUST_PAGE_KEYS[page],copy=TRUST_PAGE_COPY[locale],ui=TRUST_PAGE_UI[locale];
  if(!keys||!copy||!ui)return false;
  const primary=[...doc.querySelectorAll(SELECTOR)].filter(node=>!node.parentElement?.closest(SELECTOR));
  const extra=[...doc.querySelectorAll(EXTRA)].filter(node=>
    !node.parentElement?.closest(SELECTOR+","+EXTRA)&&!node.querySelector(SELECTOR));
  const nodes=[...primary,...extra];
  const valid=nodes.length===keys.length&&keys.every((key,index)=>{
    const template=doc.createElement("template");template.innerHTML=TRUST_PAGE_SOURCE[key];
    return template.innerHTML===nodes[index].innerHTML&&typeof copy[key]==="string";
  });
  // All-or-nothing: never show a partly translated policy as a complete version.
  if(!official&&valid)keys.forEach((key,index)=>{nodes[index].innerHTML=copy[key]});
  doc.documentElement.lang=official?"fr":locale;
  doc.documentElement.dir=dirFor(official?"fr":locale);
  const panel=doc.createElement("section");panel.className="trustTranslation";panel.setAttribute("aria-label",ui.language);
  if(doc.head){
    const style=doc.createElement("link");style.rel="stylesheet";style.href="/trust-translation.css";doc.head.append(style);
  }
  const notice=doc.createElement("p");notice.textContent=official?TRUST_PAGE_UI.fr.official:valid?ui.notice:ui.unavailable;
  const link=doc.createElement("a");link.href=`/${page}.html?lang=fr&official=1`;link.textContent=ui.official;
  const label=doc.createElement("label");label.textContent=ui.language+" ";
  const selector=doc.createElement("select");selector.setAttribute("aria-label",ui.language);
  for(const [code,name]of LANGUAGES.filter(([code])=>code!=="auto")){
    const option=doc.createElement("option");option.value=code;option.textContent=name;option.selected=code===locale;selector.append(option);
  }
  selector.addEventListener("change",()=>{
    try{localStorage.setItem("warboost_v12_language",selector.value)}catch{}
    location.assign(`/${page}.html?lang=${encodeURIComponent(selector.value)}`);
  });
  label.append(selector);panel.append(notice,link,label);
  const main=doc.querySelector("main");
  if(!valid&&!official){
    // Keep the French source available at its explicit official URL, not mixed
    // into an incomplete selected-language document.
    main.hidden=true;main.before(panel);
  }else main.prepend(panel);
  doc.querySelector("nav")?.setAttribute("aria-label",ui.navigation);
  if(page==="delete-account"&&params.get("deleted")==="1"){
    const result=doc.getElementById("deletionResult");
    if(result){result.hidden=false;result.textContent=params.get("local_cleanup")==="required"?ui.deletionCleanup:ui.deletionDone;}
  }
  return valid||official;
}
if(typeof document!=="undefined"){
  const params=new URLSearchParams(location.search),page=location.pathname.split("/").pop().replace(/\.html$/,"");
  let choice=params.get("lang");if(!choice)try{choice=localStorage.getItem("warboost_v12_language")}catch{}
  renderTrustPage({locale:resolveLanguage(choice||"auto"),page,official:params.get("official")==="1",params});
}

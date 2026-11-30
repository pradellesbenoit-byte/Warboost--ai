import {canonicalLanguage} from "../i18n.js";
import POLICY from "./advice-policy-copy.js";
import {PUBLIC_UI_COPY_DATA} from "./public-ui-copy-data.js";

export {PUBLIC_UI_COPY_DATA};
export function publicUiGroup(locale,prefix){
  const code=canonicalLanguage(locale)||"en-GB";
  return Object.fromEntries(Object.entries(PUBLIC_UI_COPY_DATA[code])
    .filter(([key])=>key.startsWith(prefix+"."))
    .map(([key,value])=>[key.slice(prefix.length+1),value]));
}
export function publicUiCopy(locale,key,values={}){
  const code=canonicalLanguage(locale)||"en-GB";
  const template=PUBLIC_UI_COPY_DATA[code]?.[key];
  // A missing UI message is visible in the selected language, never silent EN.
  if(typeof template!=="string")return POLICY[code].unavailable;
  return template.replace(/\{([a-zA-Z_][a-zA-Z0-9_]*)\}/g,(_,name)=>String(values[name]??""));
}
export function eventStrategyCopy(locale){
  const code=canonicalLanguage(locale)||"en-GB",flat=PUBLIC_UI_COPY_DATA[code],out={};
  for(const [path,value]of Object.entries(flat)){
    if(path.startsWith("public."))continue;
    const parts=path.split(".");
    let target=out;
    for(const part of parts.slice(0,-1))target=target[part]??={};
    target[parts.at(-1)]=value;
  }
  return {...out,locale:code};
}

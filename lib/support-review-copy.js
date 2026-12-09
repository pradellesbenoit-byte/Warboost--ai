import {canonicalLanguage} from "../i18n.js";
import COPY from "./support-review-copy-data.js";
export function supportReviewCopy(locale,key,values={}){
  const messages=COPY[canonicalLanguage(locale)||"fr"];
  return (messages[key]??messages.unavailable).replace(/\{(\w+)\}/g,(_,name)=>String(values[name]??""));
}

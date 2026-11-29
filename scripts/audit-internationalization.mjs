import fs from "node:fs";
import path from "node:path";
import {pathToFileURL} from "node:url";
import {parse} from "acorn";
import {LANGUAGES,translationCatalogue,translationEntry,dirFor,localeFor} from "../i18n.js";
import {gearRepairPreviewCopy} from "../lib/gear-repair-preview-copy.js";

const placeholderList=value=>[...String(value).matchAll(/\{[a-zA-Z_][a-zA-Z0-9_]*\}/g)].map(row=>row[0]).sort();
const sameList=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const catalogFile=file=>file==="i18n.js"||file.startsWith("lib/locales/")||
  /(?:-copy(?:-base|-source)?|-translations|-i18n(?:-[a-z]+)?)\.js$/.test(file);
function sourceFiles(){
  const files=["app.js","publisher-ui.js","support-admin.js","reset-password.js","i18n.js"];
  for(const dir of ["lib","api"]){
    const walk=folder=>{
      for(const entry of fs.readdirSync(folder,{withFileTypes:true})){
        const name=path.posix.join(folder,entry.name);
        if(entry.isDirectory())walk(name);
        else if(entry.name.endsWith(".js"))files.push(name);
      }
    };walk(dir);
  }
  return files.filter(file=>fs.existsSync(file)).sort();
}
function visit(node,fn,parent=null){
  if(!node||typeof node!=="object")return;
  if(typeof node.type==="string")fn(node,parent);
  for(const [key,value]of Object.entries(node)){
    if(["start","end","loc"].includes(key))continue;
    if(Array.isArray(value))value.forEach(item=>visit(item,fn,node));
    else if(value&&typeof value==="object")visit(value,fn,node);
  }
}
function humanText(value){
  const text=value.replace(/<[^>]*>/g," ").replace(/\s+/g," ").trim();
  if(text.length<6||text.length>1800||!/\p{L}/u.test(text))return null;
  if(/^(?:https?:|\.{0,2}\/|#[a-zA-Z]|[a-z0-9_./:-]+$)/.test(text))return null;
  if(/^(?:SELECT|INSERT|UPDATE|DELETE|CREATE|ALTER|DROP|GRANT|REVOKE)\b/i.test(text))return null;
  if(!/\s/.test(text)&&!/[\u3040-\u30ff\u3400-\u9fff\u0600-\u06ff]/u.test(text))return null;
  return text;
}
export function internationalizationInventory(){
  const locales=LANGUAGES.map(([code])=>code).filter(code=>code!=="auto");
  const baseline=translationCatalogue("en-GB");
  const required=new Set(Object.keys(baseline)),staticReferences=[],dynamicReferences=[],hardcodedCandidates=[],parseErrors=[],moduleReferences=[];
  for(const file of sourceFiles()){
    const code=fs.readFileSync(file,"utf8");let ast;
    try{ast=parse(code,{ecmaVersion:"latest",sourceType:"module",locations:true});}
    catch(error){parseErrors.push({file,line:error.loc?.line,message:error.message});continue;}
    visit(ast,(node,parent)=>{
      if(node.type==="CallExpression"&&node.callee?.type==="Identifier"&&["t","qg35Text"].includes(node.callee.name)){
        const argument=node.arguments[0];
        if(argument?.type==="Literal"&&typeof argument.value==="string"){
          const reference={file,line:node.loc.start.line,key:argument.value};
          if(file==="lib/gear-repair-preview-view.js"&&Object.hasOwn(gearRepairPreviewCopy("en"),argument.value))
            moduleReferences.push({...reference,catalogue:"gearRepairPreviewCopy",public_access:false});
          else{required.add(argument.value);staticReferences.push(reference);}
        }else if(argument)dynamicReferences.push({file,line:node.loc.start.line,expression:code.slice(argument.start,argument.end)});
      }
      if(catalogFile(file))return;
      let value=null;
      if(node.type==="Literal"&&typeof node.value==="string")value=node.value;
      else if(node.type==="TemplateLiteral")value=node.quasis.map(part=>part.value.cooked||"").join("{…}");
      const text=typeof value==="string"?humanText(value):null;
      if(!text)return;
      if(parent?.type==="ImportDeclaration"||parent?.type==="ExportNamedDeclaration")return;
      hardcodedCandidates.push({file,line:node.loc.start.line,column:node.loc.start.column,
        kind:node.type,text,review_status:"unreviewed_candidate_not_proof_of_a_visible_string"});
    });
  }
  const html=fs.readFileSync("index.html","utf8");
  for(const match of html.matchAll(/data-i18n(?:-aria|-placeholder|-alt)?=["']([^"']+)["']/g))required.add(match[1]);
  const keys=[...required].sort();
  const coverage=locales.map(code=>{
    const messages=translationCatalogue(code);
    const missing=keys.filter(key=>translationEntry(code,key).status==="missing");
    const englishEquivalent=code.startsWith("en")?[]:keys.filter(key=>
      translationEntry(code,key).status==="unverified_english");
    const placeholderErrors=keys.filter(key=>typeof baseline[key]==="string"&&typeof messages?.[key]==="string"&&
      !sameList(placeholderList(baseline[key]),placeholderList(messages[key])));
    return {code,locale:localeFor(code),direction:dirFor(code),required_keys:keys.length,
      missing_keys:missing,english_equivalent_requires_review:englishEquivalent,placeholder_errors:placeholderErrors,
      // English equivalence may be legitimate (brands/units/cognates). No
      // automatic script detector or key-count can certify idiomatic language.
      commercial_readiness:"not_certified",quality_review:"not_completed"};
  });
  return {schema_version:1,selectable_locale_count:locales.length,selectable_locales:locales,
    baseline_key_count:Object.keys(baseline).length,required_keys:keys,coverage,
    static_references:staticReferences,dynamic_references:dynamicReferences,module_catalogue_references:moduleReferences,
    hardcoded_candidates:hardcodedCandidates,parse_errors:parseErrors,
    commercial_ready_locales:[],
    limitations:["Hardcoded candidates require contextual review; internal errors are not necessarily public UI.",
      "Dictionary coverage does not certify language quality or connected/mobile journeys.",
      "Runtime message provenance and complete simulated journeys must also pass before release."]};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href){
  const report=internationalizationInventory(),output=process.argv.indexOf("--output");
  if(output>=0){
    const file=process.argv[output+1];if(!file)throw Error("--output requires a path");
    fs.mkdirSync(path.dirname(file),{recursive:true});fs.writeFileSync(file,JSON.stringify(report,null,2)+"\n");
    console.log(`Inventory written to ${file}`);
  }else console.log(JSON.stringify(report,null,2));
  if(process.argv.includes("--strict")&&(report.parse_errors.length||report.hardcoded_candidates.length||
    report.coverage.some(row=>row.missing_keys.length||row.placeholder_errors.length||row.english_equivalent_requires_review.length)))
    process.exitCode=1;
}

import fs from "node:fs";
import path from "node:path";
import {createHash} from "node:crypto";
import {parse} from "acorn";

// Build-time extraction of presentation tables, never execution or rewriting
// of the advice engine. Generated output is reviewed before API integration.
let sourceFile="api/advice.js";
let source=fs.readFileSync(sourceFile,"utf8");
const ast=parse(source,{ecmaVersion:"latest",sourceType:"module",locations:true});
const out=process.argv[process.argv.indexOf("--output")+1];
if(!process.argv.includes("--output")||!out)throw Error("--output directory is required");
const messages={},factories=[],tables=[],unsupported=[];
const code=node=>source.slice(node.start,node.end);
const name=node=>node?.name??node?.value;
const quote=JSON.stringify;
const globals=new Set(["undefined","Infinity","NaN","Math","Number","String","Boolean","Array","Object","Date","Intl","JSON","Set","Map","RegExp"]);
// English suffix tricks cannot be translated as isolated "s" fragments.
// Whole, count-neutral messages retain the original facts. Exact source locks
// prevent a future game-rule/text change from silently using an old template.
const countNeutral={
  "AWAKENING_TEXT.shards":{
    source:'(h,n)=>`${h} has ${n} visible named Awakening shard${n===1?"":"s"}; the observed unlock threshold is 50.`',
    english:"Named Awakening shards visibly held by {hero}: {count}. The observed unlock threshold is 50.",
    params:{hero:"h",count:"n"}
  },
  "EX_COMPARISON_TEXT.leader":{
    source:'(c,cs,n,ns,d)=>`Ranked #1 among analyzed exclusive weapons: ${c} (${cs}/100) leads ${n} (${ns}/100) by ${d} point${d===1?"":"s"}. Ranking combines marginal return, relative cost to the next breakpoint, squad role, dated context/meta and timing.`',
    english:"Ranked #1 among analysed exclusive weapons: {leader} ({leader_score}/100) leads {other} ({other_score}/100). Score difference: {gap}. Ranking combines marginal return, relative cost to the next breakpoint, squad role, dated context/meta and timing.",
    params:{leader:"c",leader_score:"cs",other:"n",other_score:"ns",gap:"d"}
  },
  "EX_COMPARISON_TEXT.follower":{
    source:'(r,c,cs,l,ls,d)=>`Ranked #${r} among exclusive weapons: ${c} (${cs}/100) trails ${l} (${ls}/100) by ${d} point${d===1?"":"s"} after comparing marginal return, relative cost, role, dated context/meta and timing.`',
    english:"Ranked #{rank} among exclusive weapons: {hero} ({score}/100) trails {leader} ({leader_score}/100). Score difference: {gap}, after comparing marginal return, relative cost, role, dated context/meta and timing.",
    params:{rank:"r",hero:"c",score:"cs",leader:"l",leader_score:"ls",gap:"d"}
  },
  "SHOP_TEXT.scanSummary":{
    source:'(store,n)=>`Scanned shop: ${store}. WarBoost ranked ${n} visible offer${n===1?"":"s"} against your real account needs.`',
    english:"Scanned shop: {store}. Visible offers ranked by WarBoost against your real account needs: {count}.",
    params:{store:"store",count:"n"}
  },
  "SHOP_SAFETY_TEXT.partialScanSummary":{
    source:'(store,n)=>`Partial catalogue: ${n} visible offer${n===1?"":"s"} scanned in ${store}. WarBoost ranks only what is visible in this screenshot and does not assume the rest of the shop.`',
    english:"Partial catalogue. Visible offers scanned in {store}: {count}. WarBoost ranks only what is visible in this screenshot and does not assume the rest of the shop.",
    params:{store:"store",count:"n"}
  },
  "SHOP_SAFETY_TEXT.officialSummary":{
    source:'(store,n)=>`Official catalogue synchronized: ${n} available offer${n===1?"":"s"} in ${store}, ranked for your account.`',
    english:"Official catalogue synchronised. Available offers in {store}, ranked for your account: {count}.",
    params:{store:"store",count:"n"}
  }
};
const paramNames=node=>{
  if(!node)return [];
  if(node.type==="Identifier")return [node.name];
  if(node.type==="AssignmentPattern")return paramNames(node.left);
  if(node.type==="RestElement")return paramNames(node.argument);
  if(node.type==="ObjectPattern")return node.properties.flatMap(row=>paramNames(row.value||row.argument));
  if(node.type==="ArrayPattern")return node.elements.flatMap(paramNames);
  return [];
};
function freeNames(root){
  const free=new Set();
  function walk(node,bound=new Set()){
    if(!node||typeof node!=="object")return;
    if(["ArrowFunctionExpression","FunctionExpression","FunctionDeclaration"].includes(node.type)){
      const scope=new Set([...bound,...node.params.flatMap(paramNames),...(node.id?[node.id.name]:[])]);
      walk(node.body,scope);return;
    }
    if(node.type==="Identifier"){
      if(!bound.has(node.name)&&!globals.has(node.name))free.add(node.name);
      return;
    }
    if(node.type==="MemberExpression"){
      walk(node.object,bound);if(node.computed)walk(node.property,bound);return;
    }
    if(node.type==="Property"){
      if(node.computed)walk(node.key,bound);walk(node.value,bound);return;
    }
    for(const [key,value]of Object.entries(node)){
      if(["loc","start","end","type"].includes(key))continue;
      if(Array.isArray(value))value.forEach(item=>walk(item,bound));
      else if(value&&typeof value==="object")walk(value,bound);
    }
  }
  walk(root);return [...free].sort();
}
function message(table,segments,english,params,node){
  if(!/\p{L}/u.test(english))return null;
  const suffix=createHash("sha256").update(english).digest("hex").slice(0,10);
  const key=`api_copy_${table}_${segments.join("_")}_${suffix}`.replace(/[^a-zA-Z0-9_]/g,"_").toLowerCase();
  if(messages[key]&&messages[key].english!==english)throw Error("Message-key collision");
  messages[key]={english,table,path:segments.join("."),source_file:sourceFile,source_line:node.loc.start.line,
    placeholders:Object.keys(params)};
  return `__wbL10n.text(${quote(key)}${Object.keys(params).length?
    `,{${Object.entries(params).map(([key,value])=>`${key}:${value}`).join(",")}}`:""})`;
}
function compile(node,table,segments){
  // In presentation-only source templates, these wrappers explicitly carry
  // the authored French/English alternatives. Compile the English template
  // into a message key, not a runtime paragraph/word replacement.
  if(node.type==="CallExpression"&&node.callee.type==="Identifier"&&
    node.callee.name==="text"&&node.arguments.length===2)
    return compile(node.arguments[1],table,segments);
  if(node.type==="Literal"){
    if(typeof node.value!=="string")return code(node);
    return message(table,segments,node.value,{},node)||quote(node.value);
  }
  if(node.type==="TemplateLiteral"){
    const params={},parts=[];
    node.quasis.forEach((part,index)=>{
      parts.push(part.value.cooked??part.value.raw);
      if(index<node.expressions.length){
        const key=`p${index}`;parts.push(`{${key}}`);
        params[key]=compile(node.expressions[index],table,[...segments,`argument${index}`]);
      }
    });
    const english=parts.join("");
    return message(table,segments,english,params,node)||code(node);
  }
  if(node.type==="ObjectExpression")return `{${node.properties.map(property=>{
    if(property.type!=="Property"||property.computed||property.kind!=="init")throw Error("object-property");
    const key=String(name(property.key));
    return `${quote(key)}:${compile(property.value,table,[...segments,key])}`;
  }).join(",\n")}}`;
  if(node.type==="ArrayExpression")return `[${node.elements.map((item,index)=>
    item?compile(item,table,[...segments,String(index)]):"").join(",")}]`;
  if(node.type==="MemberExpression"&&node.object.type==="ArrayExpression")
    return `(${compile(node.object,table,[...segments,"choices"])})[${code(node.property)}]`;
  if(node.type==="ArrowFunctionExpression"){
    if(node.async||node.body.type==="BlockStatement")throw Error("block-or-async-arrow");
    const override=countNeutral[`${table}.${segments.join(".")}`];
    if(override){
      if(code(node)!==override.source)throw Error("count-neutral-override-source-changed");
      return `(${node.params.map(code).join(",")})=>(${message(table,segments,override.english,override.params,node)})`;
    }
    return `(${node.params.map(code).join(",")})=>(${compile(node.body,table,segments)})`;
  }
  if(node.type==="ConditionalExpression"){
    if(node.test.type==="Identifier"&&node.test.name==="fr")
      return compile(node.alternate,table,segments);
    if([node.consequent,node.alternate].some(item=>item.type==="Literal"&&item.value==="s"))
      throw Error("English-plural-suffix-needs-whole-message");
    return `(${code(node.test)}?${compile(node.consequent,table,[...segments,"when_true"])}:${compile(node.alternate,table,[...segments,"when_false"])})`;
  }
  if(node.type==="LogicalExpression")
    return `(${code(node.left)}${node.operator}${compile(node.right,table,[...segments,"fallback"])})`;
  const stringExpression=value=>value?.type==="TemplateLiteral"||
    value?.type==="Literal"&&typeof value.value==="string"||
    value?.type==="BinaryExpression"&&value.operator==="+"&&
      (stringExpression(value.left)||stringExpression(value.right));
  if(node.type==="BinaryExpression"&&node.operator==="+"&&stringExpression(node))
    return `__wbL10n.join([${compile(node.left,table,[...segments,"left"])},${compile(node.right,table,[...segments,"right"])}],"")`;
  if(node.type==="CallExpression"&&node.callee.type==="MemberExpression"&&
    !node.callee.computed&&node.callee.property.name==="join"&&
    node.arguments.length<=1&&(!node.arguments.length||node.arguments[0].type==="Literal"&&
      typeof node.arguments[0].value==="string"&&!/\p{L}/u.test(node.arguments[0].value)))
    return `__wbL10n.join(${compile(node.callee.object,table,[...segments,"items"])},${node.arguments.length?code(node.arguments[0]):quote(",")})`;
  if(node.type==="CallExpression"&&node.callee.type==="MemberExpression"&&
    !node.callee.computed&&node.callee.property.name==="map"&&
    node.arguments[0]?.type==="ArrowFunctionExpression")
    return `${code(node.callee.object)}.map(${compile(node.arguments[0],table,[...segments,"map"])}${node.arguments.slice(1).map(arg=>`,${code(arg)}`).join("")})`;
  // Original data access, arithmetic and helper calls are not translated or
  // changed. Free dependencies are listed for explicit caller-side injection.
  return code(node);
}
function extractTable(table,node){
  const checkpoint=new Set(Object.keys(messages));
  try{
    const expression=compile(node,table,[]),dependencies=freeNames(node);
    factories.push(`${quote(table)}:(__wbL10n,__helpers={})=>{${dependencies.length?
      `const {${dependencies.join(",")}}=__helpers;`:""}return (${expression});}`);
    tables.push({table,file:sourceFile,line:node.loc.start.line,dependencies,
      messages:Object.keys(messages).filter(key=>!checkpoint.has(key)).length});
  }catch(error){
    for(const key of Object.keys(messages))if(!checkpoint.has(key))delete messages[key];
    unsupported.push({table,file:sourceFile,line:node.loc.start.line,reason:error.message});
  }
}
function walk(node,scope=[]){
  if(!node||typeof node!=="object")return;
  const nested=node.type==="FunctionDeclaration"?[...scope,node.id.name]:scope;
  if(node.type==="VariableDeclarator"&&node.id.type==="Identifier"&&node.init?.type==="ObjectExpression"){
    const properties=node.init.properties,english=properties.find(row=>name(row.key)==="en");
    if(english&&properties.some(row=>name(row.key)==="fr")){
      const table=[...scope,node.id.name].join("__");
      // The main T table has already been converted to the explicitly typed
      // player-advice-copy interface, including count-neutral gap templates.
      if(table==="T")return;
       extractTable(table,english.value);
      return;
    }
  }
  for(const [key,value]of Object.entries(node)){
    if(["loc","start","end","type"].includes(key))continue;
    if(Array.isArray(value))value.forEach(item=>walk(item,nested));
    else if(value&&typeof value==="object")walk(value,nested);
  }
}
walk(ast);
for(const [file,table,variable]of [
  ["lib/advice-ui-copy-base.js","GLOBAL_DIAGNOSTIC_UI","GLOBAL_DIAGNOSTIC_UI_EN"],
  ["lib/advice-ui-copy-base.js","DIAGNOSTIC_SHOP_UI","DIAGNOSTIC_SHOP_UI_EN"],
  ["lib/advice-ui-copy-base.js","ADVICE_UI_EXTRA","ADVICE_UI_EXTRA_EN"],
  ...(!fs.existsSync("lib/advice-inline-copy-base.js")?[]:[
    ["lib/advice-inline-copy-base.js","GLOBAL_DIAGNOSTIC_INLINE","GLOBAL_DIAGNOSTIC_INLINE_EN"],
    ["lib/advice-inline-copy-base.js","DIAGNOSTIC_SHOP_INLINE","DIAGNOSTIC_SHOP_INLINE_EN"]
  ]),
  ...(!fs.existsSync("lib/api-inline-copy-base.js")?[]:[
    ["lib/api-inline-copy-base.js","API_INLINE","API_INLINE_EN"]
  ]),
  ...(!fs.existsSync("lib/api-supplement-copy-base.js")?[]:[
    ["lib/api-supplement-copy-base.js","API_SUPPLEMENT","API_SUPPLEMENT_EN"]
  ])
]){
  sourceFile=file;source=fs.readFileSync(file,"utf8");
  const tree=parse(source,{ecmaVersion:"latest",sourceType:"module",locations:true});
  let found=null;
  function find(node){
    if(!node||typeof node!=="object")return;
    if(node.type==="VariableDeclarator"&&node.id.name===variable){
      const init=node.init;
      if(init?.type==="ConditionalExpression"&&init.consequent.type==="ObjectExpression")found=init.consequent;
      else if(init?.type==="ObjectExpression")found=init;
    }
    for(const value of Object.values(node))if(Array.isArray(value))value.forEach(find);
    else if(value&&typeof value==="object")find(value);
  }
  find(tree);
  if(!found)throw Error(`Original English UI table unavailable: ${file}`);
  extractTable(table,found);
}
fs.mkdirSync(out,{recursive:true});
fs.writeFileSync(path.join(out,"api-copy-english.json"),JSON.stringify(messages,null,2)+"\n");
fs.writeFileSync(path.join(out,"api-copy-factories.js"),
  "// Generated presentation factories. No profile writes or scoring changes.\n"+
  `export const API_COPY_FACTORIES=Object.freeze({${factories.join(",\n")}});\n`);
fs.writeFileSync(path.join(out,"api-copy-review.json"),JSON.stringify({tables,unsupported},null,2)+"\n");
console.log(JSON.stringify({tables:tables.length,messages:Object.keys(messages).length,unsupported},null,2));

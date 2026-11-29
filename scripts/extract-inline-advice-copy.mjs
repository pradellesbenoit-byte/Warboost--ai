import fs from "node:fs";
import path from "node:path";
import {parse} from "acorn";
import {createHash} from "node:crypto";

// One-time build-time extraction. Outputs go only to the ignored staging
// directory. Scoring/data/authentication code is copied byte-for-byte.
const out=process.argv[process.argv.indexOf("--output")+1];
if(!process.argv.includes("--output")||!out)throw Error("--output required");
const apiMode=process.argv.includes("--api");
const supplementMode=process.argv.includes("--api-supplement");
const configs=apiMode||supplementMode?[{file:"api/advice.js",fn:null,table:supplementMode?"API_SUPPLEMENT":"API_INLINE"}]:[
  {file:"lib/player-global-diagnostic.js",fn:"buildGlobalDiagnostic",table:"GLOBAL_DIAGNOSTIC_INLINE"},
  {file:"lib/diagnostic-shop.js",fn:"buildDiagnosticShop",table:"DIAGNOSTIC_SHOP_INLINE"}
];
const unknown=Symbol("not_a_locale_expression");
let localeAliasNodes=new WeakSet();
function englishValue(node){
  if(!node)return unknown;
  if(localeAliasNodes.has(node))return "en";
  if(node.type==="ChainExpression")return englishValue(node.expression);
  if(node.type==="Literal")return node.value;
  if(node.type==="Identifier")return ({fr:false,isFr:false,english:true,lang:"en",locale:"en-GB",loc:"en-GB"})[node.name]??unknown;
  if(node.type==="MemberExpression"&&!node.computed&&node.property.name==="_locale"&&
    ["state","needs"].includes(node.object?.name))return "en-GB";
  if(node.type==="UnaryExpression"&&node.operator==="!"){
    const value=englishValue(node.argument);return value===unknown?unknown:!value;
  }
  if(node.type==="BinaryExpression"){
    const a=englishValue(node.left),b=englishValue(node.right);
    if(a===unknown||b===unknown)return unknown;
    if(["===","=="].includes(node.operator))return a===b;
    if(["!==","!="].includes(node.operator))return a!==b;
    return unknown;
  }
  if(node.type==="LogicalExpression"){
    const a=englishValue(node.left),b=englishValue(node.right);
    return a===unknown||b===unknown?unknown:node.operator==="&&"?a&&b:node.operator==="||"?a||b:unknown;
  }
  if(node.type==="ArrayExpression"){
    const items=node.elements.map(englishValue);return items.includes(unknown)?unknown:items;
  }
  if(node.type==="CallExpression"){
    const args=node.arguments.map(englishValue);
    if(args.includes(unknown))return unknown;
    if(node.callee.type==="Identifier"){
      if(node.callee.name==="String")return String(args[0]);
      if(["localePack","shopLocaleKey"].includes(node.callee.name))return "en";
    }
    if(node.callee.type==="MemberExpression"&&!node.callee.computed){
      const value=englishValue(node.callee.object),method=node.callee.property.name;
      if(value===unknown)return unknown;
      if(typeof value==="string"&&["toLowerCase","trim","startsWith","includes"].includes(method))
        return value[method](...args);
      if(Array.isArray(value)&&method==="includes")return value.includes(args[0]);
    }
  }
  return unknown;
}
function humanExpression(node){
  if(!node)return false;
  if(node.type==="TemplateLiteral")return node.quasis.some(part=>/\p{L}/u.test(part.value.cooked||""));
  if(node.type==="Literal")return typeof node.value==="string"&&/\p{L}/u.test(node.value)&&
    !/^[a-z]{2}(?:-[A-Z]{2})?$/.test(node.value)&&!/^[a-z][a-z0-9_]*$/.test(node.value);
  if(node.type==="ConditionalExpression")return humanExpression(node.consequent)||humanExpression(node.alternate);
  if(node.type==="ObjectExpression")return node.properties.some(property=>humanExpression(property.value));
  if(node.type==="ArrowFunctionExpression")return humanExpression(node.body);
  return false;
}
const globals=new Set(["undefined","Infinity","NaN","Math","Number","String","Boolean","Array",
  "Object","Date","Intl","JSON","Set","Map","RegExp"]);
const names=node=>!node?[]:node.type==="Identifier"?[node.name]:
  node.type==="AssignmentPattern"?names(node.left):
  node.type==="RestElement"?names(node.argument):
  node.type==="ArrayPattern"?node.elements.flatMap(names):
  node.type==="ObjectPattern"?node.properties.flatMap(row=>names(row.value||row.argument)):[];
function freeNames(root){
  const free=new Set();
  function visit(node,bound=new Set()){
    if(!node||typeof node!=="object")return;
    if(["ArrowFunctionExpression","FunctionExpression","FunctionDeclaration"].includes(node.type)){
      visit(node.body,new Set([...bound,...node.params.flatMap(names),...(node.id?[node.id.name]:[])]));return;
    }
    if(node.type==="Identifier"){if(!bound.has(node.name)&&!globals.has(node.name))free.add(node.name);return;}
    if(node.type==="MemberExpression"){visit(node.object,bound);if(node.computed)visit(node.property,bound);return;}
    if(node.type==="Property"){if(node.computed)visit(node.key,bound);visit(node.value,bound);return;}
    for(const value of Object.values(node))if(Array.isArray(value))value.forEach(child=>visit(child,bound));
    else if(value&&typeof value==="object")visit(value,bound);
  }
  visit(root);return [...free].sort();
}
function each(node,callback){
  if(!node||typeof node!=="object")return;
  callback(node);
  for(const value of Object.values(node))if(Array.isArray(value))value.forEach(child=>each(child,callback));
  else if(value&&typeof value==="object")each(value,callback);
}
fs.mkdirSync(out,{recursive:true});
const masters=[],report=[];
for(const config of configs){
  const source=fs.readFileSync(config.file,"utf8");
  if(source.includes("/* localized-inline-advice */"))throw Error(`Already extracted: ${config.file}`);
  const ast=parse(source,{ecmaVersion:"latest",sourceType:"module",locations:true});
  let fn=config.fn?null:ast;
  each(ast,node=>{if(config.fn&&node.type==="FunctionDeclaration"&&node.id.name===config.fn)fn=node;});
  if(!fn)throw Error(`Missing builder ${config.fn}`);
  const root=config.fn?fn.body:fn,excluded=[];
  if(apiMode||supplementMode)each(ast,node=>{
    if(node.type==="VariableDeclarator"&&node.init?.type==="ObjectExpression"&&
      node.init.properties.some(row=>(row.key?.name||row.key?.value)==="fr")&&
      node.init.properties.some(row=>(row.key?.name||row.key?.value)==="en"))excluded.push(node.init);
  });
  const excludedNode=node=>excluded.some(range=>node.start>=range.start&&node.end<=range.end);
  const candidates=[],removed=[],affectedFunctions=new Set(),parents=new Map();
  function parentWalk(node,parent=null,owner=null){
    if(!node||typeof node!=="object")return;
    parents.set(node,{parent,owner});
    const own=["FunctionDeclaration","FunctionExpression","ArrowFunctionExpression"].includes(node.type)?node:owner;
    for(const value of Object.values(node))if(Array.isArray(value))value.forEach(child=>parentWalk(child,node,own));
    else if(value&&typeof value==="object")parentWalk(value,node,own);
  }
  parentWalk(root);
  localeAliasNodes=new WeakSet();
  const aliases=new Map();
  each(root,node=>{
    if(node.type==="VariableDeclarator"&&node.id.type==="Identifier"&&
      node.init?.type==="CallExpression"&&["localePack","shopLocaleKey"].includes(node.init.callee?.name)){
      const owner=parents.get(node)?.owner;
      if(!aliases.has(owner))aliases.set(owner,new Set());
      aliases.get(owner).add(node.id.name);
    }
  });
  each(root,node=>{
    if(node.type==="Identifier"&&aliases.get(parents.get(node)?.owner)?.has(node.name))
      localeAliasNodes.add(node);
  });
  if(apiMode||supplementMode)each(root,node=>{
    if(excludedNode(node)||node.type!=="IfStatement")return;
    const value=englishValue(node.test);
    const single=branch=>branch?.type==="ReturnStatement"?branch:
      branch?.type==="BlockStatement"&&branch.body.length===1&&branch.body[0].type==="ReturnStatement"?branch.body[0]:null;
    if(typeof value!=="boolean")return;
    const yes=single(node.consequent),no=single(node.alternate);
    if(!yes||!humanExpression(yes.argument)||node.alternate&&!no)return;
    const chosen=value?yes:no,owner=parents.get(node)?.owner;
    if(owner)affectedFunctions.add(owner);
    removed.push({node,chosen});
    if(chosen)candidates.push({node,english:chosen.argument,statement:true});
  });
  const removedNode=node=>removed.some(row=>node.start>=row.node.start&&node.end<=row.node.end);
  each(root,node=>{
    if(excludedNode(node)||removedNode(node))return;
    if(node.type==="CallExpression"&&node.callee.type==="Identifier"&&node.callee.name==="text"&&node.arguments.length===2)
      candidates.push({node,english:node.arguments[1]});
    else if(node.type==="ConditionalExpression"&&typeof englishValue(node.test)==="boolean"&&
      (apiMode||supplementMode?humanExpression(node.consequent)||humanExpression(node.alternate):
        node.test.type==="Identifier"&&node.test.name==="fr"&&["Literal","TemplateLiteral"].includes(node.alternate.type)))
      candidates.push({node,english:englishValue(node.test)?node.consequent:node.alternate});
    else if((apiMode||supplementMode)&&node.type==="ReturnStatement"&&affectedFunctions.has(parents.get(node)?.owner)&&humanExpression(node.argument))
      candidates.push({node:node.argument,english:node.argument});
    else if((apiMode||supplementMode)&&node.type==="CallExpression"&&node.callee.type==="MemberExpression"&&
      ["factors","reasons"].includes(node.callee.object?.name)&&node.callee.property?.name==="push")
      for(const argument of node.arguments)if(humanExpression(argument))candidates.push({node:argument,english:argument});
  });
  const top=candidates.filter(row=>!candidates.some(other=>other!==row&&
    other.node.start<=row.node.start&&other.node.end>=row.node.end));
  const sites=[],edits=removed.filter(row=>!row.chosen).map(row=>({start:row.node.start,end:row.node.end,text:";"}));
  const canonicalCode=node=>{
    if(node.type==="ConditionalExpression"&&typeof englishValue(node.test)==="boolean"&&humanExpression(node))
      return canonicalCode(englishValue(node.test)?node.consequent:node.alternate);
    const nested=[];
    each(node,child=>{
      if(child!==node&&child.type==="ConditionalExpression"&&typeof englishValue(child.test)==="boolean"&&humanExpression(child))
        nested.push(child);
    });
    const outer=nested.filter(row=>!nested.some(other=>other!==row&&other.start<=row.start&&other.end>=row.end));
    let result=source.slice(node.start,node.end);
    for(const child of outer.sort((a,b)=>b.start-a.start))
      result=result.slice(0,child.start-node.start)+canonicalCode(child)+result.slice(child.end-node.start);
    return result;
  };
  for(const {node,english,statement}of top){
    let unsafe=false;
    each(english,child=>{
      if(child.type!=="CallExpression")return;
      const called=child.callee.type==="Identifier"?child.callee.name:child.callee.property?.name||"";
      if(/^(?:save|persist|delete|fetch|charge|consume|write|confirm|request|sync|push|pop|splice|setItem|removeItem)/i.test(called))unsafe=true;
    });
    if(unsafe)throw Error(`Non-presentation operation inside copy at ${config.file}:${node.loc.start.line}`);
    const id="site_"+sites.length,body=canonicalCode(english);
    const deps=freeNames(parse(`(${body})`,{ecmaVersion:"latest",sourceType:"module"}).body[0].expression);
    sites.push({id,deps,body,line:node.loc.start.line});
    const call=apiMode||supplementMode?`${supplementMode?"apiSupplement":"apiInline"}(${[JSON.stringify(id),...deps].join(",")})`:`__wbCopy.${id}(${deps.join(",")})`;
    edits.push({start:node.start,end:node.end,text:statement?`return ${call};`:call});
  }
  const hash=createHash("sha256").update(source).digest("hex");
  const ordered=edits.sort((a,b)=>b.start-a.start);
  for(let index=1;index<ordered.length;index++)if(ordered[index].end>ordered[index-1].start)
    throw Error(`Overlapping presentation edits: ${config.file}`);
  const staged=ordered.reduce((text,edit)=>
    text.slice(0,edit.start)+edit.text+text.slice(edit.end),source);
  parse(staged,{ecmaVersion:"latest",sourceType:"module"});
  const generated=path.join(out,path.basename(config.file));
  fs.writeFileSync(generated,staged);
  masters.push(`export const ${config.table}_EN={\n${sites.map(site=>
    `${JSON.stringify(site.id)}:(${site.deps.join(",")})=>(${site.body})`).join(",\n")}\n};`);
  report.push({file:config.file,source_sha256:hash,generated,sites:sites.map(({body,...site})=>site)});
}
fs.writeFileSync(path.join(out,"advice-inline-copy-base.js"),
  "// Authored presentation expressions extracted without scoring/data mutations.\n"+masters.join("\n")+"\n");
fs.writeFileSync(path.join(out,"review.json"),JSON.stringify(report,null,2)+"\n");
console.log(JSON.stringify(report.map(row=>({file:row.file,sites:row.sites.length})),null,2));

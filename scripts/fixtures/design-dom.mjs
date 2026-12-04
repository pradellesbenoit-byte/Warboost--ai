// Minimal deterministic DOM fixture; no browser, network or invented API behavior.
export function designDom(){
 const all=n=>[n,...n.children.flatMap(all)];
 class Node{
  constructor(tag){this.tag=tag;this.ownerDocument=doc;this.children=[];this.dataset={};this._text="";this.open=false}
  set textContent(v){this._text=String(v);this.children=[]}
  get textContent(){return this._text+this.children.map(n=>n.textContent||"").join("")}
  append(...nodes){for(let n of nodes){if(typeof n==="string")n=doc.createTextNode(n);n.parentNode=this;this.children.push(n)}}
  replaceChildren(...nodes){this.children=[];this._text="";this.append(...nodes)}
  setAttribute(k,v){this[k]=String(v)}
  getAttribute(k){return this[k]??null}
  contains(n){return all(this).includes(n)}
  focus(){doc.activeElement=this}
  querySelectorAll(s){return all(this).slice(1).filter(n=>s==="details[data-wb-detail]"?n.tag==="details"&&n.dataset.wbDetail:
   s==="[data-wb-focus]"?n.dataset.wbFocus:false)}
  click(){return this.onclick?.()}
 }
 const doc={activeElement:null,createElement:t=>new Node(t),createTextNode:t=>{const n=new Node("#text");n.textContent=t;return n},
  defaultView:{confirm:()=>false}};
 return {doc,host:new Node("section"),all,button:(host,label)=>all(host).find(n=>n.tag==="button"&&n.textContent.startsWith(label))};
}

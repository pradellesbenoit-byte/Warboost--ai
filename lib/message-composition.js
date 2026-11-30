// Covers a presentation value using exact, already-localized fragments.
// This does not translate text, guess a language, or authorize any game data.
export function createMessageComposition(){
  const root=new Map();
  const terminal=Symbol("terminal");
  function add(value){
    if(typeof value!=="string"||!value||value.length>6000)return;
    let node=root;
    for(let index=0;index<value.length;index++){
      const char=value[index];
      if(!node.has(char))node.set(char,new Map());
      node=node.get(char);
    }
    node.set(terminal,value);
  }
  function cover(value){
    if(typeof value!=="string"||value.length>6000)return null;
    const found=new Map([[value.length,[]]]);
    function visit(start,depth){
      if(found.has(start))return found.get(start);
      if(depth>100)return null;
      const candidates=[];
      let node=root;
      for(let end=start;end<value.length&&node.has(value[end]);end++){
        node=node.get(value[end]);
        if(node.has(terminal))candidates.push([end+1,node.get(terminal)]);
      }
      // Punctuation and numeric presentation carry no ordinary-language words.
      const neutral=/^[\p{P}\p{Z}\p{N}\p{Cf}\p{S}\t\r\n]+/u.exec(value.slice(start));
      if(neutral)candidates.push([start+neutral[0].length,neutral[0]]);
      candidates.sort((a,b)=>b[0]-a[0]);
      for(const [end,part]of candidates){
        const tail=visit(end,depth+1);
        if(tail){const result=[part,...tail];found.set(start,result);return result;}
      }
      found.set(start,null);return null;
    }
    return visit(0,0);
  }
  return Object.freeze({add,cover});
}

import assert from "node:assert/strict";
import {test} from "node:test";
import {readFileSync} from "node:fs";
import {createUpgradePlanDisclosure} from "../lib/diagnostic-disclosures.js";
import {translator} from "../i18n.js";

function fixture(saved=null,blocked=false){
  const records=new Map(saved===null?[]:[["warboost:upgrade-plan-open",saved]]);
  const storage={getItem:key=>{if(blocked)throw Error("disabled");return records.get(key)||null},
    setItem:(key,value)=>{if(blocked)throw Error("disabled");records.set(key,value)}};
  const node=()=>{
    const handlers=new Map(),attrs={},hint={textContent:""};
    return {open:true,attrs,hint,
      addEventListener:(name,fn)=>handlers.set(name,fn),
      removeEventListener:name=>handlers.delete(name),
      querySelector:selector=>selector==="summary"?{setAttribute:(key,value)=>{attrs[key]=value}}:hint,
      toggle(){handlers.get("toggle")?.()}};
  };
  const root={element:node(),getElementById(){return this.element}};
  const control=createUpgradePlanDisclosure({root,storage});
  control.refresh({open:"Ouvrir le plan",close:"Fermer le plan"});
  return {root,control,records,node};
}
test("native header labels follow open/close and only a browser boolean is persisted",()=>{
  const f=fixture();
  assert.equal(f.root.element.attrs["aria-expanded"],"true");
  assert.equal(f.root.element.hint.textContent,"Fermer le plan");
  f.root.element.open=false;f.root.element.toggle();
  assert.equal(f.root.element.attrs["aria-label"],"Ouvrir le plan");
  assert.equal(f.records.get("warboost:upgrade-plan-open"),"false");
  assert.equal(f.records.size,1);
  f.root.element.open=true;f.root.element.toggle();
  assert.equal(f.root.element.attrs["aria-expanded"],"true");
});
test("closed preference survives reload, remount, rerender and squad changes without opening or losing the body",()=>{
  const f=fixture("false");
  assert.equal(f.root.element.open,false);
  f.control.refresh();assert.equal(f.root.element.open,false);
  f.root.element=f.node();f.control.refresh();
  assert.equal(f.root.element.open,false);
  const restored=fixture(f.records.get("warboost:upgrade-plan-open"));
  assert.equal(restored.root.element.open,false);
  // Content/squad replacement does not replace or auto-open the details element.
  restored.root.element.squad=2;restored.control.refresh();
  assert.equal(restored.root.element.open,false);
});
test("a completed saved analysis opens once, then manual closure survives every ordinary refresh",()=>{
  const f=fixture("false");
  f.control.refresh();assert.equal(f.root.element.open,false,"loading/render must not change preference");
  f.control.openResult();
  assert.equal(f.root.element.open,true);
  assert.equal(f.records.get("warboost:upgrade-plan-open"),"true");
  f.root.element.open=false;f.root.element.toggle();f.control.refresh();
  assert.equal(f.root.element.open,false);
});
test("remount captures a native close before its queued toggle event; disabled storage still works",()=>{
  const f=fixture();f.root.element.open=false;
  f.root.element=f.node();f.control.refresh();
  assert.equal(f.root.element.open,false);
  const blocked=fixture(null,true);blocked.root.element.open=false;blocked.root.element.toggle();
  blocked.root.element=blocked.node();blocked.control.refresh();
  assert.equal(blocked.root.element.open,false);
  blocked.control.openResult();assert.equal(blocked.root.element.open,true);
});
test("FR/EN/ES/DE expose native action labels without English fallback",()=>{
  assert.equal(translator("fr")("upgrade_plan_open"),"Ouvrir le plan");
  assert.equal(translator("fr")("upgrade_plan_close"),"Fermer le plan");
  assert.equal(translator("en-GB")("upgrade_plan_open"),"Open plan");
  assert.equal(translator("en-GB")("upgrade_plan_close"),"Close plan");
  for(const lang of ["es","de"])for(const key of ["upgrade_plan_open","upgrade_plan_close"]){
    assert.notEqual(translator(lang)(key),key);
    assert.notEqual(translator(lang)(key),translator("en-GB")(key));
  }
});
test("the full header stays outside the single collapsible body and only a successfully saved plan auto-opens",()=>{
  const index=readFileSync(new URL("../index.html",import.meta.url),"utf8");
  const fragment=index.slice(index.indexOf('<details id="playerUpgradePlan"'),index.indexOf('<section id="proPriorityPanel"'));
  const summaryEnd=fragment.indexOf("</summary>");
  for(const id of ["playerUpgradePlanTitle","playerUpgradePlanStatus","playerUpgradePlanToggleLabel"])
    assert.ok(fragment.indexOf(`id="${id}"`)<summaryEnd);
  for(const id of ["playerUpgradePlanContent","playerUpgradeReminder"])
    assert.ok(fragment.indexOf(`id="${id}"`)>fragment.indexOf('id="playerUpgradePlanBody"'));
  assert.equal((fragment.match(/<details\b/g)||[]).length,1);
  const app=readFileSync(new URL("../app.js",import.meta.url),"utf8");
  assert.match(app,/if\(writePlayerUpgradePlan\(localStorage,owner,selected,plan\)\)playerUpgradeDisclosure\.openResult\(\)/);
  assert.equal((app.match(/playerUpgradeDisclosure\.openResult\(\)/g)||[]).length,1);
  assert.match(app,/playerUpgradeDisclosure\.refresh\(/);
  assert.match(app,/t\("upgrade_plan_open"\)/);
  const css=readFileSync(new URL("../player-global-diagnostic.css",import.meta.url),"utf8");
  assert.match(css,/min-height:60px/);
  assert.match(css,/\.playerUpgradePlan:not\(\[open\]\)>\.upgradePlanBody\{display:none\}/);
});

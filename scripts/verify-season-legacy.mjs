import assert from "node:assert/strict";
import fs from "node:fs";
import {buildSeasonManualGuidance} from "../lib/season-manual-guidance.js";
import {legacySeasonReference} from "../lib/season-legacy-reference.js";
import {SEASON_MANUAL_LOCALES} from "../lib/season-manual-copy.js";
const now=Date.now(),date=new Date(now).toISOString();
let checks=0;
const test=(name,fn)=>{fn();checks++;console.log("PASS",name)};
const chains=["Protein Farms","Titanium Alloy Factory","Blessing Fountain","Quartz Workshop","Coffee Factories","Spore Factory"];
for(const locale of SEASON_MANUAL_LOCALES)for(let number=1;number<=6;number++){
  test(locale+" S"+number+" active and reference boundaries",()=>{
    const active=buildSeasonManualGuidance({number,lifecycle:"active",lifecycle_source:"manual",updated_at:date,day:0,resistance:0},locale,{now});
    assert.equal(active.status,"active");assert.equal(active.season_number,number);assert.equal(active.values.day,0);assert.equal(active.values.resistance,0);
    assert.equal(new Set(active.priorities).size,3);
    assert.equal(new Set(Object.values(active.topics)).size,7);
    assert.equal(new Set(active.avoid).size,3);assert.ok(active.sources.length>=2);
    assert.ok(Object.values(active.topics).every(s=>!/[{][abcdr][}]/.test(s)));
    if(locale!=="fr")assert.ok(active.topics.resources.includes(chains[number-1]));
    for(const phase of ["preseason","ended","interseason","unknown","active"]){
      const recorded=buildSeasonManualGuidance({number,lifecycle:phase,lifecycle_source:"manual",updated_at:phase==="active"?new Date(now-73*3600000).toISOString():date,day:19,resistance:100},locale,{now});
      assert.equal(recorded.personalized,false);assert.equal(recorded.values.day,null);assert.equal(recorded.values.resistance,null);
      assert.ok(Object.values(recorded.topics).every(s=>s.startsWith(legacySeasonReference(number,locale).reference)));
      assert.notEqual(recorded.status,"active");
    }
  });
}
test("French S4 electricity and resources distinct from S3 and S7",()=>{
  const m=buildSeasonManualGuidance({number:4,lifecycle:"active",lifecycle_source:"manual",updated_at:date},"fr",{now});
  assert.match(m.topics.resources,/Pierre.*quartz.*Quartz.*optoélectronique/);
  assert.match(m.topics.worms,/phare.*éclairage.*Magatama.*cuivre/i);
  assert.doesNotMatch(Object.values(m.topics).join(" "),/mithril|vers des sables|protecteurs du désert|Orgrain/i);
  assert.equal(m.topic_labels.worms,"Mécaniques de saison");
});
test("Unknown and future seasons keep generic fallback",()=>{
  for(const number of [null,8,10]){const m=buildSeasonManualGuidance({number,lifecycle:"active",updated_at:date,lifecycle_source:"manual"},"fr",{now});assert.equal(m.personalized,false);assert.equal(m.sources,undefined);assert.equal(new Set(Object.values(m.topics)).size,1);}
});
test("S7 remains specific and keeps previous protections",()=>{
 const m=buildSeasonManualGuidance({number:7,lifecycle:"active",lifecycle_source:"manual",updated_at:date},"fr",{now});
 assert.match(m.topics.worms,/vers géants.*mines/);assert.match(m.topics.boosts,/Miaou-lodie/);assert.match(m.topics.resources,/eau sacrée/i);
});
test("UI switches labels, preserves confirmed advice and cached modules",()=>{
 const app=fs.readFileSync("app.js","utf8"),sw=fs.readFileSync("sw.js","utf8");
 assert.match(app,/labels\?\.\[key\]\|\|t\(i18nKey\)/);assert.match(app,/if\(!model.personalized\)return/);assert.match(app,/key!==seasonAdviceContextKey\(\)\|\|seasonManualDirty/);assert.match(sw,/season-legacy-reference\.js/);
});
console.log("Legacy seasons: "+checks+" checks passed.");

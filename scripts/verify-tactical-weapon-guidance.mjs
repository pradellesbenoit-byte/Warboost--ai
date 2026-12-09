import test from "node:test";
import assert from "node:assert/strict";
import {buildTacticalWeaponGuidance} from "../lib/tactical-weapon-guidance.js";
import {buildTechnologyAdvice} from "../lib/technology-advisor.js";
import {normalizeState} from "../lib/normalize.js";
import {translator} from "../i18n.js";

const NOW=new Date("2026-11-28T12:00:00.000Z");
const RECENT="2026-11-27T12:00:00.000Z";
const OLD="2026-10-01T12:00:00.000Z";
const specialization=(key,percent,updatedAt=RECENT,extra={})=>({
  name:{
    tank_specialization:"Tank Specialization",
    aircraft_specialization:"Aircraft Specialization",
    missile_specialization:"Missile Specialization"
  }[key],
  state:"percent",percent,updated_at:updatedAt,...extra
});
const specs=(tank,aircraft,missile,updatedAt=RECENT)=>({
  tank_specialization:specialization("tank_specialization",tank,updatedAt),
  aircraft_specialization:specialization("aircraft_specialization",aircraft,updatedAt),
  missile_specialization:specialization("missile_specialization",missile,updatedAt)
});
const state=(branches={},techCenterLevel=null,extra={})=>({
  player:{hq_level:35},
  technology:{
    branches,
    ...(techCenterLevel===null?{}:{
      tech_center_level:techCenterLevel,
      tech_center_level_confirmed:true,
      tech_center_level_confirmed_at:RECENT
    })
  },
  ...extra
});
const guidance=(value)=>buildTacticalWeaponGuidance(value,{mainType:"tank",now:NOW});

test("confirmed specialization total includes a real zero and gates 179% below the threshold",()=>{
  const result=guidance(state(specs(100,79,0),33));
  assert.equal(result.total,179);
  assert.equal(result.gap_to_180,1);
  assert.equal(result.stage_key,"tactical_weapon_guidance_below_180");
});

test("180% enters the conditional first-node range without changing main/secondary priority ranking",()=>{
  const branches={development:{name:"Development",state:"percent",percent:20,updated_at:RECENT}};
  Object.assign(branches,specs(100,80,0));
  const before=buildTechnologyAdvice(state(branches),{mainType:"tank",locale:"en",now:NOW});
  const withCenter=buildTechnologyAdvice(state(branches,33),{mainType:"tank",locale:"en",now:NOW});
  assert.equal(withCenter.tactical_weapon_guidance.total,180);
  assert.equal(withCenter.tactical_weapon_guidance.stage_key,"tactical_weapon_guidance_180_299");
  assert.deepEqual(
    {main:withCenter.main?.key,next:withCenter.next.map(row=>row.key)},
    {main:before.main?.key,next:before.next.map(row=>row.key)},
    "conditional guidance must not reorder technology priorities"
  );
});

test("100 + 91 + 4 is summed as 195 without selecting the lowest branch arbitrarily",()=>{
  const result=guidance(state(specs(100,91,4)));
  assert.equal(result.total,195);
  assert.equal(result.main_type,"tank");
  assert.equal(result.recommended_specialization,undefined);
  assert.equal(result.stage_key,"tactical_weapon_guidance_180_299");
});

test("299% stays below Phase III and 300% only makes some Phase III nodes conditionally possible",()=>{
  const at299=guidance(state(specs(100,99,100),34));
  const at300=guidance(state(specs(100,100,100),35));
  assert.equal(at299.stage_key,"tactical_weapon_guidance_180_299");
  assert.equal(at300.total,300);
  assert.equal(at300.stage_key,"tactical_weapon_guidance_300_plus");
});

test("Tech Center level 32 blocks the path; HQ level never substitutes for it",()=>{
  const at32=guidance(state(specs(100,100,100),32));
  const unknown=guidance(state(specs(100,100,100)));
  assert.equal(at32.stage_key,"tactical_weapon_guidance_center_below_33");
  assert.equal(unknown.tech_center_level,null);
  assert.equal(unknown.stage_key,"tactical_weapon_guidance_300_plus");
});

test("the current saved profile does not invent or persist an uncollected Tech Center level",()=>{
  const source=state(specs(100,91,4),33);
  const normalized=normalizeState(source);
  assert.equal(normalized.technology.tech_center_level,undefined);
  const result=guidance(normalized);
  assert.equal(result.total,195);
  assert.equal(result.tech_center_level,null);
  assert.equal(result.tech_center_level_known,false);
});

test("Tech Center 33 and 34/35 requirements remain separate from the specialization thresholds",()=>{
  const at33=guidance(state(specs(100,80,0),33));
  const at34=guidance(state(specs(100,100,100),34));
  const at35=guidance(state(specs(100,100,100),35));
  assert.equal(at33.stage_key,"tactical_weapon_guidance_180_299");
  assert.equal(at34.stage_key,"tactical_weapon_guidance_300_plus");
  assert.equal(at35.stage_key,"tactical_weapon_guidance_300_plus");
});

test("missing, locked, stale, pending and unconfirmed specialization values do not become zero",()=>{
  const missing=guidance(state({tank_specialization:specialization("tank_specialization",0)}));
  const locked=guidance(state({
    ...specs(0,100,80),
    missile_specialization:{name:"Missile Specialization",state:"locked",updated_at:RECENT}
  }));
  const stale=guidance(state(specs(100,80,0,OLD)));
  const pending=guidance(state({
    ...specs(100,80,0),
    missile_specialization:specialization("missile_specialization",0,RECENT,{needs_confirmation:true})
  }));
  const mismatched=guidance(state({
    ...specs(100,80,0),
    tank_specialization:{name:"Development",state:"percent",percent:100,updated_at:RECENT}
  }));
  assert.equal(missing.total,null);
  assert.equal(missing.confirmed_specialization_count,1);
  assert.equal(locked.total,null);
  assert.equal(stale.total,null);
  assert.equal(pending.total,null);
  assert.equal(mismatched.total,null);
  assert.equal(guidance(state(specs(100,80,0),null,{technology:{...state(specs(100,80,0)).technology,review_state:"pending"}})).total,null);
});

test("guidance is read-only and returns no player identity",()=>{
  const value=state(specs(100,91,4));
  value.player.name="Private nickname";
  value.player_id="private-player-id";
  const before=JSON.parse(JSON.stringify(value));
  const result=guidance(value);
  assert.deepEqual(value,before);
  assert.equal(JSON.stringify(result).includes("Private nickname"),false);
  assert.equal(JSON.stringify(result).includes("private-player-id"),false);
});

test("global Tactical Weapon completion and QG35 do not reveal the next node or a Tech Center level",()=>{
  const value=state({tactical_weapon:{name:"Tactical Weapon",state:"percent",percent:0,updated_at:RECENT}});
  value.technology.tactical_weapon_pct=0;
  const result=guidance(value);
  assert.equal(result.total,null);
  assert.equal(result.tech_center_level,null);
  assert.equal(result.stage_key,"tactical_weapon_guidance_data_unknown");
});

test("FR and EN copy is translated; other selected locales safely fall back to English",()=>{
  const fr=translator("fr"),en=translator("en-GB"),es=translator("es");
  assert.match(fr("tactical_weapon_guidance_title"),/Arme Tactique/);
  assert.match(fr("tactical_weapon_guidance_center_unknown"),/niveau du QG/);
  assert.match(en("tactical_weapon_guidance_title"),/Tactical Weapon/);
  assert.match(es("tactical_weapon_guidance_title"),/Tactical Weapon/);
  assert.notEqual(es("tactical_weapon_guidance_title"),"tactical_weapon_guidance_title");
});

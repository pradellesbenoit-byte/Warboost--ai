import assert from "node:assert/strict";
import test from "node:test";
import {LANGUAGES,translationCatalogue,translationEntry,translator,localeFor,dirFor} from "../i18n.js";
import {SUPPORTED_ADVICE_LOCALES,adviceLanguage,adviceLanguageCopy} from "../lib/advice-language.js";
import {gearRepairPreviewCopy} from "../lib/gear-repair-preview-copy.js";
import {squadComparisonCopy} from "../lib/squad-comparison-copy.js";
import {COMPONENT_COPY_INVARIANTS} from "../lib/component-copy-locale.js";
import {createPlayerAdviceCopy} from "../lib/player-advice-copy.js";
import {createLocalizedMessages,verifyLocalizedManifest} from "../lib/localized-message.js";
import {PLAYER_ADVICE_COPY_EN} from "../lib/player-advice-copy-base.js";
import {PLAYER_ADVICE_CORE_TRANSLATIONS} from "../lib/player-advice-core-translations.js";

// These are catalogue/message-context tests, NOT a connected-game journey or
// certification of native-speaker quality. The release inventory says so too.
const locales=LANGUAGES.map(([code])=>code).filter(code=>code!=="auto");
const baseline=translationCatalogue("en-GB");
const placeholders=value=>[...value.matchAll(/\{[a-zA-Z_][a-zA-Z0-9_]*\}/g)].map(row=>row[0]).sort();

test("all 23 exact selectable variants, including separate English regions",()=>{
  assert.equal(locales.length,23);assert.deepEqual(SUPPORTED_ADVICE_LOCALES,locales);
  for(const code of locales)assert.equal(adviceLanguage(code),code);
  assert.notEqual(adviceLanguage("en-GB"),adviceLanguage("en-US"));
  assert.equal(adviceLanguage("not-a-language"),null);
  assert.equal(dirFor("ar"),"rtl");
});
for(const code of locales){
  test(`${code}: every catalogue key has explicit coverage and matching parameters`,()=>{
    const catalogue=translationCatalogue(code);
    for(const [key,source]of Object.entries(baseline)){
      const entry=translationEntry(code,key);
      assert.equal(entry.status,"localized",`${code}:${key}`);
      assert.equal(typeof catalogue[key],"string",`${code}:${key}`);
      assert.deepEqual(placeholders(catalogue[key]),placeholders(source),`${code}:${key}`);
      if(!code.startsWith("en")&&catalogue[key]===source)assert.equal(entry.invariant,true,`${code}:${key}`);
    }
    const missing=translator(code)("__missing_ui_key__");
    assert.notEqual(missing,"__missing_ui_key__");
    assert.notEqual(translationEntry(code,"__missing_ui_key__").status,"localized");
    assert.equal(typeof new Intl.NumberFormat(localeFor(code)).format(518669/100000),"string");
  });
  test(`${code}: player-copy contexts preserve facts and prove every rendered message`,()=>{
    const fixture={owner:"synthetic-owner",squad:2,heroes:["Lucius","Skyler"],exclusive:7,target:10,gap:3};
    const original=structuredClone(fixture),copy=createPlayerAdviceCopy(code,{heroNames:fixture.heroes});
    const hold=copy.focusHold(copy.squadName(2));
    const value=copy.localization.annotate({
      summary:copy.mainDetail(copy.squadName(1),"31.44 M",hold),
      priorities:[
        {title:copy.titles.exclusive,action:copy.actionExclusive("Lucius"),
          why:copy.exclusive("Lucius",3,10),current_label:"EX7",next_target:"EX10"},
        {title:copy.titles.stars,action:copy.actionStars("Skyler"),why:copy.stars("Skyler",1)}
      ],
      note:copy.drone(150,"12.34 M"),
      message:copy.scanMissing([copy.squadName(3),copy.squadName(4)])
    });
    assert.equal(value.text_locale,code);
    assert.equal(verifyLocalizedManifest(value,code),true);
    assert.equal(verifyLocalizedManifest({...value,summary:"UNTRANSLATED ENGLISH SENTENCE"},code),false);
    assert.equal(verifyLocalizedManifest({...value,text_locale:code==="ja"?"fr":"ja"},code),false);
    assert.deepEqual(fixture,original);
    assert.ok(value.priorities[0].action.includes("Lucius"));
    assert.ok(value.priorities[1].action.includes("Skyler"));
    for(const key of Object.keys(PLAYER_ADVICE_COPY_EN))assert.equal(typeof PLAYER_ADVICE_CORE_TRANSLATIONS[code][key],"string");
  });
}
test("untyped human-language parameters and fabricated provenance are rejected",()=>{
  const messages=createLocalizedMessages("ja",{allowedNames:["Lucius"]});
  assert.throws(()=>messages.text("advice_core_main",{squad:"Squad in an old language",power:31}),/untyped_message_text/);
  assert.throws(()=>messages.text("__absent_translation__"),/translation_unavailable/);
  assert.throws(()=>messages.annotate({title:"English without any message record"}),/untyped_message_text/);
  const title=messages.text("upgrade_plan_title"),value=messages.annotate({title});
  value.text_manifest.entries[0].text="Forged translation";
  assert.equal(verifyLocalizedManifest(value,"ja"),false);
  assert.equal(verifyLocalizedManifest(value,"fr"),false);
});
test("exact native compositions accept currencies but never foreign prose",()=>{
  const messages=createLocalizedMessages("ja",{allowedNames:["Lucius"]});
  const title=messages.join([messages.text("upgrade_plan_title"),"Lucius"]," · ");
  assert.equal(messages.nativeText(title),title);
  assert.equal(messages.nativeText(`${title} THIS_IS_NOT_A_TRANSLATED_MESSAGE`),null);
  assert.equal(messages.nativeText("9 EUR"),"9 EUR");
  assert.equal(messages.nativeText("EUR BUY NOW"),null);
});
test("nested native manifests retain independent proofs and reject another locale",()=>{
  const childMessages=createLocalizedMessages("ja",{allowedNames:["Lucius"]});
  const child=childMessages.annotate({
    title:childMessages.join([childMessages.text("upgrade_plan_title"),"Lucius"]," · ")
  });
  const parent=createLocalizedMessages("ja",{allowedNames:["Lucius"]});
  parent.includeProof(child);
  const value=parent.annotate({global_diagnostic:child});
  assert.equal(verifyLocalizedManifest(value,"ja"),true);
  const forged=structuredClone(value);forged.global_diagnostic.text_locale="fr";
  assert.equal(verifyLocalizedManifest(forged,"ja"),false);
});
test("original citation titles are quotes, not a bypass for an unlocalized action",()=>{
  const messages=createLocalizedMessages("ja");
  const sources=[{kind:"community",url:"https://example.invalid/reference",
    checked_on:"2026-11-01",title:"Original published reference title"}];
  const value=messages.annotate({sources});
  assert.equal(verifyLocalizedManifest(value,"ja"),true);
  assert.throws(()=>messages.annotate({sources:[{...sources[0],action:"UNTRANSLATED_ACTION_TEXT"}]}),/untyped_message_text/);
});
test("event machine actions stay unchanged without exempting visible TOP-3 actions",()=>{
  const messages=createLocalizedMessages("ja");
  const action="concentrate_on_fewer_defendable_objectives";
  const value=messages.annotate({event_strategy:{plan_b:{action}}});
  assert.equal(verifyLocalizedManifest(value,"ja"),true);
  assert.equal(value.event_strategy.plan_b.action,action);
  assert.throws(()=>messages.annotate({priorities:[{action}]}),/untyped_message_text/);
});
test("direct component dictionaries and local-save warnings cover every offered locale",()=>{
  for(const locale of SUPPORTED_ADVICE_LOCALES){
    const code=locale.startsWith("en-")?"en":locale;
    assert.equal(typeof adviceLanguageCopy(locale).saveFailed,"string");
    for(const component of [gearRepairPreviewCopy,squadComparisonCopy]){
      const expected=component("en"),actual=component(code);
      for(const [key,english]of Object.entries(expected)){
        assert.equal(typeof actual[key],"string",`${locale}/${key}: missing component label`);
        if(!locale.startsWith("en")&&actual[key]===english){
          assert.equal(translationEntry(locale,key).invariant===true||
            COMPONENT_COPY_INVARIANTS[code]?.includes(key)===true,true,
            `${locale}/${key}: direct component retained unverified English`);
        }
      }
    }
  }
});

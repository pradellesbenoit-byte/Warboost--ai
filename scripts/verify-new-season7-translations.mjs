import assert from "node:assert/strict";
import {translationEntry,translator} from "../i18n.js";
import {SEASON7_GEAR_KEYS,SEASON7_GEAR_COPY} from "../lib/season7-gear-copy.js";
for(const lang of ["fr","en-GB","en-US",...Object.keys(SEASON7_GEAR_COPY)])for(const key of SEASON7_GEAR_KEYS){const entry=translationEntry(lang,key);assert.equal(entry.status,"localized",`${lang}: ${key}`);assert.ok(entry.text);if(key==="ds_opening_minute")assert.ok(translator(lang)(key,{minute:13}).includes("13"));}
console.log(`PASS ${SEASON7_GEAR_KEYS.length} new text keys across 23 locales`);

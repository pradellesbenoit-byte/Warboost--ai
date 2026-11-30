// Reproducible generation from a reviewed translation draft, never player data.
import {readFile,writeFile} from "node:fs/promises";
import assert from "node:assert/strict";
const input=process.argv[2];
if(!input)throw new Error("Pass the translation draft JSON path");
const draft=JSON.parse(await readFile(input,"utf8"));
const codes=["fr","en-GB","en-US","es","it","de","pt","nl","zh","ja","ru","ar","pl","tr","ko","vi","th","id","uk","ro","el","cs","sv"];
const parameters=value=>[...value.matchAll(/\{[a-zA-Z_][a-zA-Z0-9_]*\}/g)].map(row=>row[0]).sort();
const keys=Object.keys(draft.en).sort(),copy={};
for(const code of codes){
  const row=draft[code.startsWith("en")?"en":code];
  assert.deepEqual(Object.keys(row).sort(),keys,code);
  for(const key of keys){
    assert.equal(typeof row[key],"string",`${code}:${key}`);
    assert.ok(row[key].trim(),`${code}:${key}`);
    assert.deepEqual(parameters(row[key]),parameters(draft.en[key]),`${code}:${key}`);
    assert.ok(!/<\/?(?:script|iframe)|\$\{/i.test(row[key]),`${code}:${key}`);
    assert.ok(!/\[L\d+(?:[-–]\d+)?\]/.test(row[key]),`${code}:${key}: source citation is not UI copy`);
    const numbers=value=>(value.normalize("NFKC").match(/\d+/g)||[]).sort();
    assert.deepEqual(numbers(row[key]),numbers(draft.en[key]),`${code}:${key}: numeric facts changed`);
  }
  copy[code]=row;
}
await writeFile("lib/public-ui-copy-data.js",`// Generated UI messages. No gameplay values, permissions or player records.\nexport const PUBLIC_UI_COPY_DATA=${JSON.stringify(copy,null,2)};\n`);
console.log(`Generated ${keys.length} public UI messages in ${codes.length} selectable locales.`);

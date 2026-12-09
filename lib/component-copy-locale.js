import {INTERNATIONAL_COPY} from "./international-copy.js";
// Actual native cognates in the component-only dictionaries, not a general
// exemption for untranslated English words.
export const COMPONENT_COPY_INVARIANTS=Object.freeze({
  fr:["gear_repair_state_absent","gear_repair_rarity_orange"],
  de:["gear_repair_rarity_orange","gear_repair_rarity_gold"],
  id:["gear_repair_level"],ro:["gear_repair_state_absent"],
  sv:["gear_repair_rarity_orange"]
});

// Component dictionaries are also consumed directly, outside the main
// translator. Apply the same native supplements there without importing i18n
// back into its own initialization graph.
export function componentCopyLocale(locale,copy){
  const code=String(locale||"en").replace(/_/g,"-").toLowerCase().split("-")[0];
  const supplement=INTERNATIONAL_COPY[code]||{};
  return Object.fromEntries(Object.entries(copy).map(([key,value])=>[
    key,Object.hasOwn(supplement,key)?supplement[key]:value
  ]));
}

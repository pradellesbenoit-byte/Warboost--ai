import {API_COPY_SOURCE} from "./api-copy-source.js";
import fr,{invariants as frInvariant} from "./locales/api-copy-fr.js";
import es,{invariants as esInvariant} from "./locales/api-copy-es.js";
import it,{invariants as itInvariant} from "./locales/api-copy-it.js";
import de,{invariants as deInvariant} from "./locales/api-copy-de.js";
import pt,{invariants as ptInvariant} from "./locales/api-copy-pt.js";
import nl,{invariants as nlInvariant} from "./locales/api-copy-nl.js";
import zh,{invariants as zhInvariant} from "./locales/api-copy-zh.js";
import ja,{invariants as jaInvariant} from "./locales/api-copy-ja.js";
import ru,{invariants as ruInvariant} from "./locales/api-copy-ru.js";
import ar,{invariants as arInvariant} from "./locales/api-copy-ar.js";
import pl,{invariants as plInvariant} from "./locales/api-copy-pl.js";
import tr,{invariants as trInvariant} from "./locales/api-copy-tr.js";
import ko,{invariants as koInvariant} from "./locales/api-copy-ko.js";
import vi,{invariants as viInvariant} from "./locales/api-copy-vi.js";
import th,{invariants as thInvariant} from "./locales/api-copy-th.js";
import id,{invariants as idInvariant} from "./locales/api-copy-id.js";
import uk,{invariants as ukInvariant} from "./locales/api-copy-uk.js";
import ro,{invariants as roInvariant} from "./locales/api-copy-ro.js";
import el,{invariants as elInvariant} from "./locales/api-copy-el.js";
import cs,{invariants as csInvariant} from "./locales/api-copy-cs.js";
import sv,{invariants as svInvariant} from "./locales/api-copy-sv.js";

const english=Object.freeze(Object.fromEntries(Object.entries(API_COPY_SOURCE)
  .map(([key,value])=>[key,value.english])));
export const API_COPY_TRANSLATIONS=Object.freeze({
  fr,"en-GB":english,"en-US":english,es,it,de,pt,nl,zh,ja,ru,ar,pl,tr,ko,vi,th,id,uk,ro,el,cs,sv
});
const technicalKeys=Object.entries(english).filter(([,text])=>
  /^(?:EX|HQ|QG|VIP|UR|SSR|SR|\{[A-Za-z_][A-Za-z0-9_]*\}|[\s.,·%→/()])+$/.test(text))
  .map(([key])=>key);
const declared={fr:frInvariant,es:esInvariant,it:itInvariant,de:deInvariant,pt:ptInvariant,
  nl:nlInvariant,zh:zhInvariant,ja:jaInvariant,ru:ruInvariant,ar:arInvariant,pl:plInvariant,
  tr:trInvariant,ko:koInvariant,vi:viInvariant,th:thInvariant,id:idInvariant,uk:ukInvariant,
  ro:roInvariant,el:elInvariant,cs:csInvariant,sv:svInvariant};
// Explicit native cognates, not a blanket permission to retain English labels.
const cognates={
  fr:["api_copy_shop_safety_text_dronetarget_when_false_ca5929f52e",
    "api_copy_shop_stores_vipalliance_45e9d1aa47","api_copy_currency_labels_coupons_3a4485fd28",
    "api_copy_global_diagnostic_ui_impact_d1f23f0d13","api_copy_diagnostic_shop_ui_source_0e570ca6fa",
     "api_copy_advice_ui_extra_option_ca7387bb97",
     "api_copy_api_inline_site_49_b3aeeb32a0","api_copy_api_inline_site_54_54be5f95d1"],
   de:["api_copy_advice_ui_extra_option_ca7387bb97",
     "api_copy_api_inline_site_49_b3aeeb32a0","api_copy_api_inline_site_53_9e217716c4"],
  it:["api_copy_shop_safety_text_dronetarget_when_false_ca5929f52e"],
   pt:["api_copy_shop_safety_text_dronetarget_when_false_ca5929f52e",
     "api_copy_api_supplement_site_12_hospital_97e9623661"],
   es:["api_copy_api_supplement_site_12_hospital_97e9623661"],
  nl:["api_copy_shop_safety_text_dronetarget_when_false_ca5929f52e",
     "api_copy_currency_labels_coupons_3a4485fd28","api_copy_global_diagnostic_ui_impact_d1f23f0d13",
     "api_copy_api_inline_site_53_9e217716c4"],
  vi:["api_copy_shop_safety_text_dronetarget_when_false_ca5929f52e"],
  id:["api_copy_shop_text_target_978354db0c","api_copy_shop_safety_text_dronetarget_when_false_ca5929f52e"],
  ro:["api_copy_global_diagnostic_ui_impact_d1f23f0d13"],
   cs:["api_copy_shop_evidence_text_relevance_4bf20b2377","api_copy_api_inline_site_53_9e217716c4"],
   pl:["api_copy_api_inline_site_53_9e217716c4"],
   sv:["api_copy_api_inline_site_49_b3aeeb32a0","api_copy_api_inline_site_53_9e217716c4"]
};
export const API_COPY_INVARIANTS=Object.freeze(Object.fromEntries(Object.entries(declared)
  .map(([locale,keys])=>[locale,Object.freeze([...new Set([...keys,...technicalKeys,...(cognates[locale]||[])])])])
));

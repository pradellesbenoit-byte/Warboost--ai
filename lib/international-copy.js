import fr,{invariants as frInvariants} from "./locales/international-fr.js";
import es,{invariants as esInvariants} from "./locales/international-es.js";
import ja,{invariants as jaInvariants} from "./locales/international-ja.js";
import ar,{invariants as arInvariants} from "./locales/international-ar.js";
import it,{invariants as itInvariants} from "./locales/international-it.js";
import de,{invariants as deInvariants} from "./locales/international-de.js";
import pt,{invariants as ptInvariants} from "./locales/international-pt.js";
import nl,{invariants as nlInvariants} from "./locales/international-nl.js";
import zh,{invariants as zhInvariants} from "./locales/international-zh.js";
import ru,{invariants as ruInvariants} from "./locales/international-ru.js";
import pl,{invariants as plInvariants} from "./locales/international-pl.js";
import tr,{invariants as trInvariants} from "./locales/international-tr.js";
import ko,{invariants as koInvariants} from "./locales/international-ko.js";
import vi,{invariants as viInvariants} from "./locales/international-vi.js";
import th,{invariants as thInvariants} from "./locales/international-th.js";
import id,{invariants as idInvariants} from "./locales/international-id.js";
import uk,{invariants as ukInvariants} from "./locales/international-uk.js";
import ro,{invariants as roInvariants} from "./locales/international-ro.js";
import el,{invariants as elInvariants} from "./locales/international-el.js";
import cs,{invariants as csInvariants} from "./locales/international-cs.js";
import sv,{invariants as svInvariants} from "./locales/international-sv.js";

// These supplements close specific dictionary omissions. They do not certify
// dynamic engine text or mark an entire language commercially ready.
export const INTERNATIONAL_COPY=Object.freeze({fr,es,ja,ar,it,de,pt,nl,zh,ru,pl,tr,ko,vi,th,id,uk,ro,el,cs,sv});
export const INTERNATIONAL_INVARIANTS=Object.freeze({
  fr:frInvariants,es:esInvariants,ja:jaInvariants,ar:arInvariants,
  it:itInvariants,de:deInvariants,pt:ptInvariants,nl:nlInvariants,
  zh:zhInvariants,ru:ruInvariants,pl:plInvariants,tr:trInvariants,
  ko:koInvariants,vi:viInvariants,th:thInvariants,id:idInvariants,
  uk:ukInvariants,ro:roInvariants,el:elInvariants,cs:csInvariants,sv:svInvariants
});

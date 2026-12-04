// Private server sources, archived through the existing authenticated TEST flow.
// Not a publication of CGV, nor approval to sell in any country.
import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
export const REVIEW_TERMS_VERSION="isolated-commercial-review-2026-12-04-v1";
export async function loadReviewTerms(){
  const files=[
    new URL("../docs/commercial-review/legal/INFORMATIONS_PRECONTRACTUELLES_FR.md",import.meta.url),
    new URL("../docs/commercial-review/legal/CGV_FR.md",import.meta.url),
    new URL("../docs/commercial-review/legal/MENTIONS_LEGALES_FR.md",import.meta.url),
    new URL("../docs/commercial-review/legal/CONFIDENTIALITE_FR.md",import.meta.url),
    new URL("../docs/commercial-review/legal/GARANTIES_RETRACTATION_RESILIATION_FR.md",import.meta.url)
  ];
  const content="NON CONTRACTUEL / TEST — DOCUMENT DE REVUE, NON APPROUVÉ.\n"+
    "Version "+REVIEW_TERMS_VERSION+". L'acceptation ne déclenche ni vente, ni débit, ni envoi réel.\n"+
    "Les renseignements acquis ne sont pas redemandés. Les références privées ne sont pas reproduites.\n"+
    "Les réserves ci-dessous sont volontaires : aucun de ces projets n'est une CGV commerciale définitive.\n\n"+
    (await Promise.all(files.map(file=>readFile(file,"utf8")))).join("\n\n---\n\n");
  return Object.freeze({version:REVIEW_TERMS_VERSION,locale:"fr",approved_test:true,
    content,sha256:createHash("sha256").update(content,"utf8").digest("hex")});
}

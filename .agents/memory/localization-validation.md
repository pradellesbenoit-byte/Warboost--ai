---
name: Localization validation
description: Why dictionary coverage alone is insufficient and how to protect gameplay data during localization.
---

Use explicit UI translation keys, never broad automatic substitutions over rendered user or gameplay data.

**Why:** Player nicknames, canonical heroes, grades, stored numbers and identifiers can match ordinary UI words; translation must not change them.

**How to apply:** Protect placeholders, tags, URLs, numbers and canonical identifiers; keep language work separate from profile persistence and recognition.

Dictionary presence is not proof that every screen or AI message is localized.

**Why:** Browser checks found untagged public navigation labels, and an older translation table could override newer localized values with English.

**How to apply:** Verify the actual translator resolves each supplied locale entry and inspect every visible paragraph, heading and fallback. A single Japanese substring does not prove the rest of a screen is Japanese. Distinguish machine-assisted copy from native-speaker review. Record authenticated/mobile/provider coverage separately from isolated tests.

Audit visible text outside the usual paragraph/heading blocks and verify the real public module allowlist.

**Why:** Isolated render tests missed untranslated standalone bold warnings and table cells, and successful web builds did not establish that the preview server served the new entry module.

**How to apply:** Require no unexplained visible source text outside translated blocks. Check actual HTTP/module availability and a representative browser rendering; dictionary completeness or a simulated DOM alone cannot catch these omissions.

Treat player-advice language support as an end-to-end contract, not a list of languages understood by the core engine.

**Why:** A partially Japanese engine combined with English diagnostic/shop/HQ wrappers produced mixed-language plans. The user explicitly rejected limiting PRO to French/English: WarBoost targets international commercialization in every language offered by its selector.

**How to apply:** Translate the entire selected-language path, including generated advice, rather than imposing French/English or silently falling back to English. Preserve the exact offered locale codes, including both English variants. Track and report omissions honestly; dictionary presence alone never establishes commercial readiness. Freeze the request language, reject obsolete-language results, and preserve old snapshots rather than translating saved gameplay advice in place. Switching language must not trigger scans or duplicate requests.

Validate generated translation matrices exhaustively before using them.

**Why:** Well-formed structured output can omit locale/key pairs or retain ordinary English labels, and an automatic reviewer can wrongly treat a generic label as a proper name.

**How to apply:** Require every expected locale/key exactly once, compare placeholders and facts, and explicitly review unchanged English. Preserve legitimate native cognates and standard units, but do not whitelist generic untranslated labels as game brands. Per-message provenance is a technical check, not a certificate of idiomatic language.

Keep protocol confirmation words literal and legal translations explicitly informative.

**Why:** A deletion instruction must name the exact case-sensitive server token, not a translated verb. The user requires the original French legal text to remain authoritative and does not accept unqualified translations presented as certified.

**How to apply:** Validate protocol tokens independently of natural-language text, preserve links and legal factual qualifications, retain an explicit original-language view, and require qualified review before claiming commercial legal readiness.

Distinguish closed machine metadata from advice prose when checking response language.

**Why:** An event assignment's reason can be a non-rendered machine identifier. Treating it as prose rejects valid analyses, but broadly exempting reason fields would let untranslated recommendations through.

**How to apply:** Exempt only enumerated values at exact schema paths, and test that those same values remain rejected in human advice fields. Preserve the identifiers and their native presentation mappings.

Do not add a server endpoint solely for translation.

**Why:** The user reports that the existing Vercel project has reached its function limit and that unpublished dashboard changes must remain unpublished.

**How to apply:** Reuse existing routes and shared dictionaries. Keep server-only translation utilities outside routing directories, and do not push or deploy in a way that could publish the held-back dashboard.

A push to the commercial branch needs a confirmed automatic-deployment safeguard when publication is forbidden.

**Why:** Git-linked Vercel deployments can start on a push; a commit-message skip tag alone is not a documented default safeguard.

**How to apply:** Preserve both Git histories, but obtain confirmation that automatic deployment is disabled or permission for a branch-specific repository configuration guard before pushing. Do not change Vercel settings or rely on a function-limit failure as protection.

Exercise the complete advice handler and retain provenance through rendering, not just through generation.

**Why:** Tests with empty knowledge/rules stubs passed while real reference metadata and machine identifiers caused every production locale to be rejected. A separate renderer discarded the manifest before validating it, hiding otherwise valid non-French/non-English results.

**How to apply:** Keep closed machine codes and original reference labels explicitly distinct from translated prose; reject unexpected code values instead of exempting arbitrary text. Replay the complete serialized analysis manifest, including shop/HQ/knowledge, and test the actual renderer with that same proof. Use synthetic authentication and real local reference modules, not customer profiles or live paid calls. Report transport/auth/quota failures separately from language failures.

Vary the gameplay context, not only the requested locale, when validating PRO advice.

**Why:** A uniform aircraft fixture passed every locale while a VS duration built with a literal `h` passed French but failed Japanese/Chinese. Old freshness labels, partial shop fields, top-ranked Drone/equipment and seasonal identities exposed other input-dependent rejections.

**How to apply:** Pair the same varied synthetic inputs across locales through the full handler, rendering and plan storage. Numeric units need replayable localized formatting; original OCR labels stay evidence, not trusted translated prose. Register localized joins explicitly and never rely on a request-local name whitelist that the client cannot replay. A synthetic reproduction is not proof of the exact private account's trigger.

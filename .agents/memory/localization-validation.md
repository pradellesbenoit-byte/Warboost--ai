---
name: Localization validation
description: Why dictionary coverage alone is insufficient and how to protect gameplay data during localization.
---

Use explicit UI translation keys, never broad automatic substitutions over rendered user or gameplay data.

**Why:** Player nicknames, canonical heroes, grades, stored numbers and identifiers can match ordinary UI words; translation must not change them.

**How to apply:** Protect placeholders, tags, URLs, numbers and canonical identifiers; keep language work separate from profile persistence and recognition.

Dictionary presence is not proof that every screen or AI message is localized.

**Why:** Browser checks found untagged public navigation labels, and an older translation table could override newer localized values with English.

**How to apply:** Verify the actual translator resolves each supplied locale entry, inspect real screens, and distinguish machine-assisted copy from native-speaker review. Record authenticated/mobile/provider coverage separately from isolated tests.

Treat player-advice language support as an end-to-end contract, not a list of languages understood by the core engine.

**Why:** A partially Japanese engine combined with English diagnostic/shop/HQ wrappers produced mixed-language plans. The user explicitly rejected limiting PRO to French/English: WarBoost targets international commercialization in every language offered by its selector.

**How to apply:** Translate the entire selected-language path, including generated advice, rather than imposing French/English or silently falling back to English. Preserve the exact offered locale codes, including both English variants. Track and report omissions honestly; dictionary presence alone never establishes commercial readiness. Freeze the request language, reject obsolete-language results, and preserve old snapshots rather than translating saved gameplay advice in place. Switching language must not trigger scans or duplicate requests.

Validate generated translation matrices exhaustively before using them.

**Why:** Well-formed structured output can omit locale/key pairs or retain ordinary English labels, and an automatic reviewer can wrongly treat a generic label as a proper name.

**How to apply:** Require every expected locale/key exactly once, compare placeholders and facts, and explicitly review unchanged English. Preserve legitimate native cognates and standard units, but do not whitelist generic untranslated labels as game brands. Per-message provenance is a technical check, not a certificate of idiomatic language.

Do not add a server endpoint solely for translation.

**Why:** The user reports that the existing Vercel project has reached its function limit and that unpublished dashboard changes must remain unpublished.

**How to apply:** Reuse existing routes and shared dictionaries. Keep server-only translation utilities outside routing directories, and do not push or deploy in a way that could publish the held-back dashboard.

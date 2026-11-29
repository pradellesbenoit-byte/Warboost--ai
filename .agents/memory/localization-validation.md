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

**Why:** A partially Japanese engine combined with English diagnostic/shop/HQ wrappers produced mixed-language plans. A full French/English path is preferable to claiming complete support based on isolated translated components.

**How to apply:** Until an additional language covers the entire path, show an explicit localized availability message and let the player choose a supported language; never silently change their choice or start another analysis. Freeze the request language, reject obsolete-language results, and preserve old snapshots rather than translating saved gameplay advice in place. Switching language must not trigger scans or duplicate requests.

---
name: Public account diagnostics
description: Commercial account UI must not expose internal troubleshooting tools or imply a current successful save from history.
---

The public Account page must not show local/cloud marker details, the read-only cloud verification tool, or support diagnostic codes to ordinary players. A ticket-administration grant is not automatically a grant for account diagnostics. Without a server-verified permission scoped to these tools, hide them for every account in the public page and retain backend/support tooling.

**Why:** The user explicitly requested a commercial-facing account screen without internal troubleshooting panels, while preserving warnings, support access, synchronization and all underlying evidence.

**How to apply:** Remove unauthorized panels from the DOM, gate their UI actions, and never authorize through game ranks, PRO status, URLs, local storage or client identity claims. Keep a simple confirmed/pending/review-needed status and support contact. Only a verified current-session write for the current revision can justify “Save confirmed”; historical receipts alone cannot.

Owner statistics should open inside the retained WarBoost document, not through
a full-page navigation. Its owner grant does not grant account diagnostic access.
Private statistics must be purged on background, session changes and idle
suspension, even when an unrelated draft defers the normal Home return.

**Why:** The owner reported that the separate statistics link returned Home on
Android. The exact phone-specific trigger was not confirmed; the existing
service worker can serve Home after an uncached failed navigation.

**How to apply:** Keep the existing server owner checks on every statistics
request; do not repair this navigation issue by restoring private views at
startup or weakening FreshLaunch, draft protection or service-worker security.

# Return Home after 15 minutes

Base: `3185d4f790233e75c9b03dabf998952a21feb6d0`.
Commercial branch: `warboost-ai-preview-a2353d90-20261125`.

## Cause and scope

The idle deadline already existed. Resume verified the session but never closed
drawers. Startup `markReady` discarded elapsed absence. Operation completion
also counted as new activity. FreshLaunch's pagehide/pageshow cleanup could
discard temporary work independently of the deadline.

The targeted correction keeps the 15-minute duration and existing authenticated
resume. It closes drawers/backdrop through their existing close functions,
closes native subdialogs, clears only ReturnView and resets Home/drawer scroll.
Actual input resets activity; browser focus and operation completion do not.
Simultaneous focus/pageshow/visibility events share one resume.

Active scan/analysis, save, payment, squad review, roster import or support
request defers navigation. When safe, the original elapsed absence still counts.
Unconfirmed captures or edited controls defer profile repaint and navigation:
the existing session is verified, then a localized notice asks the player to
finish or explicitly cancel. No automatic form submission or confirmation is
introduced. Deferred polling checks local readiness, not the network; it stops
while hidden. Closing a panel deliberately uses its existing close semantics.
Draft references stay in memory, not a new persistent or cross-account store.

Definitive session rejection requires the existing sign-in path, even when an
old token is returned with the error. Temporary verification failure retains
credentials and keeps the blocking retry screen; it does not start foreground
refresh loops or label an unchecked token as valid.

## Executed validation

- `npm run test:idle-resume`: **16 scenario groups PASS**. Exact 14/15/20-minute
  boundaries, hidden PWA, multiple return events, persisted startup absence,
  navigation after return, deferred operations/drafts, real app resume function
  with synthetic valid/expired/offline sessions and synthetic DOM.
- `npm run test:fresh-launch`: **11 scenarios PASS**. Existing ReturnView,
  owner-isolated temporary captures, late-result protections, saved profiles
  and new production BFCache policy. The old VM fixture needed its existing
  roster capture map/status helper/key supplied; no roster logic was changed.
- `node scripts/verify-loading-screen.mjs`: **PASS**, including ReturnView and
  private-view restoration gates (aggregate result, no invented count).
- `npm run check`: **PASS**.
- `npm run build:web`: **PASS**, 9 pages and 224 browser modules.
- `npm run test:web-build`: **PASS**.

Synthetic tests exercise the actual resume function but are not a real Android
20-minute background trial. The unauthenticated preview screenshot only shows
the startup screen; the development-only Vercel Insights 404 is unchanged.

## Integrity and limits

No customer account, database write, paid analysis, scan or payment was used.
No AI engine, entitlement, subscription price, backend route or deployment
configuration changed. There are still 12 API entry files and commercial Git
auto-deployment remains disabled.

A fully destroyed browser document cannot retain its in-memory unsaved photos
or form values. This correction prevents idle/BFCache from discarding them in
the retained document; it does not claim OS-kill recovery or introduce durable
storage of private images/passwords. Already saved data survives restart.
Ordinary new-document startup remains Home, not a restored private drawer.

The correction does not itself deploy to warboost.fr.

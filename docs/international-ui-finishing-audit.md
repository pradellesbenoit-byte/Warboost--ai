# International UI finishing: scope and remaining coverage

> Historical audit at the first merge. The subsequent targeted finishing is
> recorded in `international-finishing-final.md`; it supersedes the French-only
> page and thirteen-function findings below, not the end-to-end limitations.

## Delivered locally

The existing translation history and the remote dashboard history were merged
on the commercial branch, without discarding either parent. The five dashboard
files and build-script changes remain identical to the remote versions.

192 presentation messages now cover all 23 selectable variants:
fr, en-GB, en-US, es, it, de, pt, nl, zh, ja, ru, ar, pl, tr, ko, vi, th,
id, uk, ro, el, cs, sv.

The connected surfaces are Desert/Canyon roles, objectives, conditional reserve
orders, fallback messages, scan uncertainty labels, weapon association controls,
event command feedback, AI detail labels, HQ31–35 reference panels, saved-plan
default squad labels, and shop-rule/observed-offer warnings. Observed values,
names, URLs and gameplay identifiers are not translated or overwritten.

Language proof exempts closed non-rendered event reason identifiers only at
their exact assignment paths. The same identifiers in human advice are rejected.
No entitlement, price, resource ranking, scan confirmation or account data changed.

## Verification boundaries

The new international UI suite contains 117 passing synthetic checks across the
23 variants. It invokes actual render functions, actual event planners, scan
description helpers, shop scoring and advice generation, and a DOM-like HQ panel.
It includes native warning/fallback text, placeholders, numeric facts, escaped
player names, unchanged inputs and unchanged cross-language offer scores.

These are not 23 authenticated Android end-to-end certifications. No live account,
checkout, OCR provider, database mutation or deployment was used for this work.
Machine-assisted translations have not received a native-speaker review in every
language. Dictionary coverage is not a claim of full-product readiness.

## Remaining, confirmed limitations

- Static public privacy, security, legal and account-deletion pages are French-only.
  Their legal copy was not rewritten as part of this targeted UI correction.
- Private support-only squad reconciliation explanations still contain FR/EN copy.
  Existing server-granted technical-tool gating is retained; ordinary-player
  account tools do not expose these panels.
- Legacy/free-text game observations and original bibliography titles remain as
  recorded. Unknown multilingual objective objects do not fall back to another
  language: the UI asks for confirmation in the selected language.
- All-language connected login/reconnection, checkout, mobile layout and full
  standalone VS/Season journeys still need explicit end-to-end verification.
- The preserved dashboard increases the local top-level API entry count to 13.
  No paid upgrade or Vercel reconfiguration was performed. Local web-build success
  does not resolve the reported Vercel Hobby function-limit failure.

## No-cost Hobby proposal, not applied

Preserve the analytics implementation as a private module and dispatch it through
an existing privileged endpoint, keeping its independent authenticated owner
check and aggregate-only response. That requires route/auth and packaging tests;
it must not be approximated by hiding its HTML or weakening authorization.
The five remote dashboard files were therefore kept intact in this intervention.

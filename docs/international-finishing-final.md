# Targeted international finishing — 30 November 2026

## Delivered changes

- Four public policy pages have informative machine-assisted translations for
  all 23 offered variants. All 134 visible source blocks are mapped, including
  standalone warnings and table cells; navigation, 7 notices, language selection
  and Arabic direction are handled by the same selected locale.
- The original French document text remains unchanged. An explicit official
  French URL (`?lang=fr&official=1`) bypasses translation. Informative views are
  prominently labelled non-certified and not legally validated. A changed source
  refuses partial translation instead of silently mixing languages.
- 40 private review/deletion labels and messages are localized, including the
  existing account-deletion dialog. The server token `SUPPRIMER`, two-confirmation
  protocol, challenge, account ownership and cleanup logic are unchanged.
  Unknown server/network errors no longer expose untranslated raw messages.
- The analytics implementation was moved byte-for-byte from the API directory
  into a private server module. Existing support dispatch calls its original
  authenticated database-owner check before any aggregate reads. Support email
  privileges, client roles and alliance rank cannot authorize it.
- The dashboard client uses the existing support route. A rewrite retains the
  old analytics URL. There are exactly 12 top-level API handlers, with no new
  function for translation or analytics. The original dashboard/build history
  remains preserved; the client route and browser roots were updated as needed.
- The commercial branch has `git.deploymentEnabled` explicitly set to false in
  vercel.json, following Vercel's documented Git configuration. No deployment
  action, dashboard setting change or paid upgrade is used.

## Verification

- `npm run test:trust-international`: 50 checks passed, 0 failed. Synthetic DOM
  rendering for all four documents and 23 variants, source/link preservation,
  fallback refusal, native deletion clicks/errors, fixed token, preview module
  allowlist, and exhaustive visible-text coverage.
- `npm run test:hobby-analytics`: passed. The moved module is byte-identical to
  its remote original; GET-only dispatch, owner scoping, non-owner/R5 denial,
  expired/missing session, another account, 7/30 days, safe upstream failure,
  anonymized response and the 12-function/deployment guards are checked.
- `npm run test:squad-review-resolution`: 68 passed, 0 failed.
- `npm run test:advice-language`: 9 groups passed.
- `npm run test:account-deletion`: existing handler/local-isolation checks and
  isolated PostgreSQL security/migration tests passed. No customer SQL was run.
- `npm run check`, `npm run build:web`, `npm run test:web-build`: passed.
  Browser output contains 9 pages and 221 modules, not private server sources.

Actual development HTTP requests to both the current and legacy analytics URLs
returned 401/AUTH_REQUIRED without a session. Mobile-sized browser captures of
the Japanese security page and Arabic privacy page confirmed native headings,
standalone warnings, the informative/legal notice, language control and RTL.
Those captures are not authenticated game/account journeys.

Earlier event/shop/HQ international suites were not needlessly repeated. The
existing dashboard implementation and the untouched business calculations,
Stripe flows, entitlements, PRO price and scan engines were not rewritten.

## Remaining limits — not a 23-language commercial certification

- Machine-assisted legal/policy translations require qualified linguistic/legal
  review. The preserved original legal page includes legacy Stripe TEST-only and
  preparatory commercial statements. Those claims were translated faithfully,
  not silently updated to match a commercial release; the publisher must review
  them before commercial publication.
- Full support/admin dashboard interfaces and original analytics definitions
  remain in their existing language. This intervention localizes the identified
  private squad review and deletion messages, not every administrative screen.
- Authenticated Android/iOS, sign-in/reconnection, live AI provider, real checkout
  and every R4/R5/VS/Season journey have not been exercised in all 23 languages.
  Existing synthetic advice/plan language checks are not live-model or native
  linguistic certifications.
- A local count of 12 handlers and successful web packaging are not a Vercel
  deployment test. No Vercel deployment is launched to prove the configuration.
- The Git deployment guard blocks automatic Git-linked builds of this branch;
  manual/CLI deployment by another actor is outside that guard.

Consequently this code is available for review, not declared globally translated
and production-certified.

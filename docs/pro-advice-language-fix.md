# PRO advice language pipeline — targeted verification

Date: 2026-12-01. Base: `9a0d58c1fd9832c18093a2f44bdd10eddce61ef7`.
Branch: `warboost-ai-preview-a2353d90-20261125`.

## Reproduced causes

The complete API handler returned `503 advice_language_unverified` in French,
Japanese and English using synthetic formations and no real account.

The text-manifest builder was receiving:

- Knowledge-engine identifiers in fields named `missing` and `prerequisite`,
  which are reserved for visible localized text.
- Original reference titles, including references without a public URL, in
  `last_war_rules` and knowledge discoveries.

The previous API test stubbed both reference modules with empty objects, so it
could not detect this failure. Separately, `renderProPriority` removed the
manifest before checking priority text: valid Japanese/Chinese responses would
still have been hidden. The client also collapsed HTTP, transport and language
failures into the same language-warning message.

## Scope and safety

- Use explicit metadata fields for closed engine codes and original reference
  titles. Unexpected knowledge codes/prerequisites are rejected, not accepted as
  translated text. Reference-title conversion is restricted to the known static
  rule-provenance paths, not arbitrary advice.
- Knowledge source links keep their original titles as metadata, while the UI
  shows a localized source label. No reference becomes a live offer or verified
  game rule.
- Replay the **entire serialized analysis manifest**, including shop, seven-day
  plan, HQ and knowledge. No language/provenance check was disabled.
- Preserve that proof when rendering the diagnostic.
- Distinguish session, PRO, consent, forbidden, rate-limit, server, timeout,
  network, invalid-response and language failures in all offered locales.
  Do not display raw provider/server messages.
- Keep old snapshots and scan timestamps; successful voluntary regeneration
  archives the previous plan. Failed or obsolete responses produce no plan
  write or automatic retry. Input changes during a request do not trigger a
  second automatic analysis.
- No customer data, real account, Supabase write, scan, Stripe operation,
  external paid AI request or production deployment was used for verification.

## Executed checks

| Command | Final result |
| --- | --- |
| `npm run test:advice-language -- --browser-fixtures` | PASS: 14 groups |
| `npm run test:knowledge-guidance` | PASS: 36 checks |
| `npm run test:international-catalogue` | PASS: 53 tests, 0 failures |
| `npm run test:player-upgrade-plan` | PASS: 11 checks |
| `npm run test:diagnostic-shop` | PASS: aggregate regression script |
| `npm run test:player-purchase-guidance` | PASS: aggregate regression script |
| `npm run check` | PASS, including pre/post hooks |
| `npm run build:web` | PASS: 9 pages, 222 browser modules |
| `npm run test:web-build` | PASS |

The advice suite exercises the **complete handler**, with injected synthetic
authentication but real local rules/knowledge modules and JSON serialization.
It checks HTTP 200 and complete provenance in all 23 locale variants, rendering
in all 23, 12 failure scenarios per locale (276 combinations), all four squad
selections, owner/language changes, duplicate clicks, historical-plan retention,
and refusal of untranslated advice injected into shop/HQ/plan/knowledge.

Locales: `fr`, `en-GB`, `en-US`, `es`, `it`, `de`, `pt`, `nl`, `zh`, `ja`,
`ru`, `ar`, `pl`, `tr`, `ko`, `vi`, `th`, `id`, `uk`, `ro`, `el`, `cs`, `sv`.

Development runs also exposed two incorrect assumptions in the new assertions:
Chinese notices can be four characters, and diagnostic cards use list elements,
not articles. Those assertions were corrected before the final successful run.
Only the affected suites and final check/build were repeated after tightening
the metadata guards. Logs and synthetic browser fixtures are ignored under
`generated-artifacts/advice-language/`.

## Native browser check

One focused browser pass used an isolated iframe at the development origin and
the exact extracted client functions. Storage/authentication/entitlement were
synthetic and private to that frame; 200 payloads came from the complete-handler
fixtures above. No real application account or paid endpoint was called.

- Real clicks in FR, JA, en-GB and ZH: immediate localized pending state, disabled
  buttons, one request under double-click, three rendered priorities, shop and
  same-locale saved plan with a historical archive.
- FR and JA: generic 503, language 503, 401 and timeout had distinct visible
  messages, zero saves/retries, and re-enabled buttons.
- FR→JA while pending: stale response discarded; historical storage unchanged.

The browser found that the cancelled request's French pending notice could stay
visible after switching to Japanese. This was then corrected in the actual
`applyLanguage`: show a localized voluntary-text-refresh instruction, without
starting a request. The final advice suite checks that instruction both before
and after the obsolete response completes. Final check/build/web-build passed
after this correction; the browser pass was not repeated for this simple notice
reset. Its original report/screenshots remain in the ignored artifacts.

## Delivery constraints

The existing commercial branch's `git.deploymentEnabled` remains `false`.
There are still **12** non-underscore API entry files, with no new route.
Billing, scan allowances, account/role authorization and the subscription price
are untouched. GitHub delivery is separate from the user's manual Vercel review.

These results establish this synthetic advice-language path, not native-speaker
certification of every application screen or a real-account production test.

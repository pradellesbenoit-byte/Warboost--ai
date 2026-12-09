# PRO advice — input-dependent language failures

Date: 2026-12-01. Base: `7b54371073a1122df65de13e8a46567b3872317c`.
Branch: `warboost-ai-preview-a2353d90-20261125`.

## Reproduction before the fix

`node scripts/verify-advice-variants.mjs --baseline` loads the committed API
source in memory, without checking out another branch or changing files. It
uses current strict shared validation and a generated VS catch-up scenario:

```text
BASELINE fr: HTTP 200 ok
BASELINE ja: HTTP 503 advice_language_unverified
BASELINE zh: HTTP 503 advice_language_unverified
```

The API builds VS/Season cross-context even for a player-squad request. Its
duration formatter emitted `0h 09`-style strings and passed them as translated
message parameters. The literal `h` was accepted by existing French/English
fragments, not by Japanese/Chinese. Compact score units had the same risk.
Additionally, `Number(null)` produced a spurious zero-duration projection for
an unknown ETA. No actual customer data was used to identify these triggers.

The baseline replay replaces only the API module source; shared modules are
the final checkout. It isolates this old raw-parameter failure, not a complete
historical deployment reconstruction.

## Other reproduced input-dependent failures

- A review context created before the locale scope retained English freshness
  prose; using an old composition could fail even in French.
- An observed shop offer with uncertain currency/price inserted literal
  `monnaie`/`currency` strings into a translated list.
- Seasonal display names were allowed request-locally but absent from replay;
  raw profession codes also entered prose.
- Top-ranked equipment advice had unregistered role-specific text and `Nv.`
  labels. Several languages had no native role-specific copy.
- A top-ranked Drone treated `Drone` as a hero-like title suffix; arbitrary
  component/chip OCR names entered diagnostic prose.
- Awakening current/target labels were literal English strings.
- Some long translated VS concatenations were not registered explicitly,
  making composition reconstruction unreliable in Korean/Turkish/Japanese.

## Targeted corrections

- Replayable numeric duration/compact-score arguments; `Intl` formats their
  units in the requested locale. Null ETA stays unknown.
- Explicit localized message joins, without accepting arbitrary foreign prose.
- Reconstruct freshness text from existing numeric age, not stored prose.
- Existing translation keys for missing shop fields and profession codes.
- Numeric season identities in advice; original labels stay in saved data,
  never become trusted translations. Unknown professions are not guessed.
- Role-specific equipment messages registered with provenance in all 23
  variants; no scoring, cost or bonus changed.
- Localized Awakening labels without changing shards/unlock evidence.
- Drone names remain in diagnostic input evidence; the advice displays
  observed levels with localized labels. Non-hero priorities never get a hero
  suffix in the diagnostic shop.
- One safe server diagnostic per language refusal: only a fixed error code,
  processing family, catalogued key and schema-sanitized field path. No text
  value, player identity, scan, token, error stack or free-form message is logged.

## Final executed checks

| Command | Final result |
| --- | --- |
| `node scripts/verify-advice-variants.mjs --baseline` | Expected FR 200 / JA 503 / ZH 503 reproduced |
| `node scripts/verify-advice-variants.mjs` | **713 PASS, 0 FAIL: 31 variants per locale × 23**, plus 23 expected strict 503 refusals |
| `npm run test:advice-language` | **15 groups PASS**, including 42 varied API→actual client request/save cases and the existing 276 error combinations |
| `npm run test:international-catalogue` | **53 PASS, 0 FAIL** |
| `npm run test:player-upgrade-plan` | **11 checks PASS** |
| `npm run test:diagnostic-shop` | PASS, aggregate script |
| `npm run test:player-purchase-guidance` | PASS, aggregate script |
| `npm run test:knowledge-guidance` | **36 checks PASS** |
| `npm run test:season7-guidance` | **34 checks PASS** |
| `npm run test:technology-center` | **16 PASS, 0 FAIL** |
| `npm run test:qg35-coach` | PASS, aggregate script |
| `node scripts/verify-ai-advice-reliability.mjs` | **37/37 PASS** |
| `npm run check` | PASS |
| `npm run build:web` | PASS: **9 pages, 223 browser modules** |
| `npm run test:web-build` | PASS |

The Technology Center test initially failed an outdated assertion expecting
French/English labels in Spanish. The production display mapping was already
Spanish before this fix; only those two expectations were corrected.
Development failures and assertion refinements are retained in the ignored
logs, not presented as initially passing runs.

Locales, each with 31 complete-handler success cases:
`fr,en-GB,en-US,es,it,de,pt,nl,zh,ja,ru,ar,pl,tr,ko,vi,th,id,uk,ro,el,cs,sv`.

The generated inputs cover HQ30–35, tank/aircraft/missile compositions, fresh
and old observations, missing fields/proofs, partial identity, locked EX,
equipment gaps, Drone components/chips, partial/locked technologies, observed
and unknown shop contents, VS trends/catch-up in both directions, seasonal
contexts, Awakening, one/four squads, an empty fourth squad and another owner's
progression record. Every success is serialized, checked with
`adviceResponseLanguageMatches`, rendered and tested against injected foreign
advice. Unsafe identities still keep their review restrictions.

## Integrity and limits

Authentication/PRO/consent checks remain enabled. No customer account, private
profile, Supabase mutation, scan, Stripe operation or paid AI/provider call was
used. The actual client functions are exercised with synthetic session and
in-memory storage, not a live account or a new native-browser session. Failure,
obsolete locale, duplicate requests, account isolation and exact historical
plan archiving remain covered by the client suite.

The public development preview starts, but its unauthenticated screenshot
shows only the loading screen; it does not verify the signed-in player journey.
The development-only Vercel Insights script returns 404, unchanged by this fix.

No change to the subscription price, entitlement, gameplay calculations,
scan allowances, persistence protocol or deployment configuration.
There are still **12 API entry files**. The commercial branch's
`git.deploymentEnabled` remains `false`; no deployment was requested by this
intervention.

The exact private-account trigger is **not established**. The FR-200/JA-503
failure class is reproduced and fixed across the tested inputs. If a different
real-account value still triggers refusal after the user's manual deployment,
the new value-free diagnostic identifies its family/key/path. These results
are not native-speaker certification of the entire application.

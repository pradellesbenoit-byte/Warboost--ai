---
name: Billing ledger lineage (TEST/LIVE)
description: Production carries an earlier LIVE ledger; PRO entitlement must read both ledgers and verify every row.
---
Production (schema metadata audited read-only, Dec 2026) has the earlier LIVE ledger `warboost_live_subscriptions` / `warboost_live_billing_accounts`, a `warboost_subscriptions` without `livemode`, and lacks `warboost_pro_grants` / `warboost_billing_accounts`. Entitlement reads grants, the current ledger and the earlier LIVE ledger independently; the freshest provider event per subscription wins and each row must pass the exact LIVE price/product/status/period check.

**Why:** A missing grants table used to hide every subscription, so a verified paid LIVE subscriber was FREE. Migration v2_5_33 replaces prod's `warboost_live_*` RPCs with the same signatures, so ledgers must be bridged (additive v2_5_36 copy, never rewrite).

**How to apply:** Never drop or rewrite the earlier ledger. Rehearse v2_5_32→v2_5_36 on a production-shaped schema; function return types in prod are not visible via PostgREST metadata and remain a manual check.

---
name: Managed Payments billing policy
description: New PRO subscriptions use Stripe Managed Payments with no parallel custom charging system.
---

New PRO subscriptions use Stripe Managed Payments hosted Checkout only. Do not create a parallel WarBoost card-on-file, SetupIntent, off-session charge, renewal or customer invoice flow for these subscriptions. Stripe/Link manages the covered transaction taxes, payment methods, invoices, renewals, cancellation and transaction refunds. WarBoost grants access only after a verified paid event and preserves signature validation, idempotency and TEST/LIVE isolation.

**Why:** the user chose Stripe Managed Payments as the merchant-of-record billing path and explicitly prohibited running the custom debit system alongside it.

**How to apply:** keep historical custom-payment records intact but disable new custom charges and card updates. Existing subscriptions are not automatically convertible. Keep LIVE disabled until the final billing country can be restricted to covered markets and WarBoost's own tax/legal obligations are validated. A browser-selected country is only a prefilter.

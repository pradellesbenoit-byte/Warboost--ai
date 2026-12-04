---
name: Stripe contract operations boundaries
description: Provider mode evidence, invoice finalization timing and expired refund idempotency.
---

Refund objects in the pinned Stripe API do not expose a reliable livemode field.
Prove TEST using the parent Charge and verify the charge/refund relationship;
do not weaken the generic LIVE object checks.

**Why:** Rejecting all objects without livemode would reject legitimate refunds,
while accepting arbitrary missing-mode objects would erase the TEST boundary.

**How to apply:** Keep refund requests charge-scoped, with verified parent mode,
exact ownership, amount and provider reconciliation.

The first automatically collected subscription invoice finalizes inside
subscription creation, before invoice webhooks. An observed draft hold is not
proof that all future renewals are held.

**Why:** Stripe's documented lifecycle and API capabilities do not support a
claim that a late footer webhook or declarative capability flag prevents debit.

**How to apply:** Preserve fail-closed debit readiness until the independent
country and provider-enforced renewal protections are actually demonstrated.

Ambiguous refunds cannot be retried indefinitely just because their idempotency
key is stable. Stripe can prune keys after 24 hours.

**Why:** Reusing a pruned key may create a new operation after a restart.

**How to apply:** Persist the first dispatch time, reconcile the complete
charge-scoped refund list, and require manual review beyond a conservative
retry window instead of issuing another refund.

The isolated launch candidate deliberately uses app-owned periods and paid
WarBoost invoices after a single manually confirmed/captured PaymentIntent.
This is a TEST architecture choice, not an activated commercial billing model.

**Why:** The pinned Acacia API does not safely provide the later attach-payment
workflow; opening a payable Stripe invoice can introduce another collection path
outside the application's precharge guards. A late webhook cannot close that race.

**How to apply:** Keep historical Stripe subscriptions/invoices separate. Do not
silently replace app-owned paid invoices with payable provider invoices or
upgrade the shared Stripe API. Obtain owner approval and new isolated provider
validation before any commercial promotion; fixtures are not provider proof.

Portal-edited Customer billing details do not necessarily populate the saved
PaymentMethod's billing_details. Resolve both explicitly and never infer AVS
from a complete Customer address.

**Why:** A real Android eligibility block persisted despite a complete Customer
because the saved card still contained only its country. Bank checks describe
the card's own evidence, not a later declarative Customer edit.

**How to apply:** Refuse contradictory nonempty fields, use the same resolved
invoice address and fingerprint before debit, and keep off-session AVS separate.

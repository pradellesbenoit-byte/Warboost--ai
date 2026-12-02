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

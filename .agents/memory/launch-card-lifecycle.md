---
name: Launch card lifecycle policy
description: Rules for TEST recurring consent, per-contract card replacement and renewal fail-closed behaviour.
---

Cards are bound per contract via SetupIntent; never change the Stripe customer default. Activation requires a server re-read with card billing details complete, AVS line1+postal `pass`, and card/address/contract country equal. A customer-level address never substitutes for AVS. Signed webhooks may only bind a SetupIntent, never activate. Insufficient evidence keeps the previous card. Renewals refused before any provider call are parked as review_required (no worker loop); off-session SCA never returns a client secret.

**Why:** the user required fail-closed renewals with no new payment, TEST only, renewal flags off and mail in capture mode.

**How to apply:** any change to the consent text changes its SHA, which is pinned in the V2.5.42 SQL; update both together. The older launch-candidate suite already had 13 failing tests on the base commit; compare against the base before calling something a regression.

---
name: Shared scan capacity
description: Provider-backed scans need a shared PostgreSQL lease; missing migration fails closed.
---
Scans are admitted by `wb1_begin_scan` (cross-instance concurrency, duplicate capture/request refusal, FREE quota via `wb1_reserve_free_scan_v2`) and released/refunded by `wb1_finish_scan`. Without the migration the scan API returns 503 rather than calling the paid provider. PRO/beta skip the FREE quota but not concurrency. Limits live in `wb1_free_budget_policy`; the default 30 FREE/day globally is low and must be raised deliberately, not presented as a commercial quota.

**Why:** Per-instance guards don't hold on Vercel; the user wants free scans preserved but no uncontrolled spend.

**How to apply:** Tests must use distinct images per in-flight scan (identical captures are refused as duplicates). Keep the serialized scan body under ~4.0 MB (Vercel limit 4.5 MB).

---
name: Shared scan capacity
description: Scans are free and unlimited for every user; only technical, non-discriminatory shared protection remains; missing migration fails closed.
---
Owner rule (Dec 2026): « Les scans doivent être gratuit et illimité ce sont les analyses IA qui sont payantes ». Every scan/extraction is free with NO daily quota (account, network or global) for FREE, PRO and beta alike; only personalised PRO AI diagnostics are paid (4.99 EUR/month), enforced server-side with PRO_REQUIRED.

Admission still goes through a shared PostgreSQL lease (cross-instance concurrency, identical capture in flight, replayed request id, short per-minute burst guard), identical for everyone, with wait/retry messages. Historical FREE quota tables/function stay in the database but are unused; the daily counter survives only as an OCR cost measure. Without the capacity migration the scan API returns 503 rather than calling the paid provider.

**Why:** Per-instance guards don't hold on Vercel; the owner wants free unlimited scans without uncontrolled automated spend, and never wants quotas disguised as raised thresholds.

**How to apply:** Never reintroduce per-user daily scan quotas, subscription checks or "free scan limit" copy on the scan path. Tests must use distinct images per in-flight scan. Keep the serialized scan body under ~4.0 MB (Vercel limit 4.5 MB).

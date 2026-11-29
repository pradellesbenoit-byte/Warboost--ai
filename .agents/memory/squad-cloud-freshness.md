---
name: Squad cloud freshness
description: Evidence rules for reconciling squad compositions across device storage and cloud responses.
---

Treat each stable squad slot as an independent confirmation history. A profile's overall timestamp is not evidence that its squad composition is newer. An explicit swap confirms both destination slots, including an intentionally emptied slot; that empty operation must survive normalization and cannot be filled from an older cloud snapshot.

**Why:** Restores and delayed sync responses can have a newer profile revision while carrying an older squad. A swap between populated and empty slots can otherwise restore the old squad twice. Power observed after a different composition is real data, but cannot be presented as confirmed power for the newly confirmed names.

**How to apply:** When changing restore, manual sync, scan confirmation, normalization, or swapping, compare account ownership and per-slot confirmation evidence first. Preserve newer independent observations with review/pending status when they refer to different compositions. On equal or absent evidence with differing contents, ask for confirmation rather than silently choosing a cloud write.

A composition-confirmation date difference alone is not a difference in heroes or gameplay. Reviewing that discrepancy must not count as a scan or as confirmation of missing power/EX evidence.

**Why:** The user reported matching phone/cloud squads with only different confirmation dates, and explicitly required retaining both dates and their provenance rather than choosing or refreshing either one.

**How to apply:** Keep metadata-only review separate from field attestation, require fresh authenticated agreement for each squad, preserve both original dates in history, and leave the confirmed-scan reminder clock unchanged.

Legacy uncertain-name scan alerts may remain after a later explicit five-name confirmation. Their mere presence must not permanently block a metadata-only date review, but age alone is never enough to dismiss them.

**Why:** The user reported a commercial-account blockage caused by historical name alerts retained after all five identities had been explicitly confirmed, and required preserving their provenance without fabricating scan or power/EX evidence.

**How to apply:** Explicit five-name scan review may archive the name doubts the player actually corrected, never other field evidence. During merges, retire historical alerts only when original dated snapshots prove the same five names/slots and a later explicit confirmation or matching resolution provenance supersedes them. Use raw snapshots for proof: normalization can reconstruct slots and omit pending statuses. Date-only review still requires its existing authenticated receipt and stricter guards. Missing dates, recent/active scans, contradictory names or other pending fields remain blocking. Preserve every archived alert, duplicates included; do not broaden strict field review or write twice for the same archival.
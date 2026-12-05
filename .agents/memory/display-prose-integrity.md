---
name: Display prose integrity
description: Never hard-slice localized advice prose for display; shorten by whole sentences only.
---
Advice/plan prose shown to players must never be cut at a character count. Brevity comes from whole-sentence segmentation (summary + optional details), and the full text stays intact.
**Why:** a 240-character slice produced visible fragments ("…mentionnent Lucius comme") in production cards; plan text is also manifest-verified, so rewritten strings break language checks.
**How to apply:** for any new card/summary, segment by sentence (Intl.Segmenter, CJK-safe joins without added spaces) and keep the rest in a details element; only identifiers/labels may be length-capped.

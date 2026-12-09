---
name: read-the-clock-before-stamping
description: "Run `date` before writing any time into Run Log, status pages, briefs or memory - two guessed-time slips (24 Nov evening, 25 Nov midday)"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-12-08T10:41:10.508Z
---

Never estimate the time of day. Run `date` (UK time = UTC in winter) before writing a time into Run Log entries, the
status pages, an agent brief, a quoted decision or a memory file.

**Why:** 24 Nov ~22:00 I stamped "25 Nov 00:xx"; 25 Nov 12:44 I wrote 13:20-13:55 into Run Log entries, both status
pages and a brief, and had to re-key entries. Rupert reads these pages to know what happened when.

**How to apply:** one `date '+%a %d %b %H:%M'` call at the start of any write burst; reuse that value. Never round up
or guess "a few minutes on" from an earlier reading - 8 Dec I wrote 10:10 and 10:43 when it was 10:08 and 10:40. Related:
[[run-log-status-every-tick]].

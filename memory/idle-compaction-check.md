---
name: idle-compaction-check
description: Answered 11 Nov 2026 - overnight idle compaction works on this session as a "precomputed" auto compaction applied at the first wake; no scheduled /compact or 05:00 fresh session needed
metadata:
  node_type: memory
  type: project
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-11-11T06:41:33.504Z
---

On 10 Nov 2026 Rupert asked whether a scheduled /compact or a fresh 05:00 session was needed to keep the backlog session small. Checked on 11 Nov: **it is not needed.**

During the first long overnight idle (18:40 to 00:28), Claude Code prepared the summary in the background. It applied the summary the moment the watcher woke the session at 00:28. The compact_boundary record has `trigger: "auto"`, `precomputed: true` and `durationMs: 134`, and it took the context from 906k to 31k. The first turn after the idle period therefore loaded about 31k instead of about 900k.

**Detecting it:** a trigger count (`grep '"trigger":"[a-z]*"'`) misses it, because the trigger still reads "auto". Look for `"precomputed":true` in the compact_boundary lines instead. The old size-triggered compactions run for about 70 s at about 967k.

**How to apply:** keep the watcher heartbeats as they are: 50 minutes in working hours, which keeps the cache warm, and 6 hours overnight, which lets the precomputed compaction prepare. If a long day keeps the session busy and it climbs past about 900k, an ordinary auto compaction still happens. Do not add a /compact cron. Related: [[loop-wakeup-rollover]].

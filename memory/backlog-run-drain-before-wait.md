---
name: backlog-run-drain-before-wait
description: "After finishing a backlog-run item, re-run the full queue check at once and work everything ready before scheduling the next wakeup"
metadata:
  node_type: memory
  type: feedback
  originSessionId: a4d3d4b6-6bed-46f4-bf10-e0f16ebcc2bf
  modified: 2026-10-02T16:09:38.473Z
---

When a backlog-run item finishes (hand-back done), immediately re-run the tick checks: the inbox, PR comments, the saved query and triage. Work anything that is ready, and keep going until nothing is left. Only then schedule the loop wakeup.

**Why:** Rupert, 2026-10-02, while 21820 was building: "When complete, check the queue again immediately and empty it before returning to the loop wait." Going straight back to a 5-minute wait leaves work that arrived during a long build sitting idle.

**How to apply:** at the end of every worked item, run tick.ps1 again before ScheduleWakeup. The pacing governor and the usage guard still apply between new-work items. See [[ncompass-backlog-queue]] and [[backlog-run-triage-every-tick]].

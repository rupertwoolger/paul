---
name: watcher-rearm-after-every-wake
description: "Re-arm backlog-watch.js on every wake, even when the tick errors or times out - a missed re-arm left David's three Failed Testing tasks unseen for 1-2 hours (16 Nov 2026)"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-12-01T11:48:49.691Z
---

On 16 Nov 2026 the tick after a watcher wake hit its 280 s timeout and printed nothing, and I did not re-arm `backlog-watch.js`. The watcher stayed off for about two hours. In that time David raised three Failed Testing tasks (24178, 24187, 24190) that nobody picked up, and Rupert had to ask whether they were resolved.

**Why:** a wake is the only thing that runs the inbox. Without a re-armed watcher, testers wait with nobody looking.

**Third miss, 1 Dec 2026:** the 10:03 wake (inbox 24924) came mid-conversation while Rupert was asking questions; I fetched the task and never re-armed. The watcher was off 10:03 to about 13:00 and the 11.21 release check could not have fired. A wake that arrives in the middle of other work still gets the re-arm in the same tool batch.

**How to apply:**
- Re-arm the watcher in the same turn as every wake, before or alongside the tick: `run_in_background` node `backlog-watch.js --ack-from-tick`.
- Do this whatever the tick prints, including errors and timeouts. A tick that times out has to be re-run, not dropped.
- When many agents are running, the inbox still comes first.

Related: [[loop-wakeup-rollover]].

**Second miss, 17 Nov 2026:** the watcher exited (24283) in the same turn as I fetched that task, and I fetched and replied without re-arming. It was off 09:28-11:58 and four inbox items (24308, 24309, 24302, 24310) waited; Rupert had to ask "is your queue monitor still running?". Rule: the re-arm call goes in the SAME tool batch as reading the watcher's output - never "read now, re-arm later".

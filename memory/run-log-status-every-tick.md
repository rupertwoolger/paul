---
name: run-log-status-every-tick
description: "Update the Run Log's status/queue doc on every working tick and write an entry for every outcome (incl. answers, maintenance, multi-task batches) - it went stale 16-19 Oct and Rupert noticed"
metadata:
  node_type: memory
  type: feedback
  originSessionId: b18fa1fe-1050-432d-b922-297b83364fd3
  modified: 2026-12-09T17:37:46.801Z
---

On every tick that does anything, update the Cocoder Run Log (https://claude.ai/artifact/9tBf7omhk3aG7Xup5hv2nC):
- write `status/queue` with `updatedAt`, `nextWakeAt` and a one-line note;
- write an `entries` row for every outcome: inbox fixes, read-only answers, maintenance sweeps and each batch of related tasks.

Use the real local time in `at`. Never estimate it: run Get-Date right before the write. On 19 Oct five entries were written 2-3 hours in the future (14:10 at a real 11:38), because the time was guessed from the plan rather than the clock.

**Why:** status/queue sat at 16 Oct 00:02 until 19 Oct. Several outcomes were never logged: 19054, the Agreement tasks, and the answers on 22487, 1291 and 22214. Some entries also carried guessed times. Rupert noticed that his log looked out of date, and asked for a "last updated" line on the page.

**How to apply:** treat the Run Log write as part of every hand-back, alongside the card comment. A quiet tick only needs the status update. See [[cocoder-run-log-artifact]].

**21 Oct follow-up.** Rupert asked for the "waiting on" information to be kept current.
- `waiting.inProgress` must be `[{cardId, title}]`. Bare numbers render as "#undefined".
- The `waiting` counts come from live tag queries (CopilotAuto + `cocoder-questions` / `cocoder-review` / `cocoder-other-dev` / `cocoder-in-progress`, not Done/Removed). On 21 Oct the page said 31/10/8 when the board said 16/116/11.
- When a hand-off moves on (review done, test passed, Queries reassigned), update that unticked entry's `handedTo` with an update carrying `if_version`. Never change its `at`, `outcome` or `summary`. A bulk refresh writes `handedToCheckedAt`.

**21 Oct, again:** status/queue sat at 10:05 until 16:02 while about 50 nudge ticks ran, because only Joe's Cocoder Now page was bumped each tick. Every tick now updates BOTH `status/queue` (Run Log) and `status/now` (Cocoder Now). Non-card actions (pages, queries, priority changes, crons, runway runs) get a note entry when they happen, not in a catch-up later.

**22 Oct, third lapse:** quiet ticks after 17:26 bumped neither page (status/queue stayed at 17:26 until 19:05, Rupert asked). A quiet tick is NOT exempt: write both `updatedAt`s and `nextWakeAt` every tick. A build subagent also stamped its delivery entry 11:40 instead of 18:57: every subagent brief must say "`at` = Get-Date at the moment of writing".

**29 Oct, fourth lapse:** from 19:05 on the 28th until 10:50 on the 29th, status/queue was never written: about 50 quiet ticks updated nothing on the Run Log. Several entries and DQ actionedAt values were also stamped 5-12 minutes in the future, because the time was guessed from the last tick. The fix is the same every time: run Get-Date in the same call as the tick script, and write status/queue on every tick.

**23 Nov, fifth lapse:** after a context compaction the session ran only the tick + watcher for a week; status/queue sat at 16 Nov and Cocoder Now's status/now at 10 Nov until Rupert asked. Fix that does not rely on memory: tick.ps1 now ends with a `QUERY-STATUS ...` line (it starts with QUERY so the standing tick grep shows it) giving minutes since `tick/statuspages.json`. After writing BOTH pages run `node C:/Users/RupertWoolger/.claude/ncompass-backlog/tick/stamp-status.js`. A stamp older than the last tick means the pages are stale.

**9 Dec 2026:** Cocoder Now is retired, so a tick writes only the Run Log `status/queue`. Joe's view is the DEV Status dashboard block, written by a script ([[paul-status-dashboard]]).

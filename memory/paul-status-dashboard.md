---
name: paul-status-dashboard
description: "Paul's status is on the DEV Status dashboard Markdown block, written every 3 min by the 'Paul status' scheduled task (paul-status.js) from hooks + DevOps, never by the session; plus the front-desk rule and the six-agent cap (Rupert/Joe, 9 Dec 2026)"
metadata:
  node_type: memory
  type: project
  originSessionId: dd813615-3a85-46ff-bdb6-ca180e66aff8
  modified: 2026-12-09T17:37:32.740Z
---

Joe could not tell whether a task he handed to Paul would come back in minutes or hours. The Cocoder Now page had gone stale five times, because the model had to remember to write it. Measured over 25 Nov to 9 Dec: the median pickup was 19 min, but 1 in 4 waited more than 2.5 h and 1 in 10 more than 18 h. Afternoon hand-overs were often picked up that evening, because the session was busy in long turns.

**What was built (9 Dec 2026, agreed with Rupert):**
- **Hook.** `~\.claude\hooks\paul-status-hook.js` runs on UserPromptSubmit (busy; background wakes fire it too), Stop (idle), SubagentStart/Stop, PostToolUse(Agent) (description and agentId), and PreToolUse Bash|PowerShell. A `node ...backlog-watch.js` run in the background marks the session as Paul's. It appends to `ncompass-backlog\paul-status\events-YYYYMMDD.jsonl` and prints nothing.
- **Status script.** `ncompass-backlog\paul-status.js` runs from the Windows scheduled task "Paul status" (wscript `paul-status-run.vbs`, hidden, every 3 min; it skips to every 10 min out of hours).
  - It rewrites the Markdown widget on the DEV Status dashboard (team NCompass Build Support; ids in `config.json` `paulStatus`). The block shows busy/free, the agents running (n of 6), the In Progress tasks, the inbox in pick order with "usually picked up within" (`typical-waits.json`, recomputed daily), and the ready cards.
  - It posts ONE comment on an inbox task still waiting after 10 min, @-mentioning whoever handed it over. `noted.json` holds the record.
- **Inbox (DevOps-Link).** `inbox` now decides by the hand-over (`findHandOver`: who made the task Ready to Start on the bot), not by `ChangedBy`, so the bot's note does not hide the task. The watcher's ack key is `handedOverDate`.
- **Tick lines.** QUERY-PAULSTATUS prints when the block has not been written for 15+ min. QUERY-REVIEW is due from 16 Dec; `paul-status\latency.js` gives the baseline numbers.
- **Cocoder Now** (https://claude.ai/artifact/NpcAiTaanPqurH1zw8b5PW) is retired. It now only links to the dashboard, and `status/now` is never written again.

**Front-desk rule (SKILL.md Hard rules and 2a).** The session talks, takes work and hands it out. Anything needing more than 3-4 tool calls goes to a background agent. The whole inbox is taken to In Progress at once. Up to six agents run at once (`agentCap`), each in its own worktree, building one at a time under `C:\Temp\nc-build.lock`. Check free disk before the fifth and sixth agents. That replaced the old "one item at a time" hard rule.

**Why:** with one remote-control session (Rupert talks, approves and queues work in it), new work is taken only between turns, so turns must stay short. The status has to come from things the harness and DevOps record, not from the model remembering.

**How to apply:**
- Never write the dashboard block or Cocoder Now from the session. If the block is wrong, fix the script.
- If QUERY-PAULSTATUS prints, check `Get-ScheduledTaskInfo 'Paul status'` and `paul-status\paul-status.log`.
- Turn off the queue note with `config.json paulStatus.noteAfterMinutes`; there is no separate switch, so a very large value turns it off. `enabled:false` stops the whole job.

Related: [[cocoder-now-page]], [[run-log-status-every-tick]], [[tick-between-direct-requests]], [[watcher-rearm-after-every-wake]], [[worktree-disk-buildup]].

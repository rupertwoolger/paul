---
name: release-runway-6pm-weekday-job
description: "Rupert expects the Release Runway plan rebuilt and republished automatically at 6pm every weekday; the in-session cron lapses silently, so check CronList and re-arm it"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 8035327d-25ad-40b6-bb13-06684d035bda
  modified: 2026-10-09T17:48:40.869Z
---

Rupert expects the team plan (Release Runway artifact) refreshed **automatically at 6pm every weekday
evening** (Fri evening plans Monday). On Tue 6 Oct 2026 he asked "did you update the plan for today?":
no session held the job, so Monday's evening refresh never ran. The day's page went out late at 14:44.

**Why:** the job is an in-session `CronCreate`: it lives only while that session is open, fires only
when the REPL is idle, and expires after 7 days. It lapsed unnoticed before (Thu 1 Oct, Mon 5 Oct), and
an earlier run reported "no scheduled jobs" without re-arming.

**CronList only sees its own session.** On Fri 9 Oct the backlog-loop session found no job in its own CronList and armed one. The runway session (8035327d) still held its own job, so both ran the 18:03 refresh at once. The loop's copy-back then overwrote the runway session's page and narrative in the state folder; I restored them from that session's scratch `run-1009e`.

**How to apply:**
- Only arm the job in a session that does runway work. Any other session (the backlog loop, for example) checks for a sign the runway session is alive: the state folder's `release-runway-steering.json` or `release-runway.html` modified in the last day, or a fresh `run-*` folder in another session's scratchpad. If there is one, do not arm the job; tell Rupert instead.
- At the start of any session that does runway work, and at the end of every /release-runway run,
  run `CronList`. If no evening job is there, arm one (`3 18 * * 1-5`, prompt `/release-runway
  Evening refresh ...`) and tell Rupert you did. Never just report that it is missing.
- The job (armed 6 Oct) deletes and recreates itself at the end of each run, so its 7-day expiry
  resets and its id changes daily. That only works while its session stays open.
- The BAW page has its own 08/12/15 jobs ([[ncompass-baw-status-page]]). The standing order the run
  applies is [[ncompass-standing-order-2026-10-05]].

**2 Nov 2026 - leaner runbook:** SKILL.md is now an 11.9k runbook driving `release-runway-prep.ps1` (gather|analyse + digest) and `release-runway-finish.ps1` (build|saveback); the narrative is a daily overlay (`release-runway-narrative-overlay.js`), history in `references/background.md`. The evening run goes to one subagent whose hand-back is capped at 1.5k chars. A headless Task Scheduler run (`release-runway-headless.ps1`, `-register-tasks.ps1`, prepared not registered) is blocked: `claude -p` from Task Scheduler has no Artifact tools. After a CLI update run `release-runway-headless.ps1 -Mode smoke`; only if the probe shows Artifact tools, register the tasks and delete the in-session crons.

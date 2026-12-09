---
name: paula-live-queue-controls
description: "Paula's New Job queue went live 3 Dec 2026; the backlog session reports her status and refreshes Sam's live log each tick"
metadata:
  node_type: memory
  type: project
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-12-04T15:47:36.789Z
---

Paula's New Job queue went live at 14:09 on 3 Dec 2026. Rupert confirmed it in the backlog session ("Yes, keep it live"). The controls are in `~/.claude/ncompass-support/paula-ctl.js`:
- `status`
- `pause queue|all [reason]`
- `resume`
- `caps full=<n> sorts=<n>` (10 full answers and 150 sorts per day at go-live)
- `export-live <folder>`

**Why:** Rupert wants to see and control her from the backlog-run session. This supersedes his earlier "ask me again tomorrow before setting Paula live" for queue jobs. She stays local-only and off DevOps ([[paula-autotriage-trial]], [[ncompass-copilot-support]]).

**How to apply:** on every tick:
- run `status` and add a one-line Paula summary to the status report;
- run `export-live` into triage-tmp/paula-live and batch-`set` each id into collection `live` of https://claude.ai/artifact/CGK6AJb2Y8zBxprTPn2faL. Pin each write to the doc's current version: list the collection inline first, because out_dir is refused there.

Closed-job write-up checks: Rupert switched them on 3 Dec (about 15:30) at **20 full checks a day**. They were off again from 15:26 that day, after the read faults (customer, forwarded-email entries). Rupert turned them back on at 16:48 the same day, after the re-sort; `closingLoop.enabled` in config.json switches them. The watcher re-reads it each poll, and `resume` does not switch them on. The AutoTriage session runs them. **Mon 7 Dec: Rupert raised the cap to 40 full checks a day** (closingLoop.fullChecksPerDay; backup config.json.bak-20261207-cap). **Ask him again Thu 10 Dec**, with what it did since (state/closed.json); session cron 536051a8 at 09:07, and if it was lost, ask on the first tick that day.
**Temporary, 3 Dec evening only (Rupert: "no more deep looks tonight, finish the sweep"):**
- full answers 10, already used, so none run;
- dailyCapPercentOfWeeklyBudget 20;
- closingLoop off.

A session poller (triage-tmp/paula-cap-reset.sh) puts back cap 12 and closingLoop on, once the sort count has been flat for 6 minutes or at 23:55.

**Decided 3 Dec, about 17:00 (Rupert):** two roles. The AutoTriage session builds it, after 17:30 that day.
- **Pauline** is the initial checker: sorts only on new and queue jobs.
- **Paula** keeps the deep look: full answers only for jobs assigned to her, plus the closed-job checks.

Each role has its own limits and token budget. A high-confidence queue full-answer allowance defaults to 0 (5 a day suggested; Rupert hasn't chosen). NCompass has no Pauline salesperson yet (Sam would create one), so her notes are signed in the text. Report status per role once it's built. If the session died, do that reset by hand on the first tick of 4 Dec.

**Standing from 4 Dec 2026 ~15:40 (Rupert):** per-job limit 800k (was 400k), deeper looks on Opus with "write your answer by turn 10-12", and a low-confidence first look gets one automatic deeper look before anything is posted ("better than achieving nothing on the lower budget"). needs-info jobs get priority 1 like ready. Normal daily token cap is 20% of the weekly budget (was 12%; Rupert 4 Dec, to fit 10 answers with deeper looks). Settings named by on-screen name, never code.

Pause or resume only when Rupert says so. Rupert raised sorts to 500 **for 3 Dec only**. A session cron puts it back to 150 at 00:03 on 4 Dec; if that cron was lost, run `caps sorts=150` on the first tick of 4 Dec. The AutoTriage session keeps the `tidy`/`tidydecisions` collections. If the watcher dies, restart it detached with Start-Process node support-watch.js (it refuses a second copy).

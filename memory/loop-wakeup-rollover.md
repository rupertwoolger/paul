---
name: loop-wakeup-rollover
description: "A one-shot loop wake-up that comes due while the session is busy rolls over to the same time the NEXT day, so the backlog loop silently stalls; keep recurring CronCreate backstops armed instead (found 19-20 Oct 2026)"
metadata:
  node_type: memory
  type: feedback
  originSessionId: b18fa1fe-1050-432d-b922-297b83364fd3
  modified: 2026-10-20T09:08:36.823Z
---

ScheduleWakeup and one-shot crons fire only while the session is idle. If one comes due while the session is busy, for example handling a subagent's report, it does not fire late. It reappears in CronList as "Every day at HH:MM (one-shot)", meaning tomorrow at that time.

That stalled the backlog loop twice: from 21:45 on 19 Oct overnight, and from 07:27 to 10:04 on 20 Oct. Rupert's Decision Queue answers sat unread for 2.5 hours.

**Why:** Rupert relies on the loop running unattended. He had to ask twice whether it was still active.

**SUPERSEDED 10 Nov 2026 (Rupert):** the three `/loop /backlog-run` crons are gone. Idle 5-minute ticks re-read the whole session (up to ~900k tokens) - about 35M tokens an hour doing nothing, roughly half the weekly quota. The loop is now driven by `backlog-watch.js` run in the background (see ncompass-backlog/session-crons.md): it polls DevOps for free and exits only on something new (exit 0) or an hourly heartbeat (exit 3); after each tick re-arm it with `--ack-from-tick`. Never re-create the 5-minute cron. Background-task exits wake an idle session, so the rollover problem below does not apply to them.

**How to apply (historical):**
- Keep recurring CronCreate backstops for `/loop /backlog-run`. Since 20 Oct 10:05 there are three:
  - `*/5 7-17 * * 1-5` for inbox hours;
  - `13 0-6,18-23 * * *` for hourly out of hours;
  - `13 7-17 * * 0,6` for weekend daytime.

  A missed fire just waits for the next one.
- These crons expire after 7 days, and are session-only. At session start, and when Rupert asks if the loop is running, check CronList and re-arm them.
- When checking whether the loop is alive, read backlog.json `lastTickAt` and the Run Log `status/queue` doc. Do not trust that a wake-up was scheduled.

Related: [[run-log-status-every-tick]], [[release-runway-6pm-weekday-job]].

**21 Oct 2026: keep the prompt cache warm.** Rupert wants the gap between loop runs kept under the 1-hour cache lifetime. Cron jitter is 10% of a job's period, capped at 15 minutes:
- one daily job per run time can slip up to 15 minutes, so 55-minute spacing gives gaps of up to 70 minutes;
- an hourly job always gives a 60-minute gap, exactly the limit.

The outside-hours crons are therefore `13,43 0-6,18-23 * * *` and `13,43 7-17 * * 0,6`: 30-minute gaps, at most 3 minutes of jitter. The weekday `*/5 7-17 * * 1-5` cron is unchanged. Re-arm all three when they expire after 7 days, or in a new session.

**Loop nudge (21 Oct 2026):** in this VS Code session the crons never fire while the session sits idle. Rupert asked for a cheap 5-minute nudge. At the end of every loop tick, start `sleep 300; echo loop nudge` as a background Bash task (run_in_background); its exit notification wakes the session for the next tick. Keep one nudge running at a time. In working hours re-arm at 300 s; outside them use about 1700 s so the gap stays under the 1-hour cache lifetime.

**2 Nov 2026:** the full list of session jobs to re-arm (loop x3, evening runway, BAW script) is in `ncompass-backlog\session-crons.md`. On the first tick of a new backlog-loop session (after a reboot), CronList and create any missing job from that file, then tell Rupert.

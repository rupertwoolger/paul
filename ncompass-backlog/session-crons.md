# Scheduled jobs and the watcher for a new backlog-loop session

These jobs live only in the Claude session that created them. They are lost on a reboot or when the session closes, and each
expires after 7 days. On the first tick of a new backlog-loop session, run CronList. Create any job below that is
missing, start the watcher, and tell Rupert what was re-armed. (List as of 10 Nov 2026.)

## The tick is event-driven (since 10 Nov 2026) - no /loop cron

The 5-minute `/loop /backlog-run` crons were removed on 10 Nov 2026 (Rupert): each idle tick re-read the whole session
(up to ~900k tokens), costing ~35M tokens an hour while nothing happened. Instead:

1. Start the watcher with the Bash tool, `run_in_background: true`:
   `node C:/Users/RupertWoolger/.claude/ncompass-backlog/backlog-watch.js --ack-from-tick` (add `--takeover` only at session start).
2. End the turn. The watcher polls DevOps (2 min in working hours, 10 min otherwise) and spends no tokens.
3. When it exits, the session is woken:
   - exit 0 (`{"reason":"new",...}`): something new in the inbox, PR inbox or queue - run one `/backlog-run` tick.
   - exit 0 (`{"reason":"release","repo","branch","version","commit"}`, release runbook 1 Dec 2026): someone committed
     ReleaseStage "R" on a release branch. Run `node C:/Users/RupertWoolger/.claude/ncompass-backlog/release-runbook.js
     --wake '<the line>'` first (backlog-run SKILL.md 0b), relay its summary to Rupert and Joe, then tick as usual. It
     wakes once per release (release-watch-state.json); the runbook's own state is what a re-run resumes from. Exit 2
     `awaiting-approval` waits for Rupert's or Joe's OK in chat before `--approve-forward-merge`.
   - exit 0 (`{"reason":"release-published","label","buildId",...}`): a new successful "Publish NCompass release to
     WebUpdate" run (pipeline 49). Run the runbook with `--wake '<the line>'` and relay what it lists for people.
   - Either may carry `"more": [...]` - further wakes from the same check; handle each the same way.
   - exit 3 (`heartbeat`): 50 minutes (6 h outside working hours) with nothing new - run one tick anyway (done-check,
     housekeeping).
   - exit 4: another watcher owns it - do not re-arm; say so.
   - exit 1: check `backlog-watch.log`; re-arm once; if it fails again within minutes, report and stop.
4. After the tick, re-arm the watcher with `--ack-from-tick` (it acknowledges exactly what that tick saw, so items
   deliberately left - another session's inbox task, a held card - do not wake it again).

| Cron | Prompt |
|---|---|
| `3 18 * * 1-5` | `/release-runway Evening refresh: rebuild the next working day's plan and republish the standing Release Runway artifact` |
| ~~`2 8,12,15 * * 1-5`~~ | **RETIRED 2 Dec 2026 (Sam Newsome): do not re-arm.** BAW Development Status page retired; baw-refresh.ps1 now exits at once while baw-retired.json exists. To bring it back see the memory note ncompass-baw-status-page. |
| `0 6 * * 5` | `Run the KB feedback review: read ~/.claude/skills/kb-feedback-review/SKILL.md and follow it.` |
| `7 1 * * *` | Nightly KB screenshot slot (01:00-05:00, Rupert's standing approval 24 Nov 2026): query cards tagged kb-screenshots (not Done/Removed). None: reply "No KB screenshots queued" in one line and stop. Otherwise start ONE agent (general-purpose, model opus, effort medium, run_in_background) with: "Run tonight's KB screenshot slot: read C:\Users\RupertWoolger\.claude\ncompass-backlog\kb-screenshots\nightly-brief.md and follow it exactly for cards <ids>. Finish by 05:00." When it reports, write one Run Log entry and relay a two-line summary. |
| `13 1 * * 1-5` | Nightly automated testing (Rupert, 1 Dec 2026): run `date`, then read C:\Users\RupertWoolger\.claude\ncompass-backlog\autotest-nightly\routine.md and follow it exactly - David's cards in Backlog Priority order, stop at 6 h of his time left or 2M tokens, up to 3 agents at a time; start each defect's fix round straight away; windows closed and locks released by 04:50; Run Log entries as listed. |
| `9 9 * * 1-5` | Morning line on last night's automated testing: read today's `<yyyyMMdd>-0500-autotest-night` Run Log entry and tell Rupert in two or three lines (cards, David's minutes before -> after, defects and fix rounds, tokens vs 2M). Ask nothing unless a decision is needed. |

The testers' questions lane is a separate session: Rupert opens a second session and types `/backlog-run questions`. It
needs no cron, because its watcher script wakes it. After a reboot, start it again.

Task Scheduler cannot replace these jobs yet: `claude -p` started from Task Scheduler has no Artifact tools. After a CLI
update, run `release-runway-headless.ps1 -Mode smoke` to check.

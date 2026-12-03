---
name: ncompass-release-capacity-fields
description: "How to compute real release capacity from ADO - the estimate fields, and who actually owns Test and release-notes tasks (it is not one tester, and notes are Rupert's)"
metadata: 
  node_type: memory
  type: project
  originSessionId: 8035327d-25ad-40b6-bb13-06684d035bda
  modified: 2026-11-30T21:30:34.914Z
---

Cards carry per-card estimates that make a release plan computable rather than guessed
(verified 2026-09-22 across 275 open 11.17-11.20 cards):

- `Custom.EstimatedTestMins`, `Custom.EstimatedCodeReviewMins`, `Custom.EstimatedTokenLoadinThousands`
  — populated on most cards by the survey pass. `Custom.RFT` exists but is `Not set` on every card,
  so it is **not** a "ready for testing" signal; use the child Test task's state instead.
- Task state is the readiness signal: **`Ready to Start` = actionable now**, **`To Do` = blocked behind
  the code review**. Summing `EstimatedTestMins` over cards whose Test task is `Ready to Start` is the
  only honest "what can be tested now" number; summing it over all open cards overstates by 3-4x
  because unstarted cards carry estimates too.

**Test tasks are not all the tester's.** Of 144 open Test tasks, 124 are David Fogarty's but the rest
sit with Jordan Lane, Daniel Hudson, Duncan Shaw, Ben Barter, Chris Weeks, Sam Newsome, David Pinder
and Nathan Cornwall — support staff testing their own customers' cards. 11.17's ready-to-test queue is
almost entirely *theirs*, so "David is the only tester tomorrow" does not mean 11.17 is stalled.
Always group open Test tasks by assignee before calling someone the bottleneck.

**Release notes are the real closure bottleneck, and they are Rupert's.** 130 open cards carry an open
`Update release notes` / `Internal Release Notes` task and ~132 of those tasks are assigned to Rupert
(devs hold ~8). But Cocoder pre-writes the content: 113 of the 130 already have
`Custom.DraftReleaseNotes` or `Custom.ReleaseNotesContent` populated, so most are accept-and-close,
not write-from-scratch. The subset worth chasing first is cards whose **only** open task is release
notes — those are coded, reviewed *and* tested, and close on the strength of a read-through alone.

**The test estimates run about 1.6x high, and actuals are rarely recorded** (measured 2026-09-29).
David closed ~740 estimated minutes of tests per working day over 21-29 Sep against a 450-minute
day. Test tasks ask for the actual minutes in the closing comment, but only 6 of his 98 closing
comments in 28 days state them (none after 15 Sep); `Microsoft.VSTS.Scheduling.CompletedWork` is
never used. So: size a tester's day by measured pace, not by the estimates, and treat the survey's
`EstimatedTestMins` as an upper bound until actuals come back
(`~\.claude\ncompass-backlog\release-runway-actuals.ps1` measures both).

**How to compute it:** `devops-link query --wiql` for cards by `Custom.CodingVersion`, a second query
for `[System.WorkItemType]='Task' AND [System.State] NOT IN ('Done','Removed')`, then join on
`System.Parent` locally — task queries carry no CodingVersion of their own. Classify a task by the
prefix before the first `" - "` in its title. For the drafted/blank split use the REST
`workitemsbatch` endpoint (100 ids per POST) rather than pulling the note bodies through `query`,
which returns the whole of every note.

**Re-measured 30 Nov 2026:** David's pace had fallen to about 286 estimated min/day, about 2 tests/day (39 Test tasks in 28 days; guided Test Scripts since Nov). His ready queue grew from 73 tests (6,485 min) on 3 Nov to 103 (8,891 min) on 1 Dec. 86 of the 103 are on Cocoder PRs, and 62 of 87 arrivals came from Cocoder, so Cocoder's build rate is what grows his queue. To trend it, read `davidTests` in each `triage-tmp\runway-<date>\plan-data.json`.

See [[ncompass-devops-link-env]], [[ncompass-backlog-queue]].

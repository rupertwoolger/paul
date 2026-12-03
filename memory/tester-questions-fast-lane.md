---
name: tester-questions-fast-lane
description: "Testers' questions (Test Tools 1.24 Ask Paul) arrive as comments on one paul-questions task per card; a separate /backlog-run questions session with a 20 s watcher answers them - the main loop never does"
metadata:
  node_type: memory
  type: project
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-11-27T10:32:52.189Z
---

Built 2 Nov 2026 for Rupert (card 23258's protocol; DevOps-Link 5b0ae25, 8b83c96, edf9de3, 38bf1e6, 2cbc126 - local, Rupert pushes).

- A question is a `**Q<n> · T<t>.<s>** - ...` Markdown comment on the card's `Questions - <card title>` task (tag `paul-questions`, In Progress, Copilot Coding). The answer is a bot comment starting `**Q<n> answer:**`; a follow-up reopens it. `devops-link questions --json` lists unanswered ones (one WIQL when idle).
- The main loop excludes `paul-questions` tasks (inbox WIQL, `classifyInbox`, tick.ps1 stale-task query, tickproj.js). Old-style `Question - T4.3:` tasks stay on the main inbox until none remain, and the watcher never sees them (`devops-link questions` matches only the tag): answer them in the tick that lists them. On 2 Nov David's 23471 (runner still 1.23) waited a tick because I took it for fast-lane work.
- **Rupert starts it:** a new session, `/backlog-run questions`. `ncompass-backlog\paul-questions-watch.ps1` polls every 20 s, claims in `paul-questions-inflight.json` and exits 0 with one JSON line (3 after 8 h; 4 = another session owns the lane). Brief: backlog-run `references/questions-fastlane.md`. Idle costs no tokens.
- **The lane can die without anyone noticing.** Its watcher stopped on 25 Nov at 14:35, and 9 questions from David, Ben and Ian waited two days. My tick now runs `tick\lanecheck.js`, which prints `QUERY-LANE DOWN` when questions are waiting and the watcher isn't running. Relay it to Rupert straight away; never start the lane from the main session.
- Scratch task 23406 under 23393 is kept for the trial (proof: answered in 55 s).
- Answers fold into the Test Script as a rewording or a v1.2 `Tip:` line, same round, no Re-run.

- **Nobody reads the questions session (Rupert, 4 Nov).** Anything that needs a person - a decision, a suspected product fault, an open point an answer raised - goes on the [[cocoder-decision-queue-artifact]] as a `runwayDecisions` doc (`from: "questions"`, key `k<MMDD><slug>`, written directly, no page republish) or onto the card as a Queries task, in the same turn it comes up. Never leave it only in chat. The six 22452 points went on as k1104hr22452*.

Related: [[ncompass-guided-testing-test-scripts]], [[ncompass-backlog-queue]].

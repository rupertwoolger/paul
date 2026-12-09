---
name: fix-rounds-comment-dont-add-tasks
description: "Fix rounds and repeat automated runs comment on the card's existing Coding / Automated Testing task - never raise a second one (Joe, Rupert agreed 3 Dec 2026)"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-12-06T22:15:18.966Z
---

On a fix round, never raise a new `Coding - ...` task. Add a comment for the round to the card's existing bot-owned Coding task: "Round N (task <send-back id>): what changed; head <sha>, PR <id>". Leave it Done. A later automated run likewise comments on the existing `Automated Testing - ...` task, never a "(round 2)" one. Create either task only when the card has none.

Review, Test, Merge and Update release notes tasks are unchanged. A Done Code Review is never reopened: raise a fresh one. An open one is handed back to the reviewer as [[review-comments-handback-process]] says (9 Dec). Agent-brief 10.2 step 7 says never reopen a Done task. On 6 Dec I wrongly told agents to reopen 20015 (1184), 25291 (17544) and 21999 (21405). They already reuse an open task, or are raised fresh for the person.

**Why:** Joe, 2 Dec 2026: cards with lots of iteration (the Projects WebUI card had dozens of Done Coding tasks) made it "very hard to find the tasks that are actually active". Rupert passed it on and agreed on 3 Dec.

**How to apply:** done in backlog-run SKILL.md (fix-round task block), agent-brief.md section 10.2, test-scripts/AUTOMATED-TESTING-TASK.md and the autotest-1201 brief. Any new brief I write for a fix round or automated run must say "comment on the existing task". Related: [[task-code-review-reuse-changes-state]], [[ncompass-devops-task-breakdown]].

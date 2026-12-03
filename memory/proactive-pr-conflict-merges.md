---
name: proactive-pr-conflict-merges
description: "When open PRs conflict with their target, merge the target in and push without waiting for the developer to ask (Rupert, 19 Nov 2026); brief at triage-tmp\\conflicts-1119\\brief.md"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-11-19T20:40:57.701Z
---

When the runway or a check shows open pull requests in conflict with their target, **fix them proactively** -
don't wait for the developer or reviewer to ask (Rupert, 19 Nov 2026: "help fix those rather than wait").

**Why:** a conflicted PR cannot be reviewed or merged, and the request to update it used to cost a round trip
through a developer each time.

**How to apply:**
- Re-check live with `git merge-tree --write-tree --name-only origin/<tgt> origin/<src>`; the runway's `merge: conflicts` is last night's.
- Agents follow `C:\Users\RupertWoolger\.claude\ncompass-backlog\triage-tmp\conflicts-1119\brief.md`: merge only (no rule sweep),
  one worktree per agent (disk ~90% full), build, commit locally, stop at RULES-CHECK READY.
- I verify each with `git show --remerge-diff <merge>` (check any side dropped wholesale against what that side changed
  since the merge base), then CLEAR; the agent pushes and comments on the card.
- A design call (two behaviours for one rule), or a shared-ID or schema-step clash, goes back to the developer or Rupert,
  and onto the Decision Queue.
- Leave PRs into long-dead release branches (e.g. Joe's 3004 into 1116) to their owner.

1121 retarget run 19 Nov evening (Rupert: retarget only all-placeholder-card PRs; 11.20/other versions to DQ k1119retarget1120left): 120 retargeted, 29 of 32 conflicts pushed by 4 parallel agents; left 3887 (Neil's bundle), 3871/3814/3258 on DQ (k1119conf18296/4165/18939).
First run 19 Nov: 10 of 12 pushed. 3400 (18987) stopped on the reallocation flow (DQ k1119realloc18987). Related: [[rules-check-before-push]].

---
name: merge-gate-shared-branches
description: "Cards that share a branch or PR merge only when all have passed testing: merge-gate.js adds a merge-hold task to each passed card and keeps its Merge task in To Do (Rupert, 9 Dec 2026). On since 9 Dec 2026."
metadata:
  node_type: memory
  type: project
  originSessionId: dd813615-3a85-46ff-bdb6-ca180e66aff8
  modified: 2026-12-09T14:51:01.620Z
---

Rupert's idea, 9 Dec 2026, after the Dalzells branch (NCompass PR 4062 plus Sync Tool PR 4063) was found with four Merge tasks at Ready to Start (22682, 22683, 22685, 22688) while 9672, 22686 and 22687 were still in testing.

**How it works:**
- **Grouping.** `ncompass-backlog\merge-gate.js` groups active PRs that share a repository and branch, or that share a linked card (union-find).
- **A card's status:**
  - *passed*: a Done Test task, and no open Test, Failed Testing, Queries or Expand Test Script task;
  - *testing*: anything short of that;
  - *untested*: no Test task at all, as with umbrella cards like 22563 or the eSign cards. Untested cards are never waited for.
- **Holding.** Each passed card whose group still has cards in testing gets the task "Activate Merge when the branch's other cards have passed testing - <card>". The task is assigned to Copilot Coding, In Progress and tagged `merge-hold`, and its description links the cards still in testing. The card's Merge task goes from Ready to Start back to To Do, with an @-mention comment and a Teams message. If the Merge task is In Progress, the script only warns, once.
- **Releasing.** When every card in the group has passed, the script moves the held Merge tasks to Ready to Start, @-mentions their assignees and closes the hold tasks.

**Wiring.** It runs from tick.ps1 after done-sweep, at most every 30 minutes, and prints MERGEGATE lines. tick.ps1's bot-In-Progress query excludes the `merge-hold` tag. The SKILL.md tick-line list describes the MERGEGATE output.

**Off switch.** The script does nothing until `merge-gate-state.json` has `"enabled": true`, because its first real run moves the four Dalzells Merge tasks. Dry run: `node merge-gate.js --dry-run`. **Switched on 9 Dec 2026 at 14:54 (Rupert).** The first run held 22682, 22683, 22685 and 22688 (hold tasks 25769-25772; Merge tasks 24739, 24752, 24852 and 24744 back to To Do, Joe @-mentioned), waiting for 9672, 22686 and 22687.

**Test Tools.** Card 25767 asks Test Tools to treat an open `merge-hold` task as a merge blocker, and ideally to check the sibling cards at pass time. The same card covers closing the Questions task when a round passes.

**Why:** a merge carries every card on the branch, so the merge must wait for the slowest card's testing.

**How to apply:** never close a merge-hold task by hand; the script releases it. Related: [[ncompass-dalzells-package-22563]], [[coding-version-sweep]].

---
name: test-tools-combined-build
description: "David tests Test Tools from one combined branch (feature/25156-combined-test-tools-build) = master + every open Test Tools PR; refresh it whenever a PR or master moves (Rupert, 1 Dec 2026)"
metadata:
  node_type: memory
  type: project
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-12-02T17:09:24.960Z
---

Rupert wants David to get one Test Tools build with "all the latest stuff in it" rather than one build per card (1 Dec 2026). The branch is `feature/25156-combined-test-tools-build` in NCompass Test Queue: master plus every open PR into master, merged oldest first. The first cut had head c9a83f11f4 (4035, 4060, 4096, 4073, 4098, 4101), with a full self-check of 1255/1 (the 1 is the compact-view docking check, which also fails on master on this PC's 2880x1920 screen). **Refresh 1 Dec evening:** head 9885495233 = master 9ab176a569 + 4035 2f4aa7fd0c, 4060 dad14ff22e, 4096 a7abdeaa69, 4073 3d89a0258c, 4098 532e775739, 4101 f7d24adc09, 4102 (25191, `feature/25191-ncompass-test-tools-installing-a-build`) 1f0533e575 last; no conflicts; self-check 1286/1; build run 6771 succeeded, version 1.26.9831.32091. The 24714 page checks (Unblock / Pass frees) can flake in a full run - they run straight after the 24322 WebView checks; re-run before calling it a merge fault.

- **Refresh** whenever a Test Tools PR or master moves (a fix round, a merge): run `ncompass-backlog\triage-tmp\25156-combined\refresh-combined.ps1` in worktree `C:\Work\ntq-combined`. Then rebuild, run the full self-check and push with the bot credentials. A new Test Tools PR gets merged in too.
- **No PR.** The branch never gets a PR. Its build is queued only when Rupert asks (the bot queues it with its own PAT via `triage-tmp\25156-combined\queue-run.js`, which also polls to completion).
- **Each card keeps its own PR** for review and merge; the combined branch is only what David installs.

**Rupert, 1 Dec 2026:** the bot queued the first combined build itself (pipeline 47 "NCompass Test Tools", run 6764, `publishBranchBuild` true) with its own PAT, at Rupert's request. "If David says it's working OK, merge all of that back into master": on David's OK, complete the PRs into master in the same order as the combined branch (4035, 4060, 4096, 4073, 4098, 4101, 4102), resolving conflicts as the combined branch did, so master equals the combined build. 4098's route stays switched off.

**2 Dec 2026 - all seven PRs merged into master** (Rupert's instruction; master 441b7f4) and their cards closed. The combined branch is now master + the **only open Test Tools PR, 4112** (card 25304, `feature/25304-next-item-bulk-acknowledge-pending-review`): head 2efbf34, builds, 25304 self-check 36/0. Its build has NOT been queued (last run 6771 was 9885495). `refresh-combined.ps1` still hard-codes the seven merged branches, so it will not pick up 25304 or any later PR - merge new PR branches by hand (or update the script's branch list) until it is fixed.

**How to apply:** after any Test Tools fix round or new Test Tools PR, refresh the combined branch in the same session and tell Rupert a new build is needed.

---
name: ncompass-1117-skipped
description: "11.17 will never be released (Rupert, 2026-10-20): its features ship in 11.18; all 126 non-removed 11.17 cards moved to Coding Version 11.18, code/PRs/branches deliberately untouched"
metadata:
  node_type: memory
  type: project
  originSessionId: f80bd07e-1bd5-4847-9285-ff1e7d7090fe
  modified: 2026-10-20T15:26:05.157Z
---

Rupert decided on 2026-10-20 to skip releasing NCompass 11.17 and ship those features with 11.18. The same day, all 126 cards with Coding Version 11.17 (103 Done, 12 In Progress, 10 Procedure Guides Only, 1 Queries) were set to 11.18 as the bot. The 8 Removed cards were left on 11.17.

**Why:** fewer releases to test and support.

**How to apply:** don't plan, test-route or chase work against 11.17. The `releases/1117` branch, its open PRs and the forward merges were left alone by instruction ("only the devops cards"). So a card now on 11.18 may still have a PR targeting `releases/1117`, and that is expected. The Release Runway config (`runReleaseBranches`) and the knowledge-file rule "land on every live releases/* branch" still count 1117 as live. Ask Rupert before dropping it from either.

Related: [[ncompass-pending-version-flow]], [[knowledge-files-per-release-branch]], [[ncompass-release-capacity-fields]].

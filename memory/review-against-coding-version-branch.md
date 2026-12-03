---
name: review-against-coding-version-branch
description: "When reviewing or bringing an existing card's branch up to date, compare and merge against the release branch its Coding Version targets"
metadata:
  node_type: memory
  type: feedback
  originSessionId: a4d3d4b6-6bed-46f4-bf10-e0f16ebcc2bf
  modified: 2026-10-10T07:37:11.593Z
---

When reviewing, fixing or catching up an existing card's branch (for example "review/fix the code and progress to code review"), check it and merge it against the release branch the card's Coding Version resolves to (11.18 → releases/1118). Do not use the run default, and do not just assume the PR's target branch.

**Why:** Rupert, 2026-10-03, while 20238 and 19108 were being reviewed: "You should check them against the branch their coding version targets." Earlier the same week, 21343 had to be moved from 1120 to 1118 after the fact.

**How to apply:** read the Coding Version from the card first and resolve it with `devops-link release`. If the PR targets a different branch, flag the mismatch rather than silently picking one. See [[ncompass-backlog-queue]].

**Since 2026-10-10:** a card whose Coding Version is `Next Release After Tested OK` (the placeholder) is reviewed and merged against the **schema branch** (`runSchemaBranch` in backlog.json), and its PR targets that branch until the Merge task chooses the release. A numeric version still means that release. See [[ncompass-pending-version-flow]].

---
name: schema-worktree-shared-sweep
description: "C:\\Work\\nc-schema is shared by concurrent sessions and `schema commit` sweeps every changed allowed path - never leave an edit sitting there uncommitted"
metadata:
  node_type: memory
  type: project
  originSessionId: 72dfeb40-ac3a-43c6-afc5-5342b43a877a
  modified: 2026-10-26T12:08:41.393Z
---

`devops-link schema worktree` hands every session the same `C:\Work\nc-schema` checkout, and `schema commit` stages every changed file on its allowed list. On 2026-10-26 a two-line note I appended to `Libraries/NCompassLib/CLAUDE.md` (#23177) was swept into another session's ncFunctionCode reservation commit `f7ccf0de13` (card 23168) and pushed to releases/1119 within seconds - right content, wrong commit.

**Why:** the worktree is shared state with no lock; anything uncommitted there belongs to whoever runs `schema commit` next.

**How to apply:** run `git status --short` in nc-schema first and stop if anything you did not write is changed (another session is mid-reservation). Make the edit and run `schema commit` in the same step, with no pause between them. Related: [[parallel-agents-scratch-folders]], [[knowledge-files-per-release-branch]].

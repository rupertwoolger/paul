---
name: build-subagents-propose-notes-only
description: Backlog build subagents must not edit CLAUDE.md / copilot-instructions.md on the feature branch - they return proposed notes and I commit them to the schema branch
metadata:
  node_type: memory
  type: feedback
  originSessionId: a4d3d4b6-6bed-46f4-bf10-e0f16ebcc2bf
  modified: 2026-10-05T06:23:03.900Z
---

Build subagent briefs must say: "Do NOT edit CLAUDE.md, copilot-instructions.md or any .claude/ file. If you find a note worth recording, put its exact text in your report under 'Proposed repo note'."

**Why:** The repo CLAUDE.md tells every agent to record knowledge notes, so build agents keep committing them on the feature branch. This happened on 16004 and 19108, then on 21333 and 21619 on 2026-10-05. Knowledge-file changes belong only on the schema branch, via `devops-link schema commit` from C:\Work\nc-schema. Each slip costs an amend or reset before push, or a revert after it.

**How to apply:** add the line above to every build or fix-round brief. When a report proposes a note, judge it and then commit it to the schema branch. Defer it if it depends on unmerged code or an unverified fix. See [[ncompass-backlog-queue]] and [[knowledge-files-per-release-branch]].

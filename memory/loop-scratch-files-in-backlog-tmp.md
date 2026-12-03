---
name: loop-scratch-files-in-backlog-tmp
description: "Unattended loop must write scratch files (comment HTML, Run Log JSON, devops-link output) under ~/.claude/ncompass-backlog/triage-tmp, never %TEMP% - a %TEMP% write stalled the loop on a permission prompt for 10 hours"
metadata:
  node_type: memory
  type: feedback
  originSessionId: b18fa1fe-1050-432d-b922-297b83364fd3
  modified: 2026-10-15T22:44:40.413Z
---

Write every scratch file the backlog loop makes (comment HTML, Run Log entry JSON, redirected devops-link output) under the existing `~/.claude/ncompass-backlog/triage-tmp\` folder, never `%TEMP%` or the session scratchpad.

**Why:** on 15 Oct 2026 a Run Log JSON written to `%TEMP%` (plus reads in new `C:\Work\nc-*` worktrees) raised a permission prompt at ~13:20 that nobody answered until 23:43; six inbox items piled up. Rupert: "we need to sort this so you can run uninterrupted but safely". The classifier refuses my own edits to `~/.claude/settings.json` (Self-Modification), and also refused creating a new folder under `~/.claude/ncompass-backlog`, so use folders that already exist and let Rupert add any allow rule himself.

**How to apply:** use `triage-tmp\` for all loop scratch files. Extra worktrees under `C:\Work\` are only covered once Rupert adds `C:\Work` to additionalDirectories; until then do work in `C:\Work\nc-agent`. Never try to edit settings.json to widen permissions; give Rupert the exact lines instead. Related: [[cocoder-identity-rules]], [[parallel-agents-scratch-folders]].

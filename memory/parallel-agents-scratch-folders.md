---
name: parallel-agents-scratch-folders
description: "Give each parallel subagent its own scratch subfolder and prefix; sibling agents sharing one folder clobbered each other's temp files (2026-09-21)"
metadata: 
  node_type: memory
  type: feedback
  originSessionId: 914d7cc9-e06b-4aa1-a26d-c22306c8770e
  modified: 2026-10-28T15:03:42.915Z
---

When fanning out several subagents that write intermediate files, give each its own subfolder (or a per-agent filename prefix) under the scratchpad, and say so in the brief.

**Why:** on the 21199 terminology sweep (2026-09-21) all eight agents shared `scratchpad\inv\`; agent B's generic `cnt.sh` helper was overwritten mid-run by a sibling's file of the same name and it had to restart with `B_*` prefixes. Also: a very long Bash heredoc (~45 KB) fails at spawn with `ENAMETOOLONG` in this harness - write big files with the Write tool, not a heredoc.

Also (23 Oct 2026, 22959): in the PowerShell tool, `[System.IO.File]::...` resolves a relative path against the process cwd (C:\Work\nc-agent), not the shell's `cd` - an agent working its own worktree wrote into nc-agent while a sibling was building there. Briefs for agents in a non-default worktree must say "use absolute paths for every file write".

Also (28 Oct 2026, 23312): a stale `build.ps1` left in the scratchpad root by an earlier agent (aimed at nc-20066) was run by a later agent and took the build lock. Never leave generic script names in the scratchpad root.

**How to apply:** in the shared brief, state "write only under `<scratch>\<agent-letter>\`"; keep the final inventory file names distinct per agent (already done); use Write for any file over a few KB. Related: [[ncompass-item-naming-audit-21199]].

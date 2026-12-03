---
name: agent-brief-reference
description: "Fix-round and single-card build agents are pointed at backlog-run/references/agent-brief.md (~8.5k tokens), never the 123 KB SKILL.md - token cut agreed with Rupert 10 Nov 2026"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-11-10T18:32:01.613Z
---

Every fix-round or single-card build agent brief uses this line instead of "follow SKILL.md":
`Follow C:\Users\RupertWoolger\.claude\skills\backlog-run\references\agent-brief.md (not SKILL.md); this brief overrides it where they differ.`

**Why:** Rupert, 10 Nov 2026. Usage review showed ~11k agent calls a week each carrying the 123 KB skill (~30k tokens) in context. Agent-brief.md (35 KB) holds only what agents need: environment, identity/push, worktrees, base branch, shared IDs, builds, note fields, hand-back tasks, hard rules, report.

**How to apply:** every Agent brief for a card. Keep briefs short and specific; don't paste repo rules the brief already points at. The main loop still follows SKILL.md itself. Related: [[loop-wakeup-rollover]] (event-driven watcher), [[build-subagents-propose-notes-only]].

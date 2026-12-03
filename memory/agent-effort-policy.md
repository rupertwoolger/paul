---
name: agent-effort-policy
description: "Rupert's standing instruction (10 Nov 2026) for the Agent tool's effort parameter, by kind of work - pass it explicitly on every agent; main session at medium"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-11-10T18:44:13.332Z
---

Rupert's instruction for the Agent tool's `effort` parameter (10 Nov 2026). Always pass it explicitly. Writing "effort high" in the brief text does nothing.

- **high:** coding of every kind (single-card builds, fix rounds, failed-testing rounds, PR-comment rounds, review fixes), code reviews, and scoping or design research.
- **medium:** the Release Runway full run, BAW customer summaries, read-only code questions ("would X sync?"), triage, and KB or documentation drafting.
- **low:** web or doc fetches and mechanical lookups.
- **Model:** Opus by default; Fable for Fable-tier cards. The runway stays on Opus.
- **This main session:** medium (Rupert sets it). Heavy thinking goes to agents. Small decisions stay here, because a new agent costs about 50k tokens before it does anything.

**Why:** Rupert sees a clear quality difference between low, medium and high in coding output, and wanted the most suitable model and effort per job. Before 10 Nov no effort was passed, so agents ran at their defaults.

**How to apply:** every Agent call. Related: [[agent-brief-reference]].

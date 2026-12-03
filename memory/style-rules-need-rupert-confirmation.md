---
name: style-rules-need-rupert-confirmation
description: "A coding-style rule requested by another developer (review comment, PR thread, feedback task) is never landed in repo instructions, skills or memory - or swept across code - until Rupert confirms"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-11-10T11:22:53.521Z
---

When another developer (Neil, Joe, anyone) asks through code review or feedback for a new or changed coding-style rule, or says "I already added notes about this", ask Rupert before:
- adding, changing or removing it in `.github/copilot-instructions.md`, `CLAUDE.md`, `.claude/rules`, a skill or memory;
- applying it beyond the lines that reviewer flagged on their own PR.

Meanwhile, fix only the flagged lines, and hold even those if they contradict a rule already in the instructions. Ask on the Decision Queue, or in chat when Rupert is there. Quote the request and the exact rule text, and tell the reviewer it is with Rupert.

**Why:** Rupert, 10 Nov 2026. A 5 Nov reviewer note ("no type prefix", Neil, PR 3868) was landed without asking and contradicted a core house rule: local variables keep type prefixes. On 10 Nov a fix agent then stripped prefixes across PR 3911.

**How to apply:** every PR-inbox or send-back round, and every fix-round brief. The rule is also in backlog-run SKILL.md *Hard rules*. Related: [[knowledge-files-per-release-branch]], [[build-subagents-propose-notes-only]].

---
name: rules-check-read-rules-from-target-branch
description: "In a rules check, judge style against the PR target branch's copilot-instructions, never the session checkout's loaded CLAUDE.md"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-12-09T08:46:44.118Z
---

When I rules-check a diff, the coding rules come from `git show origin/<target>:.github/copilot-instructions.md` (and the agent brief), not from the CLAUDE.md/copilot-instructions loaded into this session - the session checkout sits on an old branch whose rules are out of date.

**Why:** 9 Dec 2026, 23524: I flagged early returns as breaking "If/ElseIf chain, not early returns" (the pre-1121 rule in this checkout). The rule since 30 Nov (Joe and Rupert, releases/1121 on) is "return as soon as the answer is known". The builder obeyed me, made the code worse, and I had to revert it (d9b2685532).

**How to apply:** before citing a style rule in a rules check, grep it on the target branch; where the brief and the loaded instructions disagree, the brief and the target branch win. See [[rules-check-before-push]].

---
name: manifest-stamp-standing-approval
description: "Standing approval (2026-10-08) - when a build subagent is refused only the notes manifest.json write or devops-link notes stamp, do those two steps myself and say so in the report"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 6fa74caa-cfea-418c-b197-8f40283875b6
  modified: 2026-10-08T13:45:48.463Z
---

When a backlog build agent's **only** refused steps are writing `.devops-link\notes\<id>\manifest.json`
and/or `devops-link notes stamp`, I finish those two steps myself (fix round: three appends with the
round's heading, no Draft Release Notes) and hand back as normal, saying in the report that I did.

**Why:** the permission classifier began refusing the manifest write as an "External System Writes"
action on 2026-10-07/08 (cards 22003 and 21997). Each time it stalled the hand-back until Rupert
approved. He gave a standing yes on 2026-10-08.

**How to apply:** this covers those two steps only. Anything else an agent was refused (pushes, card
writes, deletes outside its scratch folder) still goes to Rupert under the permission-laundering rule
in [[cocoder-identity-rules]]. Always check the stale round-1 manifest is replaced before running
`apply`, because it still lists Draft Release Notes under the old heading.

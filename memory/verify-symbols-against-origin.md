---
name: verify-symbols-against-origin
description: "The main checkout's releases/1119 can be far behind origin, so check \"does X exist\" against origin/<branch>, never the working tree"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 1507c454-b3bc-4d0f-9f64-d875f01102ec
  modified: 2026-11-02T13:53:26.194Z
---

Rupert's main checkout of releases/1119 was 159 commits behind origin on 2026-11-02. A background agent concluded that `DepartmentAncestry` (Libraries/NCompassLib/DepartmentAncestry.vb, #20069, added 26 Oct) did not exist, and wrote that into card 23417's spec. It was on origin/releases/1119 all along.

**Why:** the working tree only reflects Rupert's last pull. Specs and repo notes are judged against what is on the branch, and that is origin.

**How to apply:** before stating that a symbol or file is absent (or present) on a branch, `git fetch`, then use `git grep <pattern> origin/<branch>` or `git show origin/<branch>:<path>`. Put the same instruction in subagent briefs. Never pull or reset Rupert's checkout without asking. Related: [[ncompass-devops-link-env]] (the notes stamp `--base` uses the local ref, a similar trap).

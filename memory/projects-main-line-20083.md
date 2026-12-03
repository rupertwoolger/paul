---
name: projects-main-line-20083
description: "Projects line, 16 Nov 2026: Neil first named feature/20083-project-features main; Rupert then reversed it the same afternoon - 23168 (feature/projects-webui, PR 3830) is the single PR taken forward, with Neil's later changes merged INTO it"
metadata:
  node_type: memory
  type: project
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-11-16T14:21:48.687Z
---

**Final position (Rupert, 16 Nov 2026, about 14:50):** `feature/projects-webui` (PR 3830, card 23168) is the single Projects PR taken forward.
- Neil's branch `feature/20083-project-features` (PR 3929) is behind 23168.
- Everything Neil changed after 23168 was built is merged into 23168. Neil's design wins wherever both branches carry the same thing: the separate primary/additional assignee fields (23917), the EntityTimer table (step 6614, which replaces the Task timer columns 6497-6499), his 23906/24055 fixes, and his WebViewApi controllers.
- 23168 is then given a Fable review against the rules as a single PR.

**Earlier the same day:** Neil, via Rupert, had named 20083 the main line. This was the order of events:
1. `releases/1120` and `feature/projects-webui` were merged into the individual Projects branches (brief: `ncompass-backlog/triage-tmp/projects-merge/brief.md`).
2. PRs 3603 (21518) and 3340 (20107) were abandoned as redundant with 3830, and their review/merge tasks set Removed.
3. Neil closed 3933 (20102).
4. A review of 3929 posted 10 rule findings (threads 15288-15297) before it was stopped. Those findings are handled on 3830 after the merge.

**Neil's WebUI conventions:** confirmed on the doc https://claude.ai/artifact/2Pz3KX5DNBZiWGafTaqwby. A summary is in `triage-tmp/projects-review/brief.md`.

**Held note:** the PATCH-save note (`FinishPatchedColumns`) becomes true on the main line once 3830 lands.

Related: [[ncompass-projects-webui-23168]].

---
name: ncompass-card-split-pattern
description: "How a \"card split\" is run on an NCompass DevOps umbrella card - sibling Related cards, tags/owner to copy, and cocoder-skip on the parent"
metadata: 
  node_type: memory
  type: project
  originSessionId: e64c4b01-6173-4938-820c-b6105ad04b30
  modified: 2026-09-09T14:48:04.073Z
---

"Run the card split on N" means: turn the deliverables listed in card N's description (or in an
approved split proposal in its comments) into one card each. No skill covers this; the house
pattern comes from the 19304 split of 2026-09-07 (children 20619-20625) and the 19950 split of
2026-09-09 (children 20766-20770).

- Children are created with `devops-link create --type "Product Backlog Item" --sibling <parent>`
  — **Related, never child**: a PBI cannot parent a PBI, and `--sibling` inherits area and
  iteration. A standalone create with no `--sibling`/`--parent` 400s on `Custom.Owner` whatever
  value is given, so `--sibling` is the only reliable route anyway.
- Copy `Custom.Owner` (the person who raised the parent, not the assignee) and
  `Microsoft.VSTS.Common.Priority` from the parent; pass them as ONE semicolon-joined `--field`.
  `--tags "a,b"` and `--description-file` avoid `--field`'s semicolon split.
- Description house style: opens `Split from <parent> - <parent title>.`, then Background / Goal /
  What to do / Watch for / Done when, plus a **Sequencing** paragraph when one child must land
  first. Name the real forms and tables so the runner does not have to re-find them.
- **The umbrella keeps its CopilotAuto tag but gets `cocoder-skip`** so `/backlog-run` stops
  picking it up as work in its own right. Leave the parent's state and assignee alone.
- Post a comment on the parent listing the new ids, the sequencing, and which child (if any) is
  deliberately parked — the split is otherwise invisible to whoever raised it.
- The queue query ("Work to start next for CopilotAuto", `bed6d905-…`) needs
  `CopilotAuto` AND (`BAW` OR Priority=1), state not in Removed/Done/In Progress, and **no open
  child tasks** — so a fresh child card is picked up immediately. Verify with
  `devops-link query --id <guid>` after creating. See [[ncompass-devops-link-env]],
  [[ncompass-backlog-queue]].

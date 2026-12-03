---
name: task-code-review-reuse-changes-state
description: "devops-link task code-review/test with --state on a card that already has an OPEN review/test reuses it and changes its state (and ignores --description) - check first, comment instead"
metadata:
  node_type: memory
  type: feedback
  originSessionId: b18fa1fe-1050-432d-b922-297b83364fd3
  modified: 2026-10-31T13:51:28.351Z
---

`devops-link task code-review <card> --state "To Do"` (and the same for `task test`) REUSES an open task of that kind and sets its state, ignoring `--description`. On 16 Oct 2026 this moved Joe's In Progress review 22457 (22383) to Ready to Start, and Ian's Ready to Start review 19933 (16934) to To Do - both had to be put back by hand.

**Why:** the fix-round recipe assumes the previous round's review is Done; mid-review hand-backs (reviewer still working) are common now.

**How to apply:** before a fix-round hand-back, list the card's tasks (`devops-link tasks <id>`). If a Code Review is already open: do NOT call `task code-review`; comment the round's details on that task and leave its state alone (Ready to Start stays, In Progress stays). Only create via `task code-review` when no review is open. Same check for Test (comment, don't re-state). **Queries too** (31 Oct 2026): `task queries 19744 --assign "Ben Barter"` reused Duncan's unrelated open Queries 23296 and reassigned it to Ben; for a new question when one is already open, use `devops-link create --type Task --title "Queries - <topic> - <card title>" --parent <card> --assign <who> --description-file <md>`, then `state --state "Ready to Start"` (create makes it To Do). `create --description-file` renders markdown as HTML with literal `**` (2 Nov): create with a one-line description, then `update <id> --field System.Description --file <md> --format markdown --mode overwrite`. Related: [[notes-replace-not-append-on-open-cards]].

---
name: spec-cards-need-review-task
description: "Every card I raise or update with a spec/proposal for review gets an open \"Spec Review - <title>\" Task on the reviewer (Ready to Start) - a spec with no task never shows on anyone's list (Rupert, 23 Oct 2026)"
metadata:
  node_type: memory
  type: feedback
  originSessionId: b18fa1fe-1050-432d-b922-297b83364fd3
  modified: 2026-10-23T10:44:13.823Z
---

When I write a spec, proposal or mock-ups onto a card for someone to review, I always create a child Task "Spec Review - <card title>" assigned to the reviewer, in **Ready to Start**, with a one-line description pointing at the AC and its open questions. Do this in the same run that writes the spec, and say the task id in the report. Every spec/build brief to an agent must include this step.

**Why:** Rupert, 23 Oct 2026: "The cards where you've raised a spec for review - can you make sure you add a Task assigned to whoever is doing the review, so it shows on their list?" Developers work from Tasks in Ready to Start/In Progress; a 14-day sweep found bot-raised spec cards (e.g. 22384/22407/22408, 22546/22547, 22705, 22855/22857) with no open task.

**How to apply:** reviewer = whoever the card/memory note/comments name, else the card's Owner, else Rupert. Never duplicate an open review task. When the reviewer answers and the spec is revised, close or reuse per [[task-code-review-reuse-changes-state]] rules and raise a fresh review task only if another review is wanted. See [[card-spec-as-implemented]].

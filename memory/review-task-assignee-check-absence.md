---
name: review-task-assignee-check-absence
description: "New Code Review tasks default to the card's Assigned To - check that person is in (steering absences) and use the previous round's reviewer otherwise"
metadata:
  node_type: memory
  type: feedback
  originSessionId: b18fa1fe-1050-432d-b922-297b83364fd3
  modified: 2026-10-26T10:51:18.508Z
---

`devops-link task code-review` assigns the card's Assigned To by default. On 26 Oct 2026 the 20066 fix-round review (23141) landed on Neil, who was off until 2 Nov, although Joe had reviewed the previous round. The runway refresh caught it.

**Why:** a review on someone who is away blocks the test and the merge for days, and nobody sees it until the runway flags it.

**How to apply:** after creating a Code Review task, check the assignee against the steering file's absences (`release-runway-steering.json` people.scheduleExceptions / [[ncompass-team-working-pattern]]). If they are off, assign the previous round's reviewer (or the reviewer Rupert has steered work to) and comment why.

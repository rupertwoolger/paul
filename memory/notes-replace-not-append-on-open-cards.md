---
name: notes-replace-not-append-on-open-cards
description: "On a card that is still open, Internal Release Notes and Notes for Testing are REPLACED each round with how it works now (testing notes flag what changed since the last round); only Coding Notes append"
metadata:
  node_type: memory
  type: feedback
  originSessionId: b18fa1fe-1050-432d-b922-297b83364fd3
  modified: 2026-10-16T13:16:31.304Z
---

When a round changes a card that is still open (fix round, review changes, tester follow-up):
- **Internal Release Notes**: overwrite the field with a complete description of how the feature now works, covering every round so far. Never append a delta.
- **Notes for Testing**: overwrite with the full current test plan, and include a clearly headed "Changed since the last test round" section naming what changed and which earlier steps it affects. Carry over anything a tester added (e.g. David's own checks).
- **Coding Notes**: still append, with a dated round heading (that is the history).

In manifests: `InternalReleaseNotesandLifecycle` and `NotesforTesting` use `"mode": "overwrite"` with no heading; `CodingNotes` stays `append`.

**Why:** Rupert, 2026-10-16: appended rounds left Support and testers reading a stack of deltas instead of how the thing actually works.

**How to apply:** every subagent brief that writes notes, and every `devops-link apply` of a fix-round manifest. Related: [[card-spec-as-implemented]], [[manifest-stamp-standing-approval]].

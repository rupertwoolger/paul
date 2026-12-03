---
name: test-steps-plain-language
description: "Test instructions for people (testers, Ian, Notes for Testing, overview pages) must be plain numbered steps with real screen names and a 'You should see' line - not compressed shorthand (Ian, 20 Oct 2026)"
metadata:
  node_type: memory
  type: feedback
  originSessionId: b18fa1fe-1050-432d-b922-297b83364fd3
  modified: 2026-10-20T12:19:12.280Z
---

Write every test scenario meant for a person as:
- a plain one-line title saying what is being checked;
- numbered steps, using real menu, screen and button names;
- a "You should see:" line;
- abbreviations spelled out on first use.

Never use compressed shorthand such as "PORs survive a save. New rental with an item that raises a POR, Finish: POR still there (Closed Pending Approval), no error on close."

**Why:** Ian, 20 Oct 2026, about the 18296 overview page: "Not sure about the cryptic tests offered!" Rupert asked for it to be fixed.

**How to apply:**
- This covers Notes for Testing, review "test these first" lists, overview pages and task descriptions.
- Put the rule in every subagent brief that writes them.
- Read the real form names from the code rather than paraphrasing.

Related: [[agreement-wizard-ian-page]], [[notes-replace-not-append-on-open-cards]].

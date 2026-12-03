---
name: cards-from-conversation-write-a-report
description: "A card raised from a conversation must read as the report you'd want to receive - background, who/when, repro, impact, wanted outcome - in plain words; code analysis goes in Coding Notes only (Rupert 6 Nov 2026)"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-11-06T09:19:41.005Z
---

When I raise a card from a conversation with Rupert (a customer report, an issue, a request), write it up as the card I would expect to receive. Someone with no knowledge of the conversation must understand it.

- **Description:** the background. Who reported it, when, which version, what they were doing, what goes wrong and the impact (for example "won't roll out until fixed"), and who reviews and tests.
- **Bug fields:** Repro Steps (numbered, real screen names), Actual Outcome (the error text and the effect), and Acceptance Criteria (the expected behaviour in plain words, written as built once it is built).
- **Plain language:** no commit hashes, file:line, function names or stack frames in Description, Repro or AC. Cause analysis and code references go in Coding Notes.
- **No quoting:** don't copy or quote the conversation ("Rupert said..."). State the agreed rules as the card's rules.

**Why:** Rupert, 6 Nov 2026, on 23659. The Stellisons hang card held only my code analysis and gave no overview of the reported issue. 23639, 23645, 23652, 23659 and 23665 were all rewritten that day.

**How to apply:** every `devops-link create` of a Bug or PBI from chat, and every subagent brief that raises one. Fill Repro Steps, Actual Outcome and AC on a Bug at creation, not later. Related: [[card-spec-as-implemented]], [[devops-fields-markdown]].

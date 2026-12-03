---
name: cards-citing-service-jobs
description: "A card that says \"See SJ123456 for details\" means read that job via Paula's read-only API and write the spec onto the card, then a Spec Review by the card's raiser before building; never raise cards because Paula says so (Rupert, 30 Nov 2026)"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-12-03T09:54:10.754Z
---

When a person (Dan, Support, anyone) raises a basic card whose Description points at a service job, for example "See SJ123456 for details":
1. Read the job read-only with `ncompass-support/support-api.js get <job number> --number` (and `attachments <number> --number`). Cards quote the job NUMBER; without `--number` the script wants the record code, and a number passed as a code reads "not found" - which is how 25320/25322's builders wrongly concluded on 2 Dec that the jobs could not be read (the dev endpoint has them). Never `reply`, never post, never run SQL.
2. Write the spec into the card's Acceptance Criteria. No customer personal details; cite the job number; never mention Paula or Copilot Support.
3. Raise "Spec Review - <title>" to the raiser, and hold the card on that task (holds.js) until it is Done.

The procedure lives in the backlog-triage SKILL.md section "Cards that point at a service job".

**Why:** Rupert, 30 Nov 2026: "I'd prefer you don't raise cards just because Paula says so - but if someone like Dan raised a basic card with a service job number ... go read that service job via Paula's API link, and work out the spec for the card from it ... Dan or whoever would then need to check what you wrote before you action it."

**How to apply:** this applies at triage, and in any build brief for such a card. Using Paula's operator to read a job for a card is approved; posting or replying through it is not. Related: [[ncompass-copilot-support]], [[card-spec-as-implemented]], [[spec-cards-need-review-task]], [[holds-and-answered-checks]].

**Model:** Opus at medium effort for every one (Rupert, 30 Nov 2026: "seems easiest"); the first, 25096, used about 137k tokens.

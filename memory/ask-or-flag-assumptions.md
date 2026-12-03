---
name: ask-or-flag-assumptions
description: "Ben and Rupert, 12 Nov 2026: never leave an unstated business decision only in the code - ask when it touches money, stock or what a customer sees; otherwise flag it as an Assumption on the test, in Coding Notes and the PR"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-11-12T12:38:30.127Z
---

**Rule (Ben Barter and Rupert, 12 Nov 2026):** when a card leaves a rule open and the code has to decide it, Cocoder either asks or flags the decision so testers can see it.

**What happened:** Ben found that on 22383, "two lines of 3 x ModelA" were priced together as 6 units, so they got the "5 or more" price. Nobody had asked for that. It showed up only in a Postman test he would never have touched, and he asked "what else are we going to miss?" Rupert agreed to add the rule to Paul's instructions.

**How to apply:**
- **Ask** when a reasonable person could want it either way and it changes money, stock or what a customer sees. Raise a Queries task or a card comment, and build the rest.
- **Otherwise decide, then flag it in three places:**
  - an `Assumption: <plain words> - please check this is what is wanted.` line straight after the test's tag line (Test Script format v1.2);
  - an **Assumptions** list in Coding Notes;
  - the PR description.
- **The runner shows it:** an amber "Assumption in coding" box, part of card 24011 (AC 17). A test that carries an Assumption is never folded away.
- **Where the rule lives:** `agent-brief.md` 9.2 and both Test Script format files.

Related: [[testers-read-plain-words-first]], [[automate-testing-to-clear-queue]].

---
name: automate-testing-to-clear-queue
description: "Rupert 11 Nov 2026: automate testers' mechanical checks (Playwright e2e on NCompassTest, unit/SQL tests) to clear the testing queue faster; after automating, overwrite the card's test estimate with the tester's remaining manual time"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-11-12T09:58:03.890Z
---

**What Rupert wants (11 Nov 2026):** clear the testing queue faster by automating the mechanical part of David Fogarty's test scripts. The first case was 22452, HR Analytics: Playwright e2e on NCompassTest. 76 of its 86 tests were automated and three defects found, and David's time dropped from about 9 h to about 2 h.

**How to apply:**
- When a card's testing is automated, overwrite its `Custom.EstimatedTestMins` with the tester's remaining manual time, using `devops-link estimate <id> --test-mins N --overwrite`. That estimate is the tester's time, not the time the automation takes. 22452 went from 720 to 120.
- **Best candidates:** WebUI/Anywhere cards, where the Playwright harness reaches the pages, and rule-heavy cards that can be covered by unit or SQL tests.
- **Poor candidates:** desktop WinForms screens, external systems and visual checks. These stay manual.
- **Credentials:** when a card needs credentials, ask the tester through a Queries task.
  - Sandbox credentials may be shared on the card. Rupert said this for DPD on 13613.
  - Real credentials go to Rupert, who sets them as environment variables.
  - Never store credentials in code, files or the repo.
- **Running the app or harness on Rupert's PC:** do it when he is away, or with his OK, because windows open. Use NCompassTest only (see [[ncompass-test-database]]).

- **Record each run as its own child Task (Rupert, 12 Nov 2026).**
  - Title: `Automated Testing - <card title>`. Never start it with "Test", or the Test Tools runner and the Release Runway mistake it for the tester's own Test task.
  - Assigned to Copilot Coding, and set Done when the run finishes. Never leave it in Ready to Start.
  - Its Description holds a plain summary of what was tested and what was found and fixed, and the reports zip is attached to it.
  - The tester's Test task gets only a one-line pointer to it. That comment must @mention the tester with real DevOps mention markup (`data-vss-mention="version:2.0,<identity id>"` in an HTML comment), so they get an email; being assigned the Test task sends no new one (Rupert, 12 Nov 2026).
  - Format: `ncompass-backlog\test-scripts\AUTOMATED-TESTING-TASK.md`.
  - 10 cards from 11-12 Nov were backfilled.
- **Ben (12 Nov 2026):** change testing only on 22383 for now. His other cards are on hold until he says otherwise.

Related: [[tests-real-rules-not-wording]], [[testers-read-plain-words-first]], [[one-ncompass-instance-at-a-time]].

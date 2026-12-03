---
name: nightly-automated-testing
description: "Nightly automated testing of David's Test tasks (Rupert, 1 Dec 2026): weeknights 01:13, runway order, stop at 6h of his time left or 2M tokens, defects get a fix round then a retest"
metadata:
  node_type: memory
  type: project
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-12-01T10:22:26.270Z
---

Rupert made the overnight test-automation trial (1 Dec 2026: 5 cards, David's time 380 -> 85 min, ~1.4M tokens) a weeknight routine. The procedure is in `ncompass-backlog\autotest-nightly\routine.md`. Cron `13 1 * * 1-5` starts it and `9 9 * * 1-5` sends the morning line; both are listed in session-crons.md.

- **Order and limits.** David's Test tasks in Backlog Priority order (the runway writes it), until the manual time left adds up to 6 hours or 2M tokens are spent.
- **Defects.** Every defect gets a "Coding - Failed Testing" task, then a fix round, then a retest the next night (Rupert chose this over reporting in the morning). The bot raises those tasks itself, so the inbox never lists them: the coordinator must start each fix round itself.
- **Daytime runs.** A one-off run like 22670 on 1 Dec uses no NCompass windows while Rupert is at the PC; it drives the code from a test harness instead.

**Why:** David's queue grows faster than he clears it ([[ncompass-release-capacity-fields]]); automation cut his time per card by about 78%.

**How to apply:** re-arm both crons in every new session. Never send a card to David whose fix round has not passed review.

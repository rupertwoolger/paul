---
name: usage-limit-up-to-100-before-reset
description: "Usage limits (weekly and Fable) may be run right up to 100% before their reset, never past it - pause the tier that is close, resume after the reset (Rupert, 30 Nov 2026)"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-12-03T11:46:53.892Z
---

Rupert's usage panel shows a weekly limit and a separate Fable limit, each with a reset time (Mondays 15:00 as of 30 Nov 2026). Spending up to 100% before the reset is fine; going past 100% is not.

**Why:** Rupert, 30 Nov 2026, with weekly at 86% and Fable at 91% two hours before the reset: "We can use up to 100% today before the 3pm reset, but don't want to go past 100%".

**How to apply:**
- A big Fable card uses about 500k tokens, so pause any Fable build once the Fable limit is above about 90%. Small Opus cards can carry on until the weekly limit is close.
- Pause the agent at a safe point: local WIP commit, locks released, RESUME line in its items file, nothing pushed.
- Start no new card on that tier until the reset, and set a one-shot cron a few minutes after the reset to resume it.

**2 Dec 2026, 23:50:** weekly was at 77%. Rupert has a reset available but must be present to use it, so the cap is **95% until he confirms the reset can be passed**. That night: start no new builds, let in-flight agents finish at safe points, and ask him for the % before anything big.

**3 Dec 2026, about 11:50:** weekly at 82%. Rupert said "You can do the ready queue too" and "keep going on anything that lands for you". The 95% cap still stands until he confirms the reset. Roughly 1% of weekly went on about 1M agent tokens overnight. Ask for the % again before a big batch.

Related: [[budget-estimate-overstates-usage]], [[fable-hold-2026-11-09]].

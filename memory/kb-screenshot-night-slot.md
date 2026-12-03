---
name: kb-screenshot-night-slot
description: NCompass windows allowed any time of day from 2 Dec 2026 (Rupert off this PC by day); KB screenshots in-flow; the 01:00-05:00 slot is only a fallback for kb-screenshots cards
metadata:
  node_type: memory
  type: feedback
  originSessionId: 46e6e072-e9ad-46a6-a1c0-03d7db404248
  modified: 2026-12-02T12:44:08.136Z
---

Rupert, 24 Nov 2026: "You could have 1am to 5am reserved every night for doing screenshots without needing to ask."
**Rupert, 2 Dec 2026:** he is moving off this machine in the daytime, so agents may open NCompass at any time for building, testing and KB screenshots - still one instance at a time under `C:\Temp\nc-desktop.lock`, on a safe `...Test` copy, never NCompassDev.

**Why:** KB pages went out without screenshots because desktop captures needed him to bring the app up; taking them in-flow (while the card is built, or when its page is published) saves a second set-up and a code survey later.

**How to apply:** KB writers follow `devops-work-item` references/kb.md *Writing from a run* (run it, mark-up screenshots, check every sentence) with the tools in `~\.claude\ncompass-backlog\kb-screenshots\tools\` (README has the traps). backlog-run step 5b launches the in-flow KB draft agent (`references/kb-draft-brief.md`) after the push; step 3e publishes the draft after the merge. The nightly slot (`kb-screenshots\nightly-brief.md`, cron `7 1 * * *`) only clears cards still tagged `kb-screenshots`. The pre-review test agent is still told "no NCompass windows" - offered to Rupert to change, not changed. Related: [[ncompass-test-database]], [[one-ncompass-instance-at-a-time]], [[headless-edge-screenshots]], [[rules-check-before-push]].

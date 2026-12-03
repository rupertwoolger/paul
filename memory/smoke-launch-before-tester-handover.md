---
name: smoke-launch-before-tester-handover
description: "Before handing a desktop build (Test Tools, NCompass) to a tester, launch the real exe once and check it stays up; self-checks and render switches never build the main window"
metadata:
  node_type: memory
  type: feedback
  originSessionId: bc43ac65-3f8a-4b9e-9e88-5e778cc46b72
  modified: 2026-11-02T10:03:10.004Z
---

Before a desktop build goes to a tester, launch the built exe once on this PC. Check that it is still running after about 25 s, that its title shows the new version, and that `errors.log` did not grow. Then close it.

**Why:** Test Tools 1.24 (23258) passed two Fable reviews, 444 self-checks and `--render` checks against real cards, yet it crashed on every start. `MainForm.RenderCustomers` called `IndexOf(Nothing)`. Every build agent was told not to open the live window, because loading the queue can request builds, so nothing ever built `MainForm`. Ben found it within minutes on 2 Nov 2026 (23268), and it cost a hotfix build.

**How to apply:**
- Make the smoke launch a hand-over step. It is safe on this PC: Test Tools' auto-trigger is off and its look-ahead is 0, so it only reads the queue.
- Give build agents the same step, or do it yourself before attaching a zip.
- Running the old exe beside the new one reproduces a crash: its error box pops up on Rupert's screen, so tell him first.

Related: [[ncompass-guided-testing-test-scripts]], [[testtools-build-pipeline]].

---
name: one-ncompass-instance-at-a-time
description: "Rupert 12 Nov 2026: never more than one NCompass instance running on his PC at a time, from any session or agent; serialise with C:\\Temp\\nc-desktop.lock held launch-to-exit"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-11-12T09:40:47.454Z
---

**Rule (Rupert, 12 Nov 2026):** only one instance of NCompass (NCompass.exe) may run on Rupert's PC at a time, never more, even from different sessions or agents.

**Why:** parallel test-automation agents each launch NCompass against their own database. Two instances fight over the shared WebView2 profile, the window helpers and the desktop.

**How to apply:**
- Every brief that may launch NCompass uses `C:\Temp\nc-desktop.lock`, held from launch to exit. A launch made only to upgrade a database counts.
- Before taking the lock, and again before launching, check `Get-Process NCompass`. If any NCompass is running, wait.
- Close NCompass and its msedgewebview2 children before releasing the lock. Never kill an instance you did not start.
- A lock older than 60 minutes is stale.
- Agents running in parallel also each use their own database copy: NCompassTest for one, `NCompass<card>Test` (the e2e harness refuses database names not ending in Test) restored from the .bak for the others. See [[ncompass-test-database]].
- Run desktop-heavy cards one after another, never several at once.
- Web services sites and API/SQL work need no lock.

Related: [[automate-testing-to-clear-queue]].

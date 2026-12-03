---
name: nc-launch-check-database-before-yes
description: "An NCompass launch must abort if locate-mdb fails, and stop if the login shows any database other than its own - 26 Nov 2026 an agent's launch fell back to NCompassDev and applied 18 feature ledger steps to it"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-11-26T16:25:31.031Z
---

When an agent launches NCompass.exe on its own database:
- **Abort on locate failure.** `e2e\runner\locate-mdb.ps1` refuses a database whose name doesn't end in `Test` and exits 1. NCompass then opens with no locate.mdb and silently falls back to **NCompassDev**.
- **Name the database `...Test`.**
- **Check the login screen before answering anything.** If its System is not the agent's own database, stop. In particular, never answer "Yes" to "database needs to be updated" without that check.

Put all three in every brief that allows an NCompass window.

**Why:** 26 Nov 2026, during the Dalzells screenshot run (22685/22686), the agent's database was named `NCompassDzShots`, so locate-mdb refused it. The script ignored the exit code. NCompass opened NCompassDev, and the script clicked Yes on the update prompt. 18 feature-branch ledger steps were applied to Rupert's NCompassDev: 22413, 23334, 22407, 22682, 22687, 22685 and 22686 tables, columns and views. ncConfig stayed at 6619. Rupert (26 Nov): leave NCompassDev as it is - no restore.

**How to apply:** add those lines to every NCompass-window brief. Related: [[one-nc-instance-at-a-time]], [[ncompass-test-database]].

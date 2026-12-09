---
name: ncompass-setup-installer-25503
description: "NCompass Setup installer (PBI 25503, 4 Dec 2026): decisions, branch stacked on 21700, draft PR 4136, open items (Sam's ACL query, 8.53 files round, KB 488 rewrite after merge, code signing)"
metadata:
  node_type: memory
  type: project
  originSessionId: 913ea900-f5a4-42ae-b6d1-03210e6ee3af
  modified: 2026-12-04T17:01:49.942Z
---

Rupert asked on 4 Dec 2026 for a streamlined NCompass install to replace KB page 488 (the 8.53 MSI, first run, Workstation Config, manual ACL/firewall/power, WebUpdate). Card **PBI 25503**, related to 21700; tasks: 25504 coding (Rupert), 25505 review (unassigned), 25506 test (Dan Hudson, after 21700), 25507 release notes, 25508 Queries for Sam Newsome (Users: Modify vs Everyone: Full Control - if no, he must justify), 25509 Dan attached `NCompass 8.53 Setup.zip` to the card.

**Decisions (Rupert, don't reopen):**
- The installer never creates Workstations rows or database code ranges; those stay manual. It only reads the customer DB.
- New installs get the customer's ExpectedBuild.
- Drop .NET 3.5.
- Keep the Access engine (ACE x86) and Crystal. When 64-bit Office is present, skip ACE and warn.
- Server role and RDS per-user setup are in v1. Existing `/TSC` sites are left as they are.
- MAPI is removed; the licence/DB-monitor log email follows the site's own Exchange or SMTP route, with no dialog.
- Unverified items are assumed not needed and listed for the tester: the NCompassWebBrowser .reg, PSConnect, PDF995 silent switches, STPadCapt, and the 8.53 hidden dialog.
- Code signing is out of v1. Rupert was told how to check Azure Artifact Signing.
- WiX v5 (free; v6+ carry the OSMF fee). Rupert asked whether WiX is the standard; answered yes, and he has not confirmed or overridden it.

**Build shape:**
- Branch `feature/25503-ncompass-setup`, cut from and PR'd into `feature/21700-auto-update` (stacked; retarget once 21700 merges).
- Worktree `C:\Work\nc-25503`.
- Projects: `NCompass.Services\NCompass.Setup` (+Tests); WiX in `Setup\Installer` with a DTF custom action; prerequisites listed in `Setup\Prerequisites\prerequisites.csv`.
- Silent install runs as a deferred SYSTEM action, with properties passed on stdin. A Windows-auth DB read therefore connects as the machine account, so silent installs need DBUSER/DBPASSWORD.

**State at end of 4 Dec:**
- Draft PR 4136 head ad374822eb. Strict MSI build with the 8.53 files under `Setup\Prerequisites`.
- OCX registration is harvested with heat. It includes MiscStatus but leaves out the borrowed ADO/VBRUN interfaces (IRecordset, IVBDataObject*, IRowCursor), by design.
- Test estimate 207 min. Automated Testing task 25549; harness branch `test/25503`.
- The 8.53 hidden "No" dialog was its custom action running NCLocationConfig.exe ("only for Calculus use" prompt).

**Open after 4 Dec:**
- Rewrite KB 488 only after PR 4136 and 21700 merge.
- A 21700 gap: nothing swaps in `NCompass.WebUpdate.new` on new layouts. Setup does it once; ordinary updates still need fixing in 21700.

Related: [[ncompass-webupdate-kb-draft]], [[ncompass-lead-server-update-plan]], [[sam-comms-via-devops]].

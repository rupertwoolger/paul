---
name: ncompass-test-database
description: NCompassTest on .\NCOMPASS is a copy of NCompassDev made 11 Nov 2026 for automated testing (22452 HR Analytics); NCompassDev stays read-only to Paul; reset from the copy-only .bak
metadata:
  node_type: memory
  type: project
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-12-06T21:16:27.226Z
---

**What it is:** on 11 Nov 2026 Rupert asked for a copy of his NCompassDev database as NCompassTest, "ready for" automating 22452's (HR Analytics) testing.
- **Instance:** `.\NCOMPASS` (SQL Server 2017+, Windows auth: `sqlcmd -S ".\NCOMPASS" -E -C`).
- **How it was made:** a COPY_ONLY backup of NCompassDev, restored with MOVE to `C:\SQL Data\MSSQL17.NCOMPASS\MSSQL\DATA\NCompassTest_data.mdf` / `_log.ldf`. Logical file names are still NCompass_Data / NCompass_Log.
- **Reset copy:** `C:\SQL Data\MSSQL17.NCOMPASS\MSSQL\Backup\NCompassDev_copyonly_20261111.bak`.

Also on the instance: NCompassWebUITest, the Playwright harness's throwaway database (card 23189). Its scripts refuse any database whose name doesn't end in "Test".

**How to apply:**
- NCompassTest is the test copy for automated or Paul-run testing, so writing to it is expected. Still ask Rupert before running the app or the harness on his PC (it opens windows).
- NCompassDev stays Rupert's: never write to it.
- SQL tip: `sys.databases` text concatenation hits a collation conflict on this instance. Select columns separately with `-s "|"`.

Related: [[ncompass-build-test-infra]].

**Agents restore from (23 Nov 2026):** `C:\SQL Data\MSSQL17.NCOMPASS\MSSQL\Backup\NCompassTest_copyonly_20261123.bak` - the 11 Nov copy upgraded by the releases/1121 build to schema 6619, with `FieldCall.PrimaryFieldCallCode` added by hand (the 11 Nov backup lacked step 6012's column; likely the 14-15 Apr Case 6012 collision) and all mail/Exchange/SMS settings blanked so sweeps cannot send. Each agent still restores its own NCompass<card>Test from it and drops it after. Refresh it again when the schema moves well past 6619.

**Agents restore from (24 Nov 2026, Rupert asked for an admin test operator):** `...\Backup\NCompassTest_copyonly_20261124.bak` = the 23 Nov backup plus operator **9001 `e2etest`** (Admin and Tier1-4 + Reports, its 9 SecurityEntry allows) copied from NCompassTest. The 23 Nov backup had NO e2e operators, so agents launching with `/user:9001:E2ETEST` lacked admin menus (22683 could not open Product Feeds). The 23 Nov file is kept for agents already running.

**Agents restore from (24 Nov 2026, late): `...\Backup\NCompassTest_copyonly_20261124b.bak`** = 20261124 + every outbound integration disabled by data (Schedule Mode Yes so the desktop never polls; no ServerGui machine; 18 Off/Test/LIVE switches Off - Euronics Evolution was LIVE; 30 passwords + 31 hosts/URLs/users blanked; feed schedules, ScheduleTask, supplier EDI, card terminal, carriers blanked/off). Why: a 22683 smoke launch's sweep tried to submit Miele EDI. Script + README: `triage-tmp\testdb-1124\make-test-copy-safe.sql` / `README.md` - re-apply on every refresh. Not gated by data: startup licence check, version/crash reporting to Calculus. Briefs point at 20261124b.

**Agents restore from (24 Nov 2026, latest): `NCompassTest_copyonly_20261124c.bak`** = 24b + WebUI e2e seed (workstation 9001 etc.); without it NCompass refuses operator 9001 ("This Workstation is not licensed"). Refresh recipe: restore, make-test-copy-safe.sql, then e2e/db/create-test-data.sql.
- **The 24 Nov backup is behind releases/1122's schema.** For example, it lacks the web-account columns from steps 20261126-24760-01..03. A harness that runs StockSales or the library without starting NCompass first (NCompass start-up applies the steps) gets silent "success" with rows not saved. Start NCompass once on the restore, or apply the branch's steps, before trusting a pass (24179, 6 Dec 2026). Refresh the backup when convenient.

**Writing an NCompass `SQL:` location for this instance (4 Dec 2026, 25503):** use `SQL:localhost\NCOMPASS.<db>` (or the machine name). The location parser splits on `.`, so `SQL:.\NCOMPASS.<db>` (and any server name containing a dot, e.g. an FQDN) does not parse - in NCompass, Workstation Configuration and NCompass Setup alike.

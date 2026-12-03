---
name: ncompass-lead-server-update-plan
description: "Lead-server-first updates (Rupert, 2 Nov 2026): plan given in chat, no card yet; staged target promoted to ExpectedBuild35 on success; verified facts that shaped it"
metadata:
  node_type: memory
  type: project
  originSessionId: 1111dda5-26d9-4553-8512-74d042d82e90
  modified: 2026-11-02T17:57:55.726Z
---

Rupert asked on 2 Nov 2026 for a plan: a nominated machine per customer (the ServerGUI machine) installs a new
build in an update window, upgrades the schema, restarts ServerGUI and reports back; only then are the customer's
other workstations offered it. Hard requirement: backwards compatible. Plan given in chat; no card or code yet.

**Core of the plan:** a separate *staged* build per serial in new licensing tables. Only the lead machine sees
it. On a success report the licensing server copies it into `ExpectedBuild.ExpectedBuild35`, so every old
client and old NCompass prompt follows through the existing paths with no change. Sites with no lead behave as
today. Rupert's rule: add new authenticated calls, never change the existing licensing ones.

**Facts found (2 Nov, file:line in the subagent reports):**
- Customer Support Details is a form inside NCompass.exe (Calculus's install only). It calls the unauthenticated
  `Configuration.asmx` `SetSystemVersionDetails`, which writes only `ExpectedBuild35`. The "Update to" list is
  `SELECT DISTINCT BuildNo FROM WebUpdateFiles`, with no app filter.
- NCompass's "update available" prompt comes from the reply text of `webversion.asp`. Its source is in no repo,
  so capture it before relying on it.
- The licensing server records no desktop workstations or installed builds. NCompass sends
  `workstationid`/`workstationname` only to `webversion.asp`, `webreport.asp` and `whatsnew.asp`.
- ServerGUI is a plain WinForms exe started by hand or by a site's own task. It never migrates the schema and has
  no update check.
- The schema upgrade always shows MessageBoxes, so there is no unattended route yet. Relevant ncConfig codes:
  - 15 "Schema Upgrade PC Name" pins which PC may upgrade.
  - 17 is the schema lock.
  - 18 `SchemaUpdatePending` is polled every 30 s by every NCompass ("System Update Waiting - please close
    NCompass immediately"), but nothing sets it. It is a ready-made, backwards-compatible warning.
- An older exe on a newer schema warns and continues, because ncConfig 2 is never advanced.
- The WebUpdate client:
  - requires admin;
  - never closes processes, shows modal error boxes and has no exit code;
  - sends no workstation identity and reports nothing back;
  - reads HKCU AUSData, so it would see nothing when run as SYSTEM.
- Hub, Monitor and Launcher are not shipped. `config.yaml` has `System.Machines[].Primary`.
- The `Workstations` heartbeat (`LastHeartbeatDateNum`/`LastBuildNo`) shows who is still in NCompass.

Related: [[ncompass-webupdate-kb-draft]] (PBI 21700, which shares the WebUpdate unattended and download-only
work), [[ncompass-webupdate-publish-pipeline]], [[rupert-focus-fri-mon-webupdate-sidekick]].

**11 Nov 2026 design iteration (chat, no card yet):**
- **Licencing fields:**
  - `ExpectedBuild35` = the server's install target, set by Support in Customer Support Details as today.
  - NEW `ExpectedClientBuild35` = what clients are offered. Rule: if Licencing auto-update is off, or the field is null, clients get `ExpectedBuild35`.
  - Switching auto-update on must seed `ExpectedClientBuild35` with the current build.
  - `webversion.asp` (source not in any repo) must apply the rule.
- **Two switches:**
  - Licencing per-customer "auto update allowed".
  - NCompass site settings: allowed days (1-7) plus a time window. Not set = no auto update.
- **ServerGui runs a non-blocking state machine** after the sweeps, one quick step per poll. It never blocks `General_PollAnythingRequired` while waiting.
  - States: Idle → Checking → WaitingForUsers (ncConfig 18 flag, Workstations heartbeat; NCompass auto-closes at 22:00, which is always on and hard-coded in clsSettings ~24005) → Installing (WebUpdate unattended, ServerGui exits) → Schema (headless NCompass) → Reporting (the restarted ServerGui confirms) → Licencing sets `ExpectedClientBuild35 = ExpectedBuild35`. On failure: log it, clients not released.
- **Support:** can release to clients by hand after a server failure (agreed).
- **Rollback:** lowering `ExpectedBuild35` lowers the client build immediately; the server rollback itself is manual.
- **Customer Support Details** shows `ExpectedClientBuild35`, the auto-update flag and the log status. New fields go through new authenticated calls, never changes to `SetSystemVersionDetails`.
- **Decided (11 Nov, later):**
  - Backup before the schema upgrade is an optional site setting.
  - Admin rights: support both the service-account route and the scheduled-task route.
  - Only the ServerGui machine auto-updates; RDS hosts stay manual for now.
  - Emails go to configured addresses on success and on failure.
  - One attempt per window.
  - Folded into PBI 21700 as a Description section (still no code until the Fable review).
- **Client start-up update (11 Nov, on 21700):**
  - Setting options: Automatic (if cached) / Automatic (even if download needed) / Prompt / Off.
  - Default Off in the first release.
  - Install runs through a scheduled task with highest privileges, created once per PC.
  - The cache is optional; the client can download directly.
  - RDS hosts are deferred to a later phase.
  - Setting level confirmed: a global default plus a workstation override.
- **Fable review of 21700, 11 Nov evening (reported in chat only, not on the card):** sound in shape, needs changes before coding.
  1. **The offer rule must also go in `webupdaterequest.asp`.** Its line 134 reads `ExpectedBuild35` as WebUpdate's download target. The server's WebUpdate sends `role=server`. The client pre-flight reads its target from `webupdaterequest.asp`, because `webversion.asp` replies with free text that the client matches by exact sentence (clsGlobalLib ~1790).
  2. **WebUpdate File.Copy's over live folders** (NCompassUpdater:256-268), so it needs stage-to-`.new` plus a swap. Call `NCompass.WebUpdate.exe` directly; the launcher returns at once.
  3. **Headless schema means removing hard-coded MessageBoxes** (DatabaseMigration 442/460/471/495/504/510/706, AutoUpdate_ADO 37-67).
     - ncConfig 12 and 15 must name the ServerGui PC.
     - A Fatal result leaves the schema locked (dbm:175), so it must alert loudly.
  4. **Heartbeat:** test staleness, not the LastReportedStatus flag. The 22:00 auto-close is a helper, not a guarantee.
  5. **Security:** use the per-serial `APIKey` in `ExpectedBuild` for the server's reports. Support actions need a staff credential. Decide where the endpoints live (Licencing repo vs StockSales; see 23822). Reuse `AllowUpdateTo` as the ceiling.
  6. **The card's sections 1-6 and 9 contradict the new parts** (cache required, Off/Ask/Automatic, release B = Ask, PR modes) and need superseding or rewriting.
  7. **Ops:** check the scheduled task exists before installing; key "one attempt" on the window's start date; give Support a cross-customer status list.
  - **Phasing (days, inferred):**
    - P0 licensing columns, event table, rule in both ASPs, role param: 2-3.
    - P1 WebUpdate unattended: 5.
    - P2 headless schema, ServerGui state machine, settings/backup/emails: 8-10.
    - P3 Customer Support Details and Support calls: 4.
    - P4 client pre-flight: 5.
    - P5 later: cache, PR modes, RDS.
- **WebUpdate wait-for-free (11 Nov, on 21700; replaces staging and swapping for ServerGui):**
  - ServerGui exits when it starts WebUpdate.
  - WebUpdate checks processes from the install folder in all sessions, plus an exclusive-open test on each file.
  - It waits: interactive offers Retry/Cancel and never closes a user's program; unattended uses a timeout site setting, default 10 min.
  - It stops and restarts NCompass services.
  - Unattended mode takes a list of apps to restart afterwards (e.g. ServerGui).
  - It backs up replaced files and rolls back on a mid-copy failure.
- **21700 decisions after the Fable review (11 Nov evening, AskUserQuestion):**
  - Offer rule goes in BOTH webversion.asp and webupdaterequest.asp; the server's WebUpdate sends role=server.
  - Endpoints live in the Licencing repo. Server reports use serial plus the per-serial APIKey; Support actions use a staff login.
  - A fatal schema failure leaves the schema locked and alerts loudly.
  - PR modes are deferred to a later phase.
  - Admin route: scheduled task first.
  - Heartbeat staleness: 10 min.
  - Support switches the per-customer flag in Customer Support Details.
  - The card is rewritten as one plan (P0-P5), with the old text moved to Coding Notes.
- WebUpdate's machine-wide settings live in its own config.yaml, beside NCompass.WebUpdate.exe, not in HKLM (Rupert, 11 Nov).
- **Licencing update window (11 Nov):**
  - Per customer, set by Support: recurring days and time plus a start date, entered in UK time.
  - The site window is in the server's local time; ServerGui converts the Licencing window via 'GMT Standard Time'.
  - The server installs only in the overlap.
  - An empty Licencing window means the site window alone.
  - Clients are unwindowed once released.
  - Support's view shows the next overlap, or 'no overlap'.

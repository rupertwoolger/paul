---
name: ncompass-licence-sync-23017
description: "Agreements-to-licensing sync (PBI 23017, Spec Review 23023): 10 Nov 2026 review - spec facts that were wrong, ExpectedBuild module-column semantics, agreement-query defects, where the admin API should live"
metadata:
  node_type: memory
  type: project
  originSessionId: 3c3c9f70-76ff-45dc-8fb3-c6688f91e95a
  modified: 2026-11-17T17:19:51.387Z
---

Rupert asked on 10 Nov 2026 to "finalise" the licensing integration: Company NCompass agreements drive the modules
on the licensing server's `ExpectedBuild`. Review given in chat; nothing coded, card not yet updated.

**State:** PBI 23017 holds the 23 Oct spec (Part A/B in Acceptance Criteria, design in Coding Notes). Spec Review 23023
is still Ready to Start on Rupert. No branch, no reserved IDs. 22979 (per-app device allowances) is Queued for Sprint
and shares the admin key/API. 23822 (Neil, New) wants the licensing endpoints moved out of StockSales.

**Facts the 23 Oct spec got wrong or left open (verified on origin/releases/1119, 10 Nov):**
- Module flags are one `ExpectedBuild` column per module name (`NCROUTE`, `NCEBAY`, ... plus `ALMaxLic`, `NCROUTECount`),
  per `WebUpdateServer/Server/secure.findesolutions.com/support/webextend/webactivate.asp` (captured by 23350).
- Each column is a **licensed-until date number**, not a flag. `frmActiveLicence.UpdateSetting` (:155): >= today = on,
  0/NULL = "not configured", **no change**, anything else = off. Revoking must write a past date, never NULL.
  `NCROUTECount` is a plain count, and the site gates it on `NCROUTE`'s date.
- Server code is in repos: Licencing Server repo (`Configuration.asmx`, Rupert owns; its write methods are unauthenticated),
  StockSales `NCompassMobileSync.asmx` (this repo), the ASP capture. `webactivate.asp` concatenates serialno into SQL on
  a read-write DSN with no auth.
- Agreement query `Evolution.vb:155` (duplicated in `SupportPlus.vb:143`): the MaintainItem arm ignores `RemovedDateNum`
  and tests `EndsOnDateNum < today` (inverted), so a module removed from a maintenance agreement still counts.

**Built 10 Nov (existing-issue fixes, Rupert chose):** the mapping is the "Licence Module" Dropdown (Fixed) product
feature, not new tables; a one-off "Set Up From Old List" button seeds it; card 23017 itself (not a new Bug); one serial
per customer is fine. Branch `feature/23017-licence-export-fixes` (worktree `C:\Work\nc-23017`), commit 435cce6b88, draft
PR 3922 into releases/1119. Tasks: Coding 23859 (In Progress, Rupert), Code Review 23860, Test 23861 (David), Release
notes 23862. Coding Version is the pending placeholder. The window was never opened in the running app. The ASP fixes
need a manual copy to the licensing server. Still open: the sync itself (Spec Review 23023, spec needs the corrections).

**Round 2, 17 Nov (Rupert's decisions):** PR 3922 has been merged into releases/1120.
- NCSUPPLIERHOST is in the key list. Rupert handled the ASP side; the 21700 script adds the column.
- **The update path is stacked on `feature/21700-auto-update` in both repos** (Licencing Server repo = licencing400 deployment):
  - Licencing: `LicenceModules.asmx` (216684f, 69ea918).
  - NCompass: `frmLicenceChanges` and `LicenceModuleSync.vb` (5eb5280b97, merge df31321e63). Opened from Licence Modules (all customers) and Customer Support Details "Update Licensing..." (one serial).
- **Values written:**
  - on = 55556 (55555 = set by hand);
  - 66666 = forced on: never written, reported;
  - off = yesterday if currently on, 1 if already off, blank left alone;
  - hand-set expiry dates and count reductions are shown unticked.
- **Auth:** the caller's serial + ExpectedBuild.APIKey, with the serial listed in the Web.config appSetting `LicenceModulesCallerSerials`. No staff token.
- The backlog-run session is moving AutoUpdate's Support methods onto the same allow-list (one shared list) and removing the staff token. It asked for no pushes to 21700 from here for about an hour (17 Nov).
- Not yet run against a real licensing server or opened in the app.

**Round 3, 17 Nov:** Rupert wanted the licence work releasable before 21700's start-up work, so it now also exists on its own stand-alone branches:
- **NCompass:** `feature/23017-licence-sync` (worktree `C:\Work\nc-23017c`), draft **PR 3993** into releases/1120. It has its own `LicenceSoap` caller and a fixed licencing400 URL. It has no Support Details button; that one stays in 21700's group box.
- **Licencing:** `feature/23017-licence-modules` (worktree `C:\Work\lic-23017b`), draft **PR 3994** into master. `DataAccess.vb` and `ReplyStatusCode` are copied exactly from 21700; `HttpStatusFor` is local.
- 21700 keeps its own copies. When it merges, take the 23017 versions and re-apply its shared allow-list on top (the backlog-run session has been told).

Related: [[licensing-server-admin]], [[ncompass-lead-server-update-plan]], [[rupert-focus-fri-mon-webupdate-sidekick]].

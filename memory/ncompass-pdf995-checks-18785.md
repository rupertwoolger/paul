---
name: ncompass-pdf995-checks-18785
description: "PBI 18785 Programmatic PDF995 Checks - branch, draft PR 3679, the four must-fix items, the AC decisions Rupert made 2026-10-08, task ids and what was never run"
metadata:
  node_type: memory
  type: project
  originSessionId: 98aabf0f-3cc5-4784-a4f5-2348d3a41703
  modified: 2026-10-08T13:36:47.908Z
---

State on 2026-10-08: branch `feature/18785-pdf995-checks-at-startup` (releases/1119 merged in, head 1fd3d64181), draft PR 3679 to releases/1119, Coding Version 11.19, assigned Joe Fisk, owner Sam Newsome. Tasks: Coding 19075 (Ready to Start, Joe; carries dated pointers to the findings), Code Review 19074, Test 19078 (David Fogarty), Merge 22149 (Joe), Update release notes 19077 (Rupert), docs-review 19080 (Sam - the KB page "PDF995 Troubleshooting" describes the August behaviour and must be re-checked once the fixes land). Related 19073 (PDF Mode Reset, New) is the in-app reset for a default printer left on PDF995.

Four must-fix items, all on the card's Coding Notes under the 2026-10-07 and 2026-10-08 headings: the hook runs pre-login in `modStartup` (move to every `LoginOK`; `/AUTORUNTASKS` logs in as -1, so `GUIMessage`'s -3 suppression does not cover it); `printchange.ps1` is optional on 1119 (`Printer_RunPrinterChangeScript`); the switch-off gates `PDF995_ApplyLicence` but not the INI rewrite in `PDF995IntegrationSettingsSet`/`AddEmailRequest` (gate on the session flag there; never gate `SetPDFMode`, it serves non-PDF995 PDF printers); the re-run tab is on `frmTestSauron`, behind `modCommerce_CustomFeatures_Sandboxes_RHW` which is `RootSystemRequired` - it needs a Tools-menu item beside Reset Printer.

Decisions Rupert made 2026-10-08, now in Acceptance Criteria (do not re-ask): checks run after every login including an operator switch; check 8 added (the effective `Printer_PDF995INILocation` must not be the global INI); a failed session cancels email/PDF-export requests with a message; the re-run is a Support-reachable menu option.

Never run against a real PDF995 install: both reviews were code reading plus a build (merge of 1119 clean and exit 0 on 7 and 8 Oct).

**Why:** the next touch is Joe's fix round coming back to review; without this the four items and the AC changes would have to be rediscovered from the card.

**How to apply:** start from the AC and both Coding Notes sections; verify the four items and check 8 before anything else. Lesson worth keeping: `frmTestSauron` is Root-only, so it is never a home for Support-facing tooling, however convenient. See [[ncompass-backlog-queue]] and [[review-against-coding-version-branch]].

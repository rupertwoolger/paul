---
name: ncompass-similar-service-jobs
description: "PBI 20661 \"Similar Service Jobs\" (AI-matched open duplicates + previously solved jobs docked beside a service job) - branch/PR/task ids, schema placement, decisions not to reopen, review history, the held-back repo note, what was never run"
metadata:
  node_type: memory
  type: project
  originSessionId: d97e9242-df5a-4046-9f14-4c6726c7cb8f
  modified: 2026-10-11T18:53:03.441Z
---

Branch `feature/20661-similar-solved-service-jobs` (based on releases/1118, merged with origin/releases/1118 on
2026-10-10), draft PR 3442 -> releases/1118 (description refreshed 2026-10-10 via REST as the bot, no vendor
names). Card 20661 PBI, In Progress, Owner rhw, Coding Version 11.18, Related 20653. Tasks: 20687 Coding (In
Progress, rhw), 20688 Code Review (unassigned), 20689 Test (dfogarty), 20690 Update release notes (Ready to
Start, rhw), 21957 Merge after Testing Completed Successfully.

Decisions taken by Rupert (do not reopen): OpenAI embeddings in-process (text-embedding-3-small, 256 dims),
lazy cached summaries (gpt-4o-mini), separate docked window, open jobs with independent quotas so closed
jobs always surface, new desktop files in `NCompass.System\NCompass\Service\`, docking via the new
`UI\Docking\FormDockAdapter` over the existing iDockedWindow/HandleDocking, and (2026-10-10, "choice 2")
**no companion on the enquiry live previews** (`frmRepairSteps.IsLivePreview`, set by frmRepairEnquiry,
frmCustomerApplicationEnquiry, ctlSConJobs); the entry editor still shows it.

Schema: steps 6293-6295 + ncSettingID 2222-2228 on releases/1117 (Sept, when Rupert said "schema 1117");
steps 6388-6390 (IndexedUTC index, SummaryPromptHash, IndexedHeaderChecksum) + version 6391 on releases/1118
(9197c5767c) because backlog.json `runSchemaBranch` was releases/1118 by then. The 9197c5767c message carries
literal quotes (embedded-quote --message form).

Reviews: two Fable rounds on 2026-10-10. Round 1 found 3 blockers (sweep stall, poller dialog, live-preview
crowding) - fixed 8b5d767f11. Round 2: no blockers, 7 should-fix - fixed c84964a647. Not run in the app at all
(no OpenAI call, migration not applied, window never seen); 2 unrelated unit tests fail on releases/1118 itself.

**Round 3 (2026-10-11) - COMPLETE.** Third review + a fix review; all fixed and pushed (02048afc49, 9b00b20cee,
4a91689295). Schema 6391 on releases/1118 (9e22e5dee1, corrected 197ed7e1c6: guarded RunQuery CREATE INDEX; Rupert
chose that a failed build does not block the upgrade - logged, not retried); version 6392. Rupert chose to fix the
SHARED modGlobal.HandleDocking (MdiClientWidth, move host -> shrink docked -> shrink host, then park at right edge with
top/height) - it changes Customer History / Product Sales Performance docking too; noted on the card. Card 20661 notes
all written 2026-10-11 (internal + testing overwritten, coding appended, DRN only "AI" -> "NCompassAI"). Tests
1163/1165 (same two 1118 failures). PR 3442 description not refreshed for round 3. Known, not fixed: dismissal on a
new job's first-entry editor; sweep not limited to one workstation.

Held-back repo note (lands on the schema branch only once the feature merges; it names code not on any
release yet) - for NCompass.System/NCompass/CLAUDE.md: "Docked companion windows: use
`UI/Docking/FormDockAdapter` (wraps `iDockedWindow` + `modGlobal.HandleDocking`); it shows the companion only
while the host is visible in its normal state. Hosts and companions are MDI children, so `ShowWithoutActivation`
is ignored - activate the host after showing. `HandleDocking` also moves the **host** when the pair does not
fit, so never dock to a window another form positions (`frmRepairSteps.IsLivePreview`)."

Card notes: Rupert hand-edited Draft Release Notes (his heading + Support/index line) - only a sentence was
inserted on 2026-10-10; keep his text. Older feature commits (1ac41b6432, cea10f4911, 3c2339a5fe, d3c9bced30)
carry a vendor co-author trailer from before the identity rule was followed; a squash merge drops them.

Related: [[ncompass-devops-link-env]], [[cocoder-identity-rules]], [[ncompass-enum-pool-collisions]].

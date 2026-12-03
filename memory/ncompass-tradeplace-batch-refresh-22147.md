---
name: ncompass-tradeplace-batch-refresh-22147
description: "Tradeplace batch refresh - 17530 back-ported to 11.18 with the 22147 fix (PR 3686, 2026-10-08); the field-meaning decision, the stuck-row mechanism, what was not verified"
metadata:
  node_type: memory
  type: project
  originSessionId: a8b847f9-ee7a-43c5-b4ea-f9823d10d297
  modified: 2026-10-10T07:23:19.489Z
---

Delivered 2026-10-08 on `feature/22147-tradeplace-batch-refresh` off `releases/1118`, draft PR 3686 (commit 1 = cherry-pick of 17530's 2e86971c35, commit 2 = the fix). Both cards' Coding Version moved 11.19 -> 11.18 at Support's request. KB page 708 Batch Refresh section rewritten (docs-review task on 22147).

Decisions not to reopen:
- `ManfSupp.EDICacheMaxBatchesPerCycle` ("Max cycles per batch", now relabelled "Max products per cycle") means **distinct products per 30-second sweep**; setting 806 (default 25) only sets how many share one call. Chosen because label, tooltip, KB 708 and pre-17530 behaviour all meant products. #6552 had made the cap batchSize x field, invisible while batchSize was stuck at 1; 17530 set 25 and sites saw 25x.
- Queue rows that can never complete are closed with new ProcessFlag **15 (CompletedNotRequired)**, not 12: 12/13/14 rows block re-queueing (populate NOT IN) and are only promoted by the 7-day reset when ErrorDateNum is set.
- Tradeplace hub `ErrorMessage` documents are transport-level; MessageType "E" business replies still fan out per product (they carry per-product codes such as 310).

Root cause of "retired product still requested every cycle": a (stock,price) row splits into halves; the old sweep re-selected the product while either half was open and issued both calls regardless of row flags.

Follow-up PBI 22271 (2026-10-10, Owner Charlie Reeves, CV 11.18, Related 22147, state New, no code): "Expire products N days after their last cost price ends" - the daily sweep `ExpiredPrice_FlagAsDirty_IfRequired` never expired products; plan in its Coding Notes. Decisions: integer setting (0 = off, default off), date lapse alone triggers, Tradeplace price success clears AutoExpireType=1 but never un-expires, own branch not PR 3686, ncSettingID still to be reserved on the schema branch (highest on 1118 was 2290). David's expiry-grace idea for the refresh (one last pass for recently expired products) was NOT raised anywhere - only discussed.

Not verified: no live Tradeplace call was made; the 26 MB log on 22147 is over the CLI download limit. NCompassLib.Tests has two pre-existing failures on releases/1118 (SerialiseRequest_UsesTheApiFieldNamesAndOmitsUnsetFields, PurchaseOrderItem_IsUnallocated_CoversBothProductClasses).

Related: [[ncompass-build-test-infra]], [[cocoder-identity-rules]].

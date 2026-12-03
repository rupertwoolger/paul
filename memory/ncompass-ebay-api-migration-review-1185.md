---
name: ncompass-ebay-api-migration-review-1185
description: "eBay API migration review for card 1185 (2 Nov 2026) - Claude Doc link, the settled conclusions, and the ten open decisions awaiting the team"
metadata:
  node_type: memory
  type: project
  originSessionId: 99800dcf-498c-48a4-baed-21b86acc5a87
  modified: 2026-11-02T17:35:01.909Z
---

Review doc "eBay API Migration Review": https://claude.ai/artifact/3HRjJ43WdPTPF5N3nKf3Xs (Claude Docs, private until Rupert shares it). Written 2026-11-02, Fable-reviewed.

Conclusions (evidence in the doc, do not re-research):
- Ian's branch `feature/1185_eBay_Rework` has NO Inventory API code; his `bulk_migrate_listing` was run by hand. Reference only, not mergeable (8,100+ commits behind).
- eBay's GraphQL **Listing API** 1.0.0 shipped 2026-10-26 (scope `sell.listing`, EBAY_GB, addresses listings by listingId or sku). Whether it edits Seller Hub listings / keeps its own Seller Hub-editable is undocumented - a 2-3 day test decides.
- Fallback if the test fails: Trading `AddFixedPriceItem` for per-item listings (Seller Hub-editable, no re-link). Never the Inventory API; never bulk-migrate.
- Live defects found, independent of migration: production eBay client secret compiled in as a `clsSettings` default (rotate); `GetCategories` decommissioned 2026-04-15 (SyncCategories fails); `GeteBayDetails` goes 2027-03-15; `GetSIList` joins SpecificItemCondition on `si.Code` not `si.SIConditionCode`. None raised as cards yet.

**Why:** the team (Joe owns 1185; task 17980 "Discuss eBay rework with IW" is on Rupert) decides from this doc.
**How to apply:** when eBay/1185 comes up, start from the doc's Decisions section; if the team answers, update the doc rather than starting a new one. Related: [[ncompass-sibling-repos]], [[ncompass-graded-stock-conversion-20961]].

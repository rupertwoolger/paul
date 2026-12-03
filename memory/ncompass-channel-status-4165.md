---
name: ncompass-channel-status-4165
description: "Channel status cache (PBI 4165, Joe) - spec decisions 2026-10-14; built before 22497 recommendations; A4 overview for Joe to review first"
metadata:
  node_type: memory
  type: project
  originSessionId: 81d428e5-4855-41a6-bca0-14deea444c5d
  modified: 2026-10-23T15:12:35.027Z
---

**PBI 4165** "Product Enquiry Filters / Channel Status Window & Report". Assigned to Joe, Owner Daniel Hudson, Priority 1, Coding Version "Next Release After Tested OK".
- It now carries the design proposal its Coding Notes asked for: spec in AC, plan appended to Coding Notes, written 2026-10-14.
- It is built **before** PBI 22497 (recommendations), which reads "is this product on the site" from this cache.
- Joe reviews it from a one-page A4 overview, which goes before anyone builds it.

**Settled decisions (do not re-ask):**
- **Table:** one row per product per channel, for **every** channel: web sites, Retail -998, Mirakl/Marketplacer/OnBuy/A1, Amazon, eBay, Evolution. One column per element, plus overall level, reason and checked-at.
- **Source of truth is each channel's real send logic,** never a second rule set:
  - web sites and Retail: GetProductFeatures;
  - type-7 marketplaces: offer validity (IsOfferValid);
  - Amazon, eBay, Evolution: the ListedItemChannelID state plus the category price.
- **Refresh:**
  - A data change marks rows **invalid**. GetProductFeatures rewrites the row each time it runs and uses it while valid.
  - A sweep refreshes invalid rows, and **nightly re-evaluates every row without calling PIM**.
  - A PIM result counts for its calendar day, unless the product's PIM links change. There is no daily PIM sweep.
  - A price dirty invalidates the row.
- **Content is NOT cached.** A separate review card is linked to 4165.
- **Stock is NOT in the cache.** Filters combine status with live stock. For marketplaces the cache records the listing state as reported (e.g. eBay suspended for no stock).
- **Levels (4165's four):** Not set up / Set up but hidden / Live but not buyable / Live, plus "Not checked yet". Content source (own / PIM / none) is its own column.
- **Product Enquiry:** one channel at a time (it replaces the Web Channel combo and the "Not listed" tick), with a level and optional element filter. Status columns absorb 20847.
- **Product page:** a web UI Channel status panel. The Product Details Web tab label reads the cache.
- **Report:** an Additional Report built with the reports framework (not a schema step), replacing the Crystal Web Channel Status report.

Defects found while mapping go on one Bug card, P3. Rupert will tag it.

Related cards:
- 20847 (BAW column, waits on 4165);
- 2477 (Marketplace Status table idea, 2024);
- 18184 (expired fix in flight);
- 2513 (Web tab label prior art);
- 22534 (root-dept price bug in the same GetProductFeatures loop).

Orphan tasks 19355-19361 carry 4165's title with no parent link.

**Written 2026-10-14:**
- 4165: AC holds the design; the plan is appended under the original "do not implement" line in Coding Notes. Joe's A4 overview is attached as PNG and PDF (`recs/a4-4165.js`, `a4pdf.js <name>`). The card is linked Related to 22497, 2477, 22534 and 18184.
- **Bug 22546** (P3, four defects: web settings save writes no change row; ProductEnabledForWebChannel reports suspended products as enabled and uses the wrong key; offer end date compared with a time; EPI-host cache key has no web domain). Rupert will tag it.
- **PBI 22547:** review caching the built content after 4165.
- 22497 updated: candidates must be Level 4 Live in ChannelStatus. Also corrected: ProductFeatureProvider is test-only, not live code.
- Next step: Joe reviews the A4 overview and answers its five questions.

**23 Oct 2026 - re-scoped after Joe's review (scale/complexity concern):**
- Joe's answer (via Rupert) was effectively Q6 = B: start simpler, park the rest on a linked card. The 14 Oct "every channel / nightly full pass / PIM once a day" decisions are **reopened**; the phase-1 plan is the artifact https://claude.ai/artifact/R6eq3RU2rqXYPeRRJ13qds (scratchpad file `channel-status-phase1.html`), not yet written to the card.
- Code fact that drives the simplification: in `GetProductFeatures` "has content" is set from the local ListedItemPIM link row (live, enabled provider, any flag) *before* the PIM provider is called, and provider `GetProductFeatures` only fill the payload - never SuspendFromSite/Price_IsSet/HasWebsiteData/ProductIsExpired. Web status is decidable from local tables; no PIM call, no PIM-date bookkeeping.
- Phase 1 shape: web sites only; `ProductDetailsFilter.Status` mode writes a facts-only `ChannelStatus` row (price and stock live in a view); invalidation via a reserved ListedItemUpdate customer category code (e.g. -102) in the existing fan-out (not the -101 tracker); one sweep step with a rolling 7-day re-check instead of a nightly job; readers = Product Enquiry filter, Web tab label, ProductEnabledForWebChannel, 22497.
- `PIM_Entry.Save/Expire/Delete` already call AddProductChange(ProductDataDirty) - PIM link changes need no special hook.
- Observation to confirm: `PIM_Entry.Save` revives an expired ListedItemPIM row by provider with no ListedItemCode filter (PIMClassManager.vb ~4038).
- Next: Rupert/Joe confirm the phase-1 shape; then rewrite 4165's AC + Coding Notes, raise the linked "phase 2" card, answer task 22988.

**23 Oct 2026 15:29 - phase 1 confirmed, build started.** Joe's artifact comments: upsert the ChannelStatus row whenever full GetProductFeatures runs (ALL and Status, never price/stock-only); Retail left to phase 2. Rupert: fold in and implement. Fable agent writes AC, raises the phase-2 card, closes 22988, builds on releases/1119 in `C:\Work\nc-4165`, merging PR 3798 (22534's per-product reset fix) in - 3798 must merge first.

**Delivered 23 Oct 16:10:** draft PR 3814 (`feature/4165-channel-status-cache-phase1`). Reserved on 1119: steps 6477-6481 (table, 2 indexes, ZQA_ChannelStatus view, seed CustomerCategory -102), version 6482, ncSettingID 2317 `configWeb_ChannelStatusSweepBatchSize` (default 100, 0 = off), ncFunctionCode 5369 Rebuild Channel Status, `ncCustomerCategory.ChannelStatusRefresh = -102`. Phase-2 PBI **23098**. Tasks: CR 23100 Joe, Test 23101 David, Merge 23102 Joe, RN 23103 Rupert, docs review 23104 Daniel (KB 1145/1018). Deviations: view price predicate date-only; parity check has no UI. Nothing run against a DB.

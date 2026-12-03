---
name: ncompass-product-recommendations-spec
description: Similar/Upsell/Downsell product recommendations for Magento - PBI 22497 (NCompass) + 22498 (Sync Tool) raised 2026-10-13 with 7 mock-ups; settled decisions; RemoveProductLink wipe-all bug found
metadata:
  node_type: memory
  type: project
  originSessionId: 81d428e5-4855-41a6-bca0-14deea444c5d
  modified: 2026-10-13T20:37:58.335Z
---

Customer request: on their integrated Magento site, recommend similar products when a product is out of stock.

**Cards raised 2026-10-13 as Cocoder:**
- **PBI 22497** (NCompass, area root): spec in Acceptance Criteria, 7 mock-ups attached, technical plan in Coding Notes.
- **PBI 22498** (Sync Tool, area `\Sync Tool`): Magento side, plus three decisions for the web team.
- The two are Related. Both are state New and unassigned. Rupert sets Coding Version, Billing and the customer.
- No earlier card existed. Related plumbing cards: 1425, 18999, 6300, 3006.
- Mock-up kit: `~/.claude/ncompass-backlog/mockups/recs/`. Edit `boards.js`, re-render with `CARD=22497 node boards.js`, then use `upload-images.ps1` and `publish.ps1`.

**Settled decisions (do not re-ask):**
- **Route:** the Sync Tool pulls (change list plus a new paged bulk WebSync method). NCompass never pushes to Magento.
- **Storage:** new ProductLink types -7 Similar, -8 Upsell, -9 Downsell, one-way, with a `LinkSource` column (manual / calculated / removed).
  - The sweep only touches calculated links.
  - A removed link is LinkSource 2 plus Expired, so it blocks re-adding and every existing reader hides it.
  - Restore puts it back.
  - Manual links rank first and count towards the maximum.
- **Magento:** Similar goes to Related, Upsell to Upsell, Downsell to a custom type built by the web team. How it's delivered (native links or the JSON attribute) is the web team's call.
- **Scope:** a per-department setting, "this department" (the default, no inheritance) or parent level 1-3.
- **Features:**
  - All dropdowns count by default.
  - Per-feature overrides: Use (default / always / never), weight, must match, numeric with tolerance (first number parsed).
  - Tags match on any shared answer.
- **Price:** the standard retail price only, not per domain.
  - Lists are exclusive by price: Similar between the bands, Upsell in the upsell band, Downsell in the downsell band.
  - Maximums 12 / 6 / 6, bands 10-50% dearer and 10-40% cheaper.
  - These are set on each link type in a **new Product Link Types window** (Rupert: not config settings). A department can override the bands.
- **Stock:** send ranked lists that ignore stock; Magento hides out-of-stock entries.
- **Brand (ManfSupp, global):** two settings. 1 is "on own pages" (any / same brand / nothing). 2 is "allow on others' pages" (yes / no).
- **Excluded:** suspended, blocked-web and expired products, the same variant family, graded or second-hand stock. Kits are allowed.
- **Switching on:** per web domain, opt-in.
- **Web UI panel:** full management (view, remove/restore, add, recalculate). The desktop Associated Products tab gains Source, Show removed and Restore.
- **Sweep:** nightly plus an on-change queue. Re-send only when a list changes. No cascade from a linked product's price or stock.

**Bug raised as Bug 22499 (Priority 2, FoundIn 1119, unassigned, Related to 22497), 2026-10-13:** `clsProduct.RemoveProductLink()` with no argument deletes EVERY ProductLink in the database (no MasterLICode filter), and the `Products_AddUpdateProduct` API calls it that way. It is in 22497's Coding Notes as must-fix-first. Present since 2018 on 1116-1119; links are soft-deleted so recoverable.

**Revision 2026-10-14 (supersedes conflicting points above):**
- **Downsell removed** to reduce the web team's workload. Similar now covers cheaper products too: by default from 40% cheaper to 10% dearer (the Similar link type's band). Upsell is 10-50% dearer. The bands must not overlap; a department can override either.
- **ProductLink gets an optional WebDomainCode.** NULL means every site (manual links default to that). Calculated links are built **per enabled web site**, using that site's price and only products available on it. "Available" is the full rule: not suspended on the site, under its root department, priced in its category.
- **Retail** = WebDomainCode -998 (the existing convention in clsProducts.vb:8382). A system setting switches it on (off by default). Available in store = active with a standard retail price. Retail links are shown in NCompass only and never sent to a site; a POS prompt is a later card.
- **Web team:** native link lists; native blocks first, extended later to hide out-of-stock and unpurchasable items. Shown on in-stock pages too. The front end de-duplicates repeats. Weekly re-check early on Sunday. NCompass can drive several Magento stores, but each store has exactly one NCompass web site.
- Price bug raised 2026-10-14 as **Bug 22534** (P2, FoundIn 1119, Related 22497): GetProductFeatures never resets `inWebDomainRootDepartment` / `suspensionReasons` per product, so an out-of-root product batched after an in-root one is sent with prices (since 2024-05).
- **Cards rewritten 2026-10-14:**
  - 22497: the seven mock-ups were replaced. Old ones were removed by their comment text, because the stored image URLs did not match.
  - 22498: the description now carries the web-team A4 overview; the PNG and PDF are attached.
  - The A4 overview is built with `recs/a4.js` and `a4pdf.js`. The PDF is written by hand from resvg pixels, because headless Edge hangs here.
- 2026-10-14: Rupert wants the "is this product active on a web site" work split off and done first. Joe's idea: a cache table with one row per LI per WebDomain, with a status column per element (channel price, content local vs PIM, blocked flags...). The Web Channel Status report is no longer accurate. An existing card ("improve the Web Channel filter in Product Enquiry") was being searched for.

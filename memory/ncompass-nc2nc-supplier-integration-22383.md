---
name: ncompass-nc2nc-supplier-integration-22383
description: NCompass-to-NCompass supplier integration - spec card 22383 and supplier-facing overview card 22384 raised 2026-10-12 with eight mock-ups; the seven settled design decisions; what Rupert still sets by hand; mock-up kit folder
metadata:
  node_type: memory
  type: project
  originSessionId: 32095641-1ce1-4d70-b811-44922871dde0
  modified: 2026-10-12T15:26:11.674Z
---

**Cards (2026-10-12, split the same evening into three):** PBI **22383** = 1 of 3, supplier host: licence, web-account pairing controls, a **new SOAP endpoint** `NCompassSupplier.asmx` (Version, Pair, Get catalogue (paged), Get stock levels, Place order, Get order status), third-party developer KB pages (NCompass API book 32) and a **Postman collection** committed under `NCompass.System/StockSales/Docs/NCompassSupplier/`. PBI **22407** = 2 of 3, retailer pairing + branch mapping + products/prices and stock feeds via a new `ncProductFeedType` "NCompass Supplier" whose download step **writes a CSV into the feed workspace** and runs the existing spreadsheet path (Rupert's idea: Support sees the file per day, review is "API to CSV"); EAN-first match step as its own commit; retention 90/7 days. PBI **22408** = 3 of 3, order placement (Euronics-arm pattern) + live availability + order status sweep + Order Status panel. PBI **22384** = supplier-facing overview. All four Related. Owner rhw@ on all, state New, area project root. **Rupert still sets Area, Coding Version, Billing and decides on Spec Review tasks** - none raised. Order of work: 22383, 22407, 22408. Recommended tier: Fable for all three.

**Mock-ups:** `~/.claude/ncompass-backlog/mockups/22383/` (`boards.js` on the 22110 kit, `upload-images.ps1 -CardId -Files`, `publish.ps1` fills `notes/*.template.md` from `out/image-urls-<card>.json`). Attachment names `mockup-<card>-nc-n-*.png`.

**Settled decisions (do not re-ask):** retailer calls supplier (supplier exposes its web services once); synchronous order placement returning the supplier order number, order status pulled by the retailer for its open POs every 30 min; product identity EAN first (unique, both sides) then make/model, host LICode stored as SupplierPartNo after the match (needs a new EAN step in `ProcessImportWorkspace`, the stock import already does it); host identity = NCompass API web account on the trade customer, delivery sites per retailer branch (unhide `gbDeliverySites` for API accounts), account address as default; pairing code 8 chars, 24 h, single use, password generated at pairing, new code revokes; retailer gets two feeds (products+prices daily, stock hourly) via a new `ncProductFeedType` "NCompass Supplier", existing feed options decide add-new vs update-only; catalogue = all active products with a price in the account's customer category (API price lookup has no fallback, so a category narrows the range); no retailer licence, host licence only. Type 12 (RKW inbound API) stays untouched.

**Why:** three sessions of design discussion led here; the decisions and their reasons are on the card, this note is so the next session does not reopen them or re-derive the code map in Coding Notes.
**How to apply:** when the card is worked, start from Coding Notes on 22383; redraw mock-ups by editing `boards.js`, re-uploading under the same names and swapping relations (see `../22110/swap-attachments.ps1`).

**Round 2 (Rupert, 16 Oct 2026), built on PR 3719 (now targets releases/1119):** "Pair" becomes "Reset Connection" once paired; WebCustomerAccount.LinkedUserCode, and every supplier API call (except GetVersion) runs under that NCompass user's security (fn codes 5360-5364, DenyByDefault; refusals -5 no linked user, -6 denied); seeded system user -5 "NCompass Supplier API" (PermitLogin 0, SYSAPI pattern) + role -1; no cost/trade prices in the contract (customer's own price kept); LICode removed (orders keyed by SupplierPartNo). Do not re-ask these.

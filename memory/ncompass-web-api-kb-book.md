---
name: ncompass-web-api-kb-book
description: "KB book 1254 \"Web API\" (2026-09-21) - the WebXML API Guidelines port; chapter/page ids, the code facts that overrode the PDF, PBI 21261 + review task, what was left undone"
metadata: 
  node_type: memory
  type: project
  originSessionId: 3dbdd75d-25fe-479c-838d-a62a3e341d26
  modified: 2026-09-21T15:53:34.214Z
---

Delivered 2026-09-21: KB book **1254 "Web API"**, 5 chapters (1256 Start here, 1257 Guide, 1258 What the Sync Tool puts in Magento, 1259 Endpoint reference, 1260 Data types/return codes/legacy), 34 pages 1264-1297, all `requiresreview`, 5 diagrams (resvg-js from hand SVG). Card **PBI 21261** (kb-documentation, Owner jlane@, assigned jfisk@, In Progress, CV 11.19), docs-review task **21262** for Jordan Lane (Ready to Start; created as To Do then transitioned, because a Task cannot be created in a later state). A parallel session the same day delivered book 1255 "Delivery Tracker API" (pages 1261-1263, PBI 21258) - the tracker page 1291 here could link to it. Drafts, research notes and the publish script are in this session's scratchpad `pages/`, `research/`, `publish/` (not in any repo).

**Code facts that overrode the PDF (do not re-derive):** the order pipeline (RequestNewCustomer/ValidateLogin/RequestNewOrder3/AddToOrder4/OrderDelivery_*/CompleteOrder3/VerifyCustomerAccountNo) and GetProductFeatures/stock/GetChangeList4/ClearChangeList have token twins on **WebSync.asmx**; the Sync Tool uses those for orders and classic creds for the catalogue. Web order statuses 21/41/42/**51/52**/61/71/81 (51/52 are literals in Sales.ImportWebOrder, absent from both enums). `CompleteOrder3` returns 0 on a duplicate SourceOrderID and sets 71. ClientTypeCode -4 ("NCompass Mobile 11") is right for websites because only the User Management NCM tab creates the NCompassClientUser link; KB 680 confirms -4. `-3002..-3009` collapse to -3001 unless `Tokens_DetailedSecurityErrors` is on; tokens last until local midnight (min 1 h), no renewal call. `-1001` throttling is dead code (only crawlers). `IncludeShippingServices` is a no-op. No `WeddingList.asmx`. `ShippingSelectedOption` has no `OptionId`. Classic calls put a deprecation note in `ErrorMessage` on success. `Products_AddUpdateProduct` is on ProductsAndOrders.asmx, not NCompassApps.

**Sync Tool facts:** polls `GetChangeList2` (or 4), batch 300, clears only when the whole batch succeeded; visibility gate `(Price_IsSet or master) and not Suspend and not Expired and HasWebsiteData`; writes `ncompass_order_code` to Magento via `PUT /V1/orders/create` before `CompleteOrder3`, never calls GetOrderImportStatus; Magento order-status push-back is a stub; `stockanalysis` attribute = the whole ProductStockAvailability object as XML.

**Left undone / for the reviewer:** no NCompass screenshots; pages reference each other by title, not links (except the Sync Tool link); book 282's empty "WEB API XML Documentation" chapter and WIP page 581 not retired; two conservatively worded UNVERIFIED points (API-side shipping-availability caching; Support's failed-web-order re-queue procedure).

**Why:** the user asked for a modernised port; the reviewer and any follow-up need the ids and the PDF-vs-code decisions. **How to apply:** update pages 1264-1297 in place (docs update, HTML, `--base-updated-at`); a page with a placeholder `<img>` needs `--drop-images "<placeholder>"` on overwrite. See [[ncompass-devops-link-env]], [[ncompass-web-customer-sync-kb]].

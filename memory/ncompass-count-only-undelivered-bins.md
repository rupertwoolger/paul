---
name: ncompass-count-only-undelivered-bins
description: "SC_Sale.DeliveryComplete is never written; count-only SC_StockLevel drops at sale save, so bin counts (21742) compare physical bins against free stock - investigated 2026-10-16"
metadata:
  node_type: memory
  type: project
  originSessionId: d09a3398-3c3e-4597-8c38-4036427ef2d2
  modified: 2026-11-11T10:37:23.523Z
---

2026-10-16 investigation (Ben's question, no code changed):
- `SC_Sale.DeliveryComplete` / `DeliveryScheduled` exist (old steps 2876/2877) but nothing writes them - always NULL. `SC_Repair` writes -999 at creation, never updated.
- Only reader: `ncsp_ListedItemStock_By*` "Undelivered" column, `IsNull(DeliveryComplete,1)=0`, so count-only undelivered is always 0 there.
- Count-only delivery is known only via a delivery field call (`FieldCallEntry` CallType_SCSale + `FieldCall.CompletedDateNum`), rolled up to `Invoice.DeliveryComplete` by `UpdateDeliveryFlags`; counter sales have no delivery record.
- `SC_AddToSale` reduces `SC_StockLevel` by the allocated qty when the line is saved (order or invoice), so SC_StockLevel = free stock, not physical.
- Bins branch `feature/21742-bin-counts`: `StockBinContents` is not reduced by sales; `StockBinCounts.LoadPhysicalStock` uses SC_StockLevel as "physical", and the BINCOUNT `SC_Adjust` would add sold-undelivered units back into stock.

- **Decided by Rupert 2026-11-11:** a count-only line is undelivered ONLY when it is on an order (InvoiceType=2, AffectsStock<>0, not deleted/expired) AND has no completed field call (FieldCallEntry CallType_SCSale/Collection_SCSale on a live FieldCall with CompletedDateNum <> -999). Invoice lines are delivered. Qty = ISNULL(AllocatedStock, Quantity). Relayed to the Backlog run session. No part-quantity case: FieldCallEntry has no quantity (reads the SC_Sale line's), and part delivery splits whole lines onto a new order (`FindUndeliveredItems`/`SplitOrderPlan`).

- Bins only go down via moves, counts and (22110 `TrayPickingPick.TakeCountOnlyFromBin`) tray picks; nothing reduces a bin when stock leaves without a tray pick (counter sale, field call delivery). Duncan's proposal (11 Nov): Bin Overview compares bins with free + undelivered. Rupert 11 Nov: stock ALWAYS leaves bins by being picked (no-decrement gap closed). Picks link PickingJobItem -> FieldCallEntry -> SC_Sale. Expected in bins = free + undelivered - picked-into-tray-not-delivered. Refined 11 Nov (Rupert agreed): undelivered = has an OPEN delivery field call (order OR invoice), OR on an order with no completed one. Match entries on the line or the order line it was invoiced from. Final rule + three-place change relayed to Backlog run. Tray lines (22110 PickingJobItem, `CountOnlyLinesInTraySql`) leave the tray at DispatchedDateNum (carrier/packed/van/completed), which can be before the field call completes. Rupert: tray stock is picked-not-shipped, still physical. Rupert's proposal: two columns "Trays - Unshipped" / "Trays - Shipped" (dispatched, field call not complete); delivered rule unchanged; Difference = Physical - Bin - both. Confirmed 11 Nov: written into 21742 Acceptance Criteria ("Physical stock, undelivered sales and trays") and handed to Backlog run to build, with a Test Script refresh to FORMAT v1.1 (Duncan: the round 1 script doesn't work well with the test tool). Tray data comes from 22110; Backlog run is to report the base branch. My view: right figure, but the BINCOUNT adjust, `GetUnbinnedStock`, stock in trays and the no-decrement gap also need handling.

**Why:** the bins work needs an "allocated but not yet left the building" figure.
**How to apply:** don't re-investigate or re-ask the delivered rule; derive it, with no new column. Related: [[ncompass-tray-picking-spec-22110]].

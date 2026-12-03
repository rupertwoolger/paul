---
name: ncompass-flowlity-po-due-dates
description: "What the Reliant \"Flowility\"/Flowlity feed really is, and which column a PO item due date lives in"
metadata: 
  node_type: memory
  type: project
  originSessionId: 3004e724-3150-4b96-bff0-d0d8c7aa228b
  modified: 2026-08-20T12:37:07.789Z
---

The customer's "Flowility" is spelled **Flowlity** (a supply-chain planning SaaS) and the word appears
**nowhere in the codebase** — grepping for it finds nothing and wastes time. It is the scheduled
**export bundle** task (`ncScheduleTask_ExportBundle` in `Libraries/NCompassMC/GeneralClasses.vb`,
configured on `frmOutgoingFeedAdmin`): it runs a list of dynamic reports, CSV-exports each, zips them
and pushes to SFTP. The exported columns are **report SQL stored in the customer's `Report` table**,
not shipped code, so "does field X reach the feed" can never be answered from the repo alone.
Integration spec is DevOps card 15287; searching DevOps card titles found it when grep could not.

**Why:** two sessions can burn a long time grepping for an export that does not exist as code.

**How to apply:** for any "does it reach the third-party feed" question, answer the mechanism
(live SQL at run time) and point at the site's report definition; note that CSV export only emits
`DataSets.First`.

PO item **"Due date"** on screen and in both PO due-date imports is
`PurchaseOrderItem.EDIEstimatedNextDeliveryDateNum` (with `...FromDateNum` as the range start) —
**not** `RequiredByDateNum`, which is the separate "Required" column. "No date" is stored as
**both NULL and -999** depending on the write path (bulk by-product import clears to NULL, the
by-item import writes -999, the on-screen edit writes NULL), so any query must use
`ISNULL(col,-999) > 0`, never `IS NOT NULL`. The bulk import also blanks the date on every item of
the PO before re-applying the spreadsheet.

The two date columns are **not** written symmetrically: no due-date import ever writes
`EDIEstimatedNextDeliveryFromDateNum`, and the bulk import's clear-down nulls only `...DateNum`, so a
stale "from" with no "to" is possible (a state the UI never produces). Conversely `SupplierAPI`'s
`Get_PurchaseOrders` publishes `EstimatedDate` from `...FromDateNum` **only**, with no fallback — so
imported due dates are invisible to that web service. Always check which of the two a consumer reads.

See [[ncompass-devops-link-env]] for the CLI, [[ncompass-backlog-queue]] for the card workflow.

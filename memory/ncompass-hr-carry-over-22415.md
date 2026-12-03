---
name: ncompass-hr-carry-over-22415
description: "HR holiday carry-over - PBI 22415 (Calculate Carry Over button + expiry, spec + 3 mock-ups) and Bug 22414 (twelve entitlement defects, to be fixed first by the backlog run); settled decisions, raised 2026-10-12"
metadata:
  node_type: memory
  type: project
  originSessionId: effa63e2-28e3-44ee-989d-a68d2d62b027
  modified: 2026-10-12T19:50:24.600Z
---

Raised 2026-10-12 from Rupert's question "is unused 2026 leave added to 2027 automatically?" (answer: no - HR keys a Carry Over row by hand; the expiry setting 2127 is enum-only, commented out in clsSchemaUpdate).

**Cards:** Bug **22414** "HR Holidays - Entitlement balances and Staff Entitlement window: twelve defects" (Repro Steps/AC/Coding Notes written; Rupert queues it for the backlog run himself - do not tag it). PBI **22415** "HR Holidays - Calculate Carry Over of unused leave, with expiry" (Description, AC with 3 inline mock-ups, Coding Notes plan). Related to each other; 22414 also Related to 17427. Both inherited Assigned To Ian Woodcock from the `--sibling` chain; Owner rhw; no Spec Review task raised; Rupert sets CV/Billing.

**Settled decisions (do not re-ask):** HR presses a "Calculate Carry Over" button on the Staff Entitlement window (Rupert chose it over a background job); carry-in stored as a type-3 row with a new `AutoCalculated` column (not calculated on read - Fable review showed the year-by-year walk-back and lost audit trail); cap setting default 0 = feature off, expiry (default 3 months) only while cap > 0; carried days used first, judged by leave dates, spanning requests pro-rated by working days; pending counts as taken; overdrawn year carries nothing; hand-entered/edited carry rows never replaced; statutory carry-over entered as an Other row so it never expires; holiday-year-start settings stay unused (separate work); all found defects go on the one bug card (Rupert's instruction).

**Why:** 22415 depends on 22414's summary split and load-and-patch Save. **How to apply:** build 22414 first; redraw mock-ups from `ncompass-backlog/mockups/22415/boards.js` (re-upload under the same names, swap relations). Card 19014 (In Progress) also edits HR_Holidays.vb.

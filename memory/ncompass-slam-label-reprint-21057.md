---
name: ncompass-slam-label-reprint-21057
description: "PBI 21057 (BAW, SLAM prints already-generated BJS labels) - spec written 2026-10-12 with mock-ups; Rupert's 8 decisions; Spec Review 22409 + Queries 22410 on Duncan; CV moved to 11.19; the verified code facts the design rests on"
metadata:
  node_type: memory
  type: project
  originSessionId: c7160d2d-4a18-40f6-920f-4b7b17b0ad1a
  modified: 2026-10-13T12:11:23.092Z
---

PBI 21057 "SLAM - Print Already Generated Consignment Labels" (Bunny / tag BAW, Owner + Assigned Duncan Shaw, Billing **To Spec**). Spec written to Acceptance Criteria on 2026-10-12 with three mock-ups (`~\.claude\ncompass-backlog\mockups\21057`, README there), technical plan appended to Coding Notes, comment with Q1-Q7, **Spec Review task 22409** and **Queries task 22410** both on Duncan. Coding Version changed 11.18 -> 11.19 (depends on 21747, item-level BJS labels, PR 3625 in 1119). No code, no branch.

Rupert's decisions (do not re-ask): CV 11.19; delay applies to both the Field Call Enquiry batch send and the Field Call window send; consignment-level fallback (scan all, then print) in scope; Load Carrier shows status + warns; re-scan of a printed label asks first; printing stays on the API server's per-scanner-workstation printer; **one BJS label per carton** (extends 21747's booking, subject to BJS - Q1); Bunny use BJS only through SLAM.

Verified code facts (origin/releases/1119) that shaped it: a WAS-triggered carrier label prints inside the IIS worker (StockSales, x86) on `Printer_CarrierPrinter_PDF` resolved for the token's workstation, failures silent; Field Call Enquiry batch send prints unconditionally and skips every carrier flag; no already-sent guard in `SendFieldCallToCarrier`/`CarrierLink_BookConsignment` (Dispatch Desk Pick/Pack can double-book with Allow Pick-Pack when already sent); `FieldCallPackage` has no printed marker and labels are archived 30 days after export (hard-coded, `CleanUpOldFieldCallLabels`); WAS DTO carries no consignment data and SLAM excludes sent calls server-side; WAS lists a multi-box delivery as one row.

**2026-10-13:** Duncan answered inline in AC section 12 (no card comment) and closed both tasks. AC body, mock-ups (swapped under the same names) and a dated Coding Notes amendment now follow his answers: no per-box BJS labels (D7 superseded) but every box scannable on SLAM for every carrier; per-unit printing keys on "Item-level carrier labels"; delay is desktop sends only (SLAM's own send prints); same-product swap allowed until the line's label prints, then locked; one "Show printed" toggle (off, resets) replaces the Labels filter. Spec is approved; only Billing (To Spec) and queue entry stand between it and a build. The saved sweep query excludes cards that are In Progress with an assignee, so the inbox route (a Coding task on Copilot Coding, Ready to Start) is the reliable way in.

**How to apply:** when Duncan's answers land (Queries 22410 Done or assigned to the bot), fold them into AC section 12/11 and the plan; the next step is Rupert moving Billing. Related memory: [[ncompass-similar-service-jobs]] for the spec-round pattern, [[ncompass-tray-picking-spec-22110]] for the kit.

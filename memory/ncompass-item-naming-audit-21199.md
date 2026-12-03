---
name: ncompass-item-naming-audit-21199
description: "Card 21199 (Item Naming Consistency) delivered 2026-09-21 as KB page 1250; ids, placement decisions, what was not covered, and how the follow-up rename cards were planned"
metadata: 
  node_type: memory
  type: project
  originSessionId: 914d7cc9-e06b-4aa1-a26d-c22306c8770e
  modified: 2026-09-21T10:55:14.949Z
---

Card 21199 "Item Naming Consistency" (BAW, owner/assignee Rupert) was run in-session on 2026-09-21 rather than via /backlog-run, at Fable tier with xhigh effort: 8 opus inventory agents (~1.2M tokens) swept the desktop forms A-D/E-O/P-R/S/T-Z+controls, menus+titles, WebUI and settings/functions/messages into `scratchpad\inv\*.md`; the Fable main loop did the synthesis.

**Delivered:** KB page 1250 "NCompass Screen Terminology Audit" (book 4 Infrastructure, chapter 10, beside page 1075 NCompass Terminology, which got a cross-link callout appended). Card notes posted; docs-review task 21253 on Rupert (Ready to Start); Coding task 21251 (bot) Done; tag `cocoder-review`; card left In Progress with Coding Version 11.20 (nominal - the state machine refuses In Progress without one; applies to any PBI, not just kb-documentation ones).

**Decisions not to reopen:** page placed in book 4 ch 10 (not Development Process book 956) because it is the other half of the Terminology page; proposals follow page 1075 wherever it has a row; 13 genuinely open choices were listed as "Decisions needed" rather than decided (Stock Check/Count/Take, Quote/Quotation, Dispatch/Despatch, Depot as branch kind, stock room hierarchy, Purchase vs Supplier Invoice, HR Employee, Booking/Appointment, web-selling names per level, Claimback family name, Title vs sentence case, screen-type suffixes, Sirius "Member").

**Not covered:** Crystal .rpt titles and DB-stored report names; customer-edited wording; nothing run against a live DB. Draft Release Notes deliberately left empty.

**Follow-up shape (Pass 1-5 on the page):** 3-4 cards for the shared lists (SecurityManagementFunctions captions/paths - 11 of 17 top-level menus are built from it at runtime so caption==Security Roles caption; licences/ListItems; settings incl. `UPDATE ConfigSetting` steps), then one card per module for screens, one WebUI, one reports. Related: [[ncompass-backlog-queue]], [[ncompass-devops-link-env]].

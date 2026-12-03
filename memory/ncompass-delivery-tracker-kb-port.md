---
name: ncompass-delivery-tracker-kb-port
description: "Delivery Tracker API docs ported to KB book 1255 on 2026-09-21 - page ids, card/task ids, the PDF corrections, and the open follow-ups (page 676 move, card 16937 area)"
metadata: 
  node_type: memory
  type: project
  originSessionId: a932e3e6-0676-440d-bf99-e7a1c81fa4f1
  modified: 2026-09-21T15:18:03.509Z
---

On 2026-09-21 the "Delivery Tracker API Documentation" PDF was ported into a new KB book
**Delivery Tracker** (bookId 1255, created by the user that day) as three developer-facing pages,
each cross-checked against releases/1118: 1261 overview + authentication, 1262
Get_DeliveryTrackerCustomer, 1263 Get_FieldCallStatus. All tagged `requiresreview`.

Tracking: PBI 21258 (Owner Jordan Lane jlane@, assigned Joe Fisk jfisk@, sibling of 18684, related
16937 + 10526) with docs-review task 21259 on Dan Hudson (dhudson@), Ready to Start.

**Why:** the PDF is wrong or silent on things an integrator hits at once - it names
NCompassApps.asmx when the tracker must use the dedicated FieldCallTracker.asmx (card 10526, since
10.27); it omits `IncludeTracking` and the unified tracking block (card 18684, 11.17),
`NCMFieldCallStatus` (card 16937, 11.15), the ReturnCode/ErrorMessage envelope, the five
reference-matching rules and the address half of the Customer object.

**How to apply:** for any follow-up on the Delivery Tracker API, edit those pages rather than
re-deriving from the PDF, and keep the audience (external developers + Support). Open decisions
not taken: page 676 (Calculus Delivery Tracker Configuration Guide) still lives in book 34
(WebPresence Module Configuration) - moving it into book 1255 is the user's call; card 16937 sits
on the Sync Tool area although its code is in this repo (never write Area - report it).
See [[ncompass-devops-link-env]] for the create/sibling mechanics used.

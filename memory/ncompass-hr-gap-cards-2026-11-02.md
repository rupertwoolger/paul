---
name: ncompass-hr-gap-cards-2026-11-02
description: "HR module gap cards raised 2 Nov 2026 (23472-23477 + 18577 spec'd) from the unbuilt parts of the original Holiday & Absence spec 14891; queued with Spec Review tasks 23479-23485 on Rupert; sequencing"
metadata:
  node_type: memory
  type: project
  originSessionId: 0fd4c049-be71-4516-97f4-fe464d656784
  modified: 2026-11-02T16:05:36.596Z
---

Rupert asked (2 Nov 2026) to raise or queue cards for six HR gaps. All of them are unbuilt parts of the original spec, **14891** (Done).

**Cards.** Each is a PBI, Owner rhw, Priority 3, Billing No charge, state Queued for Sprint, tagged `CopilotAuto` plus `cocoder-ready-<tier>`, spec in Acceptance Criteria and plan in Coding Notes:
- 23472: Outlook calendar, own calendar plus an optional shared one (Graph through `clsExchangeLinkUserLevel`, as Tasks do). Fable.
- 23473: email HR when sickness is recorded. Opus.
- 23474: three reports, leave balances, upcoming leave and declined requests. Opus.
- 23475: enforce the minimum and maximum booking settings, plus the time-in-lieu HoursPerDay defect. Opus.
- 23476: conflict rules, add "at least X present" and warn or block. Fable.
- 23477: configurable holiday year. Fable.
- 18577 already existed (per-person blackout dates). It got Acceptance Criteria and Coding Notes, and its tags went from `survey-needs-spec` to the queue tags (opus).

All seven are mesh-linked. Each has a Spec Review task on Rupert: tasks 23479-23485, in card order, ending with 18577. The open task keeps the card out of the queue until it is Done.

**Sequencing:**
- 23473 goes after 22750 (holiday email links).
- 23474 and 23477 go after 22414's code branch merges.
- 23477 goes before 22415 (carry-over).
- Build 23475, then 18577, then 23476: all three change the same validation, `SubmitHolidayRequest` / `DetectConflicts`.

**Decisions taken as defaults (Rupert can change them at Spec Review):**
- Outlook sync defaults to No.
- The shared calendar shows sickness only as "Absent".
- A booking limit that is unset or 0 means no limit.
- Block rules stop staff requests only, never an approver or Record Absence.
- A holiday-year change does not move existing entitlement rows.

Related: [[ncompass-hr-carry-over-22415]], [[ncompass-attendance-insights-proposal]].

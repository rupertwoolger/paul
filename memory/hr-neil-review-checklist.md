---
name: hr-neil-review-checklist
description: "Neil's HR Holidays review lessons (A1-A11 checklist, 24 Nov 2026); 24721 rework on Fable; 17427/23475 tests held until it lands"
metadata:
  node_type: memory
  type: project
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-11-24T20:22:30.538Z
---

Checklist of Neil Cumpstey's HR feedback: `~\.claude\ncompass-backlog\triage-tmp\hr-feedback\hr-checklist.md` (A1 store hours, days only for display; A2 hours/day per person per date range; A3 working days + bank holidays from the employee's branch; A4 part day only when a start time is set; A5 mixed versions never misread; A6 audit; A10 one library routine). Almost all of it came from task 24650 (Neil's 16:34 reply on 24 Nov agreed the rework and said coding can start).

Rupert, 24 Nov 2026:
- 17427 (PR 3778) and 23475 (PR 3874): David's tests 22880/23498 held (To Do, comment) until 24721 lands, then one fix round each.
- 24721 rework built by Cocoder on **Fable**, Neil reviews; built on 22414's branch (PR 3716 first).
- 22415/23474/23477 got lesson notes; their specs conflict with the rework and need updating after 24721.

**How to apply:** brief any HR build with the checklist; after 24721 merges, run the 17427/23475 fix rounds and revise 22415/23474/23477 specs. Related: [[ncompass-hr-carry-over-22415]].

**24 Nov 2026 (~21:40), Rupert on 24721:** part-day booking on a non-working day or bank holiday is refused; a booking using no leave is refused for every leave type (Sick, Unpaid too); editing/deleting an hours-per-day range keeps the old row with operator and date. 23652 (End Early) must feed EndedEarlyLastDayHours into LeaveHoursCalculator when it merges.

**25 Nov 2026 (~12:25), after Neil's review 24759 of 24721:** Rupert kept history on hours-per-day ranges (an edit or delete keeps the old row with who and when) over Neil's "edit in place". The web UI Entitlement admin page and per-weekday hours (Neil's second half; mock-ups in `mockups\24721\out\`) go on the **same card 24721 / PR 4045**, built once Neil approves the mock-ups. So 17427/23475 stay held until then.

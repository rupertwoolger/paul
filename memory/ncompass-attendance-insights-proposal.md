---
name: ncompass-attendance-insights-proposal
description: "2026-10-13 proposal for Jordan - HR Attendance Insights (lateness, breaks, overtime, sickness vs own/team/company); artifact page, data facts, open decisions; no card or code yet"
metadata:
  node_type: memory
  type: project
  originSessionId: 2a061da2-acef-4d2b-ab35-c0f708973f83
  modified: 2026-10-13T10:30:52.289Z
---

Jordan asked (via Rupert, 2026-10-13) for a report/view analysing timesheet, sickness and holiday data by cost centre or manager to spot unusual trends. Proposal published as an artifact page "Staff Attendance Insights" (scratchpad file attendance-insights.html): one daily attendance record per person, three views (team overview, person profile, "worth a look" list), flags gated by enough data / big enough / repeated, four phases. No card, no code.

Data facts that shaped it (verified on 1118-based branch):
- ClockInOut is an event log (101 start, 111 break, 112 lunch, 121 resume, 131 end); lunch return is saved as 101, so first clock-in = earliest 101 per day; forgotten clock-outs stay open and there is no correction screen.
- "Late" needs Salesperson.HR_Work{Day}From/To (seconds since midnight, -999 = non-working, current only, no history) - nothing compares against it yet.
- Overtime (HR_OvertimeRequestEntry) is request/approval based, not linked to clocking.
- Sickness = HolidayRequestEntry type -2, dates + free text only; no self-cert/fit note/return-to-work/Bradford. HolidaySicknessNote table exists but is unused.
- Manager = HR_ReportsToSalespersonCode / 2 with the Manager role; no employment start/leaving date or contracted hours.

Settled 2026-10-13 (Rupert): named "HR Analytics", WebUI only (desktop + Anywhere), own security functions; managers see sickness dates but not the free text; "counts as late" is an on-screen minutes field, default 0; who-to-list switch cost centre / manager / company; compare-against switch (assumed cost centre / manager's team / company-wide, awaiting confirmation). Later the same day: Sickness Reasons list in Phase 1, each reason with "Include in Bradford score" (positive wording preferred), and a per-spell HR override; all twelve suggested additions are in scope (Phases 1-3); mock-ups A and B approved; the "worth a look" list (old mock-up C) is not wanted yet.

All decisions settled 2026-10-13: Bradford explanation is an in-app help view (ⓘ beside each score, person's own sum); list-by and compare-against both cost centre / manager / branch / company (branch = Salesperson BranchCode, legacy field, accepted) with an "any branch" permission; managers never see the sickness reason or notes (HR "sickness details" permission); 3 Bradford trigger settings, defaults 51/201/401; supplied reasons Pregnancy (fixed), Disability, Injury at work, Planned operation - all Include unticked; reason entered on the desktop Record Absence now, web recording a later card; team cover minimum stored per cost centre; no staff self-view in v1; Phase 4 in scope, clock correction first.

**Raised as PBI 22452 (2026-10-13)** "HR Analytics - staff attendance, overtime and sickness analysis by cost centre, manager and branch (web UI)": Description, AC (11 sections, 5 inline mock-ups, flag thresholds I fixed as v1 defaults), Coding Notes plan. ONE card for all four parts (Rupert's choice over a split). Owner rhw, state New, area NCompass (inherited from sibling 22415, still Related), no assignee/CV/Billing/tags/estimates/Spec Review task - Rupert sets those and queues it. Mock-up kit `ncompass-backlog/mockups/22452` (web boards drawn by hand on the 22110 kit; headless Edge hangs here). Assumptions to watch: the person recording absence picks the reason (restriction is on viewing); Sickness Reason Administration is a desktop window like Request Type Administration; cost permission = ncFunctionCode 92 (modAdmin_SalespersonEngineers_Rates).

**Why:** The card is the spec now; the artifact page is background only.
**How to apply:** when this becomes a card, start from the page and those decisions, do not re-survey the data. Related: [[ncompass-hr-carry-over-22415]].

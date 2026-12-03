---
name: ncompass-service-job-time-tracking-22629
description: "PBI 22629 (Sam) service job time tracking proposal 2026-10-16 - one clock per engineer, settled decisions, Spec Review 22633 routed Sam then Rupert"
metadata:
  node_type: memory
  type: project
  originSessionId: d7b67474-c9c4-4f29-b15a-8d878d9adbf1
  modified: 2026-10-22T09:08:24.536Z
---

Proposal written to PBI 22629 on 2026-10-16: Acceptance Criteria (3 mock-ups, kit folder `ncompass-backlog/mockups/22629`) and Coding Notes (technical plan). Description is still Sam's original. Spec Review task 22633 is on Sam; he **assigns it to Rupert rather than marking it Done**, because Rupert reviews after or with Sam and closes it himself.

Decisions Rupert settled (do not re-ask):
- General feature behind a setting, default off. It does not need Calculus support mode.
- Tracked time prefills the entry's auto time (unposted periods). Posting can split a period at the entry's timer-stop cut-off.
- Idle: pause at last input, ask on return "add N min to job X?"
- The clock stays on the last job while the engineer is in other programs. Only another job window, close, idle, break, clock-out, hot-switch or exit moves or stops it.
- One clock per engineer across workstations, keyed on the logged-in salesperson, not Service_DefaultLeadEngineer.
- Visible on the job window (Tracked link + breakdown), a new Service > Engineer Activity live view, and a report.

Open for Sam:
- a cap on how old unposted time can be when offered,
- whether job totals should be person-hours,
- whether fixing the reports that ignore AutoWorkshopTimeSeconds belongs on a separate card.

22 Oct (Sam's Queries 22680, now assigned back to Sam):
- The clock moves only on opening a job or clicking/typing in it, never on `Activated`. Job windows and the entry window are MDI children and the job window hides itself during an entry, so Windows auto-fronts other jobs.
- Minimising keeps the clock running. This is proposed; Sam may choose "stops" instead.
- The AC and Coding Notes are updated.

Billing is No charge, so once 22633 is Done the card is buildable. It needs shared IDs reserved: 2 settings, 1 ncFunctionCode, steps for 2 tables plus indexes.

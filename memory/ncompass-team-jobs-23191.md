---
name: ncompass-team-jobs-23191
description: "PBI 23191 Team Jobs in Anywhere (Jordan Lane, web dept): draft spec blocked by 22629/22855/23168; refresh + Spec Review on Rupert when the last is Done; watch in backlog.json"
metadata:
  node_type: memory
  type: project
  originSessionId: 412920c1-c78b-4dc3-a02c-601edda4af06
  modified: 2026-10-26T14:27:46.950Z
---

PBI **23191** (raised 26 Oct 2026, Owner rhw, area Anywhere, state New, tag `cocoder-skip`, unassigned): an Anywhere "Service > Team Jobs" page for Jordan Lane's web department. It has two tabs:
- **What's changed:** a feed of events on mine / my team (cost centre) / watched jobs. The events are derived on read from `RepairJobStatusHistory` and `RepairJobEntry`, including "customer replied while waiting".
- **Team status:** a port of the desktop `frmCSS_SupportEngineerStatus` live grid.

Description, AC (marked DRAFT) and Coding Notes are on the card.

**Blocked by 22629, 22855 and 23168**, as native Predecessor links. Rupert's instruction: when the LAST of the three is Done, refresh the spec against the delivered code, add mock-ups, and raise "Spec Review - &lt;title&gt;" on Rupert in Ready to Start. Do NOT raise the review before that. This deliberately overrides [[spec-cards-need-review-task]]'s "same run" rule for this card.

The trigger is a `watches` entry in `ncompass-backlog/backlog.json` (card 23191, `waitFor: [22629,22855,23168]`). The backlog-run skill does not document `watches`, and on 26 Oct none of the existing watches had come due yet, so it is unproven that a tick checks them. When asked about loop health, check this one by hand.

Key facts for the refresh:
- **Settled by Rupert on 26 Oct, do not re-ask:** "waiting on customer" is flagged ONLY by the status changing from a waiting-on-customer status to any other status. There is no email detection and no inbound-email marker column. An emailed reply trips the flag only where `Email_Exchange_AutoProcess_ServiceJobUpdateStatus` is set (open question 3 for Jordan).
- `EngineerLiveStatus` is written only by each engineer's own Support Panel.
- The `NCNotification` tables (steps 6074-6076) are unused on every branch.

Related: [[ncompass-service-job-time-tracking-22629]], [[ncompass-staff-analytics-build]], [[ncompass-projects-webui-23168]].

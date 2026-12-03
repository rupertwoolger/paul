---
name: ncompass-devops-stage-sync-23273
description: "PBI 23273 DevOps stage sync for service jobs (27 Oct 2026): spec decisions, reserved IDs, branch/worktree, tasks, and Rupert's ask to send the review to Joe on delivery"
metadata:
  node_type: memory
  type: project
  originSessionId: 022cf7fe-a089-4fc9-aeb4-caecc786e542
  modified: 2026-10-27T17:07:34.307Z
---

PBI **23273** "Service Jobs: DevOps stage sync" was raised 27 Oct 2026 at Rupert's ask. Spec in Acceptance Criteria; scratch copy `scratchpad\card\spec.md` of session 022cf7fe.

**Decisions (Rupert):**
- Stages: Not started, In review, Coding, Testing, **Documentation** (not "Docs"), **Finalising**, Done, **On hold**. Documentation comes BEFORE Finalising.
- Customer notification is sent automatically by the sync.
- "Block automatic status changes" tick box goes on job STATUSES (Job Status Administration), off by default, and blocks the DevOps sync only.
- First sighting of a linked job changes the status and notifies the customer.
- The sync's entries go on the job report.
- frmRepairSteps' DevOps label shows the LIVE stage, with a recorded-vs-live tooltip. Display only.

**Reserved on releases/1119 (6d0203f9fe):** steps 6501-6504 (DevOpsStage, DevOpsStageMatch, RepairJob.DevOpsStageCode, RepairJobStatus.BlockAutomaticStatusChanges), version 6505, ncSettingID 2325/2326, ncFunctionCode 5392. The sweep reuses ncSubmissionType 52 subtype 2.

**Build:** branch `feature/23273-devops-stage-sync`, worktree `C:\Work\nc-23273`, Coding Version placeholder (base = schema branch releases/1119).
- Tasks: Coding 23274 (Rupert), Code Review 23275, Test 23276 (David), Update release notes 23277, Merge 23278.
- **Delivered 27 Oct:** PR **3845** (published) into releases/1119, head 841fbc4c6a. Joe Fisk (jfisk@) is the required reviewer, and Code Review 23275 is on him, Ready to Start. Coding 23274 was closed Done as Copilot Coding.
- Review fix of my own: the notifier sends through the new awaited `Emailer.SendMailNetAsync`, because `SendMailNet` returns before an Exchange send finishes and has a `MsgBox`.
- Not verified: no live DevOps run, no email or SMS sent, no window opened.
- Deferred repo note (it needs the merged code): "unattended email sends use `Emailer.SendMailNetAsync`".

**Test Tools side:** PR 3844 (NCompass Test Queue repo, branch `feature/customer-status-documentation-order`, v1.23) makes the customer status report use the same order. The BAW Development Status page still has the old rules and the "Docs" label (offered, not done).

Related: [[ncompass-team-working-pattern]], [[ncompass-enum-pool-collisions]].

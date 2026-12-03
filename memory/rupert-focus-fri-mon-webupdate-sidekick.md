---
name: rupert-focus-fri-mon-webupdate-sidekick
description: "Rupert's focus on Fri 30 Oct and Mon 2 Nov 2026: streamlining WebUpdate and automatic updates, and finishing Paul's sidekick for Joe (proposed name Ringo); flag it to him on those days. Clover is on hold pending Jasmine's account and terminal (task 23298)"
metadata:
  node_type: memory
  type: project
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-10-30T10:44:55.940Z
---

Rupert set this on 28 Oct 2026:
- **Fri 30 Oct and Mon 2 Nov:** he will focus on two things, and wants them flagged to him on those days:
  - streamlining WebUpdate and automatic updates;
  - completing Paul's sidekick for Joe.
- **WebUpdate background:** PBI 21700. See [[ncompass-webupdate-kb-draft]].
- **The sidekick's name:** Rupert confirmed **Barry** on 30 Oct 2026 (my "Ringo" was rejected).
- **30 Oct 10:28 (Rupert chose "both"):** a Fable review of the WebUpdate plan is running (output in `ncompass-backlog\triage-tmp\webupdate-review\review.md`). A Barry spec and card are being drafted, but only if existing work is found; otherwise the agent returns questions.
- **Barry's concept** lives in a separate Claude session titled "local cocoder skill concept": a local Cocoder skill, run in a session on Joe's PC, and allowed to push. The handover note is `ncompass-backlog\handover-barry-2026-10-30.md`. Barry's work happens in that session, not the backlog loop.
- **Licensing server source:** https://findesolutions.visualstudio.com/_git/NCompass%20Licencing%20Server. Rupert owns it; changes must stay backwards compatible, so add new authenticated calls rather than change the existing ones.
- **Clover (22934) is on hold** until Jasmine Richardson (jrichardson@findesolutions.com) has a Clover developer account and a test terminal. Her task is 23298, raised 28 Oct.
  - Keep Clover off Joe's runway list until 23298 is Done, then put it back.
  - 29 Oct 2026: Jasmine closed 23298, so the hold has lapsed; 22934 is back on Joe's list from Mon 2 Nov (Spec Review 23342).

**Why:** Clover can't be built or tested without the account and the terminal. Rupert is protecting those two days for the update work and the sidekick.

**How to apply:**
- Both points are steering decisions in `release-runway-steering.json`.
- A one-shot reminder is set for 08:47 on Fri 30 Oct, but it lives in this session only. If the session has gone, raise these with Rupert when he is next in.

Related: [[ncompass-team-working-pattern]], [[release-runway-6pm-weekday-job]].

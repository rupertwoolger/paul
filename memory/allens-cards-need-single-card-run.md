---
name: allens-cards-need-single-card-run
description: "Allens BigCommerce cards are based on and PR into releases/Allen's_Big_Release_Branch (Ian, 20 Oct 2026; previously feature/20318); the unattended queue can't resolve that base, so run them single-card with the base named"
metadata:
  node_type: memory
  type: project
  originSessionId: b18fa1fe-1050-432d-b922-297b83364fd3
  modified: 2026-10-20T09:12:38.554Z
---

**Since 20 Oct 2026, per Ian:** Allens BigCommerce work (Sync Tool) is based on, and PRs into, `releases/Allen's_Big_Release_Branch`. That branch is feature/20318 380dfd7 plus a stamp commit.

Ian had 22526 moved there: it is now on PR 3757, and the old PR 3745 into `feature/20318-allens-bigcommerce-parity` was abandoned. Before that, the work lived on `feature/20318-allens-bigcommerce-parity`. Never merge Allens work into the ordinary `releases/*` (11.xx) branches.

The backlog runner takes its base from Coding Version only. A branch name there parks the card with a question: `devops-link release <branch>` exits 2 with `unusable-version` (checked 2026-10-14).

**Why:**
- On 2026-10-14 Rupert asked for 22526 to be queued. Queueing it would have either based it wrongly or parked it.
- On 20 Oct Ian said the customer's release branch is `releases/Allen's_Big_Release_Branch`, not the feature branch.

**How to apply:** for an Allens card:
- set Coding Version to `releases/Allen's_Big_Release_Branch` (22526 carries it);
- do not tag it `cocoder-ready-*`;
- run it single-card from this session, with that branch as both the base and the PR target, and the Test task to Daniel Hudson.

Quote the apostrophe carefully in shell commands. A per-card base override in the runner would remove all this; it isn't built.

Related: [[ncompass-16438-allens-condition-values]], [[ncompass-backlog-queue]].

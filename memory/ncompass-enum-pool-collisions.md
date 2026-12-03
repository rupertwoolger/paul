---
name: ncompass-enum-pool-collisions
description: "Shared ID pools (schema steps, ncSettingID, ncSettingType, ncFunctionCode) - the 2026-09-14 rule that every ID is reserved on the schema branch first, schema sync before allocation, and the merge-schema hand-off"
metadata: 
  node_type: memory
  type: project
  originSessionId: cdc2fc4a-490a-48ce-8d08-3e3390b0cac9
  modified: 2026-10-10T07:37:10.555Z
---

**Update 12 Nov 2026:** schema steps for 11.20 and later are no longer reserved. They are ledger steps, see [[schema-ledger-from-1120]]. The reservation rules below still apply to enum pools, and to legacy Case steps that must back-port to 11.19 or older.

Shared pools in `Libraries/NCompassLib/Enums/SettingEnums.vb` (`ncSettingID`, `ncSettingType`),
`SecurityManagementFunctions.vb` (`ncFunctionCode`) and `SchemaChanges.vb` (`Case` steps) are
allocated per branch, and a duplicate enum value compiles and resolves silently to the wrong member.
The 2026-09-04 clean-up renumbered six branches (owner's rule: a merged claimant wins, otherwise the
OLDER claimant keeps the number).

**Rule since 2026-09-14 (owner's decision):** every shared ID - step or enum member - is committed to
the schema branch the moment it is allocated (`schema next` -> `schema worktree` -> `schema commit`
-> `schema pick`); only what the ID is *for* (function definition, `AddSettingToGCE`, reading code)
goes on the feature branch. **Before allocating, run `devops-link schema sync --branch <schema>
--base <card's release>`**: it merges the card's release branch into the feature branch, then the
schema branch if the release does not yet contain it. Exit 2 (conflict, aborted; or the schema branch
is a later release than the card's) is a hand-off: `devops-link task merge-schema <id>` (Assigned To,
else Owner), park on `cocoder-questions`, move on; the task coming back reads as `build` in the inbox.

**Why:** PR 3445 (card 17467, 2026-09-09) took step 6296 from releases/1117 onto a branch based on
releases/1119 that ended at 6291; the pick conflicted and was resolved by hand, leaving the branch
with 6296 and no 6292-6295. Nothing was on a feature branch - 1119 simply lagged 1117 - but the
feature branch should have been brought up to date first. Separately, `SecurityManagementFunctions.vb`
was not on `schema commit`'s allowed list until 2026-09-14, so ncFunctionCode 5335-5337 sat on three
feature branches (19860, 18987, 18620 - the user's own) with every release branch at 5334.
**How to apply:** never resolve a `schema sync`/`schema pick` conflict by hand in an unattended run;
merging releases/1117 straight into a 1119-based branch conflicts on files 1119 already reconciled,
which is why the release branch is merged first. Next free values on 2026-09-14: ncSettingID 2235
(1118 tops at 2234, 1117 at 2232), ncFunctionCode 5338 - but always take them from `schema next`.
Related: [[ncompass-backlog-queue]], [[ncompass-devops-link-env]].

## 2026-10-10 — placeholder cards merge the schema branch, they do not pick

Rupert's decision (2026-10-09): a card with Coding Version `Next Release After Tested OK` (or empty, which
gets that value written) is **based on the schema branch**, so the reservation is already in its history:
`schema sync --branch <s> --base <s>` is one merge and there is no `schema pick`. Only a card with an
explicit version older than the schema branch still picks. Reservations are still made on the schema branch
first. See [[ncompass-pending-version-flow]].

## 2026-10-08 — a picked reservation always conflicts once a later ID lands

PR 3659 (card 21997) carried ncSettingID 2267 via `schema pick`; 2268-2272 were then reserved on
1118 and merged forward, so the PR conflicted on SettingEnums.vb against 1118, 1119 and 1120 -
a textual end-of-enum overlap, not an ID clash (keep the release side + the single 2267 line).
**Azure DevOps still reported `mergeStatus=succeeded`** - it is stale; test with
`git merge-tree --write-tree origin/<target> origin/<src>` before calling a PR clean or a move safe.

## 2026-09-16 — a real near-miss, caught only by the push

Reserving an `ncSettingID` for card 21120: read the enum on `releases/1118`, highest was **2236**, so
took **2237**. `devops-link schema commit` then **failed to push** — the branch had moved. The commit
that landed in between (`c52160da6d "setting ids"`) had taken **2237, 2238 and 2239**.

So the value was genuinely free when read and genuinely taken minutes later. Re-fetched, reset onto
the new tip, re-checked, took **2240** (`5c0dfbcc3a`).

**The lesson: "I checked it was free" is worthless on its own.** The reservation is the *pushed
commit*, not the reading. A rejected push is the guard working — re-fetch, re-read the top of the
range, pick again, and never assume the value survived. This is the same failure mode as an agent
taking `EntityType = 25` unilaterally the day before, except here the collision was real rather than
hypothetical.

**27 Oct 2026:** the 6500 hundred is open on releases/1119 (e178d1fe52, landed by hand as the bot with Rupert's go-ahead): ApplySchemaChanges_6500 + EnsureSchemaLevel arm (6600 error arm next) + version 6501. Step 6500 = RepairJobStatus.AnalyticsReportDescription (22855). Next free step 6501; `schema next` works normally again until 6599.

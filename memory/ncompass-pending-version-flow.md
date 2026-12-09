---
name: ncompass-pending-version-flow
description: "The 2026-10-09 flow change: cards with Coding Version 'Next Release After Tested OK' are based on the schema branch and get their release at the Merge task - what was built on 2026-10-10, what is still on Rupert, and the switch-over steps for moving the schema branch to releases/1119"
metadata:
  node_type: memory
  type: project
  originSessionId: 51e1f729-cfd2-4976-b1b5-3a957f31075b
  modified: 2026-12-01T14:46:37.868Z
---

Rupert's decision (2026-10-09; plan `~\.claude\plans\i-m-considering-that-for-luminous-willow.md`): a card
with no explicit version carries the picklist value **`Next Release After Tested OK`** (exact spelling; the
list is *suggested*, so case/free text also pass the In Progress rule), is **based on the schema branch**,
merges the schema branch in (no `schema pick`), PRs against it, and gets the real Coding Version written when
its `Merge after Testing Completed Successfully` task completes. Numeric-version cards are unchanged. App
repos follow the NCompass schema release number (releases/1119 -> NCM/WAS releases/1119, Sync Tool
releases/51.11.19 - **not cut yet as of 2026-10-10**).

**Built 2026-10-10 (DevOps-Link branch `feature/swtch-to-cocoder-and-support-estimates`, local commits
51e91e2 WIP, ba13c38 drift sync, eab6e9c CLI, 10315a1 skills - NOT pushed, installer NOT re-run):**
- CLI: `PENDING_VERSION`/`isPendingVersion`/`schemaBranchFor` in repoRouting; `decideReleaseCut` action
  `pending` (+ reasons `pending-version`, `pending-branch-missing`); `release <placeholder> --schema-branch <b>`
  exits 0 `{pending:true, branch}` if origin has the branch, else 2; `card`/`route`/`inbox` emit
  `codingVersionPending`; merge standing direction = the completion checklist. All suites pass.
- Skills in `claude/` (canonical) rewritten; the installed `~/.claude/skills` copies still carry the OLD text
  until `install-claude.ps1` runs - Rupert chooses the moment (between backlog-run ticks, then restart the
  loop). Two installed-only edits were ported into the repo first (env.md line 271, release-runway chain).
- 18 of the 20 `Current sprint version` cards migrated to the placeholder; **2784 and 3334 could not be**
  (retired state `Tested OK` rejects every save). `TBC` (6) and `n/a` (4) cards deliberately left.

**Completed later on 2026-10-10 once Rupert asked explicitly:**
- KB pages 957/1103/1105/1109 published (`docs get` reports the guard field as `updatedAt`, camelCase - the
  snake_case regex silently matched nothing); docs-review task 22272 on Rupert under PBI 20583. Page 957's PNG
  stand-in of the task diagram predates the Merge stage; the Mermaid text is current.
- Forward merges 1117->1118->1119->1120->1121 all pushed (script `forward-merge.sh` in the scratchpad: the only
  tolerated conflict is the copilot-instructions sentence, resolved "ours" + re-apply). PRs 3699-3701 are
  now zero-diff against their targets and can be abandoned; 3698 and 3702 were completed by Rupert.
- Sync Tool `releases/51.11.19` cut by Rupert.
- DONE 2026-10-10 on Rupert's say-so: copilot-instructions "Shared ID pools" rewrite = draft PRs **3698-3702**
  (docs/pending-version-notes-1117..1121 -> releases/1117..1121, linked to PBI 20583). Rupert resolved the
  1118->1119 FieldCalls.vb conflict himself the same day and fixed cards 2784/3334. 1120->1121 still behind (171).
- Still to do: cut Sync Tool 51.11.19 before a Sync Tool placeholder card starts.
- Permission-classifier lesson: `devops-link docs update` (KB) and a combined `git worktree remove` + multi-branch
  push were refused in auto mode as external/shared writes; the same push loop went through once Rupert asked
  for it explicitly. Ask first, do not retry unasked.
- Scripts side (done, `~\.claude\ncompass-backlog`): `release-runway-config.js/.ps1` read `backlog.json`
  (`runSchemaBranch`, `runReleaseBranches` now incl. 11.17 and 11.21, `runCodingVersion` removed); gather/join/
  export/merged/dayevents/build/narrative/schema-cards/diff/baw-status-build/tick\budget.js de-hardcoded;
  MERGE OK + BAW OK fixtures include a placeholder card. The narrative template for the next day is the newest
  `release-runway-make-narrative-<date>.js` - check it carries the `vers()`/`step()` edits before copying it.

**Final review 2026-10-10 (independent agent, then fixes committed as 4f21a36 and pushed; installer re-run):**
`codingVersionPending` is true ONLY for the placeholder - an empty field reads `codingVersion: null,
codingVersionPending: false` and takes the same first arm (the skills now say so); `release`/`checkout`/
`notes stamp` for an app or Sync Tool card run from THAT repo's worktree (the mapping follows the checkout's
remote); forward-merge check direction is `origin/releases/<N+1>..origin/releases/<N>`; a non-release
`--schema-branch` is a gate answer (exit 2, `pending-version`), not a throw. Known cosmetic leftovers:
`release-runway-merged.ps1` hard-codes the `11.` major; when the schema branch becomes 1119, placeholder cards
leave the support testers' "others" lists in export.ps1 (11.19 is not a support version) - by design.

**`devops-link pending-version sweep` (2026-10-10, commit 0d99835, Rupert's ask):** runs live in `tick.ps1`
(`--brief`) and as `--dry-run` in the runway gather. Writes the release when exactly one PR completed into a
release branch, no PR active into a release, no Coding/Review Changes/Failed Testing/Test task open, the Merge
task Done, and card+tasks+PR quiet 15 min; otherwise (Merge task open after grace, or two releases) raises a
`Set Coding Version - <card>` task (new kind `set-version`, Ready to Start, Assigned To else Owner) - Rupert's
rule: developers work from tasks, not comments. An unreadable PR blocks the card. Logic in
`src/core/pendingVersion.ts` (26 tests). First live dry run: 18 placeholder cards, all `no-completed-release-pr`.

**Test Queue app vs the placeholder (checked 2026-10-10, main clone `source\repos\NCompassTestQueue` on
`feature/20050-build-selection-fixes` v1.14; `C:\Work\ntq-agent` is STALE at eec5664 and lacks 22138):** which
cards are "in a build" comes from git commits between the two build tags + ADO's commit/PR work-item links
(`Builds\BuildComparer.vb` CompareAsync), never from Coding Version - unaffected. Broken by the placeholder: the
22138 "Applies to: <Coding Version>" line (`ReleaseNotesDocument.vb` AppliesTo prints any non-empty value) and
the "no Coding Version" warning (`CardsMissingCodingVersion` tests blank only). Proposed fix: derive the release
from the first build's tag (`FirstBuild.Major`), treat the placeholder as blank. 22138 is not on master yet.
The sweep ignores `docs/` source branches since afb0c5e (a knowledge-file PR is linked to a card and lands on
every release).

**2026-10-13 bulk move (Rupert's ask):** 118 open 11.19/11.20/11.21 cards with no completed PR into any
`releases/*` (card + child-task PR links, cross-repo PRs via org-level `_apis/git/pullrequests/{id}`) set to the
placeholder; scripts in that session's scratchpad. Left alone by decision: kb-documentation cards, 22138 (Test Queue),
and 16194/20726/1185 (code reached a release by direct commit, no linked PR). Rupert chose to KEEP the schema branch
at releases/1118 even so - many moved cards have open PRs into 1119/1120; do not "fix" their targets.

**2026-10-20 sweep of 11.19 (same rule, Rupert's ask):** 39 open cards, 25 merged (completed PR into releases/*, incl. some merged only into 1118 - forward-merged, so kept); moved 14731, 20482, 20661, 22732; left the 10 kb-documentation cards. Classifier/setter scripts: session scratchpad `pending1119.ps1` (card + child-task PR links, org-level PR lookup) and `set-pending.ps1` (rev-pinned PATCH as the bot, read-back).

**Switch-over to releases/1121 DONE 2026-11-19 ~13:00 (Rupert: 1120 released):** `backlog.json` `runSchemaBranch`, `~/.devops-link/config.json` and rules-check-brief.md -> `releases/1121` (backups *.bak-20261119*). Rupert approved Paul doing the 1120->1121 forward merge and retargeting all 135 open PRs into 1120 to 1121, with Coding Version 11.20 -> 11.21 on their cards.

**Switch-over to releases/1120 DONE 2026-11-10 16:17 (Rupert: 1119 about to release, immediate effect):** `backlog.json` `runSchemaBranch` and `~/.devops-link/config.json` `baseBranch` -> `releases/1120` (backups *.bak-20261110*). At that moment 1119 had ~15 commits not yet forwarded to 1120 (incl. the 11.19.00 release build and repo note 0b0cf1ae15) - forward merges are people's job; reserve new IDs on 1120 from now.

**Switch-over DONE 2026-10-16 (Rupert asked; 1118 already fully in 1119, all three at v6451):** was: `backlog.json` `runSchemaBranch` ->
`releases/1119`; `~/.devops-link/config.json` `baseBranch` -> `releases/1119`. Nothing else.

See [[ncompass-enum-pool-collisions]], [[review-against-coding-version-branch]], [[ncompass-backlog-queue]],
[[knowledge-files-per-release-branch]].

## Test Queue follow-up, card 22273 (2026-10-10)
Built by a subagent in `C:\Work\ntq-agent` on `feature/22273-applies-to-first-build`, cut from Rupert's
`feature/20050-build-selection-fixes` (PR 3695, still active) because master lacks the 22138 code; commit b151371,
v1.15, 0 warnings. New `Builds\CodingVersions` module (IsVersion/IsPending/DisplayFor), `BuildTag.Release`,
`AppliesTo` = real Coding Version else first build's release, missing-version warning covers the placeholder, page
shows "Next release". No test project exists in that solution; verified by reflection against the exe. Tasks
22274-22278, notes written, `cocoder-review`. **The bot still has no access to the Tester Tools project** (the
repo listing under the PAT omits NCompassTestQueue), so the PR is Rupert's to raise; a fast-forward of master from
his branch was refused by the classifier as a merge without review - PR 3695 is the review, leave it to him.

**Switch-over to releases/1122 DONE 2026-12-01 14:45 (11.21 released at 14:40):** done by the release runbook (release-runbook.js), not by hand - backlog.json runSchemaBranch, ~/.devops-link/config.json and the C:\Work\nc-schema worktree. The briefs no longer hard-code the branch; they read runSchemaBranch. 153 PRs retargeted 1121 -> 1122.

**Switch-over to releases/1123 DONE 2026-12-09 09:19 (11.22 released 8 Dec 15:2x, WebUpdate build 6972):** release runbook again; the forward merge 1122->1123 (d7ec765cfa) waited for Rupert's OK in chat. 167 PRs retargeted to releases/1123.

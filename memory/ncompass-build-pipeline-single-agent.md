---
name: ncompass-build-pipeline-single-agent
description: NCompass release builds run on one self-hosted agent (CalculusHouse pool); batch trigger added 2026-10-07 via PRs 3673-3676 on 1118-1121
metadata:
  node_type: memory
  type: project
  originSessionId: 438b6a72-f19f-44ea-929b-657a44bada30
  modified: 2026-10-26T11:39:18.254Z
---

The release build is `azure-pipelines/ncompass-calculushouse.yaml`, triggered by pushes to `releases/*`, on the self-hosted `CalculusHouse` pool, which has **one agent** (Rupert, 2026-10-07). Builds of all release branches queue FIFO behind each other; ADO has no queue priority.

On 2026-10-07 Rupert asked for `batch: true` on the trigger from 1118 onwards: PRs 3673 (1118), 3674 (1119), 3675 (1120), 3676 (1121), branches `utility/pipeline-batch-trigger-NNNN`, no card. The trigger is read from the pushed branch's YAML, so any new release branch cut from an older one needs it too.

**Licences are not the limit (checked 2026-10-26):** the org has 6 self-hosted parallel jobs (1 free + 5 VS Enterprise) and uses 1, so extra agents cost nothing. Read it with `az rest` (rhw) on `_apis/distributedtask/resourceusage?parallelismTag=Private&poolIsHosted=false`; the bot PAT gets 401. Recommended to Rupert for Sync Tool queueing behind NCompass: a second agent on CSS-DEV-BUILD in its own pool for the Sync Tool project, leaving NCompass's pool at one agent.

**Why:** a burst of merges to one release branch was queuing one full build per commit ahead of other branches.

**How to apply:** with one agent the PR-number race in `GetBuildNumber.ps1`/`TagCommit.ps1` (next PRnn from max remote tag) cannot bite; it would if a second agent were ever added. Long paths: a worktree under the session scratchpad fails "Filename too long" — use `C:\Work\nc-*`.

**Pipeline changes do not reach open feature branches (2026-10-12).** A build runs the `azure-pipelines/` scripts from the branch it builds, so after 20050 (PR 3650, 1118 on 2026-10-08) branches cut earlier still used the old tag regex and 11.18.PR386 was issued twice (21813 and 22147). Fix: one Cocoder commit per open-PR branch setting `azure-pipelines/` + `NCompass.System/ncompass-single-folder-calculushouse.yaml` to the target release's copies (temp-index `commit-tree`, no checkout), 79 branches pushed. Any future change to the numbering or tagging scripts needs the same sweep. PR 2925 (Joe, still 11.17 code, 21 stale pipeline files) was left alone; PRs 3674-3676 (batch trigger) are already contained in 1119-1121. The stray plain tag `pr/1118/PR386` still points at 22147's commit 2d470e6f.

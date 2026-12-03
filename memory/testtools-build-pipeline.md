---
name: testtools-build-pipeline
description: "NCompass Test Tools (Test Queue app) build pipeline, 27 Oct 2026: PR 3836 in the NCompass Test Queue repo, hosted windows-latest, own blob container, Rupert's setup steps"
metadata:
  node_type: memory
  type: project
  originSessionId: f80bd07e-1bd5-4847-9285-ff1e7d7090fe
  modified: 2026-12-01T16:04:07.834Z
---

Rupert asked (2026-10-27) for the Test Queue app, now "NCompass Test Tools", to be published to the Azure blob store alongside NCompass.

- **PR 3836 merged 2026-10-27** into master of the new repo *NCompass Test Queue* (merge commit fd7a7ce, completed by Cocoder at Rupert's request; source branch and worktree removed). No card raised.
- `azure-pipelines/testtools.yaml` runs on the **hosted `windows-latest`** image, not the single-agent CalculusHouse pool, so it never queues behind NCompass. It uses VSBuild with `-restore`.
- `azure-pipelines/PublishTestTools.ps1` zips every exe, exe.config and dll from bin\Release, excluding pdb and language folders: 8 files in 1.21. It writes `<major.minor>/NCompassTestQueue-<ver>.zip`, `builds/<ver>.yaml` and `latest.yaml`.
- The upload uses `az storage blob upload` with the account key, only on master pushes. PR builds zip only. It refuses the `ncompass` container, because the app lists that container's `builds/` as NCompass builds.
- The version is the exe's FileVersion (`1.22.*`), which also names the run.
- The script checks the zip locally: run it without -Publish (done 2026-10-27, 8 files, 0.8 MB). The upload and the hosted build are unproven until the first run.

**Live since 2026-10-27:**
- The pipeline is "NCompass Test Tools" in the NCompass Test Queue project. The `azure` group points at storage account `updatefiles`, container `testtools`.
- The first manual run, 1.21.9796.20836 from master fd7a7ce, succeeded. It wrote the zip (8 files, 886,799 bytes), `builds/1.21.9796.20836.yaml` and `latest.yaml`, verified by download.
- Rupert's `az login` can list and download that container with `--auth-mode login`.
- The first automatic run came from merging PR 3837 (23257): 1.22.9796.21680 from master 982e877. It was published at 12:02 on 2026-10-27, and latest.yaml points at it.

**Branch builds (30 Oct):** a manual run with the `publishBranchBuild` parameter publishes a branch build but never changes latest.yaml. This is commit 5637062 on feature/23258-guided-testing, so it reaches master with PR 3843. Run 5742 published 1.23.9799.18355.

**1 Dec 2026: the Cocoder PAT CAN queue pipeline 47** (run 6764, the combined branch build, queued at Rupert's request; the Build execute scope has landed). Queue only when Rupert asks, never with his login.

**STOPPED 24 Nov 2026 (Rupert): never queue Test Tools runs with Rupert's az login again.** The Cocoder PAT gets 401 on pipelines; Rupert is adding Build (Read & execute) to it - reminder task 24725 (under 24011). Until it lands, queue nothing: tell Rupert when a build is wanted. **Remind Rupert whenever a Test Tools build fails** (or cannot be queued). Once the scope is added, check the bot can queue a run, then mark 24725 Done.

**Rupert's setup (step-by-step given 2026-10-27, done):**
1. Create the `testtools` container.
2. Create the `azure` variable group in the NCompass Test Queue project: azureStorageAccountName, azureStorageAccountKey (secret), azureStorageContainer=testtools.
3. Merge PR 3836.
4. Create the pipeline from `/azure-pipelines/testtools.yaml` on master.
5. Do the first run, and permit the variable group when asked.
6. Optional: add Build (Read & execute) scope to the Cocoder PAT so the bot can queue and watch runs. Without it, the bot PAT gets 401 on pipelines.

**KB:** page 977 rewritten for 1.22 and renamed "NCompass Test Tools - installing and testing builds" on 2026-10-27 (https://kb.findesolutions.com/link/977). It still has the requiresreview tag.

Related: [[synctool-build-pipeline]], [[ncm-was-route-to-ncompass-session]].

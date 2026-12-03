---
name: synctool-build-pipeline
description: "Sync Tool Azure pipeline built 2026-10-16 - draft PRs 3736-3739 on releases/51.11.16-19, spec doc URL, Rupert's pending Azure setup, version rules"
metadata:
  node_type: memory
  type: project
  originSessionId: 723943c1-4886-40d6-b924-ab25a9e06d86
  modified: 2026-10-16T13:45:59.938Z
---

On 2026-10-16 the Sync Tool (repo *Magento Sync Tool*) got a pipeline modelled on NCompass's. The code is in draft PRs
3736 (51.11.16), 3737 (.17), 3738 (.18) and 3739 (.19), on branches `utility/synctool-pipeline-51.11.NN`. No card was raised.

- **Spec and checklist** live in the doc "Sync Tool build pipeline":
  https://claude.ai/code/artifact/72e2e5a4-2e4c-4cc2-a61e-06c104a615f9. It is private until Rupert shares it.
- **Rupert's setup.** In the Magento Sync Tool project: add the CalculusHouse pool, set up repo permissions, create an
  `azure` variable group, create the pipeline from `azure-pipelines/synctool-calculushouse.yaml` with its default branch
  set to the newest release, then do the first run.
- **First run (2026-10-16), `51.11.19.PR1` on the utility branch.** It compiled, then failed at the tag push with
  TF401027 GenericContribute.
  - Runs act as **Project Collection Build Service (findesolutions)**, the org-id identity, because the project does
    not limit job authorization scope.
  - Pushing a tag needs **Contribute** as well as Create tag.
  - The zip, artifact and storage upload were still unproven at that point.
- **Version rules.**
  - `FeatureNumber` is removed. `ReleaseStage "R"` plus `BuildNumber` makes a release build.
  - The label comes from AssemblyMetadata. A local build reads `51.11.NN.local`.
  - Tags are `pr/1119/PR7[-feature<card>]` and `release/1119/NN`.
  - Unlike NCompass, a release branch at R whose tag is already used builds as a PR build.
- **Uploads.** Builds go to Rupert's own `synctool` container, which sits next to `ncompass`.
  - Changed on 2026-10-16, commits 3faafe2 and its cherry-picks on all four PR branches.
  - Rupert then asked for the container to come from the variable group again (commit 3b4a8c6 and cherry-picks).
    The Sync Tool project's own `azure` group now has `azureStorageContainer` set to `synctool`.
  - That group must never be shared with NCompass's.
  - The layout matches NCompass: `<major>/<label>.zip` plus a `builds/<label>.yaml` index.
  - Never upload to the `ncompass` container: the Test Queue lists its `builds/` folder.
- **Scope setting.** "Limit job authorization scope to current project" is now ON in the Sync Tool project, which
  fixed the tag push.

**Why:** test builds needed the card number committed by hand, and that leaked into releases (`51.11.17.14.feature0`).
**How to apply:** a Sync Tool card that needs a test build is queued on the pipeline once the setup is done. Never set
a version in `ModGlobal.vb` for one. Hooking the pipeline into the Test Queue would be a separate card. See
[[ncompass-build-pipeline-single-agent]] and [[ncm-was-route-to-ncompass-session]].

## Own agent pool (2026-10-26)
- Sync Tool builds now use pool **`Calculus House - Sync Tool`**, a second agent `CSS-DEV-BUILD-ST` on the same machine
  (`C:\azagent-st`), so they no longer queue behind NCompass. Setup page: https://claude.ai/artifact/1NyTQioCxYTQTCvFrxKNQ2
- Pool change committed on 51.11.16 (d3638af) and **full forward merges** pushed to .17 (437def9) and .18 (cd8aeb6), at
  Rupert's request. `[skip ci]` in the message stopped the pushes triggering builds.
- The .18→.19 merge (bd9ebab) was pushed on 2026-10-26 after Rupert confirmed. It carried 9 PRs .19 lacked:
  3428, 3501, 3532, 3569, 3632, 3644, 3705 + the 51.11.17.16 hotfix.
- Allen's_Big_Release_Branch was skipped (Rupert): it has no pipeline at all, and it is a Feb 2025 layout with no
  `MagentoAPILink.Common/ModGlobal.vb`.
- **Trap: Sync Tool release branches are NOT kept merged forward.** Every forward merge conflicts in ModGlobal.vb on
  BuildNumber and the version label. Resolve by keeping only the target's side of the conflict hunk, not the whole
  file. List the incoming PRs with `git log --merges` before offering to merge; `head` truncation under-reported them once.

## Build warnings, card 23198 (2026-10-26)
- PBI 23198 (Owner Rupert, CV unset), draft PR 3826 into releases/51.11.19, branch feature/23198-build-warnings, 5 commits.
  87 warnings went to 0. WarningsAsErrors is on in both app projects, so a merge that brings a warning back now FAILS the build.
- New site setting `AllowInvalidCertificates` (default FALSE) replaces process-wide TrustAllCertificatePolicy. Sites with
  self-signed website certs must turn it on after upgrading. SSL3 / TLS 1.0 in ServerProtocolCipher are flagged, not changed.
- Code Review task on Rupert (Neil+Ian off that week), Test task on jlane@. Scripts: C:\Work\st-warn-*.js.

---
name: ncompass-1120-bundle-23259
description: "27 Oct 2026 split - untested 11.20 work (19970, 21050, 21052, 22729, 22730) moved to feature/23259-1120-pending-testing in NCompass/WaS/NCM; tracking PBI 23259; rules while the bundle is open"
metadata:
  node_type: memory
  type: project
  originSessionId: e30572e9-377d-42e3-9783-1afda49467f9
  modified: 2026-10-27T12:52:45.582Z
---

Rupert's decision (27 Oct 2026): `releases/1120` and `releases/1121` hold only tested work; untested 11.20 work waits on ONE bundle branch, merged back when every card on it has passed testing. From now on cards reach a release branch only once tested.

- Tracking PBI **23259** (Rupert). Bundle branch **`feature/23259-1120-pending-testing`** in NCompass, WaS and NCM; each bundle tree was proven identical to pre-split 1120 (NC ac4dcc54c1, WaS 6cfab344, NCM 67eccf09).
- Revert PRs (merge commits, by the bot): NC **3838** (reverts PRs 3758, 3748, 3608, 3499, 3496), WaS **3839** (PRs 3759, 3749 + 437db73e, 6b0fa48b, 48cf7d4d), NCM **3840** (b4d68b97). After the split WaS/NCM 1120 = their 1119 base + `version="11.20.0"` only. NC 1120 forward-merged into 1121 (927526b372).
- **22487 was never moved**: PR 3744 is an exact undo of PR 3726, so it had no net change on 1120.
- The five cards: Coding Version `Next Release After Tested OK`; Merge tasks kept OPEN (22954, 23260-23263, bundle instructions in their descriptions) - that open Merge task is what stops the pending-version sweep writing 11.20 from the old completed PRs into 1120.
- **Rework on these five goes to the bundle branch** (branch off it, PR back into it), never to a release branch - the backlog runner does not know this by itself.
- Draft PR 3793 (19970 follow-up, task 22952) now targets the bundle (Rupert retargeted it by hand - the classifier refused the bot's PATCH). WaS 1119 dee1af47/dc4e7b93 not yet forward-merged into WaS 1120 (Neil's normal job).
- Builds (all passed): 1120 after split **11.20.PR80**, 1121 **11.21.PR17**, bundle **11.20.PR81-feature23259**, WaS bundle **11.20.0-build6**, NCM bundle **11.20.0-build3**. Trap: the app bundle builds share the `11.20.0-builds` folder with real 1120 app builds and outnumber them (WaS 1120 = build5, NCM = build2) until the next 1120 app build.
- When merging back: merge the next release into the bundle per repo (expect a WaS package-lock conflict; rebuild the api tarball), one PR per repo, merge commit; set the five Coding Versions.
- Pipeline runs this session were queued as Rupert via az (bot PAT has no Build scope) - a one-off permission, ask again next time.

Related: [[ncompass-pending-version-flow]], [[cocoder-identity-rules]], [[ncompass-build-pipeline-single-agent]].

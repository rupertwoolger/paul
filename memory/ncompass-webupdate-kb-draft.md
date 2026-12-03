---
name: ncompass-webupdate-kb-draft
description: "NCompass auto-update design (2026-09-29) - KB draft artifact v3, PBI 21700, decisions (pre-flight in NCompass.exe, complete cache, PR builds via Test Queue with all/manual/rollback), verified facts, no code yet"
metadata:
  node_type: memory
  type: project
  originSessionId: 95a086b7-11b6-41ad-8fb7-a151c3e35f28
  modified: 2026-09-29T16:10:54.383Z
---

**Status (2026-09-29):**
- KB draft "How NCompass updates: licensing, WebUpdate and the update cache" is published privately at
  https://claude.ai/artifact/U6mV7nTGXmXWfGMKHELLnr (Version 3). It is not yet in BookStack.
- The source HTML is in that session's scratchpad (`kb-webupdate/ncompass-webupdate.html`); re-publish via `url`
  from a new session.
- Tracking card: **PBI 21700**. Created as Cocoder via REST; assigned to and owned by Rupert; area NCompass;
  description = the full plan.
- Rupert said: **no code yet**, and a **Fable review of the plan before any coding**.
- Plan file: `~\.claude\plans\at-the-moment-customer-mossy-sedgewick.md`.

**Decisions (don't reopen without Rupert):**
- **The check lives inside NCompass.exe.** A BCL-only pre-flight in a new `Sub Main` runs before `Program.Main`. The
  exe rename / launcher-as-NCompass.exe was rejected because of the IE emulation keys (SagePay page), Hub/Monitor
  process lookup, the caller-ID firewall rule, Task Scheduler/RemoteApp, and AV/allow-lists.
- **Install order:** rollback, then all, then stay-on-PR, then main build in build order.
- **Complete cache.** A one-off full download when `cache-index.yaml` is missing sets `complete: true`. After that,
  `lastDelta` x→y plus per-file arrival builds let any older PC install from the cache with no re-download.
  `manifest.yaml` and `build.xml` keep their structure; new data goes only in new files (`cache-index.yaml`,
  `version.yaml`, `pr.yaml`).
- **Build order is by label** (version, then PR < RC < release, then number, then timestamp), because every PR/RC
  build of a version shares the …99 number. The label goes into a new `version.yaml` from the pipeline.
- **PR builds come from NCompass Test Queue** (`C:\Users\RupertWoolger\source\repos\NCompassTestQueue`, which already
  downloads PR builds with the tester's az sign-in and lays them over the base).
  - It deploys to `Cache\app35\1118PRxxx\` with `pr.yaml` `mode: all | manual | rollback`.
  - WebUpdate gains `--pr` and an Install PR build… button, and never downloads PRs itself.
- **Skipping:** `/NOUPDATE` (verified to clash with no existing switch), Shift, and a workstation setting "Update at
  start-up" (Off/Ask/Automatic).
- **Multi-user:** a process list across sessions (the existing semaphore is per user/session only), a full-path
  re-check in WebUpdate, and a machine-wide install lock.
- **Rollout:** release A dormant (setting Off), release B defaults to Ask.

**Verified facts:**
- The target build is `ExpectedBuild.ExpectedBuild35`. appquery.asp returns version line "100" when the target is
  0 or <537, which WebUpdate reports as "too old".
- NCompass rewrites HKCU AUSData on every start.
- Today's cache manifest is a delta with no base recorded.
- `/AUTORUN` is ignored by NCompass.WebUpdate, and `--allowremote` can't be switched off (CommandLineParser 2.9.1 tested).
- NCompass.Launcher is not shipped.
- `UpdateManifestSerializer` is strict (no IgnoreUnmatchedProperties); build.xml's deserializer is lenient.
- The release registration tool's `frmMain.vb` holds a plaintext FTP credential (flagged; never copy it).

**Why:** a multi-turn design with many reversals. A future session should build on these decisions and PBI 21700,
not re-derive them.
**How to apply:**
- Before coding, check the Fable review outcome and Rupert's go-ahead.
- Keep the artifact and PBI description in step with any plan change.
- Nothing mentions Claude on the card or page ([[cocoder-identity-rules]]).
- KB publish later via devops-link docs ([[ncompass-devops-link-env]], [[ncompass-web-customer-sync-kb]]).

---
name: ncm-was-route-to-ncompass-session
description: "NCM and WAS area cards always go to the NCompass backlog session, which works ncompass.mobile11 / ncompass.was2 in their own worktrees; app versions follow NCompass numbering"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 2d5e7c02-b68c-43f1-9d85-3de9fa75d7c3
  modified: 2026-10-27T10:53:56.066Z
---

NCM and WAS cards are **always** worked by the session processing the NCompass repo, even when they do not touch the API. Rupert decided this on 2026-09-24: there are few of them, and it is safer and easier to follow than a separate app session.

- The repos are cloned at `source\repos\ncompass.mobile11` (ADO project *NCompass Mobile*) and `ncompass.was2` (*NCompass WaS*). The agent worktrees are `C:\Work\nc-agent-ncm` and `C:\Work\nc-agent-was`.
- The apps use the same release branches as NCompass (`releases/1118` = 11.18). The version lives in `config.xml` `/widget/@version`, for example `11.18.0`. Anywhere's version is in `NCompass.WebUI/ncompass.webui/capacitor.config.json`.
- NCM and WAS Test tasks go to David Fogarty. Cutting release branches is allowed, but an NCM or WAS release is cut only when a card needs it.
- `devops-link cut` now rewrites every version file in the commit that creates the branch (`versionFiles`, DevOps-Link 57298f9). It refuses a file that is not already on the base release.
- **A newly cut release branch gets every version file set to `NN.NN.0`**, for example `releases/1121` → `11.21.0`, and `MajorVersion` in NCompass's modGlobal.

- **Test Queue repo MOVED (2026-10-27):** Rupert created `https://findesolutions.visualstudio.com/NCompass%20Test%20Queue/_git/NCompass%20Test%20Queue` (project *NCompass Test Queue*), and the bot **can** push there (bot PAT per command, as below). Pushed `master` = old master `9d2e338` (v1.19) and `feature/23240-customer-status-report` (`40f7e5c`, 1.21 = 20050 point releases + 22273 + 23240). Same day, Rupert's ask: the `C:\Work\ntq-agent` and `C:\Work\ntq-23240` worktrees were removed and the main clone `source\repos\NCompassTestQueue` now has `origin` = the new repo, on `feature/23240-customer-status-report` (solution `NCompassTestQueue.sln` at the clone root). A new Test Queue card gets a fresh worktree from that clone. The paragraph below about having no access describes the OLD *Tester Tools* repo.
- **NCompassTestQueue too (Rupert, 2026-10-07, card 22138):** "Work in the NCompass session, the same as you do for WAS". The repo is *Tester Tools*/NCompassTestQueue, branch `master` only (no release branches; the app has its own "Release N" numbering). The agent worktree is `C:\Work\ntq-agent`. The main clone usually has Rupert's own unpushed commits, so never work in it. devops-link has no repo entry for it yet, so `release`/`pr create`/`notes path` refuse there. Open the PR by REST with the bot PAT and apply notes from nc-agent. A PBI cannot go In Progress without a Coding Version (Rupert chose the run default, 11.20, for 22138). **The bot PAT had no access to the Tester Tools project on 2026-10-07 (VS800075)**, so PR creation was blocked, and Queries task 22148 asked Rupert to grant access or open the PR. **The ntq repo has no Cocoder `user.*` config**, so a commit there comes out as Rupert. Commit with `git -c user.name=Cocoder -c user.email=cocoding@findesolutions.com`, and never set repo config, because the main clone shares it.

**Why:** a second session writing NCompass code would collide on schema IDs, release branches and knowledge files, and a hand-off between sessions would leave cross-repo cards half-built.
**How to apply:** route NCM and WAS areas `current-repo` through `additionalAreas` in `~\.devops-link\config.json`. Do the whole card in one run: server first, then [[ncompass-sibling-repos]] types, then the app, with one draft PR per repo. See [[ncompass-backlog-queue]].

## 2026-10-10 - the Sync Tool joined them

Rupert: "migrate the Sync Tool area so it runs in the same session as NCompass, NCM and WAS". Done the same
way: `NCompass Advanced Retail\Sync Tool` is an `additionalArea` of the NCompass entry in
`~\.devops-link\config.json` (backup `config.json.bak-2026-10-10`), the Sync Tool entry keeps its remote,
`releases/51.` prefix, `51.` version prefix and keywords but has an **empty area**. `card` must be run from
the NCompass worktree (from `C:\Work\st-agent` a Sync Tool card now reads `other-repo`). Code is edited in
`C:\Work\st-agent` (main clone `source\Magento Sync Tool`, no CLAUDE.md, no schema branch). Build:
`"C:\Program Files\Microsoft Visual Studio\18\Professional\MSBuild\Current\Bin\MSBuild.exe" MagentoAPILink.sln`
(Debug|Any CPU builds Common + Magento2APILink; the test harness needs `SyncToolTestingApp.vbproj` built
directly). The worktree's git identity is Rupert's and shared with the main clone: commit with
`git -c user.name=Cocoder -c user.email=cocoding@findesolutions.com`. Test tasks to jlane@. The separate Sync
Tool session is retired (its memory `sync-tool-session-scope` says so); its still-useful notes: the shared
`backlog.json` read-modify-write rule, `Custom.Systemdetails` holds bug evidence that `card` never shows.

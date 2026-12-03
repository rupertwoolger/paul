---
name: ncompass-webupdate-publish-pipeline
description: "Publish-a-release-to-WebUpdate work (cards 23350/23351, 28-30 Oct 2026): decisions, where the pieces live, the ReleaseNoteAgent repo and PR 3851, and the traps hit"
metadata:
  node_type: memory
  type: project
  originSessionId: 1111dda5-26d9-4553-8512-74d042d82e90
  modified: 2026-10-30T10:56:28.626Z
---

**Cards:** PBI 23350 (publish pipeline, NCompass repo, branch `feature/23350-publish-release` in worktree
`C:\Work\nc-publish` off `releases/1119`, draft PR 3852 into releases/1119, commit 4264f78980; nothing run live yet -
plan steps 3-5 need the storage key, the local IIS harness and the Phase 0 server visit) and PBI 23351 (ReleaseNoteAgent, repo `CSS Projects/ReleaseNoteAgent`,
clone `C:\Users\RupertWoolger\source\repos\ReleaseNoteAgent`, branch `feature/23351-headless-export`, draft PR 3851
on master, created by the bot). Both In Progress, assigned Rupert, child tasks 23352-23359; test task 23358 is Jasmine's
(jlane@). Plan file: `~\.claude\plans\we-need-a-simple-parsed-sketch.md` (approved 30 Oct).

**Decisions (Rupert, don't reopen):** serve files from update.findesolutions.com (server pulls from blob); an ADO
self-hosted agent on the licensing server runs the registration job behind an Environment approval; release notes
by bare Coding Version (`11.19`) for **merged** cards (completed PR into `releases/*` on the card or a child task), no
commit-history check; a patch file carries the whole version's notes and `whatsnew.asp` is to merge only the newest
patch file per release in prevbuild..build; header = 11.16 pattern (`# What's New in NCompass 11.19` /
`Welcome to NCompass 11.19.01, released 4th November 2026.`), date = publish day; SQL via the `WebReport` DSN; test
serial `34-0000-9999` (Rupert adds its ExpectedBuild row at deployment); every PR/RC build also writes pre-release
notes (each note names its PR) into `prereleases\` under the notes folder; delta = diff of effective sets built from
the pipeline's blob `hash` metadata (base/<baseBuild> overlaid by <major>/<label>), previous label from a
`published.json` ledger, first run via `previousLabel`.

**Facts found:** live update script is `webupdaterequest.asp` 7.6.0 (ZQWebUpdateFiles view, `Apps/NCompass` ->
`NCOMPASS` in the reply); `appquery.asp` redirects to it; repo copy was 7.5.0 and is replaced on the branch. Licensing
server source (Configuration.asmx, whatsnew.asp, webversion.asp) is in no repo; versions list derives from
WebUpdateFiles. Deepest Location today is 60 chars vs documented nvarchar(50) - Rupert will widen. `Cleanup.ps1` runs
in legacy mode and never deletes release builds. Test Tools' "Builds & release notes" is a *different* generator
(commit-based); ReleaseNoteAgent is the one Jasmine uses.

**ReleaseNoteAgent headless:** `ReleaseNoteAgent.exe --export-build 11.19.01 --out <dir> [--release-date ..]
[--title-style whatsnew|prerelease] [--include-drafts] [--strict]`, env `RNA_DEVOPS_URL/PROJECT/PAT`; writes
`releasenotes<N>.md` + `releasenotes-cards.json`. **Merged rule (Rupert, 30 Oct):** completed PR into releases/*, release/*, v/* (NCM) or master/main, OR a Done card
with no PR linked at all (older delivery); open/abandoned PR never. Smoke after that: 11.18 -> 236 entries/286 cards
(11 left out: 5 open PRs, 2 abandoned, 4 not Done); 11.19 has 4 merged cards with no Coding Version
(21057, 21405, 22471, 22473). Published artifact `ReleaseNoteAgent` needs the ADO pipeline definition creating
in CSS Projects from `azure-pipelines.yml`.

**Traps:** `devops-link update --field description` refuses markdown containing `<x>` placeholders ("starts with
markup") - substitute `{x}` or keep descriptions short; `Start-Process -ArgumentList` splits "In Progress";
in PowerShell `"$base?path="` reads variable `$base?` - use `${base}`; the bot PAT can push to CSS Projects/ReleaseNoteAgent.

**How to apply:** continue from the plan's implementation order; NCompass side files under
`azure-pipelines/pwsh/publish/` and `WebUpdateServer/README-publish-runbook.md`. Related: [[ncompass-webupdate-kb-draft]],
[[cocoder-identity-rules]], [[ncompass-devops-link-env]].

## Phase 0 server facts (captured by Rupert 30 Oct 2026, commit 51186f5f5e)
- Licensing server is Windows Server 2012 R2 / IIS 8 / Windows PowerShell 5.1 -> Azure DevOps agent **v3**.
- Live `appquery.asp` is only a redirect to `http://www.findesolutions.com/support/webextend/webupdaterequest.asp`:
  the update script runs on the **www** site, so `updateScriptUrl` must be that URL (probe does not follow redirects).
- `whatsnew.asp` redirects every build >= 948 to `support/webupdate/releasenotes/releasenotes.asp` - the real
  merge logic (section G target) and the notes folder are there and still **not captured**.
- IIS MIME map lacks `.pem` (`public.pem` ships under NCompass): runbook install step adds it.
- Captures live in `WebUpdateServer/WebUpdate Server 2.0/Server/` (`server-info.md`, `staticContent.config`); Rupert
  first pushed them to a stray root folder `WebUpdate Server 2.0/...` - check the path when he pushes more.
- Still open: view definition, column widths, newest-build CSV, releasenotes.asp + folder, MAX(BuildNo), DSN check, test serial row.
- Second push 30 Oct: `releasenotes.asp` captured - it calls COM object `CSSReleaseNotes.ReleaseNotes` (source
  `CSSReleaseNotes\ReleaseNotes.vb` in repo *NCompass Licencing Server*, clone `C:\Users\RupertWoolger\source\repos\NCompass Licencing Server`,
  bot can push there). Notes folder = `C:\CSS Websites\findesolutions.com\support\webupdate\releasenotes\` (non-recursive,
  `releasenotes*.md`, numeric names only). www and update are the same site, root `C:\CSS Websites\findesolutions.com`.
- Section G done as PR 3854 (Licencing Server repo, branch feature/23350-newest-patch-notes-per-release, `SelectBuildsToMerge`,
  v1.2.0); deploy = rebuild + copy to `C:\CSS Websites\DLL Files\` + regasm (Rupert). Build check: vbc + Markdown 2.2.1 from
  nuget (project HintPath points at a sibling `ReleaseNotesTest\packages` folder that does not exist locally).
- Phase 0 complete 30 Oct bar the install-time DSN check. Facts: `WebUpdateFiles` Location/Filename nvarchar(200); view
  `ZQWebUpdateFiles` maps Reports%->REPORT, ''/Apps/NCompass->NCOMPASS (Stage B groups by it, commit 2bc4dccbd5);
  newest registered build 111601 = 11.16.01 (first `previousLabel`; 11.16.02 is built but unregistered = first live
  publish); hand process registered the WHOLE build each time (fixture `Server/WebUpdateFiles-111601.tsv`, 470 rows).
  Defaults corrected 42d5f841c3: ship `NCompass.WebUpdateLauncher`, never exclude `.dep`/`.application`.
- DevOps names as Rupert created them (30 Oct, commit 38191ea973): pool **LicencingServer** (British spelling; queue 572),
  environment **licencing-server** (did not exist yet - a YAML deployment job auto-creates a missing environment with
  NO approval, so it must exist first), release container **webupdate-server** in storage account `updatefiles`.
  Publish pipeline id 49 (default branch master - pick the feature branch in the Run dialog); ReleaseNoteAgent = CSS
  Projects pipeline 48. Bot PAT gets 401 on environments, variable groups and build general settings: read them
  with `az` (Rupert's login, read only). Pipeline preview with yamlOverride needs EditBuild (bot lacks it): push,
  then preview the branch instead. Server jobs use artifact `pipeline-scripts`, no checkout (repo is 1.5 GB).
- First clean server run: 5754 (notesOnly 11.16.02, 30 Oct) - releasenotes111602.md live and rendering. Traps hit on
  the way: build agent has Windows Pester 3 (step installs Pester 5); azcopy does not run on 2012 R2 (Stage B now
  uses HTTPS + SAS); WebReport DSN is 32-bit SQLSRV32 on SQL Server 2014 (12.00) - Register-Release restarts itself
  under SysWOW64 PowerShell. Agent CSSWEBEXTEND v3.258.1. Approvers on licencing-server: Rupert, Joe, Neil (any one).
  KB draft for devs in session scratchpad kb-release-process.html (Development Process book 956); publish after review.
- 30 Oct pm: What's New restyled (look B, artifact 9emuN11KLLeNzCTjsnTFGo); pre-release What's New on PR/RC builds (build
  number ends 99) + staff viewer release-notes-viewer.asp (samples artifact Be5BDkdsErTKfJAGzB3noi); CSSReleaseNotes 1.4.0 =
  Licencing Server PR 3856 (branch feature/23350-release-notes-viewer, Rupert's clone left on it). NCompass sends
  whatsnew.asp `version=11.18PR63` (VersionName, no dot; BuildLabel metadata has the real label) - Rupert to choose how to
  forward; releasenotes.asp already normalises version. Prerelease copy is a separate pipeline ncompass-prerelease-notes.yaml
  (needs creating). ASP can be tested by converting to .vbs + stub objects (scratchpad aspsim\asp2vbs.ps1).
- 31 Oct: first live publish = 11.16.02 (run 5770, 122 rows, E2E passed). Pre-release welcome line fixed (script passed
  an unknown `--label`; the label goes in `--export-build`): 0593a405a4 on 1119, 1085542250 on 1118.
- 31 Oct (Rupert): pre-release notes show `Dev Ref <card id>` instead of PR numbers, small and **hidden by default**
  with a "Show dev refs" tick box at the page foot (remembered per PC); staff viewer shows them by default. RNA emits
  `<span class="devref">` (on the heading, never the tag line). RNA PR 3857, NCompass PR 3858 (ASP pages); deploy the
  ASP pages before merging 3857 or refs show unstyled. Sample artifact 1ebbcEsMWTYLQ7xR5c9PqT.
- 2 Nov (Sam asked about KB 409): KB now split three ways, all requiresreview + review-card 23350, no docs-review task yet.
  Book 24 "Licensing Server - CSSWebExtend": **1358 How WebUpdate Works** (technical overview + diagram, gen script
  `kb-retire/gen3.js` in session 1111dda5's scratchpad, resvg) and **409 Adding New Builds to WebUpdate** rewritten as the
  hand fallback (kept URL/anchors/screenshot; notesOnly or NCompassReleaseNotes.exe for notes; tell Rupert so the next run
  sets previousLabel). Book 956: **1356** is the how-to and links 1358. 1356 still says notes name their PR: change to
  Dev Ref once PR 3857 is merged.
- 2 Nov (Neil): publish pipeline `app` was a free number but every rule is NCompass's -> locked to 35 (PR 3864 into
  releases/1119, reviewer Neil, branch feature/23350-publish-ncompass-only). Sync Tool in WebUpdate = **PBI 23401**
  (product dropdown + per-product profile, zip-based staging since Sync Tool blobs are one zip per build, per-app notes
  naming, ExpectedBuild51/Customer Support Details unverified). Client already supports app 51 (config.yaml
  updatableApps, registry AppInstallPath-51/Build-51); webupdaterequest.asp accepts 51.

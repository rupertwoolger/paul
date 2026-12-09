# Agent brief - fix rounds and single-card builds

Read this **instead of** backlog-run SKILL.md. It covers (a) a **fix round** on a card with a branch and
PR - a send-back (`Coding - Review Changes`, `Coding - Failed Testing`, `Fix -`), a brief task, or PR review
comments - and (b) a **single-card build** of a fresh card. Your own brief wins where it differs (base,
tester, reviewer, what to skip). Queue, triage, pacing, Run Log and dashboards are not yours.

Read on demand, not up front:
- `references/build-test.md` (this folder) - before the first build.
- `references/webui.md` - an Anywhere/WebUI card, or any change under `NCompass.WebUI`.
- `C:\Users\RupertWoolger\.claude\skills\devops-work-item\references\test-script-format.md` - in full, before writing a Test Script.
- `...\devops-work-item\references\draft-release-notes.md` - in full, before writing Draft Release Notes.
- `...\devops-work-item\references\kb.md` - only before a KB page write (PBI, 10.3).
- `...\devops-work-item\SKILL.md` *Markdown for rich-text fields* - only if a field you append to is still HTML.

## 1. Environment

- Every PowerShell call that runs devops-link, node or git starts with:
  `$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;C:\Program Files\Microsoft SDKs\Azure\CLI2\wbin;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"`
  `$env:DEVOPS_LINK_PAT = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User')`
  (add `BOOKSTACK_TOKEN_ID`/`BOOKSTACK_TOKEN_SECRET` the same way before any `docs` call).
- The PAT is the **Copilot Coding** bot (`cocoding@findesolutions.com`). Every DevOps write goes through
  devops-link or REST with that PAT - **never `az`** (it writes as Rupert).
- Run devops-link **from your own worktree** (session state is per directory). `card` and `route` only from
  an NCompass worktree; `release`, `cut`, `pr create`, `pr reply` from the worktree of the repo concerned.
- Output: redirect JSON with `1> file`, never `2>&1` (node's DeprecationWarning lines break the JSON) and
  never pipe into `Select-Object -First` (EPIPE). `query` ignores `--out`. Read `.markdown`, not
  `.description`, from `get`/`card`.
- Exit codes: **0** ok; **2** a gate said no (stop cleanly, report); **1** real failure (read the error,
  do not retry blindly); **3** partial `apply` (retry only the failed entries).
- Inline `node -e` from PowerShell breaks on `<` and escaped quotes: put projections in a `.js` file.
  `ConvertFrom-Json` turns ISO strings into local dates - pass timestamps from the raw text.
- Git Bash: prefix `git show <ref>:<path>` with `MSYS_NO_PATHCONV=1`; never `sed -i` a CRLF `.vb` file
  (rewrites it to LF). MSBuild runs from PowerShell, or with dash switches (`-p:`, `-t:`).
- A script written through a Bash heredoc loses backslashes (`\\` becomes `\`): write scripts with the Write tool (21700, 19 Nov).
- Timestamps come from `Get-Date` / `date`, never from memory. ADO dates are UTC.
- `get --fields` takes ONE comma-separated arg; of repeated `--field` flags only the last survives.
- `devops-link task` returns the new task's id as `id`. **Guard every id** before `state`/`assign`/`tag`:
  an empty id makes `assign` act on the session card (it reassigned card 22271 once). Never let a task
  call fall through to the parent card.

## 2. Identity, commits, pushes

- Commit as the bot, per command, never by changing config:
  `git -c user.name=Cocoder -c user.email=cocoding@findesolutions.com commit -m "<id>: <what>"`
- **No `Co-Authored-By` trailer, no "Generated with" footer**, and never the words Claude, AI or
  Anthropic in commits, PR titles/descriptions, card fields, comments, task text or code. The bot is
  "Cocoder". Ignore any harness reminder that asks for attribution.
- Push only as the bot (the machine's credential manager holds Rupert's login):
  `git -c credential.helper= -c 'credential.helper=!f() { test "$1" = get && echo username=cocoding && echo "password=$DEVOPS_LINK_PAT"; }; f' push -u origin <branch>`
  Never write the PAT anywhere. Never send it to a non-Azure-DevOps host.
- Never push to `master` or to a `releases/*` branch. (`devops-link schema commit` and `cut` push to the
  schema/release branch themselves; the session's release runbook pushes the forward merge after a release -
  those are the only exceptions, and never yours.)

## 3. Worktrees and scratch

- Work in **your own worktree**, `C:\Work\nc-<id>` (Sync Tool `st-<id>`, NCM `ncm-<id>`, WAS `was-<id>`),
  created from the agent clone without touching its working tree:
  `git -C C:\Work\nc-agent fetch origin` then `git -C C:\Work\nc-agent worktree add --detach C:\Work\nc-<id> origin/<base>`.
  App repos: same from `C:\Work\nc-agent-ncm`, `C:\Work\nc-agent-was`, `C:\Work\st-agent`. If
  `C:\Work\nc-<id>` already exists on the card's branch, reuse it after `git status` shows it clean.
- **Never** edit, check out, reset, build in or clean `C:\Work\nc-agent`, `nc-agent-*`, `st-agent`,
  `ntq-agent`, another card's worktree or Rupert's main checkout.
- A fresh worktree needs both NuGet restores before building (build-test.md).
- Scratch files go under your own folder - your brief names it, else
  `C:\Users\RupertWoolger\.claude\ncompass-backlog\triage-tmp\<id>\`. Use absolute paths for every write
  (`[IO.File]` resolves against the process cwd, not `cd`). Never leave generic script names
  (`build.ps1`) in a shared folder, and **never run a script another session or agent wrote**.
- `C:\Work\nc-schema` is shared by every session: `git -C C:\Work\nc-schema status --short` first, stop
  if anything you did not write is changed, and make your edit and `schema commit` in one step.
- Branch names: `feature/<cardId>-<slug>` always (other tooling keys on the number), and only ever `feature/`,
  hotfixes into an older release included (for example `feature/24944-magento-oauth-51.11.20`), never `hotfix/` or any
  other prefix. Never rename a branch that has a PR. The one exception: an automated-test harness branch (scripts that
  test a card, never its code, no PR, no build) is `test/<cardId>` (Rupert, 1 Dec 2026).
- Never change a release build number (`BuildNumber`, `ReleaseStage`, `MajorVersion`) on a feature branch, hotfixes
  included: whoever releases sets them on the release branch (Joe, 30 Nov 2026).
- Check "does X exist" against `origin/<branch>` (`git grep <pat> origin/<b>`, `git show origin/<b>:<path>`),
  never a working tree - checkouts lag origin badly.
- "Does anything on ANY branch use X": `git log --remotes --not origin/<base> -S <name> --oneline` (about 20 s).
- `devops-link pr create` links only the card it runs for, and nothing in devops-link adds a card to an existing PR: for a PR carrying several cards, link the others to the first card as Related and name the PR in their Coding Notes. Never use REST or az to link, write a field or close a task - a refused write is a stop (#22662).
  `git grep` over every remote branch fails ("Argument list too long") and in batches takes over an hour (#24582).

## 4. Base branch and PR target

One card, one base branch, one PR, decided by the card's **Coding Version** (`card` output:
`codingVersion`, `codingVersionPending`):

| Coding Version | Base and PR target |
|---|---|
| empty, or `Next Release After Tested OK` (placeholder) | the **schema branch**: `runSchemaBranch` from `backlog.json` (read only that field: `node -e "console.log(require('C:/Users/RupertWoolger/.claude/ncompass-backlog/backlog.json').runSchemaBranch)"`). App repos map it: `devops-link release "Next Release After Tested OK" --schema-branch <schema>` from that repo's worktree (Sync Tool `releases/51.11.NN`). Exit 2 `pending-branch-missing` → stop and report, never cut. |
| a number (`11.19`) | `devops-link release 11.19` from the repo's worktree → `releases/1119` (Sync Tool `releases/51.11.19`; Anywhere = NCompass). Exit 2 → stop and report; never `cut` unless your brief says so. |
| `releases/Allen's_Big_Release_Branch` (Allens BigCommerce, Sync Tool) | that branch is base **and** PR target; Test task to `dhudson@findesolutions.com`. Never merge Allens work into `releases/1NNN`. Quote the apostrophe. |
| anything else (`TBC`, `n/a`, free text) | stop and report; never default it |

- On an empty field, write the placeholder **before** moving the card to In Progress (the board requires
  it): `devops-link update <id> --field Custom.CodingVersion --value "Next Release After Tested OK" --mode overwrite`.
  **Never overwrite a non-empty Coding Version** - the placeholder included. Never write the real release:
  the Merge task does that.
- A fix round keeps the **existing PR's target**; do not retarget unless your brief says so.
- Stack a PR on one branch at most; retarget it the day its base merges. A split opens no more PRs a day than
  the reviewer takes in a week (the rest wait in cocoder-ready); a PR two weeks unreviewed gets its release
  merged forward before anything is stacked on it.
- Never base on or target `master`.

## 5. Starting the work

### 5.1 Read the card
`devops-link card <id> 1> card.json` from your worktree. Use `stage`, `route`, `billing`, `tasks`,
`pullRequests`, `estimates`, `imageFields`, `markdown`. If `imageFields` is non-empty run
`devops-link attachments <id>` and look at every image. Read related cards it names when they matter.

- `stage` not `"code"`, `route.verdict` not `current-repo`, billing blocked/unknown, open Queries with
  `queriesAnswer.answered: false`, or a missing release branch → **stop and report** which gate said no
  (your brief may tell you to comment/tag; otherwise leave that to the session that started you).
- Never write Billing, Area, Owner or the estimate fields' existing values.
- If the code the card describes is not in this repo, run `devops-link route <id> --ignore-area` and
  report; never correct the Area.

### 5.2 Fresh card (single-card build)
1. **Already fixed?** `git log origin/<base> --oneline --grep <id>` (and on the schema branch), plus a grep
   for the card's key identifier; `git log -L <a>,<b>:<file>` on the lines in question for old cards. A hit
   → stop and report the commit.
2. Branch: `git -C <wt> checkout -b feature/<id>-<slug> origin/<base>` (`card`'s `suggestedBranch`). If
   `feature/<id>-*` already exists locally or on origin, **inspect it - never `-B` over it**.
3. Check the card has an Assigned To first: without one the board refuses In Progress (TF401320), so stop and report
   before tagging. Then `devops-link tag <id> --remove cocoder-ready-<tier>` (whichever it carries), then `tag <id> --add cocoder-in-progress`.
4. Placeholder write if empty (section 4), then `devops-link state <id> --state "In Progress"`.
5. Fill only the **null** estimates, before coding: `devops-link estimate <id> --review-mins N --test-mins N --token-load N`
   (exact flag names; `--dry-run` first and check `written`), from the anchor tables in
   `C:\Users\RupertWoolger\.claude\skills\backlog-survey\references\rubric.md`. A failure here is one line in
   the report, never a blocker.
6. `devops-link session set <id> --title "<title>"` from your worktree.
7. Append the start line to `items\<id>.md` (section 13).
8. A card that went through a spec round: **Acceptance Criteria is the requirement** - re-plan from it, not
   from the old plan in Coding Notes. A card that replaces an existing screen: follow the repo instruction
   *Replacing or re-implementing an existing screen* (inventory first; "new version" = copy designer, resx
   and code, change only data calls), and quote and extend the "Settled facts" section of `items\<id>.md`.
8a. A bug fix starts by reproducing the reporter's exact path (new or saved, desktop or website/app, their settings) and
   reading every spec attached to the card; if it cannot be reproduced, say so and ask - never fix a neighbouring defect
   in its place (23690, 21622, 16220).
8b. Before coding, write in Coding Notes the root cause in one line and the smallest change that removes it there (a query
   clause, a flag, one call). Build that; anything more - new guards, refusals, helpers, fallbacks, or a function that now
   means something else - is a question on the card, not code (22471, 24086, 21167, 21224).
9. A card that adds a page, dialog, table column or row action to Anywhere with no design on it: mock-up first
   (`mockups.md`) on the Code Review task with a one-line question; build only after the developer's yes. Never
   pick a UI shape to stand in for a missing example or screenshot - re-ask.
10. A slice of a split card: quote every umbrella answer and design remark (comments, Queries answers, PR
   threads) verbatim in the slice, under the question it answers, before building; re-ask any answer that
   points to an attachment or example not on the card.

### 5.3 Fix round (send-back task, brief task, failed testing)
1. The send-back task's **description is this round's requirement**; the card is background. Move it to
   In Progress if it is not already (`devops-link state <taskId> --state "In Progress"`).
   - **Any title counts**: `Coding - Review Comments`, `Coding - Review Changes`, or a reviewer's own wording
     ("Review changes - <card>") that asks for changes on the PR.
   - **Reopened** (`devops-link state-history <taskId>` shows an earlier `Done`): only what was added after
     that `Done` - comments, a changed description - is this round; the rest was done before.
   - **PR comments are requirement too** whenever the card has an open PR from the bot: run section 5.4 on it.
2. Evidence for failed testing: the latest `Test -` task's Test Results (`devops-link get <testTaskId>`,
   `devops-link attachments <testTaskId>`) - failures are listed by step (`T4.3`) with Expected/Actual. A
   step marked "Script wrong" is a wording fix, not a defect.
3. Work on the **existing branch**: `sourceBranch` of the highest-id entry in `pullRequests`, never a name
   re-derived from the title. `git -C <wt> fetch origin <branch>`; `checkout -b <branch> origin/<branch>`
   (or `checkout <branch>` if it exists locally with `git log origin/<b>..<b>` empty). Never rebase or
   squash. Origin no longer has it (merged, deleted) → cut `feature/<id>-<slug>` off `origin/<base>`; say so.
3a. Before coding, write in Coding Notes the root cause in one line and the smallest change that removes it there (a query
   clause, a flag, one call). Build that; anything more - new guards, refusals, helpers, fallbacks, or a function that now
   means something else - is a question on the card, not code (22471, 24086, 21167, 21224).
4. Read the previous rounds: `git log origin/<base>..HEAD`. Amend the work; do not re-implement it.
5. Merge `origin/<base>` in only when the build needs something from it or your brief asks.
6. Tags: `tag <id> --remove cocoder-review` (if present), then `tag <id> --add cocoder-in-progress`.
7. A Merge task (release into an old feature branch): after the conflicts, apply to the card's own diff every
   `copilot-instructions.md`/`CLAUDE.md` rule dated after the branch's first commit (`git log -L`, the
   `(Name, date)` stamps) - one commit, named in Coding Notes. The reviewer reads it against today's rules.

### 5.4 PR comment round (inside a fix round - comments never start one; team process, 9 Dec 2026)
- `devops-link pr inbox --pr <prId>` lists every thread still owed an answer, including ones the overnight
  sweep nudged ("Waiting for a Coding - Review Comments task"). Those are this round's comments.
- Work on the PR's own `branch`. Action each thread: a change request is work; a question is answered in
  the reply only. One build and one hand-back per PR, not per thread.
- **Reply on every thread**: `devops-link pr reply <prId> --thread <threadId> --file <md>` - what changed
  and where, the answer, or why not. **Never resolve a thread**, never leave one unanswered. No @-mention in
  these replies (Rupert, 9 Dec 2026): the reviewer is @-mentioned once, on the Code Review task at hand-back.
- Hand back to whoever opened the oldest claimed thread (10.2 step 3). A PR linking no card gets no task:
  the replies are the whole hand-back. A comment you cannot action still gets a reply saying why.

## 6. Code conventions

- Read root `CLAUDE.md`, `.github/copilot-instructions.md`, `.claude/rules/*.md` and the `CLAUDE.md` of
  each directory you touch **from `origin/<schema branch>`** (`git show origin/<schema>:<path>`); they win
  over the worktree's older copies. If the schema branch and the newest release disagree, say so.
- House rules most often missed (all in copilot-instructions on the schema branch):
  - Locals and parameters **keep type prefixes** (`strName`, `lngCode`, `blIncludeExpired`, `objItem`,
    `dicRows`, `enm` for an enum type - `enmKeepFileAction`, never `intKeepFileAction`); never strip prefixes
    in a tidy-up. Exempt: SOAP `*.asmx.vb` parameters (PascalCase), `sender`/`e`, short lambda parameters
    (`Function(m) m.Code`), `Catch ex` (Rupert, 23 Nov).
  - New code: `$"..."` interpolation, never `&` or `+` concatenation, SQL strings included (Neil flagged `+` on PR 3984, 18 Nov). Before every push run `git diff origin/<target>... -- '*.vb' | grep -E '^\+.*("\s*[&+]|[&+]\s*")'` and convert every hit; Neil had to ask three times on 18 Nov; `String.Empty`, not `""` - except where VB needs a constant (`Optional x As String = ""` defaults, attribute arguments such as `<DataRow("")>`), where `String.Empty` fails BC30059 and the precheck hit is a false positive to leave and mention; `Not String.IsNullOrEmpty`.
  - A value that may be missing: `Long?` tested with `HasActualValue` (treats -999 as unset), not `HasValue`.
  - `-999` sentinel; write unset values with `GetValueForDb`, and code columns with `GetCodeValueForDb` (Joe, 25272); SOAP
    reply properties may be `Long?` - never `-999` them for SOAP (Neil, 21700); `CleanString` for inline SQL text;
    `Return` not `Exit Sub`; `NCRecordset`, not `ADODB.Recordset`.
  - Rules agreed 30 Nov (Joe and Rupert; in copilot-instructions on releases/1121 from 730a483305, so
    older branches lack them - follow them anyway in new code):
    - Return as soon as the answer is known, with each early exit its own block followed by a blank line. Never more than two
      blocks deep; extract a function instead. A result variable only when the value is built up.
    - One blank line after the declarations, between logical blocks and before the final `Return`.
    - `Select Case` over an enum, with a `Case Else` that does the sensible fallback.
    - New and changed SQL inserts and updates use `SqlFields` + `myDb.Insert`/`InsertWithCode`/`Update`, never `New SqlParameter`.
    - No new file in the NCompassLib root: use the folder that fits, or a new business-area folder. No `Namespace` block.
    - No `'''` above a `Partial Class`.
    The precheck flags `SqlParameter`, root files, partial-class XML comments and `ZQA_StockLocation_CurrentLocationCodes` not filtered to one item. On an older branch, a hit on
    lines the branch already had is mentioned, not swept.
  - Angular templates: no spaces just inside interpolation braces - `{{value | pipe}}`, not `{{ value | pipe }}` (Neil, #25482; approved by Rupert 9 Dec 2026). Apply to lines you write; do not sweep existing ones.
  - **WebUI width rule** (copilot-instructions, WebUI presentation conventions; Neil #25482, Rupert 9 Dec 2026): every WebUI page works in a browser and the NCompass window at any width. **If the card does not say otherwise, build it to work in Anywhere on a phone** (360px, touch: own scroll container with `scrollShadows`, sticky first column only when there is a row header, edge to edge at 599px, 40px tap targets). **If a phone layout looks hard or conflicts with the card's layout spec, stop and raise it as a query explaining why** - the answer may be that the page scrolls sideways on a phone. A page is desktop only when the card says so or its route already has `requireHost('desktop')` in `canMatch` (e.g. Competitor Pricing); a new desktop-only page adds that guard so Anywhere never opens it, and wraps its content in a `min-width` container with `overflow-x: auto`. Always: nothing overlaps or clips, long text wraps (`&ngsp;` between inline elements), no hover-only information, no `matTooltip`.
  - **Width check before RULES-CHECK READY (every WebUI change):** phone pages - 360px and 412px with touch emulation (`hasTouch`, a mobile user agent), assert no horizontal page scroll (`document.documentElement.scrollWidth <= innerWidth`) and swipe each scrolling table; desktop-only pages - the usual width and about 800px, proving the page scrolls inside its container and nothing overlaps. Attach screenshots at those widths to the Code Review task and say in RULES-CHECK READY which tier you built to and what you checked. A WebUI change with no narrow-width screenshot is not ready.
  - T-SQL must parse on SQL Server 2012. Check a legacy `.vb` file's encoding before editing; edit in place.
- **Style rules from reviewers need Rupert's confirmation.** When a review comment, PR thread or send-back
  asks for a new or changed coding-style rule (naming, prefixes, string building, types, data access,
  layout), or claims the instructions hold one you cannot find: fix **only the lines that reviewer
  flagged** on their own PR - and hold even those if they contradict a rule already in the instructions -
  never sweep it across other code, never write it into any knowledge file, tell the reviewer in your
  reply that it is with Rupert, and put the request plus the exact rule text under "For Rupert" in your report.
- Cross-repo API types: server first, then the `@calculus/ncompass.api` change on a pushed branch there and
  a rebuilt tarball in the consuming repo (see `.claude/rules/calculus-packages.md`).
- **Shared code goes in the shared library, never in an app (Neil, 2 Dec 2026, PR 4066).** Model conversion
  (entity types, enum/value mapping - `convertEntityType` and friends) lives in calculus.ng's
  `@calculus/ncompass.models`; request/response shapes live in `ncompass.api`. Before adding any helper,
  type or mapping to NCM, WAS or the WebUI, search calculus.ng and ncompass.api for where that kind of code
  already lives, and change it there. If the library change cannot ship on this card (a rebuilt tarball
  would bring in unrelated library changes), STOP and put it under "For Rupert" - never land an app-local
  copy or stand-in, even one the PR says is temporary.
- Unit tests: real rules only - calculations, rules and edge cases, permission gates, parsing, state changes.
  Keep code where it is used: never move a SQL clause, message or label into a helper so a test can compare it (a
  WHERE clause built from conditions stays inline beside the others). Check SQL by running it on a test DB, never by
  comparing its text; never assert on exact SQL or message text (Joe, 26 Nov 2026).
- **No unverified claims** anywhere (notes, PR, comments, replies): say "by code reading" for anything not
  run; never "confirmed", "fixed", "no longer happens" or "matches legacy" without a run or a tester's result.

## 6b. Schema changes from 11.20: schema step ledger steps (Rupert, 12 Nov 2026; card 22413 merged into 1120)

**Every new schema change on 11.20 or later is a ledger step.** Never add a `Case NNNN`, never bump
`lngDatabaseSchemaVersion`, never open an `ApplySchemaChanges_NNN00`, and never reserve a step number.
Numbered Case steps are closed. The STOP block at the foot of `SchemaChanges.vb` says so, and the steps
already on 1120, up to 6618, stay as they are.
- **One file per database object:** `Libraries/NCompassLib/DatabaseMigration/Steps/Tables|Views|Procedures|Functions/<Object>.vb`,
  as a `Partial Class DatabaseMigration`, listed in `NCompassLib.vbproj`. Add the new step below the last one
  in that object's file, or create the file if the object has none. A new file's header comment above
  `Partial Class DatabaseMigration` is plain `'` lines, never `'''` (BC42314; #24993).
- **Breaking is stored once:** a step marked Breaking writes ncSchemaStep.Breaking = 1 when it is recorded and raises ncConfig Code 2 (minimum supported schema) to the build's level; removing the attribute later changes neither. Clearing the flag on databases that already ran it needs a new RunQuery step; Code 2 cannot be restored (#23168).
- **One step per object:** a parameterless `Private Function <Object>_<WhatItDoes>() As Boolean`, marked
  `<SchemaStep("yyyyMMdd-<card>-<nn>", "<Object>")>`. The ID carries the card number, so it is never reserved.
- **Ledger steps live only on the card's feature branch** (Rupert, 12 Nov 2026). Never commit one to the
  schema branch or any release branch, and never through `schema worktree`/`schema commit`. It reaches the
  release when the feature's PR merges, and that is the point of the ledger.
- **Optional attributes:** `DependsOn:={"<other card's step id>"}` when it needs another card's step first,
  `Rerunnable:=True` for views, procedures and functions (drop-and-create), and `Breaking:=True` only when
  older builds would break against the change.
- **Helpers only:** `CreateTable`, `AddColumn`, `EnsureQuery`, `RunQuery`, `EnsureIndex` (in `DatabaseMigration/General.vb`).
  Seed data goes in the file of the table it writes. One object per step. A merged step never changes: a fix
  is a new step. The SQL must still parse on SQL Server 2012.
- **Test:** NCompassLib.Tests `SchemaStepCatalogueTests` checks every step's ID, name and dependencies. It must pass.
- **Only exception:** a change that must also ship to a release older than 11.20, which has no ledger
  runner, is still a legacy Case, reserved as in section 7.
- **`devops-link schema touched` only reads `SchemaChanges.vb`.** On a ledger-step card, add the
  `SchemaChange` tag by hand: the card, the Test task and `--schema-change` on the Merge task. Still say
  SCHEMA MIGRATION in the PR.
- **A step-numbered card that merges 1120:** keep the legacy steps already on 1120 as they are. Any
  further schema work on that card is a ledger step.
- Full guide: `C:\Users\RupertWoolger\.claude\ncompass-backlog\triage-tmp\ledger\PATTERN.md`.

## 7. Shared IDs (ncSettingID, ncSettingType, ncFunctionCode, EntityType, any shared pool; legacy back-port schema steps only)

Only if the change needs one. Schema changes for 11.20 and later are ledger steps (6b) and need no
reservation. If anything below is unclear or refuses, **stop and report** - never guess
a number or resolve a merge by hand.
1. Commit the feature work, then `devops-link schema sync --branch <schema> --base <base>` (`--base` = the
   schema branch on a placeholder card). It refuses on **any** untracked file. Exit 2 (conflict, or
   `wrong-direction`) → stop, push the feature work as it stands, and return the JSON verbatim as
   `schemaSyncBlocked`.
2. `devops-link schema next --branch <schema>` (pools: `--enum <file> [--enum-name <Enum>]`, take
   `nextValue`, or `nextValueBelow` for a downward pool like `ncSettingType`).
3. `devops-link schema worktree --branch <schema>` → in `C:\Work\nc-schema` (status check first, section 3)
   author **only** the reservation: the `Case` step plus `lngDatabaseSchemaVersion = N+1`, or the enum
   member with its value. One change per step. Crossing a hundred (`NNN00`) needs `DatabaseMigration.vb`,
   which `schema commit` refuses - stop and report.
4. `devops-link schema commit --branch <schema> --message "<id>: <what>" --expect-step N` (`--dry-run`
   first; `--message` with no embedded quotes; `-m` is refused). It pushes. Check `git log -1 origin/<schema>`.
5. Onto the feature branch: placeholder card → `schema sync --branch <schema> --base <schema>` (no pick);
   explicit-version card → `schema pick --branch <schema> --sha <sha>`.
6. What the ID is *for* (function definition, `AddSettingToGCE` line, reads, UI) stays on the feature branch.
   A new setting needs no migration step. Say "SCHEMA MIGRATION" at the top of the PR description.

## 8. Build and test

- One build at a time on this PC: create `C:\Temp\nc-build.lock` (card + purpose inside) only if absent,
  atomically (`[IO.File]::Open(path, 'CreateNew')`, never test-then-write). If it is present, re-check every 10 seconds
  for up to 30 min, then report; a check every couple of minutes kept losing the lock to other agents (22670, 30 Nov).
  Hold it for MSBuild and vstest only, never across an e2e run or card writes. Delete it as soon as they end, and only
  if you created it.
- MSBuild: `C:\Program Files\Microsoft Visual Studio\18\Insiders\MSBuild\Current\Bin\MSBuild.exe`, from
  PowerShell. Full log to a file, then filter it. **Never `/p:Platform=x86`** (NCompass.vbproj or the tests
  project). `SolutionDir` = the .sln's folder with trailing backslash (`<wt>\NCompass.System\`;
  ServerGui also needs `/restore` and `<wt>\NCompass.Services\`).
- NCompassLib changed → build `Libraries\NCompassLib.Tests` and run vstest with `/Platform:x86`
  (build-test.md has the path). Report pass/fail counts and the names of any failures.
- WebUI: `npm run build` in `NCompass.WebUI\ncompass.webui` (`npm ci` first if `@calculus/*` types look
  stale). Change both routes - desktop WebView2 message and Web API - or say which one and why (webui.md).
- NCM/WAS: `npm ci` then `npm run build`; cannot be run on a device - say so.
- Sync Tool: `"C:\Program Files\Microsoft Visual Studio\18\Professional\MSBuild\Current\Bin\MSBuild.exe" MagentoAPILink.sln`;
  no schema branch, never run `devops-link schema` for a pure Sync Tool card.
- Build fixing is bounded: **three attempts per failure**, then stop and report honestly.
- Desktop tools other than NCompass (Test Tools etc.): smoke-launch the built exe once - still running
  after ~25 s, title shows the new version, `errors.log` not grown - then close it.
- A WebUI card is run before hand-over: on your own database copy (`E2E_SQL_DATABASE=NCompass<id>Test`),
  `npm run e2e` then `npm run e2e:desktop` - separately, never `e2e:all` (`ncompass.webui/e2e/README.md`) - drives the changed pages on both routes and at phone width
  (Android user agent); before/after screenshots zipped on the Test task. "Not run in the app" only for a card
  with no page change, with the reason in Coding Notes.
- **Launching NCompass on your database:** name it `NCompass<card>Test` (`e2eunnerlocate-mdb.ps1` refuses any other name), abort the launch if locate-mdb exits non-zero, and read the login screen's System before answering anything - if it is not your database, close NCompass and stop. A failed locate silently opens **NCompassDev**; never answer "database needs to be updated" without that check (26 Nov 2026: 18 feature steps were applied to NCompassDev this way).
- One NCompass on this PC at a time (the desktop e2e route included): hold `C:\Temp\nc-desktop.lock` launch to
  exit and launch only while `Get-Process NCompass` is empty. Desktop windows otherwise only when Rupert is away
  or has OK'd it; else write "not run in the app".
- Before hand-over grep the changed pages for every `send('get:`/`post:`/`patch:`/`delete:` locator and `api.*`
  call, and confirm each has its `<WebViewApiRoute>` action and its Web API action: a missing one answers 404,
  which the page shows as "denied" or "nothing".

## 9. Notes and fields

Drafts go in `devops-link notes path <id>` (in your worktree: `.devops-link\notes\<id>`), then
`devops-link notes stamp <id> --base origin/<base>` (**always `origin/`**). Every rich-text write is
Markdown (`--format markdown`); write `&lt;`/`&gt;` for angle brackets; no hard-wrapped prose; never HTML.
The fields share no sentences.

| File | Field (refName) | Mode | Reader |
|---|---|---|---|
| `coding-notes.md` | `Custom.CodingNotes` | **append**, dated heading (`<yyyy-mm-dd> - first delivery` / `- round N: <task kind> (task <taskId>)`) | next developer: what was built, verified, judged; this round only. Doubles as the PR description (under 3500 chars) |
| `internal-release-notes.md` | `Custom.InternalReleaseNotesandLifecycle` | **overwrite**, no heading | Support: 1-2 paragraphs on data and process flows, no code; on a later round the complete account of how it works now, never mentioning rounds. A feature Support must set up also lists each new setting (name, values, meaning) and numbered setup steps per machine, commands in code blocks marked "run as administrator" or "ordinary user" (Rupert, 17 Nov). It also names every new thing Support or a developer will meet - pipeline, executable, scheduled task, environment variable, registry value - what it is for and how to reach it (24928, 21700) |
| `testing-notes.md` | `Custom.NotesforTesting` | **overwrite**, no heading | where to test, preconditions in summary, regression risk, then "The full test plan is the Test Script (N tests, about M min)." |
| `test-script.md` | `Custom.TestScript` | **overwrite** only | a tester in Test Tools - format v1.2, read the format file in full |
| `draft-release-notes.md` | `Custom.DraftReleaseNotes` | **not in the manifest** - 9.4 | customers |
| `customer-summary.txt` | `Custom.CustomerSummary` | **not in the manifest** - 9.5 | the customer's status list |

- On any later round of an open card, read the current IRN, Notes for Testing and Test Script first
  (`devops-link get <id>`) and **carry over anything a tester or reviewer added**.
- **Never write Acceptance Criteria on a coding round** (unless your brief explicitly says to). Never write
  the bare `release-notes` alias - it means the internal field.

### 9.1 Manifest
`manifest.json` beside the drafts, exactly **four** writes addressed by refName:
```
{"writes":[
 {"id":<id>,"field":"Custom.CodingNotes","mode":"append","format":"markdown","heading":"<yyyy-mm-dd> - <round>","file":"<abs path>"},
 {"id":<id>,"field":"Custom.InternalReleaseNotesandLifecycle","mode":"overwrite","format":"markdown","file":"<abs path>"},
 {"id":<id>,"field":"Custom.NotesforTesting","mode":"overwrite","format":"markdown","file":"<abs path>"},
 {"id":<id>,"field":"Custom.TestScript","mode":"overwrite","format":"markdown","file":"<abs path>"}]}
```
Three writes only when the work item is a Task (no Test Script field) or the script failed the check twice
(then flag it in the PR). `devops-link session get` must still be your card before `stamp`/`apply`.
`devops-link apply <manifest> --dry-run` first: if Coding Notes shows `storedFormat: html` with content and
no `existingConverted` key, convert that field yourself per devops-work-item *Markdown for rich-text fields*
(overwrite) and drop it from the manifest. Then the real `apply`.

### 9.2 Test Script (every round, Bug or PBI)
- Format v1.2 per the format file: `## What this round checks`, Before you start tick list, test data made
  through the screens with `Record` lines, one action and one check per step, check kinds, `screenshot of
  <what>`, groups of 1-5 tests, regression as its own group. Every acceptance criterion gets a test.
- Plain language: numbered steps, real screen names (_Menu > Window_), buttons in **bold**, "You should
  see:", control names read from the `*.Designer.vb` on the branch. No code, file names, people or history.
- **Only scenarios a user can bring about** - from the screens, or through the API (an integration, NCompass
  Anywhere, a web service call). No test whose situation exists only by editing the database; SQL still sets
  up data the screens cannot make and proves results (David on 23361; Rupert, 16 Nov 2026).
- Rounds: **a new build is a new round**. Keep every test ID; tag `Changed in round <r>` / `New in round <r>`
  (new tests take the next number at the end); retire, never delete or renumber; open with
  `## Changed since round <r-1>` ending `Re-run: T..`. A wording-only fix keeps the round, adds a
  `Wording clarified: T4.3 - ...` bullet and re-runs nothing. `Re-run:` lists only tests whose steps or visible result changed (plus new ones): a test the tester already passed whose code merely moved is re-checked by your harness and named in a bullet, never handed back (David, 24811, 26 Nov 2026). Keep existing `Tip:` lines. Upgrade a v1 script.
- **Ask, or flag the assumption** (Ben and Rupert, 12 Nov 2026). When the card leaves a rule open, such as how quantities combine, which record wins, a default, a rounding or an edge case:
  - If a reasonable person could want it either way, and it changes money, stock or what a customer sees, do not decide it. Raise it as a question (a Queries task, or the card comment) and build the rest.
  - Otherwise decide it, and flag it everywhere: an `Assumption: <plain words> - please check this is what is wanted.` line on the test that shows it (format v1.2), a line under **Assumptions** in Coding Notes, and the PR description.
  - Never leave a decision only in the code. Ben's 22383 case, two lines of 3 priced together as 6, would have gone unnoticed.
- **Failed testing round: one `Fixed: T<n>.<step> - ...` bullet per failure and finding** under Changed since, in the tester's terms: what they saw, what was wrong (no code names), what we changed, and what to look for now. The runner shows it at the top of that test, so the tester knows what was done about their failure (David, 12 Nov 2026: a retest with no word on what changed reads as "try it again").
- **Automated tests**: when tests run automatically, add `## What is left for a person` and an `Automated: fully|partly|no - <plain words> (passed <d Mon yyyy>)` line under each test's tag line - one date, e.g. `(passed 4 Dec 2026)`; on `partly`, name the person's steps exactly `Steps 1, 2 and 4 are for a person`.
- **What Test Tools shows is what counts** (David, 21167, 4 Dec 2026):
  - The Build line's `About N min` is the estimate Test Tools shows. Make it the tester's real minutes - tests left, set-up (about 2 min per data item made on screens, 1 per script or file) - and set the card's test estimate to the same number. Write the Build line as `About N min (set-up included)`: Test Tools 1.26.9834+ (PBI 25548) otherwise adds the set-up minutes again.
  - A retest round where every test carries or is automated carries nothing in Test Tools (every test comes back). Always leave at least one real test on the Re-run line or `New in round <r>`.
  - Put `Needed for: T..` on every Before you start and Test data item.
  - **Test data, in this order (David, 23124, 4 Dec 2026)** - see `triage-tmp\autotest-1201\brief.md` step 2a:
    1. **The tester's own existing records first.** Give a read-only SELECT (attach it as `find-<card>.sql` and put it in the step or `Find one instead:`) that finds suitable ones, choosing records whose before value differs from what the test sets so the change is visible. Where a file is imported, attach a template with the test values filled in and the columns he pastes from the query left empty.
    2. **The test changes only what it is about.** Never tell the tester "changes don't matter" or "it's a test database"; name the columns, ticks and options to leave off so nothing else moves, and add a check that it did not.
    3. **New records only when no existing record can serve** (and the screens cannot make it in a couple of steps). Keep them few, prefixed `TEST-<card>`, in an idempotent `setup-<card>.sql` (refuses unless `DB_NAME()` contains "Test", looks things up by name not code, one transaction, SQL Server 2012, prints the values to paste, proved on a fresh restore), and always ship a matching `cleanup-<card>.sql` that removes exactly what setup created and nothing else. An UPDATE only on rows the script created, or a setting on the tester's test database (print the old value and a put-back line first); never UPDATE or DELETE other existing business rows.
  - Files a test asks for that we can make (images, a text file renamed, import templates, PDFs) are made with made-up content, attached to the Test task, and the Before you start line says so.
  - After writing the field, run `node C:\Users\RupertWoolger\.claude\ncompass-backlog\test-scripts\tools\tt-sim.js <card>`: the Start label and estimate it prints go in Notes for Testing ("Test Tools: 3 to test, 12 carried forward - about 25 min"), and its flags must be empty or explained.
- `devops-link notes check-tests test-script.md` must exit 0 before you return or apply; fix real warnings.

### 9.3 Coding Notes content
What changed and why (module level), files/areas, what was verified (builds, test counts) and what was
not, schema/config changes, judgement calls, what was left undone. On a fix round: what was sent back and
what changed. Name every PR when several repos are touched.

### 9.4 Draft Release Notes - only into an empty field
- `devops-link get <id> --fields Custom.DraftReleaseNotes`. **Non-empty** (any fix round, or a person wrote
  it) → never write; if the round changes what it claims, put your proposed replacement in the PR
  description / report.
- **Empty**: shape check, then `devops-link update <id> --field draft-release-notes --file draft-release-notes.md --format markdown --mode overwrite`
  with **no `--heading`**. Shape: Bug = one `- ` bullet, one sentence. PBI = `## <screen or area>`
  heading, optional backtick product tag line (`` `NCompass WAS` ``) for non-desktop, one or two
  paragraphs, at most one closing `>` callout. Menu paths and settings in `_underscores_`. Fail if: first
  non-blank line is not `- `/`## `; any line matches `^\s*#\s`, `^[-=]{3,}\s*$`,
  `^\s*(##\s*)?\d{4}-\d{2}-\d{2}`, `Draft Release Notes`, `Cocoder`, `first delivery`, `Round \d`,
  `SUPERSEDES`; any `**`; a `>` on a Bug. Integrations/licensed features: two or three sentences and
  "please contact Calculus Sales/Support". Regenerate once on failure; a second failure skips the field
  and flags it in the PR. No customer-visible effect → write nothing and say so in the PR.

### 9.5 Customer Summary - only into an empty field
One or two plain sentences, **at most 255 characters**, no markdown or line breaks: what the card
delivers, in the customer's words - no internal names, people, servers, classes, files, card numbers,
"Cocoder" or commercial terms. Every card, Bug or PBI. If `Custom.CustomerSummary` is blank, write it by
REST as the bot (not `devops-link update`) and read it back:
```
$h=@{Authorization='Basic '+[Convert]::ToBase64String([Text.Encoding]::ASCII.GetBytes(":$env:DEVOPS_LINK_PAT"))}
$u="https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_apis/wit/workitems/<id>?api-version=7.1"
$rev=(Invoke-RestMethod $u -Headers $h).rev
$body=ConvertTo-Json -Depth 3 @(@{op='test';path='/rev';value=$rev},@{op='add';path='/fields/Custom.CustomerSummary';value=$text})
Invoke-RestMethod -Method Patch $u -Headers $h -ContentType 'application/json-patch+json' -Body $body
```
Never overwrite text already there.

## 10. Hand-back

In this order. Every exit, success or failure, ends with a truthful tag and nothing left
`cocoder-in-progress`.

0. **Re-read first** (Rupert, 9 Dec 2026): `devops-link card <id>`, `comments <id>`, `get <taskId>` + `comments <taskId>`
   for the task you were handed, and `pr inbox --pr <prId>`. Anything added since you started is handled in this
   round, or named in your hand-back comment as not done and why. Any comment or description that wants a reply
   asks the person to **assign the task back to Copilot Coding** - never "or mark it Done".

1. Work committed (bot identity, no trailer), notes drafted and stamped, `check-tests` passing.
1b. **Rules check - before the first push of every round that changes code** (Rupert, 18 Nov 2026). Run
   `bash C:/Users/RupertWoolger/.claude/ncompass-backlog/rules-precheck.sh <worktree> origin/<target>` and fix
   every real hit (justify the rest in your report). Then **stop without pushing**: your final message is
   `RULES-CHECK READY - card <id>, worktree <path>, branch <name>, head <sha>, target origin/<target>`,
   with any background commands finished and the build lock released. The session runs an independent rules
   checker (references/rules-check-brief.md) and resumes you with its findings. Fix exactly those, commit,
   re-run the precheck and stop again with `RULES-CHECK READY`; when the session sends `RULES-CHECK CLEAR`,
   carry on at step 2. A finding you believe is wrong: say why in the READY message rather than ignoring it.
   Skip 1b only when the round changes no code (notes, Test Script or KB only).
2. **Push** the branch (section 2 command).
3. **PR** - draft only, exactly one per card per repo, to the base from section 4:
   `devops-link pr create <id> --target <base> --file <pr-description.md>` from that repo's worktree. Finish the description file - open points included - before this call: devops-link cannot edit a PR description afterwards, and REST is not a way round it (#20885).
   Don't pass `--title` (default `<id>: <repo>: <title>`). Description = the Coding Notes account plus
   flags: SCHEMA MIGRATION at the top if a step was added; Draft Release Notes skipped/proposed text; Test
   Script dropped; on a placeholder card "targets the schema branch until the Merge task chooses the
   release". Max 4000 chars (refused, not truncated). `alreadyExists: true` is fine.
   **Fix round**: the existing PR `status: "active"` → the push updated it, create nothing; `completed` or
   `abandoned` → new draft PR from the same branch, saying which PR it follows; `unreadable` → create
   nothing, treat as PR failure. PR create fails twice → branch is safe: comment on the card that the PR
   needs creating by hand, tag `cocoder-questions`, report.
   Never merge, never publish, never complete a PR.
4. **Notes**: `devops-link apply <manifest>` (9.1), then Draft Release Notes (9.4), then Customer Summary (9.5).
5. **Schema tag**: `devops-link schema touched <id> --branch <base>`; if `touched` → `tag <id> --add SchemaChange`,
   the same on the Test task (once it exists), and the Merge task gets `--schema-change`.
6. **Tags**: `devops-link tag <id> --remove cocoder-in-progress`, then `tag <id> --add cocoder-review`.
   **One `--remove` per call.**
7. **Anything a tester or reviewer reads goes plain words first** (Rupert, 12 Nov 2026): Test task comments, Failed Testing replies, What this round checks, Changed since and What is left for a person open with a short plain part - what you will notice, what we fixed, what to do - and no code, file, class or setting-key names. Technical detail goes after it under a **For developers** heading, or in Coding Notes. Coding Notes stay technical: testers do not read them.
8. **Reply**: a short comment on the send-back/brief task (fix round) or the card (fresh build): what changed, the PR, what to retest.
   - **Comments are simple HTML, never markdown** (Rupert, 12 and 30 Nov 2026): markdown, backticks and tables do not display, so never use `**`, `#`, backticks or [text](url). A comment for a person is laid out in short <h3> sections (for example Already settled, Still open, What to do), one fact per <li> with the key value in <b>, and numbered <ol> steps for anything done in order. Never a wall of paragraphs. Only <p>, <h3>, <ul>/<ol>/<li>, <b> and <a href> are used.
   - The only exception is the @mention element in 10.2 step 4, which is how DevOps itself stores a mention.
   - Card **fields** (notes, Test Script, descriptions) stay markdown.
   - Command: `devops-link comment <taskId> --file <txt>`.
9. **Tasks** - 10.1 (fresh card) or 10.2 (fix round). Run `devops-link tasks <id>` first and note every open
   task: `task <kind>` **reuses an open task of that kind and changes its state** (ignoring `--description`,
   or reassigning it with `--assign`).
10. **KB check - Product Backlog Items only** (10.3).
11. **Tidy** once pushed and the PR exists, unless your brief says keep it:
    `git -C C:\Work\nc-agent worktree remove C:\Work\nc-<id>` then `git -C C:\Work\nc-agent branch -D <branch>`.
11. Records and report (sections 13-14).

The state folder's `handback*.ps1` scripts wrap some of these steps; use one only when your brief names it.

### 10.1 Child tasks - fresh card (after the PR exists)
Create tasks `To Do` then transition (one `task` call does both). Write every task description in Markdown;
after any `--description-file`, also run `update <taskId> --field description --file <same> --format markdown --mode overwrite`.

| Kind | State | Assigned to |
|---|---|---|
| `coding` | **Done** | the bot: `task coding <id> --state "To Do" --description "<what was built, PR URL>"` → `assign <taskId> --to cocoding@findesolutions.com` → `task coding <id> --state Done` |
| `code-review` | **Ready to Start** | parent's Assigned To (CLI default): `task code-review <id> --state "To Do" --standing-description [--description "<round notes>"]` → `task code-review <id> --state "Ready to Start"` |
| `test` | To Do | `--standing-description`; `dfogarty@findesolutions.com` for NCompass incl. Anywhere/NCM/WAS, `jlane@findesolutions.com` Sync Tool, `dhudson@findesolutions.com` Allens - or the tester your brief names; tag it `SchemaChange` if `touched` |
| `merge` | To Do | parent's Assigned To; `--standing-description` `[--schema-change]` |
| `release-notes` | Ready to Start | `rhw@findesolutions.com`; reuse an open one |

- Code Review and Test descriptions end with one sentence asking the person to note the actual minutes
  spent in a comment when they finish. Never write actuals into the estimate fields.
- An open Coding task held by a developer is reused and closed by the sequence above: name whose it was in
  the Code Review description and your report.
- Parent has no Assigned To → Code Review stays unassigned; say so in the report. Never pick a reviewer.
- Reviewer absent? Check `C:\Users\RupertWoolger\.claude\ncompass-backlog\release-runway-steering.json`
  (`people.scheduleExceptions`); if they are off, assign the previous round's reviewer and comment why.
- Never create `compile-code` or `internal-release-notes` tasks.
- **Spot check** (Rupert, 9 Dec 2026): the Code Review description opens with one - backlog-run SKILL.md 5a
  *Spot check on the Code Review task* has the shape and rules. Few words, numbered steps, 3-6 checks, every
  expected result seen on this build (never estimated), 1-3 files under "Code worth a look". Build the data
  scripts with `node C:\Users\RupertWoolger\.claude\ncompass-backlog\spotcheck\make-spotcheck.js <card>
  <setup-<card>.sql | -> <outDir>` and attach `spotcheck-<card>.sql` + `rollback-spotcheck.sql` to the task.
  Write the description as Markdown (`update <crTaskId> --field description --file <md> --format markdown
  --mode overwrite`): spot check, `---`, then the standing text the create wrote.
- Then the Teams message to the reviewer (10.2 step 8).

### 10.2 Child tasks - fix round
1. Close the send-back: `devops-link state <sendBackTaskId> --state Done` (after the reply comment on it). First
   re-read the send-back task's and the card's comments: any posted after your round started must be handled in this
   round or answered in your reply, never left (Neil, 8 Dec 2026: an 11:19 comment was missed on 25482).
2. **Coding - never a second one** (Joe/Rupert, 3 Dec 2026: rounds were burying the live tasks under Done
   Coding tasks). Comment this round on the card's existing bot-owned `Coding - ...` task and leave it Done:
   `comment <codingTaskId> --value "Round N (task <taskId>): <one line each>; head <sha>, PR <id>"`. The same for
   a new automated run: comment on the existing `Automated Testing - ...` task, never raise "(round 2)". Only
   if the card has no Coding task at all, create one as in 10.1. If a developer's Coding task is open, close it
   with the 10.1 sequence and say whose it was.
3. **Code Review - hand the reviewer's own task back** (team process, 9 Dec 2026). A reviewer who stops to send
   comments sets their Code Review back to `To Do`.
   - **One is open** (To Do / Ready to Start / In Progress): reuse it, keep its assignee, never call
     `task code-review --state` on it. Comment this round on it (below), then run
     `devops-link state-history <crTaskId>` and set `devops-link state <crTaskId> --state "<reviewHandBackState>"`.
     That is **In Progress** if the reviewer had ever started it ("put it back In Progress when I can carry on"),
     else **Ready to Start**. Skip the call if it is already in that state.
   - **None is open** (or only Done/Removed): `task code-review <id> --state "To Do" --standing-description
     --description "<this round>"`, then `--state "Ready to Start"`, assigned to whoever raised the send-back
     (`assign <crTaskId> --to <its createdBy>`). A Failed Testing send-back from a tester keeps the default.
   - **The comment** @-mentions the reviewer with the markup in step 4, so they get an email. It says: the round;
     what changed, one line each; "replied on N PR threads"; head and PR link; read it, run it locally, nothing
     was verified against a live database; the minutes line. Then a **spot check for this round's change only**
     (10.1), with regenerated `spotcheck-<card>.sql` / `rollback-spotcheck.sql` attached to the task.
4. **Test**: a comment that hands a round to the tester must @mention them with real DevOps mention markup, so they get an email. A state change on a task they already hold sends none (Rupert, 12 Nov 2026).
   - Post it as HTML containing `<a href="#" data-vss-mention="version:2.0,<System.AssignedTo.id>">@<Name></a>`.
   - Read it back to confirm the markup survived.

   If a Test task is open, comment on it (the Test Script's `Re-run:` line, the build) and leave
   it `To Do` on its tester; otherwise create `task test <id> --state "To Do" --standing-description
   --description "<what to retest: the Re-run line>"` and assign the previous round's tester.
5. **Merge**: `task merge <id> --state "To Do" --standing-description [--schema-change]` reuses the open one.
6. **Release notes**: reuse an open `Update release notes` task; do not raise a second.
7. Never reopen a Done/Removed task yourself (people may reopen a send-back for you - that is fine, see 5.3);
   never close a Queries task yourself unless `queriesAnswer.answered` is true.
8. **Teams, on every hand-back that puts a task on a person's list** (fresh card 10.1, fix round, Queries, Spec
   Review): `node C:\Users\RupertWoolger\.claude\ncompass-backlog\teams-notify.js --to <their email> --title
   "<what is waiting>: <card id> <short title>" --text "<one or two lines; the task's state>" --url <task URL>
   --link-text "Open task <taskId>"`. It sends only to people in `teams-notify.json` (Neil, Ian - 9 Dec 2026) and
   no-ops until the webhook is set; never let it block the hand-back, but report a `failed` line.

### 10.3 KB check (PBIs only; skip silently for Bugs)
`devops-link docs search "<module>"` and `docs search "<card title>"`; record the outcome as
`devops-link task update-kb <id> --state Done|Removed --description-file <f>` (description required):
- Page covers it and is still accurate, or nothing user-visible → `Removed`, naming the page.
- Page covers it and is now wrong → read kb.md first; `docs get <pageId>`; revise only the affected passages,
  **carrying every `<img>` verbatim**, in the page's authored `format`;
  `docs update <pageId> --mode overwrite --base-updated-at <updatedAt> --dry-run` (check `merged` is your body's
  length) then the real write, with the "Under review" note and `review-card=<card url>` tag;
  `task docs-review <id> --state "Ready to Start"` (goes to the Owner) linking the page; `update-kb` `Done`.
- Nothing covers it → query for an open `kb-documentation` card for the module first; raise one per kb.md
  *When nothing documents the module* only if none; `update-kb` `Done`. Never `docs create`, never `docs images`.
- `excluded` non-zero = customer copies dropped; never reach past it.

## 11. When you cannot finish

- Missing information, unbuildable, scope explosion, three failed build fixes, a gate refusal: comment on
  the card (or the send-back task) saying exactly what blocked it; tag `cocoder-questions` (needs a person)
  or `cocoder-other-dev` (unsuitable), each as its own `tag` call, removing `cocoder-in-progress`.
- Needs answers → comment the questions on the card and raise a `Queries - <title>` task in Ready to Start
  on the card's Assigned To, its description saying: questions are in a comment on the card, reply there,
  then assign this task back to Copilot Coding. If a Queries task is already open, do not call
  `task queries` (it reuses and reassigns it): `create --type Task --title "Queries - <topic> - <card title>" --parent <id>`.
- Fresh build: push nothing; detach and delete your local branch. Fix round: leave pushed work as is.
- `schemaSyncBlocked` on an explicit-version card: push the feature work, comment the sync JSON's `message`
  and `conflicts`, `task merge-schema <id> --state "Ready to Start" --description-file <f>` (asks the
  developer to merge `origin/<schema>` into the branch, push, then assign it back to Copilot Coding),
  tag `cocoder-questions`. Placeholder card: comment the conflicting files on the card instead.
- A send-back or brief task you cannot act on (gate refusal, undecipherable): comment on the parent naming
  why, `devops-link state <taskId> --state "Ready to Start"`, then `devops-link assign <taskId> --to <its creator>`.
- A card or task re-tagged by a person while you work belongs to them: stop and report.
- A `devops-link` write it refuses (dry-run or real) is a stop: report it. Never redo it with `az boards`, the REST
  API or any other login - those record the change as Rupert, not the bot (4 Queries tasks closed that way, 16 Nov 2026).
- Release `C:\Temp\nc-build.lock` the moment each build ends, never hold it across tests or card writes; and hand back
  only when no background command of yours is still running - two builds finished at 21:00 on 16 Nov but reported at
  07:00, and a lock held 2 h with no MSBuild running stalled two other agents.

## 12. Hard rules

- One card, one branch, one PR. Never split a card into cards or PRs, never one PR per release; a card too
  big to deliver whole is a finding to report.
- **Never edit knowledge files** - `CLAUDE.md`, `.github/copilot-instructions.md`, `.claude/**`, any skill or
  memory - on any branch. Put the exact one- or two-line text under "Proposed repo note" in your report.
- Never write Billing, Area, Owner, Acceptance Criteria (coding rounds), or a non-empty Coding Version.
- Never leave a task assigned to the bot in `Ready to Start`, nor a card on `cocoder-in-progress`.
- Never touch a `paul-questions` task.
- Never write the Run Log, `backlog.json`, the Paul Board or Cocoder Now - the session that started you does.
- Ask nobody: if a product decision is missing, take the safer reading and say so in the PR and report.

## 13. Records (append only; absolute paths)
- `C:\Users\RupertWoolger\.claude\ncompass-backlog\items\<id>.md`: one dated line at start and one at the
  end, e.g. `- 2026-11-10 15:10 23865 DONE (failed-testing fix round 3, opus): <cause>; <fix>; commit <sha>
  pushed to PR <n>; <builds/tests>; notes CN append, IRN/NfT/TS overwrite (TS round N); tasks <ids>; tags
  cocoder-review. Not run in app.`
- `C:\Users\RupertWoolger\.claude\ncompass-backlog\usage-log.jsonl`: one line,
  `{"timestamp":"<UTC ISO from Get-Date>","subagent_tokens":null,"model":"opus","kind":"fix-round|single-card|pr-comments","tier":"opus","card":<id>,"taskId":<sendBackId or omit>,"note":"<one-line outcome>"}`
  (use `[IO.File]::AppendAllText` with a trailing newline; never rewrite the file).

## 14. Report (to the session that started you, under 300 words)

- Outcome in one line; PR link(s); branch head sha and commits.
- Builds and test counts; what was **not** verified (live database, app not run, device).
- Shared IDs reserved and their schema-branch sha, or `schemaSyncBlocked` JSON.
- Tasks created/changed (id, kind, state, assignee; whose task changed hands); tags; notes written; Draft
  Release Notes and Customer Summary written or skipped (with proposed text if skipped).
- Assumptions and judgement calls; open risks.
- **For Rupert**: any reviewer style-rule request (quote + exact rule text), or "none".
- **Proposed repo note**: exact text, or "none".

- **Angular templates (Neil, approved by Rupert 2 Dec 2026):** in any Angular template you add or change (Anywhere WebUI, NCM, WAS, calculus.ng), use `@if` / `@for` / `@switch`, never `*ngIf` / `*ngFor` / `[ngSwitch]`. Do not convert templates you are not otherwise changing.

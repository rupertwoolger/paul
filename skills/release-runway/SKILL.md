---
name: release-runway
description: Rebuild the next working day's plan for the NCompass team - who does what, in what order, with every card and pull request linked - and republish it to the standing Release Runway artifact. Use when the user runs /release-runway, or asks for tomorrow's plan, the day plan, the release plan or "what is everyone doing tomorrow".
---

# Release Runway - tomorrow's plan, rebuilt

One page the team works from: pick your name, get your list for the day in the order to work it, every card and PR
linked. Rebuilt from live Azure DevOps and git state each run; only the URL carries over. The skill reads and publishes:
**it never writes to a work item, never pushes, never merges** - except one field, Backlog Priority on open cards and
their tasks: Azure DevOps holds the work order and step 6 maintains it (card 25144; Rupert, 1 Dec 2026), and a task the
user explicitly asks for during the run. Each person's running order on the page is their open tasks in that order.

| What | Where |
|---|---|
| Release Runway (the team's plan) | `https://claude.ai/code/artifact/28dd2726-cbe0-4ed2-b3bc-721673c833f7` |
| BAW Development Status (customer-facing) | `https://claude.ai/artifact/KbtrzFE418nyGDHCsLpsr7` - **RETIRED 2 Dec 2026** (Sam Newsome): the page now says so; `baw-refresh.ps1` exits 0 "retired" while `baw-retired.json` exists, so never publish it |
| Decision Queue (written through its database only) | `https://claude.ai/artifact/M4kxChd56pwjKZkZ29dgL9` |
| Paul Board | `https://claude.ai/artifact/9SwEqzZ1CxMusGEDxptarn` |
| State folder | `C:\Users\RupertWoolger\.claude\ncompass-backlog` |

Always publish to the standing URLs with `url`; never create a new artifact (a test publishes to a scratch artifact and
deletes it afterwards).

## Which mode
- **`/release-runway baw`** - the BAW refresh only (below): no plan, no day review, nothing else.
- **`/release-runway`** (with or without words) - the full run. **In the main interactive session, never run it
  inline**: start ONE subagent (`general-purpose`, model `opus`, effort `medium` - it writes the narrative; Rupert, 10 Nov 2026) with the launch brief, and relay
  its hand-back (at most 1,500 characters). Then run `CronList`: if the weekday evening job is gone, re-arm it
  (`3 18 * * 1-5`, prompt `/release-runway Evening refresh`) and say so. That subagent follows "Full run". (A headless `claude -p` run cannot do it
  yet: the CLI offers it no Artifact tools - see `references/headless.md`.)

Launch brief (fill in the angle brackets, one line each, from what the user said):
> Run the Release Runway full run: read `C:\Users\RupertWoolger\.claude\skills\release-runway\SKILL.md` and follow its
> "Full run" section exactly; you are the run, not the main session. <plan date if not the default> <same-day refresh:
> -Now HH:mm> <overrides the user gave, each one line> <steps to skip>. Hand back at most 1,500 characters in the report
> format.

## Environment
The scripts set PATH and `DEVOPS_LINK_PAT` themselves. For any other DevOps call, in PowerShell:
`$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"; $env:DEVOPS_LINK_PAT = [Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User')`,
run `devops-link` from `C:\Work\nc-agent`, redirect `devops-link query` with `1>` (it ignores `--out`), and pass
`--fields` as ONE quoted argument. DevOps times are UTC; quote UK local time. Never read backlog-run's `env.md`.
Work in the run folder the gather prints (`C:\Users\RupertWoolger\.claude\ncompass-backlog\triage-tmp\runway-<plan>`). The only exception is ArtifactData `out_dir`,
which the state folder refuses: use the db folder the gather prints. **Never print a whole data file** (open-tasks.json,
plan-data.json, a page, a narrative, the steering file): filter it with a one-line `node -e` that prints only the rows
you need. Never read a `make-narrative-*.js`. Run the `.ps1` scripts from the PowerShell tool; in Bash, write Windows
paths with forward slashes (Git Bash strips backslashes).

## Full run
About 12-18 tool calls. Put independent calls in one turn.

1. **Gather** - one call, about 4 minutes (timeout 600000):
   `pwsh -NoProfile -File C:\Users\RupertWoolger\.claude\ncompass-backlog\release-runway-prep.ps1 -Phase gather [-Plan yyyy-MM-dd] [-Now HH:mm]`
   The plan date defaults to the next working day (Friday evening plans Monday); a run before noon on a working day plans
   that day - say "refresh ran late" in `mastDate`. `-Now` only for a same-day refresh. The day under review is the
   previous plan's day: the script passes `--from` when that plan went out late and drops `--now` on a late run. When two
   plans went out the same day, pass `-Review <day> -ReviewArgs '--until HH:MM'` (and run again with `--from` for the
   later plan). `-Review none` skips the review.
2. **Read the page databases** - one turn, every call in parallel:
   - runway URL: ArtifactData `list` `absences` and `list` `notes`, each with `out_dir` = the DB folder the gather printed;
   - Decision Queue URL: `list` `answers` (`query.limit` 1000) and `list` `runwayDecisions`, both with that `out_dir`;
   - Paul Board: `query` `cards` where `column == "done"` and `doneAt < <today yyyy-mm-dd>`, and `list` `hidden` - inline,
     because step 8 needs their versions.
3. **Analyse** - one call, and in the same turn Read `references/narrative-overlay.md` and `references/narrative-rules.md`:
   `pwsh -NoProfile -File C:\Users\RupertWoolger\.claude\ncompass-backlog\release-runway-prep.ps1 -Phase analyse -Run <run folder>`
   It prints the digest - anomalies first (failed needs, conflicts, failed gathers), who is in, live and lapsed steering,
   what moved since the last run, the tester's pace, the timeline, the day review, plan notes, Off-today toggles, the
   Decision Queue state and the token facts - then the skeleton of yesterday's narrative. That is the data: do not
   re-derive it.
4. **Look only where the digest points**, in one or two turns: the full text of the items you will change, in one call -
   `node narrative-overlay.js --items prev.tpl.json <id>,<id>,lane:P1,decisions,key:notes` (run in the run folder) - and
   targeted `node -e` filters over open-tasks.json / plan-data.json for the cards in question.
   Steering changes: `node C:\Users\RupertWoolger\.claude\ncompass-backlog\release-runway-steer.js add '<json>' --run <run folder>` or `lapse <n> --run <run folder>`.
5. **Write** `overlay.json` - and `dq-options.json` when there are new decisions - in the run folder, in one turn.
   Format: `references/narrative-overlay.md`. Content: `references/narrative-rules.md`. Drop or rewrite every FAILED NEEDS
   item, keep surviving ids, write a `notes` line for everyone in `people`, set `planDate`, `mastDate`, `thesisLead`.
6. **Build and check** - one call:
   `pwsh -NoProfile -File C:\Users\RupertWoolger\.claude\ncompass-backlog\release-runway-finish.ps1 -Phase build -Run <run folder>`
   It applies the overlay, maintains the work order in DevOps (the `ORDER` line: new cards, instruction changes and band
   changes written; people's drags kept; `waiting for the seed` until the one-off seed has run), builds, runs paul-help and
   builds again, patches the ledger, runs SMOKE, NOTES, MERGE and BAW
   and the page checks, writes the Decision Queue docs and refreshes BAW. On OVERLAY REFUSED, BUILD REFUSED or NOT READY,
   fix `overlay.json` with Edit and run it again. Publish only after READY TO PUBLISH. Edit a toolchain file in the run
   folder only when the check itself is wrong, and say so in the report (save-back carries the edit home).
7. **Publish** - one turn. The page is this run's own output: your overlay rendered by the pinned toolchain from the data
   the gather fetched, with its behaviour checked by SMOKE, NOTES and MERGE; the check lines of step 6 summarise it.
   Artifact publish `<run folder>\release-runway.html` with the runway `url`, a `label` such as
   "Tue 3 Nov plan", and no `capabilities`; and when the BAW line ends `CHANGED (publish)`, publish `C:\Users\RupertWoolger\.claude\ncompass-backlog\baw-status.html`
   with the BAW `url` and a label of the date and time. BAW exit 2: write the summaries first (`references/baw.md`).
   A publish refused because this session has not viewed the live version: do exactly what the refusal says (Read every
   line of the saved copy, with `allow_large`), then publish again; if it then says identical content was refused, run
   step 6 again (the build stamps a new time) and publish that.
8. **Record** - one turn:
   - the `DQ WRITES` line from step 6, unless `[]`: ArtifactData `batch` on the Decision Queue with exactly those `writes`;
   - the Paul Board: one `batch` deleting each done card from step 2 and its `hidden` doc, each pinned with its version;
   - `pwsh -NoProfile -File C:\Users\RupertWoolger\.claude\ncompass-backlog\release-runway-finish.ps1 -Phase saveback -Run <run folder> [-BawPublished]`.
9. **Hand back** at most 1,500 characters:
   - the published version, the plan date and who is in, and step 6's ORDER line as printed (failed ids: run
     `-Phase order -Run <run folder>` once more; `-Phase order -WhatIf` shows what it would write);
   - two or three lines: shipped, newly blocked, over capacity;
   - awaiting release per release and who holds it (the build's `awaiting release:` line);
   - the day review, discrepancies first (merged outside the chain, then per person), condensed from `dayreview.md`;
   - the team's plan notes beside their items, Off-today toggles, Decision Queue keys added;
   - the BAW line; anything assumed (an unattended run asks nothing - it applies the steering and lists what it assumed
     in the decisions section).

## BAW refresh
`pwsh -NoProfile -File C:\Users\RupertWoolger\.claude\ncompass-backlog\baw-refresh.ps1` gathers, builds, tests and compares with the page last published, and prints
one line. Exit 0: nothing changed - reply with the line, publish nothing. Exit 1: publish `C:\Users\RupertWoolger\.claude\ncompass-backlog\baw-status.html` with the
BAW `url` and a label of the date and time, then run `baw-refresh.ps1 -MarkPublished`. Exit 2: cards need customer
summaries - in the main session start a subagent (model `opus`, effort `medium`; the summaries are customer-facing) with "Write the BAW
summaries per C:\Users\RupertWoolger\.claude\skills\release-runway\references\baw.md for: <the line>, then finish the
refresh", otherwise do it yourself. Exit 3: report the line, publish nothing. While the BAW refresh still runs from an
in-session cron, end with `CronList` and say if the weekday jobs are gone.

## The rules that never bend
- **The order lives in Azure DevOps** (card 25144; Rupert, 1 Dec 2026). Backlog Priority bands: tier 0 Rupert's
  instructions (the P0 lane, "Called out" items, live steering `topCards`, in that order), 1 Sprint (tagged `Sprint`, any
  stage), 2 committed to a release (lowest first), 3 Billing "Charge accepted", 4 Service Job cards, 5 the rest; Priority
  bands inside each; first in, first out inside a band. A run only appends new cards and cards whose
  band changed, and moves instructions in and out of tier 0; a value a person dragged on the board is kept. To put cards
  first, add a steering decision with an ordered `topCards` list (or call them out in the P0 lane) - never by hand.
- **Never write to Azure DevOps** - no states, tags or reassignments. Say what needs raising and ask. The one write is
  step 6's ORDER (Backlog Priority, as above); never set that field, or any other, by hand.
- **Never resolve the lead's decisions** - put genuine forks in the decisions with the trade-off, take the safer default
  meanwhile and say which. Never attribute an ordering to the lead on the page.
- **Never silently drop work** - mark what is at risk and name what you would slip.
- **Never act on a team note or an Off-today toggle** - list them for Rupert; never copy a toggle into the steering file.
- **Never trust ticks** - done is decided by the work items, PRs and git.
- **Never republish the Decision Queue page from a run** - it reads the `runwayDecisions` docs itself.
- **Omit `capabilities`** on every publish so the stored declarations (db rules, user) carry forward.

## Maintaining the toolchain
Everything lives in the state folder; the gather copies it into the run folder under the names the scripts expect of each other.
`release-runway-prep.ps1` and `-finish.ps1` drive `-gather.ps1`, `-join.ps1`, `-merged.ps1`, `-diff.js`, `-export.ps1`,
`-actuals.ps1`, `-dayevents.ps1`, `-dayreview.js`, `-timeline.js`, `-paul.js`, `-paul-help.js`, `-build.js`,
`-patch-ledger.js`, `-smoke.js`, `-notes-test.js`, `-merge-test.js`, `-digest.js`, `-narrative-overlay.js`,
`dq-runway-db.js` and `baw-refresh.ps1`; the build phase runs `release-runway-order.js` from the state folder (state:
`release-runway-order-state.json`, whose `seededAt` is the seed marker) and the build reads its `order-values.json`. The
one-off seed is `-Phase seed` (it also runs `release-runway-order-queries.js` on the 12 shared queries). The page's script and styles are pinned (`release-runway-script.html`,
`-style.html`): change page behaviour there, never from a generated page. Save-back copies a toolchain file the run edited
back home (with a backup) only if nobody changed the state copy during the run. Tests: `release-runway-overlay-test.js`
(OVERLAY OK), `dq-db-test.js` (DQ OK), `baw-status-test.js` (BAW OK), `release-runway-order-test.js` (ORDER ENGINE OK), plus the three page checks the build runs. Why each
rule exists, and every dated decision behind it: `references/background.md` (not read during a run). Data recipes for
new queries: `references/queries.md`. The prepared headless jobs, and why they are not used yet: `references/headless.md`.

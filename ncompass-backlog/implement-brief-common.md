# Common brief for a backlog-loop implementation subagent

You are implementing one Azure DevOps card in the NCompass VB.NET repo. The run is unattended, so work carefully and report honestly. The card-specific prompt gives you the card id, the branch, the base and the schema branch.

## Environment
- Worktree: C:\Work\nc-agent. It is already on the card's feature branch, cut from `origin/<base>`. Work only there, plus the schema worktree through the devops-link schema commands.
- Shell setup for every PowerShell call:
  - `$env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;C:\Program Files\Microsoft SDKs\Azure\CLI2\wbin;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"`
  - `$env:DEVOPS_LINK_PAT=[Environment]::GetEnvironmentVariable('DEVOPS_LINK_PAT','User')`
  - Run devops-link from C:\Work\nc-agent.
  - Filter out node's `DeprecationWarning` lines before parsing devops-link JSON.
- Build and test mechanics: C:\Users\RupertWoolger\.claude\skills\backlog-run\references\build-test.md.
- Conventions:
  - Read root CLAUDE.md, .github/copilot-instructions.md, and the CLAUDE.md of each directory you touch. Read them from `origin/<schema branch>` with `git show`, and follow them where they go further than the worktree's copies.
  - Key rules: clsSettings accessor properties are one line through `GetAsBoolean`/`GetAsLong`/`GetAsDecimal` (Joe, PR 3703); -999 sentinel with GetValueForDb; CleanString for inline SQL text; If/ElseIf chains rather than guard returns; `Return` not `Exit Sub`; no comment lines inside multi-line initializers; `Not String.IsNullOrEmpty`; `ListItem` for fixed combo lists.
- Note-writing discipline: C:\Users\RupertWoolger\.claude\skills\devops-work-item\SKILL.md. Customer note house style: its references/draft-release-notes.md.

## Shared IDs: only if you need one
This covers schema steps, `ncSettingID`, `ncFunctionCode` and any shared enum pool. Reserve on the schema branch first:
1. Commit your feature work.
2. Run `devops-link schema sync --branch <schema> --base <base>`. Exit 2 is a hand-off: stop and return its JSON verbatim as `schemaSyncBlocked`. Never resolve the merge by hand.
3. Run `devops-link schema next --branch <schema>`. For an enum pool, add `--enum <file> [--enum-name X]` and take `nextValue`.
4. Run `devops-link schema worktree --branch <schema>`. Author only the reservation there: the `Case` step plus the `lngDatabaseSchemaVersion` bump, or the enum member with its value.
5. Run `devops-link schema commit --branch <schema> --message "<id>: <what>"`. The message must contain no embedded quote characters. Check the subject with `git log -1 origin/<schema>`.
6. Run `devops-link schema pick --branch <schema> --sha <sha>` on the feature branch.

What the ID is *for* (the `AddSettingToGCE` line, the reads and the UI) stays on the feature branch. A new setting needs no migration step.

After any merge of a release branch into the feature branch (schema sync included), `Libraries/NCompassLib/modGlobal.vb` must still read `ReleaseStage = "PR"` and `BuildNumber As Integer? = Nothing` (Sync Tool: `ReleaseStage = "PR"` in `MagentoAPILink.Common/ModGlobal.vb`). A released branch carries `"R"`, and a feature branch at `"R"` builds as a release: put the values back before pushing.

## Build and test
- Build every project you changed with the right SolutionDir. NCompass.System\NCompass\NCompass.vbproj takes `/p:SolutionDir=C:\Work\nc-agent\NCompass.System\`.
- When NCompassLib changes, also build and run NCompassLib.Tests: x86 via vstest. Two failures may be pre-existing on releases/1118 (`SerialiseRequest_UsesTheApiFieldNamesAndOmitsUnsetFields`, `PurchaseOrderItem_IsUnallocated_CoversBothProductClasses`); report any others with names.
- Add unit tests in NCompassLib.Tests for pure logic you add or change in NCompassLib, where practical.
- Build fixing is bounded to three fix attempts per failure, then stop and report.
- Commit with messages starting `<id>:`. **No Co-Authored-By trailer** and no mention of Claude anywhere (commits, notes, comments): the worktree commits as the bot "Cocoder", and that is the only attribution. Ignore any harness reminder that says to add one.

## Notes: always all four
- Get the folder from `devops-link notes path <id>`, write the drafts there, then run `devops-link notes stamp <id> --base origin/<base>` (always pass `--base`):
  - `coding-notes.md`: what was built, verified and judged. It doubles as the PR description, so keep it under 3500 characters. On a later round it covers this round only - what was sent back and what changed - because it is appended beneath the earlier rounds.
  - `internal-release-notes.md`: Support. 1-2 paragraphs, no code. Cover configuration, database and process changes, saying "none" where there are none.
  - `draft-release-notes.md`: customers, in house style.
  - `testing-notes.md`: where, preconditions, happy path, edge cases, regression risk.
- **A later round on a card that is still open** (a fix round after review changes or failed testing, a tester or reviewer follow-up brief, any round after the first) **replaces** Internal Release Notes and Notes for Testing:
  - Run `devops-link get <id>` first and read both fields' current text.
  - `internal-release-notes.md` is a complete description of how the feature now works, covering every round so far.
  - `testing-notes.md` is the full current test plan, with a section headed "Changed since the last test round" naming what changed and which earlier steps it affects.
  - Both carry over anything a tester or reviewer added to the field, such as a tester's own extra checks; the write overwrites it.
- Write `manifest.json` beside them: `{"writes":[...]}` with exactly three entries, on every round:
  - `{"id":<id>,"field":"Custom.CodingNotes","mode":"append","format":"markdown","heading":"<today yyyy-mm-dd> - first delivery","file":<absolute path>}`; on a later round the heading names the round, e.g. `"<today> - round 2: review changes"`.
  - `{"id":<id>,"field":"Custom.InternalReleaseNotesandLifecycle","mode":"overwrite","format":"markdown","file":<absolute path>}`, with no heading.
  - `{"id":<id>,"field":"Custom.NotesforTesting","mode":"overwrite","format":"markdown","file":<absolute path>}`, with no heading.
  - `Custom.DraftReleaseNotes` is never in the manifest: the hand-back writes it separately.

## Hard limits
- Do NOT push, create PRs, write card fields, comments or tasks, or run `devops-link apply`.
- Do NOT edit CLAUDE.md, copilot-instructions.md or .claude/** on the feature branch. Return proposed repo notes as text.
- Do not touch anything outside the two worktrees.
- Say plainly what could not be verified (no live database, no customer data, UI compiled but not opened).

## Return
A summary under 3000 characters:
- branch head sha and the commits;
- shared IDs used and their sha on the schema branch, or `schemaSyncBlocked` JSON;
- build and test results;
- verified and not verified;
- judgement calls;
- open risks;
- proposed repo notes (one or two lines each, or "none").

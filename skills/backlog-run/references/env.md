# Environment and CLI gotchas for unattended runs

Machine-independent version of what used to live only in the `ncompass-devops-link-env` memory,
so a fresh install has it. Paths that are per-machine belong in
`~\.claude\ncompass-backlog\config.json`, not here.

## PATH and auth

- The Claude shell may have a stripped PATH — `devops-link`, `node`, `npm`, `az` and `git` all
  fail as "not recognized". Prepend before the first call of a session:

  ```powershell
  $env:Path = "C:\Program Files\nodejs;$env:APPDATA\npm;C:\Program Files\Microsoft SDKs\Azure\CLI2\wbin;$env:LOCALAPPDATA\Programs\Git\cmd;$env:Path"
  ```

  Once the user has applied the proposed allowlist/env settings (`settings.local.proposed.json`
  in the state folder) and restarted, the prefix is unnecessary — and commands must then start
  directly with `devops-link`/`git`/`az` or the allow rules will not match.
- **Set `DEVOPS_LINK_PAT`.** Without it every CLI call spawns `az account get-access-token`,
  which costs 1-2 seconds per command; with it, auth is instant. `DEVOPS_LINK_PAT`,
  `BOOKSTACK_TOKEN_ID` and `BOOKSTACK_TOKEN_SECRET` are all User-level env vars the shell does
  NOT inherit — load each at session start with
  `$env:X=[Environment]::GetEnvironmentVariable('X','User')`. With authMode `pat` in the
  config, a session that skips this fails every call with "no PAT found".
- The PAT belongs to the **Copilot Coding bot account** (`cocoding@findesolutions.com`), so
  CLI writes — comments, tags, tasks, and now pull requests via `devops-link pr create` —
  attribute to the bot, and the assignee fallback for a task whose parent has no owner is the
  bot. `az boards`, `az repos` and `az rest` (state and assignee changes, work-item links) use
  the Azure CLI login and attribute to the HUMAN - and `AZURE_DEVOPS_EXT_PAT` does NOT override
  an existing `az login` (tested 2026-09-05: PR 3430 still came out as rhw). **Every write the
  flows need is now a devops-link command and attributes to the bot: `pr create` (never
  `az repos pr create`), type-aware `state` (cards and Tasks), `assign --to`/`--clear`.** Only
  a write with no devops-link command still needs raw REST — `Invoke-RestMethod` with
  `Authorization: Basic base64(":$env:DEVOPS_LINK_PAT")` — and finding one is a reason to
  propose a command, not a recipe to keep. A saved query the bot must run has to live in
  **Shared Queries** — My Queries is per-identity.
- Include git in the PATH or `devops-link branch` reports `isGitRepo: false` and `notes stamp`
  records an empty `files` list (a useless fingerprint).

## Output handling

- Redirect large JSON (`query`, `notes stamp/status`) to a file — piping through
  `Select-Object -First N` hits EPIPE and node crash-dumps mid-write (the operation itself still
  completes). Check `$LASTEXITCODE`, and mind exit-code semantics: **2 is a gate saying no**
  (skip cleanly), **1 is a real failure** (pause and look), **3 is a partial `apply`**.
- `2>&1` prepends node's `DeprecationWarning` lines to the file, so it is not valid JSON —
  redirect stdout only (`1> file`).
- PowerShell's `ConvertFrom-Json` turns ISO timestamps into local `DateTime`s, so passing one back
  (`--since`, `lastDoneCheckAt`) sends `09/28/2026 06:25:17` and `done-check` exits 1. Read and
  write `backlog.json` timestamps with `node`, or take `checkedAt` from the raw JSON text.
- **`devops-link query` ignores `--out` silently** — it prints to stdout. Redirect
  (`devops-link query ... 1> file`) and check the file's mtime before trusting it, or a stale
  `query-latest.json` reads as fresh ("queue exhausted" when 64 cards were untriaged, 2026-08-19).

## Sessions and state

- `.devops-link/session.json` is shared per-repo state: a concurrent session on another card can
  silently overwrite the active work item. Re-check `devops-link session get` before
  `notes stamp`/`apply` writes.
- `notes stamp --base <branch>` resolves the LOCAL ref, which in the agent worktree can be many
  commits behind origin — always pass `--base origin/<branch>`.

## Command traps

- It is `devops-link get <id>`, not `show`. `--fields` takes ONE comma-separated argument.
  `docs search` takes its query positionally.
- `--field "Ref=<value>"` splits the value on `;` — for a Task description, create the task
  first, then `update <taskId> --field description --file <x>.md --format markdown --mode overwrite`.
- WIQL `[System.Tags] CONTAINS 'x'` matches whole tags, not substrings — query each exact tag.
- Azure DevOps caps a PR description at 4000 characters. `devops-link pr create` refuses an
  over-limit description up front, reporting the actual length (`az repos pr create` failed the
  whole call opaquely). Cap what implementation subagents return.
- Multi-word arg quoting is per-command — verify with `--dry-run`. `schema commit --message`
  must NOT get embedded quotes any more - `--message '"a b c"'` now leaks the quotes into the
  commit subject (e483d942c8, fa7618f415, a65b3b2d83 on releases/1118, 2026-10-05); pass
  `--message "a b c"` (verified clean: 21532732b4). `--dry-run` does not echo the message, so
  check the subject with `git log -1 origin/<branch>` afterwards. `docs create --name` is
  the same (embedded quotes leak into the stored value).
- Every work-item rich-text write is Markdown (`--format markdown` / `"format":"markdown"`), and a
  field still on HTML is converted to Markdown when written - never matched. Do not hard-wrap
  Markdown prose. Appending to an HTML field: see devops-work-item SKILL.md *Markdown for
  rich-text fields* (interim: convert the existing content yourself and overwrite). A
  `--description-file` (`create`, `task`) still lands as HTML: write it in Markdown and follow the
  command with `update <thatId> --field description --file <same> --format markdown --mode overwrite`.
- Bug creation needs `Microsoft.VSTS.Build.FoundIn`; PBI creation needs `Custom.Owner`. Bug
  content goes in `repro-steps`, not the description.

## The queue tags, and trusting the query

- **The queue tag vocabulary is `cocoder-*`, not `claude-*`** (renamed on the board, in
  `config.json` and in the skills on 2026-08-26 ~20:50, mid-run). **Read the tag names from
  `config.json`'s `tags` block; never hardcode the prefix** — a projection filtering the old prefix
  reports every card as untriaged, which is indistinguishable from a real empty queue.
- **Query rows keep `title`, `tags`, `state` etc. at the row's TOP level, and `tags` is an array** —
  `fields` holds only the extra `--fields` you asked for. A projection reading
  `fields["System.Tags"]` gets `undefined` and every card looks untriaged (batch 12, 2026-08-25 —
  board tags had to be reverted).
- **CONFIRMED 2026-08-26: the saved query's `tags` array is STALE and must never be trusted to
  decide whether a card is triaged.** Proven by direct comparison — `query` returned 12 rows
  carrying no `cocoder-*` tag, but `az boards work-item show` proved 8 of them tagged (7
  `cocoder-other-dev`, 1 `cocoder-questions`); only 4 were genuinely untagged. Acting on the query
  alone would have re-triaged 8 settled cards, 7 deliberately routed to another developer — the same
  class of incident as batch 12, so this is now twice.
  **Rule: before treating any card as untriaged, verify its tags with a direct read —
  `devops-link get <id>` reports fresh top-level `state`, `assignedTo`, `areaPath` and `tags`
  from its own GET** (the 2026-08-26 proof used `az boards work-item show`, which reads the same
  API). A dozen direct reads cost far less than one bad batch.
  It cuts the other way too — a card can be missing from the query entirely (18987/18430/18995,
  2026-08-25) — so the answered-questions fallback (step 2b) lists question cards by tag WIQL and never from
  the saved query, and the inbox (step 2a) does not use the query at all. Cause not established;
  the tag values on the cards are correct, so never "fix" this by re-tagging.
- **`@Me` in WIQL resolves to the PAT's identity - Copilot Coding** (verified 2026-09-07), which
  is what lets `devops-link inbox` name no account. Its `[System.ChangedBy] <> @Me` clause is
  what keeps the bot's own task transitions out of its own inbox: a person's assignment makes
  them the last changer, the bot's pick-up to In Progress makes the bot the last changer again.
- **The saved query structurally hides every card that comes back to the loop.** It is a
  "do not have matching links" query over children not in Removed/Done/To Do, so a card with an
  open `Queries -` or `Coding - Review Changes -` task (Ready to Start) is excluded, and a
  sent-back card is In Progress and assigned as well. Found 2026-09-07 on 18995/20266/20467 and
  on 16 of 26 open question cards; the inbox exists because of it. Do not widen the query.

## More command traps

- **Write `Custom.CodingVersion` BEFORE `state --state "In Progress"`.** A board rule makes it
  required on that transition, so on an unversioned card `state` fails 400 `TF401320 ... Required,
  HasValues, AllowsOldValue, InvalidEmpty` — which surfaces as a bare exit 1 with an empty file when
  stdout is redirected, and reads like a transient. Write the placeholder
  (`Next Release After Tested OK`, `--mode overwrite`) to an **empty** field first, then
  transition; a non-empty value - the placeholder included - is never overwritten.
- **Repeated `--field` flags do NOT accumulate — the last one silently wins**, earlier ones dropped
  with no error. Pass several as ONE semicolon-separated argument:
  `--field "Custom.Owner=x@y.com;Microsoft.VSTS.Build.FoundIn=1117"`. Always `--dry-run` a
  multi-field create and check every field is echoed back.
- `devops-link get <id>` reports `state`, `assignedTo`, `areaPath`, `iterationPath` and `tags` at
  the top level, fresh from its own GET, and `--fields <refNames>` returns any further fields under
  `fields` (identities flattened to displayName/uniqueName, absent fields explicit `null`). No
  `az boards work-item show` needed.
- `devops-link get` has no `description` property: the Description (and the other rich fields) arrive inside `markdown`, as CARD-DATA blocks. Reading `.description` returns empty and makes a written brief look blank (23112/23113, 2026-10-23) - always read `.markdown`.
- `devops-link task` returns the new task's id as `id` (not `taskId`); an empty `<id>` makes `assign` act on the session card instead - it reassigned 22271 itself on 2026-10-23. Always pass the id explicitly.
- Clear an assignee with `devops-link assign <id> --clear`; set one with `--to <email>`. Both are
  idempotent and attribute to the bot. (`az devops invoke ... --http-method PATCH` fails with a
  knack `'type'` traceback, and `update --value ""` is refused by the server — this command is the
  one safe way.)
- Inline `node -e` from PowerShell breaks on `<` and on escaped quotes. Put any non-trivial
  projection in a `.js` file and pass the JSON path as an argument. A PowerShell *parse* error means
  NOTHING in that command ran — including the redirect you expected to have happened.
- **`apply` takes a manifest path, NOT a card id** — `devops-link apply <manifest.json>`, where the
  manifest is `{"writes":[{"id":N,"field":…,"mode":"append","format":"markdown","heading":…,"file":…}]}`
  (`"mode":"overwrite"` and no `heading` for Internal Release Notes, Notes for Testing and the
  Test Script - `apply` refuses a Test Script entry in any other mode, or one failing `notes check-tests`).
  `notes path` writes only the eight draft files; no manifest is generated, so write one yourself.
- **The `release-notes` alias means INTERNAL release notes**, not Draft Release Notes — both
  `release-notes` and `internal-release-notes` resolve to `Custom.InternalReleaseNotesandLifecycle`,
  so a manifest using both silently appends two drafts to one field and leaves Draft Release Notes
  empty. Address the four manifest note fields by refName: `Custom.CodingNotes` (append),
  `Custom.InternalReleaseNotesandLifecycle`, `Custom.NotesforTesting` and `Custom.TestScript`
  (overwrite, every round - each is a full current account, not a log). `Custom.DraftReleaseNotes`
  is **not** written through a manifest at all (since 2026-10-07): hand-back writes it with
  `update --field draft-release-notes --format markdown --mode overwrite` and no heading, only when the
  field is empty - `apply`'s dated heading is what left 50 of 147 audited drafts with a date or run
  label the lead had to delete. `--dry-run` echoes the resolved refName per entry — check for a
  repeat before writing.
- **`schema commit` PUSHES straight to the shared schema release branch** — after it, that commit is
  the tip of `origin/releases/NNNN`, not a local commit awaiting a PR (verified 2026-08-25: step 6264
  landed as the tip of `origin/releases/1117`). That is how the number is reserved globally, so it is
  correct rather than a bug, but it means an unattended run writes to a release branch outside the PR
  flow — say so in the PR and the run report. The schema worktree is left on a DETACHED HEAD, so
  check `git ls-remote origin refs/heads/releases/NNNN` for the truth.
- Full schema sequence: `schema worktree --branch <b>` → author there → `schema commit --branch <b>
  --message "…"` → onto the feature branch with `schema sync --branch <b> --base <b>` (a
  placeholder card, based on the schema branch: one merge, no pick) or `schema pick --branch <b>
  --sha <sha>` (an explicit-version card).
- **`schema commit`'s allow-list misses enums outside an `Enums/` folder** - e.g.
  `Libraries/NCompassLib/Marketplaces/Models/ncIntegrationType.vb` is refused (21009, 2026-10-06). The list is
  `schema.allowed` in `~/.devops-link/config.json`; changing it is the user's call, so park the card and ask.
  User's answer (21009): move the enum file into the project's `Enums/` folder on the schema branch. That
  rename also changes the old-style `.vbproj`'s `Compile Include`, which `schema commit` refuses, so push
  the move as a plain git commit (1868739441), then reserve the value with `schema commit` and pick both.
- **`schema commit` refuses a step that makes more than one change** (exit 2, `blocked:
  "multi-change-step"`, with the step, statement and rule in the JSON). Two columns in one
  `ALTER TABLE ... ADD`, an `AddColumn` plus a backfill `UPDATE`, two INSERTs — each is one step
  apiece. A `CREATE TABLE` or `INSERT` naming many columns is one change. There is no override
  flag; split the step, advance `lngDatabaseSchemaVersion` by the number of steps, and re-run.
  Run `schema commit --dry-run` first: it makes the same check and pushes nothing.
- **A created PBI comes back with `Custom.Billing` = "No charge" even when the create never sent it**
  (20013, 2026-08-25). That is the value the billing gate reads as commercially agreed, so a card
  this tooling raises looks pre-approved when nobody approved it. Say so on the card when raising
  one, and never treat "No charge" on a freshly raised card as a person's decision.
- **`devops-link estimate` silently ignores unrecognised flags and still exits 0.** The real names are
  `--review-mins`, `--test-mins`, `--token-load`; `--review`, `--code-review` and `--code-review-mins`
  are all dropped without a word. `--dry-run` first and check the `written` array names every field
  you passed. With no id it reads the SESSION current card, not an error - pass the id explicitly.
- **Integer estimate fields cannot go through `update`** - it refuses them ("update merge is built
  for rich text"). Only `estimate` writes them.
- **`devops-link state` is type-aware**: a Task id validates against the Task vocabulary (To Do,
  Ready to Start, In Progress, Done, Removed), a card against the card one — no more
  `az boards work-item update` for task transitions. Reopening a finished item still needs
  `--reopen`, and a Queries task can never be closed through it (Done is the asker's signal).
- **`devops-link task queries` assigns the bot** when the parent card has no Assigned To. Set the
  card assignee BEFORE creating its tasks, or fix both afterwards.
- `devops-link create --sibling <id>` inherits area and iteration automatically, and writes
  `Custom.CodingVersion` as a proper String even though `--dry-run` echoes it unquoted. Give a
  sibling the placeholder `Next Release After Tested OK`, never a copy of the parent's release:
  its release is chosen at its own Merge task.
- `--sibling <id>` is the right link for work split off a card: Related, not child, inheriting area
  and iteration. Leave `CopilotAuto` off it so it never enters the queue.

## State-folder formats

- **`usage-log.jsonl` has TWO timestamp field names**: triage entries use `ts`, work-item entries use
  `timestamp`. A budget projection reading only one silently drops the other's rows and reports a
  window as cheaper than it was (2026-08-26: weekly read 18.2% instead of 22.4%). Read
  `o.ts || o.timestamp` and assert the unparsed count is zero.
- **Azure DevOps returns `System.ChangedDate` (and comment `createdDate`) in UTC**, while this machine
  runs local time — BST in summer, so ADO reads an hour behind `Get-Date`. Step 2b's
  answered-questions fallback compares `changedDate` against `lastSeenChangedDate`: **compare UTC to
  UTC**, or every card looks an hour stale and a reply that arrived in the last hour is missed. It
  also makes a write you just made look as though it predates itself — that is the clock, not a
  failed write.
- **`devops-link create --repro-steps-file` is silently ignored** — the Bug is created (exit 0, no
  warning) with `Microsoft.VSTS.TCM.ReproSteps` empty, and `--dry-run` does not echo repro steps so it
  gives no hint. Create the Bug, then `update <id> --field Microsoft.VSTS.TCM.ReproSteps --file <x>.md
  --format markdown --mode overwrite`, and check the char count came back non-zero (20513, 2026-09-03).
- **`done-check --since` takes a DATE, not a timestamp.** A full ISO value fails 400 "You cannot supply
  a time with the date when running a query using date precision"; the error goes to stderr, so the
  redirected stdout file is left EMPTY and a projection dies with "Unexpected end of JSON input",
  which reads like a parse bug rather than a rejected argument.
- **The already-fixed check cannot rely on commit messages.** Card 1255 was fixed by
  `7397956688`, whose message names no work item id at all, so `git log --grep=<cardId>` found nothing
  and the card read as workable. Catch it by locating the code first and running `git log -L
  <start>,<end>:<file>` on the lines the card is about — cheap, and it names the commit and date.
  Worth doing routinely for old low-numbered cards with crisp acceptance criteria.

## ncSettingID allocation — CONFIRMED broken, 2026-09-03

- **Setting IDs are allocated from the tip of whichever branch a card is based on, and unmerged
  feature branches are invisible to each other**, so two cards routinely claim the same value. Verified
  live collisions: **2200** and **2201** (card 20035, unmerged) already merged to `releases/1118` by
  card 20261; **2202** claimed by both 19994 and 20034, both unmerged.
- A duplicate value **resolves silently to the wrong member at runtime** — it does not fail to
  compile. A textual merge conflict is the lucky outcome.
- **The nominated `runSchemaBranch` does not fix this on its own.** On 2026-09-03 `releases/1117`
  topped out at 2199 while `releases/1118` reached 2201, so "the next free number on the schema
  branch" was already taken elsewhere.
- **Before reserving a setting ID, check every live release branch AND every `origin/feature/*`
  branch**, e.g. `git show <ref>:Libraries/NCompassLib/Enums/SettingEnums.vb | grep -oE "= *2[0-9]{3}"`.
  Take the max across all of them and go one above.
- **FIXED 2026-09-04 (DevOps-Link `b2f552f`):** `devops-link schema next --enum <path> --branch <b>` now
  fetches origin and reads the file from EVERY remote branch in one `git cat-file --batch`, reporting
  `nextValue` (highest + 1), `nextValueBelow` (lowest - 1, for `ncSettingType`), which branches hold each
  frontier, and what the schema branch alone holds. `--enum-name <Enum>` restricts it to one block.
  Before the fix it read the schema branch only and answered 2200 three times. The `schema commit`
  allowed-list glob (`**/` matched one directory level) is fixed in the same commit, so
  `SettingEnums.vb` can be reserved on the schema branch. **Since 2026-09-14 the reservation is the
  rule, not an option**: every enum member (`ncSettingID`, `ncSettingType`, `ncFunctionCode` - its
  file, `SecurityManagementFunctions.vb`, is on the allowed list from the same date) is committed to
  the schema branch with its value the moment it is allocated, and only what the ID is *for* stays
  on the feature branch. The sweep is the safety net for branches that predate the rule (5335-5337
  sat on three feature branches on 2026-09-14 with every release branch at 5334).
- `schema sync` refuses while the worktree has **any untracked file**, not just modified ones - a stray file stops it dead (19999, 2026-10-23); clear it or ask, never skip the sync on a card that reserves an ID.
- **`schema sync --branch <schema> --base <base>` first, always** (2026-09-14): it merges the
  schema branch into the feature branch. On a placeholder card `--base` *is* the schema branch and
  that single merge is the whole delivery of the reservation - no `schema pick`. On an
  explicit-version card `--base` is the release and the merge is what lets the later `schema pick`
  apply cleanly: PR 3445 (card 17467) skipped it and its branch holds step 6296 with no 6292-6295 -
  the pick conflicted and was resolved by hand, which is exactly what `pick` refusing to resolve
  conflicts was meant to prevent. Exit 2 (conflict, or a schema branch that is a later release
  than an explicit-version card's) is a hand-off to a `merge-schema` task, never a merge to
  attempt by hand.
- **It is every shared numeric pool, not just `ncSettingID`.** Card 20034 also claimed
  `ncSettingType = -71`, the same value as card 20100. Scan the whole file, both signs, across all refs:
  `for r in $(git for-each-ref --format="%(refname:short)" refs/remotes/origin/ | grep -E "^origin/(releases/|feature/)"); do git show "$r:Libraries/NCompassLib/Enums/SettingEnums.vb"; done | grep -oE "= *-?[0-9]+"`
  and check `ncFunctionCode` in `SecurityManagementFunctions.vb` the same way.
- **Resolved 2026-09-04:** 20035 -> 2209/2210, 19994 -> 2211, 20034 -> 2212 and `ncSettingType -72`;
  then, at the owner's request, 5954 -> 2213, 19860 -> 2214/2215, 20100 -> 2216 (its 2202/2203/-71 stay).
  Rule applied: a merged claimant always wins; otherwise the OLDER claimant keeps the number. Every
  value 2200-2216 now has exactly one member across all remote refs. Next free `ncSettingID`: 2217.
  Card 20100 also carries the numbers in the WebUI (`ProjectConfigCodes` in `config-codes.ts`) - grep
  the whole branch for the literal number, not just the enum file.

- `devops-link schema commit` takes `--message`; `-m` is refused even though its help text shows it (2026-09-24, #21290).

## NCM, WAS and Sync Tool cards route to the NCompass session (user decisions 2026-09-24 and 2026-10-10)

`~\.devops-link\config.json` lists `NCompass Advanced Retail\NCM`, `\WAS` and `\Sync Tool` as `additionalAreas` of the NCompass repo, so `card` routes them `current-repo` from `C:\Work\nc-agent`. The other repos have their own entries with an **empty area** (`NCM` = `/NCompass%20Mobile/_git/`, `WAS` = `/NCompass%20WaS/_git/`, `Sync Tool` = `/Magento%20Sync%20Tool/_git/` with its `releases/51.` prefix, `51.` version prefix and keywords) so `release`/`cut`/`pr create`/`pr inbox` work from their worktrees `C:\Work\nc-agent-ncm`, `C:\Work\nc-agent-was` and `C:\Work\st-agent`. Run `card`/`route` from the NCompass worktree only: from the Sync Tool worktree a Sync Tool card reads `other-repo`, because the area now belongs to the NCompass entry. The separate Sync Tool session (`source\Magento Sync Tool`) is retired. Backups of the previous configs: `config.json.bak-2026-09-24`, `config.json.bak-2026-10-10`.

- **Rasterise a generated PDF to PNG** with Windows.Data.Pdf under Windows PowerShell 5.1: `ncompass-backlog\work\21167\render-pdf-page.ps1`. Headless Edge silently fails (2026-10-07, #21167).
- **Read frames from a video attachment** with `ncompass-backlog\work\23097\grab-video-frames.ps1` (Windows.Media, Windows PowerShell 5.1, `-SecondsCsv "0,3,6"`); there is no ffmpeg here (2026-11-02, #23097).
- **A Done Merge Schema task is invisible to the inbox and the 2b fallback** - the inbox lists Ready to Start only, and closing a child task does not bump the parent's changedDate. `tick\tick.ps1` now queries Done merge-schema tasks whose parent still carries cocoder-questions (`MSDONE ACT>>>`); `QMOVED ACT>>>` ids are cards that changed and must be read, never reported as 'no change' (21742 sat 6-7 Oct, #21742).
- **`devops-link link <id> <otherId>` without `--related` links the WRONG card** (it ignored 19903 and linked 21650, exit 0). Always `link <id> --related <ids>`; check with `related <id>` (2026-10-07, #21742).
- **`devops-link create` keeps only the LAST `--field`** (2026-10-09): a Bug needs Found In (build tag like `1120PR36`) and Owner together, so create it by REST POST `_apis/wit/workitems/$Bug` with the bot PAT and every field in one patch.

- **`task code-review|test --state X` reuses an OPEN task of that kind and moves its state** (ignoring `--description`). On a fix round where the reviewer has not finished (review still Ready to Start / In Progress), list the tasks first and comment the round on the open review instead of calling `task code-review`; it moved 22457 and 19933 on 2026-10-16.

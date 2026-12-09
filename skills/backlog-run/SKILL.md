---
name: backlog-run
description: Work through the triaged NCompass DevOps backlog unattended - pick the next cocoder-ready card, implement it on its own feature branch in the agent worktree, build and test, write the four note fields and the Test Script, push and open a draft PR, then hand the card back via the cocoder-review tag. Use when the user runs /backlog-run, alone or via /loop for continuous unattended operation, or /backlog-run #<id> to put one named card through the same pipeline. /backlog-run questions runs the testers' questions fast lane instead, in its own session - a watcher script waits at no token cost and Paul wakes only to answer a question.
---

# Backlog worker loop

Processes `cocoder-ready-*` cards one at a time. Designed to run inside `/loop` (dynamic
self-pacing) for 24/7 operation; a bare `/backlog-run` does exactly one tick, and
`/backlog-run 3` runs three ticks back to back then stops — the count is cards actually
**worked**, inbox items included (a skip for wrong repo, billing or missing branch does not consume it; pacing and
budget guards still apply between ticks). A counted run ends by reporting `processed` and how
many eligible cards remain, so a capped run never reads as an exhausted queue. `/backlog-run
#19468` works **one named card** instead of picking from the queue — see *Working one named
card* below. Builds on the `devops-work-item` skill (CLI usage, note fields, write modes) and
the `backlog-triage` skill's tag vocabulary — read the `devops-work-item` skill if not already
loaded; from `backlog-triage` only the tag table matters here, so do not load its triage
procedure for a run tick **unless** step 3's empty-queue auto-triage fires, which is the one
moment a run tick loads it.

**Agents doing a fix round or single-card build read [references/agent-brief.md](references/agent-brief.md), not this file.**

**Three channels feed a tick.** The saved query brings *new* work (steps 2 and 3). The **Cocoder
inbox** - any Task a person has assigned to *Copilot Coding* in *Ready to Start* - brings work
*back*: a tester's question from the Test Tools runner (served first), a reviewer's changes, a
tester's defect, an answer to the loop's own questions, a request for a Test Script, or a
hand-written brief (step 2a). **Review comments on a PR wait for the reviewer's
`Coding - Review Comments` task** (team process, 9 Dec 2026) and then arrive through the same
inbox; overnight, threads left with no task get one nudge (step 2c). The inbox is read before the
saved query on every tick and drained back to back, because a person is waiting on each item; the
pacing interval applies only between new-work items.

**Testers' questions from Test Tools 1.24 are not a tick's work.** They arrive as comments on a
card's one `Questions - <card title>` task, tagged `paul-questions`, and are answered by the
*Tester questions fast lane* below, in a session of their own - a tick can be coding one card for an
hour, and a tester mid-round cannot wait for it. A tick never takes, closes, reassigns or codes from
a `paul-questions` task; the inbox and the step 0 query exclude them.

Environment quirks (PATH prefix, `DEVOPS_LINK_PAT`, output redirection, session clobber risk)
live in [references/env.md](references/env.md); MSBuild/vstest mechanics in
[references/build-test.md](references/build-test.md); the WebUI's two communication routes in
[references/webui.md](references/webui.md); the **run log** page Rupert reads instead of scrolling
the session - what to write there and when - in [references/run-log.md](references/run-log.md). Read
env.md and run-log.md at run start; hand build-test.md to the implementation subagent, and webui.md as
well when the card is an Anywhere one (step 3b).

State/config: `~\.claude\ncompass-backlog\` (see `config.json` there). Per-machine values -
worktree path, mainRepo path, budgets - live in that config, never in this skill, so the skill
itself stays portable across machines. If the folder or `config.json` does not exist on this
machine, stop and ask the user to set it up rather than inventing paths.

**This loop needs a permission mode that auto-accepts its writes** (`tag`, `state`, `task`,
`update`, `apply`, `comment`, `create`, `pr reply`, pushes and PR creation are all off the
allowlist by design; `pr inbox` is on it, being read-only). In any other mode a tick stalls ~20 prompts per card; say so at run start rather than
silently stalling.

**Never read `backlog.json` whole.** It is >100KB of cache; read it with targeted projections
(a `node -e` or PowerShell one-liner extracting just the fields needed — queue candidates, the
item being worked, run settings) and write it back surgically. The same rule `backlog-triage`
mandates for `query-latest.json` applies here, for the same reasons: context cost and EPIPE.

**Every tick must survive a context compaction or crash.** All state needed to resume — selected
card, branch, base branch, schema step, phase reached — is written to `items\<id>.md` /
`backlog.json` *before* the step that uses it, and a tick starts by reading state from disk, never
by trusting conversation memory. A post-compaction tick and a post-crash tick are the same code
path: step 0 below.

## Working one named card (`/backlog-run #<id>`)

`/backlog-run #19468` puts **one named card** through the same pipeline — same worktree, same
gates, same subagent, same draft PR, same four child tasks — instead of picking from the queue.
Everything below still applies except the queue machinery, and the differences are collected here
rather than forked into every step.

**Argument forms.** `#<id>`, or a bare number of 1000 or more, is a **card id**; a bare number
below 1000 is a **tick count** (`/backlog-run 3`). Work item ids here are five digits and tick
counts are single digits, so the two do not collide in practice — but `#` is the unambiguous
spelling and is the one to use when it matters. The word `questions` is neither: it starts the
*Tester questions fast lane* below, and nothing else in this skill runs.

**The card needs no tags.** It does not have to carry `CopilotAuto`, it does not have to be in the
saved query, and it does not have to have been triaged. That is much of the point of this path:
the saved query's stale `tags` array (references/env.md) cannot make a named card unpickable, and
a card nobody has triaged can still be worked when a person has decided it should be.

What changes:

- **Steps 2, 2a, 2b, 2c and 3 do not run.** No inbox, no pull request inbox, no reconcile, no pick order, no estimates, no `cocoder-priority`,
  and **never** step 3's empty-queue auto-triage — a single-card run triages nothing.
- **Step 0's recovery is scoped to this card.** Another card left `cocoder-in-progress` by an
  earlier run is not this run's business: say so in one line and leave it alone.
- **The card's Coding Version comes from the step 3b `card` output**, not `query-latest.json` —
  there is no query in this path.
- **Every gate reports and stops.** There is no next card to move to, so a wrong-repo, unsure-route,
  open-queries, blocked-billing or missing-release-branch verdict ends the run with a plain account
  of which gate said no and what the user can do about it. Comment and tag exactly where the queue
  path does (`unsure` → `cocoder-questions`; wrong repo and blocked billing are still neither
  tagged nor commented), then stop rather than churn.
- **Step 1's guards ask rather than defer.** A budget pause, or a `tokenLoad` that does not fit the
  headroom remaining, is reported *with the numbers* and put to the user with `AskUserQuestion`:
  proceed anyway, or stop. A person asking for one specific card now may overrule the pacing
  governor; an unattended loop may not.
- **Step 7 ends the run.** One report — outcome, PR link, tokens — and no `/loop` wakeup. Write
  `backlog.json`, `items\<id>.md` and the run-log entry as usual; regenerate the dashboard only if
  `dashboardEveryNItems` trips.

Everything else is deliberately unchanged: 3b's gates, 3c's already-fixed check, the worktree
branch rules, the bounded build fixing, `apply` with its four-write manifest, the draft PR, the five child
tasks, the PBI KB check and step 6's degrade path all behave exactly as in a queue tick. So does
the **fix round** (3b): a card `/wi` hands off with an open send-back task is worked on its
existing branch and PR, and hands back the same way: its Coding task `Done` on the bot, a fresh
Code Review task `Ready to Start` on the developer, a fresh Test task, and the Merge task reused.

**The run-start question still applies**, below, and for the same reason — naming a card is not a
licence to guess the schema branch. A hand-off from `/wi` step 2f has already settled with the
user whether the card is a **placeholder card** (`pending`: based on the schema branch) or carries
an explicit release (already written to the card): take that as read and resolve the base from the
card's field as *Base branch per card* says. The schema branch is still asked — it is the base of a
placeholder card as well as the home of every reservation.

## Tester questions fast lane (`/backlog-run questions`)

A tester using NCompass Test Tools 1.24's guided runner asks Paul a question as a comment on the
card's one `Questions - <card title>` task (tagged `paul-questions`, In Progress on Copilot Coding):
`**Q7 · T4.3** - <question>`, answered by the bot's comment `**Q7 answer:** ...`. The protocol, the
watcher, the in-flight file and the answering agents' brief are in
[references/questions-fastlane.md](references/questions-fastlane.md) - read it once at the start of
the session.

**Start it in a session of its own**, never the main loop's: `/backlog-run questions`, in a
permission mode that accepts writes (the agents write the Test Script and post comments). No
schema-branch question, no usage guard, no queue - nothing in the rest of this skill runs.

**Waiting costs nothing.** A plain script, `paul-questions-watch.ps1` in the state folder, polls
`devops-link questions --json` every 20 seconds and exits only when there is a question (or after 8
hours). The session starts it with the Bash tool's `run_in_background` and ends its turn; the
harness wakes the session when the script exits. No cron, no `/loop`, no model turn while idle.

1. **Arm.** `pwsh -NoProfile -File "<state>/paul-questions-watch.ps1" -Takeover` with
   `run_in_background: true`, then end the turn. `-Takeover` only here, never on a re-arm.
2. **Woken with exit 0** (one JSON line: tasks, each with its waiting questions). The watcher has
   already recorded them in `paul-questions-inflight.json`, so first **re-arm at once** (the same
   command without `-Takeover`), so a question asked meanwhile is caught. Then start **one answering
   agent per questions task, all in one message**, in the background, `model: opus`, each with the
   brief's prompt and its task's entry - a card's questions go to one agent, so only one agent
   ever writes a card's Test Script. End the turn.
3. **An agent finishes.** Release its questions:
   `pwsh -NoProfile -File "<state>/paul-questions-watch.ps1" -Release <taskId>:<n>,...`. Write
   **one Run Log entry per answered question** - kind `inbox`, `doc_id`
   `<yyyyMMdd-HHmm>-<cardId>-q<n>`, `outcome` "Answered Q<n> (T4.3) for <tester>: <reworded the
   step | added a tip | product fault, asked to fail it | could not answer, asked to block it>",
   `tokens` the agent's total - and end the turn. An agent that posted nothing is **not** released:
   its claim lapses after 15 minutes and the watcher hands the question over again; write an
   `error` entry. The second failure on one question gets a short answer posted by the session
   itself (`paul-questions-tools.ps1 post`), saying Paul could not answer it and to mark the step
   Blocked, so the tester is never left waiting.
4. **Woken with exit 3** (8 quiet hours): re-arm and end the turn. **Exit 4**: another session's
   watcher owns the lane - do not re-arm; say so and stop. **Any other exit**: re-arm once; if that
   one also fails within two minutes, report the log's last lines and stop rather than loop.

**Nothing else is written**: no Run Log status, no Cocoder Now page, no Paul Board, no
`backlog.json`, no `items\` file - only the one Run Log entry per answered question. The agents
never change the questions task's state or assignee, and never code: a product fault is answered
"please mark it Fail", and the fix comes as the Failed Testing round. A `paul-questions` task under
a `cocoder-skip` card (the trial's scratch card 23393) is still answered - answering is not coding.

An idle hour costs nothing but the re-arm after each 8-hour exit - one short turn. The main loop
keeps serving old-style `Question - T4.3: ...` Tasks (step 2a) until none remain open.

## Tier — single-card runs only

The subagent model comes from the card's `cocoder-ready-opus` / `cocoder-ready-fable` tag, and a
named card may carry neither. **Once the step 3b `card` output has been read and its gates have
passed, ask the user which tier to use** with `AskUserQuestion`, before spawning the subagent at
step 4. Record the answer in `items\<id>.md` with the rest of the recovery state, so a resumed
tick does not ask twice.

Never default one silently. The tiers spend from *different* budgets — fable-tier work is charged
to `fableTokenBudget`, which at the measured mix is the binding constraint — so guessing the tier
picks which limit the run depletes, which is a decision with a cost.

Ask only when no ready tag is present. A card carrying one is already answered, and a question with
one possible answer is noise.

## Run start: confirm the schema branch

Once per run - when `/backlog-run` (or `/loop /backlog-run`, or `/backlog-run #<id>`) is
invoked, before the first item, single-card runs included: ask which branch schema and enum
changes go to, and store it as `runSchemaBranch` in `backlog.json`. It is also the **base branch
of every placeholder card** (below), so **never guess it**: it cannot be derived from any card's
Coding Version, and an explicit-version card's release is not derived from it either. `11.17`,
`1117` and `releases/1117` are all accepted. If it is unset when a card needs it - a placeholder
card, or a schema change - leave that card queued with a note and move on rather than inventing a
branch. There is no "default Coding Version" question any more: an unversioned card gets the
placeholder, never a run default. Mid-run, the release runbook (step 0b) moves it to `releases/<N+1>`
when `releases/<N>` is released; that is the only change made without asking, so read `runSchemaBranch`
fresh each tick rather than from memory.

**Also at run start (main loop only, not `questions` or a single card): remind Rupert about the
questions lane.** Read `~\.claude\ncompass-backlog\paul-questions-watch.pid`; if it is missing or
the process it names is not running (`Get-Process -Id <pid>`), tell him in one line: "The testers'
questions lane is not running - open a second session and type `/backlog-run questions`." Never
start it from this session: it needs its own session so a long card cannot delay an answer
(Rupert, 2 Nov 2026). Also re-arm any missing scheduled job from
`~\.claude\ncompass-backlog\session-crons.md`, and say which.

## Base branch per card

The base branch comes from the card's Coding Version field (`config.codingVersionField`,
i.e. `Custom.CodingVersion`), never from a fixed config value and **never `master`**
(stale since 2022). Read it from `query-latest.json` — the saved query already fetched it; do not
re-fetch the card for it; in a single-card run there is no query, so read it from the step 3b
`card` output, which also reports `codingVersionPending: true` for the placeholder (an **empty**
field reads `codingVersion: null, codingVersionPending: false` and takes the same first arm).
Three arms, and the value decides which:

1. **Empty, or the placeholder `Next Release After Tested OK`** → a **placeholder card**. Its base
   is the schema branch: `runSchemaBranch` in NCompass, and in an app repo the branch for the same
   release number (NCompass `releases/1119` → NCM/WAS `releases/1119`, Sync Tool
   `releases/51.11.19`). `devops-link release "Next Release After Tested OK" --schema-branch
   <runSchemaBranch>`, run **from the worktree**, exits 0 with `pending: true` and the mapped
   `branch`; without `--schema-branch` it exits 2 `cutReason: "pending-version"`, which is a
   missing argument, not a missing branch; with it, exit 2 `cutReason: "pending-branch-missing"`
   means the mapped app-repo branch is not on origin (park with a question, below). The PR
   targets that same branch, and the real release
   is chosen when the Merge task is completed (step 5a) - never here. **Write the placeholder to
   the card only when the field was empty**: `devops-link update <id> --field Custom.CodingVersion
   --value "Next Release After Tested OK" --mode overwrite` (string field - append would corrupt
   it), before `state --state "In Progress"` (references/env.md). **Never overwrite a non-empty
   value**, the placeholder itself included. If the mapped app-repo branch is not on origin,
   **never cut it unattended**: comment on the card naming the missing branch, tag
   `cocoder-questions`, record it, and skip (a single-card run reports and stops).
2. **A numeric version** (`11.17`) → resolve with `devops-link release <version>`, run **from the
   worktree** so it resolves for the repo this run is working: NCompass `11.17` →
   `releases/1117`; Sync Tool `11.17` → `releases/51.11.17`. Both spellings work, which matters
   because most Sync Tool cards carry the NCompass number. **Anywhere cards resolve as NCompass**
   — the WebUI ships in the NCompass repo on the NCompass release branches, so there is no third
   mapping to remember. Today's flow, unchanged: points 4 and 5 below are this arm's.
3. **Anything else** (`TBC`, `n/a`, `11.20-11.21`, free text) → neither a version nor the
   placeholder, and **never defaulted**: comment on the card quoting the value and asking for a
   release or for the field to be cleared, tag `cocoder-questions`, record it, and skip without
   writing anything to the field. In a single-card run, report it and stop.
4. **Resolve each version once per run, not once per card.** Cache the mapping as
   `runReleaseBranches` in `backlog.json` (`{"11.17": "releases/1117", ...}`) and reuse it;
   versions repeat across a queue and the branch does not move mid-run.
5. **Validate on first resolution**: `devops-link release` exits 2 when the branch is not on
   origin, which is a real case - a release is not always cut in both repos at the same time.
   What happens next is in that output's `cuttable`:

   - **`cuttable: true`** - the version is the immediate successor of `cutFrom`, so run
     `devops-link cut <version>` and carry on with the branch it creates. Record the cut in
     `items\<id>.md` and the dashboard: it is a change to the repository everyone shares, not a
     detail of this card. In NCompass the cut also bumps `MajorVersion` in the same commit, so
     the new branch does not build reporting the previous release.
     **Every product's version moves to the new release in that same commit** (`releases/1121` →
     `11.21.0`) - `cut` rewrites each file in the repo's `versionFiles` (defaults in the CLI;
     `versionBumps` in its output lists what it did):

     | Repo | File | Value |
     |---|---|---|
     | NCompass | `Libraries/NCompassLib/modGlobal.vb` | `MajorVersion = 1121` |
     | NCompass (Anywhere) | `NCompass.WebUI/ncompass.webui/capacitor.config.json` | `"version": "11.21.0"` |
     | NCM (`ncompass.mobile11`) | `config.xml` | `<widget ... version="11.21.0">` |
     | WAS (`ncompass.was2`) | `config.xml` | `<widget ... version="11.21.0">` |

     `cut` does **not** touch `ReleaseStage`: a branch cut from a released one comes out at `R`,
     so check it and put it back to `"PR"` (NCompass `BuildNumber Nothing` too) before any work
     lands on it - step 0b does this itself for the cuts it makes.
     Each file must already carry the base release's version (`11.20.x`); anything else stops the
     cut with nothing pushed, and that is a report to the user, never a hand edit round it. Run
     `cut --dry-run` first when a repo is cut for the first time. **Cutting is allowed** (user,
     2026-09-24) - but cut an NCM or WAS release only when a card actually needs it.
   - **`cuttable: false`** - a gap ahead of the newest release, or an older release whose branch
     is gone. **Never cut it.** Report it as an issue - comment on the card quoting `error`,
     naming the version and the missing branch, tag `cocoder-questions`, record it in
     `items\<id>.md` and the dashboard - and skip the card without working on it (and without
     writing any version to it). In a single-card run there is nothing to skip to: comment, tag
     and record exactly the same, then report it and stop.

   `cut` is the one write in this run that is not to a work item or a feature branch, so it is
   worth being plain in the account of what happened: which branch was created, from what, and
   that the version constant moved with it.

The resolved branch is `<releasesBranch>` everywhere below - the fetch/checkout base, `notes
stamp --base`, `schema sync --base` and the PR `--target` - whichever arm produced it. Record it
in `items\<id>.md` with whether the card is a placeholder card, so every later step reads the
decision rather than re-deriving it.

## Tick procedure

### 0. Recover stale state (every tick, before anything else)

A previous tick may have died mid-card — crash, context exhaustion, `/loop` restart. Two checks,
both from disk and the server, never from conversation memory:

- **A card tagged `cocoder-in-progress` that this tick is not working** (visible in
  `query-latest.json` or the reconcile below): the previous attempt died. Check the worktree for
  its `feature/<id>-*` branch. If the branch has commits beyond the base recorded in
  `items\<id>.md` (the schema branch for a placeholder card), the work may be
  resumable — record what exists in `items\<id>.md` and resume from where it stopped (a pushed
  branch with no PR resumes at step 5; committed-but-unpushed resumes at hand-back; a clean
  branch restarts the card). If nothing was produced, retag to its ready tag and requeue. Either
  way the tag ends up truthful before a new card starts.
- **A task assigned to the bot and `In Progress` that this tick is not working**
  (`devops-link query --wiql "select [System.Id] from WorkItems where [System.WorkItemType] = 'Task' and [System.AssignedTo] = @Me and [System.State] = 'In Progress' and [System.Tags] not contains 'paul-questions'"`):
  a crashed inbox pick-up. A `paul-questions` task is In Progress on the bot by design (the fast
  lane's), so it is never one. `items\<id>.md` carries the `inbox: {taskId, kind, action}` record
  written before it was taken; resume from what exists exactly as for a stale
  `cocoder-in-progress` card, and if nothing was produced simply work it now - it is still the
  tick's first item. Never move it back to `Ready to Start`: the bot would be the last changer,
  so it would not re-enter the inbox, and the person who handed it over would be waiting on
  nothing.
- **A `prComments` record in `items\*.md` with no reply posted**: a crashed pull request round.
  Re-run `devops-link pr inbox --pr <prId>` — a thread the previous tick answered is no longer
  listed, because the bot's own reply is what takes it off. Whatever is still listed is what is
  still owed, so resume from there; the record's `branch` says where.
- **Never `checkout -B` over an existing `feature/<id>-*` branch** — `-B` silently resets it and
  discards a crashed run's commits. If the branch exists, inspect it first (step 4).

### 0b. Release roll-forward (every tick, queue runs and single-card runs alike)

A release is made by a person committing `ReleaseStage = "R"` on `releases/<N>` (NCompass also sets
`BuildNumber = 0`; Sync Tool `releases/51.11.NN`). From then on every open PR into that branch
targets a closed release, and any feature branch that merges it in **builds as a release**
(Rupert, 11 Nov 2026 - it happened to 22383 after 11.19.00). Run, before step 1:

`pwsh -NoProfile -File "<state>/release-rollover.ps1"` (one JSON line; `-WhatIf` to preview).

It acts only the **first** time it sees a branch at `R` (record: `<state>\released-branches.json`;
`-Seed` on a new machine), so a hotfix PR raised against a released branch later is left alone:
1. **Next release branch.** If `releases/<N+1>` is missing it runs `devops-link cut <N+1>` from
   the released branch - allowed unattended here, Rupert's instruction - then puts it back to
   PR-stage values (`ReleaseStage "PR"`, NCompass `BuildNumber Nothing`): `cut` bumps the version
   files but copies the stage, so a branch cut from a released one would otherwise build as a
   release.
2. **Retarget** every active PR into `releases/<N>` onto `releases/<N+1>`, except a non-`feature/`
   branch named for that release (`chore/anywhere-version-1119`, `utility/pipeline-batch-trigger-1119`).
3. **Every tick**, whatever was released: any open PR whose source branch is at `R` while its
   target is at `PR` gets a bot commit putting the stage back.

Anything it did (`released`, `cut`, `retargeted`, `stageFixed`) is a Run Log `note` entry and a chat
line naming the branches and PR count. A non-empty `errors` (most often `cut` refusing a release
branch whose version files are inconsistent) is an `error` entry and a report to Rupert - never a
hand edit round it. NCM and WAS have no release stage and are not rolled forward by it.

**The release runbook (Rupert, 1 Dec 2026).** Rollover is only the first step of a release. The
watcher's `release-watch.js` checks the release branch heads every 2 minutes and wakes the session
**once per release** with `{"reason":"release","repo","branch","version","commit"}` (who pushed is not
checked). On that wake, before anything else, run:

`node "<state>/release-runbook.js" --wake '<the wake JSON line>'`

One JSON line per step, then a summary line; state in `<state>\release-runbook\<repo>-<N>\state.json`.
Every step is idempotent, a step already `done` is skipped, so **re-running resumes**. The steps:
1. **rollover** - runs `release-rollover.ps1`, then checks `releases/<N+1>` is on origin at PR-stage values.
2. **forwardMerge** `<N>` into `<N+1>` - the release commit merges *silently* (the version lines are apart),
   so the merge always forces `ReleaseStage "PR"` (NCompass `BuildNumber Nothing`) back. Built at object
   level, no worktree. `config.releaseRunbook.forwardMerge` = `"ask"` (default): it prepares the commit and
   exits 2 `awaiting-approval` - show Rupert/Joe the summary's line (commit, `git show --stat` command) and,
   **only on their OK in chat**, run it again with `--approve-forward-merge` (pushes as the bot, fast-forward
   only). `"auto"` pushes at once. A real conflict exits 2 `stopped` with the files: Joe merges by hand, then
   re-run.
3. **schemaBranch** (NCompass) - `backlog.json` `runSchemaBranch` + `runReleaseBranches` (which is also the
   Release Runway config), `~/.devops-link/config.json` `baseBranch`, and `C:\Work\nc-schema` detached at
   `origin/releases/<N+1>` under `C:\Temp\nc-schema.lock`. It only **lists** skill/brief lines and memory notes
   that still name the old schema branch, and the runway's `timelineRelease`: fix the lines and notes
   yourself; the timeline is Rupert's call.
4. **prs** - retargets (via rollover), then test-merges every active PR into `<N+1>`: Cocoder's own PRs whose
   only conflict is the version lines get `<N+1>` merged in and pushed; other own conflicts go to conflict
   agents (proactive-pr-conflict-merges); other people's are listed only.
5. **cards** - the pending-version sweep, then a list (in `cards.json`) of open cards on Coding Version
   `<N>` whose code is not in `releases/<N>`. Write nothing to them: Rupert decides move-or-hotfix.
6. **refresh** - BAW refresh (exit 1: publish the page, then `-MarkPublished`), and the files the session
   acts on: write `runlog-entry.json` with ArtifactData (`set`, its `collection`/`doc_id`/`data`), start the
   Release Runway full run with the `runway.how` line, and send `summary.md` to Rupert and Joe.

Exit 0 done, 2 stopped (approval, conflict, lock, dirty schema worktree), 1 error - report it, never hand-work
round it. **Every tick** also checks `<state>\release-runbook\*\state.json` for a `status` other than `done`
and resumes it (the watcher wakes once; the state file is what survives a crashed session).
`--dry-run --simulate` previews a release that has not happened (writes nothing to git or DevOps).

The watcher also wakes `{"reason":"release-published","label","buildId",...}` on each new successful run of
"Publish NCompass release to WebUpdate" (pipeline 49): run `node "<state>/release-runbook.js" --wake '<line>'`.
It records the publish, runs the BAW refresh and lists what is left for people (open "Update release notes"
tasks on that version, the runway timeline, the next hotfix's BuildNumber): relay it; decide none of it.

### 1. Usage guard (before any real work)

- If any harness/system limit warning has appeared, or a previous step failed with a usage
  limit error: record `pausedUntil` (the stated reset time, plus 5 minutes) in
  `backlog.json`, and in `/loop` schedule noop wakeups until past it. Never start an item
  while paused.
- Budgets from `config.json`: sum `subagent_tokens` from `usage-log.jsonl` for the rolling
  5-hour and weekly windows. At or above `pauseAtPercent` of either budget, pause until the
  window clears.
- **Pace by the config's `_pacing` governor**: project (minutes remaining to the weekly reset ÷
  `minMinutesBetweenItems`) × the observed per-item cost against the weekly budget remaining
  minus the `weeklyFloorPercent` floor; if the projection overruns, stretch the interval between
  items until it fits. Recompute the observed per-item cost from the last ~10 `usage-log.jsonl`
  entries rather than trusting a stale estimate — the whole point of the token-diet work is that
  this number falls.
- Weekly window: if `weeklyResetDay/Time` are set, spend down to the threshold and pause to
  the reset; leave headroom rather than gambling on estimates - the floor margin is the contract.
- **Both inboxes are exempt from the interval and the governor.** Their items are drained back to
  back (step 2b) because each one is a person waiting; the limit warning and
  `pauseAtPercent` above are the only things that stop a drain. The interval and the projection
  apply between *new-work* items only.

### 2a. The inbox - work handed back to Cocoder (queue runs only)

Run `devops-link inbox` from the worktree **before** the saved query, every tick. It lists the
Tasks a person has assigned to *Copilot Coding* in *Ready to Start* - **tester questions first**,
then the oldest hand-over first - each with its `kind`, its `action`, its `description` (the
brief, as text) and its `parent` card (title, type, state, tags, assignee, Coding Version), plus
`handedOverBy`/`handedOverDate` (who put it in Ready to Start on the bot, and when). A task the bot
handed to itself is never listed, so the loop cannot pick up its own tasks - but a comment the bot
adds while a person's task waits (the status job's 10-minute queue note) no longer hides it (9 Dec
2026). Nor is a `paul-questions` task: those are the fast lane's (*Tester questions fast lane*). The
`tester-question` action below is the old one-Task-per-question form from Test Tools 1.23, kept
until none remain open.

**Take the whole inbox at once, first** (front desk - *Hard rules*): steps 1 and 2 for every item,
then start each item's agent (step 3) in the background, up to the agent cap, before anything else
the tick or Rupert's conversation needs - no `minMinutesBetweenItems` gap, no governor stretch, and
before any new-work pick. An item that finishes in two or three tool calls (a one-line answer) may be
done here instead. Re-run `devops-link inbox` as each agent reports; a hand-over that arrived since
is taken the same way. A person sees In Progress within minutes and the queue note never fires.
For each item, in order:

1. **Record it before touching it**: `items\<parentId>.md` (`items\<taskId>.md` for a task with
   no parent) gets `inbox: {taskId, kind, action, handedOverBy, handedOverDate}`, so a resumed tick
   knows why it is on this card.
2. **Take it**: `devops-link task <kind> <parentId> --state "In Progress"`, or `devops-link
   state <taskId> --state "In Progress"` when the kind is null or `tester-question`, or there is no
   parent (a card can hold several open questions, so a question is always taken by its own id).
   The assignee stays the bot; the task leaves the inbox, so a crashed tick cannot take it twice.
3. **Act by `action`**:

| `action` (`kind`) | What to do |
|---|---|
| `tester-question` (`tester-question`) | *Answering a tester's question*, below. A tester is mid-round waiting on it. |
| `fix-round` (`review-changes`, `failed-testing`) | Step 3b on the parent - it reports the open send-back - then steps 4-7 as a fix round. The task description is this round's requirement; the card is background. `review-changes` includes `Coding - Review Comments - <card>` (team process, 9 Dec 2026): the reviewer has left comments on the PR, set their Code Review back to To Do, and the comments are the requirement - *Review comments round*, below. **A reopened send-back** (`devops-link state-history <taskId>` shows an earlier `Done`) is fine and expected (fewer tasks): this round's requirement is what was added after that `Done` - comments, or a changed description - plus the PR threads; the older text is history, already done. `failed-testing` is `Coding - Failed Testing - <card>`, which NCompass Test Tools raises and assigns to Copilot Coding when a guided round ends with failures, or the `Fix - <card>` that its 1.23 release raised: the same send-back. |
| `answer` (`queries`) | Step 3b on the parent: `queriesAnswer.answered` is true (`basis: "assigned-to-bot"` at the least). Record the reply - the comments it quotes, or the task description when the reply was typed there - in `items\<id>.md`, close the task (`devops-link task queries <parentId> --state Done` - the CLI allows it only when it detects the reply itself), retag `--remove cocoder-questions --add cocoder-ready-<tier>` (tier from the triage record; ask via the single-card rule when there is none), and continue at 3c as a fresh build. No reply anywhere - no comment after the task was raised and an empty or template description - → hand it back (point 4) asking for the answer as a comment on the card. |
| `build` (`coding`, `merge-schema`) | Steps 3b-7 on the parent as a named single-card run (`/backlog-run #<parentId>` semantics): the tier comes from the run default rather than a question, everything else unchanged. A `merge-schema` task means the developer has merged the schema branch into the existing feature branch (step 5d): close the task, retag `--remove cocoder-questions --add cocoder-ready-<tier>`, and build on that branch - `schema sync` runs again first and should now report nothing to merge. |
| `test-script` (`test-script`) | Step 3f on the parent: write its Test Script and shorten its Notes for Testing. No branch, no code, no PR. |
| `test-script`, by title (`Expand Test Script - <card>`) | Arrives as `brief` (the inbox does not know the title yet). NCompass Test Tools raises it when a tester answers No to "Do these tests cover everything this card changes?" at Testing Finished; its description holds what the tester said was missed, the round and the build. Handle it as `test-script`: step 3f, *Expand Test Script*. |
| `brief` (anything else, or no recognised kind) | **First, is it a send-back under another title?** People type these by hand ("Review changes - <card>", 25665 on 25482). If the parent has an open PR from this loop and the task's title or description reads as review feedback - look at the comments, change something on the PR, "review changes" - handle it as `fix-round` (review comments round included); say in `items\<id>.md` that it was read as one and why. A tester's question about the parent's Test Script typed by hand (a free title, as 21167's 23361, 23371 and 23372 were) is answered exactly as a `tester-question`. Otherwise the task description is the requirement and the parent, if any, is background. Where the brief needs code it takes the parent's base branch per *Base branch per card* (the schema branch for a placeholder card) and a `feature/<parentId>-<slug>` branch (`feature/<taskId>-<slug>` for a task with no parent, and the PR links the task - a Task has no Test Script field, so its notes are three writes, not four); where it does not - a KB check, an investigation - the outcome is a comment on the parent (on the task itself when there is no parent). |

4. **Every exit is truthful**, and every exit starts with step 5's re-read of the card, the task
   and their comments. Done → the task is `Done` and the hand-back (step 5a) is created
   as usual; where nothing was coded, the outcome comment *is* the hand-back. A gate refusal -
   wrong repo, unsure route, blocked billing, missing release branch, a brief that cannot be
   deciphered - → comment on the parent naming the gate, `devops-link state <taskId> --state
   "Ready to Start"`, then `devops-link assign <taskId> --to <createdBy>` (the account in the
   inbox row), so it lands on that person's list. **Never leave a task assigned to the bot in
   `Ready to Start` after the tick has looked at it.**

Inbox items count as worked cards in a counted run and are logged to `usage-log.jsonl` like any
other. A single-card run (`#<id>`) never reads the inbox.

**Answering a tester's question.** Ask Paul in NCompass Test Tools raises a child Task of the card
titled `Question - T4.3: <first words>`, assigned to Copilot Coding; its description holds the
question, the step's text and the build under test. The runner polls the task's comments and shows
the answer under the step, so the answer is a **comment on the question Task**, not on the card.
1. **Read** the question, then `devops-link card <parentId>` (its `markdown` holds the Test Script,
   Acceptance Criteria and Test Results) and the code on the card's branch - in the repo's own
   worktree, without checking anything out, as step 3f reads it. Find the step (`T4.3` is test 4,
   step 3) and check it against the code: the screen, the control's real name in the designer
   file, and what the change does.
2. **Answer** in plain words a tester understands - what to do or look for, not how the code
   works. Post it in Markdown by REST as the bot (`devops-link comment` posts HTML only):
   `POST {organizationUrl}/{project}/_apis/wit/workItems/<taskId>/comments?format=markdown&api-version=7.1-preview.4`
   with body `{"text": "<markdown>"}` and the `DEVOPS_LINK_PAT` header from references/env.md.
3. **When the script is wrong** - a control that does not exist, wording that does not match the
   screen, a step that cannot be done - correct the Test Script **in place**: the same round
   number, every test ID kept, a `Wording clarified: T4.3 - <what changed>` bullet under Changed
   since (a round 1 script opens `## Changed since round 0` for it), and **nothing added to
   Re-run**, so the tester's earlier passes stand. `devops-link notes check-tests` must exit 0,
   then write it with `update <parentId> --field test-script --file test-script.md --format
   markdown --mode overwrite`.
   The answer says the script was corrected and which step, so the runner's reload is expected.
   **When the step was right but the tester needed help**, add a `Tip:` line under it instead
   (format v1.2), with no Changed since bullet. Read the script for either edit with
   `paul-questions-tools.ps1 get-script` (references/questions-fastlane.md): the raw field comes
   back entity-encoded, and writing that back stores `&amp;quot;`.
4. **When the product is wrong**, say so plainly so the tester can fail the step. Do not change
   code from a question: the fix arrives as the Coding - Failed Testing task the runner raises when
   the round finishes. **When it needs a decision nobody has made**, say what is known and who
   decides (the card's Owner), and leave the step as written.
5. **Close it**: `devops-link state <taskId> --state Done`, and write the Run Log entry with kind
   `inbox` (step 7). A question whose card cannot be read is handed back as *Every exit is
   truthful* says.

### 2c. Review comments on pull requests - wait for the task (team process, 9 Dec 2026)

**PR comments never start a round on their own.** A reviewer writing several comments on one PR is
mid-review; acting on the first would start building before the rest arrive. The trigger is the
reviewer's task: they finish commenting, set their Code Review task back to `To Do`, and raise
`Coding - Review Comments - <card>` (or Review Changes, or a title of their own - see `brief` in
2b) in `Ready to Start`, assigned to Copilot Coding. It arrives through the inbox (2b) as a
`fix-round`. The watcher no longer wakes on PR comments, and a tick no longer runs `pr inbox` to
find work - `lastPrInboxAt` is kept only for history.

**Overnight nudge, no tokens:** once a night after 01:00 the watcher runs
`ncompass-backlogpr-nudge.js`. Every thread still put to the bot (an @-mention on any PR, or an
unaddressed thread on this loop's own PR) with no reply, over an hour old, on a card with no
send-back or bot task already open, gets `pr reply --awaiting-task --mention <lastCommentBy.id>`:
a fixed reply tagging that person and asking whether they forgot to raise the task. The fixed phrase
takes the thread off the everyday list but not off a fix round's (`pr inbox --pr` still claims it).
Results: `pr-nudge-last.json`, `pr-nudge.log`. Mention a run that nudged anyone in the next tick's
report, and never act on a nudged thread until the task comes.

#### Review comments round (inside a fix round)

Whenever a fix round's card has an open PR from this loop - whatever the send-back's title - the
PR's comments are part of the requirement:

1. `devops-link pr inbox --pr <prId>` lists every thread on that PR still owed an answer (nudged
   ones included, `--since` ignored). Record `prComments: {pullRequestId, threadIds}` in
   `items<cardId>.md` before touching it. With no comments and an empty description the round
   has nothing to do: hand it back (*Every exit is truthful*) asking what was wanted.
2. Work on the PR's own `branch`. Action each thread through the step 4 subagent with the thread
   text, file and line as the brief; a question is answered in the reply and nothing else. One
   build and one hand-back per PR, not per thread.
3. **Reply on every thread, always**, with `devops-link pr reply <prId> --thread <threadId> --file <f>`:
   what changed and where, the answer, or why not. **Never resolve a thread** - marking it addressed
   is the reviewer's judgement. **No @-mention in these replies** (Rupert, 9 Dec 2026): the reviewer
   is told once, by the @-mention in the Code Review hand-back comment (5a). Only the overnight
   nudge tags the person, because no hand-back follows it.
4. Build, test and push as steps 4-6, then hand back as 5a's fix-round block says: close the
   send-back, and put the **existing** Code Review task back for the reviewer.

A PR linking no card can only be reached by an @-mention; it gets the nudge, and if the person
replies asking for the change, work it as above with the replies as the whole hand-back.

### 2. Reconcile with Azure DevOps (queue runs only)

Run the saved query (with `--fields Custom.CodingVersion,Custom.EstimatedCodeReviewMins,Custom.EstimatedTestMins,Custom.EstimatedTokenLoadinThousands`
— the base branch and the pick order both come from it) to `query-latest.json` (file,
not console; check the file's mtime — `query` ignores `--out` and a stale file reads as fresh).
Update `backlog.json` from it **via projections**: tags are the truth. Honour immediately:
`cocoder-skip` (drop from queue), removed/changed `cocoder-*` tags (user reassignment),
`cocoder-priority` (front of queue).

**2b. The answered-questions fallback.** The inbox is the primary way an answer reaches the loop
(the asker assigns the Queries task to Copilot Coding), but people also reply and mark the task
Done, or reply and do nothing. So, after the inbox and before the pick:

- List question cards **by tag, never from the saved query** - the query hides any card with an
  open Queries task (16 of 26 on 2026-09-07):
  `devops-link query --wiql "select [System.Id] from WorkItems where [System.TeamProject] = 'NCompass Advanced Retail' and [System.Tags] contains 'cocoder-questions' and [System.State] not in ('Done','Removed')" 1> questions-latest.json`
  (`contains` matches whole tags; stdout redirect, `query` ignores `--out`). Cards there without
  `CopilotAuto` are not the loop's - leave them.
- A card whose `changedDate` moved since its `lastSeenChangedDate` in `backlog.json` - **or that
  has no baseline at all** - is checked, never skipped: `devops-link card <id>` reports
  `queriesAnswer`. `answered: true` → record the reply in `items\<id>.md`, close the Queries
  task if still open (`task queries <id> --state Done`; the CLI allows it only on a detected
  reply), retag `--remove cocoder-questions --add cocoder-ready-<tier>` (tier from the triage
  record), queue it. Not answered → write the row's `changedDate` as the new baseline and move
  on. Compare UTC to UTC (references/env.md). A card parked by step 5d has a `Merge Schema
  Branch - <title>` task instead of a Queries one: that task in `Done` is the answer - retag
  and queue it the same way, and it resumes on its existing branch.

**Then catch the cards closed too early.** Run `devops-link done-check --fix --brief --since <lastDoneCheckAt>`
from the worktree — `--days 30` instead the first time, when `backlog.json` carries no
`lastDoneCheckAt` — and store the reported `checkedAt` back as `lastDoneCheckAt`. It moves any
card marked Done that still has an active pull request, or a child task not in `Done`/`Removed`,
back to `In Progress`. A card closed over an unmerged draft PR is the board reporting work as
landed when nobody has reviewed it, and the review queue is built by reading the board.

**Then fill in the release a developer forgot.** `tick.ps1` also runs `devops-link pending-version
sweep --brief` (`tick\pendingversion.json`). It looks at every open card still on `Next Release After
Tested OK` whose pull request has been **completed** into a release branch: when the Merge task is Done,
no coding or test task is open, no PR is still active into a release and nothing on the card has
changed for 15 minutes, it writes that release to the card and comments. When a person must decide -
the Merge task is still open after the grace period, or two PRs went into two releases - it raises a
`Set Coding Version - <card>` task in Ready to Start on the developer (the developers work from their
task list, not from comments; user, 2026-10-10) and never a second one while that is open. Read the
`set` and `asked` arrays into the tick report; nothing in them needs this loop to act - a Set Coding
Version task is the developer's, never the bot's, and `card` on such a card reads `codingVersionPending:
false` once the version is written.

- **Exit 3 means some moves failed**: read `results`, and leave `lastDoneCheckAt` *unchanged* so
  the next tick retries them. Advancing it past a failure is how a card gets missed for good.
- Report the count in one line and name the cards. **Do not comment on them and do not tag them** —
  correcting the state is the whole intervention, and a card that keeps coming back is a
  conversation for a person, not more automation.
- The watermark keeps this cheap: the first sweep reads the 30-day backlog (~106 cards), later
  ticks usually read none. Never widen it to a fixed window per tick.
- It reopens only while something is genuinely open, so the way to make a card stay closed is to
  finish or remove the task, or complete or abandon the PR. If the same card is reopened on
  several ticks running, say so rather than letting it cycle silently.

**Then tidy the finished checkouts.** `tick.ps1` runs `tick\tidy-worktrees.ps1`, which removes a
per-card checkout under `config.worktreeTidy.root` (`C:\Work\nc-<id>`, `was-<id>`, `nc-api-<id>`...,
3-4 GB each built - 90 of them filled the disk on 2026-10-27) once **every** pull request on its card
is completed or abandoned. It removes only a git worktree that is clean (no untracked files either),
whose HEAD is on origin, whose card is not `cocoder-in-progress`, and whose card id is in the folder
name or a `feature/<id>` branch; anything else is reported in `tick\tidy.json` and kept, and
`worktreeTidy.keep` (the shared `nc-agent`, `nc-schema`, app agent worktrees) is never touched.
Read the one-line `tidy` summary into the tick report; a `failed` entry is a locked file, retried
next tick. Name per-card checkouts `<prefix>-<cardId>` so the sweep can find their card - a checkout
with no id in its name (`nc-staffan`) is never removed automatically, so remove it by hand once its
PR merges.

**Then the KB merge gate.** `tick.ps1` runs `tick\kbgate.js` over every untagged
`kb-documentation` card in the query (Rupert, 2026-10-18; rule in `backlog-triage` *Documentation
cards*). It prints `KBWAIT <id>:<pr>` while any linked feature card still has an active PR - leave
the card untagged; `tickproj.js` keeps it out of `untagged` - and `KBREADY <id>` once all are
completed. A `KBREADY` card triage already held (`kbWait` in `backlog.json`) is retagged
`cocoder-ready-opus` here and its `kbWait` cleared (note it in `items\<id>.md`); one never triaged goes through
step 3's triage batch as usual. `KBERR` is a failed `card` read: retry next tick.

**Then held and answered cards** (Rupert, 2026-11-30 - 24173 waited 14 days on a hold that was only prose).
A card waiting on other work is held in `holds.json` against the blocker's **id**, never as status-page text:
`node holds.js add <card> <blocker,...> "<why>"` (blocker = work item id, `pr:<id>`, or `merged:<card>[@<pr>,...]`
for "until that card is merged"); `holds.js list` / `remove <card>`. `tick.ps1` prints:
- `UNHELD <card> <blockers> <why>` - every blocker has cleared. Start the card (or put a `Resume - ` task in the
  inbox), then `node holds.js remove <card>`; the line repeats every tick until the hold is removed.
- `MERGEGATE HOLD|BACK|WARN|RELEASE|UPDATE|NOTE|ERR ...` (merge-gate.js, every 30 min; Rupert, 9 Dec 2026) - cards
  sharing a branch (same branch, or one card on several PRs) merge only when all have passed testing. The script
  keeps a passed card's Merge task in To Do under an "Activate Merge when the branch's other cards have passed
  testing - <card>" task (Copilot Coding, In Progress, tag `merge-hold`) and releases it itself. Nothing to do but
  report HOLD/BACK/RELEASE in the Run Log; an ERR is a hold that needs a person. Never close a hold task by hand.
- `QCLOSE <task> of <card>` (done-sweep.js) - a testers' questions task closed early: the Merge task is Ready to
  Start or later and no question is waiting.
- `ANSWERED <card> <closed question tasks | no question task>` - parked on `cocoder-questions` with no open
  Queries/Question/Spec Review/Sign-off task and no open `Resume - ` task: create a `Resume - <title>` task on it,
  assigned to Copilot Coding in Ready to Start, so it comes through the inbox.
- `ANSWERED-QSTATE <card>` - the same, but the card is in state Queries: a person moves those; report it, never act.
- `UNHELD ERR` / `ANSWERED ERR` - a read failed; retry next tick.

Read the tick with `grep -E '^INBOX|^PRINBOX|^QUERY|^QMOVED|^MSDONE|^CVSET|^DONE|^KB|^UNHELD|^ANSWERED'`.

### 3. Pick the next item (queue runs only)

A Task tagged `paul-questions` is never a candidate, nor an untriaged card: the saved query lists
cards, and if an edited query ever returns one, `tickproj.js` drops it.

Order: `cocoder-priority` first (a human override outranks any estimate), then
answered-questions items, then **ascending by the estimate field for whichever resource is
currently scarce** — the estimates arrive on the reconcile query, so ordering costs no extra
reads:

- **Reviewer-limited** — the count of `cocoder-review` cards (draft PRs nobody has reviewed) is
  at or above `reviewBacklogThreshold` (config; default 15): sort by
  `Custom.EstimatedCodeReviewMins`. Ship the cards that cost the team least to accept.
- **Token-limited** — any budget (5-hour, weekly or fable) is under its `pauseAtPercent`
  pressure but not yet paused: sort by `Custom.EstimatedTokenLoadinThousands`.
- **Tester-limited** — set `scarceResource: "test"` in the config when the tester is the
  bottleneck (one named person per repo; the loop cannot see their queue): sort by
  `Custom.EstimatedTestMins`. `scarceResource` accepts `"review"`, `"test"`,
  `"tokens"` or null (null = the automatic rules above; reviewer-limited wins ties).
- Cards with no estimates sort **after** estimated ones (within them, Fable-tier before
  Opus-tier when budgets are healthy, as before). Do not guess a missing estimate.

**The Cocoder Now page is retired (9 Dec 2026) - never write `status/now`.** What Paul is doing and what is next
is now the Markdown block on the DEV Status dashboard, written every 3 minutes by `paul-status.js` (scheduled task
"Paul status") from the hook events, the watcher and DevOps. This session never writes it; if it looks wrong,
fix the script, not the block.

**Once the order is settled, publish it**: replace the Run Log page's `status/queue` document with the
ordered candidates, the untriaged cards, the waiting counts and any pause - the "Up next"
strip Rupert reads instead of asking what the loop will do next - **every** ready and every untriaged
card, never a truncated list (fields and the get-then-set in
[references/run-log.md](references/run-log.md)). Write it again at step 7 if the tick changed it (the
picked card has left `ready`; a parked card has joined `questions`).

**Never start a card whose `tokenLoad` exceeds the tokens remaining before the nearest budget
floor** — a card half-built when a limit lands is the loop's worst outcome, and the estimate is
the number that lets the loop refuse it. Leave it queued with a note; a cheaper card may still
fit.

**A card linked as Related to other ready cards is picked as a unit** when the cluster shares a
repo and a base branch (placeholder cards share the schema branch; a placeholder card and an
explicit-version card never share one): pull the cluster into one `session` batch (`session set <primary>`
then `session add`), one branch, one PR listing every card — that is what the survey linked
them for. Sort on the cluster's combined estimates, and defer the whole cluster if its combined
token load does not fit the remaining budget.

**No candidates → triage before going quiet.** Count the untriaged cards in
`query-latest.json` (in the query but carrying no `cocoder-*` tag). If there are any, run **one
triage batch** per the `backlog-triage` skill — load it now, not before — and write the tags
back without supervision: every card in the saved query already passed a human gate (someone
tagged it `CopilotAuto` to put it there), and the rubric was settled over the first ten
supervised batches, so the batch-1 stop does not apply to this path. Triage costs count against
the same budgets (record them in `usage-log.jsonl` as usual), and one batch per tick is the cap
— a tick never chains triage batches. Newly tagged `cocoder-ready-*` cards are then eligible
immediately: re-enter this step once.

Still no candidates (nothing untriaged, or triage produced only questions/other-dev) → in
`/loop`, schedule a noop wakeup at the configured poll interval - `inbox.pollMinutes` inside
`inbox.hours` on `inbox.days` (local time), otherwise `queue.pollMinutes` (`config.json`) - and
end the tick. The short interval exists for the inbox: a person who hands work over at 10:00 on
a weekday should not wait for a half-hourly poll.

### 3b. Gate the card — one call

Run `devops-link card <id>` from the worktree — in a single-card run `<id>` is the id the user
named, and this is the tick's first server call. One process answers routing, billing, open
queries, tasks, tags, state and the branch expectation; exit 0 means workable, exit 2 means one
of the gates said no (read the JSON for which). Exit 1 is an infrastructure failure — pause and
investigate, do not churn to the next card.

**`stage` says what to do with the card, and is what to branch on** — the rules behind it are in
the CLI's core, network-free and tested, so do not re-derive them from the parts:

| `stage` | What it means | Where to go |
|---|---|---|
| `"code"` | Workable in the ordinary way — exactly what `workable: true` has always meant | step 3c, then 4 |
| `"spec"` | Billing is `To Spec` and nothing is out for review: write the specification | step 3d |
| `"spec-revision"` | The specification is out for review and somebody has asked for a different one | step 3d |
| `null` | Nothing to do here — the bullets below say which gate said no, and `stageReason` says it in a sentence | record and move on |

Exit 2 covers both `null` and the two spec stages, because `workable` still means "can be
**built**" and a `To Spec` card cannot be. Never gate the spec round on the exit code alone.

A `kb-documentation` card at `stage: "code"` goes to **step 3e**, not 3c/4.

- **`route.verdict: "other-repo"`** - since 2026-10-10 there is no other session: every repo in
  the project is worked from here. From the NCompass worktree this verdict can only come from a
  card on the project root whose signals (a `51.` version, Magento/Shopify/BigCommerce/Woo words)
  point at the Sync Tool. Treat it as a Sync Tool card (the `\Sync Tool` row below) and note on
  the card, in the Coding Notes, that its Area was not set. **Never touch the Area field.**
- **`route.verdict: "unsure"`** - an area naming something this run does not build, or a card
  with no area whose signals disagree. (API, Imagebase and WebUpdate are projects inside the
  NCompass repo - see references/env.md; NCM, WAS and the Sync Tool route here, below.) Comment naming what was
  ambiguous, tag `cocoder-questions`, record it, and skip. A human decides; this tooling never
  re-files a card. The area decides it when set and is trusted; only a card on the project root
  falls back to signals, and a `basis: "default"` verdict is a card nothing identified at all.
- **`route.matchedArea` ending `\Anywhere`** - a WebUI card, and workable: the code is in the
  NCompass repo and the release branches are the NCompass ones, so it routes `current-repo` from
  an NCompass checkout like any other. It is **not** one of the unsure areas. What differs is the
  brief: the WebUI runs both inside NCompass and standalone in a browser, reaching NCompass by two
  entirely different transports, and a change made to one of them is invisibly missing from the
  other. Note it in `items\<id>.md` and hand [references/webui.md](references/webui.md) to the
  implementation subagent at step 4.
- **`route.matchedArea` ending `\NCM`, `\WAS` or `\Sync Tool`** - a card for another repo,
  and **always this session's** (user decisions 2026-09-24 for the apps and 2026-10-10 for the Sync
  Tool: one writer for the whole project is safer than a hand-off). The `NCompass` repo definition
  in `~\.devops-link\config.json` lists all three areas, so `card` routes them `current-repo` from
  the NCompass worktree. Everything about the card runs from the NCompass worktree as usual; the
  code lives in its own repo and worktree:

  | Area | Repo (ADO project) | Agent worktree | Version file |
  |---|---|---|---|
  | `\NCM` | `ncompass.mobile11` (NCompass Mobile) | `C:\Work\nc-agent-ncm` | `config.xml` `/widget/@version` |
  | `\WAS` | `ncompass.was2` (NCompass WaS) | `C:\Work\nc-agent-was` | `config.xml` `/widget/@version` |
  | `\Sync Tool` | `Magento Sync Tool` (Magento Sync Tool; clone `source\Magento Sync Tool`) | `C:\Work\st-agent` | none - `AssemblyVersion` is a static 1.0.0.0; the release is the branch name |

  - **Sync Tool specifics.** Branches are `releases/51.NN.NN` (`11.19` and `51.11.19` both resolve;
    the cards usually carry the NCompass number). Build with
    `"C:\Program Files\Microsoft Visual Studio\18\Professional\MSBuild\Current\Bin\MSBuild.exe" MagentoAPILink.sln`
    (Debug|Any CPU builds `MagentoAPILink.Common` + `Magento2APILink` only; the
    `SyncToolTesting`/`SyncToolTestingApp` harness has Build.0 entries only under x86, so build
    `SyncToolTestingApp\SyncToolTestingApp.vbproj` directly when the harness is wanted). The
    worktree's git identity is Rupert's and its config is shared with the main clone, so commit with
    `git -c user.name=Cocoder -c user.email=cocoding@findesolutions.com commit ...` and never set
    repo config there. Test tasks go to `jlane@findesolutions.com` (table in step 5a). The repo has
    no `CLAUDE.md`/copilot-instructions of its own; the Sync Tool project has no schema branch
    (no shared ID pools), so `devops-link schema` is never run for a pure Sync Tool card.

  - **Branches follow NCompass numbering**: Coding Version 11.19 → `releases/1119` in the app
    repo too, and a placeholder card bases on the app repo's branch for the schema branch's
    release (`runSchemaBranch` `releases/1119` → `releases/1119` there). Resolve it with
    `devops-link release <version>` - or `release "Next Release After Tested OK" --schema-branch
    <runSchemaBranch>` - run **from the app worktree**. A missing branch is cut there with
    `devops-link cut` plus the version-file commit (see *Base branch per card*) **only for an
    explicit numeric version**; a placeholder card whose mapped branch is missing is parked with a
    question, never cut unattended. Feature branch `feature/<id>-<slug>` in each repo touched.
  - **Do the whole card at once**: when it also needs the NCompass side (SOAP `NCompassAppsAPI`,
    settings, schema), build that in the NCompass worktree on the NCompass base branch (the
    schema branch for a placeholder card) in the
    same subagent run - server first, then any `@calculus/ncompass.api` type (pushed branch there,
    rebuilt tarball in the consuming repo, never a local extension type), then the app. Shared IDs
    still go through `devops-link schema` on the schema branch.
  - **One draft PR per repo touched**, each made with `devops-link pr create <id>` run from that
    repo's worktree (it reads the project and repository from the git remote), all linked to the
    card; the Coding Notes name every PR. The PR comment sweep covers the app projects because
    they have their own entries in `config.json`.
  - **Verification**: `npm ci` then `npm run build` in the app worktree (Angular/Ionic); `lib\`
    holds the prebuilt `@calculus/*` tarballs. It cannot be run on a device - say so in the notes.
  - The app repos and the Sync Tool carry no `CLAUDE.md`/copilot-instructions; follow the NCompass
    ones where they apply and the repo's own code patterns otherwise.
- **`tasks.openQueries` non-empty** - the card is waiting on an answer, unless one has arrived:
  `card` reports `queriesAnswer` - `answered: true` with `basis: "comment"` (a person replied on
  the card after the task was raised; the comments are quoted) or `"assigned-to-bot"` (they
  handed the task to Copilot Coding). Answered → record the reply in `items\<id>.md`, close the
  task (`devops-link task queries <id> --state Done` - allowed only then, and the CLI checks for
  itself), retag to its ready tier if it still carries `cocoder-questions`, and continue as
  `stage: "code"`. Not answered → record skipped-awaiting-answers and move on. **Never close a
  Queries task that reports `answered: false`**; Done is the asker's signal, and the CLI refuses
  anyway. When this loop raises questions itself, post them as a comment and raise the Queries
  task alongside the `cocoder-questions` tag, per the `devops-work-item` skill's
  references/tasks.md.
- **`tasks.openReviewChanges` or `tasks.openFailedTesting` non-empty** - a person has worked on
  this card and sent it back, so this tick is a **fix round**, not a fresh implementation.
  `openFailedTesting` holds `Coding - Failed Testing - ` tasks, including the ones NCompass Test
  Tools raises and assigns to Copilot Coding at the end of a failed round, and the older
  `Fix - <card>` title its 1.23 release used.
  `devops-link get <taskId>` for each: its description is this round's requirement, and the
  card's own description is background. A reopened one (`state-history` shows an earlier `Done`)
  asks only for what was added since; and when the card has an open PR from this loop, its
  unanswered threads (`pr inbox --pr <prId>`) are requirement too - step 2c's review comments round. Move it to `In Progress` (`devops-link task
  review-changes <id> --state "In Progress"`, or `failed-testing`) so the board shows the
  send-back being acted on. Record `fixRound: true`, the send-back task ids, any open Coding task
  from `tasks[]` (whose it is - step 5a closes it) and the latest `pullRequests` entry (the highest PR id - card
  19303 carries two, from two earlier rounds on two branches) in `items\<id>.md` now - steps
  4, 5 and 5a read them from there, and a resumed tick must not
  have to rediscover them. Everything stays on the original card, branch and PR: the point of a
  send-back task is that the fix keeps the history of the work that needed it.
- **`billing.decision: "blocked"` or `"unknown"`** - nobody has agreed to pay for this yet, so
  the loop must not build it. Record it as skipped-unagreed with the Billing value and move on.
  **Do not tag it, do not comment on it, and never touch the Billing field** - a person accepts
  a quote, not this loop. Billing is unset on almost every Bug and reads as `proceed`, so bug
  fixes are never held here.
- **`billing.specAllowed: true`** (Billing is `To Spec`, and `stage` says `spec` or
  `spec-revision`) - **this is not a skip.** The card is asking to be specified: go to step 3d,
  which produces the specification and stops. It is still blocked for *coding*, and it stays
  blocked until a **person** moves Billing on. `To Quote` and `Waiting acceptance` are not
  spec-eligible - both are downstream of specification - so they skip exactly as before.
- **`tasks.openSpecReview` non-empty with `stage: null`** - a specification is with its Owner and
  nobody has asked for a different one. Record it as skipped-awaiting-spec-approval and move on;
  the open task is what keeps the card from being picked up again, so no tag changes hands.
- **If the subagent later cannot find the code the card describes**, have it run
  `devops-link route <id> --ignore-area` before giving up. Pointing at the other repo means the
  area is wrong: skip the card as `cocoder-questions` naming the evidence, rather than recording
  it as unimplementable. **Never correct the Area field.**

The `markdown` block in the same output is the card's content — the subagent brief starts from
it, so a separate `get` is unnecessary.

### 3c. Already fixed? — a one-minute check before a six-figure spend

Before spawning the implement subagent, spend ~1k tokens checking the fix does not already
exist: `git -C <worktree> log origin/<releasesBranch> --oneline --grep "<id>"` - and the same on
`origin/<runSchemaBranch>` when it is a different branch, since a fix delivered with a reservation
lands there first - plus a targeted
grep for the symptom's key identifier (the form, setting or routine the card names). Two cards
in one week (19108, 15266) were already fixed on the release branch and cost ~200k tokens of
implement subagent to discover it. A hit here → verify briefly, comment on the card naming the
commit, retag `cocoder-review` (or `cocoder-questions` if unsure it fully covers the card), record
it, and move on without spawning the subagent.

### 3d. The spec round - `stage: "spec"` or `"spec-revision"`

A spec round also fills a blank **Customer Summary** (step 5's rule: only when empty, at most 255
characters, customer wording) from the functional spec it has just written.

A card whose Billing is `To Spec` is asking a question this loop can answer: *here is what I
intend to build, is that right?* Before this stage existed there was nowhere for that to live, so
people invented mechanisms - card 19744 had its plan's open questions answered **inside** Coding
Notes, where nothing reads them, and a hand-made child task tagged to try to get the card looked
at again, which does nothing because the queue reads cards, not tasks. It sat for a week.

**`To Spec` is a commercial state, not a general "this card is vague" flag.** It means chargeable
work is being scoped so it can be quoted, and the specification is what makes the work possible to
price - which is why the round produces a functional spec a customer-facing person can read, and
why it is written *to support* the quote rather than after one. That framing is the boundary of
this stage, both ways:

- **An under-specified card is not a spec round.** A card that is merely unclear, whatever its
  Billing, is a `cocoder-questions` retag plus a `Queries - <title>` task (step 5c) - ask the
  question, do not answer it by writing a specification over the guesses. An open Queries task
  already stops a spec round for exactly this reason; never work around it.
- **Never reach for the spec round to make a hard card tractable.** If the requirement is clear and
  the difficulty is the work, that is a coding round, with questions raised the ordinary way.

This round writes two documents and stops. **No branch, no code, no build, no PR, and none of the
four delivery tasks** - those belong to a coding round, and this card is not codeable yet.

**Two documents, two destinations, two readers.** They are not one document split by heading: the
19744 plan failed partly because "the export includes scheduled calls only" (the requester can
judge that) sat in the same body as "`ncCarrierType.Stream = -28`, `StreamExportRowBuilder`"
(only a developer can), and the requester was asked to review a document two thirds of which was
not for them.

| Document | Field | Write mode | Reader |
|---|---|---|---|
| **Functional spec** - what it does, what the user sees, the rules, the edge cases | Acceptance Criteria (`--field acceptance-criteria`) | **overwrite** | the card's **Owner** |
| **Technical plan** - files, schema steps, enum values, tests, sizing | Coding Notes (`--field coding-notes`) | **append**, under a dated heading | a developer, usually skipped |

```
devops-link update <id> --field acceptance-criteria --file spec.md --format markdown --mode overwrite
devops-link update <id> --field coding-notes        --file plan.md --format markdown --mode append   --heading "<yyyy-mm-dd> - technical plan (no code yet)"
```

Both are Markdown, and an append to a Coding Notes still on HTML follows the conversion rule in
devops-work-item SKILL.md *Markdown for rich-text fields* (on a CLI without `existingConverted`,
convert the existing content yourself and overwrite).

Acceptance Criteria is the right home for the functional half: it is a card field a human is
expected to edit, it is replaced rather than appended, and the process already defines it as
"what should happen instead" / "how you will know it is done". Write it for somebody who does not
read code - no file names, no type names, no schema steps. Keep the whole functional half there:
a spec that says "see Coding Notes" hands the Owner the document that is not for them.

**A non-trivial UI change gets a mock-up, inline in the functional spec** (Rupert, 2026-10-10): a
new window, tab, screen, grid or panel, a changed layout or operator flow, any new WAS/NCM screen.
Draw it with the kit in `~\.claude\ncompass-backlog\mockups\22110\lib.js`, upload the PNGs as card
attachments and embed them as Markdown images beside the section they illustrate - the procedure is
in [references/mockups.md](references/mockups.md). A one-control change needs no picture; say so in
the plan. Mock-ups show what the spec decides and nothing more, and a revised spec that changes a
screen redraws its board (step above: a re-spec swaps the attachment under the same name).

**The contract, and it is the point of the whole stage: whatever is in Acceptance Criteria when
the Spec Review task is marked Done is what gets built, and is what the tester later tests
against.** So the Owner's review is one step - read it, fix the wrong lines by editing the field,
mark the task Done. Their edit *is* the accepted spec: no round trip, no second spec round for a
line change.

**Then raise the review task**, once, assigned to the Owner (`devops-link task spec-review` does
that itself - it is one of the two owner-assigned kinds, for the reason `docs-review` is):

```
devops-link task spec-review <id> --state "To Do" --description <file>   # then transition
devops-link task spec-review <id> --state "Ready to Start"
```

The description must say four things, and a missing one costs a real thing:

1. the specification is in **Acceptance Criteria on the card**, not in this task;
2. **edit that field directly** to correct it - the edit is the approval, not a request for
   another round;
3. **mark this task Done when it is right**, and that whatever the field says at that moment is
   what gets built and what gets tested;
4. if what is wanted is a *materially different* specification rather than a line edit,
   **comment on the card and leave this task open** - a finished task is never reopened, so a
   comment on an open task is the only signal there is.

**Finish every spec round - first or revised - with a comment on the card** saying the
specification is ready and where it is. It is what notifies the Owner, and it is also what moves
the mark the re-spec detection measures from (`specReview.since` in the `card` output is the
later of the task's creation and this loop's last comment). Skip it and the next tick reads the
Owner's comment as still unanswered and re-specifies the card for ever.

**A re-spec (`stage: "spec-revision"`) reuses the same task.** `specReview.comments` in the
`card` output quotes what was asked. Rewrite Acceptance Criteria (overwrite again), append a
**new** dated technical plan whose heading says which plan it supersedes - Coding Notes is
append-only, so a reader must be able to tell which block is current -

```
--heading "<yyyy-mm-dd> - technical plan (no code yet), superseding the plan of <earlier date>"
```

- reply in the comment thread, and **leave the Spec Review task open**. Do not raise a second one:
the board would then show two open reviews for one specification.

**Coding still does not start.** Moving Billing on from `To Spec` is a commercial decision a
person makes after reading the spec; this tooling never writes that field, and `update` refuses
it outright. Nothing automatic happens between the Owner marking the task Done and Billing
clearing, and that is correct. When it clears, the card becomes codeable in the ordinary way and
step 4 picks it up.

**Queue tags do not change during a spec round.** The card keeps its `cocoder-ready-*` tag and
is simply not picked while the review is open (`stage` reports `null`), so there is nothing to
retag and nothing to undo when Billing clears. Record the round in `items<id>.md` - spec
written, task id, what the plan assumed - and count it as a worked card in a counted run: it
spends tokens and it moves the card.

### 3e. Documentation cards - `kb-documentation`, docs only

Fill a blank **Customer Summary** here too, by step 5's rule (only when empty, at most 255
characters, customer wording).

Queued only after the merge gate (step 2) cleared. **No worktree branch, no PR, and none of the five
delivery tasks**; a build only to run the feature for its screenshots, into a scratch folder. Tag
`cocoder-in-progress`, then:

0. **A KB draft exists** (`~\.claude\ncompass-backlog\kb-drafts\<feature card id>\`, from step 5b's in-flow draft):
   publish it rather than writing from scratch. Diff the merged code against the draft (`git diff
   <meta headSha>..origin/<release>` over its `covers`); correct the text that changed and retake only the screenshots
   of screens that changed (tools and rules: `devops-work-item` references/kb.md *Writing from a run*). Then for
   `new`: `docs create` (stub with the review note) → `docs images` for each image → `docs update --mode overwrite`
   with each `[[IMG:...]]` replaced by its embed; for `refresh`: `docs get` → `docs images` → `docs update --mode
   overwrite --base-updated-at`, every existing image kept. Continue at step 3. When the draft's run listed
   `staged` shots, say so on the review task.
1. **Search BookStack first** (`devops-link docs search`, module name and card title) and update an
   existing page rather than duplicating it (`docs get` → `docs update`, every 5b guard applies).
   Only when nothing covers it, `docs create` in the book the brief names or that holds the nearest
   related pages - never a customer book, never a new book or chapter.
2. **Write from the code as merged on the release branch** (`origin/<releasesBranch>` from the
   feature card's Coding Version), plus the card's brief - read, not checked out. Read the house rules
   first (`docs get 36`, `docs get 1075`; 1041 for User Guide pages), per kb.md *What KB content looks
   like*. With no draft, run the feature yourself and take the screenshots as kb.md *Writing from a run* says
   (NCompass windows are allowed by day, Rupert 2 Dec 2026); note on the review task only what could not be captured.
3. **Tag the page `requiresreview`** (the CLI stamps it; confirm it in the write's `tags`), and link it
   to the card: an "Under review" note as the first line and a `review-card=<card url>` tag, per the
   `devops-work-item` skill's references/kb.md.
4. **Raise a `docs-review` task** - `--assign <card's Assigned To email>`, or no `--assign` when the
   card is unassigned so the CLI gives it to the Owner - linking each page, created or updated.
5. **Coding Notes**: append an entry listing the page ids (`update --field coding-notes --format markdown --mode append`).
6. **Tag `--remove cocoder-in-progress --add cocoder-review`**, and write the Run Log entry with
   kind `kb` (step 7).

### 3f. Write Test Script tasks - the script only

Every card this loop builds gets a Test Script (step 4); a card coded by hand has none. A person
asks for one by adding a child Task titled `Write Test Script - <card title>` and assigning it to
Copilot Coding in Ready to Start, and the inbox reads it as `action: "test-script"` (step 2a).
**No branch, no code, no build, no PR, no delivery tasks and no tag changes.** Billing and route
gates do not apply: nothing is coded. Fill a blank **Customer Summary** by step 5's rule.

1. **Read the card and the change.** `devops-link card <parentId>`: its `markdown` holds
   Description, Acceptance Criteria, Notes for Testing and any Test Script or Test Results already
   there; `pullRequests` names the PR, and `route.matchedArea` says which repo the code is in. Work
   in **that repo's** worktree (the 3b table: NCompass and Anywhere `config.worktree`, `\NCM`
   `C:\Work\nc-agent-ncm`, `\WAS` `C:\Work\nc-agent-was`, `\Sync Tool` `C:\Work\st-agent`) and
   confirm it with `devops-link repo` there before fetching. Read the code changes without checking
   anything out - for an active PR, `git -C <thatWorktree> fetch origin <sourceBranch> <target>` then
   `git diff origin/<target>...origin/<sourceBranch>`; for a completed one, the card's commits on
   the release (`git log origin/<release> --grep <parentId>`). **When that repo is not checked out
   on this machine**, write from the card and the PR's description and Coding Notes instead, and
   say in the card comment (point 4) that the script was written without reading the code.
   A Write Test Script task with no parent card has nowhere to write: hand it back (step 2a point 4).
2. **One subagent (`model: opus`)** writes `test-script.md` per the `devops-work-item` skill's
   *Test Script* section and its references/test-script-format.md (v1.2) - Round 1; or, when the
   card already has a script, every existing ID kept and the next round only if a new build has
   been made since the last tested round, else the same round with `Wording clarified:` bullets -
   and `testing-notes.md` shortened per *Notes for Testing*, keeping anything a tester added. It
   runs `devops-link notes check-tests test-script.md` and fixes the script until it exits 0.
3. **Write both fields**: `devops-link update <parentId> --field test-script --file test-script.md
   --format markdown --mode overwrite`, then `--field testing-notes` the same way (`--dry-run
   --show-current` first, and check nothing a tester wrote was dropped).
4. **Comment on the card**: the Test Script is written - N tests, about M minutes - and what it
   covers. Then `devops-link state <taskId> --state Done`, and write the Run Log entry with kind
   `inbox` (step 7).

**Expand Test Script** (`Expand Test Script - <card title>`, from Test Tools' coverage question, card
25156): the same steps, but the card already has a script and a tested round. Add tests for exactly
what the task's description says was missed - same round (no new build), every ID kept, new tests
`New in round <that round>` at the end, a `Changed since` bullet naming them - and change nothing
else. The comment goes on the parent's **Test task** as well as the card: which tests were added and
that the tester reopens round N to run them, @mentioning the tester (10.2 step 4 markup).

### 4. Implement (one subagent, model per tier)

In the worktree (`config.worktree`), with `<releasesBranch>` resolved and validated per
"Base branch per card" above (the schema branch for a placeholder card):
- `git -C <worktree> fetch origin <releasesBranch>`.
- **If `feature/<id>-<slug>` already exists locally or on origin, do not `-B` over it** — that
  discards a previous attempt's commits. Inspect it (step 0), resume or clean up deliberately,
  and only then create: `git -C <worktree> checkout -B feature/<id>-<slug>
  origin/<releasesBranch>` (slug from the triage note or the `card` output's `suggestedBranch`).
- **On a fix round the branch already exists on origin, and that is the branch to work.** Take
  its name from the recorded `pullRequests` entry's `sourceBranch` rather than re-deriving it -
  the branch was named from the title at the time, and titles get edited. `git -C <worktree>
  fetch origin <branch>` then `git -C <worktree> checkout -B <branch> origin/<branch>`: tracking
  the remote tip is not the reset the rule above forbids, because nothing is discarded. Do not
  rebase it onto the release branch and do not squash - the reviewer's comments hang off those
  commits. Merge `origin/<releasesBranch>` in only if the build needs something that landed
  since. **If origin no longer has that branch** - deleted after a completed merge, which is
  common - the previous round is already in the release: create `feature/<id>-<slug>` fresh
  off `origin/<releasesBranch>` exactly as a first delivery would, and say so in
  `items\<id>.md`.
- Tag the card `cocoder-in-progress` (and `--remove` its ready tag).
- `devops-link state <id> --state "In Progress"` - the card itself, not just the tag.
- **Estimate it if it is not already estimated.** The step 3b `card` output's `estimates` block
  says which of the three are `null`; fill those with `devops-link estimate <id>` from the
  `backlog-survey` rubric's anchor tables, per the `devops-work-item` skill's *The three estimate
  fields*. Here, before the subagent runs - never after it, and never over a value already set.
- `devops-link session set <id> --title "<title>"` **run from the worktree directory** (session
  state is per-working-directory; `--title` saves a round trip - the title is already in hand).
- Record the selected card, branch, base branch, whether it is a placeholder card, and phase in
  `items\<id>.md` **now**, before the subagent runs - this is what step 0 recovers from.
- **Repo conventions come from the schema branch, not the checkout.** `CLAUDE.md`,
  `.github/copilot-instructions.md` and `.claude/rules/*.md` are read from whichever branch a
  checkout is on, and a feature branch cut from an older `releases/*` carries older copies. Every
  change to them is now committed to the **schema branch** and merges forward from there, so that
  branch holds the newest text and a newer release branch only catches up when the merge lands.
  Before the subagent runs, `git -C <worktree> fetch origin <schema branch>`, and tell the
  subagent to read those three from `origin/<schema branch>` with `git show` and follow them
  wherever they go further than the worktree's own copies. Where a rule predates this and was
  only ever written on a newer release, the newest `runReleaseBranches` entry is the fallback —
  if the two disagree on the same rule, say so in the report rather than picking one silently.
- Spawn ONE subagent with `model:` `opus` or `fable` per the card's tier - in a single-card run
  with no ready tag, the tier the user chose (see *Tier*). Its prompt: the
  card's triage note and `markdown` content from step 3b, the worktree path, and instructions to
  follow the `devops-work-item` skill discipline - read attachments + related, implement in the
  worktree, follow repo conventions (root CLAUDE.md / copilot-instructions), build the affected
  projects per [references/build-test.md](references/build-test.md) (run from the worktree with
  its own SolutionDir), run `NCompassLib.Tests` when the change touches NCompassLib, commit with
  a message referencing the work item. **For an Anywhere card, hand it
  [references/webui.md](references/webui.md) too**, and require two things of the result: every
  data path changed on **both** the in-NCompass (WebView2 message) and external (Web API) routes,
  or an explicit statement of which single route was changed and why; and `npm run build` passing
  in `NCompass.WebUI\ncompass.webui`. Neither is optional - a one-route change is the failure this
  loop cannot see, because it compiles and reads as finished. **Build fixing is bounded: three fix attempts per build
  failure, then stop and report honestly** - an unattended tick that iterates on a build forever
  is the loop's biggest budget hole. **Schema changes for 11.20 and later are schema step ledger steps**:
  one file per object under `DatabaseMigration/Steps/`, IDs `yyyyMMdd-<card>-<nn>`, written **only on the
  card's feature branch**, never on the schema branch. They arrive in the release when the feature merges.
  No Case, no version bump and no reservation (references/agent-brief.md 6b; Rupert,
  12 Nov 2026). **Every other shared ID is reserved on the schema branch first**: enum members
  (`ncSettingID`, `ncFunctionCode`, `ncSettingType`, any shared numeric pool), and a legacy Case step
  only for a change that must back-port to 11.19 or older. Allocate with `devops-link schema next --branch <runSchemaBranch>`
  (add `--enum <file> [--enum-name <Enum>]` for a pool - it sweeps every branch on origin, so
  take `nextValue`, or `nextValueBelow` for a pool that grows downwards), author in the worktree
  `schema worktree` returns, and commit there with `schema commit` - **never numbered from the
  agent worktree's own checkout**, which is behind by design. The schema commit carries only the
  reservation: the `Case` step, the enum member with its value, the version bump. What the ID is
  *for* - the function definition, the `AddSettingToGCE` line, the code that reads the setting -
  stays on the feature branch. **How the reservation reaches the feature branch depends on the
  base.** A **placeholder card** is based on the schema branch, so `devops-link schema sync
  --branch <runSchemaBranch> --base <runSchemaBranch>` merges it in - one merge, and **no `schema
  pick`**. An **explicit-version card** runs `schema sync --branch <runSchemaBranch> --base
  <releasesBranch>` and then cherry-picks with `schema pick`. **Before allocating anything, run
  that `schema sync`** on the feature branch with the feature work committed: it merges the card's
  base branch in, then the schema branch if the base does not yet contain it, so the branch
  carries every earlier step and any pick applies cleanly (PR 3445 had no such step, and its
  branch ended up holding 6296 with no 6292-6295). `merged: false` means there was nothing to
  merge. **Exit 2 is a hand-off, never something to work round**: `blocked: "wrong-direction"`
  (the schema branch is a later release than an explicit-version card's) or a conflict (the merge
  is aborted, the files listed) both mean the subagent stops, returns the JSON verbatim as
  `schemaSyncBlocked`, and the tick hands the card back - step 5d for an explicit-version card,
  step 6 for a placeholder card. It never resolves that merge, or the pick, by hand. Then write
  **every** draft file in the table below to
  `devops-link notes path <id>` + `notes stamp --base origin/<releasesBranch>` (**always pass
  `--base origin/...`**: the local ref can be behind, and config's fallback diffs an abandoned
  trunk - 12,000 files instead of 5), and a `manifest.json` beside them with one write for each
  of the **four** manifest fields, addressed by **refName**: `Custom.CodingNotes` `append` under
  a dated heading; `Custom.InternalReleaseNotesandLifecycle`, `Custom.NotesforTesting` and
  `Custom.TestScript` `overwrite` with no heading - the same shape on every round. `draft-release-notes.md`
  is written as a file but is **never in the manifest** - step 5 writes that field itself:

  | File | Field (refName) | Reader and altitude |
  |---|---|---|
  | `coding-notes.md` | `Custom.CodingNotes` | The next developer: what was built, verified, judged |
  | `internal-release-notes.md` | `Custom.InternalReleaseNotesandLifecycle` | Support: 1-2 paragraphs on data and user process flows, no code |
  | `draft-release-notes.md` | *(not in the manifest - see step 5)* | Customers: the `devops-work-item` skill's references/draft-release-notes.md, read in full |
  | `testing-notes.md` | `Custom.NotesforTesting` | Whoever verifies it: where to test, preconditions in summary, regression risk, then "The full test plan is the Test Script (N tests, about M min)." |
  | `test-script.md` | `Custom.TestScript` | A tester, step at a time, in NCompass Test Tools: the `devops-work-item` skill's *Test Script* section and references/test-script-format.md, read in full |
  | `customer-summary.txt` | *(not in the manifest - see step 5)* `Custom.CustomerSummary` | The customer's status list: what the card delivers, in their words |

  **`customer-summary.txt`** is one or two plain sentences, **at most 255 characters** (the field
  is single-line text and refuses more): what the card delivers or fixes, as the customer would
  describe it. Plain text only - no markdown, no line breaks. It is shown to the customer on their
  development-status list beside the card number, so it obeys the customer-wording rules: no
  internal names, people, server or database names, class or file names, card numbers, "Cocoder",
  "do not start" notes or commercial terms - just the outcome (e.g. *"Adds Pacifica term
  warranties as a new warranty provider, enabled for selected customers only."*). Write it for
  every card, Bug or PBI, whether or not it has a customer-visible release note.

  **The brief states the Draft Release Notes shape inline**, not only by reference - an audit of
  147 closed cards (2026-10-07) found the shape rule reached about half the drafts and the lead
  re-shaped the rest by hand: *Bug = one `- ` bullet, one sentence, no heading. PBI = a `##`
  heading naming the screen or area (ATX `##`, never a `-----` underline, never `#`), an optional
  backtick product tag line (`` `NCompass WAS` ``) when the change is outside core desktop, then one
  or two paragraphs; at most one closing `>` callout. Menu paths and settings in `_underscores_`.
  No `**`, no date, no card id, no "Draft Release Notes" title, no `---`. The first non-blank line
  of the file is the heading or the bullet. Integrations and licensed features: two or three
  sentences and "please contact Calculus Sales/Support", never setup steps.*

  **`test-script.md` is written on every round, Bug or PBI, and passes the format check before
  the subagent returns**: `devops-link notes check-tests test-script.md`, fixed until it exits 0 -
  the same check `apply` runs, which refuses a failing script. Every acceptance criterion gets a
  test and the regression areas get a group; `testing-notes.md` is then the short summary, not a
  second copy of the steps.

  A manifest with fewer than four writes on any round, or a run that produced no
  `draft-release-notes.md`, is a defect, not a judgement call. Three writes are correct in exactly
  two cases: step 5 dropped the Test Script after it failed the check twice (flagged in the PR),
  or the work item is a Task, which has no Test Script field. Between 2026-10-01 and 2026-10-05
  nine cards shipped with Internal Release Notes empty because the subagent wrote one
  `release-notes.md` and gave it to Draft Release Notes. The two release-note fields have different
  readers and never carry the same text, and the `Update release notes` child task below is a
  person's later pass over the *published* notes, not a stand-in for either field. Never use the
  bare `release-notes` alias in a manifest: it resolves to the **internal** field. The
  Coding Notes draft doubles as the PR description and the item note - **write that account once,
  well, and reuse it**; do not produce a separate telling for each destination. It must NOT push, write card fields, or touch anything outside
  the worktree. Cap the returned summary well under 4000 characters (the PR description limit).
- **On a card that went through a spec round, Acceptance Criteria is the requirement** - lead the
  brief with it, and give the card's Description as background. It is the agreed functional spec:
  the Owner read it, edited the lines that were wrong, and marked the Spec Review task Done, and
  what that field said at that moment is what was agreed and what the tester will test against.
  It arrives in the step 3b `card` output's `markdown` under *Acceptance Criteria* (shown for
  any type once it is non-empty), so no extra read is needed. **The subagent's first act is to
  regenerate the technical plan against that field** - not to trust the plan the spec round left
  in Coding Notes. The Owner may have rewritten the spec under it and time has passed, so the
  plan is rewritten from the accepted spec every time rather than reconciled with it; the fresh
  plan opens this round's Coding Notes draft. Nothing here writes Acceptance Criteria: it is the
  agreement, and coding does not get to edit its own requirement.
- **On a fix round the brief changes shape**: lead with the send-back task descriptions as the
  requirement and, beside them, the defect evidence - the **Test Results** of the latest `Test - `
  task (`tasks[]` in the `card` output; `devops-link get <testTaskId>` shows the failed tests and
  the tester's notes in its `markdown`, `devops-link attachments <testTaskId>` fetches the
  screenshots). A Failed Testing task the runner raised already lists each failure by step
  (`T4.3`) with the Steps, Expected and Actual, and the round's evidence report is attached to the
  Test task. A step the tester marked "Script wrong" is not a defect: it came as a question. Give the card's own content as background, and point it at the previous round's
  commits (`git -C <worktree> log origin/<releasesBranch>..HEAD`) so it amends the work rather
  than re-implementing it. The notes drafts still go through `notes stamp --base
  origin/<releasesBranch>`; this round's Coding Notes account says what was sent back and what
  changed, since `apply` appends it beneath the previous round's. **On any later round of a card
  still open** - a fix round, a tester or reviewer follow-up brief - Internal Release Notes,
  Notes for Testing and the Test Script are **replaced, not appended**: the subagent reads all
  three first (`devops-link get <id>`), `internal-release-notes.md` becomes a complete description
  of how the feature now works across every round so far, and `test-script.md` the whole current
  script for round `<r>`: **every test ID kept** (a dropped test is retired, never deleted or
  renumbered), changed tests tagged `Changed in round <r>`, new ones `New in round <r>`, and a
  `## Changed since round <r-1>` section saying what changed and why, ending in a `Re-run:` line.
  A `New in round <r>` test takes the next unused number and goes at the end of the last group, or
  in a new group after it, because IDs must ascend through the document. The round goes up because
  this fix round is a new build - the only thing that bumps it; a wording fix with no code change
  keeps the round and is a `Wording clarified:` bullet that re-runs nothing. The script is written
  in **format v1.2** (What this round checks, test data made through the screens with Record lines,
  check kinds, one check per step, `screenshot of <what>`, and any `Tip:` lines kept), so a card
  still on a v1 script is upgraded as part of this round.
  `testing-notes.md` stays the summary. All three carry over anything a tester or reviewer added
  to the field. **Draft
  Release Notes is never in a fix round's manifest** - the field holds one customer note and
  nothing else, so an append stacks a second text under `---` where customers read it. Card 21820
  (2026-10-05) is that failure: round 2's hand-built manifest sent `release-notes-round2.md`, an
  internal account of the review, to `Custom.DraftReleaseNotes`, and Internal Release Notes was
  never written at all. If the round changes what the customer note claims, write a full
  replacement `draft-release-notes.md`, leave it out of the manifest, and step 5 flags it.
- Record the task's `subagent_tokens` in `usage-log.jsonl` when it completes.

#### Cards that replace or re-implement an existing screen

A card that ports, rebuilds or makes a new version of an existing form or flow is measured against
the old screen, not its own code (18296 RCA, 21 Oct 2026). On top of the above, the brief requires:

1. **Legacy inventory first.** One row per rule - mode, control enabled/visible, default, exact
   message, setting - each with its legacy `file:line`, written before any code and put on the
   card as its Acceptance Criteria. No signed-off inventory yet → this round writes it and stops
   at a Spec Review task, as step 3d does, reassigned (`devops-link assign <task> --to <email>`)
   to whoever knows the old screen when that is not the Owner.
2. **Tests cite inventory rows** and name real setup data. Never write them from the new code alone.
3. **Pilot first.** A test page or checklist goes to the tester as about 5 tests, one per area;
   fix what they expose before writing the rest.
4. **One card, one branch, one PR** - see *Hard rules*. Review findings never fan out into PRs.
5. **No unverified claims.** Never "confirmed" or "matches legacy" without having run it; write
   "by code reading". This holds for every report and card note on every card (step 5).
6. **Settled facts.** `items\<id>.md` keeps a "Settled facts" section that every brief for the
   card quotes; the subagent returns new ones and the tick appends them, so a later round cannot
   contradict an earlier one.
7. **"New version of a form"** means copy its designer, `.resx` and code, and change only the
   data calls.

### 5. Hand back

**Re-read before every hand-back** (Rupert, 9 Dec 2026): just before the notes, pushes and task
moves below - and before any outcome comment on an inbox item - read the card again
(`devops-link card <id>`: description, Acceptance Criteria, tags, child tasks), its comments and
the task you were handed (`comments <id>`, `get <taskId>`), and the PR's threads
(`pr inbox --pr <prId>`). Anything added since `items\<id>.md` recorded the start - a comment, an
edited field, a new task - is handled in this round, or named in the hand-back comment as not yet
done and why. Never hand back over something you have not read (25482's 11:19 comment was missed on
8 Dec).

**Ask for the work back, never for it to be closed.** Every hand-back comment or task description
that wants a reply says "reply, then assign this task back to Copilot Coding" - never "or mark it
Done". Closing a task is the person's call when they are finished, not an option offered to them.

On subagent success (build passes, tests pass, work committed):
- Notes via `devops-link apply`, with the four-write manifest step 4's subagent wrote (Coding
  Notes `append`, Internal Release Notes, Notes for Testing and Test Script `overwrite`); never
  hand-build one under other file names. Every entry is `"format":"markdown"`. **Run
  `devops-link notes check-tests test-script.md` first**: on errors, send the script back to the
  subagent to fix, once; a second failure leaves the Test Script out of the manifest and flags it
  in the PR description (`apply` would refuse it anyway). Before the real `apply`, dry-run it:
  if the Coding Notes entry shows `storedFormat` `html` with content and the CLI has no
  `existingConverted` key, write that field instead by the interim conversion rule in
  devops-work-item SKILL.md *Markdown for rich-text fields* (convert, then overwrite) and drop it
  from the manifest. Exit 3 means some writes landed
  and some failed - read `results` and retry only the failed entries.
- **Draft Release Notes is written here, separately, and only into an empty field.** Read the
  card's current value (`devops-link get <id> --fields Custom.DraftReleaseNotes`).
  - **Empty** (the normal first delivery): run the shape check on `draft-release-notes.md` - Bug:
    first non-blank line starts `- `; PBI: starts `## `; no line matching `^\s*#\s`, `^[-=]{3,}\s*$`,
    `^\s*(##\s*)?\d{4}-\d{2}-\d{2}`, `Draft Release Notes`, `Cocoder`, `first delivery`, `Round \d`
    or `SUPERSEDES`; no `**`; no `>` on a Bug. Pass → `devops-link update <id> --field
    draft-release-notes --file draft-release-notes.md --format markdown --mode overwrite` with **no
    `--heading`**, so the field holds the note and nothing else (50 of 147 audited drafts needed a
    date, run label or title line deleted by hand - all of them came from `apply`'s heading). Fail →
    have the subagent regenerate the file once against the reference; a second failure skips the
    field and flags it in the PR with the file's contents.
  - **Non-empty** (a fix round, or a human has written it): never write, in either mode -
    overwrite replaces a note somebody may have edited, append stacks a second customer note under
    the first. Skip it and flag it in the PR description with the proposed replacement.
  - An empty `draft-release-notes.md` on a change with no customer-visible effect is correct:
    write nothing and say so in the PR.
- **Customer Summary is written here too, only into an empty field** (Rupert, 2026-10-27). Read
  `Custom.CustomerSummary`; if it is blank, write `customer-summary.txt` (trimmed, one line, at
  most 255 characters - shorten it rather than let the write fail) with a REST JSON patch as the
  bot: `test /rev` then `add /fields/Custom.CustomerSummary`, and read it back. A plain-text field,
  so never `devops-link update` (its merge is built for rich text). If the field already holds
  text, never overwrite it - a person may have written it for the customer. This applies on
  **every** card the loop works - spec rounds, docs cards and inbox tasks included, not only
  coding deliveries: whenever the card is open in front of you and the field is blank, fill it.
  It feeds the customer status report in NCompass Test Tools (Reports area).
- **No unverified claims** in notes, PR description or comments: say "by code reading" for anything
  not run, never "confirmed", "no longer happens" or "matches legacy" without a run or a tester's result.
- **Instruction-file changes go to the schema branch, and nowhere else.** If the work produced a
  change to `CLAUDE.md`, `.github/copilot-instructions.md` or `.claude/rules/`, keep it **out of
  the card's commit** and put it through the schema worktree instead — `schema worktree`, apply
  just those hunks, `schema commit --message "<id>: <what the rule now says>"`. No PR, no
  docs-only branch, nothing on the feature branch: the forward merges carry it up through the
  newer releases exactly as they carry a schema step, and `schema commit` refuses any path that
  is not on the allowed list so nothing else can ride along. This is the rule that stopped one
  instruction change needing a draft PR per live release (card 20583 took four).
- `git -C <worktree> push -u origin feature/<id>-<slug>`
- **Exactly one PR, to the card's own base branch** - the schema branch for a placeholder card,
  retargeted (if at all) only when its Merge task is completed. Not one per live release, and not
  one per part of the work — see *One card, one branch, one pull request* in **Hard rules**. If
  the change looks as though it ought to reach other releases too, that is what the forward merges
  are for; say so in the PR description rather than opening a second one.
- `devops-link pr create <id> --target <releasesBranch> --file <file>` **run from the worktree**
  - a draft by default, linked to the card, attributed to the bot (it uses `DEVOPS_LINK_PAT`,
  where `az repos pr create` attributed to the human even with `AZURE_DEVOPS_EXT_PAT` - PR 3430).
  The source defaults to the worktree's current branch and must be the card's own
  `feature/<id>-...` branch; the title defaults to `<id>: <repo>: <card title>` (`NC`, `ST`,
  `NCM`, `WaS`, `API` - so a card's PRs in several repos tell apart), so do not pass `--title`
  unless the title really must differ, and keep the repo tag if you do. The description file is
  the Coding Notes account (what was done, what was verified, judgement calls) plus any flags
  (schema migration touched, Draft Release Notes skipped, screenshot check impossible, and on a
  placeholder card one line saying the target is the schema branch until the Merge task chooses
  the release), and is
  refused over 4000 characters rather than truncated. Schema-migration changes get a
  **SCHEMA MIGRATION** line at the top. Re-running after a crash is safe: an active PR on the
  same branches is reported as `alreadyExists: true`, exit 0, with its URL.
- **If the PR create fails**: retry once. If it fails again, the branch is pushed and the work
  is safe - record the state in `items\<id>.md`, retag `--remove cocoder-in-progress --add
  cocoder-questions`, comment on the card that the branch is pushed and the PR needs creating by
  hand, and move on. **Never leave `cocoder-in-progress` on a card after the tick moves past it**
  - every exit from step 5, success or failure, ends with a truthful tag.
- **On a fix round, do not create a second PR while the first is still open.** The recorded
  `pullRequests` entry decides it: `status: "active"` means the push has already updated that
  PR, so record its URL and move on; `completed` or `abandoned` means this round goes out on its
  own, so create a fresh draft PR from the same branch exactly as above and say in its
  description which PR it follows. An `unreadable` status is neither: create nothing and finish
  through the PR-failure path above - the branch is pushed and safe, and a person can see in one
  glance whether the PR still exists, where this tooling cannot.
- On success, tag: `--remove cocoder-in-progress --add cocoder-review`. Record the PR URL in
  `backlog.json` and the item note.
- **Delete the local feature branch** once the PR exists (`git -C <worktree> checkout --detach
  origin/<releasesBranch>` then `git branch -D feature/<id>-<slug>`) - the branch lives on
  origin now, and 73 stale locals accumulated before this rule existed.
- **Create the child tasks** (below). Developers here work from tasks in *Ready to Start*
  or *In Progress*, so a card with no tasks is invisible to them.
- **Check the KB — Product Backlog Items only** (below). Skip it silently for Bugs.

### 5a. Child tasks - required on every card the loop works

The board expects a task breakdown per card. Create exactly these five, after the PR exists (a
step 3e documentation card has no PR and gets only its `docs-review` task):

| Kind (`devops-link task`) | Title prefix | State | Assigned to |
|---|---|---|---|
| `coding` | Coding | **Done** | **Copilot Coding** (`cocoding@findesolutions.com`) - this loop did the coding |
| `code-review` | Code Review | **Ready to Start** | the parent's Assigned To (CLI default), `--standing-description` |
| `test` | Test | To Do | `dfogarty@findesolutions.com` for NCompass cards **including Anywhere, NCM and WAS** (user, 2026-09-24), `jlane@findesolutions.com` for Sync Tool cards; `--standing-description` |
| `merge` | Merge after Testing Completed Successfully | To Do | the parent's Assigned To (CLI default), `--standing-description` |
| `release-notes` | Update release notes | Ready to Start | `rhw@findesolutions.com` |

**Test, then merge (lead, 2026-10-05).** A pull request is not completed when the review
passes; it is completed after testing passes. The three middle tasks carry that as a chain, and
`--standing-description` writes the words (`STANDING_DIRECTIONS` in
`src/core/workItemTasks.ts`, one source for every flow): the reviewer reviews, sanity-checks
locally, activates the Test task and **does not merge**; the tester, on success, activates the
Merge task; the developer completes the pull request and closes it. Nothing else stops a
reviewer completing the PR on the spot, so the Merge task is never skipped. Pass
`--description` as well where a round has something specific to say - the standing text is
appended after it.

**On a placeholder card the Merge task is also where the release is chosen**, and its standing
text is the checklist: forward merges current → choose the release → retarget the PR if that is
not the schema branch, checking it merges with `git merge-tree --write-tree` → complete it →
`devops-link update <id> --field Custom.CodingVersion --value "<NN.MM>" --mode overwrite` → the
release-notes draft keyed on that version. Until then the card reads
`Next Release After Tested OK`, and this loop never writes the real version.

**A schema change is tagged, on the card and on its Test task.** After the PR exists, from the
worktree:

```
devops-link schema touched <id> --branch <releasesBranch>        # read-only; --feature defaults to the checkout; the schema branch on a placeholder card
```

If `touched` is true: `devops-link tag <id> --add SchemaChange`, `devops-link tag <testTaskId>
--add SchemaChange`, and create the Merge task with `--schema-change` so its direction says to
confirm the step is on the branch being merged into - the schema branch, or the chosen release
once it is merged forward. The read is history-based, not a diff: once the base branch has been
merged back into the feature branch the migration file drops out of the PR's diff, while a
cherry-picked step is still in the branch's own commits and the base's copy (the schema branch's
own reservation, on a placeholder card) still names the card. Record `schemaTouched` in `items\<id>.md` so a resumed tick does not
re-run it.

`compile-code` and `internal-release-notes` are **not** wanted as *Tasks* - do not create them;
`merge` is what replaced `compile-code`. That is about the task breakdown only: the Internal
Release Notes **field** is still written on every delivery (step 4's four drafts).

Mechanics (full detail in the `devops-work-item` skill's references/tasks.md):
- Create with `--state "To Do"`, then transition - a Task cannot be *created* in `In Progress`
  or `Ready to Start`.
- Override assignees afterwards with `devops-link assign <taskId> --to <email>` - the Coding task
  to the bot, the Test task to its tester. Idempotent, and attributes to the bot. **Nothing is
  cleared here now**: every one of the four names somebody, or names nobody only because the
  parent did.
- **The Coding task records that this loop did the coding, and is closed here.** The code is
  written, built and pushed as a draft PR by the time these tasks are created, so a Coding task
  left open on a developer's list asks them to do work that is already done - and the board then
  reports coding outstanding on a card that is waiting for a reviewer. Assign it to the bot and
  close it:

  ```
  devops-link task coding <id> --state "To Do" --description "<one line: what was built, and the PR URL>"
  devops-link assign <taskId> --to cocoding@findesolutions.com
  devops-link task coding <id> --state "Done"
  ```

  **When a card genuinely needs a developer to write code, a person adds a Coding task by hand** -
  that is their call, not this loop's, and it arrives through the inbox like any other hand-over.
- **Closing it is safe against the inbox**: the inbox lists only tasks assigned to the bot in
  `Ready to Start`, and never one the bot itself last changed, so a `Done` Coding task on the
  bot's name cannot queue the card back to this loop.
- **If a Coding task is already open** - a developer started one, or a previous round left one -
  `task coding` reuses it rather than creating a second, so the sequence above closes *their*
  task and takes their name off it. That is the intended outcome (the coding is finished), but it
  is a person's task changing hands: name the task id and who held it in `items\<id>.md` and
  in the Code Review task description, which is where that person will next look.
- **The Code Review task is the hand-back**, so it carries what the Coding task used to say: read
  the implementation, run it locally, nothing was verified against a live database - and now the
  "activate Test, do not merge" direction. `--standing-description` on the `To Do` call writes
  all of that; then move it to `Ready to Start`. It goes to the parent's Assigned To, which is
  the CLI default - do not clear it. Then send the Teams message (*Handing the review back*,
  step 4, below) to that person.

  ```
  devops-link task code-review <id> --state "To Do" --standing-description [--description "<round-specific>"]
  devops-link task code-review <id> --state "Ready to Start"
  devops-link task test        <id> --state "To Do" --standing-description
  devops-link task merge       <id> --state "To Do" --standing-description [--schema-change]
  ```
- **The Code Review description opens with a spot check** (Rupert, 9 Dec 2026): the few minutes'
  run-through the developer would have done had they written it. *Spot check*, below.
- **A parent with no Assigned To leaves the Code Review task unassigned.** Do not pick a reviewer:
  record it in `items\<id>.md` and say it in the step 7 report, so a person puts a name on it. A
  guessed reviewer is worse than a visible gap.
- **Calibration line, in the Code Review and Test task descriptions**: one sentence asking the
  person to note the actual minutes spent in a comment when they finish. The card carries
  estimates (`devops-link estimate`), and estimated-vs-actual is the only way the anchor
  tables in the `backlog-survey` rubric get better. Never write actuals INTO the estimate
  fields - they are named Estimated, and overwriting them destroys the comparison.

**On a fix round, close the send-back first, then raise the review and test tasks again with a description
each. Never raise a second Coding or Automated Testing task** (Joe, 2 Dec 2026, Rupert agreed 3 Dec: a card
with many rounds became a wall of Done Coding tasks and the live ones were hard to find). Find the card's
existing bot-owned `Coding - ...` task (`tasks[]` in the `card` output, any state) and add a comment for this
round to it - "Round N (task <sendBackId>): <what changed, one line each>; head <sha>, PR <id>" - leaving it
`Done`. Do the same on its existing `Automated Testing - ...` task for a new automated run. Create either
only when the card has none yet.

```
devops-link task review-changes <id> --state "Done"      # whichever one was raised
devops-link task failed-testing <id> --state "Done"
devops-link comment <existingCodingTaskId> --value "Round N (task <taskId>): <one line each>; head <sha>, PR <id>"
# Code Review - see "Handing the review back" below: reuse the open one, else create
devops-link task test        <id> --state "To Do" --standing-description --description "<what to retest: the Test Script's Re-run line>"
devops-link task merge       <id> --state "To Do" --standing-description [--schema-change]
```

**Handing the review back** (team process, 9 Dec 2026). The reviewer keeps one Code Review task
across rounds:

1. **An open Code Review task** (To Do, Ready to Start or In Progress - `tasks[]`): reuse it. Never
   call `task code-review --state` on it blind. Run `devops-link state-history <crTaskId>`: its
   `reviewHandBackState` is **In Progress** when the reviewer had started it (set it back to To Do
   meaning "put it back In Progress when I can carry on") and **Ready to Start** when they never
   had. Post the round comment (below), then `devops-link state <crTaskId> --state "<reviewHandBackState>"`
   - skip the state call if it is already there. Its assignee stays as it is.
2. **No open one** (none, or only Done/Removed - never reopen those): create it with the two
   `task code-review` calls (`--state "To Do" --standing-description --description "<this round>"`,
   then `--state "Ready to Start"`), assigned to whoever raised the send-back
   (`devops-link assign <crTaskId> --to <send-back createdBy>`) - they asked, so they check it.
   A tester's `Failed Testing` send-back keeps the CLI default (the parent's Assigned To).
3. **The round comment** on the Code Review task, as HTML with a real @-mention of the reviewer
   (`<a href="#" data-vss-mention="version:2.0,<System.AssignedTo.id>">@<Name></a>`, read it back),
   so they get an email: the round, what changed (one line per item, and "replied on N PR threads"),
   head commit, PR link, the standing "read it, run it locally, nothing was verified against a live
   database" line and the minutes line.
4. **Teams**: `node C:UsersRupertWoolger.claude
compass-backlog	eams-notify.js --to <reviewer email>
   --title "Review handed back: <card id> <short title>" --text "<round N: one or two lines on what changed;
   your review is <state>>" --url <Code Review task URL> --link-text "Open task <crTaskId>"`. It only sends
   to people listed in `teams-notify.json` (Neil and Ian asked, 9 Dec 2026), and does nothing until
   Rupert has set `TEAMS_NOTIFY_WEBHOOK`. Run it for **every** hand-back that puts a task on a
   person's list - first delivery, fix round, Queries, Spec Review - with that task's link; a
   `skipped` or `failed` line never blocks the hand-back, but say `failed` in the report.

The previous round's Merge task is `Done` or `Removed` only if somebody merged or abandoned,
which a fix round means they did not: `task merge` finds the open one and reuses it (reporting
`descriptionIgnored`), so a card going round twice still has one Merge task. The SchemaChange
tag, once on, stays on.

`--description` is written only on create, so it goes on the `To Do` call. If `tasks[]` in the
`card` output shows a Coding task still open - the developer left theirs `In Progress` and sent
the card back - skip the `To Do` call: `task coding` reuses the open task, so the `assign` and
`Done` calls close the one they already have and the `To Do` call would only lose the
description. Say whose task changed hands, per the reuse rule above. Reuse the previous
round's `Test - ...` assignee when it named one (`tasks[]` shows who), and the previous
`Update release notes - ...` task if it is still open - `task release-notes` finds it - rather
than raising a second. The Code Review description carries this round's defects *and* the same
standing instruction as a first delivery: read it, run it locally, nothing was verified against a
live database.

#### Spot check on the Code Review task (Rupert, 9 Dec 2026)

A short run-through for the reviewer: "go here, look at this". **Few words, numbered steps, no
paragraphs.** Shape (the 24432 example Rupert approved):

```
**Spot check - about <n> min**

**Set up**
1. Close NCompass. Run `spotcheck-<card>.sql` on NCompassSpotTest. It adds <records, by name>.
2. Build `<branch>`, then start NCompass on NCompassSpotTest.

**Check**
1. _<Menu> > <Screen>_: <one action>.
   - <what you should see>
2. ...

**Code worth a look**
- `<file>`: <one line on why>

**Finish**: close NCompass and run `rollback-spotcheck.sql`.
```

- **3 to 6 checks**: the change's main path and its riskiest edge, not the whole Test Script.
  Real menu and control names from the designer files.
- **Every "what you should see" is something seen on this build** - the automated run, a harness,
  a screenshot. A time is a measured number. Not seen → leave it out; never estimate.
- **Code worth a look**: 1 to 3 files, the heart of the change.
- **Data**: `node C:\Users\RupertWoolger\.claude\ncompass-backlog\spotcheck\make-spotcheck.js <card>
  <setup-<card>.sql | -> <outDir>` builds `spotcheck-<card>.sql` (save or roll back to the
  NCompassSpotTest checkpoint, then the card's seed) and copies `rollback-spotcheck.sql`. The seed is
  the Test task's `setup-<card>.sql` (its rules apply); it runs on the shared template's schema
  *before* the card's build upgrades it. No data needed → `-`. Attach both files to the Code Review
  task (`node C:\Users\RupertWoolger\.claude\ncompass-backlog\test-scripts\tools\attach.js <crTaskId> <files>`).
- **Writing it**: the description is Markdown, so after the `task code-review` calls run
  `update <crTaskId> --field description --file <desc.md> --format markdown --mode overwrite`, with
  `desc.md` = the spot check, a `---` line, then the standing text the create wrote (read it with
  `get <crTaskId>`).
- **Fix round on a reused Code Review task**: the spot check covers this round's change only. It
  goes in the hand-back comment, below the @-mention, with regenerated attachments.
- **Shared template**: developers restore it as `NCompassSpotTest`. Its location is due from
  Rupert; until then the files are still attached and the script says what is missing.

### 5b. The KB check - PBIs only

A delivered PBI is the moment its documentation may have gone stale, and unattended is exactly
when that gets forgotten. Run `devops-link docs search` on the module name and the card title.

**In-flow KB draft (Rupert, 2 Dec 2026).** When the search says a page must be written or refreshed (the second and
third cases below), and the round built the card, launch the KB draft agent once the branch is pushed - Opus, effort
medium, `references/kb-draft-brief.md`, giving it the card, worktree, branch, head, target, Test Script draft, the
decision (`refresh <pageId>` or `new <bookId>`) and the reader. It runs the feature, writes the page and takes marked-up
screenshots into `~\.claude\ncompass-backlog\kb-drafts\<card>\`, but publishes nothing: the page goes live at step 3e
after the merge, from the draft, so it describes what was finally merged. This is cheaper than writing it later: the
feature, its build, a test copy and the Test Script walkthrough are all to hand now, where a docs card after the merge
surveys the code again and the screenshots needed a second launch. Its `findings` are defects: treat them as a
pre-review test failure (fix round). With a `KBDRAFT READY` draft, **do not refresh the page now** - raise (or reuse)
the `kb-documentation` card with the draft folder in its description, and record `Update KB --state Done` naming the
draft and that card. A later fix round re-runs the agent only when its commits touch a file in the draft's `covers`.
With `KBDRAFT NONE`, or no draft (lock never free, agent failed), the cases below apply unchanged:

- **A page covers the module and this change does not alter what it says** — nothing to do.
  Record `Update KB --state Removed` naming the page, so the judgement is on the card.
- **A page covers the module and this change makes it wrong or incomplete** — **refresh it**,
  then hand the refresh to a person:

  1. `docs get <pageId>` for the body, its authored `format` and its `updatedAt`.
  2. Revise the affected passages only. **Carry every existing `<img>` across verbatim** — the
     page is the documentation of a WinForms app and its screenshots cannot be retaken
     unattended, so a regenerated body that drops one is refused outright (and should be: fix the
     body, never reach for `--drop-images`, which is not this loop's to use).
  3. `docs update <pageId> --mode overwrite --base-updated-at <from the read> --dry-run`, read
     `merged` (**`--mode` defaults to `append`**: a full revised body without `overwrite` is added
     after the old one and doubles the page - #21472, 2026-09-24; `merged` must be the length of
     your body, not old + new), then the
     real write. Write the field the page's `format` names — sending `html` to a Markdown-authored
     page discards its source and cannot be undone.
  4. `devops-link task docs-review <id> --state "Ready to Start"` — to the card's **Owner**, the
     person the work was for, with a hyperlink to each page touched and a short paragraph on what
     changed. `Ready to Start`, not `To Do`: this is a hand-back to somebody's queue, the same as
     the Code Review task.
  5. `Update KB --state Done`, naming the page and the review task.

  The page is stamped `requiresreview` by the CLI automatically; add the "Under review" note and the
  `review-card=<card url>` tag in the same write (references/kb.md in the `devops-work-item` skill),
  and say in the `docs-review` task that the reviewer removes the note and both tags. **Note that the stamp marks a
  page without hiding it** (raised on task 21100, undecided): the refreshed text is live to
  customers from the moment it is written, which is why step 4 is not optional and why a refresh
  is confined to passages this card actually changed. Do not rewrite a page wholesale because it
  reads untidily.
- **Nothing covers it** — raise the documentation card, per the `devops-work-item` skill's
  references/kb.md *When nothing documents the module*. Query for an open `kb-documentation`
  card first: this loop works a queue, and without that check a run of cards against one module
  raises one apiece. Writing a module up from nothing is **not** this card's job — it is a card's
  worth of work, done by that documentation card at step 3e once this card's PRs have merged.
- `excluded` non-zero means customer copies were dropped from the results. Note the count; never
  reach past it.

**Record the outcome as an `Update KB` task on the card** — not only in `backlog.json`, which is
one machine's cache. This is the same convention a person already uses for
`Update release notes - <parent title>`, and it exists because the decision used to be thrown
away: on 2026-09-24 the runner's state held a KB outcome for 133 items while only **1 of 28**
delivered pull requests mentioned the knowledge base and the cards carried nothing, so nobody
reviewing a card could tell "the page covers this and is still accurate" from "nobody looked".

```
devops-link task update-kb <id> --state Done|Removed --description-file <f>
```

- **`Done`** — the knowledge base question is answered and nothing further is owed by this card:
  a page was written (`/wi-done` only), or a `kb-documentation` card was raised, or an open card
  already covers it.
- **`Removed`** — no change was needed: nothing user-visible, or the page covers it and is still
  accurate.
- The description carries the reasoning — page ids and names, the card raised, what was decided.
  The CLI **refuses a blank one**, and refuses to leave the task open: an empty task reads on the
  board as a decision taken while recording nothing, which is the failure this replaces.
- The task is assigned to the bot that made the call. That cannot feed the inbox, which wants
  `Ready to Start` **and** a last changer who is not the bot.

Keep the `backlog.json` note too, under the key **`kb`** — one key, not the six
(`kb`, `kbCheck`, `kbCard`, `kbCardRaised`, `kbFinding`, `kbPage`) that made this uncheckable.

**`docs update` on an existing page is allowed in this loop; `docs create` and `docs images` only on a
`kb-documentation` card (step 3e).** Refreshing a page a person already wrote is a bounded edit whose every guard still
holds — the image-loss refusal, the authored-format rule, the `--base-updated-at` check, the
`requiresreview` stamp and the `Manual Update Only` exclusions. Creating a page is not bounded:
it means surveying a module and taking screenshots from a running application, which is a card - or a draft written
in-flow (above) that the card publishes. `docs images` uploads captures from a run on a test copy, never a live screen.

### 5c. Blocked cards - raise a Queries task

Whenever a card is parked on `cocoder-questions` (here or in triage), also create a task
titled `Queries - <parent title>`, state **Ready to Start**, assigned to the parent's
Assigned To, with the open questions in its Description (`devops-link task queries <id>` handles
the find-or-create; create `To Do` then transition). Without it the blocked card never surfaces
in anyone's task list. The description mechanics are in the `devops-work-item` skill's
references/tasks.md; both the comment and the task description end by asking the reader to
**assign the Queries task back to Copilot Coding** once they have replied - the
hand-over is what puts the card in the inbox (step 2a). A parent with no assignee leaves the
task unassigned (the CLI no longer falls back to the bot: a task assigned to the bot now means
"act on this"). After the writes, record the card's `changedDate` as `lastSeenChangedDate` in
`backlog.json` - the baseline step 2b compares against.

### 5d. Schema sync blocked - raise a merge-schema task

**Explicit-version cards only.** A placeholder card is based on the schema branch, so there is
no second branch for a person to merge: a conflict syncing its own base is a stale branch, and it
goes through step 6 with the conflicting files named in the comment. When the subagent returns
`schemaSyncBlocked` (step 4) on an explicit-version card, the feature branch cannot take the
schema branch without a person: the merge conflicted, or the schema branch is a later release
than the card's. Push the branch as it stands (feature work only, no schema change), then:
comment on the card quoting the sync JSON's `message` and `conflicts`, naming the schema
branch and the card's release branch; retag `--remove cocoder-in-progress --add
cocoder-questions`; and create the task with `devops-link task merge-schema <id> --state "To
Do" --description-file <pointer.md>` then `--state "Ready to Start"`. It is assigned to the
card's Assigned To, else its Owner (the CLI does that itself), and the description asks them to
merge `origin/<runSchemaBranch>` into the feature branch, push it, and **assign it back to
Copilot Coding**. Record `schemaSyncBlocked` and the task id in `items\<id>.md`,
write the card's `changedDate` as `lastSeenChangedDate`, and move on to the next card. Reset
the worktree as step 6 does. The card comes back through the inbox (`merge-schema` reads as
`build`) or through the 2b fallback when the task is Done; either way it resumes as a fresh
build on its existing branch, starting with `schema sync` again.

### 6. Degrade cleanly

If the subagent cannot finish (missing information, unbuildable area, scope explosion, build
still failing after its three bounded attempts): post a comment saying exactly what blocked it,
retag to `cocoder-questions` (blocked on the user) or `cocoder-other-dev` (genuinely unsuitable),
reset the worktree (`git -C <worktree> checkout --detach origin/<releasesBranch>` and delete the
local branch; push nothing), and note the attempt in `items\<id>.md` so a retry starts informed.

The same applies when **the loop's own steps** fail mid-card (a write refused, a push rejected):
finish with a truthful tag and a recorded state, per the step 5 failure path. Never leave
`cocoder-in-progress` on a card the loop is not actually working.

### 7. Report

**Write the run-log entry first** - one `entries` document on the Run Log page
(`config.runLog.artifactUrl`, via `ArtifactData`) for every card the tick exited, whatever the exit:
delivered, fix round, PR-comment round, inbox item, spec written, parked on questions, passed to another
developer, already fixed, skipped at a gate, degraded. Its `outcome` is the chat line below and its
`summary` is the account Rupert would otherwise scroll back for (the subagent's returned summary, the
questions asked, the reason for the retag), with the PR, who now holds the card and the tokens spent.
Fields, kinds and the exact write are in [references/run-log.md](references/run-log.md). Non-card events
he would want to see - a Decision Queue answer actioned, a branch cut, a done-check that moved cards, a
pause - get an entry too; a quiet tick writes nothing. The page is his view of the run, so a tick that
delivered a card and wrote no entry is as incomplete as one that left `cocoder-in-progress` on; but a
failed write never stops the tick - note it in `items\<id>.md` and carry on. Never write to the page's
`reviews` collection: that is his.

Then update `backlog.json` (projected write, not a full rewrite from context). Every
`dashboardEveryNItems` completions (or whenever a pause begins) regenerate and republish the
dashboard per the `backlog-triage` skill, built from a projection of `backlog.json`, not from
the whole file in context. In `/loop`, schedule the next wakeup: items still listed by either
inbox → immediately (no interval); new work due → `minMinutesBetweenItems` or the governor's stretched
interval; nothing to do → `inbox.pollMinutes` inside `inbox.hours`/`days`, else
`queue.pollMinutes`; paused → past `pausedUntil`. Keep the per-tick chat report to **one line
per card** - item, outcome, PR link, tokens; a skipped card gets half a line. The full account
already lives in Coding Notes, the PR, `items\<id>.md` and now the run-log entry; a fifth telling
in chat is the context cost that makes compaction fire.

A single-card run stops here: report and end, with no wakeup scheduled and no next card.

## Hard rules

- **Front desk, up to six agents at once (Rupert, 9 Dec 2026).** This session talks to Rupert, takes work and
  hands it out; it does not do the work. Anything needing more than three or four tool calls - a fix round, a
  build, a review, research, a measurement - goes to a background agent, so every turn stays short: new work is
  only taken between turns, and long turns are why hand-overs waited until the evening (25 Nov-9 Dec: median pickup
  19 min, but 1 in 4 waited over 2.5 hours). At most six agents run at once (`config.paulStatus.agentCap`; the
  dashboard shows the count), never two on one card, each in its own worktree, building one at a time under
  `C:\Temp\nc-build.lock`. Before starting a fifth or sixth, check tick's `tidy` free-space line: under ~20 GB,
  clear idle `bin`/`obj` first. Approvals and questions for Rupert stay here - an agent asks through its report.
- **One card, one branch, one pull request.** A card's work is not divided into several cards or
  several PRs, and a change is **never fanned out across release branches** as its own PR per
  release — the card's Coding Version names exactly one base branch (the schema branch for a
  placeholder card), and the forward merges carry
  it up from there. Card 14196 collected four open PRs from one branch this way, and 14453 three.
  Reviewing one change four times is not four reviews, it is one review nobody finishes. The only
  exceptions:
  - **the user asked** for it to be broken up, on this card;
  - **the pieces land in one master PR** — feature branches merging into a single integration
    branch that carries the one PR a person reviews;
  - the work is **genuinely large and ships in independent sections**, each useful on its own and
    releasable without the others. Cutting one card into two that must ship together is not this:
    it doubles the review and the merge, and neither half can go out. When it really is this,
    **propose it and let the user settle it** before creating anything — the same restraint that
    keeps `docs book` out of the page flow.

  A card too big to deliver whole is a **finding, not a licence to split**: say so, leave it
  queued, and let a person decide. **A `tokenLoad` that will not fit the budget is never a reason
  to split** — that is the loop's constraint, not the work's, and it is what actually drove both
  recorded splits (20104 was cut into four cards because an answer took it to 1200k and past the
  weekly floor; 20570 into three because it was the largest estimate on the board). Step 1
  already has the right answer for a card that does not fit: leave it queued with a note. Raising the documented sibling cards is untouched by this —
  a `kb-documentation` card or a `guide-finding` bug is work that came *out of* the card, not a
  section of it.
- Never push to or branch from `master`. The base branch always comes from the card's
  Coding Version: a numeric version via the NN.MM → releases/NNMM mapping, the placeholder
  `Next Release After Tested OK` (or an empty field, which gets the placeholder) via
  `runSchemaBranch`. It must exist on origin before any work starts, and a non-empty value is
  never overwritten by this loop.
- Everything mutating happens in the worktree, never the main checkout.
- **A feature branch is never at `ReleaseStage "R"`.** Merging a released `releases/<N>` into one
  (schema sync, conflict fix, catching up) carries the release commit's `"R"` and `BuildNumber 0`
  with it: put both back (`"PR"`, `Nothing`) in the same merge commit, and never open or retarget a
  PR into a released branch unless the card is a hotfix for that release.
- PRs are always `--draft`. Merging is the user's act, always.
- A card the user has re-tagged mid-run belongs to the user: abandon quietly, reset the
  worktree, move on.
- **Never write the Billing field, on any path.** `update` and `apply` refuse it outright, and
  the spec round does not change that: moving a card off `To Spec` accepts a quote on a
  customer's behalf, which is a person's act. The specification is produced; the commercial
  decision is left where it belongs.
- **Never write Acceptance Criteria on a coding round.** The spec round writes it and the Owner
  edits it; from then on it is the agreement the work is measured against, and a card that
  rewrites its own requirement can never be found to have missed it.
- Exit code discipline: **2 from a devops-link gate is a clean skip; 1 is an infrastructure
  problem — pause and investigate rather than churning through the queue against a broken
  service.** In a single-card run a 2 is not a skip but the end of the run, reported.
- A single-card run never triages, never picks and never schedules a wakeup. Its writes are the
  same writes, so it needs the same permission mode.
- **Never leave a task assigned to the bot in `Ready to Start` after the tick has looked at it,
  and never work one without moving it to `In Progress` first.** The inbox has to be truthful
  the way the `cocoder-in-progress` tag has to be: a person is reading it as "Cocoder has this".
- **A `paul-questions` task belongs to the fast lane.** A tick never takes it, closes it,
  reassigns it or codes from it, and the fast lane's agents never change its state either: it stays
  In Progress on the bot for as long as the card is in testing.
- **A coding-style rule asked for by another developer needs Rupert's confirmation first.** When a
  review comment, PR thread, send-back task or other feedback asks for a new or changed
  coding-style rule (naming, prefixes, string building, types, data access, layout conventions),
  or says the instructions already hold one the loop cannot find, do not add, change or remove it
  in any knowledge file (the repo's `copilot-instructions.md`/`CLAUDE.md`/`.claude/rules`, a skill
  or memory), and do not sweep it across code beyond the lines that reviewer flagged on their own
  PR, until Rupert confirms. Put it to him on the Decision Queue (or in chat when he is there),
  quoting the request and the exact rule text it would add or change, and tell the reviewer in
  the reply that it is with Rupert. Meanwhile fix only the flagged lines - and hold even those if
  they contradict a rule already in the instructions. Fix-round briefs carry the same limit. Why:
  a reviewer's "no type prefixes" note was landed on 5 Nov without asking, contradicted a core
  house rule, and on 10 Nov an agent stripped prefixes across PR 3911 because of it.
- **Never leave a claimed pull request thread without a reply, and never resolve one.** The reply
  is the only thing that takes a thread off the list, so silence means it comes back every tick
  for ever; and resolving is the reviewer deciding they are satisfied, which is not the loop's
  call to make. `pr reply` cannot resolve, by design — do not work around it.

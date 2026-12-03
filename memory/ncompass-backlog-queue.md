---
name: ncompass-backlog-queue
description: "The autonomous backlog triage/work system - state folder, skills, tag vocabulary, worktree, and the stale-master trap (PRs target releases/NNNN)"
metadata: 
  node_type: memory
  type: project
  originSessionId: 55585134-b7f5-4a2e-b807-7d525d72636b
  modified: 2026-10-10T07:37:12.683Z
---

Built 2026-08-18 to triage and work ~700 DevOps backlog items unattended (plan: `~\.claude\plans\i-ve-got-a-backlog-twinkly-wand.md`).

- **`master` is stale (last commit 2022). Never base work on it.** Feature branches fork from and PRs target the active release trains `releases/NNNN`. The base branch comes from the card's `Custom.CodingVersion` field: "11.17" → `releases/1117` (strip the dot). **Since 2026-10-10 there is no per-run default version**: an empty field gets the placeholder `Next Release After Tested OK` written and the card is based on the schema branch (`runSchemaBranch`); `TBC`/junk is parked with a question. A version whose releases branch doesn't exist on origin = report on the card and skip, never guess. See [[ncompass-pending-version-flow]].
- State folder: `C:\Users\RupertWoolger\.claude\ncompass-backlog\` — `config.json` (saved query id REQUIRED before triage; budgets null until calibrated against /usage), `backlog.json` cache, `items\`, `batches\`, `usage-log.jsonl`, `settings.local.proposed.json` (permissions the user must apply themselves — the classifier rightly blocks Claude writing its own permissions).
- Skills (user-level): `/backlog-triage` (classify + tag cards) and `/backlog-run` (one item per tick; run via /loop for 24/7). Azure DevOps tags are the queue's source of truth; local state is only a cache. **The prefix is `cocoder-`, not `claude-`** (renamed by `migrate-cocoder-tags.js`; this note said `claude-` until 2026-08-31 and was wrong): `cocoder-ready-opus`, `cocoder-ready-fable`, `cocoder-questions`, `cocoder-other-dev`, `cocoder-in-progress`, `cocoder-review`, `cocoder-skip`, `cocoder-priority`.
- Agent worktree: `C:\Work\nc-agent` (created via `git worktree add`, detached). All implementation happens there, serially — parallel builds collide on the shared `C:\Temp\NCompass` Debug output, and devops-link session.json is per-working-directory.
- Q&A channel: questions are posted as card comments + `claude-questions` tag; user answers in a card comment; `/backlog-run` polls comments of blocked cards whose ChangedDate moved.
- Usage limits (corrected 2026-08-27 from the /usage panel): there is a shared Session (5hr) bar, a shared Weekly (7 day) bar, **and a separate "Fable 5 limit" bar** — Opus/Sonnet subagents draw only on the shared pools, so when the Fable bar is high, keep Fable for orchestration and push workers to Opus (the 2026-08-27 guide sweep ran 14 Opus workers ≈2.58M tokens ≈ +9% weekly, Fable barely moved). No official percent-used API for scripts; the guard is budget-file + reactive pause on limit warnings.
- **Dashboard artifact is HTML, not the skill's dashboard.md**: publish source is `ncompass-backlog\dashboard.html` (designed page, stable URL https://claude.ai/code/artifact/0e805cbe-ee2c-4aa1-90b4-bb456520c1de, favicon 📋). Update that file and pass the `url`; publishing dashboard.md would downgrade the artifact to a plain markdown render. dashboard.md stays as the local state record. **Do not run `gen-dashboard.js` to refresh it** — it writes the same `dashboard.html` filename but emits a much smaller triage-only page, clobbering the rich survey dashboard (happened 2026-09-02 and once before); back the file up before running either generator.
- **Calibration (2026-08-18, first full run)**: 4 Opus-tier cards implemented in one 5-hour window cost ~493k subagent tokens, ~123k per card (range 97k-152k); the whole session including triage of 5 cards was ~753k. Triage pass 1 was ~9k/card, pass 2 code recon ~41-120k/card. Use these to fill the null budgets in config.json.

KB drafting cost (19741, 2026-09-02): ~205-290k opus tokens per research agent covering 1-5 carriers each (1.30M for 18 pages). Budget for it when a user asks for KB pages in-run; it can dwarf the code work (192k).

**Send-back (Review Changes) cards can never be picked by a queue sweep** (found 2026-09-07 on
18995 / 20266 / 20467). The saved query `bed6d905` is a WorkItemLinks query with
`mode(DoesNotContain)` over `Target.State NOT IN ('Removed','Done','To Do')`, and a source clause
of `State NOT IN ('Removed','Done','In Progress') OR AssignedTo = ''`. A card that has been sent
back is In Progress + assigned to the developer AND carries an open `Coding - Review Changes -`
task in `Ready to Start`, so it fails both clauses. On top of that step 3 only picks
`cocoder-ready-*`/`cocoder-priority`, and a sent-back card carries `cocoder-review`. The designed
route for a fix round is `/backlog-run #<cardId>` — the single-card path skips steps 2/3 entirely
and 3b detects `openReviewChanges`. Only `Done`/`Removed` are terminal in devops-link
(`isTerminalTaskState`), so a task parked in `To Do` still counts as an open send-back.

Sibling defect tasks raised by testers only reach the run if titled exactly
`Coding - Failed Testing - <parent title>` (`TASK_KINDS` prefix match). 20446 was titled
"Coding Failed - …", so `kind` came back null and nothing in a run would have read it — a
send-back that says "see #20446" points at something the loop never opens.

**Answered-questions pickup has never fired either** (verified 2026-09-07): the same query
shape hides 16 of 26 open question cards, and for the 10 visible ones no `lastSeenChangedDate`
baseline was ever written, so "no baseline" read as "no movement" — ≥15 answered cards (17277,
14196, 14028, 14453, 14802, 16004, 17278, 17415, 19107, 17468, 19946, 20009, 20622, 20623, 1283)
sat untouched while ticks reported "no replies". **BUILT 2026-09-07 (DevOps-Link commit on feature/swtch-to-cocoder-and-support-estimates, tracked on PBI 20583): the Cocoder inbox** — a Task assigned to *Copilot Coding* in *Ready to Start* is read
with its parent (`@Me` resolves to the bot under `DEVOPS_LINK_PAT`; guard `ChangedBy <> @Me`
against self-trigger). Tasks only; unknown titles = free-form brief; inbox drained without the
between-item interval, polled every 5 min 07:00–18:00 Mon–Fri, else 30 min; old reconcile kept as
a fallback but fed by a tag WIQL and with baseline-less cards checked. Full spec:
`~\.claude\plans\is-this-the-query-elegant-flute.md`. Saved query `bed6d905` deliberately
unchanged. `assertQueriesTaskNotClosed` now takes a release: closing a Queries task is allowed only when `queriesAnswer.answered` (comment after the task was raised, or task assigned to the bot). Loop-created tasks on an unassigned card are now left unassigned (the bot fallback was removed). The hourly cron in backlog.json was retired for the self-paced loop. Precedent: task 20121 was assigned to the bot
by David Fogarty on 2026-08-27.

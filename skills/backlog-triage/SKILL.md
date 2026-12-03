---
name: backlog-triage
description: Triage the NCompass DevOps backlog in batches - classify each work item as ready-for-Cocoder (Opus or Fable tier), needs-input (questions posted to the card), or better done by another dev, then tag the cards so Azure DevOps becomes the work queue. Use when the user runs /backlog-triage or asks to triage/classify the backlog.
---

# Backlog triage

Classifies backlog work items and writes the result onto the cards as `cocoder-*` tags, making
Azure DevOps the queue that `/backlog-run` consumes. Everything here builds on the
`devops-work-item` skill's CLI; read that skill first if it is not already loaded.

## State and configuration

- Config: `~\.claude\ncompass-backlog\config.json` — per-machine values (worktree, mainRepo,
  budgets, query id) live there, never in this skill, so the skill stays portable. If the folder
  or config does not exist on this machine, stop and ask the user to set it up. If `savedQueryId`
  is null, stop and ask the user for the saved query's GUID or URL before doing anything.
- Cache/state: `backlog.json`, per-item notes in `items\<id>.md`, batch summaries in
  `batches\`, all in the same folder.
- Environment quirks (PATH prefix, `DEVOPS_LINK_PAT`, output redirection) live in the
  `backlog-run` skill's references/env.md - read it at run start. Redirect `devops-link query`
  output to a file in the state folder (`query-latest.json`) and read it with targeted
  PowerShell projections - piping the full JSON through the console or into context risks EPIPE
  crashes and wastes tokens. **The same projection rule applies to `backlog.json`** - never read
  it whole.

## The four categories and two tiers

| Category | Tag | Meaning |
|---|---|---|
| Ready, Opus tier | `cocoder-ready-opus` | Small, well-scoped, pattern-following change |
| Ready, Fable tier | `cocoder-ready-fable` | Cocoder can do it unaided, but it is complex |
| Needs input | `cocoder-questions` | Blocked on answers; questions posted as a card comment |
| Another dev | `cocoder-other-dev` | Reason posted as a card comment |

Tier rubric. **Opus**: new setting, ComboBox/ListItem population, null-handling fix,
message/label change, single-form or single-function change, straightforward report tweak.
**Fable**: multi-module changes, ambiguous or contradictory repro, schema migrations
(`SchemaChanges.vb` / `lngDatabaseSchemaVersion`), pricing/sweep/polling logic, concurrency,
marketplace integrations, anything where the card leaves the design genuinely open.
**Needs input**: missing repro, unstated business rule, choice between plausible behaviours,
UI placement judgement calls. **Another dev**: needs hardware/environment Cocoder lacks
(tills, printers, EFT terminals, customer databases), pure investigation on live customer
data, heavy UI/UX design work, or changes the user flagged as politically/architecturally
sensitive.

### Documentation cards (`kb-documentation`)

A KB card is queued only once the feature card it documents has **all its pull requests
completed**, so the page includes adjustments made during testing (Rupert, 2026-10-18). Its
feature card is a Related PBI or Bug that has PRs, or the card a `#<id>` in its Description names.

- **Any linked feature card has an active PR** → hold it: leave it **untagged**, post nothing, and
  write `waiting for PR <n> of #<id> to merge` in `items\<id>.md` (`kbWait` in `backlog.json`).
  `tick\kbgate.js` re-checks it every tick (`KBWAIT <id>:<pr>`) and keeps it out of the untriaged
  count, so a held card never triggers a triage batch.
- **All completed, or no linked feature card** (nothing to wait for; `KBREADY <id>`) → tag it
  ready, normally `cocoder-ready-opus`. Billing and route gates apply as for any card; it is worked
  docs-only (`backlog-run` step 3e).
- `user-guide` chapter cards also carry `kb-documentation` and go through the same gate (Rupert, 2026-10-19).

### Scope gate - work that has outgrown its card

When a card's real work has grown beyond its title or Acceptance Criteria (18296 "create an
agreement without the UI" became "replace the agreement screens"), do not queue it. Tag it
`cocoder-questions` and ask whether to split the new scope into its own card with its own spec
round (`backlog-run` step 3d). Never split it yourself (`backlog-run` *Hard rules*). Signals: comments,
branches or PRs that touch screens or flows the card never names.

### Cards that point at a service job ("See SJ123456 for details")

When a person raises a card whose Description sends you to a service job instead of describing the work (Rupert, 30 Nov 2026), do the spec in an Opus agent at medium effort, every time (Rupert, 30 Nov 2026):
1. Read the job read-only with Paula's script:
   `node C:\Users\RupertWoolger\.claude\ncompass-support\support-api.js get <job number> --number`, plus `attachments <number> --number` / `attachment <code> <name>` where the job's files matter.
   - Load the `NCSUPPORT_API_*` variables from User scope first.
   - People quote the job NUMBER ("SJ264074", "Service Job 266984"); without `--number` the script takes the record code (266984 is code 100702771). `--number` looks the code up with Get_ServiceJobCode (3 Dec 2026). Never pass a number as a code - it just reads "not found".
     - `list` returns only Copilot Support's own jobs.
   - Read only. Never `reply`, never post to the job, never run SQL.
2. Write the spec into the card's Acceptance Criteria: plain language, the as-wanted behaviour, the steps to reproduce, and what is out of scope. Keep the person's Description as they wrote it.
   - Customer names, addresses, phone numbers and emails from the job never go on the card. Say "the customer" and cite the job number.
   - Never mention Paula or Copilot Support. The card cites only the service job.
3. Raise "Spec Review - <title>", Ready to Start, assigned to whoever raised the card. Ask them to check the spec against what they meant, comment any changes, and set it to Done.
4. Hold the card on that task (`holds.js add <card> <task>`). It is built only after the review is Done, with their changes applied first.

Never raise a card because Paula's reply says a developer is needed. Only a person raises the card (Rupert, 30 Nov 2026).

## Procedure

1. Load config and `backlog.json`. Run the saved query (with `--fields
   Custom.CodingVersion` - a numeric value decides the card's base branch; empty or
   `Next Release After Tested OK` means the schema branch, see `/backlog-run`) to
   `query-latest.json`. Items whose
   tags already include any `cocoder-*` tag are done - skip them (the user may have re-tagged;
   the query result is the truth, so update `backlog.json` to match it, never the reverse).
2. Take the next `batchSize` untriaged items (query order = the user's priority order).
   `/backlog-triage 10` caps the run at 10 **untriaged** items instead — the count applies
   after the already-tagged filter, never to raw query rows, and the run ends by reporting
   `processed` and `eligibleRemaining` so a capped run never reads as an exhausted queue.
2b. **Repo check.** This project covers several codebases - NCompass, the Sync Tool (separate
   repo, `source\Magento Sync Tool`), NCM and WAS - and since 2026-10-10 one triage run from the
   NCompass checkout covers them all (their areas are `additionalAreas` of the NCompass repo in
   `~\.devops-link\config.json`). Run `devops-link card <id>` per card - one call answers
   routing AND billing (and the card content, which pass 1 needs anyway):
   - `route.verdict: "other-repo"` → only a root-area card whose signals point at the Sync Tool
     can produce this now; triage it as a Sync Tool card and note the missing Area in the record.
   - `billing.decision: "blocked"` or `"unknown"` means the work is not commercially agreed.
     **Triage it as normal** - classifying, specifying and asking questions are all allowed on a
     held card, and are exactly what moves it forward - but do not tag it `cocoder-ready-*`,
     since that queues it for building. Tag it `cocoder-questions` if it needs input, otherwise
     leave it untagged and note the Billing value. Never change that field.
   - `route.verdict: "unsure"` → triage it as `cocoder-questions`, quoting what was ambiguous,
     and leave the Area alone. This is the useful case for triage: an area naming something not
     built here, or no area at all with signals that disagree. (NCM and WAS are no longer unsure:
     since 2026-09-24 they route to the NCompass session, which works the app repos too - see
     `/backlog-run` step 3b.) **This tooling
     never corrects the Area field** - it reports, a human re-files.

   The area decides it when set, and is trusted; only a card on the project root falls back to
   Coding Version and keywords. As users are trained to set the area, `route` should increasingly
   answer from `basis: "area"` and the fallback should go quiet.
3. **Pass 1 - card text only.** Spawn subagents (`triage.pass1Model`), each given
   `triage.cardsPerPass1Agent` item IDs. Each agent runs `devops-link get <id>` (rich fields
   arrive converted to text - materially cheaper than the old HTML - and `imageFields` says
   which fields carry a screenshot) plus `devops-link related <id>` per card and returns, per
   card: category, tier, confidence (high/low), a one-line rationale, draft questions (if any),
   a suggested branch slug, and **the three estimates** (`reviewMins`, `testMins`,
   `tokenLoad`) per the `backlog-survey` skill's references/rubric.md - triage already reads
   the card, so estimating it here costs nothing extra. `get` reports any existing
   `estimates` on the card; a card that already carries all three keeps them. Cards with a non-empty `imageFields` should be noted
   `hasImages: true` and classified low confidence unless the text alone is conclusive.
4. **Pass 2 - code recon.** For every low-confidence card, spawn one Explore-style subagent
   (`triage.pass2Model`) with the card's markdown and access to the repo this run is working
   (`mainRepo` for NCompass; `C:\Work\st-agent` for a Sync Tool card, `C:\Work\nc-agent-ncm` /
   `nc-agent-was` for the apps), including downloading
   attachments (`devops-link attachments <id>`) when images matter. It firms up category, tier
   and questions.
5. Write `items\<id>.md` (summary, classification, rationale, plan sketch, questions,
   coding version if set) and
   update `backlog.json`. Write the batch summary `batches\triage-<n>.md` grouped by
   category, one line per item: `id, title, tier, rationale`.
6. **Write-back.** A `cocoder-questions` card gets the questions as a **comment** and a
   `Queries - <card title>` task recording the block on the board - the tag alone is invisible to
   anyone not filtering for it. Create the task `To Do`, then move it to `Ready to Start`; its
   description must point at the comment, ask for the reply *there*, and say to assign the task to
   *Copilot Coding* (or mark it Done) when answered. See the `devops-work-item` skill's *Blocked pending answers* section.
   For each item: `devops-link estimate <id> --review-mins <n> --test-mins <n>
   --token-load <n> --overwrite` (overwriting is the user's standing decision, 2026-08-26 - a
   fresher estimate wins; the command reports the previous values, so record them in
   `items<id>.md` when they change), then
   `devops-link tag <id> --add <categoryTag>`; for
   `cocoder-questions` items also `devops-link comment <id> --file <questions.html>` where the
   file numbers the questions and ends with: *"Reply in a comment on this card, then assign the
   Queries task to Copilot Coding (or mark it Done) - that hand-over is what gets the card picked
   up. Remove the cocoder-questions tag to take the card away from Cocoder entirely."* For `cocoder-other-dev` items, comment the reason instead.
   **`cocoder-questions` items also get a `Queries - <parent title>` child task**, state
   *Ready to Start*, assigned to the parent's Assigned To, with the questions in its
   Description - developers here work from tasks in *Ready to Start* or *In Progress*, so a
   comment alone leaves the blocked card invisible. See `/backlog-run` step 5c for the
   mechanics, and record the card's `changedDate` as `lastSeenChangedDate` in `backlog.json`
   once the writes are done - the fallback in `/backlog-run` step 2b compares against it. Triage creates **no other** child tasks: classifying a card is not starting
   work on it, and the Coding/Code Review/Test/Release Notes set belongs to the run.
7. Regenerate the dashboard (below) and report the batch in chat: counts per category, the
   full needs-input list with their questions, and anything surprising.

**Batch 1 is supervised**: present the batch summary and STOP for the user's corrections
before any tags or comments are written; fold their corrections into the rubric notes at the
bottom of this file's companion `items\_rubric-notes.md` (create it on first correction).
Later batches write back automatically and keep going until the query is exhausted or the
user stops the run; the user corrects by re-tagging cards, which step 1 honours on every
subsequent run.

**Batches auto-triggered from `/backlog-run`** (its step 3 runs one when the ready queue is
empty and untriaged cards exist) are always unsupervised: the cards passed the human
`CopilotAuto` gate to enter the query, and the rubric notes are established. They follow every
rule here — one batch, then control returns to the run.

## Dashboard

Regenerate `dashboard.md` in the state folder from `backlog.json`: pipeline counts by
category/status, the current needs-input items with question ages, ready-queue depth by tier,
recently completed items with PR links. Publish with the Artifact tool (same file path every
time so the URL is stable; favicon 📋, title "NCompass Backlog Queue"). Load the
artifact-design skill before the first publish of a session.

## Cost discipline

Triage of ~700 cards is itself a large spend. Pass 1 agents must not explore the repo -
card text only. Keep per-card output to a few lines of JSON. If a 5-hour-window pause is
signalled (see `/backlog-run`'s usage guard, which applies here too), finish the in-flight
batch write-back, then stop cleanly - a half-tagged batch is worse than a short one.

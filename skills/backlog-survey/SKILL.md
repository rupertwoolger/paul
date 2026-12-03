---
name: backlog-survey
description: Survey the un-triaged NCompass DevOps backlog - estimate every card in three currencies (code review mins, test mins, token load), find duplicate and related cards, link related work so it can be delivered together, and publish a dashboard the project lead works down. Use when the user runs /backlog-survey, alone or with a count (/backlog-survey 25).
---

# Backlog survey

Estimates and clusters the cards **no human has reviewed yet**, so the project lead's pass over
them becomes yes/no rather than read-and-think. Deliberately separate from `backlog-triage`:
triage answers *"can Cocoder build this, at which tier"* on cards a person already gated into the
queue; the survey answers *"what would this cost, in all three currencies, and which cards belong
together"* on cards nobody has read. It writes **estimates, a `survey-*` disposition tag and
Related links** — but never a `cocoder-*` tag, because those mean *queued for Cocoder*, which
would be a lie on a card nobody has read. The two namespaces are deliberately separate: `survey-*`
is a finding, `cocoder-*` is a queue claim, and `backlog-run`'s reconcile reads only the latter.

Builds on the `devops-work-item` skill (CLI, the estimate fields, exit codes) — read it first.
Environment quirks (PATH, `DEVOPS_LINK_PAT`, output redirection) are in the `backlog-run` skill's
references/env.md; read that at run start. The estimate anchor tables and disposition definitions
are in [references/rubric.md](references/rubric.md) — hand that file to every estimating agent;
estimates written from impression rather than the anchors are worse than none.

## State and configuration

Same folder as the other backlog skills: `~\.claude\ncompass-backlog\`.

- `surveyQueryId` in `config.json` — a saved query over the un-surveyed backlog. It must live in
  **Shared Queries** (the PAT is the `cocoding@findesolutions.com` bot; My Queries is
  per-identity). If it is null or missing, stop and ask the user for the query's GUID or URL.
- `survey` block in `config.json` — `cardsPerAgent` (default 20), `reconPerRun` (default 25).
- State: `survey.json` (index + clusters), per-card records in `survey\<id>.md`, dashboard
  `survey-dashboard.html`. **Never read `survey.json` or `survey-latest.json` whole** — targeted
  projections only, exactly as `backlog-run` mandates for `backlog.json`.
- Run the query with `--fields Custom.CodingVersion,Custom.EstimatedCodeReviewMins,Custom.EstimatedTestMins,Custom.EstimatedTokenLoadinThousands`
  redirected to `survey-latest.json` (stdout only; check the file's mtime — `query` ignores
  `--out`). A card whose three estimate fields are already set was surveyed — by a run or by a
  person — and is not eligible again.

## Count argument

`/backlog-survey 25` processes exactly 25 **eligible** cards. The count applies *after* the
eligibility filter (in query order — the user's priority order), never to the raw rows: the first
N rows of the query are often already-surveyed cards, and a run that "does 25" while doing
nothing reads as broken. Always report `processed` and `eligibleRemaining` so a capped run never
looks like an exhausted queue. No count means: keep going until the queue is empty or a budget
gate stops the run.

## Phase 1 — extraction (card text only)

Spawn subagents of `cardsPerAgent` cards each. **Card text only — no repo access**; that
constraint is what makes 700 cards affordable (measured 2.4k tokens/card). Each agent runs
`devops-link get <id>` per card and returns one compact record per card:

- `summary` — ≤15 words, what the card actually asks for
- `surfaceTokens` — the concrete forms, screens, reports, API methods or functions the card
  names, normalised per rubric.md. Vague areas ("stock control") are NOT surfaces; a card naming
  nothing concrete gets an empty list and is never clustered.
- `symptomPhrase` — the wrong behaviour in one clause, for duplicate detection
- `module`, `testability`, `disposition`, `confidence` — vocabulary in rubric.md
- `reviewMins`, `testMins`, `tokenLoad` — from the rubric's anchor tables

Cards with non-empty `imageFields` are low confidence unless the text alone is conclusive.
Log every agent to `usage-log.jsonl` with `phase: "survey-pass1"`.

## Phase 2 — clustering (whole-backlog view)

Runs over the phase-1 records only — never the card bodies — in a single context, so the
pairwise comparison is free. This is the part no human can do: nobody holds 700 titles in their
head, and every duplicate found so far was found *accidentally*, when two cards landed in the
same triage batch.

- **Key**: the normalised surface token. Do **not** resolve surfaces to repo files — measured at
  62% accuracy with confidently-wrong failures, it poisons clusters. The alias table in
  rubric.md (seeded from the caption index and the `FunctionPath` menu tree in
  `SecurityManagementFunctions.vb` — synonym sources, never resolvers) is what stops `PO`,
  `frmPurchaseOrder` and `PurchaseOrders.vb` reading as three different surfaces.
- **Exclusions**: `FieldCalls.vb`, `GeneralClasses.vb`, `modGlobal.vb`, `clsSettings.vb`,
  `SchemaChanges.vb` never count as a shared surface — they are 10k-line grab-bags that
  everything touches.
- **Two gates, not one score**: *related* = shared surface; *duplicate candidate* = shared
  surface AND shared symptom. Duplicate candidates get an adjudication agent that reads both
  cards in full (~5k tokens/pair) and returns one of four verdicts: **duplicate**,
  **intentional split**, **related-distinct**, or **already-fixed**.
- Where a surveyed card was already delivered, its `git log` on the release branches (or the
  schema branch, for a `Next Release After Tested OK` card) is ground truth for what it touched —
  use it to anchor clusters, never string-resolution.

## Phase 3 — targeted recon, capped

Code recon costs ~79k tokens/card, so it is spent only on two shortlists, at most `reconPerRun`
per run: `possibly-done` candidates (check the release branch — or the schema branch for a
`Next Release After Tested OK` card — and release notes for whether the ask already shipped — a
card the lead can close outright is the cheapest card there is), and
`quick-win` candidates whose estimates came back low-confidence (a mis-sized quick win wastes a
dev review, the exact currency being conserved).

## Phase 4 — write-back

**Batch 1 is supervised**: present everything below and STOP for corrections before any write;
fold corrections into `survey\_rubric-notes.md`. Later batches write automatically.

1. **Estimates on every surveyed card**: `devops-link estimate <id> --review-mins <n>
   --test-mins <n> --token-load <n> --overwrite`. Overwriting is the user's standing decision
   (2026-08-26): a fresher estimate wins, and a silent skip is worse than a re-stamp. When a
   card already carried values, record the previous numbers (the command reports them) in the
   card's record so the change is traceable.
2. **The disposition as a `survey-*` tag on every surveyed card**: `devops-link tag <id> --add
   survey-<disposition>` — one of `survey-quick-win`, `survey-project`, `survey-needs-spec`,
   `survey-possibly-done`, `survey-duplicate-suspect`, `survey-stale`,
   `survey-not-for-cocoder`. **This is what makes the finding usable on the board** — without it
   the disposition lives only in the dashboard, and the lead cannot filter for "everything needing
   a decision" in Azure DevOps itself. When a re-survey changes a card's disposition, remove the
   old tag in the same call (`--add <new> --remove <old>`) so a card never carries two.
3. **Related links**, under the guard rails below.
4. **Comments only on the adjudicated duplicate / already-fixed subset** — a comment naming the
   surviving card (or the shipping release), saying it is an automated suggestion for a human to
   confirm. `--dry-run` first, always. No comments on anything else; a linked cluster is linked,
   not commented on.
5. **Dashboard** — regenerate `survey-dashboard.html` and publish with the Artifact tool (stable
   file path, favicon 🧭, title "NCompass Backlog Survey"; load `artifact-design` before the
   session's first publish). Sortable by each of the three estimates with running totals, so the
   lead can select a slice and read off "3 h review + 2 h test for 400k tokens". Clusters appear
   as one line with the combined estimate next to the sum-if-worked-separately. At the top: the
   **next-30 shortlist** — lowest human minutes, unambiguous, not duplicates — the cards that
   refill the run queue at the least review cost when the lead tags them `CopilotAuto`.
6. State: `survey\<id>.md` per card, clusters in `survey.json` — including clusters the lead
   rejected, so no later run re-proposes them.

## What the survey never writes

The complete write surface is the three estimate fields, one `survey-*` disposition tag,
add-only Related links, and comments on the adjudicated duplicate / already-fixed few.

**Never the card's State** — a confirmed duplicate gets a comment *proposing* closure, and moving
a card to Removed or Done is the lead's action, not this flow's. **Never a `cocoder-*` tag** —
only triage and the run loop write those, and a survey tagging one would queue unreviewed work for
building. Never `CopilotAuto` either: that tag is the human gate this whole exercise exists to
make faster, and applying it would be the machine letting itself through. Never Area, Billing,
Owner or assignee.

## Guard rails on linking

`link` writes to the board, and relation *removal* is the sharpest edge in the codebase — a false
cluster costs a person real effort to unpick. Non-negotiable:

- `--mesh` only on **adjudicated** duplicate/intentional-split groups of ≤3. Surface clusters get
  **hub-and-spoke** `link --related` (meshing an 8-card cluster is 28 relations of board noise).
- Two independent signals before any link; carry the evidence quote in the card's record.
- Cluster cap 6 — bigger is a vocabulary artefact or a project; report it, do not link it.
- **Never link across repos** — a cluster cannot share a branch. `devops-link route` both cards
  before meshing; this is the one place the survey spends that call.
- Never remove an existing link; read `related` first and only ever add.

## Cost discipline

**Phase-1 extraction costs ~4.4k tokens/card, measured** — 4,205 on batch 1 (26 Aug) and 4,425
across 271 cards in 14 batches (28 Aug), holding within ±3% every batch. The earlier 2.4k figure
in this file was the *triage* pass-1 cost and under-priced a survey sweep by ~1.8x; the survey
returns richer records. So 700 cards is ~3.1M for extraction, not 1.7M. Clustering is free — the
surface index is built mechanically in code, and only the two gates need judgement. Adjudication
runs ~100k per agent covering 7 pairs or clusters. Recon is the expensive phase at ~79k/card
billed alone, but **batching it is much better value**: 3 agents covering 21 `possibly-done` cards
cost 329k, against 1.66M if each had been run singly.

Apply `backlog-run`'s usage guard verbatim — the 5-hour, weekly AND fable budgets from
`config.json`, pausing at `pauseAtPercent`, finishing the in-flight batch's write-back before
stopping. **Re-measure from `usage-log.jsonl` and re-price from what it actually cost, not from
this file** — and treat `weeklyTokenBudget` as a proxy that drifts: on 2026-08-29 the configured
9.4M read 92.7% used when `/usage` showed 69%, implying a true ceiling near 12.6M. Ask the user
for a `/usage` reading rather than trusting the model at the margin.

# Survey rubric — estimates, dispositions, surfaces

Hand this file to every phase-1 agent. Estimates are anchored, not impressions: every number
below traces to a measurement, and where there is no measurement yet the table says so.

## Token load (`--token-load`, thousands)

Anchored on `usage-log.jsonl` measurements: opus-tier work item ~117k, fable ~148k, overall mean
~130k, scoping-only ~173k. Recalibrate these anchors from the log after every ~20 items — the
estimated-vs-actual ratio is recorded in `survey.json`.

| Load | Shape of card |
|---|---|
| 40–80 | single function, label, setting, null guard |
| 100–150 | typical single-module card — the observed mean |
| 200–350 | multi-module, schema migration (`SchemaChanges.vb` / enum IDs), ambiguous spec |
| 400+ | not a card — set `disposition: project` and propose splitting |

## Code review minutes (`--review-mins`)

No measured data yet — anchored on diff blast radius. The `Code Review` task goes to a pool.
Treat as a sort key, not a promise, until calibration data arrives (the Code Review task
description asks reviewers to note actual minutes; re-anchor after ~20).

| Mins | Shape |
|---|---|
| 15–30 | small diff, one file, pattern-following |
| 45–90 | one form or one report touched, modest logic |
| 120–240 | several files or forms, new logic paths to reason about |
| 300+ | cross-module or schema change — flag rather than guess precision |

## Test minutes (`--test-mins`)

Anchored on `testability`, because test cost is dominated by setup and hardware, not code size.
The `Test` task goes to a **named person** (dfogarty@ NCompass, jlane@ Sync Tool) — this is the
scarcest queue, which is why it is estimated separately from review.

| Mins | Testability | Shape |
|---|---|---|
| 15–30 | `unit` | covered by `NCompassLib.Tests`; a run of the suite plus a sanity check |
| 45–90 | `manual-ui` | one screen exercised by hand, no special data |
| 120–240 | `manual-ui` | data setup needed, several paths, or a report to verify against known data |
| 300+ | `needs-hardware` / `needs-customer-data` | till, printer, EFT terminal, or a customer database |

## Testability

`unit` — the change lives in NCompassLib logic the test suite reaches.
`manual-ui` — needs a person driving the WinForms UI.
`needs-hardware` — till, receipt printer, EFT terminal, scanner, scales.
`needs-customer-data` — only reproducible against a customer database.

## Disposition

Each value is written to the card as a `survey-<value>` tag, so the board can be filtered on it -
`survey-quick-win`, `survey-needs-spec` and so on. Exactly one per card.

`quick-win` — small, unambiguous, cheap on ALL THREE currencies.
`standard` — an ordinary, well-specified, single-deliverable card that is simply fine to build.
`project` — several distinct changes riding one card, or over the token cap; propose the split.
`duplicate-suspect` — shares surface AND symptom with another card (phase 2 adjudicates).
`possibly-done` — reads like something already shipped; phase 3 checks the release branch, or the
schema branch for a `Next Release After Tested OK` card.
`stale` — old ChangedDate and the module has since been rewritten; listed for the lead.
`needs-spec` — a business rule or UI placement is genuinely open; a person must decide.
`not-for-cocoder` — needs hardware/environment/politics Cocoder lacks; the lead routes it.

**`standard` exists because the other seven describe only exceptions** — too big, duplicate,
already done, stale, undecided, wrong team, or trivially small — and the modal backlog card is
none of those. Without it there is nowhere for an ordinary card to go, so it lands in `project`
by elimination: measured on the 2026-08-28 sweep, **24 of the first 80 cards (30%) were tagged
`project` that way, and re-reading them moved 8 to `standard` and 1 to `duplicate-suspect`** —
37.5% of the label was an artefact. Across all 271, `project` would have read 46% instead of 19%,
and 7876 — a delivery-date bug with 45 minutes of review — would have reached the board tagged
`survey-project`. Approved by the lead 2026-08-29.

**A card is `project` only if `deliverableCount >= 2` or `tokenLoad >= 400`.** Record
`deliverableCount` on every card; it is the field that justifies the label. **A high TEST cost
never makes a card a project** — 9921 and 7876 were both mis-filed that way, on hardware and
integration test cost rather than on scope.

## Surface tokens

A surface is CONCRETE: a named form (`frmInvoice`, "Stock Location Administration"), a named
report ("Current Stock report"), a named API or method (`NCompassApps.asmx`,
`GetWebSiteOAuthToken`), a stored procedure, a named function. A product area ("stock control",
"pricing", "the API") is NOT a surface — leave it out rather than invent one.

Normalise before comparing — the same surface must not read as three:

- Form class ↔ menu caption are synonyms (`frmPurchaseOrder` ↔ "Purchase Order"). The caption
  index and the `FunctionPath` menu tree in `SecurityManagementFunctions.vb` seed the alias
  table — use them as synonym sources only, NEVER to resolve a caption to a file (measured 62%
  accurate, and the failures are confidently wrong).
- Expand the team's abbreviations: PO = purchase order, SO = sales order/invoice, DD = direct
  debit, SLA = stock location administration.
- Singular/plural and spacing collapse ("Scheduled Call(s)", "StockLocation").

Never count as a shared surface: `FieldCalls.vb`, `GeneralClasses.vb`, `modGlobal.vb`,
`clsSettings.vb`, `SchemaChanges.vb` — grab-bag files that everything touches.

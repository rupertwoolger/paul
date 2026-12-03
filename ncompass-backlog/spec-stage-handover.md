# Handover: add a Spec stage to the Cocoder flow

Written 2026-09-05 from the NCompass repo session. Implement in
`C:\Users\RupertWoolger\source\repos\DevOps-Link` (the `devops-link` npm global is a junction to
it, so a `npm run build` there updates the CLI in place).

## Why

Card 19744 exposed the gap. A plan was produced and written into Coding Notes; the person
reviewing it (the card's requester) answered the open questions *inside* that field, where nothing
reads them, and separately a child Task was hand-created and tagged `CopilotAuto` to try to get the
card looked at again — which does nothing, because the queue reads cards, not tasks. The card has
been stuck since 4 September.

The underlying problem is that there is no stage between "card exists" and "draft pull request".
A queue run is one-shot. There is nowhere for "here is what I intend to build, is that right?" to
live, so people invent mechanisms.

## Decisions already settled — do not re-open these

Confirmed by Rupert on 2026-09-05:

1. **The functional spec review goes to the card's Owner**, not Assigned To.
2. **`Billing = To Spec` is the whole trigger.** No new tag. Only `To Spec` — not `To Quote` or
   `Waiting acceptance`, which are both downstream of specification and would be redundant.
3. **Generate the technical plan as well as the functional spec**, and refresh the technical plan
   when the spec is adjusted.

## The design

### Two documents, two destinations, two readers

The 19744 plan failed partly because it was two documents welded together — "the export includes
scheduled calls only, engineer goes in Delivery_Method" (reviewable by the requester) mixed with
"`ncCarrierType.Stream = -28`, `StreamExportRowBuilder`" (reviewable only by a developer). The
requester was asked to review a document two thirds of which was not for them.

| Document | Field | Write mode | Reader |
|---|---|---|---|
| Functional spec — what it does, what the user sees, the rules | **Acceptance Criteria** (`Microsoft.VSTS.Common.AcceptanceCriteria`) | **overwrite** | the card's **Owner** |
| Technical plan — files, schema, enums, tests, sizing | **Coding Notes** (`Custom.CodingNotes`) | **append**, dated, headed "technical plan, no code yet" | a developer, usually skipped |

Acceptance Criteria is the right home for the functional half: it is a card field a human is
expected to edit, it is replaced rather than appended, and the KB already defines it as "what
should happen instead" / "how you will know it is done". It is near-unused on NFRs today
(the KB calls it "Optional, and rarely used"), so nothing conflicts.

### The contract

**Whatever is in Acceptance Criteria when the Spec Review task is marked Done is what gets built,
and is what the tester later tests against.**

This gives the Owner a one-step review: read it, fix the wrong lines by editing the field, mark the
task Done. Their edit *is* the accepted spec — no round trip, no second spec run for small
corrections. It also closes the gap the KB currently grumbles about, where a tester has to read the
Description because Notes for Testing does not say what the feature was *for*.

### The loop

1. Card has `Billing = To Spec` and **no open `Spec Review - …` task** → the run does a spec round
   instead of skipping the card.
2. Run writes the functional spec to Acceptance Criteria (overwrite) and the technical plan to
   Coding Notes (append), then raises **`Spec Review - <parent title>`**, state `Ready to Start`,
   assigned to the **Owner**.
3. Owner edits Acceptance Criteria if needed and marks the task **Done**.
4. The card now has an agreed spec. A **person** moves Billing on from `To Spec` — the tooling must
   never write that field. Nothing automatic happens at this step, and that is correct.
5. Billing eventually clears (`No charge` / `Charge accepted` / `Charge billed`) → the card becomes
   codeable in the normal way. **The first act of the coding round is to regenerate the technical
   plan against the current Acceptance Criteria**, then build.

Step 5 is how "refresh the plan if the spec is adjusted" is satisfied without any revision
archaeology: the Owner may have edited AC in step 3, and time will have passed, so the plan is
always rewritten from the accepted spec rather than trusted from the spec round.

### Re-spec

If the Owner wants a materially different spec rather than a line edit, they comment on the card
and **leave the Spec Review task open**. Finished tasks are never reopened, so there is no other
signal available.

Detect this exactly as `cocoder-questions` answered-comment detection already works: an open
`Spec Review` task on a card whose ChangedDate has moved, with a comment newer than the run's own,
not authored by the cocoding bot → re-spec. Rewrite Acceptance Criteria, append a new dated
technical plan **explicitly marked as superseding the previous one by date** (Coding Notes is
append-only, so a reader must be able to tell which block is current), and leave the same task
open. Do not raise a second Spec Review task for the same round.

### Why not reuse what exists

- **Not `Queries`** — a spec review is not a question, it is a document to approve. Conflating them
  means the board cannot distinguish "waiting for an answer" from "waiting for approval", and the
  Queries task is explicitly never closed by the flow.
- **Not `Coding - Review Changes`** — same argument the KB already makes about not logging a review
  rejection as a testing failure. The board is read by scanning task titles; the stage should be
  honest about which stage it is.

## Sizing, and one thing to settle first

Measured 2026-09-05: **4 open cards** carry `Billing = To Spec`, and **none of them is tagged
`CopilotAuto`**. So there is no risk of the queue disappearing into spec rounds when this is turned
on — but it also means that as specified, the stage would never fire for anything.

`CopilotAuto` on the card stays the single "this is in the pool" gate; `To Spec` only chooses which
*stage* runs once a card is in the pool. Do **not** widen the saved query to pull in `To Spec`
cards regardless of tag — that would contradict the rule the KB now states plainly, that a card
enters development via a tag on the card and nothing else.

So somebody has to tag those four cards for the stage to have any work. That is a person's
decision, not this change's: flag it back to Rupert on delivery rather than tagging them.

## Code touch points

All paths relative to the DevOps-Link repo root. Everything below is in the vscode-free half of the
boundary (`src/core/`, `src/cli/`), so nothing may import `vscode`.

### 1. `src/core/workItemTasks.ts` — new task kind

Add to `TASK_KINDS`:

```ts
"spec-review": {
  key: "spec-review",
  prefix: "Spec Review - ",
  activity: "Requirements",
  priority: DEFAULT_PRIORITY,
  assignee: "owner"
}
```

- `assignee: "owner"` is already modelled and documented on `docs-review` — same reasoning applies
  verbatim, so cross-reference it in the doc comment rather than restating it.
- **Verify `"Requirements"` is an accepted Activity value** in this process template before
  committing. It is a standard Scrum value, but every existing kind here uses Development /
  Deployment / Testing / Documentation, so it may not be enabled. If it is rejected, fall back to
  `"Development"` and note why in the comment.
- `matchTaskKind` prefers the longest prefix — check `"Spec Review - "` does not collide with
  anything (it should not; nothing else starts "Spec").

### 2. `src/core/billing.ts` — spec eligibility

The module's own text already says *"Triage, specification and questions are fine; writing code is
not"* — the rule is modelled, it just cannot be expressed to a caller. Add it:

```ts
/** The one blocking state that still wants a specification produced for it. */
export const BILLING_SPEC_STAGE = "To Spec" as const;

export function billingWantsSpec(value: string | undefined): boolean;
```

and add a `specAllowed: boolean` to `BillingState`, true only for `To Spec`. Keep
`billingAllowsCoding` exactly as it is — `To Spec` must stay `decision: "blocked"`, because it is
still blocked *for coding*, which is what that field means.

Adjust the blocking `reason` string for `To Spec` so it reads as an instruction rather than a dead
end — something like "…so a specification can be produced now; coding waits until a person sets it
to 'Charge accepted'."

### 3. `src/cli/index.ts` — the `card` gate (around line 700-790)

- `tasks.openSpecReview: openOf("spec-review")` alongside the existing `openQueries` /
  `openReviewChanges` / `openFailedTesting`.
- `billing.specAllowed` in the emitted billing block.
- A top-level **`stage`** field the skill can branch on without re-deriving the rules:
  - `"spec"` — route is current-repo, `billing.specAllowed`, no open Spec Review task
  - `"spec-revision"` — route is current-repo, open Spec Review task with a newer non-bot comment
  - `"code"` — the current `workable` conditions
  - `null` — nothing to do

  Leave `workable` meaning exactly what it means today so nothing downstream shifts under it.
- Extend the `task` command help text (around lines 306 and 333) with `spec-review`, in the same
  style as the `docs-review` paragraph.

### 4. `claude/skills/backlog-run/SKILL.md` — the skill

This is the canonical, installer-synced copy; the one at `~/.claude/skills/backlog-run/SKILL.md`
gets overwritten from here, so do not edit that one.

- **Step 3b (gate the card)** — add the `stage` branch. Today a `To Spec` card fails the billing
  gate and is skipped; it must now route to the spec round.
- **New step for the spec round** — the two documents, the two destinations, the write modes, the
  Spec Review task, and the rule that a re-spec appends a superseding plan rather than raising a
  second task.
- **Step 4 (implementation brief)** — the coding round must regenerate the technical plan from the
  current Acceptance Criteria as its first act on any card that went through a spec round, and the
  brief must lead with Acceptance Criteria as the requirement.
- **Never write the Billing field.** It is already true of the tooling and the KB states it as a
  guarantee to customers; make sure the new path cannot violate it.

### 5. Tests

`CLAUDE.md` says there is no real suite yet (`npm test` is a stub). `src/core/billing.ts` and
`src/core/workItemTasks.ts` are both explicitly written to be network-free and testable, so if a
suite has appeared since, cover: `To Spec` is spec-eligible and coding-blocked; `To Quote` and
`Waiting acceptance` are neither; the `Spec Review - ` prefix round-trips through `matchTaskKind`
without colliding with `Code Review - `.

### 6. Build

`npm run build` then `npm run lint`. The junction means the global CLI picks the build up with no
reinstall. Do not add a runtime dependency — the package is devDependencies-only by design.

## KB update

Page **957, book 956** — *Working with DevOps Work Items*,
https://kb.findesolutions.com/link/957 — is the only page documenting this process.

**It was edited on 2026-09-05**, so re-read it with `docs get 957` before writing and take the raw
`updatedAt` string straight out of the JSON with a regex for `--base-updated-at`
(`ConvertFrom-Json` reformats dates and the guard rejects the reformatted value). Use
`--mode overwrite`. The page has no images. A `docs update` auto-stamps a `requiresreview` tag.

What to add:

1. **A new section, "Asking for a spec before any code"** — this is the gap the 2026-09-05 edit
   deliberately left open pending this decision. It should say: a card set to `Billing = To Spec`
   gets a specification produced for it automatically; the functional spec arrives in Acceptance
   Criteria and the technical plan in Coding Notes; a `Spec Review - …` task is raised against the
   card's Owner; the Owner edits Acceptance Criteria directly and marks the task Done; **whatever
   is in Acceptance Criteria at that point is what gets built and what gets tested**; and coding
   still does not start until a person moves Billing on.
2. **A row in the tasks table** for `Spec Review - <card title>` — "The specification is ready for
   the card's Owner to check before any code is written".
3. **The Acceptance Criteria row in the NFR field table** currently reads "Optional, and rarely
   used" — that is now wrong for any card going through a spec round. Amend it.
4. **The "Chargeable work, and when development starts" table** — the `To Spec` row says
   "Being specified. No code yet". Extend it to say the specification is produced automatically and
   comes back for the Owner to approve.

House style on that page: `<p class="callout info">` and `<p class="callout warning">` for the
rules that bite, and `<h4>An example</h4>` followed by a `<blockquote>` for worked examples. Custom
`id="bkmrk-…"` attributes on new headings survive the write, so pick anchors up front if you want
to link to them from a card.

## Environment

Everything needed to run `devops-link` and BookStack from a Claude shell — PATH prefix, the
BookStack token env vars, the `--out` / EPIPE / `--field` traps — is in
`claude/skills/backlog-run/references/env.md` in this repo.

---
name: devops-work-item
description: Read, plan, implement and write back Azure DevOps work items using the devops-link CLI. Use whenever the user references a DevOps work item, card, bug or user story by ID or URL, runs /wi or /wi-done, asks to update Coding Notes, Internal Release Notes, Notes for Testing or the Test Script on a work item, or asks to update the BookStack knowledge base (KB) for a feature.
---

# Azure DevOps work items

Reference material for the `/wi` and `/wi-done` workflow. The `devops-link` CLI is the only
way to touch Azure DevOps — never call the REST API directly, and never guess a field
reference name.

Two parts of this skill load on demand, when their stage is actually reached — do not read them
up front:

- **[references/tasks.md](references/tasks.md)** — child tasks, card state, the Queries task and
  the fix round. Load it before moving any task or card state. The safety rules hold regardless:
  a `Done`/`Removed` task is **never reopened**; a **Queries task is never closed by this
  tooling** (Done is the asker's signal); a card's state is set with `state`, never `update`.
- **[references/kb.md](references/kb.md)** — BookStack search, page writes, screenshots,
  documentation cards and the docs-review task. Load it before any `docs` call beyond a search.
  The safety rules hold regardless: write the page's **authored format**; never drop images
  without the user's named confirmation; customer content (`Manual Update Only`) is off limits;
  every automated page write is stamped `requiresreview` by the CLI.
- **[references/draft-release-notes.md](references/draft-release-notes.md)** — the customer
  release-note house style, verbatim. Load it in full before drafting that field.
- **[references/test-script-format.md](references/test-script-format.md)** — the Test Script format
  NCompass Test Tools' runner parses. Load it in full before writing a Test Script.

## CLI reference

All commands print JSON to stdout, and print `{"error": "...", "status": 404}` to stderr on
failure. Exit codes are meaningful: **0** success or a gate answering "yes"; **1** a real failure
(network, auth, bad input); **2** a read-only gate answering "no" — billing blocked, wrong repo,
stale notes, missing release branch, card not workable — which is a clean skip, not an error;
**3** an `apply` that finished with some writes failed. Read the error rather than retrying
blindly, and treat 2 differently from 1.

| Command | Use |
|---|---|
| `devops-link test` | Verify config and auth before anything else if a call fails |
| `devops-link card [<id>]` | **The one-call card read**: summary fields, state, tags, billing gate, repo route, child-task summary (including `codingHandBack`), related ids, linked pull requests with status and branch (`pullRequests`), branch expectation, `codingVersionPending` (true for the Coding Version `Next Release After Tested OK` — the card bases on the schema branch; an empty field reads `codingVersion: null, codingVersionPending: false` and is treated the same way), `imageFields` and the text `markdown` block — from one fetch. `workable: true` (exit 0) means right repo, billing clear, no open Queries. Prefer this over separate `get`+`route`+`billing`+`tasks`+`branch` calls |
| `devops-link get [<id>]` | Read a work item. Rich fields arrive as readable **text** inside the fenced `markdown` block; `--html` returns the raw per-field HTML; `--raw` the whole API payload. `state`, `assignedTo`, `areaPath`, `iterationPath` and `tags` come back fresh at the top level — the trustworthy tag read where a saved query's tags are stale — and `--fields <refNames>` returns any further fields. Falls back to the active session ID |
| `devops-link get <id> --markdown` | The same text content as a bare markdown block |
| `devops-link attachments [<id>] [--all]` | Download images embedded in the card so they can be viewed with Read. Understands both the HTML and the Markdown spelling |
| `devops-link repo` | Which configured repository this checkout is |
| `devops-link release [<version>] [--list] [--schema-branch <b>]` | Resolve a version to this repo's release branch, checking it exists (exit 2 when it does not). A missing branch also reports `cuttable` and `cutFrom`. The placeholder `Next Release After Tested OK` with `--schema-branch <b>` exits 0 `{pending: true, branch}` — the schema branch mapped to this repo (`releases/1119` → `releases/51.11.19` in the Sync Tool); without the flag it exits 2 `cutReason: "pending-version"` |
| `devops-link pending-version sweep [--dry-run] [--grace-minutes 15] [--brief]` | Cards still on `Next Release After Tested OK` whose PR completed into a release: writes the release (Merge task Done, nothing open, quiet 15 min) or raises a `Set Coding Version` task for the developer. Run by the loop's tick; `--dry-run` from anywhere |
| `devops-link cut <version> [--dry-run]` | Cut the **next** release branch on origin, bumping NCompass' `MajorVersion` in the same commit that creates it. Only the immediate successor of the newest release, and only a canonically spelled version — anything else exits 2 for a person. Writes: not allowlisted |
| `devops-link route [<id>]` | Which repository a card belongs to. Read-only, never writes. Included in `card` |
| `devops-link pr create [<id>] --target <b> --file <p>` | Open a pull request for the card's pushed branch — a **draft** unless `--publish`. Repo and project come from the git remote; the card is linked at creation; attributes to the PAT's identity (no `az login`). Source defaults to the current branch and must be the card's own branch unless `--any-source`; `--target` takes a branch or a version (11.17). Title defaults to `<id>: <repo>: <card title>` (`NC`, `ST`, `NCM`, `WaS`, `API`), so a card's PRs in several repos tell apart; `--title` is verbatim. Description over 4000 chars is refused, not truncated. An existing active PR on the same branches reports `alreadyExists: true`, exit 0 |
| `devops-link pr inbox [--since <ts>] [--mine-only]` | Review comment threads put to the bot: any thread **@-mentioning** it, plus unaddressed threads on PRs **it opened** (a thread naming somebody else is theirs). A thread whose newest comment is the bot's is not listed — its own reply is what takes it off, so no status write is needed. Each item carries the exchange, file/line, the PR's real branch, linked `workItemIds` and `openedBy`. Read-only, always exit 0; store `checkedAt` and pass it back as `--since`. Allowlisted |
| `devops-link pr reply <prId> --thread <t> --file <p>` | Reply into one thread. **Never opens a thread and never resolves one** — resolving is the reviewer's judgement, like never closing a Queries task. Writes: not allowlisted |
| `devops-link state [<id>] --state <s>` | Set a work item's state, validated against its **type's** vocabulary (cards and Tasks differ — `update` would append and corrupt it). `--reopen` to un-finish; a Queries task closes only once `queriesAnswer` reports a reply (a comment after it was raised, or the task assigned to the bot) |
| `devops-link assign [<id>] --to <email>` \| `--clear` | Set or remove System.AssignedTo — the one safe clear (`update --value ""` is refused). AssignedTo only; Owner stays unwritable |
| `devops-link estimate [<id>] [--review-mins <n>] [--test-mins <n>] [--token-load <n>]` | Read or set the three integer estimate fields — see *The three estimate fields*. Replacing a differing existing value needs `--overwrite` |
| `devops-link billing [<id>]` | Whether the card is commercially agreed and may be coded. Read-only; exits 2 when it may not. Included in `card` |
| `devops-link schema next\|sync\|worktree\|commit\|pick --branch <b>` | Allocate and land shared schema/enum IDs. `sync --base <base>` merges the schema branch into the feature branch: with `--base` equal to the schema branch (a placeholder card) that single merge is the whole delivery and `pick` is not used; with a release base, `pick` cherry-picks afterwards and exit 2 is a hand-off to a `merge-schema` task |
| `devops-link create --type <t> --title <t> [--parent\|--sibling <id>]` | Create a work item of any type. `--sibling` inherits area and iteration but links as Related, for follow-up work raised *from* a card. `--description-file` and `--tags` avoid `--field`'s semicolon split |
| `devops-link query --wiql "<text>"` | Run WIQL and list the matching cards. Read-only. `--limit <n>` caps the rows returned; `totalMatched` still reports the full count |
| `devops-link task <kind> [<parentId>] --state <s>` | Find-or-create a stage's child task and set its state — see references/tasks.md. `--assign <email>` routes it to a named person instead of the card's assignee or owner, on a reused task as well as a new one. `update-kb` records the KB decision on the card (Done or Removed, description required) |
| `devops-link tasks [<id>]` | List a card's child tasks, any open send-back, `queriesAnswer` (has the asker replied, and on what basis) and `codingHandBack` — advisory: which list a hand-back Coding task would belong on if one were left open. No flow uses it now that the runner closes its own Coding task (references/tasks.md). Included in `card` |
| `devops-link inbox` | Tasks a person has assigned to the bot in `Ready to Start` — the channel for work coming *back* (send-backs, answers, briefs), each with `kind`, `action` (`fix-round`/`answer`/`build`/`brief`), `description` and its `parent` card. Read-only, oldest first; never lists a task the bot itself last changed, nor a `paul-questions` task. See references/tasks.md |
| `devops-link questions [--json]` | Testers' questions waiting for Paul: every open Task tagged `paul-questions` (one per card, from the Test Tools 1.24 runner) with its `**Q<n> · T<t>.<s>**` comments that have no later `**Q<n> answer:**` by the bot - `[{taskId, parentId, parentTitle, parentAreaPath, codingVersion, branchHint, questions: [{n, stepRef, text, quote, askedBy, askedAt, followUp, commentId}]}]`. `--json` prints that bare array on one line. One WIQL call when nothing waits. Read-only; allowlisted. The backlog-run fast lane's watcher runs it |
| `devops-link comments [<id>]` | A card's comments as text, oldest first. `--count <n>` keeps the n most recent; `--since <date>` drops older; `--html` for the raw markup |
| `devops-link comment [<id>] --file <p>` | Add a comment |
| `devops-link docs …` | BookStack knowledge base — see references/kb.md before any write |
| `devops-link related [<id>]` | Cards already linked as Related, with type, state and an `inactive` flag |
| `devops-link link [<id>] --related <ids>` | Link cards as Related. `--mesh` also links them to each other |
| `devops-link unlink <id> --related <ids>` | Remove Related links |
| `devops-link apply <manifest.json>` | Many field writes in one go — one permission prompt |
| `devops-link notes path\|stamp\|status\|clear` | Draft note storage, and whether the drafts still match the code (status exits 2 when stale) |
| `devops-link notes check-tests <file.md> [--json]` | Check a Test Script against its format: errors and warnings with line numbers, exit 2 on any error. Needs no config or card. See *Test Script* |
| `devops-link branch [<id>] --title "<t>"` | Check the current git branch against the work item's expected branch. Read-only. Included in `card` |
| `devops-link fields --search <text>` | List display name → reference name → type. The authority on what a field is really called |
| `devops-link session set <id>` / `get` / `clear` | Track the active work item for this repo (`.devops-link/session.json`) |
| `devops-link update <id> --field <alias> …` | Write exactly one field |
| `devops-link config show` | Show the resolved org, project and field map |

### Writing a field

```
devops-link update 12345 --field coding-notes --file <path> --format markdown --mode append --heading "<date> — <summary>" --dry-run
```

- **Always `--dry-run` first**, show the user the merged result, and only run the real write
  after they approve.
- **Always use `--file`**, never `--value`, for note bodies. Multi-line text through PowerShell
  quoting is a reliability trap. Write the draft to the session scratchpad directory and pass the path.
- Field aliases: `coding-notes`, `release-notes`, `testing-notes`, `test-script`, `test-results`,
  `repro-steps`, `actual-outcome`, `acceptance-criteria`, `description`, `title`. A raw reference
  name (anything containing a dot) also works.
- `--mode` defaults to `append`. See the write-mode table below — only Coding Notes keeps the
  default; the other note fields are written with `overwrite`, and `test-script` refuses anything else.
- `--dry-run` returns `hasExistingValue` and `currentLength` alongside `merged`; add
  `--show-current` when the user needs to see the existing value in full next to the replacement
  (the Draft Release Notes decision is the usual case).
- Pass `--format markdown` on every rich-text write, Draft Release Notes included. Never
  `--format html` or `--format text` on a rich-text field.
- One field per invocation. Three fields means three `--dry-run` calls and three real calls.

### Markdown for rich-text fields

**Always write Markdown, never HTML, and leave every field you write in Markdown format** (Rupert,
2026-10-19): Coding Notes, Acceptance Criteria, Internal Release Notes, Notes for Testing, Draft
Release Notes, Release Notes Content and Description, on cards and tasks alike. A field still
stored as HTML is converted to Markdown when you write it - never matched, never left on HTML.

Use `##`/`###` headings, `-` bullets, `**bold**`, `_italic_`, `` `code` `` and `[text](url)`. The
CLI inserts the `---` separator and the `## <heading>` block when appending, so do not add your own.
HTML markup is **refused** rather than stored: it is what left `<hr>` and `<h1>Coding Notes</h1>`
inside card 19860's Coding Notes.

**Angle brackets must be written `&lt;` and `&gt;`** in anything you hand to `--file`. Azure DevOps
deletes anything shaped like an unknown tag when it saves a large-text field — in both formats, and
inside code spans too — so a plain `` `<parent title>` `` reaches the card as an empty code span.
`update` escapes what it can, but write the entities yourself and the rendered result is identical.

**Converting an HTML field is one-way, and its existing content must be converted too.**
`--dry-run` reports `storedFormat` (how the card holds it now) and `convertsToMarkdown`. Azure
DevOps does **not** convert existing content when the format is set through the API (measured), so
HTML left in the field shows as raw tags for good. Never drop existing content.

- **CLI with conversion** (its `--dry-run` output has an `existingConverted` key): an append to an
  HTML field converts the existing HTML to Markdown, moves the field to Markdown and appends. Check
  the dry run's `merged` has no tags left.
- **Older CLI (no `existingConverted` key) - interim rule:** never send an append to a field whose
  `storedFormat` is `html` and which has content - the old CLI keeps it on HTML, or with
  `--format markdown` mixes Markdown onto the HTML. Instead read the current value
  (`--dry-run --show-current`), convert it to Markdown yourself (every word kept, angle brackets as
  `&lt;`/`&gt;`), add `---`, the `## <heading>` and your new entry at the end, and write the whole
  field with `--mode overwrite --format markdown`. Empty fields and overwrites need nothing extra.
  The older CLI also escapes a line-start `>` callout to `&gt;`, so avoid `>` callouts until then.

When `convertsToMarkdown` is true, say so before the real write.

**Descriptions set with `--description-file`** (`create`, every `task` subcommand) are still stored
as HTML by the CLI. Write the file in Markdown anyway, and straight after the command run
`devops-link update <newId> --field description --file <same file> --format markdown --mode
overwrite` on the work item it created or updated. **Comments** (`devops-link comment`) are posted
as HTML by the CLI, which has no Markdown option yet - keep writing those as today.

## Working several cards at once

Cards are often delivered together. One is the **primary**: it owns the branch name, the others are
linked to it as Related, and all the work happens on that single branch.

- `devops-link session set <primary> --related <ids>` records the batch;
  `session add` / `session remove` adjust it mid-flight. `session get` returns `primary`, `related`
  and a flat `ids` list.
- Every other command still takes a single ID and falls back to the **primary** when given none, so
  `get`, `branch`, `attachments` and `update` behave exactly as they do for one card.
- Links are a **star**: primary ↔ each related. Azure DevOps creates the reciprocal side itself, so
  one `link` call covers both cards. `--mesh` additionally links the related cards to each other.

**Discovery runs in both directions.** Cards are frequently linked in Azure DevOps before anyone
starts coding, so always check `devops-link related <id>` before assuming a card stands alone. Never
expand a second hop — a related card's own related cards are not pulled in, or one `/wi` could drag
in an arbitrarily large graph. Never preselect a card whose `inactive` flag is true.

**Unlinking is offered, never automatic.** If the user declines a discovered card, ask separately
whether to remove the link, list exactly what would go, and make keeping the links the easy answer.
"Not part of this piece of work" and "linked by mistake" are different statements.

`unlink` only ever touches `System.LinkTypes.Related` relations, and is guarded by a revision test
so a concurrent edit fails the request rather than removing a relation that has shifted position.

### Writing back to a batch

Use `devops-link apply <manifest.json>` rather than one `update` per field per card — four fields
across three cards is twelve prompts otherwise. `--dry-run` returns `merged` (and `current` with
`--show-current`) for every entry so the whole batch is reviewable in one pass, and each entry
reports its own status so a partial write is visible rather than silent (exit 3).

Each card gets notes about **its own** requirement. The one deliberate cross-reference is a pointer
to the primary at the end of a related card's Coding Notes.

## Images on the card

Rich-text fields store pasted screenshots behind authenticated attachment URLs, so the field's own
text tells you nothing about what they show. `devops-link get` (and `card`) report which fields
carry one in **`imageFields`**; whenever that is non-empty, run `devops-link attachments <id>` and
open each returned `path` with the Read tool.

On a bug this matters: the screenshot in Repro Steps is frequently a clearer statement of the
problem than the prose beside it.

**Use `imageFields` rather than looking for `<img` yourself.** A field is authored in either the
HTML editor or the Markdown one, and the two spell an image completely differently — `<img src=…>`
against `![image.png](…)`. Checking for a tag finds the first and silently misses the second, which
is how work item 19396's screenshot went unseen: the card reported no images at all rather than an
image it could not read. `imageFields` and `attachments` share one parser, so they cannot disagree.

- Images are written to `<repo>/.devops-link/attachments/<id>/`, named after the field they came
  from. That directory is gitignored.
- Non-image attachments are **listed** in `otherAttachments` but not downloaded. Use `--all` if
  one is actually needed.
- `skipped` explains anything that was not fetched. An image hosted outside your Azure DevOps
  organization is refused by design — fetching it would send your credentials to whoever pasted
  it. Report that to the user rather than trying to retrieve it another way.

## Chargeable work — the Billing gate

A New Feature Request may be chargeable. `devops-link billing <id>` (or the `billing` block of
`card`) reports whether the commercial side is settled, and exits 2 when it is not.

| Billing value | Coding |
|---|---|
| `To Spec` | **Held** — but a specification is produced for it now (below) |
| `To Quote` | **Held** — not yet quoted |
| `Waiting acceptance` | **Held** — quoted, customer has not accepted |
| `No charge` | Allowed |
| `Charge accepted` | Allowed |
| `Charge billed` | Allowed — downstream of acceptance |
| unset | Allowed — the field is used on NFRs, not Bugs |

While a card is held you may still **triage it, refine the specification, answer questions and
comment on it**. What you must not do is write code, create a branch, or move a coding task —
those commit effort to work nobody has agreed to pay for, and pre-empt a decision that is often
the customer's to make.

**`To Spec` is the one held value that is asking for something**, and `billing.specAllowed` (or
`stage: "spec"` in the `card` output) reports it. Such a card gets a functional spec written to
**Acceptance Criteria** and a technical plan appended to Coding Notes, and a `Spec Review - `
task raised against the card's **Owner**; whatever is in Acceptance Criteria when that task is
marked `Done` is what gets built and what gets tested. Coding still waits for a **person** to
move Billing on. Full mechanics in references/tasks.md. `To Quote` and `Waiting acceptance` are
downstream of specification and get none of this — they are simply held. **A spec with a
non-trivial UI change carries a mock-up inline** (new window, tab, screen, grid, panel, or a changed
layout or flow) — drawn with the kit and embedded as attachment images per the `backlog-run` skill's
references/mockups.md; the same rule whether the spec is written by the loop or by hand here.

A value the CLI does not recognise comes back as `unknown` and is treated as held. That is
deliberate: a state nobody modelled is not evidence that the work was agreed.

**Never write the Billing field.** `update` and `apply` refuse it outright, along with the Area
and Owner fields, and the refusal names the field. Do not look for another route — moving Billing
is how a quote gets accepted. If a card looks ready to release, say so and let a person set it.

Measured over 3,069 cards: Billing is set on 1475 of 1475 Product Backlog Items and 33 of 1594
Bugs, which is why unset reads as "not chargeable work" rather than "unknown".

## Branch discipline

A work item is expected to be developed on `feature/<id>`, optionally followed by a description —
`feature/12345` and `feature/12345-sync-order-totals` both belong to work item 12345. The prefix is
configurable via `branchPrefix`.

`devops-link branch` (or the `branch` block of `card`) reports the state and never changes it:

| Field | Meaning |
|---|---|
| `matches` | The current branch belongs to this work item |
| `currentBranch` | `null` when HEAD is detached — check `detached` |
| `isGitRepo` | `false` means there is nothing to enforce; mention `reason` and carry on |
| `suggestedBranch` | `feature/<id>-<slug from the card title>` |
| `createCommand` | The exact `git checkout -b …` to run |
| `dirty` / `changedFiles` | Uncommitted work that a checkout would carry onto the new branch |

Creating or switching a branch is always a separate, explicit `git checkout` that the user has
approved — never a side effect of the check. Do not invent a branch name the user has not seen.

**One card, one branch, one pull request.** Do not divide a card's work into several cards or
several PRs, and never open a PR per release branch for the same change — the card's Coding
Version names one base branch (a release, or the schema branch for `Next Release After Tested OK`),
and the forward merges carry it up. Three exceptions: the user
asked; the pieces merge into a single master PR a person reviews once; or the work is genuinely
large and ships in sections that are each independently releasable — and that last one is
**proposed to the user and settled by them**, never decided here. A card too big to deliver whole
is a finding to report, not a licence to split it. Raising a `kb-documentation` card or a
`guide-finding` bug with `create --sibling` is unaffected: that is work arising *from* the card,
not a slice of it.

**Instruction files go to the schema branch, and only there.** `CLAUDE.md`,
`.github/copilot-instructions.md` and `.claude/rules/*.md` are read from whichever branch a
checkout is on, so a rule landing on one release branch is invisible from every other. Keep them
out of the feature branch and commit them straight to the schema branch — `schema worktree`,
apply the hunks, `schema commit` — with **no pull request**, exactly as a schema step travels.
`schema commit` only accepts paths on `schema.allowed`, so nothing else can ride along.

## Draft the notes early, and keep them aligned

Write the notes **as soon as the implementation looks complete**, not at wrap-up. Two reasons: they
are part of what the user is reviewing, and having them ready means the user can commit the work by
hand while the card is being updated instead of waiting.

1. Save four drafts per card into `devops-link notes path <id>`.
2. `devops-link notes stamp --base origin/<base branch>` — records a fingerprint of every file the
   branch has touched. **Always pass `--base`**, resolved from the card's Coding Version with
   `devops-link release <version>` — or, for the placeholder,
   `release "Next Release After Tested OK" --schema-branch <b>` (the schema branch). Both repos
   abandoned `master` years ago and deliver on
   `releases/*`; fingerprinting against a dead trunk covers ~12,000 files instead of the 5 the
   branch actually touched, so the drafts go stale on almost any change.
3. **Any later change to the implementation means updating the affected drafts and re-stamping**,
   in the same breath as the code change. Not at the end.

`devops-link notes status` says whether they still describe the code, and **exits 2 when they do
not**, naming the files that moved. Trust it rather than your memory of having regenerated them —
after a `/clear` that memory is gone, and a note describing an earlier version of the work is worse
than no note.

The fingerprint is over file *contents*, not a diff, so the user committing in parallel does not
register as a change. Only real edits do.

## The four write-back fields

Each field has a different audience. Never write the same text into more than one of them —
they should share no sentences.

| Alias | Field | Reader |
|---|---|---|
| `coding-notes` | Coding Notes | The next developer |
| `internal-release-notes` | Internal Release Notes and Lifecycle | Support |
| `draft-release-notes` | Draft Release Notes | **Customers** |
| `testing-notes` | Notes for Testing | Whoever verifies it, before they start |
| `test-script` | Test Script (PBI, Bug) | A tester, one step at a time, in NCompass Test Tools |

There are two release-note fields and they are not interchangeable. `internal-release-notes` is
for support and talks about data and process flows; `draft-release-notes` is customer-facing copy.
The bare alias `release-notes` still resolves to the internal field, but prefer the explicit names.

### Write modes

| Field | Default mode | When the field already has content |
|---|---|---|
| `coding-notes` | `append` | Always append, under a dated round heading. Never overwrite unless explicitly asked — the history is the point |
| `internal-release-notes` | **`overwrite`**, no heading | Replace with a complete account of how the feature now works, covering every round so far. Read the field first and carry over anything a tester or reviewer added |
| `draft-release-notes` | **`overwrite`** | **Stop and confirm first** — see below |
| `testing-notes` | **`overwrite`**, no heading | Replace with the current summary - where to test, preconditions, regression risk, the pointer to the Test Script. Read the field first and carry over anything a tester or reviewer added, such as their own extra checks |
| `test-script` | **`overwrite`** only - the CLI refuses an append | Replace with the whole current script every round, keeping every test ID and opening with "Changed since round N" from round 2 |

**Draft Release Notes is a draft, not a log.** It is meant to read as one clean paragraph, so a
second appended block makes it worse rather than richer. When it already has content:

1. Show the user the **existing** value and your **proposed replacement**, clearly labelled, side
   by side. `--dry-run --show-current` gives you both.
2. Ask which they want: replace it, append below it, or leave it alone.
3. Only then run the real write with the mode they chose.

Never silently overwrite it. The existing text may have been edited by a human after the last run,
and losing that without showing it first is the one genuinely destructive thing this workflow can do.

### Coding Notes — `coding-notes`, always append

Audience: the next developer to open this card.

**Write the same "what was done" summary you would give the user at the end of the run** — that
account is already the right shape and level of detail for this field, and it is the one place it
survives beyond the terminal. Write it once and reuse it wherever the run needs the same account
(the terminal summary, a PR description); do not draft several tellings of one change. Carry over:

- What was changed and why, at module/component level
- Files or areas touched, named specifically
- **What was verified** — build, lint and tests run, and what they actually reported. Say plainly if
  something was not verified or does not pass; a note claiming more than was checked is worse than
  no note
- Database or schema changes, migrations, data backfills
- Configuration, feature flags or environment changes needed
- **Judgement calls made and why** — the decisions a reviewer would otherwise have to reverse
  engineer from the diff
- Notable trade-offs, rejected alternatives, and anything deliberately left undone

What to drop from the terminal version: progress narration, tool mechanics, and anything that only
made sense in the moment. What stays is the account of the change itself.

Append under a dated heading so prior notes survive. Never overwrite Coding Notes unless the user
explicitly asks.

### Internal Release Notes and Lifecycle — `release-notes`

Audience: the support team. House style, carried over from the extension's own prompt:

> Create internal release notes for support, typically 1-2 paragraphs unless there is a lot
> more to say. They are interested in the database and user process flows, they are not
> interested in code.

So: what changes for a user or in the data, which processes behave differently, what support
should expect to see. No file names, no class names, no implementation detail.

**Say each thing once.** These notes run long through repetition rather than detail, and the same
half-dozen failures recur:

- **No "This release adds…" preamble.** Every note is about this release. Open with the change.
- **Do not name the change and then introduce it again as if it were new.** "adds a new Block
  Manual Store option to stock locations … there is now a Block Manual Store tick box" is one fact
  written twice.
- **Do not restate something in its negative.** "users should not be able to manually store items
  into" and "rather than being stored in by hand" are the same sentence twice.
- **Never enumerate absences.** "There are no configuration changes (no new settings, environment
  variables or feature flags), and no process changes" tells support nothing they did not already
  assume. Silence says it. Mention configuration only when there is some.
- **A schema change is a clause, not a paragraph** — the step and version numbers, the table, and
  what existing rows do. Every migration applies automatically on first startup, so saying so each
  time is boilerplate, and "no manual steps or data backfill are needed" is an absence again.
- **Keep what carries weight**: a limitation, a follow-up that has not shipped yet, the default
  existing data takes. Those are what support actually gets asked about.

Cutting repetition is not cutting content. The note is finished when nothing further can be
removed without losing a fact support would otherwise have to ask for.

Worked example — the same change at 85 words instead of 230, with nothing lost:

> Stock Location Administration has a new **Block Manual Store** tick box. Ticking it marks the
> location as one stock must reach through a proper route such as Loading Vans rather than by
> manual store, and the WAS/mobile API now reports each location as Allowed or Blocked.
>
> This release only records and publishes the setting. The WAS work that warns the user and
> actually blocks the manual store is still to come, so ticking the box stops nothing yet.
>
> Schema step 6264 (database version 6265) adds a column to the stock location table; existing
> locations default to allowed.

**Formatting.** Menu options, settings and configuration are italicised — in Markdown,
`_Stock > Example Setting Name_` — so a reader can see what to go and click. **Never
use bold**: emphasis is an editorial decision, and a human makes it when they approve the notes.
The heading-per-PBI and bullet-per-bug shape is Draft Release Notes' alone, because it exists for
the release-document merge; these notes stay prose, with no dated heading.

### Draft Release Notes — `draft-release-notes`

Audience: **customers**. This is the only field a person outside the company will read, and it has
a strict house style. **Read [references/draft-release-notes.md](references/draft-release-notes.md)
in full before drafting this field** — the style rules live there and only there.

If the change has no customer-visible effect at all — an internal refactor, a build fix — say so
and ask the user whether to skip this field rather than inventing a benefit.

### Notes for Testing — `testing-notes`

Audience: whoever verifies the change, read before they start. **When the card has a Test Script,
this is the summary, not the plan** - the steps live in the script, and two copies drift:

- Where to test: the build, the workstation or site set-up, the screens involved
- The preconditions in summary - the script's *Before you start* is the full tick list
- The regression risk: which neighbouring areas the change could disturb
- One closing line: "The full test plan is the Test Script (N tests, about M min)."

A card with no Test Script keeps the full plan here (preconditions, numbered steps, expected
results, regression, edge and negative cases). Either way, a later round of an open card says what
changed since the last test round: in the script's `## Changed since round N` section with its
`Re-run:` line when there is a script, otherwise in a section of this field.

### Test Script — `test-script`

Audience: a tester who has never seen the code, working through the card **one step at a time in
NCompass Test Tools' guided runner** - which parses the field, so the format is a contract, not a
style. **Read [references/test-script-format.md](references/test-script-format.md) in full before
writing one** - it is format v1.2. The reference scripts are the format check's fixtures in the
DevOps-Link repo (`src/test/fixtures/test-scripts/`); **21167 is the showcase** to copy (v1.1, plus a v1.2 Tip on T2), and
21811, 22271, 22996 and 23257 are the others. Product Backlog Items and Bugs only. In brief:

- Start from Acceptance Criteria and the change actually made: every criterion is covered by at
  least one test, and regression checks are their own group (`## Group E - Regression`).
- **`## What this round checks` is required**, straight after the Build line: two or three
  sentences on what the card changes and what these tests prove. The runner shows it on its start
  page and in the evidence report.
- Groups of 1-5 tests; a test about 5 minutes, 15 at most; time is `About <m> min`.
- **One action and one check per step.** A check line states one result, with numbers where it
  can ("the Details grid lists 2 items"); split "check every field" by area (top, item block,
  footer), each its own step. A step with no check is a set-up step; the last step of a test has
  one unless it is a tidy-up.
- **Check kinds.** `You should see:` means on screen. Anywhere else, name it in brackets:
  `[database]`, `[log file]` (and say which log), `[file]`, `[website]`, `[email]`, `[portal]`,
  `[wait]` or `[other app]`. A step that carries a ```` ```sql ```` block is `[database]`; set-up
  SQL goes in Before you start or a `Before:` line, never in a checked step.
- **Evidence** is one of `screenshot of <what>`, `file`, `sql`, `none` - always say what the
  screenshot must show (`screenshot of the Details grid`).
- **Test data is made through the screens.** One `### <ID> <description>` item per record the tests
  need, under `## Test data`, with numbered steps that make it and an indented `Record <ID>: <what>`
  line. Add `Find one instead:` with a read-only query only where ordinary data will do. SQL makes
  data only when no screen can, and the script says why.
- **Recorded values.** A step that produces something a later step needs gets `Record S1: <what>`;
  later steps say `{S1}`, always next to a short name ("the part-collected return {R1}"), never a
  bare code. IDs are a capital letter and a number, recorded once.
- **Name controls from the form's designer** - the `.Text` the user sees, read from the
  `*.Designer.vb` (or the page's markup) on the card's branch - and say where each is on screen.
  Never from memory or from the card's wording: a control that does not exist is the fault
  testers report most.
- Real screen names (_Menu > Window_), buttons in **bold**; never code, file names, routines or
  internal tooling, and never "Claude", "AI" or "Cocoder". SQL must run on SQL Server 2012.
- **No history in steps or titles** - no reviewer names, "Neil's case" or fix narrative. What
  changed and why goes under Changed since.
- **Test IDs are never renumbered.** Round 2 on: keep every ID, tag `Changed in round <r>` /
  `New in round <r>`, retire a dropped test rather than delete it, and open with `## Changed since
  round <n-1>` ending in a `Re-run:` line. A new test takes the next unused number and goes at the
  end of the last group, or in a new group after it, because IDs must ascend through the document.
  Splitting a step into two renumbers that test's steps, not the tests. The tester's Test Results
  on the previous Test task (failed tests, notes, screenshots) are the evidence for what changed.
- **Only a new build starts a new round.** A rewording with no code change - after a
  tester's question, say - keeps the round number, adds a `Wording clarified: T4.3 - <what
  changed>` bullet under Changed since, and adds nothing to Re-run, so earlier passes stand. A
  round 1 script reworded this way opens `## Changed since round 0` for it, with no Re-run line.
- **A Tip (v1.2)** is an indented `Tip: ...` line, the step's last, after its check and any Record
  line: extra help the runner shows to every tester under a step that is right but hard to follow
  (where the control is, how to make the data). One per step, never empty. An answer to a tester's
  question is folded in this way or as a rewording, never as a new round.

**Run the format check before writing the field**, and fix until it exits 0; then read the warnings
and fix what is real (a trailing tidy-up step with no check is fine). `update` and `apply` run the
same check and refuse a failing script and any append, so skipping it only moves the failure:

```
devops-link notes check-tests test-script.md
devops-link update <id> --field test-script --file test-script.md --format markdown --mode overwrite
```

`get` and `card` include the Test Script and Test Results in the `markdown` block once either is
non-empty (`get <id> --fields Custom.TestScript,Custom.TestResults` for the stored text); Test
Results screenshots show in `imageFields`, so `attachments <taskId>` fetches them.

## Checking user-visible changes

When a change alters something on screen, offer the user the chance to paste a screenshot before any
notes are written — it is the only way to catch a control that landed in the wrong place, a
mislabelled button, or layout that broke.

Signals that a change is user-visible: WinForms designer files, `.aspx` / `.ascx` / `.cshtml` /
`.xaml`, `.resx` string changes, CSS, or any added, moved, renamed or relabelled control or message.
A pure back-end change should not trigger the offer at all.

It is **always skippable and never asked twice** — the user may be away from the machine that runs
the app. A skipped check is then stated plainly at wrap-up, because it is a gap in the evidence.

Where the card carries its own screenshots from `devops-link attachments`, those are the "before"
and the paste is the "after". Comparing them is the most direct evidence a reported bug is fixed.

A screenshot you have verified is also good raw material for **Notes for Testing**: what you just
looked at and confirmed is exactly what a tester needs to repeat.

## Several repositories, one backlog

The project covers **NCompass**, the **Sync Tool** (`source\Magento Sync Tool` — a repo in a
different Azure DevOps project, syncing to Magento, Shopify, BigCommerce and WooCommerce), **NCM**
and **WAS**. Since 2026-10-10 every card is worked from the NCompass checkout, with the other repos
edited in their own worktrees; `devops-link repo` reports which repo a checkout is from the git
remote, and `route` is run from the NCompass checkout only (the other areas are its
`additionalAreas`, so from their own checkouts their cards read `other-repo`).

`devops-link route <id>` (or the `route` block of `card`) says whether a card belongs here. It
exits 2 for anything except `current-repo`:

| Verdict | Meaning |
|---|---|
| `current-repo` | Work it |
| `other-repo` | Belongs to the other codebase — a session opened there should take it |
| `unsure` | Cannot be settled here; a human decides |

**The Area field decides it when set, and is trusted.** The team maintains it deliberately, so an
area naming a repository ends the question — `basis: "area"`. An area naming anything else (NCM,
WAS, API, Imagebase — none of them built here) is `unsure`, never a guess.

Only a card left on the **project root** — which is what "no area" looks like, since Azure DevOps
always has one set — falls back to Coding Version and keywords. Those are positive-only: one
firing is evidence, none firing is not (and `Next Release After Tested OK` is no signal at all),
so a card nothing points at stays here at **low** confidence, reported as `basis: "default"`.

**When the code isn't there, suspect the area.** If a card's screen or routine cannot be found in
this repo, run `devops-link route <id> --ignore-area` — it re-judges on the signals alone. Pointing
at the other repo means the area is probably wrong. Report it; do not hunt on in the wrong
codebase.

**Never write the Area field, and never offer to.** A wrong area is reported for a human to fix.

### Release branches

**`master` is never the base.** NCompass abandoned it in 2022, the Sync Tool in 2017; all work is
delivered on `releases/*`. `devops-link release <version>` resolves and validates:

```
NCompass   11.17     -> releases/1117
Sync Tool  11.17     -> releases/51.11.17    (same release, other spelling)
Sync Tool  51.11.17  -> releases/51.11.17
```

Either spelling resolves, which matters because most Sync Tool cards carry the NCompass number.
It exits 2 when the branch is not on origin — a real case, since a release is not always
cut in both repos at once. Resolve each version **once per session** and reuse the answer — the
mapping does not change mid-run.

**A card with no explicit release bases on the schema branch.** An empty Coding Version, or the
picklist value **`Next Release After Tested OK`** (the placeholder), means no release has been
chosen: the field is set to the placeholder when work starts (**only if it was empty** — a
non-empty value is never overwritten), the feature branch is cut from the schema branch, the PR
targets it, and the real release is written when the Merge task is completed after testing.
`devops-link release "Next Release After Tested OK" --schema-branch <b>` maps the schema branch
to this repo (`releases/1119` → `releases/51.11.19` in the Sync Tool) and exits 0 `pending: true`;
a mapped branch that is not on origin is a question for a person, never a cut. A numeric version
is a deliberate commitment and keeps the release flow above. `TBC`, `n/a` and other free text
are neither: never default them — ask, and park the card on `cocoder-questions` if nobody is
there to answer.

## Schema and enum changes — shared ID pools

Database schema steps and enum member values come from **sequences everybody draws from**. Two
feature branches can each take "the next number" and only collide later, at merge or at runtime.
So the number never comes from your checkout — a checkout of `releases/1118` held step 6248 while
origin held 6251, and allocating locally would have handed out an ID three changes stale.

This applies to `SchemaChanges.vb` (`Case NNNN` steps), `Libraries/**/Enums/*.vb` (members with
explicit values - `ncSettingID`, `ncSettingType`), `ncFunctionCode` in
`SecurityManagementFunctions.vb`, DB lookup rows that arrive as a step, and `modGlobal.vb`'s
`lngDatabaseSchemaVersion`. **Every one of them is committed to the schema branch the moment it is
allocated** - the step, or the enum member with its value - and only what the ID is *for* (the
function's definition, the `AddSettingToGCE` line, the code that reads the setting) is written on
the feature branch.

**Ask which branch schema changes go to. Never guess it, never infer it, never carry it over from
a previous session.** On a `Next Release After Tested OK` card it is already settled - the schema
branch is the card's base; otherwise ask once when a schema or enum change is first needed, use it
for the rest of the session, and ask again next session. `11.17`, `1117` and `releases/1117` are
all accepted.

```
devops-link schema sync --branch <b> --base <base>   # merge the schema branch INTO the feature branch first
devops-link schema next --branch <b>                 # e.g. 6252
devops-link schema worktree --branch <b>             # prints the worktree path
   → author the change THERE, using that number
devops-link schema commit --branch <b> --message "..." --expect-step 6252
devops-link schema sync --branch <b> --base <b>      # placeholder card: the base IS the schema branch - one merge, done
devops-link schema pick --sha <sha>                  # explicit-version card: cherry-pick onto the feature branch
```

- **Sync first.** `schema sync` merges the card's base branch into the feature branch, then the
  schema branch if the base does not yet contain it (feature work committed first), so the branch
  carries every earlier step and any pick applies cleanly. `--base` is the branch the card is coded
  against: the schema branch itself on a placeholder card, where the one merge delivers the
  reservation and **`pick` is not used**; the release on an explicit-version card, where a schema
  branch that is a *later* release is refused (`wrong-direction`) rather than merged, since the PR
  would carry that release's work. `merged: false` means there was nothing to do. **Exit 2 - a
  conflict (aborted, files listed) or wrong direction - is a hand-off, not a merge to attempt by
  hand**: on an explicit-version card raise `devops-link task merge-schema <id>` (assigned to the
  card's Assigned To, else Owner) asking the developer to merge and push, park the card on
  `cocoder-questions`, and move on - when the task is Done or assigned to the bot, the card resumes
  on its branch. A placeholder card has no second branch for anyone to merge, so a conflict there
  is a stale branch: report it with the files, on the card.
- **Author in the worktree, never on the feature branch.** Writing it on the feature branch and
  copying it up leaves two independent copies of the same edit — no shared ancestry, and a
  guaranteed conflict at the next merge. Your feature checkout is never switched and nothing is
  ever stashed.
- **One change per schema step, and `schema commit` enforces it.** Each `Case NNNN` performs
  exactly one change — four columns to add to a table means four consecutive steps and the version
  advancing by 4, never one step doing four column adds. The commit refuses (exit 2, JSON naming
  the step, the statement and the rule) any step it adds or edits that names two columns in one
  `ALTER TABLE ... ADD`, or makes two changes — two ALTERs, an ALTER plus a CREATE INDEX, an
  `AddColumn` plus a backfill `UPDATE`, two INSERTs. A `CREATE TABLE` or an `INSERT` naming many
  columns is one change and passes. There is no override: split the step. `--dry-run` runs the
  same check without pushing, so check before committing. The reason is the upgrade log: a failure
  reports only the step number, so one change per step is what makes "failed at step 6273" name
  the exact change and lets that step be skipped knowing exactly what is being left out.
- **Adding step `N` also sets `lngDatabaseSchemaVersion` to `N + 1`** — the constant is documented
  as one above the last step, which is why it *is* the next free number. `schema next` checks the
  two agree and refuses if they don't; that means a half-applied change, not a number to guess past.
- `modGlobal.vb` may only change that one line on the schema branch. Its other globals belong on
  the feature branch, and the commit is refused if they come along.
- `--expect-step` re-checks nobody took the ID while you were working. If they did, re-allocate and
  redo the change on the new number — never commit the duplicate.
- A cherry-pick conflict is reported (exit 2), not resolved. The schema commit is already safely on
  the schema branch; the feature branch's copy has diverged and wants a human.

## The three estimate fields

`devops-link estimate` reads and writes what a card is expected to cost, in three currencies:

| Field | Flag | Unit | Cap |
|---|---|---|---|
| Estimated Code Review Mins | `--review-mins` | developer minutes to review the diff | 2400 |
| Estimated Test Mins | `--test-mins` | minutes to test the result | 2400 |
| Estimated Token Load in Thousands | `--token-load` | thousands of tokens to build it | 5000 |

Review and test are deliberately separate: they do not correlate — a one-line pricing change can
be ten minutes of review and two hours of testing on a till — and they land on separate queues
(Code Review goes to a pool, Test to a named person). Over a cap the card is a project to be
split, and the command refuses rather than writing the number.

These are **integer** fields, which is why they have their own command: `update` reads the
current value as a string, so an integer reads back as empty — it would report an
already-estimated card as `hasExistingValue: false` and then overwrite it. `update` and
`apply` refuse all three and point here. Replacing a *differing* existing value needs
`--overwrite`; re-sending the same number is a no-op. The backlog sweeps pass `--overwrite`
by standing user decision (2026-08-26) - a fresher estimate wins - and the command always
reports the previous values so a change stays traceable. Zero is a value ("0 minutes to test");
unset reports as `null`.
`card`, `get` and `query --fields` all report the estimates, so ordering work by them costs
no extra reads.

Write estimates from evidence, not impressions — the anchor tables live in the `backlog-survey`
skill's references/rubric.md. The retired blended field `Custom.EstimatedHumanEffortMins` is
never written; its two components replaced it.

**A card being worked is estimated as it starts.** Both flows already hold an `estimates` block
from the `card` call, which names whichever of the three is `null`; fill those in with
`devops-link estimate` — `/wi` at step 8, `backlog-run` at step 4, in each case as the card moves
to `In Progress` and before any code is written. Read the rubric's anchor tables first (once per
run, not once per card): a figure off the top of the head is worse than no figure, because on the
card it is indistinguishable from a measured one.

**Estimate before implementing, never after.** Afterwards the token load is a *measurement*, and
these fields are named Estimated for a reason — the Code Review and Test tasks ask their owner to
record the actual minutes in a comment, and that comparison is worthless if the estimate has
quietly been replaced by the outcome.

**A value already on the card is left alone.** Refreshing estimates is the survey sweeps' job, and
they pass `--overwrite` for it; a processing run only fills gaps, so a number a person corrected
by hand survives the card being worked. Send only the flags whose fields are unset — the command
merges, and re-sending an identical number is a no-op either way. A failure here is reported in one
line and stepped over: estimates are bookkeeping and must never block the work.

## Configuration

Resolved with precedence: environment → `./.devops-link.json` → `~/.devops-link/config.json`.

Auth uses `DEVOPS_LINK_PAT` (or `AZURE_DEVOPS_PAT`) when set, otherwise the Azure CLI, which
needs `az login`. **Set `DEVOPS_LINK_PAT` for unattended runs** — the Azure CLI path spawns `az`
for a token on every command, which costs 1-2 seconds each time.

If a call fails with a config or auth error, run `devops-link config show` and `devops-link test`
and report what is missing. Do not attempt to work around it by calling Azure DevOps another way.

## Field reference names

The defaults are a starting point, not verified truth — Azure DevOps derives custom reference
names from display names in ways that are easy to guess wrong. If an update fails with
"Field '...' is not defined in this project", run `devops-link fields --search notes`, show the
user the real reference names, and tell them to correct `~/.devops-link/config.json`. Do not
silently substitute a different field.

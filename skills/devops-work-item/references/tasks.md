# Child tasks, card state, and the fix round

Full mechanics for the board workflow. The safety rules are restated in SKILL.md; this file is
loaded when a stage actually needs to move a task, set a card's state, raise a Queries task, or
run a fix round.

Every `--description-file` here is a Markdown file, and the command is followed by the Markdown
overwrite of that task's description (SKILL.md *Markdown for rich-text fields*), because the CLI
still stores it as HTML.

## Child tasks — how the board is read

A card is delivered through child **Tasks** whose titles are `<stage> - <parent title>` and whose
Activity says which stage they are. The team reads remaining work by scanning those, so the title
has to match exactly — `devops-link task` builds it for you rather than leaving it to be typed.

| Kind | Title prefix | Activity |
|---|---|---|
| `coding` | `Coding - ` | Development |
| `review-changes` | `Coding - Review Changes - ` | Development |
| `failed-testing` | `Coding - Failed Testing - ` | Development |
| `queries` | `Queries - ` | Development |
| `spec-review` | `Spec Review - ` | Requirements |
| `code-review` | `Code Review - ` | Development |
| `compile-code` | `Compile code - ` | Deployment |
| `test` | `Test - ` | Testing |
| `merge` | `Merge after Testing Completed Successfully - ` | Deployment |
| `release-notes` | `Update release notes - ` | Documentation |
| `internal-release-notes` | `Internal Release Notes - ` | Development |
| `docs-review` | `Documentation - Review Changes - ` | Documentation |
| `merge-schema` | `Merge Schema Branch - ` | Development |
| `set-version` | `Set Coding Version - ` | Development |
| `update-kb` | `Update KB - ` | Documentation |

States are `To Do`, `Ready to Start`, `In Progress`, `Done`, `Removed`. **There is no "Complete"** —
the completed state is `Done`.

**Test, then merge** (lead, 2026-10-05). A pull request is completed only after testing has
passed, and the board carries that as a chain of three tasks, each naming the next:

| Task | Standing direction (`--standing-description`) | Who moves it on |
|---|---|---|
| `code-review` | Review, sanity-check locally, activate the Test task. **Do not merge yet.** | the reviewer |
| `test` | On success, activate the Merge task; on failure raise `Coding - Failed Testing - ` | the tester |
| `merge` | Forward merges current → choose the release → retarget the PR if the chosen release is not the schema branch (check with `git merge-tree --write-tree`) → complete it → write the real Coding Version (`update <id> --field Custom.CodingVersion --value "<NN.MM>" --mode overwrite`) → mark Done | the developer |

`merge` is born `To Do` on the card's Assigned To, Activity `Deployment` (it replaced
`compile-code`), and is reused rather than recreated on a fix round - it only closes when
somebody merges. The words live in `STANDING_DIRECTIONS` (`src/core/workItemTasks.ts`) and are
written by `--standing-description`, appended after any `--description` given, so every flow
says the same thing; the chain is the whole mechanism, because nothing else stops a reviewer
completing the PR on the spot. The direction is the checklist above because on a
**`Next Release After Tested OK`** card the Merge task is where the release is chosen: the PR was
opened against the schema branch, and completing the task is what writes the real version to the
card. On a card with a numeric Coding Version the release was fixed at the start, so "choose" and
"retarget" are no-ops and the version is already right. A card whose branch carries a schema step
is tagged `SchemaChange` on the card and its Test task (`devops-link schema touched`, then `tag
--add`), and its Merge task takes `--schema-change` so the direction says to confirm the step is on
the branch being merged into - the schema branch, or the chosen release once it is merged forward -
before completing.

**`update-kb` is a record, not a request**, and the only kind created already closed. It answers
"what was decided about the knowledge base on this card", following the same convention a person
uses for `Update release notes - `. `Done` — the question is answered and nothing further is owed
(a page written, a `kb-documentation` card raised, or an open card already covering it).
`Removed` — no change was needed. The description carries the reasoning, and the CLI **refuses a
blank one and refuses to leave the task open**: an empty task reads as a decision taken while
recording nothing, which is the failure it exists to fix — on 2026-09-24 only 1 of 28 delivered
pull requests mentioned the KB and the cards carried nothing. It is assigned to the bot that made
the call, which cannot reach the inbox (that wants `Ready to Start` *and* a last changer who is
not the bot).

**A Task can only be created `To Do`.** Azure DevOps refuses any other state outright — *"the
field 'State' contains the value 'Done' that is not in the list of supported values"*, measured on
card 20099, and the same for `Ready to Start` on task 21494 — so the CLI creates every task `To Do`
and moves it to the `--state` asked for in a second call, reporting `createdAs` and `thenMovedTo`.
One `devops-link task` call is enough whatever the target state.

`devops-link tasks <id>` lists a card's children with the stage each title names, and is the
read-only way to see where a card has got to (`devops-link card <id>` includes the same summary).

```
devops-link task coding 18576 --state "In Progress"      # starting work
devops-link task coding 18576 --state "Done"             # coding finished
devops-link task code-review 18576 --state "Ready to Start"
```

- It **finds the existing task** of that kind and moves it; only when there is none does it create
  one. A `Done` or `Removed` task is never reopened — a new card is created instead, so a second
  pass through a stage stays visible rather than being overwritten.
- Matching is on the **title prefix**, not Activity: Coding, Code Review and Internal Release Notes
  all share `Development`, so Activity cannot tell them apart.
- New tasks are created as Task / Priority 3 / the kind's Activity, inheriting the parent's area
  and iteration path so the card lands on the right board, and assigned to the parent's owner —
  or to you when the parent has nobody on it.
- A Task cannot be *created* in `In Progress` or `Ready to Start` — the state machine rejects it —
  so the CLI creates it `To Do` and moves it in the same command (above). Calling with
  `--state "To Do"` first and again with the target state still works; it is just no longer needed.
- `otherOpen` in the output means the card has more than one open task of that kind. The lowest id
  was used; report it, since it usually means the card wants tidying by hand.
- `--dry-run` reports the action without writing. The command is off the permission allowlist, so
  a real run prompts.
- `--description <text>` is written only when a task is **created**. Reusing an existing task
  reports `descriptionIgnored` rather than overwriting what somebody already put there.
- Every kind is assigned to the parent's **Assigned To** except `docs-review` and `spec-review`,
  which go to the parent's **Owner** - both ask the person the work is *for* to check something,
  and the assignee is the developer who produced it - and `merge-schema` (explicit-version cards
  only: a placeholder card is based on the schema branch and has nothing to merge in by hand),
  which goes to the Assigned To and falls back to the Owner when nobody is assigned, because a
  merge nobody is asked to do never happens. `assigneeSource` in the output says which was used.
- Set or clear an assignee with `devops-link assign <id> --to <email>` / `--clear` — the one safe
  way: `update --value ""` is refused by the server, and clearing takes a `remove` operation
  nothing else sends. Idempotent (clearing an empty field, or re-assigning the same person, is a
  no-op, not an error). AssignedTo only — Owner is a decision a person owns and stays unwritable.
- Task state transitions go through `devops-link state <taskId> --state <s>` when you have the id
  (it validates against the Task vocabulary), or `devops-link task <kind> --state <s>` by stage.
  Neither can close a Queries task — Done there is the asker's signal that they have replied.

## Spec review — approving a specification before any code

A card whose Billing is `To Spec` gets a specification written for it rather than being skipped:
the **functional spec** into **Acceptance Criteria** (overwrite — it is a field a human is expected
to edit), the **technical plan** appended to **Coding Notes** under a dated heading saying no code
has been written yet. They are two documents for two readers, and welding them into one is how a
requester ends up being asked to review type names.

```
devops-link update <id> --field acceptance-criteria --file spec.md --format markdown --mode overwrite
devops-link task spec-review <id> --state "To Do" --description-file <pointer.md>
devops-link task spec-review <id> --state "Ready to Start"
```

**Whatever is in Acceptance Criteria when the Spec Review task is marked `Done` is what gets
built, and what the tester tests against.** That makes the Owner's review one step: read it, fix
the wrong lines by editing the field, mark the task Done — their edit *is* the accepted spec. Say
so in the task description, along with where the specification is, that a reply belongs on the
card rather than on the task, and that a *materially different* specification is asked for by
commenting on the card and leaving the task open (a finished task is never reopened, so there is
no other signal).

**Coding still waits for a person to move Billing on.** Producing the specification is not
agreeing the charge, and this tooling never writes that field — `update` refuses it. Once Billing
clears, the coding round regenerates the technical plan from the current Acceptance Criteria
rather than trusting the one the spec round left behind: the Owner may have rewritten the spec
under it.

## The card's own state

A card has its own state, separate from its tasks: `New`, `Queries`, `Queued for Sprint`,
`In Progress`, `Procedure Guides Only`, `Done`, `Removed`.

`Tested OK` and `Approved` were retired on 2026-09-02 and are refused: over the 1,481 cards changed
in the preceding 120 days, `Tested OK` scored 0 and `Approved` scored 1. `Procedure Guides Only`
reads like the same kind of relic and is not — 35 cards sit in it.

```
devops-link state <id> --state "In Progress"
```

**Move the card to `In Progress` when you actually start writing code** — not while reading,
routing or planning it, and never for a review-only pass. That is the point at which the board
should show the card as being worked.

`update` cannot do this. It is built for rich-text fields and merges rather than replaces, so in
its default append mode it would write `"Queued for Sprint\n\nIn Progress"` — a value no state
machine accepts. `state` writes the field outright and validates it first.

Reopening a finished card needs `--reopen`, so starting work cannot quietly resurrect something
already delivered.

## Blocked pending answers — the Queries task

When a card cannot proceed until somebody answers something, the questions go in a **comment on
the card** and a **`Queries - <card title>`** task records the block on the board.

Both halves are needed. A comment threads, notifies, and is where the reply belongs — but it is
invisible to anyone scanning the board, so a card can sit blocked for a week looking active. The
task says *that* the card is waiting; the comment says what for.

```
devops-link comment <id> --file <questions.html>
devops-link task queries <id> --state "To Do" --description-file <pointer.md>
devops-link task queries <id> --state "Ready to Start"
```

The two calls still work, but one is enough now: `--state "Ready to Start" --description-file
<pointer.md>` creates the task `To Do` with its description and moves it in the same command.

**The task description must tell the reader where to go and how to close it.** Whoever picks the
task up will not have this conversation, and a description that only restates the questions
invites the answer in the wrong place — where nothing will read it. Cover exactly three things:

1. The questions are in a **comment on this card** — say how many there are.
2. **Reply in a comment on the card**, not in this task.
3. **Assign this task to Copilot Coding** once answered (marking it `Done` also works) - either
   is the signal the card is unblocked, and the hand-over is what puts it in the bot's inbox.

Keep it to a short paragraph. A summary of what is open is useful; the full questions are not —
they are one click away and duplicating them means two copies that disagree.

> This card is blocked pending answers. Three questions have been posted as a comment on this
> card — they cover whether the send should be abandoned on a failed save, how long a remembered
> password should last, and which branches the new setting applies to. **Please reply in a comment
> on this card rather than on this task, then assign this task back to Copilot Coding once you have.** The work is
> otherwise ready to start.

`devops-link tasks <id>` (and `card <id>`) report an open one in **`openQueries`**, and beside
it **`queriesAnswer`**: whether a reply has arrived - `basis: "comment"` (somebody other than
the bot commented on the card after the task was raised; the comments are quoted as text) or
`"assigned-to-bot"` (the asker handed the task to Copilot Coding). Close it yourself only then,
with `devops-link task queries <id> --state Done`: the CLI reads the same signal and refuses
otherwise, because Done without a reply would hide a question nobody answered.

## Sent back for changes — the fix round

A card is sent back by adding a task to it, with what needs changing in the description. There is
no new card either way, so the fix keeps the history of the work that needed it.

| Task | Raised by | Means |
|---|---|---|
| `Coding - Review Changes - <card title>` | Whoever reviews the work | Changes wanted before it goes further |
| `Coding - Review Comments - <card title>` | Whoever reviews the work | Same kind: "I have left comments on the PR" - the reviewer set their Code Review back to To Do |
| `Coding - Failed Testing - <card title>` | Whoever tests it | A defect in work already delivered |

Two kinds rather than one because the board is read by scanning titles, and "failed testing" on a
card that never reached testing misreports which stage rejected it.

`devops-link tasks <id>` reports them in **`openReviewChanges`** and **`openFailedTesting`**. When
either is non-empty the run is a fix round, and both are handled the same way:

1. Move whichever task was raised to `In Progress` — `devops-link task review-changes <id>` or
   `task failed-testing <id>` — and read its description; that is this round's requirement.
2. Fix it **on the original card's branch**. No new card, no new branch, no new session batch.
   Coding Notes gets this round appended; Internal Release Notes and Notes for Testing are
   replaced with the full current account and test plan (SKILL.md *Write modes*).
3. Answer every comment on the card's pull request: `devops-link pr inbox --pr <prId>` lists the
   threads still owed a reply; reply on each with `pr reply` - no @-mention; the reviewer is @-mentioned once, on the
   Code Review task at hand-back - and never resolve one. PR comments
   never start a round by themselves - they wait for this task (team process, 9 Dec 2026).
4. Move that same task to `Done`, then put the card back round the loop (team process, 3 and
   9 Dec 2026):
   - **Coding**: never a second one - comment the round on the existing Coding task.
   - **Code Review**: reuse the reviewer's open one and keep its assignee. Comment the round with an
     @-mention, then set the state `devops-link state-history <crTaskId>` reports as
     `reviewHandBackState` - **In Progress** if they had started it, else Ready to Start. Only
     when none is open, create one (Ready to Start) for whoever raised the send-back.
   - **Test**: reuse an open one (comment); otherwise a new one, To Do. `task merge` finds the
     open Merge task from the first round and leaves it.
   - People may reopen an old send-back instead of raising a new one: only what was added after it
     was last Done is this round.

Every one of those is a *new* task, because the previous round's is `Done` and a finished task is
never reopened. That is the point: the board shows how many times the card went round, and the
tester gets a task listing what to re-check rather than being asked to retest the card from scratch.

**When the `backlog-run` runner works the round instead**, the new `coding` task is created,
assigned to **Copilot Coding** (`cocoding@findesolutions.com`) and closed `Done`. The runner has
written, built and pushed the code by the time these tasks exist, so a Coding task sitting on a
developer's list asks them for work already finished, and the board reports coding outstanding on
a card that is actually waiting for a reviewer.

The **Code Review** task is the hand-back: `Ready to Start`, on the parent's Assigned To, carrying
the instruction the Coding task used to hold - read the implementation, run it locally, and note
that nothing was verified against a live database. **A card that genuinely needs a developer to
write code gets a Coding task added by hand**; that is a person's call, not the runner's.

Closing it cannot queue the card back to the runner: the inbox lists only tasks assigned to the
bot in `Ready to Start`, and never one the bot itself last changed. Where a Coding task is already
open, `task coding` reuses it, so the runner closes *that* one and takes the developer's name off
it - the intended outcome, but a person's task changing hands, so the runner says whose it was.

**Both prefixes deliberately extend `Coding - `.** They read correctly on the board that way, and
the matcher prefers the longest prefix, so `task coding --state Done` can never close either by
mistake. The bare stage name — `Coding - Review Changes`, `Coding - Failed Testing` — is matched
too, since a person types these titles by hand. `Fix - <card>`, the title NCompass Test Tools 1.23
gave a failed round, is matched as `failed-testing` as well; it is never created.

## Handing work to Cocoder — the inbox

Any Task **assigned to Copilot Coding in `Ready to Start`** is picked up by the next
`/backlog-run` tick, ahead of new work, and read together with its parent card. That is the
whole contract: no tag, no query membership, and the parent's own state and assignee are left
alone. `devops-link inbox` lists what is waiting - a tester's questions first, then the oldest
hand-over first - with the stage each title names and what it asks for:

| Assigned to the bot | Read as |
|---|---|
| `Question - T4.3: <first words>` | a tester's question from the Test Tools 1.23 runner (Ask Paul; 1.24 uses the questions task below), with the question, the step and the build in the description: answered by a comment on the task, the Test Script corrected in place when the step was wrong |
| `Coding - Review Changes - <card>` / `Coding - Failed Testing - <card>` / `Fix - <card>` | a fix round on the parent, on its existing branch and pull request |
| `Queries - <card>` | the answers have been given: read the card's comments, then build it |
| `Coding - <card>` | build the card, as a named single-card run would |
| `Merge Schema Branch - <card>` | the developer has merged the schema branch into an explicit-version card's feature branch: build the card on that branch |
| `Write Test Script - <card>` | write the parent's Test Script from its Acceptance Criteria, Notes for Testing and code changes, shorten Notes for Testing, close the task. No code, no pull request - for a card somebody coded by hand |
| `Set Coding Version - <card>` | raised by `pending-version sweep` for the developer (Assigned To, else Owner): the PR completed but the Coding Version still reads the placeholder and the release could not be read off the PRs (Merge task open, or two releases). Never the bot's. |
| anything else | a brief: the description is the requirement, the parent is background |

**`Questions - <card>`, tagged `paul-questions`, is never an inbox item.** NCompass Test Tools 1.24 creates one
per card on its first question, In Progress on Copilot Coding, and posts each question as a comment on it
(`**Q7 · T4.3** - ...`). The `backlog-run questions` fast lane answers them (`**Q7 answer:** ...`), read by
`devops-link questions`; nothing ever closes, reassigns or retitles that task while the card is in testing.

The bot moves the task to `In Progress` when it takes it and to `Done` when it finishes; a task
it cannot act on comes back to whoever created it, in `Ready to Start`, with a comment on the
parent saying which gate refused it. A task the bot itself last changed is never in its inbox,
so its own Queries and Coding tasks cannot trigger it.

`devops-link create` is the general form for anything this table does not cover. `--field` takes
raw reference names, **semicolon separated** for more than one, and `--parent` inherits the area
and iteration paths.

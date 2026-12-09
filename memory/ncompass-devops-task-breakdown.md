---
name: ncompass-devops-task-breakdown
description: "The child-task breakdown every worked NCompass card needs, who each task goes to, and the Azure DevOps rules that make creating them fiddly"
metadata: 
  node_type: memory
  type: project
  originSessionId: b07c3ed3-7dfd-42e5-82a3-bb6bae6ca7a4
  modified: 2026-12-08T12:51:06.024Z
---

Developers on this project work from **Tasks in "Ready to Start" or "In Progress"** — a bug card
with no child tasks is invisible to them, however good the PR is. Every card the backlog loop works
needs this breakdown (decided by the user 2026-08-19):

| Kind (`devops-link task`) | State | Assigned to |
|---|---|---|
| `coding` | **In Progress** | the parent's Assigned To |
| `code-review` | To Do | **nobody** |
| `test` | To Do | `dfogarty@findesolutions.com` (NCompass) / `jlane@findesolutions.com` (Sync Tool) |
| `release-notes` ("Update release notes") | Ready to Start | `rhw@findesolutions.com` |

`compile-code` and `internal-release-notes` are **not** wanted, despite older cards having them.
Coding stays In Progress deliberately: a human reads the implementation and runs a local test before
it goes to review, then marks it Done. Say that in the task's Description.

Blocked cards (`claude-questions`) get a **`Queries - <parent title>`** task instead, Ready to Start,
assigned to the parent's Assigned To, questions in the Description. A card comment alone is not
enough — nobody sees it.

**Move the parent card to `In Progress` when work starts**, not just the `claude-in-progress` tag —
the tag is Claude's own bookkeeping, the *state* is what the board and everyone reading it goes by,
so a worked card left at "Queued for Sprint" reads as untouched. Valid Bug states: New, Approved,
Queued for Sprint, In Progress, Queries, Done, Removed.

**A card blocked on questions goes into the `Queries` state**, not just the `claude-questions` tag
(confirmed by the user 2026-08-19) — leaving it at "Queued for Sprint" makes it read as merely
waiting its turn. Keep the tag as well: the tag drives Claude's answer polling, the state is what the
board shows. Card lifecycle the loop drives: `Queued for Sprint` → `In Progress` when work starts →
(or → `Queries` while blocked → back to `Queued for Sprint` when answered). Claude never sets `Done`
— testing and release notes are human tasks.

Azure DevOps rules that bite:
- `devops-link update` **defaults to `--mode append`**. On a non-rich-text field like `System.State`
  that concatenates, producing `"Queued for Sprint\n\nIn Progress"` and a 400. Always pass
  `--mode overwrite` for state, version and other scalar fields.
- A Task **cannot be created** in `In Progress` or `Ready to Start` — create with `--state "To Do"`,
  then call `devops-link task` again with the target state to transition.
- `devops-link task` always assigns to the parent's **Assigned To** (`assigneeSource: parent`), not
  the `Custom.Owner` field. Override with `update <taskId> --field System.AssignedTo --value <email>`.
- Clearing an assignee needs a REST json-patch `[{"op":"remove","path":"/fields/System.AssignedTo"}]`;
  `--value ""` is refused as "No content given".
- Creating a **Bug** requires `Microsoft.VSTS.Build.FoundIn` (free text, e.g. `11.17pr208`) and `Custom.Owner`; a **Product Backlog Item** also requires `Custom.Owner` - pass it on `create` as `--field "Custom.Owner=<email>"` (works, verified 2026-10-12 on 22383) - and
  `Custom.Owner` (identity), or the create 400s with TF401320. Tasks need neither.
  **All extra fields go in ONE `--field`, semicolon separated** - the argv parser keeps only the last
  repeated `--field`, so a second one (e.g. FoundIn) silently drops Owner and the 400 says "InvalidEmpty"
  (25738, 8 Dec 2026). A card created with no `--parent`/`--sibling` lands on the project-root Area (the
  CLI refuses to write Area afterwards), so put `System.AreaPath=NCompass Advanced Retail\NCompass` in that
  same `--field` at create.
- `Custom.Owner` and `System.AssignedTo` are different people on these cards — Owner tends to be the
  responsible developer, Assigned To whoever holds it now. Ask which is meant.

Legacy docs queue (swept 2026-08-27): before the `docs-review` task kind existed, delivered PBIs got
human tasks titled `Update Procedure Guides - <title>` (also `Update Support/Technical/KB Guides`),
Activity=Documentation, and parents parked in the **`Procedure Guides Only`** card state. A 14-agent
sweep converted all 69 staged ones into `Documentation - Review Changes -` tasks with KB drafts
(saved query "Cocoder - Legacy Guide Work to Sweep" f09ea702-dc58-472c-84a1-bbb4bff1dea3); ~67 more
sit in To Do, deliberately untouched. The shipping-options pair (18778/18801) needed the user to
remove the book-level Manual Update Only tag from "A 1 IMPS Guides" (book 286) first — `docs
exclusions` shows where such a tag sits, and the CLI can never remove one itself. The CLI also has
no chapter commands: chapter renames are by-hand in BookStack.

**The release-sprint queries are one-hop, so they hide closed children** — `not Target.[System.State]
in ('Done','Removed')`. You therefore CANNOT infer "this card is missing its four-task breakdown"
from them: on 2026-08-31 all 45 apparently-missing tasks turned out to already exist as Done or
Removed, and creating them would have added ~93 open tasks to a backlog being shrunk. Test a stage
with `devops-link task <kind> <id> --dry-run` and read the **`supersedes`** array — it names the
prior task and its state, which is the only cheap way to tell "never done" from "done and closed".

**`done-check --fix` will REOPEN correctly-Done cards** whose only open child is a
`Documentation - Review Changes` task (10 of them on 2026-08-31). A doc-review task legitimately
outlives the card being Done, so run `done-check` without `--fix` on a docs-heavy board and read the
reasons before acting.

The 2026-08-31 clear-down swept the legacy-guide remainder inside the two release-sprint saved
queries — "Outstanding in current release sprint" `dc56b346-7722-41df-9ed5-e5d4be5fb1aa` (Coding
Version <= '11.17', string compare so it also catches 11.04-11.16) and "Outstanding in next release
sprint" `e306ab94-3102-4a72-8aaf-7f0315609a21` (= '11.18'). 23 of 33 converted; the other 10 parked
because the parent card had nothing delivered behind it.

See [[ncompass-devops-link-env]] for CLI setup and [[ncompass-backlog-queue]] for the queue system.

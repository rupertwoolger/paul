# Test Script format (v1.2)

The Test Script is a markdown document stored in the `Custom.TestScript` field ("Test Script") on a
Product Backlog Item or Bug. Cocoder writes it; NCompass Test Tools' guided runner reads it. The
reference examples are the format check's fixtures, in the DevOps-Link repo at
`src/test/fixtures/test-scripts/`. Check a script with
`devops-link notes check-tests <file.md>` before writing the field.

It is written for a tester who has never seen the code. Use plain language and real screen names:
_Menu > Window_ in underscores, buttons in **bold**, and every abbreviation spelled out.

v1.1 adds:
- the What this round checks section;
- test data items with set-up steps;
- recorded values;
- check kinds;
- one check per step;
- screenshot subjects;
- the wording-only rule for rounds.

v1.2 adds:
- the `Tip:` line under a step;
- the rule that an answer to a tester's question is folded into the script as a Tip or a rewording, with
  no change of round;
- (Test Tools card 25156, Dec 2026) an indented `Automated:` line under a step, and the `Set up first:`
  marker for a set-up note. Both are optional; a script without them runs as before.

Every v1.1 script is a v1.2 script. The runner still reads v1 scripts, so nothing has to be rewritten
for them to keep working.

## Structure, in this order

| Part | Required | Shape |
|---|---|---|
| Title | yes | `# Test script - <card id> <card title>` |
| Build line | yes | `Build: <what to install> · Round <n> · About <total> min`. The parts are separated by ` · ` (a space, U+00B7, a space). Extra text in brackets after the time is allowed. |
| What this round checks | yes | `## What this round checks`, then a paragraph of two or three sentences: what the card changes, and what these tests prove. It shows on the runner's start page and in the evidence report. |
| What is left for a person | when tests are automated | `## What is left for a person`, straight after What this round checks, before Changed since: one or two plain sentences on what the computer already checked, then a numbered list of what the tester still does, with minutes. The runner shows it on the start page. |
| Changed since round N | rounds 2+, and a reworded round 1 | `## Changed since round <n-1>`. Bullets say what changed and why (Re-run only tests whose steps or visible result changed, plus new tests; a passed test whose code only moved is re-checked automatically and said so in a bullet, never re-run by hand - David, 24811, 26 Nov 2026), then one line `Re-run: T1, T4, T7.` (or `Re-run: all tests` plus a reason) - the test list only, ending in a full stop, with any reason in a bullet above: Test Tools reads every test ID before the first full stop, so a reason naming other tests puts them on Re-run too (#24317). A bullet starting `Wording clarified:` records a wording-only fix (see Rounds below). A bullet starting `Fixed: T<n>.<step> - ` answers one failure from the last round, in plain words a tester understands: what they saw, what was wrong, what we changed, and what to look for now (no code names; the technical cause goes in Coding Notes). Every failure and finding from the last round gets one. The runner shows it at the top of that test. |
| Before you start | yes | `## Before you start`, a tick list: every line is `- [ ] ...`. A conditional item starts with **Only if**. A code block may be indented under an item. An item (and a Test data item) may end with `Needed for: T4, T9`. The runner then folds it as "Not needed this round" when none of those tests is left for the tester (12 Nov 2026), so after an automated run name the tests on every setup item. |
| Test data | optional | `## Test data`, then one `### <ID> <plain description>` per item (see Test data items). |
| Procedures | optional | `## Procedures`, then `### <Name>` per routine, with numbered steps. A step uses one by writing `Do **<Name>**.`, so write "Do not" without bold, or it reads as a procedure called "not". |
| Groups | yes, 1+ | `## Group <letter> - <name>`, lettered A, B, C... in order, each with 1 to 5 tests. A line `Before: ...` straight under the heading applies to the whole group. |
| Notes for the tester | optional | `## Notes for the tester`, bullets: what was not run before testing, known limits, and where to look if a test fails. |

## A test

```
### T<n> <title>
Evidence: <screenshot of <what>|file|sql|none> · About <m> min[ · Changed in round <r>| · New in round <r>]
[Automated: fully|partly|no - <in plain words, what the computer checked> (passed <d Mon yyyy>)]
[Before: <set-up for this test only>]
1. <one action>
   You should see: <the one expected result>
2. <one action>
   ```sql
   SELECT ...
   ```
   You should see [database]: <the one expected result>
   Record S1: <what the tester writes down>
   Automated: <what the computer did and saw at this step>
   Tip: <extra help, shown under the step to every tester>
```

- **Assumption** (12 Nov 2026, Ben and Rupert): whenever the code does something the card, its Acceptance Criteria or a person's answer did not state, and the coder chose it, the test that shows that behaviour carries `Assumption: <in plain words, what was decided> - please check this is what is wanted.` straight after the tag line (before any Automated line). One line per decision. The runner shows it as an amber "Assumption in coding" box. Never hide such a choice inside the steps. Every Assumption also goes in Coding Notes and the PR description.
- **Automated** (optional, straight after the tag line) says whether this test is run by the automated tests and what they check. Plain words only.
  - `fully - ... (passed <d Mon yyyy>)`: Test Tools opens the test **Done automatically** - read only, folded, with these words as "What the computer checked" - even when the test is on the Re-run line, failed last round or was never passed by a person (card 25156); only an `Assumption:` line keeps it for the tester. The tester acknowledges it with one click, and testing it by hand is their deliberate choice. The date must be on or after the last round was tested, or name the round (`(passed 1 Dec 2026, round 3)`), or the pass does not count.
  - `partly - ... (passed <d Mon yyyy>)`: say **which steps** the computer did, or the runner cannot tell and gives the tester every step. Either name the tester's steps on the line (`Steps 3 and 4 are for a person`), or put an indented `Automated: <what the computer did and saw>` line under each step the computer did (after the check and any Record line, before a Tip). The computer's steps open done and read only; the rest are marked For you.
  - A step-level `Automated:` line in a fully automated test is shown under that step as what the computer saw.
- **Set up first** (optional, 25156): a step, a `Before:` line or a Before you start item that tells the tester to set a setting, licence or configuration - or any other precondition - is shown as a warning call-out that stays pinned until ticked, and the test is marked in the test list. Test Tools finds most from the words (a setting, licence or configuration with "set", "turn on", "tick", "is left unset" and the like), and every `Before:` line is one. Start the text with `Set up first:` to mark one the words alone would not show: `1. Set up first: give the operator the Anywhere licence.` The marker is not shown.
- **Coverage** (25156): at Testing Finished the tester answers "Do these tests cover everything this card changes?". On No, with what was missed, Test Tools raises `Expand Test Script - <card title>` on the card for Copilot Coding in Ready to Start: add tests for it (keep every ID; new tests take the next numbers, tagged `New in round <current round>`), list them in a `Changed since` bullet, and tell the tester on the Test task which tests to run.
- **IDs:**
  - Test IDs are `T` plus a number, unique in the script and ascending through the document.
  - They are never renumbered between rounds. A new test takes the next unused number and goes at
    the end of the last group, or in a new group after it, so the IDs still ascend.
  - A removed test stays as `### T<n> <title>`, with the tag line
    `Evidence: none · Retired in round <r>: <reason>` and no steps.
  - A step is referred to as `T<n>.<step>`, for example `T4.3`.
- **Evidence** says what the tester must attach, and takes exactly one value:
  - `screenshot of <what>`: something on screen matters, and `<what>` names it, for example
    `screenshot of the Details grid`. The runner shows it beside the capture buttons. A bare
    `screenshot` is still read, but `check-tests` warns.
  - `file`: a log, export or document.
  - `sql`: paste a query result. The runner can attach it for you (see Check kinds).
  - `none`.
- **Time** is a whole number of minutes, `About 3 min` (`About 3 mins` is read too).
- **Steps:**
  - Steps are numbered from 1 within each test, with one action per step.
  - A step may carry an indented code block (3 spaces) and an indented continuation line (2 spaces
    or more). Any other line ends the step, so a `You should see` after it no longer checks that
    step.
- **The check line** sits on its own line under the step it checks, indented 3 spaces.
  - A step may have none: it is a set-up action, and the runner gives it no result buttons.
  - **Every test has at least one** check line. The last step of a test has one unless it is a
    tidy-up step, such as putting a setting back or dropping a scratch table.
- **One check per step.** A check line states one result the tester can see, with numbers where it
  can ("the Details grid lists 2 items").
  - Do not pack a list of separate checks into one line. Split "check every field" by area: the
    top, the item block, the footer.
  - `check-tests` warns when a check line looks like several checks: two or more `;`, or five or
    more comma-separated items of which three are clauses ("the sender, the customer's address as
    the recipient, the service level you set, ..."). A list of names, such as the columns of a
    grid, is one check however long.
- **A Tip** is extra help the runner shows under the step to every tester: where a control is, how to
  pick a row, what a screen calls something.
  - An indented `Tip: ...` line (3 spaces), the step's last line: after its check line and any
    `Record` line.
  - At most one per step, and never empty. `check-tests` refuses an empty Tip, a second Tip on a step
    and a Tip under no step, and warns when a check or Record line follows the Tip.
  - A Tip helps with a step that is right. A step that is wrong or unclear is reworded instead.
- A test should take about 5 minutes or less, and 15 at most. Split anything bigger.

## Check kinds

- `You should see:` means on screen. When the result is somewhere else, the check line names where,
  in square brackets: `You should see [<kind>]:`.

  | Kind | Where the tester looks |
  |---|---|
  | `database` | a query result. The step carries a ```` ```sql ```` block. |
  | `log file` | a log. The step says which: NCompass, Sync Tool, Magento or Server GUI. |
  | `file` | an export, PDF, printout or label |
  | `website` | a shop front end or its admin pages, in a browser |
  | `email` | a mailbox |
  | `portal` | a carrier or marketplace site the tester logs into |
  | `wait` | the result of a background run (a sweep, or Server GUI) |
  | `other app` | NCompass Mobile, the Sync Tool, or another program |

- A check line has exactly one kind. Two places means two steps.
- A check step that carries a SQL block is a database check, even without the bracket.
  `check-tests` warns when the bracket is missing.
- The runner shows a test's kinds as icons in its test list, including the kinds inside any
  procedure the test calls. It can also run a `[database]` step's query itself and attach the
  result (read only: `SELECT` or `WITH`, rolled back, at most 200 rows), and open the right log for
  a `[log file]` step.
- **SQL:**
  - SQL that proves a result is a `[database]` step, with Evidence `sql` when the result is the
    evidence.
  - SQL that sets data up goes in Before you start or a `Before:` line, and the runner never runs it.
  - All SQL must run on SQL Server 2012.
  - No angle brackets in SQL or any code span (`<the call's code>`, `<>`, `'<Error>'`): Azure DevOps strips
    tag-shaped text, so `devops-link` stores it as `&lt;...&gt;`, which the runner shows literally and SQL cannot
    run. Use a `{<ID>}` recorded value or an example value ("your call's number in place of 7011862"), `!=`, and
    `CHAR(60)`/`CHAR(62)` for a literal bracket (questions 23402/23403, 2 Nov 2026).

## Recorded values

- A step may ask the tester to write a value down: an indented `Record <ID>: <what>` line, after
  the step's check line if it has one.
- `<ID>` is a capital letter and a number (`S1`, `R1`). It is unique in the script and recorded
  once.
- Later steps, and SQL, refer to the value as `{<ID>}`. The runner shows the value in its place,
  and passes it to a query as a parameter, never as pasted text.
- A `{<ID>}` must come after the step or test data item that records it, in document order.
  `check-tests` rejects one that nothing records.
- Next to a placeholder, always write a short name for the value, so the step reads on its own:
  "Click the part-collected return {R1}", never "Click {R1}".

## Test data items

```
## Test data

### R1 A return with some items collected
1. Open _Stock > Supplier Returns - Settlements_ and click **New Return**.
...
6. Mark three of the five items collected.
   You should see: the Quantity column reads 2/5.
   Record R1: the return's reference number.
Find one instead:
   ```sql
   SELECT TOP 20 r.Reference, ... -- the first column is the value recorded
   ```
```

- Every item has numbered steps that **make it through the screens**, ending with a step that
  carries `Record <ID>:` for that item's ID.
  - A step may use a procedure, `Do **<Name>**.`, as a test step does, so several items can share
    the screens they go through.
  - Use SQL to make data only when the screens cannot. Then put it in Before you start and say why.
- Test only situations a user can bring about, from the screens or through the API (an integration,
  NCompass Anywhere, a web service call). A test whose situation exists only by editing the
  database is not written (David on 23361; Rupert, 16 Nov 2026).
- `Find one instead:` is optional: a read-only query listing suitable existing records. The tester
  may choose it instead of making the item. The runner runs it, and the tester clicks a row; the
  **first column** is the value recorded, and the other columns help the tester choose.
- The runner offers the items as a set-up stage after Before you start, which can be skipped. A test
  that needs an item not yet recorded opens that item's set-up there and then.
- v1 bullet items (`- **R1**: description`) are still read, as data with no set-up steps.

## Rounds

- **Only a new build starts a new round.**
  - When Cocoder only rewords a script (for example after a tester's question), the round stays
    the same.
  - The change is listed under Changed since as `Wording clarified: T4.3 - <what changed>`, and
    the test is **not** added to Re-run.
  - Earlier results stand.
  - Round 1 has no earlier round, so a reworded round 1 script opens the section as
    `## Changed since round 0`, holding only `Wording clarified:` bullets and no Re-run line.
- **Answers to testers' questions** (Ask Paul in the runner) are folded into the script in the same
  round, so the next tester does not have to ask:
  - the step was unclear or wrong: reword it in place, with a `Wording clarified: T4.3 - <what changed>`
    bullet as above, every ID kept and nothing added to Re-run;
  - the step was right but the tester needed help: add or replace its `Tip:` line, with no Changed
    since bullet;
  - the product was wrong: nothing changes in the script; the tester fails the step.
- Round 2 and later:
  - keep every ID;
  - mark changed tests `Changed in round <r>` and new ones `New in round <r>`;
  - list what to re-run.
- The runner treats the script's round as the testing round. Several sittings on the same round
  carry on together.

## Rules for the writer

- Start from the card's Acceptance Criteria and the change actually made. Every acceptance criterion
  is covered by at least one test.
- Regression checks are ordinary tests in their own group (`## Group E - Regression`).
- **Steps:**
  - name controls from the form's designer (the Text the user sees), never from memory;
  - say where each control is on screen ("In the Matches grid at the top, click ...");
  - a step that names a control that does not exist is the most common fault testers report.
- **No history in steps.** Steps and titles never contain reviewer names, fix narrative or
  "Neil's case" style labels. History belongs in Changed since.
- **Sync Tool cards** (area path `NCompass Advanced Retail\Sync Tool`): testers do not take
  screenshots, and the runner never asks for one. Use `file` (a log, an export) or `sql`, and
  `screenshot of ...` only for how a website page looks.
- **Evidence:** tag `screenshot of <what>` whenever the test is about how something looks or what a
  window says. Use `file` for logs and generated documents, and `sql` when the proof is a query
  result.
- **No internal references.** Never mention Claude, the code (file names, routines) or internal
  tooling. Name screens, settings and buttons as the user sees them.

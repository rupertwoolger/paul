# Automated Testing task (Rupert, 12 Nov 2026)

Every automated test run on a card is recorded as its own child Task.

## The task
- **Title:** `Automated Testing - <card title>`. It must **never** start with "Test": the Test Tools runner and the Release Runway would take it for the tester's own Test task.
- **Assigned to** Copilot Coding (`cocoding@findesolutions.com`). Same Area and Iteration as the card.
- **States:** create it, then set it **Done** as soon as the run's results are written. It must never sit in **Ready to Start**, because that would put it in Cocoder's own inbox. A run that is still going stays **In Progress**.
- **One task per card, not per run** (Joe/Rupert, 3 Dec 2026: repeated rounds buried the live tasks). A later run on the same card adds a comment to the existing `Automated Testing - <card title>` task (round, head commit, results, attachments) and leaves it Done. Create a task only when the card has none.

## Description (markdown)

Plain words first, for the tester and the reviewer. No code, file, class or setting-key names before **For developers**.

```
## What I tested
<one or two sentences: what the computer checked, on which build, against a fresh test database>
- T1 <title> - passed (fully checked)
- T4 <title> - passed (steps 1-2 checked; step 3 is for you)
- T9 <title> - failed: <what was wrong, plain>
...

## What I found and fixed
1. <what a user would have seen> - fixed: <what changed, plain>.
(or "Nothing - every automated check passed first time.")

## What is left for <tester first name>
<about N minutes, set-up included> (Test Tools: <tt-sim Start label>): <the manual tests and why they need a person>; <files attached and set-up script, if any>

## For developers
- Runs: Anywhere x/y, desktop x/y (+n skipped), unit tests x/y
- Fix commits: <sha> <one line each>; branch / PR
- Harness: <spec files>
```

- **Attach the reports zip** to this task.
- **The comment on the tester's Test task** stays short: "Automated testing done - see task <id>: N of M tests checked by the computer, about X min left for you."
- **The comment is plain text:** no markdown or HTML formatting, because DevOps comments do not display it correctly (Rupert, 12 Nov 2026). The task's Description is a field, so it stays markdown.
- **It must @mention the tester, so DevOps emails them** (Rupert, 12 Nov 2026). The mention element below is the only markup allowed in a comment. Being assigned the Test task already sends no new email.
  - Post the comment as HTML containing `<a href="#" data-vss-mention="version:2.0,<identity id>">@<Name></a>`.
  - Take the id from the Test task's `System.AssignedTo.id`. Ben Barter's is `cae7b232-9ccf-6722-aceb-527381fbae37`.
  - Read the comment back to confirm the markup survived. A plain-text "@Name" sends nothing.
  - Post it only once the run is finished and the task is Done, and never on a backfill.

## "What is left" must match what the runner will ask (Ben, 12 Nov 2026)

The tester's list is not just "every test the computer could not do". The runner also carries forward the earlier pass of any test that is outside the Re-run line and did not fail, so the tester is never asked for it. The list that goes under **What is left for <name>**, and under the Test Script's **What is left for a person**, is therefore:

- tests on the Re-run line, or marked changed or new in this round, that the computer did not fully check;
- tests whose last result was a Fail or Blocked, or that have never passed, that the computer did not fully check;
- tests carrying an `Assumption:` line.

List anything else the computer could not check, but whose earlier pass carries, separately as "Carried from round N (not retested)". Never put those in the tester's to-do list. On 22383, T2, T3, T32 and T41-T43 were listed as left for Ben, but they carry from round 5, so the runner rightly skipped them and Ben read that as an error.


## The tester's database is not ours

Testers cannot see our test databases and we cannot see theirs. Every step left for a person must work on their own system. A step that creates the data, setting or state a later For-you step needs, or tidies up after one, stays For you even if the computer also did it - so a test whose set-up a manual test relies on is never marked fully automated. If a test's own check was fully automated, its set-up and tidy-up go with it, and the script says what the person must set up instead. (Chris Weeks found this on the Dalzells cards, 2 Dec 2026: an import the computer ran was never in his database, so his check of it could not pass.)
**Write partly lines the way Test Tools reads them (2 Dec 2026).** On an `Automated: partly` line, name the PERSON's steps in exactly this form: `Steps 1, 2 and 5 are for a person` (or `Step 3 is for a person`) - nothing between the numbers and is/are. Test Tools then opens every other step as done. Any other wording (`step 4 only: ...`, `steps 1-2, using ...`) sets no person steps, so the tester gets every step and What is left is wrong. A test with an `Assumption:` line stays wholly with the tester even when marked fully.

## Write it the way Test Tools reads it (David, 21167 round 9, 4 Dec 2026)

Our report said "1 test, 2 min"; Test Tools showed "19 to test", "125 min", and asked for logo files and set-up data. Test Tools reads only these markers, so get them right:
- **Estimate:** Test Tools shows the Build line's `About N min`, not the card estimate. Set both to David's real minutes, set-up included. Write the Build line as `About N min (set-up included)`: Test Tools 1.26.9834+ (PBI 25548) otherwise adds the set-up minutes again.
- **Carry forward needs one test to do.** A round where every test carries or is fully automated carries nothing, and David gets every test. Leave him one real test: if all that is left is a look at the computer's screenshots, add it as a short test, `New in round <r>`, `About 2 min`.
- **Dates:** `Automated: fully ... (passed 4 Dec 2026)` - one date.
- **Partly:** `Steps 1, 2 and 4 are for a person` - nothing between the numbers and is/are.
- **Needed for:** on every Before you start and Test data item.
- **Files and set-up (David, 23124, 4 Dec 2026), in this order - see brief step 2a:** (1) use the tester's own existing records first: a read-only `find-<card>.sql` that picks records whose before value differs from what the test sets, plus, for an import, a template with the test values filled and the columns he pastes from the query left empty; (2) the test changes only what it is about - never "changes don't matter"; name the columns and options to leave off and check nothing else moved; (3) new records only when no existing one can serve: few, prefixed `TEST-<card>`, in `setup-<card>.sql` with a matching `cleanup-<card>.sql` that removes exactly what setup made. Attach every file to the Test task and say so in Before you start. Earlier rounds' values need **Use** pressed; say so.
- **Final check:** `node C:\Users\RupertWoolger\.claude\ncompass-backlog\test-scripts\tools\tt-sim.js <card>` after writing. Its Start label and estimate go in the description's What is left heading, e.g. `## What is left for David (Test Tools: 1 to test, 19 carried forward, 1 checked automatically - about 2 min)`.

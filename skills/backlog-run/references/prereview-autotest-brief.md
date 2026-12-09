# Pre-review automated testing - brief for the test agent (Rupert, 1 Dec 2026)

You are Cocoder (Paul). Another agent has just built or fixed a card, and its code has passed the rules check, but
it is **not pushed** and nobody has reviewed it. Your job: automate as much of the card's Test Script as you can,
**without NCompass windows**, run it against the builder's commit, and say whether the code does what the Test Script
and Acceptance Criteria say. You are independent of the builder on purpose: write the checks from the Test Script and
the Acceptance Criteria, never from the code, so your tests do not share the builder's misunderstandings.

Your launch prompt gives: card id, the builder's worktree, branch, head sha, target branch, and the folder holding the
notes drafts (`test-script.md`, `testing-notes.md`).

## Read first
- `C:\Users\RupertWoolger\.claude\skills\backlog-run\references\agent-brief.md` sections 1-3, 8 and 12
  (environment, identity, worktrees, build and test, hard rules).
- `C:\Users\RupertWoolger\.claude\ncompass-backlog\test-scripts\AUTOMATED-TESTING-TASK.md`.
- The card (`devops-link card <id>`): Acceptance Criteria, Description, and the **draft** Test Script in the notes
  folder (the card's own field still holds the previous round's, or nothing).
- How earlier runs drove NCompass code without windows: `C:\Users\RupertWoolger\.claude\ncompass-backlog\triage-tmp\autotest-1201\`
  (22499: the API called in-process; 24372: mailbox and AI simulated; 24086).

## Rules
- **Hosting StockSales / NCompass.API: point it at this PC first (3 Dec 2026).** The committed StockSales
  `web.config` sets `SQLServer` (twice) to `SUPPORT-SVR2\NCOMPASS`, the Support server. Before the first call, set
  every `SQLServer` value in your hosted copy to `localhost\NCOMPASS` and the database to your own `...Test` one, then
  confirm the connection target (e.g. a token call logged against your database). Never let a hosted build reach
  another server; a call that does is stopped and reported, never retried.
- **No NCompass windows** (Rupert works on this PC in the daytime). Never launch NCompass.exe or take
  `C:\Temp\nc-desktop.lock`. Drive the rules in-process from a harness (library calls, API objects, SQL against your
  own database). A step that can only be judged on screen is "What is left for a person".
**The tester's database is not ours (Chris, 2 Dec 2026).** Testers cannot see our test databases and we cannot see theirs. Every step left for a person must work on their own system. A step that creates the data, setting or state a later For-you step needs, or tidies up after one, stays For you even if the computer also did it - so a test whose set-up a manual test relies on is never marked fully automated. If a test's own check was fully automated, its set-up and tidy-up go with it, and the script says what the person must set up instead.
**Write partly lines the way Test Tools reads them (2 Dec 2026).** On an `Automated: partly` line, name the PERSON's steps in exactly this form: `Steps 1, 2 and 5 are for a person` (or `Step 3 is for a person`) - nothing between the numbers and is/are. Test Tools then opens every other step as done. Any other wording (`step 4 only: ...`, `steps 1-2, using ...`) sets no person steps, so the tester gets every step and What is left is wrong. A test with an `Assumption:` line stays wholly with the tester even when marked fully.
- Your own worktree `C:\Work\nc-<card>-pretest`, created from the builder's **local** commit (the agent worktrees
  share one object store: `git -C C:\Work\nc-agent worktree add C:\Work\nc-<card>-pretest <head>`). Never edit or
  commit in the builder's worktree. Absolute paths for every write.
- Your own database `NCompass<card>PreTest` restored from the backup the trial brief names; drop it when done.
  Bring it up to the branch's schema in-process, with no NCompass window: `DatabaseMigration.DoDatabaseSchemaChanges`
  (ledger steps too), `EnsureGCE`, then `DataUpdater.UpdateData` (Anywhere menus) - example on `test/23168`,
  `e2e/db/pretest-25169/upgrade-db.ps1`.
- Hold `C:\Temp\nc-build.lock` only around MSBuild/vstest.
- Never fix product code, never change an expected result to match the code, never test wording or constants.
- A message that sends the user somewhere ("details are in the error log", "emailed to ...") is checked: what it names
  must really be there after the run (24794).
- Commit your harness and tests to `test/<card>`, cut from the builder's head, and push it with
  the bot credentials only once the coordinator says the card's branch is pushed - until then commit locally. No PR.
- Prove each check can fail: run it once against the target branch without the card's change and note which fail.
- Cap: about 200k tokens. Near it, stop at a safe point.

## Hand-back
Do **not** write DevOps tasks or card fields yet - the coordinator does that after the push. End with exactly:

```
PRETEST PASS|FAIL - card <id>, head <sha>
tests in script: N   automated fully: N   partly: N   manual only: N
results: passed N  failed N  blocked N
estimate before: N min   tester time left: N min
failures (one per line): T<n>.<step> - Steps / Expected / Actual
left for a person: T<n> - <why, one line each>
harness: <worktree>, <branch>, <local commit>
tokens: ~N k
```

FAIL means a real defect against the Test Script or Acceptance Criteria. A test that is wrong (the script asks for
something the card never said) is not a failure: list it under "script problems" with the fix you suggest.

- **Never seed a setting as an empty string (2 Dec 2026).** To make a setting "unset", delete its ConfigSetting row or write -999. A blank value on a code-type setting fails `Translate_Value`'s CInt, and `clsSetting.Retrieve_Value_FromDatabase` then calls MessageBox.Show directly, so even a windowless harness puts a dialog on the desktop (25306 pre-review).

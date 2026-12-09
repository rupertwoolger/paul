# Nightly automated testing - the routine (Rupert, 1 Dec 2026)

Weeknights, in the 01:00-05:00 slot. The session's cron fires about 01:13 Monday to Friday. The coordinator is the main session, and the agents run under it.

## Which cards
- Work down David Fogarty's open Test tasks (Ready to Start or In Progress), top first, in the runway's order: Backlog Priority ascending, written by the Release Runway each refresh; tasks with no value go last, by id.
- Skip a card that:
  - already has a Done "Automated Testing - <title>" task for its current PR head commit (no code change since last time);
  - has a Failed Testing round still open;
  - is held in holds.json;
  - has no Test Script.
- **Stop picking** when either:
  1. the manual time left for David on the processed cards (the tt-sim estimate, set-up included), plus the reduced estimates already on cards automated earlier and still waiting for him, adds up to 6 hours (360 min); or
  2. the night has spent 2M tokens. The tokens are measured from the agents' usage lines; stop starting new agents at about 1.7M.
- Run up to 3 agents at once, in waves.

## Each card
Each card is one agent (opus, effort high), briefed with C:\Users\RupertWoolger\.claude\ncompass-backlog\triage-tmp\autotest-1201\brief.md. The differences from the trial:
- its report goes to `C:\Users\RupertWoolger\.claude\ncompass-backlog\autotest-nightly\<yyyy-mm-dd>\<card>\report.md`;
- its token cap is 350k;
- simple cards aim for full clearance, leaving at most a quick look for David; larger cards automate the mechanical tests.
- **Retest:** a card whose fix round has finished since the last night is retested. Re-run all of its automated checks on the new head; the Test Script's Re-run line says what changed.
- **Read back as Test Tools before counting a card done.** The coordinator runs `node C:\Users\RupertWoolger\.claude\ncompass-backlog\test-scripts\tools\tt-sim.js <card>` on every card an agent reports. A Start label that disagrees with the report, an estimate that is not the card's test estimate, or any unexplained flag sends the card back to its agent before the morning summary. The summary's "David's minutes" come from tt-sim, not the agents' reports.
- **Files and set-up are part of the card**: sample files and `setup-<card>.sql` (brief step 2a) are attached to the Test task in the same run. A card whose set-up David must still do by hand says so, with the minutes, in the Run Log entry.
- Use only your own scripts; never run another agent's scripts.

## Defects: fix round, then retest
For each real defect, the agent raises "Coding - Failed Testing - <card title>" (devops-link task failed-testing <card> --state "To Do", then "Ready to Start"), assigned to Copilot Coding, listing each failure by step with Steps, Expected and Actual. The agent never fixes product code itself.

The inbox never lists a task the bot itself last changed. So the coordinator starts each fix round itself as soon as the agent reports, as a normal failed-testing fix round:
- the brief is agent-brief.md 5.3;
- the coding-rules check runs before the push;
- the hand-back goes to the card's reviewer.

The next night's run retests the card once its fix is pushed. Nothing goes to David until the review passes.

## Desktop windows and the KB slot
The KB screenshot job (01:07) gets the NCompass window first, for up to 60 minutes (Rupert, 1 Dec 2026):
- Delete any stale `C:\Temp\kb-shots-night.done` from an earlier night before starting the agents. Use the file's date: today's file is fresh.
- Tell every agent not to take `C:\Temp\nc-desktop.lock` until `C:\Temp\kb-shots-night.done` exists, or until 02:45, whichever comes first.
- Until then, the agents do all their non-window work: build, restore the test database, write and run harness checks.
- If the KB cron replied "No KB screenshots queued", create the file yourself so the agents need not wait.

After that the agents share the desktop lock (C:\Temp\nc-desktop.lock):
- at most 40 minutes per hold;
- every window closed and every lock released by 04:50.

## Records
- One Run Log entry per card, kind autotest, doc_id `<yyyyMMdd-HHmm>-<card>-auto`, with the measurement lines and tokens.
- A summary entry `<yyyyMMdd>-0500-autotest-night`: cards done, David's minutes before -> after, defects and fix rounds started, and total tokens.
- At about 09:07 on weekdays, tell Rupert in two or three lines in chat. No questions unless something needs a decision.

# BAW Development Status - the customer-facing page

Every PBI and Bug in Shared Query `b7ac99e6-ddd5-4212-b6d8-b26d76be1a9a`, with a one-sentence customer summary and a
stage. **Standing artifact:** `https://claude.ai/artifact/KbtrzFE418nyGDHCsLpsr7` - always publish with `url`. The
customer may be given this link, so nothing internal ever goes on it. Refreshed weekdays 08:00, 12:00 and 15:00, and at
the end of every full runway run. Never write to the cards.

## The one command
```
pwsh -NoProfile -File C:\Users\RupertWoolger\.claude\ncompass-backlog\baw-refresh.ps1
```
Gather, build, the stage test and the comparison with the page last published, in one call; it prints one line (also
appended to `baw-refresh.log`; detail in `baw-refresh-detail.txt`).

| Exit | Meaning | Do |
|---|---|---|
| 0 | nothing the customer would see changed | nothing - no publish |
| 1 | changed | publish `baw-status.html` (`url` above, `label` "<d Mon HH:mm>"), then `baw-refresh.ps1 -MarkPublished` |
| 2 | cards with no customer summary | write the summaries (below), run it again, then as exit 1 |
| 3 | gather, build or test failed | publish nothing; report the line |

Report to Rupert in one line: the script's line (items by stage, cards added / left / moved).

## Writing summaries (exit 2)
For each card listed: `devops-link get <id>` (read-only; PATH and `DEVOPS_LINK_PAT` as in SKILL.md), then add a
one-sentence summary to `baw-status-summaries.json` keyed by id (`_titles` overrides a title that needs cleaning). The
builder reads the card's `Custom.CustomerSummary` first; the file is the fallback - never write the field from here.
Summaries are for the customer: what changes for them, in their words. No staff names, server or database names, file or
routine names, PR numbers, "do not start" notes, or commentary from the card. Never publish "Summary to follow" when the
summary can be written in the run.

## Stages (computed by `stage()` in baw-status-build.js; proved by baw-status-test.js)
Done card -> Done; an open Coding or Code Review task -> Coding; else an open Test task -> Testing; else an open Merge
task -> Finalising; only docs / release-notes tasks left -> Docs; only Queries / Spec Review and nothing ever coded -> In
review. Childless cards fall back to their state (Queries -> In review, In Progress -> Coding, New / Queued / Approved ->
Not started). Coding Version `DO NOT START` -> On hold whatever else is true. `Next Release After Tested OK` is grouped as
"Next release" (after the numbered releases, before Unscheduled), never printed raw. A task title that matches no kind is
added to `kind()`, never special-cased. When a label or stage changes, change the page legend and the test with it.

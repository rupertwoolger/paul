---
name: ncompass-baw-status-page
description: "RETIRED 2 Dec 2026 (Sam Newsome) - the customer-facing BAW Development Status page, aka the BAW Overview page: what it was, and how to bring it back when Rupert says 'Bring back the BAW Overview page'"
metadata:
  node_type: memory
  type: project
  originSessionId: b4563915-5fca-4143-afc2-604c15277d22
  modified: 2026-12-02T12:49:34.609Z
---

Rupert asked (2026-10-02) for a **customer-facing** page listing every PBI/Bug in Shared Query
`b7ac99e6-ddd5-4212-b6d8-b26d76be1a9a` (BAW / Appliance City) with a one-sentence summary, coding
version and a stage derived from child tasks, refreshed **weekdays 08:00, 12:00, 15:00** "as part
of the release runway" (he declined a cloud routine - it cannot reach DevOps; the PAT is local).

- Standing artifact: `https://claude.ai/artifact/KbtrzFE418nyGDHCsLpsr7` (republish with `url`).
- Toolchain in `~\.claude\ncompass-backlog\`: `baw-status-gather.ps1` -> `baw-cards.json` +
  `baw-tasks.json` (a second WIQL for ALL child tasks - the saved query omits Done tasks),
  `baw-status-build.js` -> `baw-status.html` (exit 2 = cards with no summary),
  `baw-status-summaries.json` (hand-written customer summaries by id, `_titles` overrides).
- Stage rules and the customer-wording rules are in the "BAW Development Status" section of
  `~\.claude\skills\release-runway\SKILL.md`; `/release-runway baw` is the BAW-only mode.
- Scheduling is the in-session `CronCreate` (three jobs at :02 past), so it dies with the session
  and expires after 7 days - re-arm it at the start of a new session and say so in the report.
  First armed 2026-10-02 in the session that built the page.

**Customer PDF (2026-10-26, Rupert's ask):** `node baw-status-pdf.js` -> `triage-tmp\BAW-Outstanding-Development-Items-<date>.pdf` - outstanding only, grouped Testing / Awaiting release / Being coded / Being specified / Scheduled / Not started / On hold, columns Ref, title + summary, Service job, Target. Built with pdfmake in `tools\pdfmake` because headless Edge `--print-to-pdf` silently writes nothing here; `tools\pdfmake\pdftext.js <pdf>` checks the text (no renderer for viewing). The gather now also fetches `Custom.ServiceJob`. Run gather/build with absolute paths - the gather leaves the shell in C:\Work\nc-agent.

**PDF script RETIRED (27 Oct 2026, Rupert: "we'll just use the app now"):** `baw-status-pdf.js` and `baw-status-refresh.ps1` were moved to `ncompass-backlog\retired\baw-pdf-2026-10-27\`. The customer PDF now comes only from NCompass Test Tools, Reports area (card 23240, layout 23257). Its Target column shows only actual version numbers ("Release 11.19" / "Sync Tool 51.x"); otherwise it is blank (commit 6c7f6c2 on PR 3837). The gather/build for the BAW status web page still exist; the lines below about the PDF are history.

**27 Oct 2026 changes:** summaries now live on the card in **`Custom.CustomerSummary`** (plain string, max 255; Rupert added the field; all 117 summaries copied in by `baw-summaries-to-field.ps1`) - the builder reads the field first, the json file is only a fallback. Statuses are Rupert's seven: Not started / In review (spec, queries) / Coding (coding, code review) / Testing / Finalising (open Merge task) / Docs (only docs left) / Done, plus On hold. PDF column is "Dev Ref" (card id); no service job. `baw-status-refresh.ps1` = gather + build + PDF in one go, no LLM. backlog-run skill now fills a blank Customer Summary on every card it works (DevOps-Link 9b3f667, not pushed). Test Queue report = card 23240 (worktree C:\Work\ntq-23240).

**Why:** the customer sees this page, so internal names, server names and "do not start" notes must
never reach it; and the stage must come from tasks, not card state (card state lies - see
[[ncompass-release-capacity-fields]]).

**How to apply:** when a /release-runway run ends, also run the BAW refresh; when cards join the
query, write their summaries before publishing. See [[ncompass-devops-link-env]] for the CLI.

**27 Oct 2026:** customer statuses renamed (another session, 10:07): Not started / In review / Coding / Testing / Finalising (open Merge task) / Docs (only docs or release notes left) / Done, plus On hold. "Scheduled" folded into Not started. The legend and baw-status-test.js were brought into line at 12:38 (BAW OK; backups *.bak-20261027leg). The release-runway skill (installed copy and DevOps-Link c4146e0, unpushed) was updated to match the same day.

**Diff trap (30 Oct 2026):** `ITEMS` in baw-status.html is an array of arrays, `[id, type, release, stage, title, summary]`, not objects. A diff keyed on `x.id` sees no changes at all, which wrongly skipped the 08:13 republish. Key on `x[0]` and compare `x[2]`/`x[3]`. `baw-status-gather.ps1` also changes the working folder to nc-agent, so use absolute paths afterwards.

**2 Nov 2026 - BAW refresh is a script:** `baw-refresh.ps1` (+ `baw-refresh-compare.js`) gathers, builds, runs the BAW test and compares with `baw-status.published.html` in one call and prints one line (also `baw-refresh.log`). Exit 0 = unchanged, publish nothing; 1 = publish `baw-status.html` then run it again with `-MarkPublished`; 2 = new cards need summaries (run `/release-runway baw`); 3 = error. The 08:02/12:02/15:02 weekday cron (id d8b466ed, armed 13:3x 2 Nov) runs the script directly without loading the skill. Publishing by hand? Run `baw-refresh.ps1 -MarkPublished` after. "Status as at" now shows the last change, not the last check. Details: release-runway `references/baw.md`.

## RETIRED 2 Dec 2026 - Sam Newsome: no longer required (relayed by Rupert)

Rupert calls it the **BAW Overview page**. The artifact now shows "Page retired ... at Sam Newsome's direction" (version 118). Nothing was deleted:
- `baw-retired.json` in the state folder: while it exists, `baw-refresh.ps1` prints "BAW page retired" and exits 0, so the Release Runway BAW step and any cron publish nothing.
- The 08:02/12:02/15:02 weekday cron is deleted and struck out in `session-crons.md`; the release-runway SKILL.md table row is marked RETIRED.
- Gather/build/test/summaries toolchain all still in `~\.claude\ncompass-backlog\`. The last page is kept in `retired\baw-status-2026-12-02\` (last published and last built HTML).

**What it was:** a customer-facing page for BAW / Appliance City (outside people invited) listing every PBI/Bug in shared query b7ac99e6-ddd5-4212-b6d8-b26d76be1a9a with its Customer Summary, coding version and a customer status (Not started / In review / Coding / Testing / Finalising / Docs / Done, On hold) derived from child tasks; 64 items at retirement.

**When Rupert says "Bring back the BAW Overview page":** delete `baw-retired.json`; remove the RETIRED marks in `session-crons.md` and the release-runway SKILL.md table row; run `pwsh -NoProfile -File baw-refresh.ps1` (exit 2 = write summaries via `/release-runway baw`); publish `baw-status.html` to https://claude.ai/artifact/KbtrzFE418nyGDHCsLpsr7, then `baw-refresh.ps1 -MarkPublished`; re-arm the weekday cron `2 8,12,15 * * 1-5` with the BAW refresh prompt kept in `session-crons.md`. Check it is for the same audience first.

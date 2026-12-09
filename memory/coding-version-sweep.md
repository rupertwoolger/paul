---
name: coding-version-sweep
description: "coding-version-sweep.js (13 Nov 2026) sets a merged card's Coding Version to the lowest release its PR was merged into; runs from tick.ps1 every 6h; rules and exceptions"
metadata:
  node_type: memory
  type: project
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-11-16T16:53:36.097Z
---

**What it does:** Rupert asked on 13 Nov 2026 for merged cards with no valid Coding Version to get the version they were merged into. Example: 23871, whose version was empty after PR 3920 merged into releases/51.11.20.

- **Script:** `~/.claude/ncompass-backlog/coding-version-sweep.js`.
- **When it runs:** from tick.ps1, at most every 6 hours. It prints `CVSET` lines, so add CVSET to the tick grep.
- **Writes:** capped at 40 per run, with a rev-pinned write and a plain-text comment on the card.
- **First run:** 13 Nov, 60 days back, 27 cards set.

**Rules:**
- **Which cards:** PBIs and Bugs whose version isn't "11.NN". Placeholders and any wording ("Next release when tested", empty, free text) count as invalid.
- **Valid values it never touches:** "51.11.NN" (the Sync Tool's own form) and "11.NN.0".
- **Which version:** the lowest release among completed PRs into `releases/NNNN` or `releases/51.11.NN`.
- **11.17:** NCompass releases/1117 maps to 11.18, because 11.17 was never released ([[ncompass-1117-skipped]]). Sync Tool 51.11.17 did ship and is kept as 11.17.
- **Skipped:**
  - any card with an **active** PR into a release branch: work in flight, so the version is chosen at merge;
  - human markers "n/a", "DO NOT START" and "NOT NCOMPASS", which are reported as `CVSET KEEP` and left for a person;
  - any card whose **Merge task is still open**, because it hasn't shipped yet (Rupert, 16 Nov 2026).
- **Why the open-Merge rule exists:** the sweep set the 23259 bundle cards to 11.20 from their completed-then-reverted PRs. Testers then used plain 11.20 builds that lacked the work, so 22729, 22730 and 21050 failed falsely.
- **What was put back:** 21050, 21052, 22729, 22730 and 23259 were set back to the placeholder on 16 Nov.
- **Other open-Merge cards at 11.20 left alone:** 15210, 20034, 22580, 23198, 23609, 23611, 23665, 23697 and 23838. Each needs Rupert's decision; 15210's 11.20 was set by his own decision.

**Done sweep (same pattern):** Rupert also asked on 13 Nov 2026 for merged cards to be closed. The script is `~/.claude/ncompass-backlog/done-sweep.js`, run from tick.ps1 after the version sweep, printing `DONE` lines. It sets a PBI or Bug to Done when:
- it has at least one child, and every child is Done or Removed;
- at least one completed PR went into a release branch;
- no linked PR is still open.

Cards in Queries (Rupert's rule) or Procedure Guides Only are never set; Procedure Guides Only cards are listed as `DONE SKIP` instead. The first run set 1 card (16166).

Related: [[ncompass-pending-version-flow]].

**Questions tasks (30 Nov 2026, Rupert, card 21868):** the Test Tools 'Questions - <title>' task (tag paul-questions) stayed In Progress forever and blocked the Done sweep. The sweep now counts an open questions task as closable when no question is waiting (`devops-link questions`), closes it first (rev-pinned + comment, printed as `DONE QTASK`), then the card; a waiting question = DONE SKIP; unreadable list = nothing closed. Catch-up run --days 90 set 8 cards (7 questions cases + 16644). **Early close (9 Dec 2026, Rupert):** the same sweep also closes an open questions task as soon as the card's Merge task is Ready to Start or later, with no Test or Failed Testing task open and no question waiting (`QCLOSE` lines; every open questions task is checked whatever the window). Test Tools card 25767 asks for the same close at the moment a round passes.

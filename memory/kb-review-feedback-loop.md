---
name: kb-review-feedback-loop
description: "Learning from IMP edits to Cocoder's KB drafts - built 10 Nov 2026 (docs feedback CLI + kb-feedback-review skill); diff draft vs approved, KB Review Query tasks (never \"Queries - \"), rules via Decision Queue, reapply to waiting drafts"
metadata:
  node_type: memory
  type: project
  originSessionId: 1d862e89-2475-4aa0-aae8-b378058c4ec0
  modified: 2026-11-10T12:06:58.100Z
---

Rupert's goal (10 Nov 2026): Paul's KB drafts get good enough that reviewers approve them unchanged, so KB review stops being a release bottleneck.

**Built on 10 Nov 2026 and pushed** (DevOps-Link 01dca34 on `feature/swtch-to-cocoder-and-support-estimates`). Schedule: Fridays 06:00, held by the backlog-run session as a self-re-arming CronCreate (the skill's Schedule section).
- `docs create`/`update` save each draft to `~/.devops-link/kb-feedback/<pageId>-<opened>.json`, one review cycle per page.
- `docs feedback status|harvest|backfill|report` manage the cycles. An update to an already-approved page closes the old cycle first.
- The backfill opened 342 cycles. On 245 of them Paul (BookStack user 37 "Calculus") made the last save, so the baseline is certain. People had edited the other 97 (58 of those by Rupert).
- The weekly procedure is the `kb-feedback-review` skill.

Settled points:
- **The reviewer's edit is the feedback.** Rupert expects reviewers to raise a card only for serious problems.
- **When the reason for a change is unclear, ask on a child task titled "KB Review Query - <page>".** Never "Queries - ...": that prefix marks the card blocked, and an answer assigned back to the bot makes the backlog loop rebuild the card. The reviewer answers by comment and sets the task to Done.
- **Rules need Rupert's approval** on the Decision Queue (`runwayDecisions`, `from: "kb-feedback"`).
- **Approved rules are reapplied to waiting drafts** only when:
  - the page is still waiting, with no reviewer edits since and a certain baseline;
  - the rule is a wording, structure or removed-detail rule (never a fact);
  - the run stays within 30 pages.
- **The style source of truth is the KB:** pages 36, 1075 and 1041 in the staff-only Infrastructure book. Rupert reviewed them on 10 Nov 2026. Paul reads them live before drafting (`references/kb.md`, backlog-run step 3e).

Not done yet:
- Card-driven support pages have no page template or model page.
- The 2 Nov settings-section / stock-and-money rule still lives only in `kb.md`; it should move to page 36.

How to apply: `docs` CLI writes always add `requiresreview`. To remove the tag, PUT `/api/pages/{id}` with the full remaining `tags` array, tags only.

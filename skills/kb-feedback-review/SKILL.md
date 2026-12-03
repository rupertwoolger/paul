---
name: kb-feedback-review
description: Weekly review of what reviewers changed in Cocoder's knowledge base drafts - harvest the approved pages, classify every change, ask the reviewer when the reason is unclear, propose writing rules for Rupert's approval, then apply approved rules to drafts still waiting for review. Use when the user runs /kb-feedback-review, or asks to review KB review feedback, learn from documentation reviews, or update the documentation style rules.
---

# KB feedback review - learn from what reviewers changed

The goal: drafts good enough that reviewers approve them unchanged. The reviewer's edit **is** the feedback -
reviewers raise a card only for serious problems - so every draft is compared with the page as approved.

| What | Where |
|---|---|
| Draft/approved pairs | `~/.devops-link/kb-feedback/<pageId>-<opened>.json`, one per review cycle (`devops-link docs feedback`) |
| House rules (the source of truth) | [Writing & Updating Guides](https://kb.findesolutions.com/link/36), [NCompass Terminology](https://kb.findesolutions.com/link/1075), [Reviewing NCompass User Guide Pages](https://kb.findesolutions.com/link/1041) - staff-only Infrastructure book |
| Run log | `~/.devops-link/kb-feedback/review-log.md` - one dated section per run |
| Approval | Cocoder Decision Queue, collection `runwayDecisions` (see the release-runway skill for the document shape) |

Every `docs create`/`docs update` saves its draft automatically, so nothing here depends on the writer
remembering. Environment (PATH, BookStack tokens) as in the backlog-run skill's references/env.md.

## Schedule - Fridays at 06:00

Rupert wants this run every Friday at 06:00. Scheduled jobs (`CronCreate`) live only in the session that
created them and expire after 7 days, so the job belongs in the long-running backlog-run session, and it
re-arms itself:
- At the end of every run, `CronList`. Delete this job (`CronDelete`) and create it again: cron `0 6 * * 5`,
  prompt `Run the KB feedback review: read ~/.claude/skills/kb-feedback-review/SKILL.md and follow it.`
  That resets the 7-day expiry.
- Arm it in one session only. Two sessions holding it would both run the review and both ask reviewers
  the same questions.
- The job fires only while the session is idle, so a run can start a little after 06:00.

## 1. Harvest

```
devops-link docs feedback harvest
devops-link docs feedback report --since <last run's date from review-log.md>
```

`harvest` closes every cycle whose page has lost `requiresreview`, storing the approved page and the block
diff. `report` lists the reviewed cycles with their change hunks (`removed` -> `added`).

Leave out of any rule count:
- hunks with `touchesPreExisting: true` - the reviewer edited text the tooling did not write;
- cycles with `baselineCertain: false` - a person had already edited the page before its draft was saved
  (read them for ideas, never count them);
- `[image: ...]` added - screenshots are the reviewer's job by design.

## 2. Classify every remaining hunk

Read the card (`cardIds`) and the page as needed. One label per hunk:

| Label | Meaning | Where the fix goes |
|---|---|---|
| `fact` | The draft was wrong about behaviour | Not a style rule. Check the merged code: if the code agrees with the draft, the screen may differ from the code - raise it as a possible bug on the card |
| `context` | Reviewer added what the code cannot hold (why, when, the customer's view, the traps) | A drafting habit: ask for it on the card, or leave a flagged question in the draft, never guess |
| `wording` | Terms, tone, sentence shape | Terminology page or page 36 |
| `structure` | Order, headings, what goes where | Page 36 (page shapes) |
| `removed` | Detail the reviewer cut | Page 36 (what to leave out) |
| `noise` | Formatting churn with no change in meaning | Nothing |

When the reason for a change is not clear from the change, **ask the reviewer** (step 3). Record each
classified hunk, with its label, in the run's section of `review-log.md`.

## 3. Ask when unsure - one task per reviewed page

Create a child task on the card, assigned to whoever was given the page's `docs-review` task:

```
devops-link create --type Task --parent <card id> --title "KB Review Query - <page title>" --assign <email> --description-file <md>
```

- **Never title it "Queries - ...".** That prefix marks the card blocked, and an answer assigned back to the
  bot makes the backlog loop rebuild the card.
- One task per page, every question in it, each quoting the draft text and the reviewer's text side by side
  and asking only *why*: "general rule, or this page only?" is usually the whole question.
- Tell them to answer in a comment and set the task to Done - **not** to assign it back.
- Next run, read the comments on any `KB Review Query` tasks raised before, and fold the answers into step 4.
  Unanswered after two runs: close the task and count the change as unexplained.

## 4. Propose rules - Rupert approves

A change becomes a candidate rule when **either**:
- the same change appears in two or more reviews (better still, from different reviewers), or
- a reviewer's answer says it is a general rule.

One reviewer's single edit is a preference, not a rule - keep it in the log and wait.

For each candidate, write one Decision Queue document (`runwayDecisions`, key `k<MMDD>kbrule-<slug>`,
`from: "kb-feedback"`) with:
- the rule in one sentence, as it would appear on the page;
- which page it goes on (36 or 1075);
- the evidence (page ids, reviewers, before and after);
- options `approve` (action: "add to page <n> and apply to waiting drafts"), `approve-new-only` (action:
  "add to page <n>; leave waiting drafts alone") and `reject`.

Before proposing a rule, check that pages 36 and 1075 do not already state it. If they do, the writer
missed it: say so in the log, and fix the drafting instructions, not the house rules.

## 5. On approval - add the rule, then apply it to drafts still waiting

1. `docs get` the page, add the rule in its own words, `docs update` (it is stamped `requiresreview`, so
   Rupert's sign-off on the KB edit is the usual review).
2. **Reapply** (only for `approve`): `devops-link docs feedback harvest`, then for each cycle still
   `awaiting-review`:
   - only where the harvest state is `waiting` - never `in-review` (a reviewer is part way through), and only
     when the baseline is certain;
   - only `wording`, `structure` and `removed` rules - never a `fact` correction from someone else's page;
   - an `update` with `--base-updated-at`; it saves a new draft, which becomes the baseline automatically, so the
     reviewer's later edits are measured against the improved page;
   - at most 30 pages a run, oldest cycles first, so the queue reviewers see does not churn all at once.
3. Log what was reapplied and where.

Never edit a page that has lost `requiresreview` to apply a new rule - it has been approved; leave it until
the next card touches it.

## 6. Report

`devops-link docs feedback status` gives the headline: reviews approved unchanged (certain baselines only).
Append to `review-log.md`: date, reviews harvested, unchanged rate, hunks by label, questions asked and
answered, rules proposed, approved and reapplied. Tell Rupert the unchanged rate, the trend against
last week, and any page type (User Guide pages carry `guide-covers` tags; the rest are support pages) that has been approved unchanged in 15 or more reviews running - that is the
point at which full review of that page type could move to spot checks.

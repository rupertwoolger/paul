# Release Runway - history and rationale (the runbook as it stood on 2 Nov 2026)

Kept for reference only: every dated decision and the reason behind each rule. **Not read during a run** - the
runbook is SKILL.md and the narrative rules are references/narrative-rules.md. Look a rule up here when you need its
history. Where this file and SKILL.md disagree (step order, scripts, the Decision Queue step, BAW), SKILL.md wins.


# Release Runway — tomorrow's plan, rebuilt

Produces one page the whole team works from: **pick your name, get your list for the day in the
order to work it, every card and PR clickable**. Rebuilt from live Azure DevOps and git state each
time; nothing is carried over from the previous day's page except its URL.

Companion to `backlog-run` (which *does* the work) and `backlog-survey` (which estimates it). This
skill only reads and publishes — **it never writes to a work item, never pushes, never merges.**
The one exception is raising a task when the user explicitly asks for one during the run - and, since 1 Dec 2026, one
field. **Card 25144, "Work order held in Azure DevOps (Backlog Priority), kept by the Release Runway"** (Rupert, 1 Dec
2026; its Description and Acceptance Criteria are the spec): DevOps holds the order and the runway only maintains it.
- Why: NCompass Test Tools lists a tester's queue in his query's order and builds two cards ahead, and the developers
  work from their "Active work for ..." / "Work to start next for ..." queries - so the order has to be in DevOps, not on
  the page. A first attempt that recomputed everyone's whole order each run was dropped the same day: it rewrote most
  tasks nightly and fought anyone who reordered the board.
- Bands on Backlog Priority (lower first): tier x 1e9 + sub-bucket x 1e7 + Priority band x 1e6, cards 1000 apart. Tier 0
  is Rupert's instructions (the P0 lane, "Called out" items, then live steering `topCards`, in that order); the old
  "merged" tier was dropped. 1 Sprint: a card tagged `Sprint` (whole tag, any case) at any stage, coded or not - Rupert,
  1 Dec 2026, replacing the customer-at-PR-stage bucket (Reliant, Smiths, BAW, Allens), so there are no customer
  sub-buckets; adding or removing the tag is a band change. 2 committed to a release (sub-bucket the release), 3 Charge
  accepted, 4 Service Job, 5 the rest. Tasks are their card's value plus an offset (Coding/Queries/
  Spec Review 5, Code Review 10, Test 20, Merge 30, release notes 40, other 50).
- First in, first out inside a band. The seed numbered the open cards by card number; afterwards only new cards, band
  changes and instruction changes move, each appended to the end of its band. SchemaChange, shortest test/review and
  dependency chains no longer move anything; a blocked card stays put and its To Do tasks show it waiting.
- A value that differs from what the runway last wrote (`release-runway-order-state.json`) with no rule change was set by
  a person dragging the card on the board: it is kept and never fought. The board order changes for everyone; accepted.
- Link queries sort their top rows - the parent cards - by the cards' own Backlog Priority, with or without a `[Target].`
  or `[Source].` prefix (checked read-only 1 Dec 2026), which is why the cards carry the value, not only the tasks.
- The bot has no suppress-notifications permission (VS403410); Rupert: write anyway, people filter the emails. The bot's
  own tasks are never written (its inbox reads who changed them last). David's test list is his personal query
  (2041393c-1d12-4eb0-98c3-687422bb3724), which the bot cannot read (TF401243): he sorts it himself from the card's
  instructions.

**Standing artifact:** `https://claude.ai/code/artifact/28dd2726-cbe0-4ed2-b3bc-721673c833f7`
Always republish to that URL (`url` parameter) so the team's link never changes. Local source file:
`~\.claude\ncompass-backlog\release-runway.html`. Keep the `<title>` stable; only the date in the
masthead moves.

Environment (PATH prefix, `DEVOPS_LINK_PAT`, output redirection) is in
`../backlog-run/references/env.md` — read it first. All the query recipes are in
[references/queries.md](references/queries.md).

## Get the date right

**Compute the weekday; never infer it.** The plan is read the evening before, so "tomorrow" is the
next working day — Friday evening means Monday. Getting this wrong makes every "Wednesday /
Thursday" label on the page wrong at once, which happened on 22 Sep 2026.

```
node -e 'const d=new Date(Date.now()+864e5); console.log(d.toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",year:"numeric"}))'
```

Use it for the masthead (`Wed 23 Sep`), for every day label on an item, and for the "hold this until
X" chips. Day-after-tomorrow is the natural home for deferred work.

## When the refresh runs late

The in-session cron fires only while the REPL is idle, so an evening job can slip to the next
morning (23 Sep 17:57 fired at 09:32 on the 24th). If the computed "now" is a working morning,
**plan the day already in progress** — what is still to do today — and say in the masthead that
the refresh ran late. Never plan the day after tomorrow just because the clock says morning. (The
tester's list carries no day labels at all since 29 Sep, so there is no "tomorrow" slice to cut.)
The cron also expires: Thursday 1 Oct's evening run never happened, and Friday's plan went out at
12:30 when Rupert asked. End every run with `CronList`, and say in the report if no evening job is left.
On a late run, leave `--now` off `dayreview.js`: it credits work started this morning to the day under review.
When the plan under review itself went out late, pass `--from HH:MM` (its publish time): only work after it is judged, each day cut at the hours left.
When two plans went out the same day, review once per plan: the earlier with `--until HH:MM` (when the next went out), the later with `--from`; the carry-over counts each day only once.

The artifact's `checks` collection holds the team's ticks. **Do not rely on them** (Rupert,
30 Sep): what was done is decided by the work items, PRs and git. A tick can be stale — an item that
keeps its id carries yesterday's tick — or never made at all; an empty store means nobody ticked,
not that nothing happened.

And read the `notes` collection: the team's own notes on the plan ("skipping X because Y is
blocking it"). **List them for Rupert in the run's report, by person and item — and never act on
one**: no reordering, no reply, no item changed because of a note. He decides which points to take
up (Rupert, 30 Sep).

## Priority order — the standing rule

Read `~\.claude\ncompass-backlog\release-runway-steering.json` at the start of every run. It holds
the lead's standing decisions so an unattended run does not re-derive them.

**The default order for every lane and every person's running order** (Rupert, 2026-11-17; it
replaced the 27 Oct order, kept in the steering file as `standingPriorityOrder_until_2026_11_17`).
*Superseded once card 25144's seed has run: the order is then held in Azure DevOps (see the top of this file). Kept
here because export's `rank` still orders the page until the seed.*
Called-out cards, release-train blockers, dependency chains and live steering items sit above it.
It works in six tiers:

- **Tier 0: code already merged into any release branch** (fact 2 below), still waiting on testing,
  merge tasks or release notes, lowest release first (the card's own release; for an own-branch
  Allens card the lowest release a completed PR went into, else last).
- **Tier 1: cards committed to a release branch, not yet merged** (a numeric Coding Version, such as
  `11.18`), lowest release first, so the release branches are always clear for release. The live list
  is `runReleaseBranches` in `~\.claude\ncompass-backlog\backlog.json` (`release-runway-config.*`
  reads it), never a list typed here.
- **Tier 2: chargeable cards** — `Custom.Billing` reads `Charge accepted` — at any stage, PR or not.
  A chargeable card for a named customer sits here, above that customer's other cards.
- **Tier 3: customer cards at PR stage** (a pull request exists), in customer order: **Reliant**
  (and ReliantSprint), then **Smiths**, then **BAW**, then **Allens**. A customer card with no PR yet
  is not in this tier.
- **Tier 4: cards with a Service Job number** (fact 5 below).
- **Tier 5: everything else.** The placeholder is never dropped.

The keys inside every tier, in this order: **the card's Priority field**, then the `SchemaChange`
tag, then shortest test or review first, then card id. Code already merged is a tier (0), no longer
a tie-break (17 Nov).

The facts the tiers and keys read:

1. **Coding Version** (tiers 0 and 1).
2. **Code already merged into the release** (tier 0) — a completed PR into a release branch of any
   repository (NCompass `releases/NNNN`, Sync Tool `releases/51.NN.NN`, WaS and NCM `v/x.y`) with
   no PR still open into the card's own release (the schema branch, for a placeholder card), or a
   direct first-parent commit naming the card.
   `merged.ps1` computes it (run it after `gather.ps1`); `export-plan.ps1` applies it. "Finished"
   means tested, fixed, documented and noted. Known gap: a direct commit naming only the task id
   (21343 on 5 Oct) reads as not merged — say so on the item.
3. **A schema change** — the `SchemaChange` tag (applied to 21 cards and their open Test tasks on
   5 Oct; the tag alone decides from then on).
4. **A customer card** — tags `Reliant`, `ReliantSprint`, `BAW`, `Smiths`, `Allens`, or a Reliant / BAW /
   Smiths / Allens title prefix (customer marking is inconsistent: 18066 carries Reliant only in the title).
   Ranked Reliant, Smiths, BAW, Allens in tier 3 (27 Oct, kept 17 Nov); no longer one equal group.
5. **A Service Job Number** — `Custom.ServiceJob` set (blank when not; a value with no digit, such as `n/a`, counts as blank).
6. **The card's own Priority field** — the first key inside every tier.
7. **Billing** (tier 2) — `Custom.Billing`, fetched by `gather.ps1` since 17 Nov. Only the exact value
   `Charge accepted` counts; `Waiting acceptance`, `To Quote`, `To Spec`, `Charge billed` and
   `No charge` do not. Since 18 Nov (Decision Queue k1118chargeall) the gather lists every open Charge accepted card
   whatever its Coding Version or iteration; one with no numeric version still ranks tier 2, prints "no release" on
   its row, and reaches a support tester's list like an Allens card.
8. **DO NOT START** (Rupert, 19 Nov 2026) — Coding Version `DO NOT START` (or a tag of those words; `RR.isDoNotStart`): the card stays on its person's and release's lists marked "Held: do not start", but takes no capacity, is never numbered or in Paul's ready queue, and counts toward no timeline, critical-path, tester-pace or queue figure.

`export-plan.ps1` folds the tier and the keys into one `rank` string per row (`Rank`, with a
leading tier digit, `Tier` deciding it), and every queue sorts on it. Each row shows the facts it was
sorted on (**merged**, **schema**, SJ, **charge**).

The lanes follow the tiers:
- **P0:** called-out cards and the train.
- **One lane per live release, ascending:** P1 the oldest, P2 the next, P3 the rest together.
- **Next release:** the placeholder cards, after every versioned lane: any already merged into the
  schema branch first, then chargeable cards, then the Reliant, Smiths, BAW and Allens PR-stage cards
  (in that order), then Service Job cards, then the rest.
- **P4:** pull requests.

Three things override it, and each must be stated on the item that breaks the order:

- **A release-train blocker outranks everything.** Nothing ships out of a branch that will not merge.
- **A dependency chain keeps its own order** — stacked PRs reviewed bottom-up, a review that gates a
  test, a build that gates a review.
- **Shortest-test-first applies *within* the order above**, not instead of it, when the tester is the
  constraint.

**Carry the steering forward, and say that you did.** Apply every `standing` decision; apply
`day-specific` and `dated-deferral` ones only while unexpired, and drop them with a line on the page
when they lapse. Append new decisions the lead settles during a run — dated, with a status — rather
than keeping them only in the conversation. A decision that new data contradicts is **flagged, not
silently overridden**: put it in the decisions section for the lead to re-settle.

## Test, then merge — the chain the page plans against (lead's decision, 2026-10-05)

A pull request is **completed only after testing passes**, not when the review passes. Every card
with an active PR carries a fifth child task, `Merge after Testing Completed Successfully - <card>`
(Deployment, priority 3, the card's developer). It is born To Do; the tester moves it to Ready to
Start when the test passes; the developer completes the PR and marks it Done. It is the only task that
closes when a PR is merged. Four older cards carry a hand-typed `Merge After Testing`, and a few the
older `Merge and build` / `Merge pull request and build once tested` spelling — `MERGE_RE` in every
script treats them all as kind **merge**. `Merge Schema Branch - ...` is a different, older kind (a
schema-branch hand-off to the developer): coding, never a merge step. `devops-link tasks <id>` /
`card <id>` report the kind as `merge`; `devops-link pr list` (read-only) lists every active PR
across the four projects with its linked work items.

What follows from it, everywhere the toolchain decides something:

- **An open Merge task means the code is not on the release branch.** A card whose only open task is
  the merge is *awaiting release*, never release-notes-only or Complete. `export-plan.ps1` lists such
  cards as `mergeOnly`; `build.js` refuses a plan-data that puts one under `rnOnly`; `smoke.js` checks
  the rendered rows; `merge-test.js` proves both through a fixture build. On a
  `Next Release After Tested OK` card the Merge task is also where the release is **chosen**: its PR
  targets the schema branch, and completing the task retargets it if need be and writes the real
  Coding Version (the task's standing checklist). Until then the card has no release to show.
- **Stage order** (BAW page `stage()`, and the same reading everywhere): open Coding/Code Review → in
  development (BAW label *Coding*); else open Test → in testing (*Testing*); else open Merge → **awaiting
  release** (*Finalising*); else only docs / release notes → *Docs*; a Done card → *Done*.
- **Queues.** A Merge task in Ready to Start / In Progress is on the developer's running order
  straight after their reviews (`queueFrom: ["merges", "<Dev>"]`; `make-narrative.js` adds the item
  only when the list is non-empty). It is sized small — a merge is minutes — but a row that has sat in
  Ready to Start across a working day is flagged READY SINCE, because a conflict is not minutes, and a
  Ready merge whose review or test is still open is flagged NOT YET (the chain gates it, not the
  state; 20839 on 5 Oct). A Merge task in **To Do is on nobody's list**: the tester's finish activates
  it. `D.mergesWaiting` exists for a lead-level view but is never rendered as a running-order item.
- **Release standing** has a fifth count, **Merges** (open Merge tasks per release, with how many are
  ready and how many carry SchemaChange), and the note names who holds each card at awaiting release.
- **Day review.** "Done" for a card's *delivery* is its Merge task closed or its PR completed into a
  release branch — a Test task closing is the tester's progress; the PR is still open afterwards.
  Merge tasks closed count as the developer's work. A PR completed with no Merge task closed on its
  cards that day is listed as **merged outside the chain** (with whether the Merge task is missing or
  still open, and whether the test was still open — merged before testing). So is one whose Test task
  closed later that day than the merge, or was removed at it — judged on the day's own times, not
  tonight's states (21479 and 20619 on 7 Oct had their Merge tasks closed and still broke the chain); a Merge task closed while
  the card's PR is still active is listed as closed without a merge (`--prs pr-detail.json`).
  `dayevents.ps1` attaches each completed PR's chain tasks and reads `closedBy` per PR (the list omits it).
- **SchemaChange** is shown as a tag on every row that carries it (`tag-schema`). A tester's row
  says *upgrade the test database first*; a Merge row says *confirm the migration step is on the
  branch being merged into — the schema branch, or the chosen release once it is merged forward —
  before completing*. On the critical path a SchemaChange merge is that note, not a plain merge. A
  placeholder card's Merge row says *choose the release, retarget the PR if the chosen release is
  not the schema branch, set the Coding Version* — it is a decision as well as a merge, so never
  size it as minutes alone.
- Reviewers' direction is now "review, sanity-check locally, move the Test task to Ready to Start,
  do not merge" — so a review finishing no longer implies a merge, and the page must not say it does.
- The retrospective pass that put the task on 91 cards is at
  `~\.claude\ncompass-backlog\test-then-merge-retro-report.md`. It did not recognise the older
  spellings, so four cards carry two merge tasks; `export-plan.ps1` keeps one row per card and lists
  the twins (`mergeTwins`) for the decisions section. Never close one from here.

## What the page must contain

Six things, in this order (Rupert, 20 Oct 2026: today's list first; background behind a click). The
team reads it on a phone and gives up on a wall of text, so nothing long goes above the name chips.
`smoke.js` checks the order; nothing is dropped, only moved and collapsed.

1. **A short masthead**: `Last updated: Mon 19 Oct, 18:05` first, stamped by build.js from the build time
   (smoke.js fails a page without it, so `mastDate` need not repeat "built at ..."); the title and
   `mastDate`; the **current schema branch** (`Schema branch: releases/NNMM`, from backlog.json
   `runSchemaBranch` via plan-data; build.js refuses a malformed one) (Rupert, 19 Oct 2026); and the
   **thesis lead** — one or two sentences naming the real constraint for that day, not a generic summary.
   build.js shows `narrative.thesisLead` if given, else the thesis's opening `<strong>…</strong>`, else its
   first sentence, and puts the rest behind a "More about today" toggle (smoke.js fails a lead over 400
   characters). Open `thesis` with a bold headline sentence. Say it plainly, as who needs to do what and
   why: "Neil's six reviews come first today; David's next tests wait on them", never shorthand like
   "Today is Neil's day" or "Tuesday morning is Neil's" (Rupert asked what that meant, 20 Oct 2026).
   Last in the masthead, under the thesis lead and above the chips: the **hero of the day** line, and on a busy
   day Paul's catching-up line (see "Hero of the day and Paul" below). Straight after the masthead: the
   **release timeline** (see "Release timeline" below), then the **"Who's in" strip** (see "Who's in and Off today" below).
2. **"What do I need to do today?"** — the core mechanism, straight under the masthead: big name chips
   (44px, three to a row at 390px). Picking a name shows that person's numbered running order right under
   the chips, with their constraint tile after it; the last name picked is remembered per browser
   (localStorage, guarded — the page works without it). With no name picked: a one-line "tap your name"
   prompt, then the lanes. Under the chips, one line: **"N decisions for Rupert ↓"**, which opens the
   background section at the decisions.
   **The running order holds only what that person can progress now** (Ian, 20 Oct 2026). Anything gated
   on someone else (an open review, test or coding task by another person, a NOT YET merge, a To Do merge
   waiting on its test, an open query, a hold) sits after it in a collapsed **"Waiting on others (n)"**,
   each entry naming who it waits on (`data-wait`). The numbered `data-seq` runs 1..n over the actionable
   items only; waiting entries carry no number. In the lanes the same entries fold into a "Waiting on
   others" at the end of each lane. build.js splits queue rows automatically from the export's
   `blocked` / `flags` (a task of the person's own on the card does not gate them), and from Predecessor
   links (30 Nov 2026, Neil's review 22771 after test 22766): the gather reads every open item's
   `Dependency-Reverse` links into `preds.json`, the export puts each row's open predecessors (not
   Done/Removed/Closed; a task row its task's, a release-notes card row its card's) in `preds`, and any one
   gates the row - "David (test 22766)", or "after 22766" when it is the person's own; the narrative adds
   `waitRows: {card: {on, why}}` (a hold the data cannot see, e.g. a shared PR), `readyRows: {card: reason}`
   (do it meanwhile, reason shown) and `waitsOn: {on, why}` (a whole hand-written item). A hold naming a
   card no longer in its list refuses the build. Blocker reminders still apply to waiting entries.
3. **Priority lanes** (P0 blockers, then by the user's stated priorities), each item carrying an
   owner, a time or sequence, a cost in minutes, and *why it is where it is*. The pull-request ledger
   lane ("Cutting the pull-request list") is the exception: it renders in the background section.
Items 4–6 sit in one `<details id="background">`, **"Background and decisions (for Rupert)"**, collapsed
by default, after the lanes. Every link, tick and note control works inside it, and a person's ledger
items still join their running order when their name is picked.

4. **Decisions only the lead can make** (`#decisions`, first in the section) — the genuine forks, with
   the trade-off stated. Never silently resolve one by picking for them. Then **Notes on the plan**
   (the team's notes, `#notesSum`).
5. **Constraint tiles** (one per key person, with the size of their queue in hours or cards) and
   **Where each release stands** (Rupert, 29 Sep) — `build.js` computes it every run: per release
   from 11.17 up, plus a **Next release** row for the `Next Release After Tested OK` cards (they join
   a numbered row only when their Merge task writes the version), open cards as Features and Bugs,
   how many still have coding, testing, **merges**, docs or release notes open (To Do tasks included),
   and who holds the critical path in time; its note carries awaiting release and "In Progress with
   nothing open". Add a day-specific reading through `narrative.releaseNote` (e.g. the tester's hours
   in days at his pace). Above the table (Rupert, 22 Oct 2026): **one stacked bar per row**, "% closed (N of M)"
   over every card with that version, Done included, from `release-progress.json` (the gather's fourth query; it
   never feeds ranking or lanes). Segments follow the stage order above: done, docs / release notes only,
   awaiting merge, testing split by Area path (NCompass desktop & tools, Anywhere & API, Sync Tool, NCM, WaS;
   a card with no sub-area counts as desktop), development; "+N closed <day>" comes from the day review's
   `day-events.json`. The colours are validated tokens in the pinned style; change them only with the dataviz
   validator. A projected finish date is left out on purpose: add it once the pace history is trustworthy.
6. **The steering / standing order applied**, the **pull-request ledger** lane and the footer's
   reference text. A day review, if one is ever put on the page, goes here too.

## Hero of the day and Paul (Rupert, 20 Oct 2026)

**Hero of the day** — a positive framing of who holds the most priority work, computed by `build.js`, never
hand-written. It is the dedicated person (`people.dedicated`) whose work **unblocks the most of other people's
work**, counted along the chain: for each card on their actionable list, the OTHER people's open tasks downstream of
their own step in Coding → Code Review → Test → Merge on that card (from `open-tasks.json`, To Do included; docs and
release notes are not gated, so they never count). Each downstream task counts once, for the earliest blocker on its
card; the person's own tasks and Paul's never count. Ties break on their called-out (P0) items, then on today's slice
of their running order (a day cut as `dayreview.js` cuts it, the tester at his pace). Three bases were tried and
dropped on 20 Oct 2026: the whole queue in minutes named the tester's backlog ("55 tests, 2 items, about 94 h" under
"of the day"); a one-day cut made everyone equal; and counting "Waiting on others" entries saw almost nothing (1 each),
because the gated tasks are To Do and To Do is on nobody's list. One line, at most two short sentences, e.g. "Hero of
the day: Neil, whose reviews unblock 7 items for David and Joe (the 22110 review first). Help Neil out: pick up
anything handed back first." Hours may appear only as today's work ("about 6 h today"), never a multi-day backlog.
The block carries `data-unblocks`, `data-next` and `data-tasks` (the task ids counted, which smoke.js re-checks).
Guardrails, all enforced in code:
- Never someone off that day, never Paul, the count above 0, and only with a clear lead: at least 2 more unblocked
  items than the next person, or 25% more. Otherwise no line at all (20 Oct mid-day: David 44, Neil 29, Joe 4).
- The same person on consecutive working days gets the next of four positive phrasings; a same-day refresh keeps
  the day's phrasing. `release-runway-hero.json` (copied beside `build.js` as `hero.json`) keeps the history;
  `build.js` writes it only when that file is beside it, so fixture builds leave nothing behind. Save it back.
- The mascot rotates by day through `runway-icons\hero-*.svg` (cape, juggle, surf, sprint, mountain), inlined into
  the page, `aria-hidden`, scripts, handlers and external references stripped (the build refuses anything else).
  It is a generic mascot, never a picture of the person; currentColor keeps it legible in light and dark.
- It must agree with the running orders: the item it names first is the hero's item 1, so a steering order (Neil's
  WAS cards first) shows through.
- Paul as helper: `paul-help.js` reads today's Copilot Coding comments on the hero's cards (`hero-cards.json`,
  written by the build) and only a comment saying it fixed, committed or pushed something counts; the next build
  then adds "Paul has already pushed fixes to N of these". No such comment, no clause.

**Paul, the team's helper bot** — Copilot Coding / Cocoder under a team name. On the page he is "Paul" (chip
with `runway-icons\paul-robot.svg`, his own lane and running order); never name the model behind him. "Cocoder"
and "Copilot Coding" stay only where they are DevOps data, and a row gated on a Copilot Coding task now reads
"Waits on Paul". `paul.js` writes `paul.json` from: `devops-link inbox` (now/next: his Ready to Start / In Progress
tasks), the saved query (`config.json` `savedQueryId`: the ready queue, cards tagged cocoder-ready-* / -priority /
-in-progress), the cocoder-questions cards whose Queries task is open with someone (waiting on that person), and the
Decision Queue (`dq.json`: the page's card keys plus the `answers` collection, read with ArtifactData, read-only;
a card with no answer waits on Rupert). A ready card that waits on someone goes in `narrative.paulHolds`
(`{card: {on, why}}`). With `PAUL_BUSY` (3) or more handed-back tasks and someone's work waiting on him, the masthead
adds "Paul's catching up: N handed-back tasks in his queue". Paul is not one of the dedicated four, is never the
hero, and `dayreview.js` leaves him out of the plan-vs-actual and its lists.

## Release timeline (Rupert, 26 Oct 2026)

A picture of what is left in one release and who has it, at the top of the page: directly under the masthead (so under the
thesis lead and the hero line), above the who's-in strip and the name chips. Built every run from the gathered data by
`timeline.js` (state folder `release-runway-timeline.js`), drawn by `build.js` as inline SVG. Rupert asked for it as "an image,
rather than words"; the mock-up he approved is `triage-tmp\release-timeline-mockup.html`.

- **Which release**: `timelineRelease` in the steering file - **11.18 until Rupert confirms 11.18 is released**, then the next live
  release. It never advances by itself: move it only when he says so, and record that as a dated steering decision. When the
  release has no open cards left the page says so in one line instead of drawing an empty chart.
- **What it shows**: one swimlane per person holding open work in that release (To Do included), x-axis = working days from the
  plan date; bars by stage (review / test / merge in the dataviz reference palette's first three slots, the only three that pass
  the all-pairs colour checks in both themes; documentation outlined, release notes grey, older-release work light grey);
  days off hatched, busy days tinted, non-working days grey; a "Now" line; the release flag (realistic date); a dashed
  best-case line; the critical path outlined; a realistic / best-case switch done in CSS (two radio inputs - the page keeps
  exactly one `<script>`); a counts row; and linked chips for cards not on the timeline (not started, in Queries, finished but
  not closed, pull request open with no tasks, tasks with no owner). Every card number is a real `<a href target=_blank
  rel=noopener>`. The table view is in the background section.
- **How it schedules**: chains inside a card (coding -> review -> test -> merge); each person works their list in order - work
  on older live releases first (one "older releases" block), then called-out cards, then by stage and the runway's own rank -
  but never sits idle behind an item still waiting on someone else. Absences and working days come from `people.schedule` /
  `scheduleExceptions`, busy days from `timelineDefaults.busy`, and the page's Off-today toggles (`absences.json`).
- **A card taken out of the release pending a decision** goes in a dated steering decision as `heldCards: [id]` (+ `heldWhy`):
  while unexpired, `timeline.js` leaves its chain off and lists it as "Held" (20066, 2 Nov 2026). Hold the person's rows too
  (`waitsOn` / `waitRows`). `needs` claims match the task kind case-sensitively: `22413|Test|...`, never `|test|`.
- **Capacity and estimate defaults live in the steering file** (`timelineDefaults`), never in code: the tester at
  `testerPace` (397 estimated test minutes a day, from `actuals.ps1`); Joe 240, other developers 300, Paul 480 minutes a day;
  Rupert 60 (best 120); support staff 60 (best 180). Tasks with no estimate of their own: **documentation 45 min, merge 15 min**,
  release notes 15, coding 120, review 30, test 60; a test already In Progress counts at half. The best case moves the reviews
  and merges of a developer who is off for the next two working days to the developer who is free first.
- **The decisions about the timeline release read the timeline's own lists** (`timeline.json` chips), never hand-typed card ids.
  A card counts as finished only when no pull request is still active in any repository (Sync Tool, WaS, NCM included):
  on 26 Oct 22014 was listed as finished with Sync Tool PR 3705 active, Rupert closed it from the list and the done-check had
  to reopen it. `merged.ps1` now reads any active PR as `in flight` (`partlyMerged` when another repo's PR is completed).

## Who's in and Off today (Rupert, 22 Oct 2026)

`build.js` renders a strip under the masthead from the steering file: one avatar per dedicated person, greyed
with a reason badge when they are off on the plan's day (🏠 not a working day, 🏖️ holiday, 🤒 sick, 🎓 training
or customer site); a **"Skeleton crew 🦴"** banner when two or more of the four are off, naming who is in and who
covers reviews and merges; and a look-ahead of the next five working days. When **all four** are off the page is
the **"Gone fishing 🎣"** variant: no chips, no running orders, only the next working day and the dated steering
decisions that expire on it (or `narrative.dueNext`).

Each avatar has an **"Off today"** toggle for the viewer's own date (the page may be an older plan when no evening
run happened). It writes `absences/<yyyy-mm-dd>-<Name>` (`{person, date, off, by, byName, at}`) in the page's db,
and toggling back deletes it; anyone who can tick can set one. The page greys the avatar and names what is on
hold: the person's own items and every "Waiting on others" entry that waits on them. Nothing is reordered.
**At step 2, read the collection** (ArtifactData `list`, collection `absences`) into `absences.json` beside
`build.js`: a toggle for one of the four on the plan's day counts as an `off` exception for that build only (the
masthead says who marked it, and the working-day refusal applies). List every toggle in the report; **never copy
one into the steering file** — Rupert promotes it if he wants. The look-ahead shows steering absences only.

## The rules that make it correct

These are all learned the hard way; each one has been wrong at least once.

- **A section intro is one short plain sentence, with no card numbers** (Ian, 20 Oct 2026: "Reading this
  in conjunction with the ensuing list is a trial for even the youngest of eyes"). Intros are a lane's
  title and `sub`, each person's running-order `notes` line, and the `what` / `why` of an item that
  introduces a list (`queueFrom` / `queueAppend`). Any work item an intro would mention goes in a list
  instead, one per line with its link, a few words and the reason as a short clause: `lane.subList`
  (bullets under the sub), `item.points` (bullets in the item) or `item.rowNotes: {card: clause}`
  (appended to that card's own row). build.js refuses an intro over 25 words (a title over 18) or one
  naming a card or PR the board knows. A single-card item's own `what` still names its card.
- **Every card and PR link is a real `<a href target="_blank" rel="noopener">` in the page source,
  and nothing intercepts a click on it** (David, 20 Oct 2026: a middle-click or Ctrl/Cmd+click must open a
  background tab, the browser's own behaviour). build.js turns every numeric `span.id` into an anchor
  (`linkIds`), patch-ledger.js writes anchors, and the item text is a `<div>`, never a `<label>` (a label
  wrapping links turns a click on them into a tick). Never add an `auxclick` / `mousedown` listener, a
  `window.open` or a `preventDefault` on a link; the in-page jump handler steps aside for anything but a
  plain left click (`plainClick`). smoke.js fails a numeric span left in the source, a link inside a
  label, and any middle or modified click that a handler cancels. (David, 20 Oct 2026)
- **Support testers' queues include Next-release cards** (Rupert, 20 Oct 2026): `others` in
  export-plan.ps1 covers `supportVersions` plus the placeholder. It used to add the placeholder only while
  the schema branch was a support version, so from 16 Oct every support tester's Next-release list
  rendered empty.

- **`Ready to Start` means actionable now; `To Do` means blocked behind the code review.** Summing
  estimates over every open card overstates the real queue by 3-4x. Only ever total the
  `Ready to Start` / `In Progress` ones.
- **A Test task in `Ready to Start` is not unblocked.** The state is set when coding finishes, not
  when the review does, so a test can read as ready while its Code Review — or even its Coding — is
  still open on the same card. **Before putting a test at the start of anyone's day, check the card's
  other open tasks**, and never make item 1 depend on someone who starts at the same time or later.
  On 22 Sep David's 09:00 item needed a review from Joe, who also started at 09:00; and 17977 sat on
  his list with its Coding task still To Do.
- **A build follows the completed review — sequence tests for review-*completion* time.** Confirmed
  2026-09-22: the tester gets a build once the pull request / code review is complete, with no
  separate build step and no build owner to name. So a test that waits on a review starts at that
  review's finish time plus a little, never at its start time, and never before the reviewer is in.
- **Plan nobody on a day they do not work** (Rupert, 30 Sep). Neil works 08:00–16:30 Mon–Thu, Ian
  07:00–15:30 Wed–Fri, David and Joe 09:00–17:30 Mon–Fri (`people.schedule` in the steering file).
  One-off dated changes are in `people.scheduleExceptions` (`off` removes a day, `extra` adds one; an
  `off` entry may carry `reason`: `holiday`, `sick` or `training` (training or a customer site), and none
  means holiday). `build.js` and `dayreview.js` honour them; drop entries once they have passed. On a
  day off, the person gets no items and no chip — `build.js` refuses otherwise — and nothing on anyone
  else's list may wait on them that day (a review by Ian gates nothing on Mon/Tue; by Neil, nothing
  on Fri). Say in the masthead or notes who is not in.
- **Only the dedicated four are judged against the plan.** Neil, Ian, David and Joe are dedicated to
  development and testing (`people.dedicated`); everyone else fits these tasks around other jobs. List
  what is needed from the others, but the day review gives them no "planned X, did Y" callout; it
  lists what they did.
- **Remind, don't chase, when an item keeps not moving.** If a dedicated person's expected item has
  not moved on two or more working days while they did other work (off the plan, or later in their
  list), the page adds a reminder to that item: raise a task for whoever owns the blocker (Ready to
  Start), set your own task to To Do, and link it to that task, so the blocker is clear to everyone.
  `dayreview.js` keeps the count (one per working day, cleared when the item moves — any task the
  person closes on that card, planned or not — or its blocker is raised); `build.js` renders it. Never raise the task for them, and never attribute the reminder to
  Rupert.
- **Book the tester by his pace, and give him no days.** The test estimates run high: 21–29 Sep
  David closed about 740 estimated minutes of tests a day against a 450-minute day. Run
  `actuals.ps1` each evening, size his list and tile by that pace, and give him one running order
  with no day labels (Rupert, 29 Sep). Only 6 of his 98 closing comments in four weeks stated the
  actual minutes — while that stays low, say so on his running order as a nudge.
- **Test tasks are not one person's.** Of ~144 open Test tasks, most are the named tester's but the
  rest sit with support staff testing their own customers' cards (Jordan Lane, Daniel Hudson,
  Duncan Shaw, Ben Barter, Chris Weeks, Sam Newsome, David Pinder, Nathan Cornwall, Harrison Heron,
  Charlie Reeves). **Always group Test tasks by assignee before calling anyone the bottleneck** —
  on 22 Sep the 11.17 critical path was Jordan and Daniel holding 1,950 minutes between them, not
  the tester everyone was watching.
- **"Chris" is two people** — Chris Weeks (chip `Chris`) and Christopher Li (chip `Christopher`) both
  test. Resolve a name the lead gives from the board (who the task is moved to), never from task
  history: on 29–30 Sep the Shopify tests went on Chris W's list while the board moved them to Christopher Li.
- **A review finishing is not a merge** (since 5 Oct). The reviewer moves the Test task to Ready to
  Start and does not merge; the tester's pass moves the card's Merge task to Ready to Start; the
  developer completes the PR. Never write "Joe merges it after the review" — write "its Merge task
  comes back to Joe after David's test". See the chain section above.
- **Release notes are usually the lead's own queue and the biggest closure lever.** Cards whose
  *only* open task is release notes are coded, reviewed, tested *and merged* (an open Merge task keeps
  a card off this list). Most already have
  `Custom.DraftReleaseNotes` / `Custom.ReleaseNotesContent` written by Cocoder, so they are
  accept-and-close. List them individually — a count is not actionable.
- **"In the release" means the code is merged, not that the card looks finished.** A card can be
  `In Progress` with its code long since merged, and a card can look nearly done with its code
  still in a draft PR. Check the PR's `status` (`completed` vs `active`) via the card's
  ArtifactLink relations — a commit-message grep alone misses merges and matches substrings
  (`19953` matches `199535`). A `Next Release After Tested OK` card's PR targets the schema
  branch, so "its own release" for the merged key is that branch; a completed PR there with the
  placeholder still on the card means the Merge task was skipped — flag it, as a merge outside the
  chain.
- **Check the repo before claiming a card ships — or that it has no PR.** Work items from the NCM
  and Sync Tool areas link PRs in *other repositories*; they do not ride the NCompass release, and
  the export (NCompass repo only) reports them as having no PR. The card's `System.AreaPath` and the
  repository GUID in its ArtifactLink tell you. 20839 and 21195 were called "no PR" on 24–25 Sep;
  they had Sync Tool PR 3532. A "no PR" row carried from yesterday's narrative is re-read too:
  21369 said "no PR yet" from 25 to 28 Sep with Sync Tool PR 3569 open since the 23rd. Write a Sync
  Tool PR as `<span class='id pr st'>N</span>` so the page links it to the Sync Tool project, and a
  warehouse-app PR (project NCompass WaS, repo ncompass.was2) as `<span class='id pr was'>N</span>`.
- **Quote every time in UK local time.** ADO dates and comments come back in UTC (PowerShell keeps
  them UTC), and a server-side `Merged PR` commit is stamped `+0000`, so in summer add an hour; a
  developer's own commit carries its local offset (`git log --format=%ci`). The 28 Sep page first
  went out an hour early on six times.
- **A completed PR means the build exists.** A card with no *active* PR may still have its code on
  the branch — check for a `completed` one before telling a tester to confirm a build. 17977 was
  flagged that way on 25 Sep; its PR 3234 had merged on 18 Aug.
- **Every hand-written item must be re-proved each day.** `narrative.json` starts from yesterday's,
  so an item survives unless something checks it. Give each one a `needs` list — `"card|task
  kind|assignee"` for a task that must still be open, `"!card|kind"` or `"!card"` for one that must
  not — and `build.js` refuses to build if a claim fails against the fresh `open-tasks.json`. A card
  in the *Queries* state is not proof of an open question: 21222 sat in Queries after Daniel had
  answered on the task and closed it, and the 25 Sep page still told him to reply.
- **A hard external date is a decision, not a reorder.** The standing order has no rule for a
  deadline outside the team (the EWS block on 1 Oct). Keep the standing order on the page, put the
  deadline first in the decisions with the date arithmetic — when the order reaches it, and whether
  that is before the date — and say it in the summary to the lead.
- **A schema step can be on the branch without its feature code** — the reservation lands on the
  schema branch first, by design, and a placeholder card's feature code follows it into the same
  branch only at the Merge task. Say so when it happens: the column ships, the behaviour does not.
- **Never list a count where a list belongs.** "14 ready reviews" is not something anyone can act
  on. Expand every queue into a numbered list of links. This is the single most requested change.
- **Sort each queue by what is actually scarce**, and say which: reviews shortest-*test*-first when
  the tester is the constraint (each one completed adds a short job to their queue); cheapest-review
  -first when the reviewer is. A dependency chain overrides the sort — say so in the item.
- **Chained PRs must be reviewed bottom-up.** A stack targeting each other's branches has a forced
  order; sorting it by cost produces an impossible list.
- **Flag PRs whose `mergeStatus` is `conflicts`** — they cannot merge until rebased, and a reviewer
  who does not know that wastes the review.

## Building it

1. **Read the standing knowledge**: `~\.claude\ncompass-backlog\backlog.json` for the live release
   branches (`runReleaseBranches`) and the schema branch (`runSchemaBranch` — where the
   `Next Release After Tested OK` cards rank and where their PRs point); `config.json` there for the
   state folder; the memory note `ncompass-release-capacity-fields` for the field names.
1a. **Review the day that just finished — before rebuilding anything** (Rupert, 30 Sep). Copy the
   live page (`release-runway.html` in the state folder) to scratch as `plan-page.html` and the
   newest `release-runway-narrative-*.json` as `plan-narrative.json`; its `planDate` is the day
   under review. Then:
   ```
   dayevents.ps1 -Day <planDate>        # tasks/cards closed, tasks raised, PRs merged (+ their cards' Merge/Test tasks), train merges that day
   node dayreview.js --page plan-page.html --events day-events.json --narrative plan-narrative.json \
        --then prev/open-tasks.json --now open-tasks.json --est prev/est.json [--pace 740] [--notes notes.json] \
        --steering steering.json --carry ~\.claude\ncompass-backlog\release-runway-carryover.json --prs pr-detail.json
   ```
   (`--prs` is the fresh active-PR list: a Merge task closed while its PR is still active is a
   discrepancy. The review's first line after the totals is **Merged outside the test-then-merge
   chain**, when there is one — see the chain section above.)
   (`--now` needs step 2's fresh `open-tasks.json`; `--pace` is the tester's measured estimated
   minutes per day from `actuals.ps1`; `notes.json` is the page's `notes` collection flattened to
   `[{who, item, text, at}]` for that plan.) `dayreview.md` goes into the report to Rupert: the
   day's totals, then **a plan-vs-actual table** — per person, what the plan expected of them that day
   (their running order cut at a day of estimated work: the tester at his pace, everyone else 450),
   how much of that was done, what was done from later in the list, what was done **off the plan**,
   and what was expected and not done — then **off-plan work done while planned work was left**,
   which is what Rupert most wants to see (30 Sep), and items worked out of order. Hours are the
   cards' estimates for the person's own role on each card (test minutes for a tester, review minutes
   for a reviewer). **Done means a
   work item closed, a PR merged or a train merge landed — never a tick**: ticks are the team's own
   view and go stale (the EWS item kept Tuesday's tick into Wednesday). An item the board cannot show
   (an admin task, a message sent) reads `?`, never done. Three readings are not counted against
   anyone: **waiting** (gated, own task To Do all day), **withdrawn** (own task removed that day) and
   **handed on** (own task closed by someone else). The review reports; it never reorders.
2. **Gather** per [references/queries.md](references/queries.md): active PRs with target branch,
   merge status and linked work items; open cards by Coding Version; every open Task; the estimate
   fields; and every card per version with its Area path, Done included (`release-progress.json`, for the
   progress bars only). Join tasks to cards **locally on `System.Parent`** — tasks carry no Coding Version, and
   WIQL cannot `ORDER BY [System.Parent]`. Read the page's `absences` collection into `absences.json` (see
   "Who's in and Off today"), and copy step 1a's `day-events.json` beside `build.js` for "+N closed".
3. **Apply the steering file**, then ask the lead only what it does not answer and the data cannot:
   who is in today, and whether a dated decision still holds. An unattended run asks nothing — it
   applies the steering, and lists what it assumed in the decisions section.
4. **Write the page** with the toolchain in the state folder (`~\.claude\ncompass-backlog\`). Copy it
   into your scratch folder under exactly these names — the scripts find each other relative to
   themselves, and the scratch folder is per session:

   | State folder | Scratch name | Role |
   |---|---|---|
   | `release-runway-gather.ps1` | `gather.ps1` | the four WIQL queries (cards - with `Custom.Billing` since 17 Nov, for tier 2, and every open Charge accepted card whatever its version since 18 Nov - tasks, estimates, release progress) + `get-prs.ps1`, each output checked for freshness |
   | `release-runway-timeline.js` | `timeline.js` | after `merged.ps1` and `export-plan.ps1`, before `make-narrative.js`: the release timeline for `timelineRelease` -> `timeline.json` (`node timeline.js --date <planDate> [--now HH:MM]`; `--now` only for a same-day refresh) |
   | `release-runway-merged.ps1` | `merged.ps1` | after the gather: every open card's PRs across repositories → `merged.json`, tier 0 ("code already merged") of the standing order (never use `$pid` as a loop variable — it is reserved). An active PR in any repository makes a card `in flight`, never merged (26 Oct) |
   | `release-runway-diff.js` | `diff.js` | what moved since `prev/`: card states, tasks closed/opened/moved, PRs gone/new/conflicting |
   | `release-runway-actuals.ps1` | `actuals.ps1` | the tester's pace (estimated minutes closed per day) and how many closing comments state actual minutes |
   | `release-runway-dayevents.ps1` | `dayevents.ps1` | one day's events: tasks/cards closed, tasks raised, PRs merged (NCompass + Sync Tool), train merges into 1119/1120 |
   | `release-runway-dayreview.js` | `dayreview.js` | plan vs actual for that day → `dayreview.md` for the report; updates the carry-over counts |
   | `release-runway-steering.json` | `steering.json` | the working pattern and who is dedicated — `build.js` refuses a page that plans anyone on a day off |
   | `release-runway-carryover.json` (after step 1a) | `carryover.json` | items a dedicated person has left on two or more days running — `build.js` adds the blocker reminder |
   | `release-runway.html` (before rebuilding) | `plan-page.html` | the plan under review |
   | newest `release-runway-narrative-*.json` | `plan-narrative.json` | its `needs` say which task each hand-written item was about |
   | `release-runway-get-prs.ps1` | `get-prs.ps1` | active PRs → `pr-detail.json` |
   | `release-runway-join.ps1` | `join.ps1` | joins, diffs against `prev/`, key-card watch list (edit the two id lists for the day) |
   | `release-runway-export.ps1` | `export-plan.ps1` | queues → `plan-data.json` |
   | `release-runway-build.js` | `build.js` | `plan-data.json` + `narrative.json` → `release-runway.html` |
   | `release-runway-patch-ledger.js` | `patch-ledger.js` | adds the PR ledger — run once per build |
   | `release-runway-smoke.js` | `smoke.js` | behavioural check before publishing (with `plan-data.json` beside the page it also checks every ready Merge task is rendered under its developer and no merge-only card is listed as release-notes-only) |
   | `release-runway-notes-test.js` | `notes-test.js` | the plan-notes path against a fake db + user (needs `smoke.js` beside it) |
   | `release-runway-merge-test.js` | `merge-test.js` | test-then-merge: builds a fixture page through `build.js` (needs `build.js`, `smoke.js`, `patch-ledger.js` and the pinned templates beside it) |
   | `release-runway-script.html` / `-style.html` | `runway-script.html` / `runway-style.html` | **pinned** page script and styles |
   | `release-runway-paul.js` | `paul.js` | Paul's lane data → `paul.json`; first write `paul-inbox.json` (`devops-link inbox`), `paul-query.json` (`devops-link query --id <savedQueryId> --fields "..."`, quote the comma list in PowerShell), `paul-questions.json` (the cocoder-questions WIQL) and `dq.json` |
   | `release-runway-paul-help.js` | `paul-help.js` | after a first build: today's Copilot Coding fix comments on the hero's cards → `paul-help.json`; build again |
   | `release-runway-hero.json` | `hero.json` | hero history (who, phrasing, icon per day); save it back after publishing |
   | `runway-icons\*.svg` | (read in place) | the mascots; `build.js` finds them beside itself or in the state folder |
   | `release-runway-snapshot\*` | `prev\*` | the last run's data — the "what changed" baseline |
   | newest `release-runway-narrative-*.json` | `narrative.json` | yesterday's narrative, to rewrite for the day |
   | newest `release-runway-make-narrative-*.js` | `make-narrative.js` | how yesterday's was written: copies surviving items by id (`keep(id, patch)`), mints new ones — edit it for the day rather than hand-editing the JSON |

   The card/task queries (step 2) write `cards-by-version.json`, `open-tasks.json` and `est.json`
   into the same folder. `narrative.json` carries the lanes, the decisions and a `notes` map — one
   line per person for the running-order header, which **replaces** the pinned text, so write one
   for every name each day. **Never take the script or styles from the previous generated page.**
   Until 25 Sep the generator re-patched yesterday's page, the patches were not safe to apply twice,
   and Friday's page went out with no links, no row checkboxes and no tick handlers. To change page
   behaviour, edit the pinned script. After publishing, save the page, `build.js` if changed, the
   day's `narrative.json` (as `release-runway-narrative-<date>.json`) and the data files back to
   `release-runway-snapshot\`.
5. **Publish to the standing URL** with the `url` parameter and a `label` naming the day.
5a. **Put every decision on the Decision Queue too** (Rupert, 27 Oct 2026: runway decisions were missing
   from it). Write `dq-runway-options-<date>.json` in the state folder: one entry per `narrative.decisions`
   item not already settled, `{i, key: "k<MMDD><slug>", opts: [[value, label, what the loop does]]}`, and run
   `node dq-from-runway.js <narrative> <options> "From the Release Runway (<d Mon>)"` there. It skips keys
   already on the page, so a re-run adds only new ones. Then `Artifact read` the Decision Queue
   (`https://claude.ai/artifact/M4kxChd56pwjKZkZ29dgL9`), diff it against the pre-run copy, and republish
   `cocoder-decisions.html` with `url`. Answers come back through the backlog loop, which actions them.
   A decision dropped from the runway because it was answered elsewhere: record a `choice: "session"`
   answer with `actioned` on its card so it leaves the open list.
5b. **Clear yesterday off the Paul Board** (`https://claude.ai/artifact/9SwEqzZ1CxMusGEDxptarn`, 28 Oct 2026). Query
   `cards` for `column == "done"` with `doneAt` before today, and delete them and their `hidden/` docs in one `ArtifactData
   batch`. Leave the working, queued and waiting cards alone.
6. **Report to Rupert**: the two or three lines he asks for (shipped, newly blocked, over
   capacity), then how many cards sit at **awaiting release** per release and who holds them
   (`build.js` prints it as `awaiting release:`), then the day review from step 1a — the
   discrepancies first (merges outside the chain, then per person). List the team's plan notes
   beside the item they are about; never act on a note or a discrepancy yourself.

## Validate before publishing — every time

```
# BEHAVIOUR, not just syntax: runs the page's own script against the page markup and checks every
# card/PR number became a link and every queue row got its own uniquely keyed checkbox.
node smoke.js release-runway.html          # must end SMOKE OK
# (since 26 Oct, release timeline, with timeline.json beside the page: present directly under the masthead and above the
#  who's-in strip and the chips, hero above it; one bar group per scheduled item in each scenario; a release flag with a date;
#  every timeline link a real work-item link; no script, handler or outside reference in its SVG; the scenario switch present.
#  The date line under the title stays at most 60 characters and wraps.)
# (since 20 Oct it also checks: every card/PR number is an <a href target=_blank rel=noopener> in the source,
#  no link inside a <label>, no handler cancels a middle / Ctrl / Cmd / Shift click, and each running order is
#  numbered 1..n over actionable items, with the waiting ones collapsed, unnumbered and naming who)
# (since 20 Oct, hero and Paul: at most one hero line, in the masthead above the chips, two sentences at most; its
#  unblock count is above 0, equals the tasks listed in data-tasks, each an open task of someone else (never Paul's)
#  behind the hero's earlier chain step on its card (open-tasks.json beside the page), and leads by 2 or 25%; it never
#  names Paul, nor anyone off on the plan's day (steering.json beside the page) or without a chip; every <svg> is inline,
#  aria-hidden, with no script, handler or external reference, and the page has exactly one <script>; Paul's chip
#  renders whenever he has a list, and picking it shows his running order)
# (since 22 Oct, who's in and progress: one avatar per dedicated person agreeing with the steering file, hidden
#  "Off today" toggles, Skeleton crew / Gone fishing exactly when due, a five-working-day look-ahead with no page
#  toggles in it; one bar per release row whose segments add up to its cards and match its "% closed (N of M)")
# the plan-notes path, against a fake db + user: render, save to own document, remove
node notes-test.js release-runway.html     # must end NOTES OK (also: an "Off today" toggle greys the avatar, names what is on hold, writes and deletes)
# test then merge: a fixture page renders a ready Merge task under its developer (tagged and noted when
# SchemaChange), and build.js refuses a merge-only card listed as release-notes-only
node merge-test.js                         # must end MERGE OK (also, since 26 Oct: a one-item timeline fixture under the
                                           # masthead with its bar, flag and chip, and an empty release shown as one line) (also: the waiting split, intro refusals, real links, and a
                                           # hero fixture: chain counts, the 2-or-25% lead, own / Paul's / release-note
                                           # tasks excluded, a big queue alone never a hero, phrasing rotation, Paul's chip;
                                           # progress bars, page toggles, skeleton crew and gone fishing)
node ~\.claude\ncompass-backlog\baw-status-test.js   # must end BAW OK (stage() through a fixture build)
# JS parses (necessary, not sufficient: a gutted script parses fine)
sed -n '/^<script>/,/^<\/script>/p' release-runway.html | sed '1d;$d' > _c.js && node --check _c.js && rm _c.js
# no duplicate checkbox ids (they break the shared tick state)
grep -o 'type="checkbox" id="[^"]*"' release-runway.html | sort | uniq -d
# every filter chip has items, and every person's seq is contiguous from 1
grep -o 'data-who="[A-Za-z]*" data-seq="[0-9]*"' release-runway.html | sort
# no stale weekday labels
grep -n 'Monday\|Tuesday\|Wednesday\|Thursday\|Friday' release-runway.html
```

A duplicate checkbox id silently merges two items' tick state — the page looks fine and misreports
progress, so this check is not optional.

## Shared tick state

The page declares `capabilities: {db: {rules: [{path: "notes", read: "view", write: "admin"},
{path: "notes/{self}", write: "interact"}]}, user: {scopes: ["profile"]}}` — omit `capabilities` on a
normal republish so the stored declaration (rules included) carries forward. Ticks are shared:
everyone who opens it sees them, with a name and timestamp. **Item ids are the database keys**, so
keep an id stable when an item survives to the next day, and mint a fresh one when the work
genuinely changes — reusing an id inherits yesterday's tick (the 30 Sep EWS item kept its id and
showed Rupert's Tuesday tick although its work had grown).

**Plan notes** (since 30 Sep): every item has an "Add a note" control. A viewer's notes live in ONE
document, `notes/<their id>` (`n: {noteId: {item, who, plan, at, text}}`), which the rules let only
that viewer (and editors) write, so an author cannot be forged. The page shows a note on its item
only for the plan it was written against — `build.js` stamps `var PLAN` from `narrative.planDate`
and refuses to build without it — and lists this plan's notes in "Notes on the plan" (Rupert's
block). Notes older than three weeks drop out when their author next writes.

On a rebuild, carry forward nothing else: the previous day's ticks against items that no longer
exist are harmless and ignored.

## What NOT to do

- **Do not write to Azure DevOps.** No state changes, no tags, no reassignments. The page reports;
  the lead decides. If the run reveals something that needs a task raised, say so and ask. The single
  write is the build phase's ORDER step (Backlog Priority on open cards and tasks, card 25144, 1 Dec 2026).
- **Do not resolve the lead's decisions.** Where two readings of priority are defensible, put it in
  the decisions section with the trade-off, and pick the safer default in the meantime, saying which.
- **Do not silently drop work that does not fit.** When someone is over capacity, keep every item on
  the page, mark what is at risk, and name what you would slip. Scaling the day down is the lead's
  call.
- **Do not publish a new artifact.** Always the standing URL.
- **Do not attribute an ordering to the lead on the page** ("Rupert's call", "Rupert's four", "your
  call"). Say it is flagged, with its reason — on 29 Sep, "flagged to prioritise the BAW and EWS
  releases". His own tasks and pending decisions still carry his name.

## BAW Development Status — the customer-facing companion page

A second, separate artifact for the customer (BAW), rebuilt from the same DevOps data: every PBI
and Bug in Shared Query `b7ac99e6-ddd5-4212-b6d8-b26d76be1a9a`, with a one-sentence plain-language
summary and a stage (Not started / In review / Coding / Testing / Finalising / Docs / Done, plus On hold;
renamed 27 Oct 2026) derived from the card's child tasks. Rupert asked for it on 2 Oct 2026 and for
it to refresh **every weekday at 08:00, 12:00 and 15:00** as part of this skill.

**Standing artifact:** `https://claude.ai/artifact/KbtrzFE418nyGDHCsLpsr7` — always republish with
`url`, never a new artifact. The customer may be given this link, so nothing internal goes on it.

**Run it (a) at the end of every full runway run and (b) on its own when invoked as
`/release-runway baw`** — the BAW-only mode rebuilds nothing else: no day review, no plan, no
narrative, no runway publish. Toolchain in the state folder (`~\.claude\ncompass-backlog\`):

```
baw-status-gather.ps1          # saved query + every child task of its cards -> baw-cards.json, baw-tasks.json
node baw-status-build.js       # -> baw-status.html; exit 2 lists cards with no summary
```

Then publish `baw-status.html` to the standing URL with a `label` of the date and time. Run it in
place (the scripts write next to themselves); nothing needs copying to scratch.

- **Exit 2 = new cards.** Read each listed card (`devops-link get <id>`), write a one-sentence
  customer-facing summary into `baw-status-summaries.json` (keyed by id; `_titles` overrides a title
  that needs cleaning), rebuild, and only then publish. Never publish a page with "Summary to
  follow" on it if the summary can be written in the run. Summaries are for the customer: what
  changes for them, in their words — no staff names, server/database names, file or routine names,
  PR numbers, "do not start" notes, or commentary from the card.
- **The stage comes from the tasks, not the card state** (`stage()` in `build.js`): a Done card is
  Done; an open Coding or Code Review task is Coding; otherwise an open Test task is Testing; otherwise
  an open Merge task is **Finalising** (tested, the pull request not yet completed — since 5 Oct); only
  docs / release-notes tasks left is Docs; only Queries/Spec Review open and nothing ever coded is
  In review. `baw-status-test.js` proves the order through a fixture build. Childless cards fall back to their state (Queries → In review, In Progress →
  Coding, New / Queued for Sprint / Approved → Not started). The page's legend explains every label,
  in customer words: when a label or stage changes, change the legend and the test with it (27 Oct 2026:
  a rename left the legend on the old names and the test failing). A Coding Version of
  `DO NOT START` is On hold whatever else is true. A Coding Version of
  `Next Release After Tested OK` is grouped as **Next release** — after the numbered releases,
  before Unscheduled — never printed raw as a heading. If a task title does not match a kind, add it to `kind()` rather than
  special-casing the card.
- **Report to Rupert in one line**: item count by stage, and which cards appeared or left the query
  since the last run (diff the ids in `baw-cards.json` against the previous build's `ITEMS`).
  Never write to the cards.
- The in-session cron that fires the three refreshes is session-only and expires after seven days
  (see "When the refresh runs late"): end a BAW run with `CronList` and say if the weekday jobs are
  gone, so Rupert can re-arm them.

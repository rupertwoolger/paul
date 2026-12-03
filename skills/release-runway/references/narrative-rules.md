# Release Runway - what the narrative must get right

Read this before writing `overlay.json`. `build.js` and `smoke.js` enforce the page mechanics (links, checkboxes, order
of sections, hero, timeline, who's in, progress bars); these are the judgements they cannot make. The history and the
reason behind each rule are in `background.md` - never needed for a normal run.

## The page, in order
1. Masthead: `Last updated` (stamped by build.js), title, `mastDate` (at most 60 characters; who is in, and "refresh ran
   late" when it did), the schema branch (from plan-data), the **thesis lead**, the hero line (computed - never write one),
   Paul's catching-up line (computed). Then the release timeline and the who's-in strip (computed).
2. Name chips and each person's numbered running order - **only what they can progress now**. Anything gated on someone
   else goes under "Waiting on others": `waitRows: {card: {on, why}}` for a queue row, `waitsOn: {on, why}` for a whole
   item, `readyRows: {card: reason}` for a gated row they can still do meanwhile. A hold naming a card no longer in the
   list refuses the build.
3. Priority lanes (P0 called-out cards and the train; one lane per live release, oldest first; Next release; P4 PRs).
4. Background (collapsed): decisions for Rupert first, then notes on the plan, tiles, release standing, steering, ledger.

## Words
- **Thesis lead**: one or two plain sentences naming the real constraint, as who needs to do what and why ("Neil's six
  reviews come first today; David's next tests wait on them"). Never shorthand ("Today is Neil's day"). Under 400
  characters. `thesis` opens with a bold headline sentence.
- **Intros** (lane title and `sub`, a person's `notes` line, the `what`/`why` of an item that introduces a list): one short
  plain sentence, no card numbers, under 25 words (a title under 18). Work items go in lists instead: `lane.subList`,
  `item.points`, or `item.rowNotes: {card: clause}`. A single-card item's own `what` still names its card.
- **A `notes` line for every name in `people`, every day** (it replaces the pinned text).
- **Never a count where a list belongs**: expand every queue into its rows (`queueFrom`), each with its reason.
- **UK local time** everywhere; DevOps times are UTC (add an hour in summer).
- Paul is "Paul" on the page; never name the model behind him. "Copilot Coding" appears only as DevOps data.
- Never attribute an ordering to the lead ("Rupert's call"); say it is flagged, with its reason. His own tasks and pending
  decisions still carry his name.

## Order (held in Azure DevOps since card 25144; the narrative does not reorder)
Once the seed has run (the build prints `work order (card 25144): running orders follow Backlog Priority`), each person's
running order is their open tasks in Backlog Priority order, kept by step 6's ORDER step. The narrative no longer sets
anyone's order: lane placement, `only` lists and the order of items are ignored for it. Write lanes for grouping, notes,
reasons and waits; never to re-rank. The bands (tier 0 Rupert's instructions; 1 Sprint, a card tagged `Sprint` at any
stage; 2 committed to a release, lowest first; 3 Charge accepted; 4 Service Job; 5 the rest; Priority inside each; first in,
first out inside a band) are background.md's.
- To put a card first, that is an instruction from Rupert: put it in the P0 lane or start the item "Called out:", or add a
  steering decision with an ordered `topCards` list. When the instruction lapses the card goes back to the end of its band.
- Never re-rank by SchemaChange, shortest test or dependency chain; a blocked card stays where it is, and its waiting rows
  say what it waits on.
- Before the seed, the page orders as it did: export's `rank`, with overrides stated on the item.

## Steering
Apply every `standing` decision; `day-specific` / `dated-deferral` only while unexpired - when one lapses, drop it with a
line in the steering section and mark it (`node release-runway-steer.js lapse <n>`). A decision new data contradicts is
**flagged, not overridden**: put it in the decisions. New decisions Rupert settles go in with `steer.js add`. A card held
out of a release goes in a dated decision as `heldCards` (+ `heldWhy`); hold the person's rows too (`waitsOn`/`waitRows`).

## Test, then merge
- A review finishing is not a merge: the reviewer moves the Test task on; the tester's pass readies the card's Merge task;
  the developer completes the PR. Write "its Merge task comes back to Joe after David's test", never "Joe merges it after
  the review".
- An open Merge task means the code is not on the release branch: the card is awaiting release, never release-notes-only.
- A Merge task in To Do is on nobody's list. A Ready merge whose review or test is still open is NOT YET.
- A `Next Release After Tested OK` card's Merge row is a decision too: choose the release, retarget the PR if needed, set
  the Coding Version - never size it as minutes alone.
- SchemaChange: a tester's row says *upgrade the test database first*; a Merge row says *confirm the migration step is on
  the branch being merged into*. A schema step can be on a branch without its feature code - say so.

## Who and when
- Plan nobody on a day they do not work (schedule, exceptions, the page's Off-today toggles); nothing on anyone else's
  list may wait on them that day. Say who is not in.
- `Ready to Start` is not unblocked: before putting a test first, check the card's other open tasks; never make item 1
  depend on someone who starts at the same time or later. A test waiting on a review starts at the review's finish.
- The tester gets one running order with no day labels, sized by the measured pace (digest TESTER PACE). While few closing
  comments state actual minutes, say so on his running order.
- Group Test tasks by assignee before calling anyone the bottleneck - support staff hold many.
- "Chris" is two people: Chris Weeks (chip `Chris`) and Christopher Li (chip `Christopher`); resolve from the board.
- Support testers' queues include Next-release cards.
- Only the dedicated four are judged against the plan; for everyone else list what is needed.
- When someone is over capacity keep every item, mark what is at risk and name what you would slip - scaling the day down
  is the lead's call.

## Facts before claims
- **Every hand-written item carries `needs`** (`"card|Kind|Assignee"` must be open, `"!card|Kind"` / `"!card"` must not);
  the digest lists yesterday's failures - drop or rewrite each one. A card in the Queries state is not proof of an open
  question.
- "In the release" means merged (a completed PR into the release branch), not that the card looks finished. A completed
  PR means the build exists. Check the repository before saying a card has no PR: NCM, WaS and Sync Tool cards link PRs
  in other repositories - write a Sync Tool PR as `<span class='id pr st'>N</span>`, a WaS PR as
  `<span class='id pr was'>N</span>`.
- Flag PRs with conflicts on their rows; chained PRs are reviewed bottom-up.
- Release notes are usually the lead's queue and the biggest closure lever: list the release-notes-only cards one by one
  (most are drafted - accept and close).
- A hard external date is a decision, not a reorder: put it first in the decisions with the date arithmetic.

## Decisions for Rupert
Only genuine forks, each with the trade-off stated. Never resolve one by picking; take the safer default meanwhile and
say which. Each new one also goes to the Decision Queue: one entry in `dq-options.json`
(`[{i: <1-based decision index>, key: "k<MMDD><slug>", opts: [[value, label, what the loop does]], rec?: value}]`).
A decision answered elsewhere and dropped from the runway: say so in the report.

## Ids and ticks
Item ids are the page database keys: keep an id when the item survives; mint a fresh one (new suffix) when the work
genuinely changes, or it inherits yesterday's tick. Ticks and notes never decide what was done - the board does.

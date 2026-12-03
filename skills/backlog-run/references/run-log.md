# The run log - the page Rupert reads instead of the session history

**Artifact:** `config.runLog.artifactUrl` in `~\.claude\ncompass-backlog\config.json` (the "Cocoder Run Log"
page; source `run-log.html` in the same folder). It is a static page over the artifact database: the loop
never republishes it, it only writes rows.

Its intro links out to the Decision Queue and to the Release Runway
(`https://claude.ai/code/artifact/28dd2726-cbe0-4ed2-b3bc-721673c833f7`, Rupert, 14 Oct). Keep both links if
the page is ever rebuilt. The runway does not link back, by design.

Two collections:

| Collection / doc | Written by | One doc per |
|---|---|---|
| `entries` | **the loop only** | card outcome (a card worked twice in a day has two entries) |
| `reviews` | **Rupert only**, from the page's "Reviewed" buttons | entry he has looked at (`{reviewedAt}`) |
| `status/queue` | **the loop only**, rewritten every queue tick | the "Up next" strip: what is ready for upcoming ticks (below) |

Never write, read for decisions, or delete anything in `reviews`; never update or delete an `entries` doc
once written - a correction is a new `note` entry naming the one it corrects. That split is what lets him
tick entries off knowing a later tick cannot un-tick them.

## When to write one

**Every exit from a card is an entry**, written at the same moment as the step 7 chat line and carrying
the same facts: steps 3b/3c/3d skips and spec rounds, step 5 deliveries, 5c/5d parks, step 6 degrades,
every inbox item (2a) and every pull request round (2c), and the already-fixed hit of 3c. Also one entry
for anything the loop did that was *not* a card but Rupert would otherwise have to scroll back for: a
Decision Queue answer actioned (`decision`), a release branch cut, a done-check that moved cards, a budget
pause or an infrastructure failure (`note` / `error`). A quiet tick writes nothing.

Write it **before** the chat report, so a crash between the two loses the cheaper telling.

## The write

Load the tool once per session (`ToolSearch` `select:ArtifactData`), then:

```
ArtifactData action=set  url=<config.runLog.artifactUrl>  collection=entries  doc_id=<yyyyMMdd-HHmm>-<cardId>
  data={ ...fields below... }
```

`doc_id` is local time + the card id (`20261009-1705-19014`); a non-card entry uses a slug instead of the
id (`20261009-0950-merge-22204`). No `if_version` - every entry is a new document; if the id collides
(two outcomes for one card in the same minute) add `-2`. Several entries from one tick go in one `batch`.
A refused or failed write is logged to `items\<id>.md` and the tick carries on - the page is a
convenience, never a gate.

## Fields

| Field | Required | What |
|---|---|---|
| `at` | yes | ISO timestamp with offset, the moment of the outcome |
| `kind` | yes | `delivered` (new draft PR) · `fix-round` (send-back worked, same PR) · `pr-comments` (2c round) · `inbox` (2a item that produced no PR: an answer, a brief, a KB check) · `spec` (3d) · `kb` (3e documentation card, pages written) · `questions` (parked on `cocoder-questions`) · `other-dev` (retagged `cocoder-other-dev`) · `already-fixed` (3c hit) · `skipped` (billing, wrong repo, unsure route, missing branch, awaiting answer, token load) · `parked` (5d merge-schema, awaiting spec approval) · `decision` (Decision Queue answer actioned) · `error` (loop's own failure, infrastructure exit 1) · `note` (anything else) |
| `cardId`, `cardTitle`, `cardUrl` | for a card | the ADO work item (`https://findesolutions.visualstudio.com/NCompass%20Advanced%20Retail/_workitems/edit/<id>`) |
| `repo` | for a card | `NC`, `ST`, `NCM`, `WaS`, `API`, `TQ` - the PR title's tag |
| `outcome` | yes | **the step 7 chat line**: one or two sentences, what happened and where it went. Links allowed as bare URLs. |
| `summary` | deliveries, fix rounds, spec rounds, questions, other-dev | the account Rupert used to scroll back for: the subagent's returned summary trimmed to what was built, what was verified, judgement calls, what was not done; for `questions` the questions asked; for `other-dev` why. Markdown: paragraphs, `- ` bullets, `###` headings, backticks. Under ~3,000 characters - the Coding Notes hold the rest. |
| `internalReleaseNotes`, `testingNotes` | deliveries | the two note drafts as applied, verbatim (they are short by contract) |
| `prUrl`, `prId`, `branch`, `target` | when a PR exists | the PR, its source branch and the branch it targets |
| `handedTo` | when a task was raised for a person | `"Ian (Code Review 22266)"`, `"Neil (Queries 22301)"` - who is now holding it |
| `tier`, `tokens` | when a subagent ran | `opus` / `fable`, total `subagent_tokens` for the entry |
| `flags` | optional | short strings Rupert should see at a glance: `SchemaChange`, `Draft Release Notes skipped`, `No reviewer on card`, `Release branch cut`, `Screenshot check impossible` |

## The queue strip - `status/queue`

Rupert asked for "a short list of these are still in the queue, ready for upcoming ticks" (2026-10-10).
It is one document the loop **replaces on every queue tick** once step 3 has ordered the candidates
(a single-card run never writes it): `get` it for its `version`, then `set` with `if_version`; on a
version conflict re-read and set again, never skip. He does not tick it off - it is the loop's picture of
the queue, so it must be truthful at the end of each tick: a card just picked is no longer `ready`.

| Field | What |
|---|---|
| `updatedAt` | ISO, the tick's time |
| `ready` | the pick order from step 3, **every ready card, no cap** (Rupert, 2026-10-10: "I want it to show all"), each `{cardId, title, cardUrl, tier, codingVersion, tokenLoad, why}` - `why` only when it is not the plain order (`"cocoder-priority"`, `"answered"`, `"cluster with #x"`, `"held: token load 1200k"`) |
| `readyTotal` | the count of `ready` (kept for the page; equals its length) |
| `untriaged` | **every** card in the saved query with no `cocoder-*` tag, `{cardId, title, cardUrl, codingVersion, assignedTo}` - the auto-triage batch picks from these |
| `waiting` | `{inProgress: [{cardId, title}], questions, review, otherDev}` - counts from the reconcile, `inProgress` being the card(s) tagged `cocoder-in-progress` right now |
| `paused` | `null`, or `{until, reason}` when step 1 has paused the loop |
| `nextWakeAt` | ISO of the wakeup step 7 scheduled, when in `/loop` |
| `note` | one line shown when `ready` is empty: why nothing is ready (`"Queue empty - 2 cards parked on answers, 1 untriaged"`) |

Nothing from the card's own description goes in - he can open the card. Nothing he already answered goes
in as a question. Write the outcome in plain words a reader who did not watch the tick understands:
"Delivered to Ian for review" beats "cocoder-review".

## The Cocoder Now page - `status/now` (Joe's view, 21 Oct 2026)

A second page, `https://claude.ai/artifact/NpcAiTaanPqurH1zw8b5PW`, shows Joe what the loop is working on. Its
one document `status/now` is written **in the same step as `status/queue`, on every tick, quiet ticks included**
(a quiet tick updates only `updatedAt`). The page says "loop not seen recently" after 90 minutes, so a skipped
write reads as a dead loop. It went unwritten for 4.5 hours on 27 Oct, because this rule lived only in memory.

`ArtifactData update`, pinned with `if_version`, with these fields:
- `updatedAt`: taken from the clock, never guessed.
- `working: [{cardId, title, kind, startedAt, detail}]`: set when a build agent starts, cleared when it hands back.
- `queue: [{cardId, title}]`: the pick order.
- `held: [{cardId, title, waitingFor}]`: update the entries that changed. An `update` **replaces the whole array**,
  so send the full list, never only the changed rows.
- `note`: one plain line.

## The Paul Board - Rupert's draft kanban (28 Oct 2026)

`https://claude.ai/artifact/9SwEqzZ1CxMusGEDxptarn`. Rupert asked on 28 Oct for it to be updated **every time a
card is worked**: when the work starts, when it is handed back, and when it moves on. Write it directly with
`ArtifactData batch` in the same step as the Run Log entry. Never use a subagent for this: one small write costs far
less than starting an agent.
- When work starts, set or update `cards/c<cardId>` to `column: "working"`, with `{cardId, title, kind, detail,
  startedAt, updatedAt}`.
- At hand-back, move `cards/c<cardId>` to `waiting` with `waitingOn` (who has it next, and which task). Also add a done
  card `cards/d<taskId or slug>`, with `{cardId, column: "done", doneAt, title}`, saying what was finished.
- A card that is ready but held goes in `queued`, with `detail` saying why.
- Every write also touches `meta/board.updatedAt`. Pin each update with `if_version`.
- The page shows only today's done cards. The 18:03 evening run deletes done cards older than today, and their
  `hidden/` docs, in one batch.

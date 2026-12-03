---
name: cocoder-kanban-board
description: "Prototype kanban for Rupert's review (28 Oct 2026): https://claude.ai/artifact/9SwEqzZ1CxMusGEDxptarn - db cards/meta/hidden; one cheap ArtifactData write per card change; external viewers read-only"
metadata:
  node_type: memory
  type: project
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-10-30T10:35:00.149Z
---

Rupert asked for this on 28 Oct 2026. It is a kanban board of Cocoder's work, with four columns:
- Working now
- Queued
- Waiting on others
- Done today

It is a separate prototype that he is reviewing. It does not replace the [[cocoder-now-page]], which stays as it is.

**Page:** https://claude.ai/artifact/9SwEqzZ1CxMusGEDxptarn. It is static: never republish it to change the data.

**Capabilities:** `db` with the rule `{path:"", read:"view", write:"admin"}`, and nothing else.
- Viewers can only read. Rupert will share it with people outside the organisation: invite them by email at Viewer level. A signed-out public-link visitor sees an empty board.
- The Hide, Unhide and "Show hidden" controls appear only to editors, via `claude.use("user").canEdit()`.

**Data:**
- `cards/<key>`: `{cardId, title, column: working|queued|waiting|done, detail, waitingOn, kind, startedAt, updatedAt, doneAt, prUrl, order}`.
- `meta/board`: `{updatedAt, note}`.
- `hidden/<key>`: written by Rupert from the page.

**How to update:**
- Add a card: `set`.
- Move a card or mark it done: `update` with `if_version`. Marking done also sets `doneAt`.
- Touch `meta/board` on every tick.
- At the end of the day, query the done cards and delete them, with their `hidden` docs, in one batch. The page already shows only today's done cards.

**Live since 28 Oct 15:45 (Rupert):** update it every time a card is worked. Write it directly, not through a subagent; the procedure is in backlog-run `references/run-log.md`, "The Paul Board". Rupert suggested a Sonnet agent; I advised direct writes, because one batch call is far cheaper than an agent.

**30 Oct 2026 (Rupert, again):** update the board on every loop tick where anything changes, not only when a card is coded. That includes proposals, investigations, questions waiting on him and decisions he answers: each gets a card (`p<Slug>` keys for work with no DevOps card, `cardId: 0`). Touch `meta/board` with the real Get-Date time every tick. On 30 Oct it was found stamped 11:05 at 10:31; never write a guessed time.

**Why:** Rupert wants it cheap to run: no agent and no republish for each update.

**Not yet verified:** the page script has not been run in a browser, and Hide has not been tested.

Related: [[cocoder-run-log-artifact]], [[run-log-status-every-tick]].

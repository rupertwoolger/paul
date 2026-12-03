---
name: backlog-wiql-is-user-steering
description: "The backlog saved query's WIQL is the user's steering lever - report scope changes, never work around them"
metadata: 
  node_type: memory
  type: feedback
  originSessionId: f9c43bbf-d051-4086-b395-23064ddabbf2
  modified: 2026-09-02T11:43:57.950Z
---

The user deliberately edits the WIQL of the `/backlog-triage` / `/backlog-run` saved query
(`savedQueryId` in `~\.claude\ncompass-backlog\config.json`) to point the automation at whatever
they want focused on next. **Report the change and work within it. Never route around it.**

**Why:** it is their only lever for steering an unattended loop between sessions. A run that
"helpfully" widens the net — querying the raw tag population, triaging cards the query excluded,
or treating a narrowed scope as a broken query to fix — silently overrides a decision they made
on purpose, and spends budget on work they deliberately deferred.

**How to apply:**
- A sharp drop in row count is a scope change until proven otherwise, not an exhausted backlog.
  Fetch the definition before concluding anything:
  `_apis/wit/queries/<id>?$expand=wiql` (REST, PAT as Basic `:$pat`).
- Say what the scope now is in the run report, and report `eligibleRemaining` against *that*
  scope, so an empty queue never reads as a finished backlog.
- A broader cross-check query is fine as a *diagnostic* — to confirm an empty queue is real — but
  nothing outside the query's scope gets tagged, commented on, or built.
- Confirmed 2026-09-02, after batch 17 found the query narrowed to `CONTAINS 'BAW'` the previous
  day. Related: [[ncompass-backlog-queue]].

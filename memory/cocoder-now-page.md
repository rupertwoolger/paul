---
name: cocoder-now-page
description: "RETIRED 9 Dec 2026 - Joe's Cocoder Now page now only links to the DEV Status dashboard; never write status/now (see paul-status-dashboard)"
metadata:
  node_type: memory
  type: project
  originSessionId: b18fa1fe-1050-432d-b922-297b83364fd3
  modified: 2026-12-09T17:37:45.546Z
---

Joe asked (21 Oct 2026) for a simple page showing what the loop is working on, when it started or last refreshed, and which card numbers are still in its queue. It must stay cheap to maintain.

**Page:** https://claude.ai/artifact/NpcAiTaanPqurH1zw8b5PW. The source is `~\.claude\ncompass-backlog\cocoder-now.html`; it is static, so never republish it just to change data. Capabilities: `db` only. Rupert shares it with Joe (and anyone else) at Viewer level.

**Data:** one doc, `status/now`. Write it with ArtifactData `update` and `if_version`, as part of the same tick that writes the Run Log's `status/queue`. Fields:
- `updatedAt`: from Get-Date, never guessed. The page shows "loop not seen recently" after 90 minutes.
- `working: [{cardId, title, kind, startedAt, detail}]`. `kind` is e.g. "fix round", "new build", "inbox brief".
- `queue: [{cardId, title}]`, in pick order.
- `held: [{cardId, title, waitingFor}]`.
- `note`: one plain line.

Set `working` when a build agent starts, and clear it when the agent hands back. A quiet tick only updates `updatedAt`.

**DevOps query:** "Cocoder - now", in Rupert's My Queries, id 6be37230-92da-4b50-8414-9f86eb7aa8cb. It was created through Rupert's az login with his OK, and he will move it to Shared Queries. It lists:
- cards tagged `cocoder-in-progress`;
- Tasks on Copilot Coding in Ready to Start or In Progress;
- CopilotAuto PBIs and Bugs with a ready tag, not tagged `cocoder-review`, at P1-3 or tagged BAW, and not In Progress.

It cannot see Billing holds or the saved query's open-child-task rule, so it can list a card the loop skips (1469 on 21 Oct).

Related: [[run-log-status-every-tick]], [[cocoder-run-log-artifact]].

**27 Oct 2026:** the page went 4.5 hours without an update, and Rupert asked for it to be fixed. The rule existed only here, in memory, so a new session never saw it. It is now in the backlog-run skill: SKILL.md step 3 and references/run-log.md. Write `status/now` with `status/queue` on every tick. `held` is replaced whole on update, so always send the full list.

**RETIRED 9 Dec 2026.** After the fifth stale spell the page was replaced by the DEV Status dashboard block, which a scheduled task writes from hooks and DevOps with no session involved. The page now only links there. Never write `status/now`. See [[paul-status-dashboard]].

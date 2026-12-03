---
name: holds-and-answered-checks
description: "Card holds live in holds.json (holds.js add/remove/list) and the tick prints UNHELD/ANSWERED - never hold a card as free text (24173 sat 14 days, 30 Nov 2026)"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-11-30T11:56:26.408Z
---

Never record a hold as text on a status page. Use `node ~/.claude/ncompass-backlog/holds.js add <card> <blocker,...> "<why>"` - blockers are a work item id, `pr:<id>`, or `merged:<card>[@<pr>,...]` (card Done, or every PR into a release branch completed). Remove with `holds.js remove <card>` once acted on.

The tick prints `UNHELD <card> ...` when every blocker has cleared, and `ANSWERED <card> ...` when a cocoder-questions card has no open Queries/Spec Review/Sign-off task (cards in state Queries print as ANSWERED-QSTATE, report only; cards with an open "Resume - " task on the bot are skipped). On UNHELD: start the card or put a "Resume - <title>" task (Ready to Start, Copilot Coding) in the inbox, then remove the hold. On ANSWERED: create the Resume task. Tick grep: `grep -E '^INBOX|^PRINBOX|^QUERY|^QMOVED|^MSDONE|^CVSET|^DONE|^KB|^UNHELD|^ANSWERED'`. The full tick takes ~4.5 min - run it with `timeout 400` and a 420000 ms tool timeout.

**Why:** 24173's blocker (Spec Review 24174) closed on 16 Nov but the hold lived only as text, so it waited 14 days; seven cards parked on cocoder-questions had no open question left (Rupert, 30 Nov 2026).

**How to apply:** every hold goes through holds.js; act on UNHELD/ANSWERED lines in the same tick. Related: [[backlog-run-drain-before-wait]], [[watcher-rearm-after-every-wake]].

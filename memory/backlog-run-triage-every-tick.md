---
name: backlog-run-triage-every-tick
description: "A backlog-run tick must re-run the saved query and triage new untriaged cards, not just poll the inbox — the cached query file goes stale and new cards stay invisible"
metadata: 
  node_type: memory
  type: feedback
  originSessionId: 461d7143-c3ad-4aba-9386-2640c0447d5f
  modified: 2026-09-15T23:05:33.185Z
---

**Every `/backlog-run` tick must check for untriaged cards, by re-running the saved query — not only when the ready queue is empty.** Rupert asked for this on 2026-09-15 after card 20570 sat unpicked.

**Why:** the skill only auto-triages when the ready queue is empty *and* untriaged cards exist. On 15 Sep the queue was empty all afternoon and no triage fired, because the check was made against the **stale `query-latest.json`** cached at 11:27, which held 4 rows — all already tagged. Re-running the saved query that evening returned **12 rows, 8 of them untriaged**, including 20570. The loop had polled `devops-link inbox` and a direct `cocoder-ready` tag WIQL every few minutes for hours, and neither of those sees an untriaged card.

A card with `CopilotAuto` but no `cocoder-*` tag is invisible to **both** channels: not in the ready queue (no `cocoder-ready-*`), and not in the inbox (no child Task assigned to the bot). `CopilotAuto` marks a candidate; **triage is what converts it into a queue claim**.

**How to apply:** on each tick, re-run the saved query to `query-latest.json` (`devops-link query --id <savedQueryId> --fields "Custom.CodingVersion"` — the flag is `--id`, not `--saved`) and count rows carrying no `cocoder-*` tag. If any, run a triage batch before picking new work. Cheap: one query call per tick. Never judge "are there untriaged cards" from the cached file.

Related: [[ncompass-backlog-queue]], [[cocoder-work-arrives-as-tasks]], [[backlog-wiql-is-user-steering]]

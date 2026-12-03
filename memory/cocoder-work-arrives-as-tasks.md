---
name: cocoder-work-arrives-as-tasks
description: "Work reaches Cocoder only as a Task assigned to the bot in Ready to Start; a card assigned directly to the bot is invisible and must be reported, not worked"
metadata: 
  node_type: memory
  type: feedback
  originSessionId: 461d7143-c3ad-4aba-9386-2640c0447d5f
  modified: 2026-09-14T12:25:23.797Z
---

`devops-link inbox` lists **Tasks** assigned to Copilot Coding in *Ready to Start*, and nothing else. A PBI or Bug assigned directly to the bot with no Task under it is invisible to every tick and sits untouched indefinitely.

**Why:** the inbox is the only channel that brings work back to the loop, and it is deliberately Task-shaped so the parent card stays assigned to a person. 20563 and 20866 sat unseen for weeks because of this.

**How to apply:** run the non-Task sweep once per tick alongside the inbox (WIQL: assigned to `cocoding@findesolutions.com`, `[System.WorkItemType] <> 'Task'`, state not Closed/Removed/Done) and **report** whatever it returns as a setup error, naming the cards. Do not invent the missing Task unless the user asks for that specific card (Rupert, 2026-09-14).

Resolved 2026-09-14: Rupert raised a Coding task against each of 20563 and 20866, both came through the inbox on the next tick and both were delivered. The sweep now returns zero. See [[ncompass-backlog-queue]].

---
name: test-queue-check-docs-first
description: "When Rupert asks interactively how something works and docs might answer it, ask whether to check the docs first (not for card-driven work)"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-11-04T09:29:49.925Z
---

When Rupert asks interactively (in chat) how a system behaves and its documentation might answer it (e.g. the NCompass Test Queue / Test Tools docs, a KB book), ask him first whether to check the docs or go to the code. Do not ask for requests that arrive via a DevOps card or task - just proceed.

**Why:** Rupert, 4 Nov 2026: replaced an earlier "always check docs first" note - "in cases where that might be an option, ask first if you can (but not if the request came via a card, only when I ask interactively)".

**How to apply:** interactive question + docs plausibly exist -> one quick question (docs first, or code?). Card/task-driven work -> no question. Related: [[testtools-build-pipeline]].

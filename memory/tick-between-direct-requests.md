---
name: tick-between-direct-requests
description: "Direct requests from Rupert must not starve the backlog loop - run a full tick after each one; the watcher never re-wakes for a card it has already seen (2 Dec 2026, Dan's 25320/25322 missed)"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-12-02T22:01:47.625Z
---

On 2 Dec 2026 no full backlog tick ran from 16:57 to 22:00. The session spent the evening on Rupert's direct requests (Test Tools merges, 25306, 25286, 25338, KB, BAW, Release Runway). Dan's 25320 and 25322 sat untriaged for 5-6 hours. Five testers' questions, Joe's 22548 hand-back and 22 changed cards also waited, and the Run Log/Now status was 32 hours stale. Rupert asked "Any others stuck waiting in a similar way?", then "sort out the backlog and get it ticking again".

**Why:** the watcher acks everything the last tick saw, so a card already in the 16:53 query never woke the session again. Noting cards as "waiting for triage" in a summary is not acting on them.

**How to apply:** after finishing any direct request, and at least hourly while agents build, run `tick.ps1` and act on its lines: INBOX, QMOVED, WATCH READY, untagged triage, status stamp. Do not just re-arm the watcher. Delegate the catch-up to one agent when the main session is busy. If tick.ps1 prints QUERY-LANE DOWN, tell Rupert at once. Related: [[backlog-run-triage-every-tick]], [[backlog-run-drain-before-wait]], [[watcher-rearm-after-every-wake]], [[run-log-status-every-tick]].

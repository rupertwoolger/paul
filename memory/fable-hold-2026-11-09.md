---
name: fable-hold-2026-11-09
description: Fable hold - Opus for every agent; a fable-tier card waits or runs on Opus only with Rupert's OK. Current hold runs to Mon 23 Nov 2026 15:00 (first hold 4-9 Nov)
metadata:
  node_type: memory
  type: project
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-11-19T09:24:03.845Z
---

**Current (19 Nov):** a second hold runs to **Mon 23 Nov 2026 15:00**; same rules as below. `backlog.json` `fableHold.until` still shows the first hold (9 Nov) - trust this line. 20640 waits on DQ k1119centre20640.

On Wed 4 Nov 2026 at 16:24 Rupert showed usage at **Fable 94%** of the weekly limit, and all models at 66%. Both reset on **Mon 9 Nov 2026 at 15:00**. The app warned that at this pace usage would run out the next evening.

**Why:** Fable was used heavily for orchestrating fix rounds that day: 22452, 20623, 19304, 23581 and the 18296 merge check. The rest of the week's work needs headroom.

**How to apply:**
- Until Mon 9 Nov 15:00, spawn every subagent with `model: "opus"`, never Fable, including the cards tagged `cocoder-ready-fable`.
- A Fable-tier card either waits or runs on Opus with Rupert's OK.
- Keep agents lean: no broad sweeps, and send small fixes back to the agent that did the work instead of starting a fresh one.
- `backlog.json` `fableHold` records the same hold. Its `parkedInbox` list holds inbox tasks that wait for the reset: **23610** (23524 Phase 2 build, Rupert 5 Nov). Skip those INBOX rows, and start 23610 first after Mon 15:00.
- **Clover 22934 also waits** (Rupert 5 Nov, option B): spec and reply to Joe now, build after Mon 15:00. First a **Fable review of the spec** (AC on 22934, triage-tmp\clover\ac-updated.md), then the build of the "First attempt (phase 1)" slice. Joe has been told it starts Monday.
- After the reset, delete this memory.

Related: [[backlog-run-drain-before-wait]].

**24 Nov 2026 ~21:30: Fable at 98% (limit 99%) - NO Fable until Rupert says it has reset.** Do not SendMessage/resume any Fable-model agent (it would run on Fable): 24721 is finished by a fresh Opus agent after its rules check; 22687 Fable builder is done.

**24 Nov 2026 ~21:50: Fable RESET (0%; weekly usage 20%).** Fable available again, still only where it benefits: next candidates 22685 (Dalzells variant matrix, after mock-up sign-off task 24736), 22686 after it, 22415 (after 24721). 24721 finishing on Opus.

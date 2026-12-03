---
name: testers-read-plain-words-first
description: "Rupert and David, 12 Nov 2026: everything a tester reads starts in plain words, with technical detail separated (Jordan pattern); every failed-test retest says what was fixed (Fixed: bullet), and automation status is shown in the runner"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-11-12T09:44:15.331Z
---

**Rule (Rupert, 12 Nov 2026, after feedback from David Fogarty):** write anything a tester reads in simple language first. If a technical view is needed, keep it separate, as with Jordan: a short plain summary on top, with the detail below or elsewhere.

**Why:** David said the Coding Notes "go over my head", that he cannot see in Test Tools what the automation already did, and that a retest with no word on what was fixed feels like "don't care, try it again". Ben had also missed the Re-run list in the runner.

**How to apply:**
- **Plain part first, with no code, file, class or setting-key names.** This covers:
  - Test task comments;
  - Failed Testing replies;
  - the Test Script's *What this round checks*, *Changed since* and *What is left for a person*.
  The plain part says what you'll notice, what we fixed and what to do. Any technical detail goes under a **For developers** heading, or in Coding Notes, which stay technical.
- **Every failure and finding from the last round gets its own bullet** under Changed since, `Fixed: T<n>.<step> - ...`, written in the tester's own terms.
- **Automated tests:** add a `## What is left for a person` section, and an `Automated: fully|partly|no - ... (passed <date>)` line under each test's tag line.
- **Where it is written down:** format v1.2 in `ncompass-backlog\test-scripts\FORMAT.md` and the devops-work-item `test-script-format.md`; `agent-brief.md` 9.2 and 10 step 7.
- **The runner shows these** once card 24011 (NCompass Test Tools) ships: AC 11-13.

Related: [[test-steps-plain-language]], [[automate-testing-to-clear-queue]], [[ncompass-guided-testing-test-scripts]].

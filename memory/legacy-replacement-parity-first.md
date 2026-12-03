---
name: legacy-replacement-parity-first
description: "Work that replaces a legacy screen starts with a written inventory of the legacy behaviour (file:line), signed off by the person who knows the old screen, and tests come from that inventory; never claim 'confirmed' without a run (18296 RCA, 21 Oct 2026)"
metadata:
  node_type: memory
  type: feedback
  originSessionId: b18fa1fe-1050-432d-b922-297b83364fd3
  modified: 2026-10-21T14:40:29.399Z
---

On 21 Oct 2026, Ian failed 19 of 44 tests on the 18296 Agreement Wizard, and Rupert asked why this feature took so many rounds when Cocoder's work is normally better. The full root-cause analysis is in `~\.claude\ncompass-backlog\triage-tmp\18296-final\rca\rca.md`.

What went wrong on Cocoder's side:
- **No written spec of the legacy behaviour.** It worked from a list of differences, so anything the list missed was never built or tested.
- **Went wide too early.** 16 PRs were opened in one day, against the usual one card, one PR.
- **Tests written from its own code reading, never tried with the tester first.** 11 of the 19 failures had a wrong test step. Facts settled in round 1 (the agreement number is read-only; service contracts never go through the wizard) were contradicted in later tests and fixes.
- **Symptoms were patched.** The direct-debit reference lock went through 5 versions in 6 weeks.
- **A check that could not be run was reported as confirmed.** On 20 Oct the BACS align answer said "confirmed it no longer happens"; Ian failed it the next morning.

**Why:** these were self-inflicted. The tests shared the code's blind spots because both came from the same reading of the code, not from the old screens.

**How to apply:** for any card that replaces or ports a legacy screen or flow:
1. First write a legacy inventory: one row per rule (mode, control state, default, exact message, setting) with file:line. It becomes the acceptance criteria before any code.
2. The person who knows the old screen signs the inventory off.
3. Tests cite inventory rows and use real setup data.
4. Trial 5 tests with the tester before writing the rest.
5. Keep one card, one branch, one PR.
6. Never write "confirmed" or "matches legacy" without having run it; otherwise say "by code reading".
7. Keep a running fact sheet per card and put it in every agent brief.

Related: [[agreement-wizard-ian-page]], [[test-steps-plain-language]].

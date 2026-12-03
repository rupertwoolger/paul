---
name: ncompass-agreement-wizard-prereview
description: "2026-09-30 pre-review of the 15 Agreement Wizard PRs (3350-3367, PBI 18296) before Ian's code review - verdicts, blockers, where the full reports and artifact live, what was left undone"
metadata:
  node_type: memory
  type: project
  originSessionId: 7527b214-a1e7-4b49-b36d-e7fb22bdc7f2
  modified: 2026-09-30T12:08:34.766Z
---

On 2026-09-30 Rupert asked for a pre-emptive review of Ian Woodcock's outstanding Agreement PRs so
problems could be fixed before his code review. Twelve Fable reviewers read PRs 3350-3367 (tasks
20206-20232 under PBI 18296, all on `feature/18296-applications-module-jf-test_<task>` targeting
`feature/18296-applications-module-jf-test`, base tip `bf883b9442`).

- **Consolidated report (artifact):** https://claude.ai/artifact/GbXwy8MBfwdSVQSwDF3ZKy (private; share with Ian if wanted).
- **Full per-task reports + card dumps + original review attachment:**
  `C:\Users\RupertWoolger\.claude\ncompass-backlog\notes\18296-prereview-2026-09-30\` (`<task>.md`, `cards\`, `context.md` = the reviewer brief).
- **Verdicts:** Blocker 3352 (20207: seeded `IsDD=True` never reset, DD->Card/Collection/Other edit saves as DD) and
  3356 (20215: class 2/5 items vanish on re-rent; rate converted wrong direction; 6 aggregate `GetCurrencyField`
  calls throw so every wizard re-rent fails). Needs changes 3351, 3353, 3354, 3355, 3361, 3366. Ready-with-nits
  3350, 3359, 3363, 3364, 3365, 3367. Ready 3358.
- **Merge facts:** 3351/3355/3366 conflict with the base tip (ADO only shows 3366); 3354 vs 3353, 3361 vs 3350,
  3364 vs 3350 conflict in sequence. 3366's branch has unconditional `CommissionCalculateAndSave` - a naive
  resolution undoes 20214. The 9 clean PRs were trial-merged and compiled (0 errors); worktree removed afterwards.
- **Housekeeping found:** 14/15 PR descriptions truncated to one line (az pr create bug); 7 PRs unlinked to
  work items (3350-3354, 3356, 3361); 3367 description carries the vendor footer.
- **Fix round applied the same afternoon (2026-09-30):** Rupert answered every question interactively
  (key rulings: DD reference locked unless claim type 0N/NONE on both BACS types, superseding Ian's 11 Sep
  rule; full GoCardless mandate parity; HP DOM shift on first PAYMENT due; MinDuration recalculates on edit;
  re-rent full prefill + item-linked recurring charges move; `?` stays a CAIS code; import row rejected on blank
  duration). 14 Fable agents pushed fixes to all branches except 3365, one card comment each; combined trial
  merge of all 15 compiles, 69 tests pass. Merge order + every conflict resolution:
  `...\18296-prereview-2026-09-30\merge-plan-and-roundup-2026-09-30.md` (also posted on 18296). Follow-ups:
  tasks 21714 (pre-fix data repair) and 21715 (setting re-word, needs schema step on a release branch).
  Housekeeping done: 7 PRs linked to tasks, 3351/3355 merged from base tip, 6 review tasks moved to Ready to
  Start. Still not done: PR descriptions (14/15 one-liners) not re-posted; Ian's review itself.

**Why:** the fix round was split across 15 independent branches from one base; per-PR correctness hid
cross-PR breakage (20207's seeding bypasses 20212) and pre-existing faults next to each fix.

**How to apply:** for any follow-up on these PRs start from the artifact's "Fix before Ian reviews" and
"Merge plan" sections; the per-task reports carry branch line numbers. See [[ncompass-devops-link-env]]
for the PR-description truncation trap and [[cocoder-identity-rules]] before writing to PRs.

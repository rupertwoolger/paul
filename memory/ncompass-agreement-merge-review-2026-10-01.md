---
name: ncompass-agreement-merge-review-2026-10-01
description: "2026-10-01 review of Ian's Agreement Wizard merge branch feature/18296_merge_stage_2026_10_01 - 20207 missing, five hand-resolutions that drop fixes, does not compile, verdicts on Ian's three reported regressions, DD-ref lock rule conflict"
metadata:
  type: project
---

Ian Woodcock merged the 18296 Agreement Wizard PR branches into `feature/18296_merge_stage_2026_10_01`
(started from the 20212 branch tip, then 13 merges; his "Post merge from NNNNN" commits ARE merge
commits). Reviewed 2026-10-01 against the plan in [[ncompass-agreement-wizard-prereview]].

- **PR 3352 / branch `_20207` is not merged at all** (IsDD seeding blocker + second-method loading). It
  merges onto his branch with one conflict: the HP `MinDuration` block - take his side (20209's
  start-anchored version with the <1 clamp), per the plan.
- **Branch does not compile** (verified, worktree `C:\Work\nc-mergecheck`, detached at `649f78ef96`):
  `AgreementController.vb` BC30451 `newCAISStatus`/`newCAISFlag` - his 20216 resolution (`e0f7d5cf0d`)
  deleted the 20223 CAIS declarations with the VAT lines. So whatever Ian tested was not this branch.
- **Other resolutions that drop fixes:** `e781441cdc` ConfirmPORs back to StartDateNum (20206 lost);
  `89bc9167b7` ReconcileMaintenanceItems lost `MaintainItemLICode(item)` + edit date (20208/20206);
  `28976fc398` `DebitAccounts(code)` duplicated in RunPostSaveActions (double debit on create);
  `cb4e5e846c` AddCountOrServiceRentalItem back to `DateToNumber(Today)` (20206 lost). `06676e378b`
  keeps both sides in Tab2 AgreementType setter - harmless (ApplyReturnStockVisibility runs last).
  Method: `git merge-tree --write-tree p1 p2` then `git diff <tree> <merge>` = exact hand edits.
- **Ian's three symptoms:** (1) DD+DD load fine. (2) "GoCardless should lock the reference" = the
  11 Sep rule that Rupert superseded on 2026-09-30 (lock follows stored claim type; comment on 20210
  at 11:54 said "Ian - please read this one") - decision conflict, not a defect; typed ref is discarded
  on a GoCardless save anyway (controller writes mandate BACSRef; legacy did too). Cheap reconciliation:
  lock when GoCardless OR instruction in place. (3) BACS Type / Failed Payment hidden on a second-method
  DD = pre-existing wizard gap from Joe Fisk's 2026-07-01 `ConfigureForSecondMethod` (hides them;
  `ShowBankDetailsForSingleDD` never re-shows them); legacy showed the whole pnlBank. Not merge-caused,
  not fix-caused; fix = show/hide the four controls in ShowBankDetailsForSingleDD/HideBankDetailsForSharedDD.

**Why:** Ian merged in his own order with his own resolutions and tested against the pre-decision rule;
the plan and the decision were on the cards but evidently unread.

**How to apply:** do not re-review his branch from scratch - the fix list above is complete. Offered to
Rupert: push one corrections commit + the 20207 merge onto Ian's branch (needs his go-ahead, it is Ian's
branch), build, run the 69 agreement tests. See [[cocoder-identity-rules]] before pushing.

**Outcome (2026-10-01 afternoon):** Rupert's decisions: Go Cardless DD/Mandate reference read-only at
all times, BACS Export keeps the claim-type rule. Pushed onto Ian's branch as Cocoder: `e44e4873f3`
(20207 merged, HP MinDuration conflict = keep branch side), `108bf3471e` (five resolutions aligned with
the plan; Ian's own `c4b31944bf` "Post merge fix" had restored the CAIS declarations without the
SubmitToCAIS gate), `a39b066139` (lock rule in `DDRefIsLocked`; `UpdatePaymentRetry` rebuilt on BACS
change; Show/HideBankDetailsForSingleDD/SharedDD made exact inverses incl. BACS type, retry, claim-from
date, + button). Builds clean, 364 tests pass. Line-level "lost hunk" check script:
scratchpad `losthunks.js` pattern - every added line of each task branch vs the final tree.
Cards: 15 tasks (20206-20232 less 20214/20217) Removed with a comment; task **21760** = Ian's single
checklist (40 items, HTML description, Ready to Start); PRs 3350-3367 superseded but left open;
20224-20230, 21714, 21715 untouched. Open on 21760: legacy "BACS Export not as second-only DD unless
NewBACSDirectDebitMethod" rule not ported; seeded agreement number shown greyed in a new Go Cardless
reference box. Worktree `C:\Work\nc-mergecheck` left on the branch (built).

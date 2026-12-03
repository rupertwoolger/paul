---
name: ncompass-support-maintenance-review-21713
description: "2026-09-30 code review of frmSupportMaintenance (Tools > Support > Support Maintenance) - Bug 21713 holds the 14 defects, help-text commit sits on an unpushed branch off releases/1118 in the nc-agent worktree"
metadata:
  node_type: memory
  type: project
  originSessionId: 25d8fd6f-673e-4a90-a5a9-3d1081a77fe4
  modified: 2026-09-30T11:35:30.570Z
---

Rupert asked (2026-09-30) for a review of `frmSupportMaintenance`, helpful text on each of its three
tabs, and one Bug for the defects against coding version 1118.

- **Bug 21713** "Support Maintenance window - defects found in code review": Coding Version 11.18,
  Found In 1118, Owner rhw, state New, unassigned. Repro Steps lists 14 items (no confirmation on
  old-date batch complete, failed completions leave Field Call windows open, swallowed errors on the
  Orders tab, batch settle writes no SettlementPaymentTypeCode so rows never reach Cash Received,
  unescaped OperatorDesc in SQL, no post-process reset, dead code). Coding Notes explain the branch.
- **Branch `feature/21713-support-maintenance-help-text`** (off `origin/releases/1118`, commit
  725be217f9 by Cocoder) lives only in `C:\Work\nc-agent` and was **not pushed** - no PR. It adds
  `labFieldCallsHelp`/`labFinanceHelp`/`labOrdersHelp` to the Designer and fixes the "Univoiced" /
  "Uncompleteted" typos. Built clean (NCompass.vbproj Debug), never opened on screen.
- Decision: the defect fixes are meant to continue on that same branch so one PR carries both.
- Considered but not added to the repo knowledge files (needs the schema branch): "an
  InvoiceFinanceHouse row settled without SettlementPaymentTypeCode is invisible to
  ZQA_rptCashReceived/2 and the NCA export joins".

See [[ncompass-devops-link-env]] for the CLI, [[cocoder-identity-rules]] for attribution.

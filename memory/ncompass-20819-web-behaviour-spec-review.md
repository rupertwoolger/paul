---
name: ncompass-20819-web-behaviour-spec-review
description: "PBI 20819 (Department Website Visibility, was \"Hide Category on Web\" spec) - rewritten on the card 2026-10-09 with mock-ups; the decisions Rupert made, what is left for him, and the mock-up kit location"
metadata:
  node_type: memory
  type: project
  originSessionId: 0cc74efe-6a88-42ed-ba43-522de82eabb4
  modified: 2026-10-09T12:03:45.725Z
---

PBI 20819 "Hidden department product visibility" (Owner Chris Weeks, Billing No charge, state New,
Related 12553). Spec reviewed and **rewritten on the card 2026-10-09**: Description overwritten (3 inline
mock-ups), Acceptance Criteria written (field converted to Markdown), comments posted on 20819 and 12553.
Original text attached to the card as `20819-original-spec-2026-10-09.md`. Kit and drafts:
`C:\Users\RupertWoolger\.claude\ncompass-backlog\mockups\20819\` (reuses the 22110 kit).

Decisions Rupert made (do not re-ask):
- Existing tick box stays on `HideCategoryOnWeb` (0/1 as today) and becomes a combo: 0 Visible,
  1 Hidden and disabled (today's tick, unchanged), 2 Hidden from menu only (new). Inheritable via a new
  `HideCategoryOnWeb_Local`; migration copies existing values so all start explicit.
- Products: three tri-state tick boxes (Publish / Catalog / Search) on new Local/Effective pairs
  (`WebPublishProducts`, `WebProductsInCatalog`, `WebProductsInSearch`); root seeded 1/1/1, everyone
  else inherits. Published with neither flag = Magento visibility 1.
- NCompass API resolves everything; Sync Tool applies. Not-published products use the existing remove
  routine and must revive on any change (not just price). Dirtying via `ncsp_DepartmentInheritToProduct`.
- Sync Tool's own RootDepartmentCode retired for the Web Domain root (settles 12553). No re-parenting of
  children under hidden parents. Visibility flags Magento-only; publication all hosts. No UI validation.
- One card for both repos, Coding Version 11.20 / 51.11.20. Rupert sets Area (to NCompass) and Coding
  Version himself. **No Spec Review task** - Rupert reviews it himself.

Wrong premises found in the original (for reference): values were 0/1 not 0/2; a ticked department is
pushed to Magento as a *disabled* category with products still Catalog+Search; Sync Tool never reads the
flag directly (only `include_in_menu` from `GetDepartmentDefinitions`, copied into `is_active`).

**Why:** coding will start from this spec; the choices above were deliberate and the premises are easy to
re-mistake. **How to apply:** before coding, check Rupert has moved Area/Coding Version; reserve the
schema steps on the 11.20 schema branch first. See [[ncompass-sibling-repos]].

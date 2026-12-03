---
name: ncompass-standing-order-2026-10-05
description: "Rupert's standing priority order for NCompass release planning - from 17 Nov 2026: merged-into-any-release first, then committed-release cards (lowest release), then Billing 'Charge accepted', then Reliant/Smiths/BAW/Allens PR-stage, then Service Job, then the rest; Priority first inside each"
metadata:
  node_type: memory
  type: project
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-11-17T15:05:30.156Z
---

**Current order (Rupert, 17 Nov 2026; replaces the 27 Oct order).**

Above the order, unchanged: called-out cards and release-train blockers, dependency chains, live steering items.

0. **Code already merged into ANY release branch** (a completed PR into `releases/*`), still waiting on testing, merge tasks or release notes. Lowest release first.
1. **Cards committed to a specific release** (numeric Coding Version), not yet merged. Lowest release first.
2. **Chargeable cards** - `Custom.Billing` = `Charge accepted` (exact live text) - at ANY stage, PR or not. A chargeable card for a named customer sits here, above that customer's other cards.
3. **Customer cards at PR stage**: Reliant (incl. ReliantSprint), Smiths, BAW, Allens - in that order.
4. **Cards with a Service Job number** (a value with a digit).
5. **Everything else.**

Inside every tier: Priority field, then SchemaChange, then shortest test/review, then card id. "Code already merged" is no longer a tie-break - it is tier 0.

**Why:** Rupert wants merged code finished and released first, the release branches kept clear, and accepted paid work ahead of the named customers' other cards.

**How to apply:**
- Canonical text: `release-runway-steering.json` `standingPriorityOrder`. The 27 Oct order is kept there as `standingPriorityOrder_until_2026_11_17`.
- The ranking code is `Tier`, `Rank`, `Charge`, `MergedVerN` and `CustOrder` in `release-runway-export.ps1`; the gather fetches `Custom.Billing` and the join carries it as `billing`. Backups are `*.bak-20261117order`.
- The release-runway skill's SKILL.md ("rules that never bend") and `references/narrative-rules.md` ("Order") match it.
- Tier 0 uses the existing `Merged` test: it also counts WaS/NCM `v/` branches and a direct commit naming the card on its release branch. An Allens own-branch card merged into `releases/Allen's_Big_Release` is tier 0 but sorts last in it (no release number).

**History:**
- The 27 Oct order: explicit-release cards first (lowest release); then Reliant, Smiths, BAW, Allens PR-stage cards with no explicit release, in that order; then Service Job cards; then the rest. Inside each: Priority, then code already merged, then SchemaChange, then shortest test/review, then card id. Rupert settled four points then: lowest release first; Allens after BAW; PR stage only; keep merged and schema as tie-breaks.
- The 14 Oct order: explicit versions first; then BAW, Reliant, Smiths and Allens at PR stage, as one group by Priority; then the rest.
- The 5 Oct order: version ascending, then merged, schema, customer, SJ and Priority.

Related: [[ncompass-release-capacity-fields]], [[ncompass-team-working-pattern]], [[release-runway-6pm-weekday-job]].

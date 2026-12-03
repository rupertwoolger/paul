---
name: kb-cards-flow-after-feature-merge
description: "kb-documentation cards enter the backlog queue once the feature card's PR(s) they document have been merged (Rupert 2026-10-18) - replaces \"kb cards are never cocoder-ready\""
metadata:
  node_type: memory
  type: feedback
  originSessionId: b18fa1fe-1050-432d-b922-297b83364fd3
  modified: 2026-10-18T20:24:12.773Z
---

kb-documentation cards now flow through the backlog queue, but only once the PR(s) of the feature card they document are **completed (merged)**. A card is linked to its feature card by a Related link, or by a `#id` in its description; 22489 is linked to 20661. Until then, triage holds the card untagged with a note: "waiting for PR N of #id to merge". Each tick re-checks it, and the card is tagged ready when every linked active PR has completed.

**Why:** that way the page describes the feature as finally shipped, including adjustments made during testing (Rupert, 18 Oct 2026). It replaces the older blanket rule that kb-documentation cards are never cocoder-ready, for which no reason was ever recorded.

**How to apply:** the work is docs-only. There is no branch, PR or build. The steps are:
1. Search the KB first, and update an existing page rather than create a duplicate.
2. Write the page from the code as merged, plus the card's brief.
3. Tag the page requiresreview.
4. Raise a docs-review task for the card's assignee, or for its Owner if there is no assignee.
5. Add the card notes.

User-guide chapter cards (tagged user-guide) go through the same gate since 2026-10-19 (Rupert removed their never-ready exception). When worked, they follow kb.md's User Guide chapter procedure.

Related: [[ncompass-backlog-queue]].

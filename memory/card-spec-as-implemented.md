---
name: card-spec-as-implemented
description: "After building or changing a card's behaviour, write the as-implemented functional spec into Acceptance Criteria (plain language), leaving the requester's Description untouched"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 125cee2f-951f-4227-bb00-12bc21150607
  modified: 2026-10-12T11:01:37.708Z
---

When a delivery or a follow-up round defines or changes how a card behaves (defaults chosen, extra cases, a tester's brief, Rupert's mid-flight request), update the card's spec to say how it actually works - don't leave it only in Coding/Testing Notes. Rupert asked on 2026-10-12 (cards 21811, 21819 in the BAW batch, PR 3703): "Did you update the original spec on the card to cover how it's actually implemented?"

**Why:** the card's one-line request is what the tester and Owner read; behaviour decided during the build (e.g. 21811's PAYMENTS ONLY strip for deferred invoices, 21819's PO shown in any delivery state) otherwise lives only in notes nobody treats as the spec.

**How to apply:** write it to Acceptance Criteria (`devops-link update <id> --field acceptance-criteria --format html --mode overwrite`), headed "Specification as implemented (PR n, date)", plain language, no code names; keep the Description (the requester's words) as it is. This overrides the backlog-run rule "never write Acceptance Criteria on a coding round" for an empty AC field or Rupert's explicit ask - if AC already holds an Owner-agreed spec from a spec round, add to it only when told to, and say what changed. Related: [[cocoder-identity-rules]].

**The spec lives on the card, not behind a link (Rupert, 30 Nov 2026, card 25053).** When a spec was drafted on an artifact or doc page, copy the as-built version into the card's Acceptance Criteria and remove the page link from the card, its notes, comments and child tasks; any file it needs (e.g. a script for another team) goes on the card as an attachment.

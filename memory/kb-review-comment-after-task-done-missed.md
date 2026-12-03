---
name: kb-review-comment-after-task-done-missed
description: "Reviewer feedback left as a card comment after closing the docs-review task never reaches the loop (23896, Sam, missed 11-16 Nov 2026)"
metadata:
  node_type: memory
  type: project
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-11-16T11:25:07.303Z
---

On 11 Nov 2026 Sam Newsome set docs-review task 23897 to Done and put his change requests (move the D&G configuration into an internal guide, rewrite the whole chapter in a customer-friendly way, remove credentials) in a **comment on card 23896**. The loop missed it for five days. Rupert raised it on 16 Nov ("Sam is wondering why you haven't picked this up").

**Why it was missed:**
- The inbox reads only Tasks assigned to Copilot Coding in Ready to Start.
- The pull request inbox reads only PR threads.
- A comment on a card is read by neither, and the card was not in the saved query, so nothing listed it.

**How to apply:**
- Until a tick check exists, any KB card assigned to Copilot Coding with a human comment newer than its last bot write is unanswered work.
- A proposed tick check (Rupert to decide) is to scan for exactly that: cards assigned to Copilot Coding with such a comment.

Related: [[kb-review-feedback-loop]], [[kb-review-links-card]].

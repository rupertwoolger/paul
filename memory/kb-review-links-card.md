---
name: kb-review-links-card
description: "A KB page updated and stamped requiresreview gets an 'Under review: updated for #N' note at the top AND a review-card=<card url> tag (Rupert, 28 Oct 2026)"
metadata:
  node_type: memory
  type: feedback
  originSessionId: 24a2ba6f-a0b9-4d07-87b0-4a26f897ffa2
  modified: 2026-10-28T09:20:05.272Z
---

When a BookStack page is created or updated and stamped `requiresreview`, link it back to the DevOps card that changed it, in both of these places (Rupert, 28 Oct 2026, who chose "both"):
- a visible "Under review: updated for #N <title>" callout as the page's first line, with a clickable card link;
- a `review-card=<card url>` tag, added with `--tags`.

The reviewer removes the note and both tags together.

**Why:** reviewers couldn't tell which card or change a flagged page came from. Rupert accepted that the note is visible to customers until the review is done.

**How to apply:** the rule is in `devops-work-item/references/kb.md` and in backlog-run steps 3e and 5b. Put the removal instruction in the docs-review task too.

Related: [[kb-cards-flow-after-feature-merge]], [[kb-links-use-permanent-link]].
